"""Original supplementary scenery52, using the editable51 modeling helpers.
Exports one complete set with its existing furniture and three new prop families.
Usage: blender -b --threads 2 -P blender/worlds52_assets.py -- playroom
"""
import sys,math,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import worlds51_assets as a
from worlds51_assets import prop,box,sphere,tube,ring,curve,lathe,mesh,cloth,pillow,bolt,plant,label
from worlds51_sets import register_sets
ROOT=a.ROOT;OUT=ROOT/'assets/worlds52';OUT.mkdir(exist_ok=True);a.OUT=OUT
a.BUILD.update(register_sets(vars(a)))

def wheel(x,y,z,r=.14,w=.07,color='cream'):
 tube((x-w/2,y,z),(x+w/2,y,z),r,'rubber','rubber',24)
 for side in [-1,1]:
  tube((x+side*w*.51,y,z),(x+side*w*.57,y,z),r*.70,color,'plastic',20)
  for i in range(6):
   t=i*math.tau/6;tube((x+side*w*.59,y,z),(x+side*w*.59,y+math.cos(t)*r*.60,z+math.sin(t)*r*.60),.008,'metal','metal',6)
  bolt((x+side*w*.63,y,z),.018)

def playroom():
 prop('tricycle','hero')
 wheel(0,-.42,.24,.24,.08,'white')
 for x in [-.27,.27]:wheel(x,.38,.16,.16,.09,'yellow')
 tube((-.27,.38,.16),(.27,.38,.16),.025,'metal');curve([(0,.34,.19),(0,.12,.43),(0,-.30,.40),(0,-.42,.65)],.034,'red','metal')
 for x in [-.065,.065]:tube((x,-.42,.24),(x,-.42,.63),.018,'red','metal')
 box((0,.18,.47),(.32,.33,.06),'rubber','rubber',.04)
 curve([(0,-.42,.61),(0,-.42,.76),(-.22,-.41,.78)],.018,'metal');tube((0,-.42,.76),(.22,-.41,.78),.018,'metal')
 for x in [-.23,.23]:tube((x,-.47,.78),(x,-.35,.78),.026,'rubber','rubber');box((x*.55,-.42,.24),(.08,.14,.035),'rubber','rubber')
 prop('backpack','hero')
 sphere((0,0,.33),(.27,.17,.34),'blue','fabric',24,16);box((0,-.16,.22),(.40,.10,.27),'navy','fabric',.05)
 curve([(-.19,-.17,.23),(-.19,-.16,.49),(0,-.17,.60),(.19,-.16,.49),(.19,-.17,.23)],.006,'cream','fabric')
 for side in [-1,1]:curve([(side*.15,.12,.52),(side*.24,.25,.35),(side*.13,.18,.08)],.025,'navy','fabric')
 curve([(-.07,0,.61),(-.07,0,.72),(.07,0,.72),(.07,0,.61)],.015,'navy','fabric');box((0,-.218,.29),(.12,.008,.08),'yellow','fabric',.006)
 prop('art_station')
 box((0,0,.025),(.72,.49,.05),'wood','wood');box((-.10,-.03,.057),(.40,.31,.009),'cream','plastic',.001)
 for i,col in enumerate(['red','yellow','green','blue','orange','navy']):
  x=-.22+i*.08;tube((x,.13,.08),(x,.32,.08),.009,col,'wood',8);tube((x,.32,.08),(x,.36,.08),.009,'wood','wood',8,r2=0)
 lathe((.23,-.10,.05),[(0,.075),(.08,.085),(.10,.075)],'yellow','plastic',20)
 for i in range(3):tube((.21+i*.02,-.10,.14),(.20+i*.025,-.11,.40),.006,'wood','wood',8);sphere((.20+i*.025,-.11,.41),(.012,.012,.03),'blue','fabric',8,6)

