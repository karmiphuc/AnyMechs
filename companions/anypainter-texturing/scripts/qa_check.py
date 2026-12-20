#!/usr/bin/env python3
"""Run the pre-review QA gate against saved AnyPainter job artifacts."""
from __future__ import annotations

import argparse
import colorsys
from dataclasses import dataclass
from itertools import zip_longest
import json
from pathlib import Path
import re
import sys

import numpy as np
from PIL import Image

from compose_stack import MIN_NOISE_TEXELS, _walk
from normal_strength import measure_normals
from visible_change import measure

REPO = Path(__file__).resolve().parents[4]
sys.path[:0] = [str(REPO), str(REPO / "sim")]
from weathering_sim.blend import linear_to_srgb
from weathering_tex.gbuffer import _preview_indices
from weathering_tex.materials import read_image, sample_uv
from weathering_tex.stack import DEFAULTS, Engine

GRAPHICS = {"paper"}
NOISES = {"fbm", "clouds", "cellular", "scratches", "moisture", "grunge"}
NONMETAL = re.compile(r"rubber|cable|glass|emit|emissive", re.I)
METAL = re.compile(r"metal|steel|iron|frame|alloy", re.I)
DARK = re.compile(r"dark|black|charcoal|gunmetal", re.I)
PAINT = re.compile(r"paint|ceramic|enamel|lacquer|primer", re.I)
WEAR = re.compile(r"wear|chip|flak|scratch|polish|edge highlight|abrasion", re.I)
DIRT = re.compile(r"dirt|grime|splash|runoff|streak|dust|deposit", re.I)
LUMA = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# Why these checks exist, from the human reviews. Fixes are shown with each finding.
CHECKS = {
    "graphics_blend": ("Kenneth's posters were Multiply at 71%.", "Set the graphic basecolor to Multiply."),
    "graphics_wrap": ("The patterning doesn't go all the way to the top.", "Use upright projection with upright_top and remove directional masks."),
    "beige_over_graphics": ("That top layer needs to be on Multiply.", "Multiply the beige layer over the graphic."),
    "dust_multiply_on_dark": ("Multiply dust can't lighten dark metal.", "Try Normal or Screen on the dark metal."),
    "rust_on_nonmetal": ("Rust belongs on metal, away from rubber, cables, glass and emitters.", "Target only corrodible IDs, including inside folders."),
    "noise_texel_floor": ("Sub-texel breakup reads as static instead of material detail.", "Increase the noise feature size to at least 15 texels."),
    "height_scale": ("It doesn't look like you applied the height.", "Use metres and add visible fine height/normal detail to painted surfaces."),
    "source_palette": ("Grey plates turned white because the atlas colour was replaced.", "Start the plan with source_base."),
    "layer_empty": ("Shell chips and drip streaks came out empty.", "Check target IDs, rim maps and generator levels."),
    "layer_flood": ("The v03 flakes looked like a camouflage blanket.", "Narrow the placement mask or lower its strength."),
    "blob_vs_geometry": ("v1 cow spots and v03 camouflage looked placed by noise, not by the shape.", "Anchor wear to rims/convexity and dirt or corrosion to cavities, AO or low areas."),
    "visible_change": ("It doesn't look like you started yet.", "Increase the weathering that reads from the overview."),
    "relief": ("The normal was nearly flat where the Painter reference carried relief.", "Add fine height or stronger material normals."),
    "palette_drift": ("Everything went sepia, or white/grey plates changed underneath the wear.", "Keep the source base and reduce global tint films."),
    "emissive_kept": ("Source lamps and eyes must still emit.", "Preserve the source emissive channel on its IDs."),
    "renders_present": ("A source comparison needs the same overview, top and set close-up cameras.", "Render with --source and include a close-up per set."),
}
STATUS = {"PASS": 0, "WARN": 1, "FAIL": 2}


class Results:
    def __init__(self):
        self.findings = {name: [] for name in CHECKS}
        self.notes = {}
        self.measurements = {}

    def add(self, check, status, reason):
        finding = {"status": status, "reason": reason}
        without_label = {"status": status, "reason": reason.replace(" [authored]", "")}
        if without_label not in self.findings[check] and finding not in self.findings[check]:
            self.findings[check].append(finding)

    def rows(self):
        rows = []
        for name, findings in self.findings.items():
            status = max((item["status"] for item in findings), key=STATUS.get, default="PASS")
            # Keep the table focused on the worst findings. JSON keeps every finding.
            reasons = [item["reason"] for item in findings if item["status"] == status]
            summary = " ".join(reasons[:2])
            if len(reasons) > 2:
                summary += f" +{len(reasons) - 2} more."
            rows.append(dict(check=name, status=status, reason=summary or self.notes.get(name, "No issues found."),
                             fix=CHECKS[name][1] if status != "PASS" else "—",
                             why=CHECKS[name][0], findings=findings))
        return rows


