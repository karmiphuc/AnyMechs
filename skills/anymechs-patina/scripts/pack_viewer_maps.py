"""Patina's PNG export -> the three files that the AnyMechs viewer loads for one metal.

  python pack_viewer_maps.py blue|rusty EXPORT_DIR OUT_DIR

Export with: patina export RECIPE.pat --profile png --normal gl --size 2048 (blue) or 1024 (rusty) -o EXPORT_DIR
Needs Pillow; Patina's own Python has it.
"""
import glob
import os
import sys

from PIL import Image

FILES = {
    "blue": (2048, "blue_metal_plate_diff_2k", "blue_metal_plate_arm_2k", "blue_metal_plate_nor_gl_2k"),
    "rusty": (1024, "rusty_metal_sheet_Diffuse", "rusty_metal_sheet_arm", "rusty_metal_sheet_nor_gl"),
}


def main(metal, export, out):
    size, *names = FILES[metal]

    def get(kind, mode):
        found = glob.glob(os.path.join(glob.escape(export), f"*_{kind}.png"))
        if len(found) != 1:
            sys.exit(f"Expected one *_{kind}.png in {export}, found {len(found)}")
        image = Image.open(found[0]).convert(mode)
        if image.size != (size, size):
            sys.exit(f"{found[0]} is {image.size[0]} x {image.size[1]}. The viewer's {metal} metal is {size} x {size}")
        return image

    arm = Image.merge("RGB", [get(kind, "L") for kind in ("ao", "roughness", "metallic")])
    os.makedirs(out, exist_ok=True)
    for name, image in zip(names, (get("albedo", "RGB"), arm, get("normal", "RGB"))):
        image.save(os.path.join(out, name + ".jpg"), quality=93, subsampling=0)
        print(os.path.join(out, name + ".jpg"))


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in FILES:
        sys.exit(__doc__)
    main(*sys.argv[1:])
