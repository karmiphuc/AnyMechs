"""Inspect print shells or bake joint-local parts for a Y-up walker. Run inside Blender."""
import argparse
import gzip
import json
import math
from pathlib import Path
import struct
import sys
import zipfile

import bpy
import numpy as np
from mathutils import Euler


def plates(path):
    if path.suffix.lower() == '.stl':
        yield path.name, path.read_bytes()
        return
    with zipfile.ZipFile(path) as archive:
        names = sorted(n for n in archive.namelist() if n.lower().endswith('.stl'))
        if not names or len(names) != len(set(names)):
            raise ValueError('Expected unique STL paths in the ZIP')
        for name in names:
            yield name, archive.read(name)


def read_stl(data):
    # Binary headers can also start with "solid".
    if len(data) >= 84 and len(data) == 84 + 50 * struct.unpack_from('<I', data, 80)[0]:
        dtype = [('normal', '<f4', 3), ('points', '<f4', 9), ('flags', '<u2')]
        tri = np.frombuffer(data, offset=84, dtype=dtype)['points'].reshape(-1, 3, 3)
    else:
        tokens = (line.split() for line in data.decode('ascii').splitlines())
        rows = [row[1:] for row in tokens if row and row[0].lower() == 'vertex']
        if any(len(row) != 3 for row in rows):
            raise ValueError('Malformed STL vertex')
        tri = np.array(rows, dtype='f4').reshape(-1, 3, 3)
    if not len(tri) or not np.isfinite(tri).all():
        raise ValueError('Empty or non-finite STL')
    return tri


def shells(tri):
    # Number islands before filtering collapsed facets.
    points, ids = np.unique(tri.reshape(-1, 3), axis=0, return_inverse=True)
    faces = ids.reshape(-1, 3)
    roots = np.arange(len(points))
    while True:
        labels = roots[faces]
        first = labels.min(1)
        if np.all(first == labels.max(1)):
            break
        np.minimum.at(roots, faces.ravel(), first.repeat(3))
        roots = roots[roots]
    labels = roots[faces[:, 0]]
    keys, counts = np.unique(labels, return_counts=True)
    order = np.argsort(labels, kind='stable')
    starts = counts.cumsum() - counts
    for i in np.argsort(-counts, kind='stable'):
        t = tri[order[starts[i]:starts[i] + counts[i]]].astype('f8')
        area = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        clean = t[np.any(area != 0, axis=1)]
        yield clean, len(t) - len(clean)


def local_space(tri, part, scale):
    rotation = Euler(tuple(map(math.radians, part.get('rotate', [0, 0, 0]))), 'XYZ')
    xyz = (tri - part['pivot']) @ np.array(rotation.to_matrix()).T
    xyz = xyz[:, :, [0, 2, 1]] * [scale, scale, -scale]
    if part.get('mirror_x'):
        xyz[:, :, 0] *= -1
        xyz = xyz[:, ::-1]
    xyz += part.get('offset', [0, 0, 0])
    if not np.isfinite(xyz).all():
        raise ValueError('Non-finite transform')
    return xyz


