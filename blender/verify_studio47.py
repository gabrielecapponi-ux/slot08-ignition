"""Read-back verification of the delivered Blender master; never renders."""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];folder=ROOT/'assets/studio47'
bpy.ops.wm.open_mainfile(filepath=str(folder/'studio47-complete.blend'))
scene=bpy.context.scene;bpy.context.view_layer.update()
def bound(objects):
 points=[o.matrix_world@Vector(v) for o in objects if o.type=='MESH' for v in o.bound_box]
 return [[min(p[k] for p in points) for k in range(3)],[max(p[k] for p in points) for k in range(3)]]
car=[o for o in scene.objects if o.name=='CAR_GT'];motor=[o for o in scene.objects if o.name=='MECH_motor_20'];bench=[o for o in scene.objects if o.name=='ENV_bench']
assert len(car)==len(motor)==len(bench)==1
carbounds=bound(car[0].children_recursive);benchbounds=bound(bench);motorbounds=bound(bpy.data.collections['Motor20 foreground'].all_objects)
assert abs(carbb:=carbounds[0][2]-.5)<1e-5
assert abs(benchbounds[1][2]-.5)<1e-5
assert abs(motorbounds[0][2]-.5)<1e-5
assert carbounds[0][0]>-.03 and carbounds[1][0]<.36
assert all(math.isfinite(v) for row in carbounds+motorbounds+benchbounds for v in row)
assert scene.render.resolution_x==1920 and scene.render.resolution_y==1080
assert max(abs(a-b) for a,b in zip(scene.camera.location,(.72,-1.05,.82)))<1e-5
assert scene.camera.data.lens==60
assert len([o for o in scene.objects if o.type=='LIGHT'])==3
report={'readback':'passed','file':'assets/studio47/studio47-complete.blend','blender':bpy.app.version_string,'objects':len(scene.objects),'exactCarRoots':len(car),'exactMotorRoots':len(motor),'benchRoots':len(bench),'carBoundsMetres':carbounds,'motorAndCradleBoundsMetres':motorbounds,'benchBoundsMetres':benchbounds,'camera':list(scene.camera.location),'lensMM':scene.camera.data.lens,'lights':[{'name':o.name,'type':o.data.type,'power':o.data.energy} for o in scene.objects if o.type=='LIGHT']}
(ROOT/'docs/studio47-readback.json').write_text(json.dumps(report,indent=2)+'\n')
print('STUDIO47_READBACK_OK',len(scene.objects),flush=True)
