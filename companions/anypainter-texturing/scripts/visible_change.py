"""Measure how visibly a weathered render differs from its source render (same camera), per view.

python visible_change.py RENDER_DIR [--json OUT.json]
Pairs files named *_source.png / *_weathered.png (the pipeline's `render --source` naming; also accepts
<view>_source.png + <view>_weathered.png in any sub-folder). For each view it reports, over the asset pixels only
(background found by flood fill from the image border through smooth, unchanged pixels):
  changed_frac   share of asset pixels whose luminance moved by > 8/255   (is anything happening?)
  strong_frac    share moved by > 24/255                                     (does it read at a glance?)
  mean_dl        mean |Δ luminance| in /255
  detail_ratio   high-frequency energy weathered / source  (> 1 = surface breakup was added)
  chroma_shift   mean |Δ chroma| in /255                     (colour change, e.g. rust, posters)
Calibration (2026-11-28, 1K overview renders):
  Stilt v06, approved by Kenneth as heavy wear:   strong_frac 0.48-0.51, mean_dl 27-30, changed_frac 0.72-0.86
  Shell skill-test v1, rejected ("doesn't look like you started yet"): strong_frac 0.04-0.17, mean_dl 6-16
  identical images: all 0
So a heavy/worn brief should clear roughly strong_frac >= 0.30 and mean_dl >= 20 on the overview; light wear can sit
lower. detail_ratio did not separate approved from rejected (it is reported, not a criterion). These numbers are
evidence for the reviewer, not a verdict on their own.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


def _load(path):
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)


def _lum(rgb):
    return rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def _chroma(rgb):
    return rgb.max(-1) - rgb.min(-1)


def asset_mask(src, wet):
    """Background = border-connected region that is smooth in the source and unchanged in the weathered render."""
    l = _lum(src)
    gy, gx = np.gradient(l)
    smooth = np.hypot(gx, gy) < 1.5
    same = np.abs(_lum(wet) - l) < 1.0
    labels, _ = ndimage.label(smooth & same)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    background = np.isin(labels, border[border > 0])
    return ndimage.binary_opening(~background, iterations=2)


def measure(src_path, wet_path):
    src, wet = _load(src_path), _load(wet_path)
    if src.shape != wet.shape:
        raise ValueError(f"size mismatch: {src_path} vs {wet_path}")
    mask = asset_mask(src, wet)
    dl = np.abs(_lum(wet) - _lum(src))[mask]
    hp = lambda img: _lum(img) - ndimage.gaussian_filter(_lum(img), 2.0)
    detail = (np.std(hp(wet)[mask]) + 1e-6) / (np.std(hp(src)[mask]) + 1e-6)
    return {"asset_px": int(mask.sum()),
            "changed_frac": round(float((dl > 8).mean()), 3),
            "strong_frac": round(float((dl > 24).mean()), 3),
            "mean_dl": round(float(dl.mean()), 2),
            "detail_ratio": round(float(detail), 2),
            "chroma_shift": round(float(np.abs(_chroma(wet) - _chroma(src))[mask].mean()), 2)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("render_dir", type=Path)
    ap.add_argument("--json", type=Path)
    a = ap.parse_args()
    results = {}
    for wet in sorted(a.render_dir.rglob("*_weathered.png")):
        src = wet.with_name(wet.name.replace("_weathered.png", "_source.png"))
        if src.is_file():
            results[wet.name.replace("_weathered.png", "")] = measure(src, wet)
    if not results:
        raise SystemExit(f"no *_source.png / *_weathered.png pairs under {a.render_dir}")
    text = json.dumps(results, indent=1)
    if a.json:
        a.json.write_text(text)
    print(text)


if __name__ == "__main__":
    main()
