# Converts the supplied device STEP model to src/assets/models/device.glb (per-part meshes, decimated).
# Usage: python3 tools/convert-device.py "Portal Gun.STEP" src/assets/models/device.glb 36000 [fine]
# The STEP is meshed finely (curvature-driven) first and then decimated to the target, which keeps
# small CAD details (prong joints, cable clips, barrel rings) that a coarse mesh loses.
# Needs: pip install gmsh trimesh scipy fast-simplification (and libglu1-mesa for gmsh).
import gmsh, sys, numpy as np, trimesh
gmsh.initialize(); gmsh.option.setNumber("General.Terminal", 0)
gmsh.model.occ.importShapes(sys.argv[1]); gmsh.model.occ.synchronize()
xmin,ymin,zmin,xmax,ymax,zmax = gmsh.model.getBoundingBox(-1,-1)
size = max(xmax-xmin, ymax-ymin, zmax-zmin)
fine = len(sys.argv) > 4 and sys.argv[4] == 'fine'
gmsh.option.setNumber("Mesh.MeshSizeMin", size*(0.002 if fine else 0.004)); gmsh.option.setNumber("Mesh.MeshSizeMax", size*(0.01 if fine else 0.035))
gmsh.option.setNumber("Mesh.MeshSizeFromCurvature", 24 if fine else 10)
gmsh.model.mesh.generate(2)
tags, coords, _ = gmsh.model.mesh.getNodes()
idx = {t:i for i,t in enumerate(tags)}; P = coords.reshape(-1,3)
parts = []
for d,t in gmsh.model.getEntities(3):
    tris = []
    for (sd, st) in gmsh.model.getBoundary([(d,t)], oriented=False):
        et, _, en = gmsh.model.mesh.getElements(2, abs(st))
        for e, n in zip(et, en):
            if e == 2: tris.append(np.array([idx[x] for x in n]).reshape(-1,3))
    if not tris: continue
    F = np.vstack(tris); used = np.unique(F); remap = -np.ones(len(P), int); remap[used] = np.arange(len(used))
    m = trimesh.Trimesh(P[used], remap[F], process=True)
    m.fix_normals()
    parts.append((t, m))
gmsh.finalize()
total = sum(len(m.faces) for _,m in parts); print("raw tris", total)
import fast_simplification
target = int(sys.argv[3]); scene = trimesh.Scene()
for t, m in parts:
    keep = max(60, int(len(m.faces) * target / total))
    if len(m.faces) > keep:
        v, f = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_count=keep)
        m = trimesh.Trimesh(v, f, process=True); m.fix_normals()
    # mm -> metres, centre at origin
    m.apply_translation([-0.0, -(ymin+ymax)/2, -(zmin+zmax)/2]); m.apply_scale(0.001)
    scene.add_geometry(m, node_name=f"part{t}", geom_name=f"part{t}")
print("final tris", sum(len(g.faces) for g in scene.geometry.values()))
scene.export(sys.argv[2])
