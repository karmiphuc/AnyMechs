"""Measure tangent-space normal tilt over covered texels.

python normal_strength.py NORMAL.png [MASK.npy] [--dx]
Reference (2026-11-28): Kenneth's Painter Stilt ceramic p50 32° / p90 63°.
Shell v06 p50 0° / p90 0°, and v08 p50 7° / p90 16° at 1K.
The green-channel convention (DirectX or OpenGL) has no effect on tilt.
"""
import argparse
from pathlib import Path
import sys

import numpy as np


def measure_normals(encoded, mask=None):
    vectors = encoded[..., :3] * 2 - 1
    if mask is None:
        mask = np.linalg.norm(vectors, axis=-1) > 0.5
    if not mask.any():
        raise ValueError("No covered normal texels")
    tilt = np.degrees(np.arccos(np.clip(vectors[..., 2][mask], -1, 1)))
    return {f"p{percentile}": round(float(value), 1)
            for percentile, value in zip((50, 90, 99), np.percentile(tilt, (50, 90, 99)))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("normal", type=Path)
    parser.add_argument("mask", nargs="?", type=Path)
    parser.add_argument("--dx", action="store_true")
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[4]
    sys.path[:0] = [str(repo), str(repo / "sim")]
    from weathering_tex.materials import read_image

    mask = np.load(args.mask).astype(bool) if args.mask else None
    print(measure_normals(read_image(args.normal, "normal"), mask))


if __name__ == "__main__":
    main()