def read_json(path):
    return json.loads(path.read_text()) if path.is_file() else {}


def channel_on(layer, channel):
    spec = layer.get("channels", {}).get(channel, {})
    return spec.get("enabled", True) and spec.get("opacity", 1) > 0


@dataclass
class Fill:
    path: str
    node: dict
    parents: tuple
    masks: tuple
    opacity: float
    graphic: bool
    rust: bool
    effect: str | None

    @property
    def material(self):
        return self.node["material"]

    @property
    def rgb(self):
        return self.material.get("constants", {}).get("basecolor")

    @property
    def blend(self):
        return self.node.get("channels", {}).get("basecolor", {}).get("blend") or "normal"


def fills(layers, graphics, parents=(), prefix="", masks=(), opacity=1.0):
    for index, node in enumerate(layers, 1):
        if not node.get("enabled", True) or not node.get("opacity", 1):
            continue
        path = f"{prefix}{index:02d}_{node['name']}"
        own_masks = masks + tuple(node.get("mask", []))
        weight = opacity * node.get("opacity", 1)
        if node.get("kind") == "folder":
            yield from fills(node["layers"], graphics, parents + (node,), path + "/", own_masks, weight)
            continue
        if not any(channel_on(node, key) for key in DEFAULTS):
            continue
        material = node["material"]
        name = material.get("name", "").lower()
        title = node["name"]
        graphic = name in graphics or material.get("projection") == "upright"
        rgb = material.get("constants", {}).get("basecolor")
        hue, sat, value = colorsys.rgb_to_hsv(*rgb) if rgb is not None else (0, 0, 0)
        # Mud, grime and ochre may also be warm browns. Require a pronounced red/orange bias.
        rust_color = hue < 0.105 and sat >= 0.55 and 0.15 < value < 0.77 and rgb[0] >= 1.45 * rgb[1]
        rust = name.startswith("rust_") or (channel_on(node, "basecolor") and rust_color)
        effect = None
        if not graphic and not re.search(r"\b(base|relief|film|tone)\b", title, re.I):
            if rust or re.search(r"rust|corrosion", title, re.I):
                effect = "rust"
            elif WEAR.search(title):
                effect = "wear"
            elif DIRT.search(title):
                effect = "dirt"
        yield Fill(path, node, parents, own_masks, weight, graphic, rust, effect)


class SetMaps:
    """Map baked texels to output pixels using the compositor's preview sampling."""
    def __init__(self, directory, resolution):
        self.directory = directory
        self.name = directory.name
        coverage = np.load(directory / "mask.npy", mmap_mode="r")
        if coverage.ndim != 2 or coverage.shape[0] != coverage.shape[1] or resolution > len(coverage):
            raise ValueError(f"{self.name}: incompatible bake and output resolutions")
        self.shape = (resolution, resolution)
        self.bake_shape = coverage.shape
        self.output = self.source = np.flatnonzero(coverage.ravel() == 1)
        if resolution != len(coverage):
            self.output, self.source = _preview_indices(self.source, len(coverage), resolution)
        self.ids = read_json(directory / "ids.json")
        self.material = self.map("id_material")
        if self.material is None or not self.ids.get("materials") or not self.output.size:
            raise ValueError(f"{self.name}: missing material IDs, ID legend or covered texels")
        self.objects = self.map("id_object")

    def map(self, name):
        path = self.directory / f"{name}.npy"
        if not path.is_file():
            return None
        data = np.load(path, mmap_mode="r")
        if data.shape[:2] != self.bake_shape:
            raise ValueError(f"{self.name}: {name} dimensions differ from bake mask")
        values = data.reshape((-1,) + data.shape[2:])[self.source]
        return values[:, 0] if values.ndim == 2 and values.shape[1] == 1 else values

    def pixels(self, path, channel, *, source=False):
        image = read_image(path, channel)
        if image.shape[:2] == self.shape:
            return image.reshape((-1,) + image.shape[2:])[self.output]
        if source:
            rows, cols = np.divmod(self.output, self.shape[1])
            uv = (np.column_stack((cols, rows)).astype(np.float32) + 0.5) / self.shape[1]
            return sample_uv(image, uv)
        raise ValueError(f"{path.name}: dimensions differ from output resolution")

    def target(self, layer):
        selected = np.ones(self.output.size, dtype=bool)
        for scope in (*layer.parents, layer.node):
            if scope.get("sets") and self.name not in scope["sets"]:
                return np.zeros_like(selected)
            for key, values, legend in (("id_material", self.material, "materials"),
                                        ("id_object", self.objects, "objects")):
                if scope.get(key):
                    if values is None:
                        raise ValueError(f"{self.name}: missing {key} for {layer.path}")
                    selected &= Engine._id_mask(scope[key], values, self.ids.get(legend, {}))
        return selected

    def regions(self):
        legend = self.ids["materials"]
        for number in np.unique(self.material):
            name = legend.get(str(number), str(number))
            yield name, self.material == number