def garden():
 prop('lawnmower','hero')
 box((0,0,.22),(.58,.78,.19),'green','metal',.055);sphere((0,-.05,.37),(.20,.24,.13),'rubber','rubber',20,10)
 for x in [-.30,.30]:
  for y in [-.27,.29]:wheel(x,y,.15,.15,.075,'grey')
 for side in [-1,1]:curve([(side*.23,.26,.25),(side*.24,.54,.61),(side*.25,.90,1.03)],.016,'metal')
 tube((-.25,.90,1.03),(.25,.90,1.03),.023,'rubber','rubber');box((0,.52,.30),(.46,.48,.28),'navy','fabric',.04)
 for i in range(6):box((-.13+i*.052,-.05,.485),(.018,.19,.010),'grey','metal',.002)
 prop('birdbath','hero')
 lathe((0,0,0),[(0,.28),(.06,.30),(.12,.17),(.65,.09),(.70,.18),(.74,.37),(.83,.43),(.86,.43),(.86,.37),(.79,.30),(.78,0)],'cream','ceramic',32)
 tube((0,0,.79),(0,0,.795),.30,'blue','glass',32)
 sphere((.25,0,.91),(.11,.055,.065),'grey','plastic',16,10);sphere((.34,0,.96),(.04,.04,.04),'navy','plastic',12,8);tube((.36,0,.96),(.42,0,.96),.018,'yellow','plastic',8,r2=0)
 prop('potting_bench','hero')
 for x in [-.55,.55]:
  for y in [-.24,.24]:box((x,y,.42),(.065,.065,.84),'wood','wood')
 for z in [.15,.86]:box((0,0,z),(1.24,.62,.06),'wood','wood')
 for i in range(3):lathe((-.35+i*.30,.08,.90),[(0,.08),(.20,.13),(.23,.14),(.23,.12),(.04,.06)],'terra','ceramic',20)
 box((.15,-.06,.94),(.35,.25,.10),'darkwood','wood');tube((-.42,-.19,.90),(-.1,-.19,.91),.018,'wood','wood');sphere((-.49,-.19,.91),(.09,.06,.012),'metal','metal',12,6)

def seaside():
 prop('lifeguard_tower','hero')
 for x in [-.44,.44]:
  for y in [-.36,.36]:tube((x*1.25,y*1.25,0),(x,y,1.40),.035,'white','wood')
 box((0,0,1.38),(1.02,.92,.07),'white','wood')
 for side in [-1,1]:
  tube((side*.47,-.42,1.43),(side*.47,-.42,2.1),.027,'white','wood');tube((side*.47,.42,1.43),(side*.47,.42,2.1),.027,'white','wood');tube((side*.47,-.42,1.95),(side*.47,.42,1.95),.024,'white','wood')
 for i in range(6):tube((-.27,-.55-i*.08,1.32-i*.23),(.27,-.55-i*.08,1.32-i*.23),.023,'wood','wood')
 for x in [-.30,.30]:tube((x,-.49,1.43),(x,-1.03,.01),.025,'white','wood')
 box((0,.16,1.68),(.50,.40,.06),'red','plastic');box((0,.34,1.94),(.50,.06,.53),'red','plastic');cloth((0,0,2.32),(1.20,1.10,.06),'cream');ring((.49,0,1.65),.23,.055,'red','plastic',(0,math.pi/2,0),24)
 prop('cooler')
 box((0,0,.21),(.58,.38,.40),'blue','plastic',.055);box((0,0,.43),(.62,.42,.07),'white','plastic',.025)
 for s in [-1,1]:curve([(s*.30,-.10,.27),(s*.37,-.10,.27),(s*.37,.10,.27),(s*.30,.10,.27)],.016,'white','plastic')
 for x in [-.13,.14]:lathe((x,0,.47),[(0,.05),(.19,.05),(.22,.025),(.27,.025)],'green','glass',20);tube((x,0,.74),(x,0,.76),.027,'white','plastic',16)
 prop('shell_collection')
 for k in range(5):
  x=-.35+k*.17;y=.08*math.sin(k*2);v=[];f=[]
  for j in range(9):
   t=j/8
   for i in range(25):
    a0=math.pi*i/24;r=.025+.14*t;v.append((x+math.cos(a0)*r,y+math.sin(a0)*r,.015+.07*math.sin(t*math.pi)+.007*math.cos(i*math.pi)*t))
  for j in range(8):
   for i in range(24):q=j*25+i;f.append((q,q+1,q+26,q+25))
  mesh('Ribbed scallop shell',v,f,'cream'if k%2 else'coral','ceramic')

