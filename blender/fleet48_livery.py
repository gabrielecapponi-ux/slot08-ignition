"""Import exactly the runtime-projected decal triangles, UVs and vertex colours.
Shared source atlas; never embeds nine copies into the race GLBs.
"""
import bpy,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
def install(source,identifier,root):
 path=Path(source)/'liveries48'/f'fleet-{identifier}.json'
 if not path.exists():return False
 data=json.loads(path.read_text());image=bpy.data.images.load(str(ROOT/data['atlas']),check_existing=True);image.colorspace_settings.name='sRGB'
 root.update_tag();bpy.context.view_layer.update();inverse=root.matrix_world.inverted()
 for name,key,rough,coat in [('GT_factory_livery48','attributes',.29,.92),('GT_tyre_pad_print','tyreAttributes',.8,0)]:
  if key not in data:continue
  a=data[key];positions=a['position'];vertices=[tuple(inverse@Vector((positions[i],-positions[i+2],positions[i+1]))) for i in range(0,len(positions),3)]
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],[(i,i+1,i+2) for i in range(0,len(vertices),3)]);mesh.update()
  normal=a['normal'];normals=[tuple(inverse.to_3x3()@Vector((normal[i],-normal[i+2],normal[i+1]))) for i in range(0,len(normal),3)]
  for poly in mesh.polygons:poly.use_smooth=True
  mesh.normals_split_custom_set_from_vertices(normals)
  uv=mesh.uv_layers.new(name='Atlas UV');colors=mesh.color_attributes.new(name='Runtime pigment',type='FLOAT_COLOR',domain='POINT')
  for loop in mesh.loops:
   i=loop.vertex_index;uv.data[loop.index].uv=a['uv'][i*2:i*2+2]
  for i in range(len(vertices)):colors.data[i].color=(*a.get('color',[1]*len(positions))[i*3:i*3+3],1)
  material=bpy.data.materials.new('MAT_'+name);material.use_nodes=True;material.surface_render_method='DITHERED'
  nodes=material.node_tree.nodes;links=material.node_tree.links;bs=nodes.get('Principled BSDF')
  bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=rough;bs.inputs['Coat Weight'].default_value=coat;bs.inputs['Coat Roughness'].default_value=.10
  texture=nodes.new('ShaderNodeTexImage');texture.image=image;texture.interpolation='Linear';attribute=nodes.new('ShaderNodeVertexColor');attribute.layer_name=colors.name
  multiply=nodes.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1
  links.new(texture.outputs['Color'],multiply.inputs[1]);links.new(attribute.outputs['Color'],multiply.inputs[2]);links.new(multiply.outputs[0],bs.inputs['Base Color'])
  threshold=nodes.new('ShaderNodeMath');threshold.operation='GREATER_THAN';threshold.inputs[1].default_value=.42;links.new(texture.outputs['Alpha'],threshold.inputs[0]);links.new(threshold.outputs[0],bs.inputs['Alpha'])
  ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.parent=root;mesh.materials.append(material)
 return True