def coverage_path(tex, data, path, legacy):
    if "coverage_masks" in data:
        filename = data["coverage_masks"].get(path + "/coverage")
        return tex / filename if filename else None
    sanitized = re.sub(r"[^a-zA-Z0-9_.-]+", "_", path + "/coverage").strip("_.-")[:160]
    candidates = legacy.get(sanitized, [])
    return candidates[0] if len(candidates) == 1 else None


def generator_nodes(mask):
    nodes = []
    _walk(mask, lambda node: nodes.append(node["generator"])
          if isinstance(node, dict) and node.get("generator") else None)
    return nodes


def top_masked(ops):
    for index, op in enumerate(ops):
        if not op.get("opacity", 1):
            continue
        generator = op.get("generator", {})
        kind = generator.get("kind")
        axis = generator.get("axis", [0, 0, 1])
        inverted = generator.get("invert") or any(
            later.get("kind") == "invert" and later.get("opacity", 1) for later in ops[index + 1:])
        if kind in {"dust_top", "light"} or (kind == "position_gradient" and axis[2] > 0 and inverted):
            return True
        if top_masked(op.get("source") or []):
            return True
    return False


def height_amplitude(layer):
    if not channel_on(layer.node, "height"):
        return 0
    material = layer.material
    if "height" in material.get("constants", {}):
        return abs(material["constants"]["height"])
    return abs(material.get("height_scale_m", 0.002))


def has_relief(layer, library):
    height_only = all(not channel_on(layer.node, channel)
                      for channel in DEFAULTS.keys() - {"height", "normal"})
    material = layer.material
    mapped_height = (material["kind"] == "patina" and (library / material["name"] / "height.png").is_file()
                     or material["kind"] == "uv_image" and bool(material.get("paths", {}).get("height")))
    if height_only and mapped_height and height_amplitude(layer):
        return True
    if not channel_on(layer.node, "normal"):
        return False
    strength = layer.opacity * layer.node.get("channels", {}).get("normal", {}).get("opacity", 1)
    if strength < 0.6:
        return False
    if "normal" in material.get("constants", {}):
        return material["constants"]["normal"] != [0.5, 0.5, 1.0]
    if material["kind"] == "patina":
        return (library / material["name"] / "normal.png").is_file()
    return material["kind"] == "uv_image" and bool(material.get("paths", {}).get("normal"))


def lint_stack(layers, result, label):
    for layer in layers:
        name = f"{layer.path}{label}"
        if layer.graphic and channel_on(layer.node, "basecolor"):
            if layer.blend != "multiply":
                result.add("graphics_blend", "WARN", f"{name} uses {layer.blend}.")
            if (layer.material.get("projection") != "upright" or not layer.material.get("upright_top")
                    or top_masked(layer.masks)):
                result.add("graphics_wrap", "FAIL", f"{name} lacks upright top wrap or has a directional mask.")
            if height_amplitude(layer) < 0.01:
                result.add("height_scale", "WARN", f"{name} graphic height is {height_amplitude(layer):g} m.")
        if (WEAR.search(layer.node["name"]) and re.search(r"chip|flak", layer.node["name"], re.I)
                and channel_on(layer.node, "height") and height_amplitude(layer) < 0.003):
            result.add("height_scale", "WARN", f"{name} chip/flake height is {height_amplitude(layer):g} m.")


