"""Compose a LayerStackV2 JSON from a short plan of recipes (deterministic; no model calls).

python compose_stack.py PLAN.json OUT_STACK.json [--recipes DIR] [--validate]

PLAN.json:
{
  "materials_dir": "/abs/path/to/anypainter/materials",  # PATINA / imported material library
  "world_scale": 0.12,                                  # multiplies every *_m distance (noise, tiles,
                                                        #   drip length, offsets). 1.0 = recipes as tuned
                                                        #   on a 30 m asset; default = asset_height_m / 30
  "job": "work/jobs/my_asset",                           # relative to cwd; optional density lookup
  "min_texel_m": 0.008,                                 # optional explicit metres per texel
  "source_tex": "work/jobs/my_asset/source_tex/1024",     # replaces {SOURCE_TEX}; relative to cwd
  "asset_height_m": 3.6,                                # used for the default world_scale
  "basecolor_space": "srgb", "height_normal_strength": 0.85, "resolution": null,
  "layers": [                                           # bottom -> top, like Painter's stack read upward
    {"recipe": "off_white_enamel_aged", "id_material": ["M_Shell_Ceramic"]},
    {"recipe": "poster_collage", "id_material": ["M_Shell_Ceramic"], "opacity": 0.71,
     "tile_size_m": 1.2},                               # absolute override wins over world_scale
    {"recipe": "rust_runoff", "opacity_scale": 0.7,
     "child_targets": {"Rust bleed from chips and seams": {"id_material": ["M_Shell_Ceramic"]}},
     "drop_children": ["Lower-leg corrosion"]},
    {"recipe": "deposits__cavity_seam_grime", "sets": ["body"]},
    {"layer": { ...a raw FillLayerV2/FolderV2 node... }}  # escape hatch for custom layers
  ]
}
Per-entry options: id_material / id_object / sets (targets on the top node), name, enabled, opacity (absolute),
opacity_scale (multiplies the node's and every child's opacity: e.g. "rust down 30%" = 0.7), blend
({channel: mode} on the top node), materials ({old_name: new_name} swaps PATINA materials anywhere inside),
basecolor ({layer_name: [r,g,b]} sRGB constant overrides), tile_size_m (absolute, first material found),
child_targets ({child_name: {id_material, id_object, sets, opacity, enabled, name}} for direct children),
drop_children ([names]), seed_offset (int added to every noise seed), patch ({layer_name: {fields...}} anywhere
in the recipe, including its root), and filters (append HSL filters to the top fill). Use patch to add filters to a
fill inside a folder. Patches run after scaling and other overrides, against the original recipe names.
Nested dicts merge, while lists and scalars replace. Patch distances are in absolute metres.

The minimum noise size is 15 times min_texel_m, or 15 / px_per_m if supplied directly. With job and neither
override, use the lowest prepared set density, adjusted to resolution (or the job's latest successful bake,
or the preparation size if no bake exists). The guard applies to the finished stack, including custom layers,
and reports each clamp in the JSON summary's warnings array.
"""
import argparse
import copy
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_RECIPES = HERE.parent / "recipes"
REFERENCE_HEIGHT_M = 30.0
MIN_NOISE_TEXELS = 15
METRE_KEYS = ("scale_m", "tile_size_m", "length_m", "width")  # noise width is in metres too


def _walk(node, fn):
    fn(node)
    if isinstance(node, dict):
        for v in node.values():
            _walk(v, fn)
    elif isinstance(node, list):
        for v in node:
            _walk(v, fn)


def _scale_metres(node, factor):
    def fn(n):
        if isinstance(n, dict):
            for k in METRE_KEYS:
                if isinstance(n.get(k), (int, float)) and not isinstance(n.get(k), bool):
                    n[k] = round(n[k] * factor, 6)
            if isinstance(n.get("offset_m"), list):
                n["offset_m"] = [round(v * factor, 6) for v in n["offset_m"]]
    _walk(node, fn)


def _layers(node):
    """Every fill/folder node inside (including itself)."""
    out = []
    def fn(n):
        if isinstance(n, dict) and n.get("kind") in ("fill", "folder"):
            out.append(n)
    _walk(node, fn)
    return out


def _apply(entry, node):
    for key in ("id_material", "id_object", "sets"):
        if key in entry:
            node[key] = entry[key]
    for key in ("name", "enabled"):
        if key in entry:
            node[key] = entry[key]
    if "opacity_scale" in entry:
        for n in _layers(node):
            n["opacity"] = round(float(n.get("opacity", 1.0)) * entry["opacity_scale"], 4)
    if "opacity" in entry:
        node["opacity"] = entry["opacity"]
    if "blend" in entry and node.get("kind") == "fill":
        for ch, mode in entry["blend"].items():
            node.setdefault("channels", {}).setdefault(ch, {})["blend"] = mode
    swaps = entry.get("materials", {})
    colours = entry.get("basecolor", {})
    for n in _layers(node):
        mat = n.get("material")
        if mat and mat.get("name") in swaps:
            mat["name"] = swaps[mat["name"]]
        if mat and n.get("name") in colours:
            mat.setdefault("constants", {})["basecolor"] = list(colours[n["name"]])
    if "tile_size_m" in entry:
        for n in _layers(node):
            if n.get("material", {}).get("kind") == "patina":
                n["material"]["tile_size_m"] = entry["tile_size_m"]
                break
    if node.get("kind") == "folder":
        drop = set(entry.get("drop_children", []))
        node["layers"] = [c for c in node["layers"] if c.get("name") not in drop]
        for child in node["layers"]:
            for key, value in entry.get("child_targets", {}).get(child.get("name"), {}).items():
                child[key] = value
    if "seed_offset" in entry:
        def fn(n):
            if isinstance(n, dict) and isinstance(n.get("seed"), int) and "kind" in n:
                n["seed"] = (n["seed"] + int(entry["seed_offset"])) % 2147483647
        _walk(node, fn)
    return node