def simplify(tri, target, color, sharp_angle):
    if not isinstance(target, int) or target < 1 or not len(tri):
        raise ValueError('Need real triangles and a positive triangle budget')
    pos, ids = np.unique(tri.reshape(-1, 3), axis=0, return_inverse=True)
    mesh = bpy.data.meshes.new('STL')
    mesh.from_pydata(pos.tolist(), [], ids.reshape(-1, 3).tolist(), shade_flat=False)
    mesh.validate()
    obj = bpy.data.objects.new('STL', mesh)
    bpy.context.collection.objects.link(obj)
    try:
        if len(mesh.polygons) > target:
            decimate = obj.modifiers.new('Reduce', 'DECIMATE')
            decimate.ratio = target / len(mesh.polygons)
            decimate.use_collapse_triangulate = True
        result = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.copy()
    finally:
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    try:
        result.set_sharp_from_angle(angle=math.radians(sharp_angle))
        points = np.array([v.co[:] for v in result.vertices])
        ids = np.array([p.vertices[:] for p in result.polygons], dtype=int).reshape(-1, 3)
        normals = np.array([n.vector[:] for n in result.corner_normals]).reshape(-1, 3, 3)
    finally:
        bpy.data.meshes.remove(result)
    if not len(ids):
        raise ValueError('Decimation removed the part. Raise its budget.')
    xyz = points[ids]
    q = np.rint(xyz * 2048)
    if not np.isfinite(q).all() or q.min() < -32768 or q.max() > 32767:
        raise ValueError('Joint-local coordinate overflow. Check pivot, scale or split the part.')
    face = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    source = np.cross(xyz[:, 1] - xyz[:, 0], xyz[:, 2] - xyz[:, 0])
    keep = (face * source).sum(axis=1) > 0
    if not keep.any():
        raise ValueError('Part collapsed at field scale')
    # Very thin faces can turn after quantization. Keep the rig test's 60-degree
    # limit after packing the signed normal, with a small rounding margin.
    unit = face[keep] / np.linalg.norm(face[keep], axis=1, keepdims=True)
    smooth = normals[keep]
    aligned = (smooth * unit[:, None]).sum(axis=2) > .53
    smooth = np.where(aligned[:, :, None], smooth, unit[:, None])
    rows = np.empty((int(keep.sum()) * 3, 12), dtype='u1')
    rows[:, :6] = q[keep].astype('<i2').view('u1').reshape(-1, 6)
    rows[:, 6:9] = np.rint(smooth.reshape(-1, 3) * 127).astype('i1')
    rows[:, 9] = color
    rows[:, 10] = 215
    rows[:, 11] = np.argmax(np.abs(face[keep]), axis=1).repeat(3)
    return rows


def bake(recipe, selected, output):
    scale = float(recipe['metres_per_unit'])
    if not math.isfinite(scale) or scale <= 0 or not recipe['parts']:
        raise ValueError('Expected positive metres_per_unit and nonempty parts')
    surface = list(dict.fromkeys(p['paint'] for p in recipe['parts']))
    if len(surface) > 256:
        raise ValueError('Too many paints')
    header = {'surface': surface, 'parts': []}
    raw = bytearray()
    for part in recipe['parts']:
        key = (part['file'], part['shell'])
        if key not in selected:
            raise ValueError(f'Unknown plate/shell {key}')
        tier = part.get('tier', 0)
        if tier not in (0, 1, 2) or not part['joint']:
            raise ValueError('Expected joint and detail tier 0, 1 or 2')
        tri = local_space(selected[key], part, scale)
        color = surface.index(part['paint'])
        sharp = float(part.get('sharp_degrees', 42))
        if not 0 <= sharp <= 180:
            raise ValueError('Expected sharp_degrees in the range 0 to 180')
        near = simplify(tri, part['near'], color, sharp)
        far = simplify(tri, part['far'], color, sharp) if tier < 2 else near[:0]
        rows, idx = np.unique(np.vstack((near, far)).view('V12').ravel(), return_inverse=True)
        if len(rows) >= 65536:
            raise ValueError('Split the part or reduce triangle budgets')
        record = [part['joint'], tier, len(rows), len(near), len(far)]
        header['parts'].append(record)
        raw.extend(rows.tobytes())
        raw.extend(idx.astype('<u2').tobytes())
        print('packed', record, flush=True)
    line = json.dumps(header, separators=(',', ':')).encode('ascii') + b'\n'
    data = gzip.compress(b' ' * (len(line) % 2) + line + raw, mtime=0)
    with output.open('xb') as handle:
        handle.write(data)
    print(output, len(data), 'bytes')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('--recipe', type=Path)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    if bool(args.recipe) != bool(args.out):
        parser.error('Pass --recipe and --out together, or neither to inspect')
    if args.out and (args.out.suffix != '.mesh' or args.out.exists()):
        parser.error('Use a new .mesh output path')
    recipe = json.loads(args.recipe.read_text(encoding='utf-8-sig')) if args.recipe else None
    needed = {(p['file'], p['shell']) for p in recipe['parts']} if recipe is not None else set()
    selected = {}
    for name, data in plates(args.source):
        if recipe is not None and not any(n == name for n, _ in needed):
            continue
        for i, (tri, dropped) in enumerate(shells(read_stl(data))):
            if recipe is None:
                bounds = [tri.min((0, 1)).tolist(), tri.max((0, 1)).tolist()] if len(tri) else None
                print(json.dumps(dict(file=name, shell=i, triangles=len(tri), dropped=dropped, bounds=bounds)))
            elif (name, i) in needed:
                selected[name, i] = tri
    if recipe is not None:
        bake(recipe, selected, args.out)


if __name__ == '__main__':
    main()