def noise_features(layer):
    nodes = []
    _walk([list(layer.masks), layer.node.get("filters", [])], lambda node: nodes.append(node)
          if isinstance(node, dict) and node.get("kind") in NOISES else None)
    for node in nodes:
        yield node["kind"], "scale_m", node.get("scale_m", 1)
        if ("width" in node or node["kind"] == "scratches"
                or (node["kind"] == "cellular" and node.get("feature", "spots") == "spots")):
            yield node["kind"], "width", node.get("width", 0.035)


def lint_targets(layers, maps, regions, result, density, library, source, label):
    graphics = []
    painted = np.zeros(maps.output.size, dtype=bool)
    relief = painted.copy()
    dark = painted.copy()
    metal = painted.copy()
    source_color = source / f"{maps.name}_basecolor.png"
    if source_color.is_file():
        pixels = maps.pixels(source_color, "basecolor", source=True) @ LUMA
    else:
        pixels = None
    for name, region in regions:
        if PAINT.search(name):
            painted |= region
        if METAL.search(name) and not NONMETAL.search(name):
            metal |= region
            if (pixels is not None and pixels[region].mean() < 0.20
                    or pixels is None and DARK.search(name + " " + maps.name)):
                dark |= region

    for layer in layers:
        target = maps.target(layer)
        if not target.any():
            continue
        name = f"{maps.name}/{layer.path}{label}"
        if layer.rust:
            bad = [material for material, region in regions if NONMETAL.search(material) and (target & region).any()]
            if bad:
                result.add("rust_on_nonmetal", "FAIL", f"{name} targets {', '.join(sorted(bad))}.")
        if density:
            failed = [(kind, key, metres * density) for kind, key, metres in noise_features(layer)
                      if metres * density < MIN_NOISE_TEXELS - 1e-4]
            if failed:
                kind, key, size = min(failed, key=lambda item: item[2])
                # Calibrated on approved Stilt v06 (a 4-texel chip breakup was accepted): only near-texel noise is a
                # hard failure; 3-15 texels is a warning to check at 4K.
                level = "FAIL" if size < 3.0 else "WARN"
                result.add("noise_texel_floor", level, f"{name} {kind}.{key} is {size:.2f} texels "
                           f"({len(failed)} undersized).")
        if has_relief(layer, library):
            relief |= target
        if not channel_on(layer.node, "basecolor"):
            continue
        if not layer.effect and not layer.graphic and PAINT.search(
                layer.node["name"] + " " + layer.material.get("name", "")):
            painted |= target
        if layer.graphic:
            graphics.append(target)
        rgb = layer.rgb
        if not layer.masks and not layer.effect and not layer.graphic and layer.blend == "normal":
            material_name = layer.material.get("name", "")
            if rgb is not None and layer.opacity >= 0.6:
                dark[target & metal] = float(np.dot(rgb, LUMA)) < 0.45
            elif DARK.search(material_name):
                dark |= target & metal
        if rgb is None:
            continue
        lum = float(np.dot(rgb, LUMA))
        _, saturation, _ = colorsys.rgb_to_hsv(*rgb)
        if (layer.blend == "normal" and lum > 0.45 and 0.035 <= saturation <= 0.35
                and rgb[0] >= rgb[1] >= rgb[2] and any((target & graphic).any() for graphic in graphics)):
            result.add("beige_over_graphics", "FAIL", f"{name} paints over graphics on overlapping targets.")
        if (layer.blend == "multiply" and lum > 0.45 and (target & dark).any()
                and ("dust" in layer.node["name"].lower()
                     or any(g["kind"] == "dust_top" for g in generator_nodes(layer.masks)))):
            result.add("dust_multiply_on_dark", "WARN", f"{name} cannot lighten dark metal on Multiply.")
    if (painted & ~relief).any():
        result.add("height_scale", "WARN", f"{maps.name}{label} has painted texels with no fine-relief layer.")
    return painted


def geometry_drivers(maps):
    drivers = {}
    for suffix in ("fine", "broad"):
        curvature = maps.map(f"curvature_{suffix}")
        if curvature is not None:
            drivers[f"convex_{suffix}"] = np.maximum(curvature, 0).astype(np.float32)
            drivers[f"cavity_{suffix}"] = np.maximum(-curvature, 0).astype(np.float32)
    for name in ("ao", "ao_fine"):
        ao = maps.map(name)
        if ao is not None:
            drivers[name] = 1 - ao.astype(np.float32)
    rim = maps.map("rim_distance")
    if rim is not None:
        for width in (0.03, 0.06, 0.12):
            drivers[f"rim_{width:g}m"] = 1 - np.clip(rim.astype(np.float32) / width, 0, 1)
    position = maps.map("position_ws")
    if position is not None:
        drivers["low_position"] = -position[:, 2].astype(np.float32, copy=True)
    return drivers


