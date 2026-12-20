"""Convert a baked WebGPU pose to an inspectable Blender mesh per rigid assembly."""
import json
import sys
import math
from pathlib import Path
import bpy
import numpy as np
from mathutils import Euler

base = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
material = bpy.data.materials.new('Factory paint')
material.use_nodes = True
nodes = material.node_tree.nodes
paint = nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Paint'
bsdf = nodes.get('Principled BSDF')
material.node_tree.links.new(paint.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.45
bsdf.inputs['Metallic'].default_value = 0.26

with open(base.with_suffix('.bin'), 'rb') as stream:
    for name, n in json.loads(base.with_suffix('.json').read_text()):
        if not n:
            continue
        rows = np.fromfile(stream, dtype='<f4', count=9*n).reshape(-1, 9)
        # Weld coincident positions for adjacency, keeping the original
        # corner normals and explicit splits on hard edges.
        points, idx = np.unique(rows[:, :3], axis=0, return_inverse=True)
        ids = idx.reshape(-1, 3)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(points.tolist(), [], ids.tolist(), shade_flat=False)
        mesh.update()
        if len(mesh.loops) != n:
            raise RuntimeError('Triangle mismatch in ' + name)
        mesh.normals_split_custom_set(rows[:, 3:6].tolist())
        color = mesh.color_attributes.new(name='Paint', type='FLOAT_COLOR', domain='CORNER')
        rgba = np.ones((n, 4), dtype=np.float32)
        rgba[:, :3] = rows[:, 6:9]
        color.data.foreach_set('color', rgba.ravel())
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
        obj.show_name = False

# Frame the complete facing side of the assembly on first open.
bpy.context.view_layer.update()
height = max(o.bound_box[i][2] for o in scene.objects for i in range(8))
for area in bpy.context.screen.areas:
    if area.type != 'VIEW_3D':
        continue
    view = area.spaces.active
    view.shading.color_type = 'VERTEX'
    view.overlay.show_overlays = False
    view.region_3d.view_location = (0, 0, height * .49)
    view.region_3d.view_distance = 2.3 * height
    view.region_3d.view_rotation = Euler((math.radians(79), 0, math.radians(144))).to_quaternion()

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(base.with_suffix('.blend')), compress=True)