def orbital():
 prop('service_arm','hero')
 tube((0,0,0),(0,0,.14),.32,'grey','metal',24);tube((0,0,.14),(0,0,.60),.14,'white','metal',20)
 for start,end,r in [((0,0,.53),(.47,0,1.25),.095),((.47,0,1.25),(1.08,0,1.48),.075)]:tube(start,end,r,'white','metal',16)
 for x,z in [(0,.53),(.47,1.25),(1.08,1.48)]:tube((x,-.12,z),(x,.12,z),.14,'blue','metal',24)
 curve([(0,.13,.4),(.38,.13,1.16),(1.0,.13,1.43)],.015,'rubber','rubber')
 for s in [-1,1]:curve([(1.08,s*.05,1.48),(1.25,s*.16,1.35),(1.27,s*.07,1.22)],.023,'metal')
 prop('pressure_capsule','hero')
 lathe((0,0,.12),[(0,.56),(.15,.64),(.95,.60),(1.28,.42),(1.39,.10)],'white','metal',32)
 tube((0,0,1.51),(0,0,1.525),.10,'white','metal',32)
 for i in range(4):ang=i*math.pi/2;tube((math.cos(ang)*.42,math.sin(ang)*.42,.28),(math.cos(ang)*.77,math.sin(ang)*.77,0),.035,'metal')
 ring((0,-.605,.76),.25,.04,'blue','metal',(math.pi/2,0,0),32);tube((0,-.612,.76),(0,-.62,.76),.21,'glass','glass',32)
 for s in [-1,1]:box((s*.72,0,.50),(.28,.65,.035),'navy','screen',.005)
 prop('sample_case')
 box((0,0,.15),(.66,.44,.30),'cream','metal',.03);box((0,0,.31),(.68,.46,.045),'blue','metal',.01)
 for x in [-.23,0,.23]:sphere((x,0,.39),(.065,.065,.07),'grey','ceramic',12,8);ring((x,0,.335),.09,.009,'metal','metal',n=20)
 for x in [-.22,.22]:box((x,-.235,.28),(.07,.025,.11),'metal','metal',.006)

def underwater():
 prop('sea_turtle','marine')
 sphere((0,0,.20),(.44,.55,.18),'leaf','ceramic',24,14)
 for j in range(3):
  for i in range(3):
   x=(i-1)*.18;y=(j-1)*.22;points=[]
   for k in range(7):
    t=k*math.tau/6;u=x+.10*math.cos(t);v=y+.10*math.sin(t);points.append((u,v,.20+.18*math.sqrt(max(0,1-(u/.44)**2-(v/.55)**2))+.008))
   curve(points,.005,'darkwood','ceramic',1)
 sphere((0,-.65,.21),(.12,.16,.10),'green','ceramic',16,10)
 for s in [-1,1]:
  o=sphere((s*.41,-.24,.08),(.33,.10,.04),'green','ceramic',16,8);o.rotation_euler.z=s*-.6
  o=sphere((s*.30,.39,.06),(.21,.08,.04),'green','ceramic',16,8);o.rotation_euler.z=s*.6
 for s in [-1,1]:sphere((s*.075,-.73,.255),(.014,.019,.012),'black','glass',10,6)
 prop('sponge_colony','marine')
 for i in range(7):
  x=.3*math.sin(i*2.4);y=.27*math.cos(i*2.4);h=.32+(i%3)*.17;r=.065+(i%2)*.025
  lathe((x,y,0),[(0,r*.8),(h*.4,r),(h*.85,r*1.15),(h,r*.85),(h,r*.60),(h*.7,r*.50)],'orange'if i%2 else'coral','ceramic',16)
 prop('research_module','hero')
 box((0,0,.37),(.90,.55,.74),'white','metal',.055)
 for x in [-.34,.34]:tube((x,0,.05),(x,0,.73),.10,'yellow','metal',20);ring((x,0,.45),.112,.012,'metal','metal',n=20)
 box((0,-.30,.44),(.38,.035,.28),'navy','screen',.012)
 for x in [-.1,0,.1]:bolt((x,-.33,.19),.018,'red')
 tube((0,.14,.75),(0,.14,1.20),.018,'metal');sphere((0,.14,1.22),(.045,.045,.045),'red','plastic',12,8)