def correlations(alpha, drivers, target, effect):
    """Pearson r over the targeted texels, with finite/variable driver values only."""
    result = {}
    for name, values in drivers.items():
        edge_driver = name.startswith(("convex", "rim"))
        if (effect == "wear" and not edge_driver) or (effect == "dirt" and edge_driver):
            continue
        x = values[target]
        valid = np.isfinite(x)
        if valid.sum() < 3:
            continue
        x = x[valid]
        if x.min() == x.max():
            continue
        y = alpha[valid]
        if y.min() == y.max():
            result[name] = 0.0
        else:
            a = x - x.mean()
            b = y - y.mean()
            result[name] = float(np.sum(a * b, dtype=np.float64)
                                 / np.sqrt(np.sum(a * a, dtype=np.float64) * np.sum(b * b, dtype=np.float64)))
    return result


def check_coverage(tex, layers, maps, data, result):
    legacy = {}
    if "coverage_masks" not in data:
        for file in (tex / "masks" / maps.name).glob("*.png"):
            key = re.sub(r"^\d+_", "", file.stem)
            legacy.setdefault(key, []).append(file)
    dirty = np.zeros(maps.output.size, dtype=bool)
    unknown = dirty.copy()
    stats = {}
    drivers = None
    for layer in layers:
        target = maps.target(layer)
        if not target.any():
            continue
        name = f"{maps.name}/{layer.path}"
        path = coverage_path(tex, data, layer.path, legacy)
        if path is None or not path.is_file():
            result.add("layer_empty", "FAIL", f"{name} has targeted texels but no coverage mask.")
            if layer.effect:
                unknown |= target
            continue
        try:
            alpha = maps.pixels(path, "mask")[target]
        except (OSError, ValueError) as exc:
            result.add("layer_empty", "FAIL", f"{name} coverage unreadable ({exc}).")
            if layer.effect:
                unknown |= target
            continue
        mean = float(alpha.mean(dtype=np.float64))
        stats[layer.path] = {"target_texels": int(target.sum()), "coverage_mean": mean}
        # Calibrated on approved Stilt v06: sparse effects (scratches, rust tears) legitimately sit at 0.1-0.5 %;
        # the Shell chip layer that a reviewer called missing was effectively empty. FAIL only below 0.05 %.
        # Judged per layer across ALL sets (see _finish_empty): a layer may legitimately miss a set (lower-leg
        # corrosion on the arms set) but must show somewhere.
        acc = EMPTY_ACC.setdefault(layer.path, [0.0, 0])
        acc[0] += mean * int(target.sum()); acc[1] += int(target.sum())
        if not layer.effect:
            continue
        dirty[target] |= alpha > 0
        if mean > 0.60:
            result.add("layer_flood", "WARN", f"{name} covers {mean:.1%} of its target.")
        if not np.any(alpha):
            continue  # Empty coverage has its own failure and no placement to measure.
        if drivers is None:
            drivers = geometry_drivers(maps)
        values = correlations(alpha, drivers, target, layer.effect)
        stats[layer.path]["geometry_r"] = values
        if not values:
            result.add("blob_vs_geometry", "WARN", f"{name} has no variable geometry driver to measure.")
        else:
            best = max(values, key=lambda key: abs(values[key]))
            if abs(values[best]) < 0.1:
                result.add("blob_vs_geometry", "WARN", f"{name} placed by noise, not by the shape "
                           f"(max |r| {abs(values[best]):.2f}, {best}).")
    result.measurements.setdefault("coverage", {})[maps.name] = stats
    return dirty | unknown


def hue_delta(source, output):
    first, second = colorsys.rgb_to_hsv(*source), colorsys.rgb_to_hsv(*output)
    # Hue at near-neutral chroma is ill-defined, including quantization shifts.
    if min(np.ptp(source), np.ptp(output)) < 0.025:
        return None
    delta = abs(first[0] - second[0])
    return min(delta, 1 - delta)


