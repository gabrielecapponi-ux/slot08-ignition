"""Sculpt the fieldstone used for the trackside rock instances. Run with Blender -b -P."""
import json
from pathlib import Path

import bpy
from mathutils import Vector, noise

bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3)
mesh = bpy.context.object.data
mesh.name = "Split fieldstone"
for vertex in mesh.vertices:
    p = vertex.co.copy()
    relief = noise.fractal(p * 2.2 + Vector((2, 5, 11)), 1., 2., 3)
    p *= .95 + relief * .14
    # A bedding plane and a broken shoulder interrupt the spherical silhouette.
    p.z = min(p.z, .68 + .20 * p.x - .08 * p.y)
    p.x = min(p.x, .75 - .28 * p.z + .16 * p.y)
    vertex.co = (.62 * p.x, .43 * p.y, .33 * p.z + .16)
mesh.update()

positions, texcoords = [], []
for face in mesh.polygons:
    axis = max(range(3), key=lambda i: abs(face.normal[i]))
    for index in face.vertices:
        x, y, z = mesh.vertices[index].co
        positions.extend((x, z, -y))
        u, v = ((y, z), (x, z), (x, y))[axis]
        texcoords.extend((u * 1.6, v * 1.6))

output = Path(__file__).resolve().parents[1] / "src/render/outcrop-mesh.js"
with output.open("w") as stream:
    stream.write("// Generated with Blender by blender/outcrop.py.\n")
    for name, values in (("outcropPositions", positions), ("outcropUVs", texcoords)):
        stream.write("export const " + name + "=")
        json.dump([round(x, 4) for x in values], stream, separators=(",", ":"))
        stream.write(";\n")
