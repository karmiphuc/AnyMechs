"""Split an approved LayerStackV2 into reusable recipes (targets stripped, distances tagged with the asset height).

python extract_recipes.py STACK.json PREFIX --asset-height-m H [--accepted-by "Kenneth 2026-11-28"] [--out DIR]
Writes <out>/<prefix>__<layer>.json for each top-level layer and <prefix>__<folder>__<child>.json for folder children.
"""
import argparse
import copy
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def slug(name):
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")


def strip(node):
    node = copy.deepcopy(node)
    for key in ("id_material", "id_object", "sets"):
        node.pop(key, None)
    return node


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("stack", type=Path)
    ap.add_argument("prefix")
    ap.add_argument("--asset-height-m", type=float, required=True)
    ap.add_argument("--accepted-by", default="not recorded")
    ap.add_argument("--out", type=Path, default=HERE.parent / "recipes")
    a = ap.parse_args()
    stack = json.loads(a.stack.read_text())
    written = []

    def save(name, node):
        rec = {"recipe": name, "source": f"{a.stack.name} (accepted: {a.accepted_by})",
               "reference_world_height_m": a.asset_height_m, "node": strip(node)}
        (a.out / f"{name}.json").write_text(json.dumps(rec, indent=1))
        written.append(name)

    for layer in stack["layers"]:
        base = f"{a.prefix}__{slug(layer['name'])}"
        save(base, layer)
        if layer.get("kind") == "folder":
            for child in layer["layers"]:
                save(f"{base}__{slug(child['name'])}", child)
    print(json.dumps({"written": written}))


if __name__ == "__main__":
    main()