def check_source(tex, source, maps, regions, dirty, result):
    name = maps.name
    base = source / f"{name}_basecolor.png"
    if base.is_file():
        try:
            src = maps.pixels(base, "basecolor", source=True)
            out = maps.pixels(tex / base.name, "basecolor")
            stats = result.measurements.setdefault("palette", {})
            for material, region in regions:
                clean = region & ~dirty
                key = f"{name}/{material}"
                if not clean.any():
                    result.add("palette_drift", "WARN", f"{key} has no measurable clean texels.")
                    continue
                a, b = src[clean].mean(axis=0, dtype=np.float64), out[clean].mean(axis=0, dtype=np.float64)
                # Match palette hue in sRGB, and luminance in linear light.
                shift = abs(float((b - a) @ LUMA)) / max(float(a @ LUMA), 1 / 255)
                hue = hue_delta(linear_to_srgb(a), linear_to_srgb(b))
                stats[key] = {"clean_texels": int(clean.sum()), "relative_luminance_shift": shift, "hue_shift": hue}
                if shift > 0.25 or (hue is not None and hue > 0.1):
                    result.add("palette_drift", "WARN", f"{key} shifted {shift:.1%} in luminance"
                               + (f" and {hue:.2f} in hue." if hue is not None else "."))
        except (OSError, ValueError) as exc:
            result.add("palette_drift", "WARN", f"{name} basecolor comparison unavailable ({exc}).")

    emissive = source / f"{name}_emissive.png"
    if emissive.is_file():
        try:
            src = maps.pixels(emissive, "emissive", source=True) @ LUMA
            output = tex / emissive.name
            out = maps.pixels(output, "emissive") @ LUMA if output.is_file() else np.zeros_like(src)
            stats = result.measurements.setdefault("emissive", {})
            for material, region in regions:
                a, b = float(src[region].mean()), float(out[region].mean())
                if a <= 0:
                    continue
                key = f"{name}/{material}"
                delta = abs(a - b) / a
                stats[key] = {"source_mean": a, "output_mean": b, "relative_shift": delta}
                if delta > 0.20:
                    result.add("emissive_kept", "FAIL", f"{key} emission shifted {delta:.1%}.")
        except (OSError, ValueError) as exc:
            result.add("emissive_kept", "FAIL", f"{name} emissive comparison unavailable ({exc}).")


def check_relief(tex, maps, painted, intensity, result):
    if not painted.any():
        return
    required = np.interp(maps.shape[0], (1024, 4096), (6, 10))
    path = tex / f"{maps.name}_normal.png"
    try:
        stats = measure_normals(maps.pixels(path, "normal"), painted)
    except (OSError, ValueError, RuntimeError) as exc:
        result.add("relief", "FAIL", f"{maps.name} normal measurement unavailable ({exc}).")
        return
    result.measurements.setdefault("normals", {})[maps.name] = stats
    if intensity != "light" and stats["p90"] < required:
        result.add("relief", "FAIL", f"{maps.name} normal p90 {stats['p90']:g}° < {required:g}°.")


def render_checks(directory, sets, intensity, result):
    views = read_json(directory / "render_report.json").get("views", {})
    required = {"overview", "top"}
    for name in sets:
        # Support both the current close_<set> and the older <set>_close spelling.
        choices = (f"close_{name}", f"{name}_close")
        required.add(next((v for v in choices if v in views or
                           (directory / f"{v}_weathered.png").is_file()), choices[0]))
    discovered = {p.name.removesuffix("_weathered.png"): p for p in directory.glob("*_weathered.png")}
    measurements = {}
    for view in sorted(required | discovered.keys() | views.keys()):
        entry = views.get(view, {})
        src = directory / (entry.get("source") or f"{view}_source.png")
        wet = directory / (entry.get("weathered") or f"{view}_weathered.png")
        try:
            if not src.is_file() or not wet.is_file():
                raise ValueError("missing source or weathered image")
            values = measure(src, wet)
            if not values["asset_px"]:
                raise ValueError("no measurable asset pixels")
            measurements[view] = values
        except (OSError, ValueError) as exc:
            result.add("renders_present", "FAIL", f"{view}: {exc}.")
    result.measurements["visible_change"] = measurements
    if "overview" not in measurements:
        result.add("visible_change", "FAIL", "Overview comparison unavailable.")
    else:
        overview = measurements["overview"]
        strong, luminance = overview["strong_frac"], overview["mean_dl"]
        summary = f"Overview strong {strong:.1%}, mean ΔL {luminance:g}/255."
        result.notes["visible_change"] = summary
        limits = {"heavy": (0.30, 20), "medium": (0.15, 12)}
        if intensity in limits:
            min_strong, min_luminance = limits[intensity]
            if strong < min_strong or luminance < min_luminance:
                result.add("visible_change", "FAIL", f"{summary} {intensity.title()} needs "
                           f"{min_strong:.0%} and {min_luminance}/255.")


