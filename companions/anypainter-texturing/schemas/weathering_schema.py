"""Stage 0 schema draft for the weathering suite.

One typed contract shared by the editor, the natural-language layer, the job service and
workers. Manual controls and LLM tool calls both produce `Operation`s; operations produce a
`RecipeDiff` against a base project revision. Run this file to export JSON Schemas into
schemas/json/.

Status: DRAFT (Stage 0). Field names are expected to change before Stage 2 freezes them.
"""
from __future__ import annotations

import json
from enum import Enum
from pathlib import Path
from typing import Annotated, Literal, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator

SCHEMA_VERSION = "0.1.0"

Sha256 = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
StableId = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_]*_[0-9A-Za-z]{6,}$",
                                description="Prefixed stable ID, e.g. part_01HZX3; survives renames")]
Unit01 = Annotated[float, Field(ge=0.0, le=1.0)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------------------------------------------------------------- artifacts & asset

class ArtifactRef(Strict):
    """Content-addressed file. The UI never depends on a worker filesystem path."""
    sha256: Sha256
    media_type: str
    bytes: int
    role: str = Field(description="e.g. source_blend, sim_mesh, export_mesh, field, texture")


class GeometryRevision(Strict):
    source: ArtifactRef
    pose: Literal["rest"] | str = Field("rest", description="'rest' or '<action>@<frame>'")
    units: Literal["m"] = "m"
    up_axis: Literal["+Z"] = "+Z"
    sim_mesh: ArtifactRef | None = None
    export_mesh: ArtifactRef | None = None
    sim_edge_length_m: float | None = None
    revision_hash: Sha256 | None = Field(None, description="hash of everything above; cache key input")


class Part(Strict):
    id: StableId
    display_name: str
    source_object: str = Field(description="name in the source file at import time (data, not identity)")
    deliverable: bool = True
    collider: bool = True
    triangle_count: int


class PreparationIssue(Strict):
    code: Literal["missing_uv", "uv_overlap_intentional", "uv_overlap_accidental", "missing_texture",
                  "degenerate_faces", "non_manifold", "negative_scale", "unsupported_shader_node",
                  "low_texel_density", "unnamed_part", "newer_file_version"]
    severity: Literal["info", "warning", "blocking"]
    target_ids: list[StableId] = []
    detail: str
    auto_fix: str | None = Field(None, description="what preparation did or proposes")
    consequence: str | None = None


# ---------------------------------------------------------------- materials

class MaterialFamily(str, Enum):
    ceramic = "ceramic"
    painted_metal = "painted_metal"
    bare_metal = "bare_metal"
    rubber = "rubber"
    glass = "glass"
    carbon_composite = "carbon_composite"
    unknown = "unknown"


class CoatingLayer(Strict):
    family: MaterialFamily
    thickness_um: float = Field(ge=0)


class PhysicalProperties(Strict):
    """Stored separately from optical PBR values. Roughness is never used as a proxy."""
    substrate: MaterialFamily
    coatings: list[CoatingLayer] = Field(default_factory=list, description="outermost last")
    contact_angle_receding_deg: float = Field(ge=0, le=180)
    contact_angle_advancing_deg: float = Field(ge=0, le=180)
    retention_kg_m2: float = Field(ge=0)
    absorption_rate_kg_m2_s: float = Field(0.0, ge=0)
    hardness_mohs: float | None = Field(None, ge=0, le=10)
    corrosion_susceptibility: Unit01 = 0.0
    growth_suitability: Unit01 = 0.0


class OpticalSource(Strict):
    base_color: ArtifactRef | tuple[float, float, float] | None = None
    roughness: ArtifactRef | float | None = None
    metallic: ArtifactRef | float | None = None
    normal: ArtifactRef | None = None
    normal_convention: Literal["opengl", "directx"] = "opengl"
    ao: ArtifactRef | None = None
    height: ArtifactRef | None = None
    emission: ArtifactRef | tuple[float, float, float] | None = None


class Provenance(Strict):
    origin: Literal["user", "inferred", "preset", "imported"]
    confidence: Unit01 | None = None
    note: str | None = None


class SurfaceAssignment(Strict):
    """A material card: a surface assignment, not a texture file."""
    id: StableId
    display_name: str
    part_ids: list[StableId]
    source_material: str | None = None
    optical: OpticalSource
    physical: PhysicalProperties | None = Field(None, description="None = unknown until assigned")
    provenance: list[Provenance]


# ---------------------------------------------------------------- selections, masks, environment

class Selection(Strict):
    id: StableId
    name: str
    part_ids: list[StableId] = []
    material_ids: list[StableId] = []
    painted_mask: ArtifactRef | None = None
    invert: bool = False


class Environment(Strict):
    gravity_m_s2: tuple[float, float, float] = (0.0, 0.0, -9.81)
    rain_mm_h: float = Field(10.0, ge=0)
    rain_direction: tuple[float, float, float] = (0.0, 0.0, -1.0)
    wind_m_s: tuple[float, float, float] = (0.0, 0.0, 0.0)
    exposure_s: float = Field(600.0, gt=0, description="simulated time; NOT a validated age clock")
    dry_down_max_s: float = 3600.0
    evaporation_kg_m2_s: float = 5e-5
    exposure_recipe: str | None = Field(None, description="e.g. 'wet_climate_40y' preset name; inspectable, not a clock")


class ScopePolicy(Strict):
    """Simulation scope and appearance scope are separate."""
    colliders: Selection | Literal["all"] = "all"
    emitters: Selection | Literal["environment"] = "environment"
    receivers: Selection | Literal["all"] = "all"
    appearance_target: Selection | Literal["all"] = "all"
    protected: list[Selection] = Field(default_factory=list, description="appearance-protected; still collide")


class MaskStack(Strict):
    ao_contribution: float = Field(0.0, ge=-1, le=1)
    cavity_contribution: float = Field(0.0, ge=-1, le=1)
    remap: tuple[float, float] = (0.0, 1.0)
    invert: bool = False
    imported_mask: ArtifactRef | None = None
    override_mask: ArtifactRef | None = Field(None, description="manual brush corrections; survive regeneration")
    drives_physics: bool = Field(False, description="if true, mask edits invalidate simulation")


class BlendMode(str, Enum):
    """Photoshop / Substance Painter style layer blend modes (Kenneth, 2026-11-24)."""
    normal = "normal"            # a.k.a. Replace when opacity = 1
    multiply = "multiply"
    screen = "screen"
    overlay = "overlay"
    soft_light = "soft_light"
    hard_light = "hard_light"
    linear_light = "linear_light"
    darken = "darken"
    lighten = "lighten"
    color_burn = "color_burn"
    linear_burn = "linear_burn"
    color_dodge = "color_dodge"
    linear_dodge = "linear_dodge"  # Add
    subtract = "subtract"
    divide = "divide"
    difference = "difference"
    exclusion = "exclusion"
    hue = "hue"                  # base_color only
    saturation = "saturation"    # base_color only
    color = "color"              # base_color only
    luminosity = "luminosity"    # base_color only


class NormalBlend(str, Enum):
    """Normals are directions, so color blend modes do not apply."""
    replace = "replace"
    combine_rnm = "combine_rnm"  # reoriented normal mapping: detail follows the base surface
    combine_udn = "combine_udn"
    whiteout = "whiteout"


ColorChannel = Literal["base_color", "roughness", "metallic", "height", "emission", "ao"]


class ChannelBlend(Strict):
    mode: BlendMode = BlendMode.normal
    opacity: Unit01 = 1.0


class Appearance(Strict):
    color: tuple[float, float, float] | None = Field(None, description="linear working space")
    color_texture: ArtifactRef | None = None
    roughness_delta: float = 0.0
    metallic_delta: float = 0.0
    normal_strength: float = 1.0
    opacity: Unit01 = Field(1.0, description="layer opacity; multiplies the mask and each channel opacity")
    channel_influence: dict[Literal["base_color", "roughness", "metallic", "normal", "height"], Unit01] = {}
    blend: dict[ColorChannel, ChannelBlend] = Field(
        default_factory=dict, description="per-channel blend; a missing base_color uses overlay "
                                         "(grime default), other missing channels use normal; opacity 1")
    normal_blend: NormalBlend = NormalBlend.combine_rnm
    blend_space: Literal["srgb", "linear"] = Field(
        "srgb", description="color blends evaluated on sRGB-encoded values to match Photoshop/Painter "
                            "results; 'linear' is physically additive. Scalar channels are always linear data.")


# ---------------------------------------------------------------- effects & layers

class RainParams(Strict):
    effect: Literal["rain_runoff"] = "rain_runoff"
    solver: Literal["particles", "film", "hybrid"] = "hybrid"
    stain_source: Literal["existing_dust", "corrosion_products", "none"] = "existing_dust"
    deposit_strength: float = 1.0


class OilParams(Strict):
    effect: Literal["oil_leak"] = "oil_leak"
    sources: list[tuple[StableId, tuple[float, float, float]]] = Field(description="(tri_id, barycentric)")
    viscosity_pa_s: float = 0.1
    amount_kg: float = 0.05
    sheen: Unit01 = 0.6


EffectParams = Annotated[Union[RainParams, OilParams], Field(discriminator="effect")]


class Layer(Strict):
    id: StableId
    name: str
    effect_version: str = "0.1.0"
    params: EffectParams
    seed: int = 0
    enabled: bool = True
    frozen: bool = Field(False, description="keeps simulated result; no longer follows upstream physics")
    group: str | None = None
    scope: ScopePolicy = ScopePolicy()
    mask: MaskStack = MaskStack()
    appearance: Appearance = Appearance()
    outputs: list[ArtifactRef] = []
    dependency_hash: Sha256 | None = None
    geometry_additions: list[StableId] = Field(default_factory=list, description="always listed in summaries")


class Project(Strict):
    schema_version: Literal["0.1.0"] = SCHEMA_VERSION
    id: StableId
    revision: int = Field(ge=0)
    geometry: GeometryRevision
    parts: list[Part]
    materials: list[SurfaceAssignment]
    selections: list[Selection] = []
    environment: Environment = Environment()
    process_order: list[StableId] = Field(default_factory=list, description="chronological physics order")
    appearance_order: list[StableId] = Field(default_factory=list, description="compositing order")
    layers: list[Layer] = []
    issues: list[PreparationIssue] = []


# ---------------------------------------------------------------- operations (tool contract)

class OpBase(Strict):
    transaction_id: str
    base_revision: int = Field(description="rejected if the project has moved past it")
    origin: Literal["manual", "language"]
    instruction: str | None = Field(None, description="original NL text when origin=language")


class AssignMaterial(OpBase):
    op: Literal["assign_material"] = "assign_material"
    part_ids: list[StableId]
    physical_preset: str | None = None
    physical: PhysicalProperties | None = None


class AddEffect(OpBase):
    op: Literal["add_effect"] = "add_effect"
    layer: Layer
    insert_process_index: int | None = None


class UpdateEffect(OpBase):
    op: Literal["update_effect"] = "update_effect"
    layer_id: StableId
    patch: dict = Field(description="JSON-merge-patch against the Layer; validated after apply")


class ReorderEffects(OpBase):
    op: Literal["reorder_effects"] = "reorder_effects"
    order: list[StableId]
    which: Literal["process", "appearance"]


class FreezeEffect(OpBase):
    op: Literal["freeze_effect"] = "freeze_effect"
    layer_id: StableId
    frozen: bool = True


class SetEnvironment(OpBase):
    op: Literal["set_environment"] = "set_environment"
    environment: Environment


Operation = Annotated[Union[AssignMaterial, AddEffect, UpdateEffect, ReorderEffects, FreezeEffect,
                            SetEnvironment], Field(discriminator="op")]


class Invalidation(Strict):
    layer_id: StableId
    level: Literal["recompose", "rebake", "resimulate"]
    reason: str


class RecipeDiff(Strict):
    transaction_id: str
    from_revision: int
    to_revision: int
    operations: list[Operation]
    invalidations: list[Invalidation]
    summary: str = Field(description="human-readable, includes geometry additions")


# ---------------------------------------------------------------- jobs

class JobSpec(Strict):
    """Transport-neutral: the same spec runs locally or on a remote worker."""
    job_id: str
    kind: Literal["prepare", "simulate", "bake", "export_unreal"]
    project_id: StableId
    project_revision: int
    inputs: list[ArtifactRef]
    layer_ids: list[StableId] = []
    quality: Literal["preview", "final"] = "final"
    backend: Literal["cpu", "cuda", "any"] = "any"
    output_profile: Literal["unreal_fbx_orm_v1", "glb_preview"] | None = None
    texture_sizes: list[Literal[4096, 2048, 1024]] = [4096, 2048, 1024]


class JobResult(Strict):
    job_id: str
    status: Literal["succeeded", "failed", "cancelled"]
    artifacts: list[ArtifactRef] = []
    metrics: dict[str, float] = {}
    versions: dict[str, str] = Field(default_factory=dict, description="solver, warp, blender, device")
    error: str | None = None


# ---------------------------------------------------------------- texel layer stack

Positive = Annotated[float, Field(gt=0, allow_inf_nan=False)]
Finite = Annotated[float, Field(allow_inf_nan=False)]
Vec3 = tuple[Finite, Finite, Finite]
TexelChannel = Literal["basecolor", "roughness", "metallic", "height", "ao", "emissive", "normal"]
MaskBlend = Literal["add", "min", "max"]
MaskInput = Literal["generator", "noise", "image", "constant"]


class NoiseV2(Strict):
    kind: Literal["fbm", "clouds", "cellular", "scratches", "moisture", "grunge"]
    scale_m: Positive = 1
    seed: Annotated[int, Field(ge=0, le=2147483647)] = 0
    octaves: Annotated[int, Field(ge=1, le=12)] = 3
    lacunarity: Positive = 2
    gain: Unit01 = 0.5
    contrast: Positive = 1
    low: Unit01 = 0
    high: Unit01 = 1
    feature: Literal["f1", "f2", "spots"] = "spots"
    direction: Vec3 | None = None
    width: Positive = 0.035
    stretch: Positive = 12

    @model_validator(mode="after")
    def check_noise(self):
        if self.high <= self.low:
            raise ValueError("noise high must exceed low")
        if self.direction is not None and not any(self.direction):
            raise ValueError("noise direction must be nonzero")
        return self


class GeneratorV2(Strict):
    kind: Literal["edge_wear", "cavity_dirt", "ao_dirt", "dust_top", "position_gradient",
                  "thickness", "light", "drip_streaks", "rim"]
    wear_level: Unit01 = 0.4
    width_m: Positive = 0.03
    rim_weight: Unit01 = 0
    contrast: Positive = 1
    breakup: NoiseV2 | None = None
    axis: Vec3 = (0, 0, 1)
    low: Unit01 = 0
    high: Unit01 = 1
    falloff: Positive = 1
    invert: bool = False
    noise: NoiseV2 | None = None
    stretch: Positive = 12
    length_m: Positive = 2
    # Curvature bake read by edge_wear / cavity_dirt. "broad" widens wear to panel-scale
    # rims; "both" takes the per-texel maximum of the fine and broad responses.
    curvature: Literal["fine", "broad", "both"] = "fine"

    @model_validator(mode="after")
    def check_generator(self):
        if self.high <= self.low or not any(self.axis):
            raise ValueError("generator high must exceed low and axis must be nonzero")
        if self.kind == "drip_streaks" and self.noise is None:
            raise ValueError("drip_streaks requires noise")
        return self


class MaskOpV2(Strict):
    kind: MaskInput | Literal["levels", "invert", "threshold", "smoothstep", "combine"]
    blend: BlendMode | MaskBlend | None = None
    opacity: Unit01 = 1
    generator: GeneratorV2 | None = None
    noise: NoiseV2 | None = None
    path: str | None = None
    value: Unit01 | None = None
    source: list[MaskOpV2] | None = None
    low: Unit01 = 0
    high: Unit01 = 1
    out_black: Unit01 = 0
    out_white: Unit01 = 1
    gamma: Positive = 1
    cutoff: Unit01 = 0.5

    @model_validator(mode="after")
    def check_mask(self):
        required = {"generator": "generator", "noise": "noise", "image": "path",
                    "constant": "value", "combine": "source"}
        for name, field in required.items():
            if field == "source":
                continue
            if (getattr(self, field) is not None) != (self.kind == name):
                raise ValueError(f"{field} is required on {name} masks only")
        accepts_source = self.kind == "combine" or (
            self.generator is not None and self.generator.kind == "drip_streaks")
        if self.source is not None and (not accepts_source or not self.source):
            raise ValueError("source must be a nonempty mask stack on combine or drip_streaks")
        if accepts_source and self.source is None:
            raise ValueError(f"{self.kind} requires a source mask stack")
        if self.kind in ("levels", "smoothstep") and self.high <= self.low:
            raise ValueError("mask high must exceed low")
        if self.blend in ("hue", "saturation", "color", "luminosity"):
            raise ValueError("mask blend must be scalar")
        return self


class MaterialRefV2(Strict):
    kind: Literal["constant", "patina", "uv_image"]
    name: str | None = None
    path: str | None = None
    paths: dict[TexelChannel | Literal["orm"], str] = Field(default_factory=dict)
    constants: dict[TexelChannel, Finite | Vec3] = Field(default_factory=dict)
    sharpness: Positive = 4
    projection: Literal["triplanar", "upright"] = "triplanar"  # upright: side faces keep world +Z up, never mirrored (text/graphics)
    upright_top: bool = False  # upright: also project top-down on up/down faces so the pattern wraps over tops
    offset_m: Vec3 = (0.0, 0.0, 0.0)  # world-space shift of the projection (moves where the tiles land)
    tile_size_m: Positive | None = None
    height_scale_m: Finite = 0.002
    height_zero: Unit01 = 0.5

    @model_validator(mode="after")
    def check_material(self):
        if self.kind == "patina" and not self.name:
            raise ValueError("PATINA material requires name")
        if self.kind == "uv_image" and not (self.path or self.paths):
            raise ValueError("UV material requires path or paths")
        for channel, value in self.constants.items():
            rgb = channel in ("basecolor", "emissive", "normal")
            if isinstance(value, tuple) != rgb:
                raise ValueError(f"{channel} requires {'three values' if rgb else 'one value'}")
            if channel != "height" and not all(0 <= v <= 1 for v in (value if rgb else (value,))):
                raise ValueError(f"{channel} constants must be in [0,1]")
        return self


class TexelBlendV2(Strict):
    enabled: bool = True
    opacity: Unit01 = 1
    blend: BlendMode | NormalBlend | Literal["add"] | None = None


class HSLFilterV2(Strict):
    kind: Literal["hsl"] = "hsl"
    hue: Finite = 0  # turns
    saturation: Annotated[float, Field(ge=-1, le=1)] = 0
    lightness: Annotated[float, Field(ge=-1, le=1)] = 0
    opacity: Unit01 = 1
    mask: list[MaskOpV2] = Field(default_factory=list)


class LayerScopeV2(Strict):
    name: Annotated[str, Field(min_length=1)]
    enabled: bool = True
    opacity: Unit01 = 1
    mask: list[MaskOpV2] = Field(default_factory=list)
    sets: list[str] = Field(default_factory=list)
    id_material: list[int | str] = Field(default_factory=list)
    id_object: list[int | str] = Field(default_factory=list)


class FillLayerV2(LayerScopeV2):
    kind: Literal["fill"] = "fill"
    material: MaterialRefV2
    channels: dict[TexelChannel, TexelBlendV2] = Field(default_factory=dict)
    filters: list[HSLFilterV2] = Field(default_factory=list)

    @model_validator(mode="after")
    def check_blends(self):
        for channel, spec in self.channels.items():
            mode = spec.blend
            if mode is None:
                continue
            if channel == "normal":
                allowed = mode in (*NormalBlend, "normal")
            elif channel == "height":
                allowed = mode in ("normal", "add", "linear_dodge")
            else:
                allowed = mode in (*BlendMode, "add") and (
                    channel in ("basecolor", "emissive")
                    or mode not in ("hue", "saturation", "color", "luminosity"))
            if not allowed:
                raise ValueError(f"{channel} cannot use {mode}")
        return self


class FolderV2(LayerScopeV2):
    """Pass-through group. Its mask and opacity multiply each child's coverage."""
    kind: Literal["folder"] = "folder"
    layers: list[Annotated[FillLayerV2 | FolderV2, Field(discriminator="kind")]]


class LayerStackV2(Strict):
    version: Literal[2] = 2
    resolution: Annotated[int, Field(gt=0)] | None = None
    basecolor_space: Literal["srgb", "linear"] = "srgb"
    height_normal_strength: Annotated[float, Field(ge=0, allow_inf_nan=False)] = 1
    materials_dir: str | None = None
    layers: list[Annotated[FillLayerV2 | FolderV2, Field(discriminator="kind")]]


def export_json_schemas(out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    from pydantic import TypeAdapter
    written = []
    for name, model in {"project": Project, "operation": TypeAdapter(Operation),
                        "recipe_diff": RecipeDiff, "job_spec": JobSpec, "job_result": JobResult,
                        "layer_stack_v2": LayerStackV2}.items():
        schema = model.model_json_schema() if isinstance(model, type) else model.json_schema()
        p = out_dir / f"{name}.schema.json"
        p.write_text(json.dumps(schema, indent=2))
        written.append(p)
    return written


if __name__ == "__main__":
    for p in export_json_schemas(Path(__file__).parent / "json"):
        print("wrote", p)
