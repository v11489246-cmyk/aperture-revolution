# Decimates a dense STL part by part (loose parts kept separate) for tools/convert-stl.mjs.
# Run with Blender's Python (bpy): SRC=<in.stl> OUT=<out.stl> TARGET=30000 FLOOR=300 python tools/decimate-stl.py
# The sentry mesh was made from Full_Sentry_turret.stl with TARGET=30000 FLOOR=300.
import bpy, os, bmesh
src, out, target = os.environ['SRC'], os.environ['OUT'], int(os.environ.get('TARGET', '16000'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.stl_import(filepath=src)
ob = bpy.context.selected_objects[0]; bpy.context.view_layer.objects.active = ob
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.001)
bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
total = sum(len(o.data.polygons) for o in obs)
for o in obs:
    n = len(o.data.polygons)
    ratio = min(1.0, max(target / total, int(os.environ.get("FLOOR","400")) / n))
    want = max(int(n * ratio), 1)
    for _ in range(5):
        cur = len(o.data.polygons)
        if cur <= want * 1.15: break
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = want / cur; m.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
        if len(o.data.polygons) >= cur * 0.97:
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.remove_doubles(threshold=0.05); bpy.ops.mesh.dissolve_degenerate(threshold=0.01)
            bpy.ops.mesh.dissolve_limited(angle_limit=0.06); bpy.ops.mesh.quads_convert_to_tris()
            bpy.ops.object.mode_set(mode='OBJECT')
            if len(o.data.polygons) >= cur * 0.97: break
    print('part', n, '->', len(o.data.polygons))
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.stl_export(filepath=out, ascii_format=False)
print('DONE', total, sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'))