def run_qa(job, version, intensity="light", references=(), graphic_materials=()):
    job = Path(job)
    tex = job / "tex" / version
    tag = version.split("_", 1)[0]
    plan = read_json(job / "plans" / f"plan_{tag}.json")
    authored = read_json(job / "stacks" / f"stack_{tag}.json")
    effective = read_json(tex / "effective_stack.json")
    run = read_json(tex / "run_report.json")
    meta = read_json(tex / "texture_version.json")
    prep = read_json(job / "prepared" / "prepare_report.json")
    run_sets = run.get("sets", {})
    inferred = next((data["resolution"][0] for data in run_sets.values() if data.get("resolution")), None)
    resolution = meta.get("res") or inferred or (1024 if version.endswith("_1k") else 4096)
    sets = sorted(run_sets.keys() | set(meta.get("sets", []))
                  | {p.name.removesuffix("_basecolor.png") for p in tex.glob("*_basecolor.png")})
    result = Results()
    if not authored or not effective or not sets:
        result.add("layer_empty", "FAIL", "Authored stack, effective stack or texture set inventory is missing.")
    library = Path((effective or authored).get("materials_dir") or REPO / "materials")
    if not library.is_absolute():
        library = job / "stacks" / library
    source_root = job / "source_tex"
    source = source_root / str(resolution)
    if not source.is_dir():
        alternate = next(iter(sorted(source_root.glob("*/*_basecolor.png"))), None)
        configured = Path(plan["source_tex"]) if plan.get("source_tex") else None
        if configured and configured.is_dir():
            source = configured
        elif alternate:
            source = alternate.parent
        elif list(source_root.glob("*_basecolor.png")):
            source = source_root
    source_present = source_root.is_dir() or source.is_dir()
    if source_present and not any(x.get("recipe") == "source_base" for x in plan.get("layers", [])):
        result.add("source_palette", "WARN", "Source textures exist and the plan has no source_base recipe.")
    if not source_present:
        for check in ("source_palette", "palette_drift", "emissive_kept"):
            result.notes[check] = "No source texture bake available."
    graphics = GRAPHICS | {item.lower() for item in graphic_materials} | set(
        name.lower() for name in plan.get("graphic_materials", []))
    live = list(fills((effective or authored).get("layers", []), graphics))
    stacks = [(live, "")]
    if authored and effective and authored.get("layers") != effective.get("layers"):
        stacks.append((list(fills(authored["layers"], graphics)), " [authored]"))
    for layers, label in stacks:
        lint_stack(layers, result, label)
    recorded = Path(run["meshmaps"]) if run.get("meshmaps") else None
    bake = job / "meshmaps" / (recorded.name if recorded else str(resolution))
    if not bake.is_dir() and recorded is not None:
        bake = recorded
    for name in sets:
        try:
            maps = SetMaps(bake / name, resolution)
            regions = list(maps.regions())
            density = prep.get("sets", {}).get(name, {})
            density = density.get("texel_density_px_per_m", density.get("px_per_m"))
            # Judge noise size at the FINAL texture size (prepare's texture_size), not the 1K preview: a preview can't
            # show sub-texel noise, but the shipped 4K maps can (calibrated on approved Stilt v06).
            if not density:
                result.add("noise_texel_floor", "WARN", f"{name} has no prepared texel density.")
            painted = lint_targets(live, maps, regions, result, density, library, source, "")
            for layers, label in stacks[1:]:
                lint_targets(layers, maps, regions, result, density, library, source, label)
            dirty = check_coverage(tex, live, maps, run_sets.get(name, {}), result)
            check_relief(tex, maps, painted, intensity, result)
            check_source(tex, source, maps, regions, dirty, result)
        except (KeyError, OSError, ValueError) as exc:
            result.add("layer_empty", "FAIL", f"{name} cannot be evaluated ({exc}).")
    if source_present and not result.measurements.get("palette"):
        result.notes["palette_drift"] = "No comparable source basecolors with clean texels."
    if source_present and not result.measurements.get("emissive"):
        result.notes["emissive_kept"] = "No baked source emission found on covered texels."
    normals = result.measurements.get("normals", {})
    if normals:
        result.notes["relief"] = "Normal p90 " + ", ".join(f"{name} {stats['p90']:g}°" for name, stats in normals.items()) + "."
    elif sets:
        result.notes["relief"] = "No painted texels identified for measurement."
    for path in map(Path, references):
        try:
            result.measurements.setdefault("reference_normals", {})[str(path)] = measure_normals(read_image(path, "normal"))
        except (OSError, ValueError, RuntimeError) as exc:
            result.add("relief", "WARN", f"Reference {path.name} unavailable ({exc}).")
    _finish_empty(result)
    render_checks(job / "renders" / version, sets, intensity, result)
    rows = result.rows()
    return {"job": str(job), "version": version, "resolution": resolution, "brief_intensity": intensity,
            "status": max((r["status"] for r in rows), key=STATUS.get), "checks": rows,
            "measurements": result.measurements}