def arcade():
 prop('basketball_game','hero')
 box((0,0,.20),(1.05,1.30,.40),'navy','plastic',.04);box((0,0,.56),(.95,1.23,.06),'wood','wood',.01)
 for x in [-.50,.50]:
  for y in [-.57,.57]:tube((x,y,.36),(x,y,1.85),.022,'metal')
 box((0,.56,1.64),(1.02,.07,.63),'white','plastic',.02);box((0,.513,1.59),(.38,.01,.28),'red','plastic',.003);ring((0,.28,1.42),.19,.017,'orange','metal',n=28)
 for i in range(10):ang=i*math.tau/10;curve([(.19*math.cos(ang),.28+.19*math.sin(ang),1.42),(.11*math.cos(ang),.28+.11*math.sin(ang),1.11)],.004,'cream','fabric')
 for i in range(3):sphere((-.27+i*.27,-.22,.70),(.13,.13,.13),'orange','rubber',20,12)
 for side in [-1,1]:
  for j in range(8):tube((side*.5,-.57+j*.16,.60),(side*.5,-.57+j*.16,1.80),.004,'grey','metal',6)
 prop('dance_platform','hero')
 box((0,0,.07),(1.1,1.1,.14),'metal','metal',.025)
 for x in [-.34,0,.34]:
  for y in [-.34,0,.34]:box((x,y,.15),(.31,.31,.025),'blue'if x*y else'red','plastic',.012)
 for x in [-.44,.44]:tube((x,.48,.10),(x,.48,.95),.026,'metal')
 curve([(-.44,.48,.95),(-.34,.48,1.13),(.34,.48,1.13),(.44,.48,.95)],.026,'red','metal')
 prop('token_counter')
 box((0,0,.38),(.65,.44,.76),'red','plastic',.035);box((0,-.23,.52),(.40,.025,.13),'navy','screen',.01)
 for x in [-.18,.18]:box((x,-.25,.28),(.10,.025,.13),'metal','metal',.005)
 for i in range(7):tube((-.18+i*.06,0,.77),(-.18+i*.06,0,.79),.046,'gold','metal',16)
 label('TOKENS',(0,-.24,.66),.075,'cream')

