# Converts the supplied "HD Portal Gun.blend" into the in-game device model (src/assets/models/device.glb).
# Needs Blender's Python module:  python3 -m venv /tmp/bpy && /tmp/bpy/bin/pip install bpy
# Run (bpy reads its own command line, so paths go in environment variables, and the script must not be
# named after a stdlib module):
#   env -i HOME=$HOME PATH=/usr/bin:/bin BLEND="HD Portal Gun.blend" OUT=src/assets/models /tmp/bpy/bin/python3 tools/convert-hd-gun.py
# What it does: drops lights and camera, downsizes the four 4096 px PBR maps to 1024 px (the glTF exporter packs
# metalness + roughness into one map and writes JPEG), and paints the real-world trademark decals (two iris logos
# and a wordmark) out of the colour map with nearby clean shell texture. Output: OUT/device.glb (~0.9 MB).
import os, bpy
import numpy as np
bpy.ops.wm.open_mainfile(filepath=os.environ["BLEND"])
out = os.path.abspath(os.environ["OUT"])
tmp = os.environ.get("TMPDIR", "/tmp")
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
for im in list(bpy.data.images):
    if im.size[0] > 1024: im.scale(1024, 1024)
    if 'Albedo' in im.name:
        W = im.size[0]
        px = np.array(im.pixels[:], dtype=np.float32).reshape(W, W, 4)   # rows from the bottom
        def patch(x0, y0, x1, y1, dx, dy):   # rectangle in top-left image coords, copied from (dx, dy) away
            r0, r1 = W - y1, W - y0
            px[r0:r1, x0:x1] = px[r0 - dy:r1 - dy, x0 + dx:x1 + dx]
        patch(602, 422, 662, 482, 72, 0)
        patch(802, 618, 862, 678, -122, -40)
        patch(505, 936, 590, 970, 0, -62)
        im.pixels[:] = px.ravel(); im.update()
        path = os.path.join(tmp, 'portalgun_albedo_clean.png')
        im.filepath_raw = path; im.file_format = 'PNG'; im.save()
        # the exporter reads packed image data, so swap the edited file in
        clean = bpy.data.images.load(path)
        for m in bpy.data.materials:
            if m.node_tree:
                for n in m.node_tree.nodes:
                    if n.type == 'TEX_IMAGE' and n.image == im: n.image = clean
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'device.glb'), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88,
    export_apply=True, export_cameras=False, export_lights=False, export_animations=False, export_materials='EXPORT')