def _merge(target, patch):
    for key, value in patch.items():
        if isinstance(target.get(key), dict) and isinstance(value, dict):
            _merge(target[key], value)
        else:
            target[key] = copy.deepcopy(value)


def _positive(value, name):
    if not math.isfinite(value) or value <= 0:
        raise ValueError(f"{name} must be finite and positive")
    return value


def _noise_floor(plan):
    if "min_texel_m" in plan:
        return MIN_NOISE_TEXELS * _positive(plan["min_texel_m"], "min_texel_m")
    if "px_per_m" in plan:
        return MIN_NOISE_TEXELS / _positive(plan["px_per_m"], "px_per_m")
    if not plan.get("job"):
        return None
    job = Path(plan["job"])
    report = json.loads((job / "prepared/prepare_report.json").read_text())
    density = min(data.get("texel_density_px_per_m", data.get("px_per_m")) for data in report["sets"].values())
    resolution = plan.get("resolution")
    if resolution is None and (job / "job.json").is_file():
        history = json.loads((job / "job.json").read_text())["history"]
        resolution = next((event["res"] for event in reversed(history)
                           if event["step"] == "bake" and event["status"] in {"ok", "cached"}), None)
    size = report["texture_size"]
    return MIN_NOISE_TEXELS * size / _positive(density * (size if resolution is None else resolution), "px_per_m")


def compose(plan, recipes_dir=DEFAULT_RECIPES, *, warnings=None):
    recipes_dir = Path(recipes_dir)
    height = plan.get("asset_height_m")
    scale = plan.get("world_scale", (height / REFERENCE_HEIGHT_M) if height else 1.0)
    layers = []
    for entry in plan["layers"]:
        if "layer" in entry:
            node = copy.deepcopy(entry["layer"])
        else:
            path = recipes_dir / f"{entry['recipe']}.json"
            if not path.is_file():
                known = sorted(p.stem for p in recipes_dir.glob("*.json"))
                raise SystemExit(f"unknown recipe {entry['recipe']!r}; known: {', '.join(known)}")
            recipe = json.loads(path.read_text())
            node = copy.deepcopy(recipe["node"])
            factor = scale * REFERENCE_HEIGHT_M / recipe.get("reference_world_height_m", REFERENCE_HEIGHT_M)
            _scale_metres(node, factor)
            original_names = [(layer, layer.get("name")) for layer in _layers(node)]
            _apply(entry, node)
            active_layers = {id(layer) for layer in _layers(node)}
            for name, patch in entry.get("patch", {}).items():
                matches = [layer for layer, original in original_names if original == name and id(layer) in active_layers]
                if not matches:
                    raise ValueError(f"Patch layer {name!r} not found in recipe {entry['recipe']!r}")
                for layer in matches:
                    _merge(layer, patch)
        if entry.get("filters"):
            if node["kind"] != "fill":
                raise ValueError("Top-level filters require a fill; patch a fill inside a folder")
            node.setdefault("filters", []).extend(copy.deepcopy(entry["filters"]))
        layers.append(node)

    floor = _noise_floor(plan)
    noise_kinds = {"fbm", "clouds", "cellular", "scratches", "moisture", "grunge"}

    def finalize(item, path):
        if isinstance(item, dict):
            if item.get("kind") in ("uv_image", "image") and item.get("path") == "{SOURCE_TEX}":
                source = plan.get("source_tex")
                if not source:
                    raise ValueError("{SOURCE_TEX} requires a source_tex directory in the plan")
                item["path"] = str(Path(source).resolve())  # relative paths resolve from the working directory
            if floor is not None and item.get("kind") in noise_kinds:
                for key in ("scale_m", "width"):
                    if key == "width" and key not in item:
                        uses_width = item["kind"] == "scratches" or (
                            item["kind"] == "cellular" and item.get("feature", "spots") == "spots")
                        if not uses_width:
                            continue
                    old = item.get(key, 1.0 if key == "scale_m" else 0.035)
                    if 0 <= old < floor:
                        item[key] = floor
                        if warnings is not None:
                            warnings.append(f"{path}.{key}: {old:g} m raised to {floor:g} m ({MIN_NOISE_TEXELS} texels)")
            for key, value in item.items():
                finalize(value, f"{path}.{key}")
        elif isinstance(item, list):
            for index, value in enumerate(item):
                finalize(value, f"{path}[{index}]")

    finalize(layers, "layers")
    stack = {"version": 2, "basecolor_space": plan.get("basecolor_space", "srgb"),
             "height_normal_strength": plan.get("height_normal_strength", 0.85),
             "materials_dir": plan["materials_dir"], "layers": layers}
    if plan.get("resolution"):
        stack["resolution"] = plan["resolution"]
    return stack


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--recipes", type=Path, default=DEFAULT_RECIPES)
    ap.add_argument("--validate", action="store_true", help="validate with schemas.weathering_schema.LayerStackV2")
    a = ap.parse_args()
    warnings = []
    stack = compose(json.loads(a.plan.read_text()), a.recipes, warnings=warnings)
    if a.validate:
        repo = HERE.parents[3]
        sys.path[:0] = [str(repo), str(repo / "sim")]
        from schemas.weathering_schema import LayerStackV2
        LayerStackV2.model_validate(stack)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(stack, indent=1))
    print(json.dumps({"wrote": str(a.out), "layers": len(stack["layers"]), "warnings": warnings}))


if __name__ == "__main__":
    main()