def paddock():
 prop('diagnostic_cart','hero')
 for x in [-.26,.26]:
  for y in [-.22,.22]:wheel(x,y,.07,.07,.045,'grey');tube((x,y,.07),(x,y,.82),.018,'metal')
 for z in [.18,.52,.83]:box((0,0,z),(.64,.53,.035),'blue','metal',.008)
 box((0,.06,1.02),(.45,.065,.29),'rubber','rubber',.02);box((0,.021,1.03),(.39,.012,.22),'navy','screen',.004);box((0,-.13,.855),(.45,.20,.02),'rubber','rubber',.005)
 for i in range(6):tube((-.18+i*.07,-.19,.87),(-.18+i*.07,-.09,.87),.006,'grey','plastic',6)
 curve([(.25,0,.7),(.42,.10,.4),(.4,-.14,.20),(.18,-.21,.52)],.009,'rubber','rubber')
 prop('engine_trolley','hero')
 for x in [-.33,.33]:
  for y in [-.23,.23]:wheel(x,y,.09,.09,.055,'grey')
 box((0,0,.20),(.78,.60,.08),'red','metal',.015)
 box((0,0,.43),(.45,.40,.34),'metal','metal',.025)
 for s in [-1,1]:
  o=box((s*.18,0,.59),(.20,.43,.20),'grey','metal',.012);o.rotation_euler.y=s*.35
  for j in range(4):tube((s*.20,-.15+j*.10,.62),(s*.32,-.15+j*.10,.42),.025,'metal','metal',10)
 for x in [-.08,.08]:tube((x,0,.61),(x,0,.80),.06,'rubber','rubber',16)
 prop('axle_stands')
 for x in [-.24,.24]:
  for side in [-1,1]:tube((x+side*.13,-.11,0),(x,0,.34),.020,'red','metal');tube((x+side*.13,.11,0),(x,0,.34),.020,'red','metal')
  tube((x,0,.30),(x,0,.53),.025,'metal');box((x,0,.54),(.16,.10,.035),'rubber','rubber',.008)

def galleon():
 prop('capstan','hero')
 lathe((0,0,0),[(0,.32),(.10,.33),(.17,.18),(.49,.16),(.59,.23),(.65,.23)],'wood','wood',24)
 for i in range(6):t=i*math.tau/6;tube((.1*math.cos(t),.1*math.sin(t),.55),(.65*math.cos(t),.65*math.sin(t),.55),.025,'wood','wood')
 for z in [.20,.25,.30,.35,.40]:ring((0,0,z),.18,.022,'cream','fabric',n=28)
 curve([(.18,0,.28),(.47,.1,.06),(.68,.3,.03),(.9,.2,.03)],.022,'cream','fabric')
 prop('fish_baskets')
 for x in [-.24,.24]:
  lathe((x,0,0),[(0,.16),(.08,.20),(.28,.23),(.31,.23)],'wood','wood',24)
  for z in [.06,.12,.18,.24,.30]:ring((x,0,z),.16+z*.22,.009,'darkwood','wood',n=24)
  for i in range(4):sphere((x-.10+i*.065,0,.32),(.04,.14,.035),'grey','metal',12,8)
 prop('rowing_dinghy','hero')
 n=24;v=[];f=[]
 for h,w,d in [(0,.08,.68),(.13,.30,.94),(.36,.43,1.05),(.39,.43,1.05),(.35,.39,1.01),(.12,.24,.87)]:
  for i in range(n):t=i*math.tau/n;v.append((math.sin(t)*w,math.cos(t)*d,h))
 for k in range(5):
  for i in range(n):q=k*n+i;r=k*n+(i+1)%n;f.append((q,r,r+n,q+n))
 mesh('Lapstrake tender hull',v,f,'blue','wood')
 for y in [-.50,0,.50]:box((0,y,.31),(.70,.17,.04),'wood','wood',.009)
 for x in [-.18,.18]:tube((x,-.70,.41),(x,.70,.41),.018,'wood','wood');sphere((x,.82,.41),(.07,.23,.018),'wood','wood',12,8)

EXTRA={'playroom':playroom,'garden':garden,'seaside':seaside,'orbital':orbital,'underwater':underwater,'arcade':arcade,'paddock':paddock,'galleon':galleon}
if __name__=='__main__':
 a.BUILD[a.THEME]();EXTRA[a.THEME]();a.web_materials();records=a.prepare_assets();a.save_and_verify(records)
 path=OUT/(a.THEME+'-manifest.json');doc=json.loads(path.read_text());doc.update(generator='blender/worlds52_assets.py',revision=52,parentSource='blender/worlds51_assets.py',newFamilies=[r['name']for r in records[-3:]])
 path.write_text(json.dumps(doc,indent=2)+'\n')