def markdown(report):
    def cell(text):
        return str(text).replace("|", r"\|").replace("\n", " ")
    lines = [f"# QA for {Path(report['job']).name} {report['version']}", "",
             f"**{report['status']}** · {report['resolution']} px · {report['brief_intensity']} brief", "",
             "| Check | Status | Reason | Fix |", "| --- | --- | --- | --- |"]
    for row in report["checks"]:
        lines.append("| " + " | ".join(cell(row[key]) for key in ("check", "status", "reason", "fix")) + " |")
    own = report["measurements"].get("normals", {})
    references = report["measurements"].get("reference_normals", {})
    if references:
        lines.extend(["", "| Output normal | p50 / p90 / p99 | Reference normal | p50 / p90 / p99 |",
                      "| --- | --- | --- | --- |"])
        for (name, stats), (ref, ref_stats) in zip_longest(own.items(), references.items(), fillvalue=("—", {})):
            percentiles = lambda data: " / ".join(f"{value:g}°" for value in data.values()) or "—"
            lines.append(f"| {cell(name)} | {percentiles(stats)} | {cell(ref)} | {percentiles(ref_stats)} |")
    details = [(row["check"], item) for row in report["checks"] for item in row["findings"]]
    if details:
        lines.extend(["", "## All findings", ""])
        lines.extend(f"- **{kind} · {item['status']}** {item['reason']}" for kind, item in details)
    return "\n".join(lines) + "\n"


EMPTY_ACC = {}


def _finish_empty(result):
    for path, (covered, texels) in sorted(EMPTY_ACC.items()):
        mean = covered / texels if texels else 0.0
        if mean < 0.0005:
            result.add("layer_empty", "FAIL", f"{path} covers {mean:.3%} of its targets across all sets (effectively empty).")
        elif mean < 0.005:
            result.add("layer_empty", "WARN", f"{path} covers {mean:.2%} of its targets across all sets (sparse; check it shows).")
    EMPTY_ACC.clear()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--job", required=True, type=Path)
    parser.add_argument("--version", required=True)
    parser.add_argument("--brief-intensity", choices=("light", "medium", "heavy"), default="light",
                        help="Default: light (report intensity and tilt without thresholds)")
    parser.add_argument("--reference-normal", nargs="+", action="extend", default=[])
    parser.add_argument("--graphic-material", action="append", default=[], help="Add a graphic material name")
    parser.add_argument("--json", type=Path, help="Also write JSON to this path")
    args = parser.parse_args()
    if not re.fullmatch(r"v\d+(?:_1k)?", args.version):
        parser.error("--version must use vNN or vNN_1k")
    if not args.job.is_dir():
        parser.error("--job must be an existing job directory")
    report = run_qa(args.job, args.version, args.brief_intensity, args.reference_normal, args.graphic_material)
    rendered = markdown(report)
    encoded = json.dumps(report, indent=2, allow_nan=False) + "\n"
    qa = args.job / "qa"
    qa.mkdir(exist_ok=True)
    (qa / f"{args.version}.json").write_text(encoded)
    (qa / f"{args.version}.md").write_text(rendered)
    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(encoded)
    print(rendered.split("\n## All findings", 1)[0].rstrip())
    return int(report["status"] == "FAIL")


if __name__ == "__main__":
    raise SystemExit(main())
