"""Additional original Blender world51 prop families; helpers are injected by builder."""
def register_sets(api):
 globals().update({k:v for k,v in api.items()if not k.startswith('__')})
 return {'seaside':seaside,'orbital':orbital,'underwater':underwater,'arcade':arcade,'paddock':paddock,'galleon':galleon}

def seaside():
 prop('beach_hut','hero')
 for x in [-.63,.63]:
  for y in [-.57,.57]:box((x,y,.18),(.10,.10,.36),'wood','wood')
 box((0,0,.37),(1.5,1.4,.09),'wood','wood')
 for side in [-1,1]:
  for i in range(13):box((side*.70,-.60+i*.10,1.16),(.055,.085,1.55),'blue'if i%3 else'white','wood',.005)
 for i in range(14):box((-.65+i*.10,.65,1.16),(.085,.055,1.55),'white'if i%3 else'blue','wood',.005)
 for x in [-.51,.51]:box((x,-.65,1.16),(.32,.055,1.55),'blue','wood',.007)
 box((0,-.685,1.12),(.63,.04,1.42),'white','wood');box((0,-.712,1.30),(.43,.025,.40),'glass','glass');bolt((.23,-.74,.94),.018)
 for side in [-1,1]:
  o=box((side*.40,0,2.0),(.87,1.65,.07),'wood','wood');o.rotation_euler.y=side*.42
  for i in range(8):o=box((side*(.06+i*.098),0,2.16-i*.043),(.085,1.66,.018),'cream','wood',.003);o.rotation_euler.y=side*.42
 label('BEACH 08',(0,-.70,1.86),.14,'cream')
 prop('parasol','hero')
 tube((0,0,0),(0,0,1.85),.022,'wood','wood',14);lathe((0,0,0),[(0,.22),(.05,.24),(.08,.15)],'white','ceramic')
 v=[];f=[];n=48
 for k in range(7):
  r=k/6*.94
  for j in range(n):a=j*math.tau/n;z=1.86-.43*(r/.94)**1.4-.025*math.cos(a*8)*(r/.94)**2;v.append((r*math.cos(a),r*math.sin(a),z))
 for k in range(6):
  for j in range(n):a=k*n+j;b=k*n+(j+1)%n;f.append((a,b,b+n,a+n))
 o=mesh('Eight-panel cloth parasol',v,f,'cream','fabric');o.data.materials.append(mat('blue','fabric'))
 for p in o.data.polygons:p.material_index=(p.index%n//6)%2
 for j in range(8):a=j*math.tau/8;curve([(0,0,1.83),(.5*math.cos(a),.5*math.sin(a),1.66),(.93*math.cos(a),.93*math.sin(a),1.40)],.006,'metal')
 prop('deckchair','hero')
 for x in [-.29,.29]:
  tube((x,-.55,.03),(x,.31,1.00),.026,'wood','wood');tube((x,.45,.03),(x,-.34,.66),.026,'wood','wood');bolt((x,.0,.50),.013)
 for y,z in [(-.30,.66),(.31,1.00),(-.54,.04),(.44,.04)]:tube((-.29,y,z),(.29,y,z),.023,'wood','wood')
 v=[];f=[]
 for j in range(18):
  t=j/17;y=-.31+t*.62;z=.66+t*.34-.24*math.sin(t*math.pi)
  for i in range(13):v.append((-.27+i*.54/12,y,z+.004*math.cos(i*math.pi)))
 for j in range(17):
  for i in range(12):a=j*13+i;f.append((a,a+1,a+14,a+13))
 o=mesh('Slung striped canvas',v,f,'cream','fabric');o.data.materials.append(mat('red','fabric'))
 for p in o.data.polygons:p.material_index=p.index%12//2%2
 prop('surfboards')
 for side in [-1,1]:
  v=[];n=24
  for k in range(13):
   z=k/12*1.65;w=.22*math.sin(math.pi*(k/12))**.45+.006
   for j in range(n):a=j*math.tau/n;v.append((side*.26+w*math.cos(a),.04*math.sin(a)+.11*(k/12)**3,z+.035))
  f=[(k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j)for k in range(12)for j in range(n)];mesh('Shaped surfboard rail',v,f,'yellow'if side<0 else'red','plastic')
  box((side*.26,-.042,.84),(.035,.005,1.3),'cream','plastic',.003)
 prop('rowboat','hero')
 boat_hull(1.6)
 prop('lifebuoy')
 ring((0,0,.085),.25,.065,'orange','plastic',n=40)
 for a in [0,math.pi/2,math.pi,3*math.pi/2]:box((math.cos(a)*.25,math.sin(a)*.25,.085),(.11,.085,.13),'white','fabric',.018,a)
 ring((0,0,.085),.34,.01,'cream','fabric',n=40)
 prop('beach_crate')
 crate((0,0,0),(.62,.44,.37));sphere((.08,0,.49),(.13,.13,.13),'yellow','rubber');curve([(-.18,-.05,.40),(-.17,-.05,.65),(.04,-.05,.66),(.08,-.05,.4)],.012,'blue','plastic')


def boat_hull(scale=1):
 v=[];n=20
 for i in range(17):
  u=i/16;x=(u-.5)*1.5*scale;w=(math.sin(math.pi*u)**.65*.34+.008)*scale
  for j in range(11):a=j*math.pi/10;v.append((x,math.cos(a)*w,(.30-.26*math.sin(a)+.13*abs(u-.5))*scale))
 f=[(i*11+j,i*11+j+1,(i+1)*11+j+1,(i+1)*11+j)for i in range(16)for j in range(10)];o=mesh('Continuous clinker hull',v,f,'wood','wood');m=o.modifiers.new('Plank thickness','SOLIDIFY');m.thickness=.018*scale;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
 for side in [0,10]:curve([v[i*11+side]for i in range(17)],.018*scale,'blue','wood')
 for x in [-.40,0,.40]:box((x*scale,0,.26*scale),(.12*scale,.56*scale,.03*scale),'wood','wood')
 for i in range(1,16,2):curve([v[i*11+j]for j in range(11)],.008*scale,'darkwood','wood')


def crate(p,s):
 x,y,z=p;w,d,h=s
 for i in range(5):
  xx=x-w/2+w*(i+.5)/5;box((xx,y,z+.02),(w/5-.009,d,.04),'wood','wood',.003)
 for side in [-1,1]:
  for j in range(3):box((x,y+side*d/2,z+.08+j*(h-.10)/3),(w,.025,(h-.10)/3-.008),'wood','wood',.003)
  for j in range(3):box((x+side*w/2,y,z+.08+j*(h-.10)/3),(.025,d,(h-.10)/3-.008),'wood','wood',.003)
  for yy in [-d/2,d/2]:box((x+side*(w/2-.025),y+yy,z+h/2),(.045,.045,h),'darkwood','wood')


def orbital():
 prop('lander','hero')
 lathe((0,0,.5),[(0,.56),(.15,.64),(.65,.64),(.85,.45),(.95,.42)],'white','metal',32)
 for z in [.65,1.15]:ring((0,0,z),.645,.014,'metal')
 for i in range(6):
  a=i*math.tau/6;base=(math.cos(a)*1.02,math.sin(a)*1.02,.04);top=(math.cos(a)*.51,math.sin(a)*.51,.80);tube(base,top,.025,'metal');tube((math.cos(a)*.75,math.sin(a)*.75,.28),(math.cos(a)*.40,math.sin(a)*.40,.49),.022,'gold');lathe(base,[(0,.16),(.028,.18),(.05,.08)],'metal','metal',18)
  x,y=math.cos(a)*.647,math.sin(a)*.647;box((x,y,.9),(.25,.05,.22),'gold','metal',.007,a-math.pi/2)
 tube((0,0,.30),(0,0,.52),.14,'black','metal',24,r2=.22);box((0,-.66,1.02),(.34,.035,.23),'glass','glass')
 for x in [-.13,.13]:tube((x,0,1.43),(x,0,1.80),.009,'metal');sphere((0,0,1.55),(.12,.12,.07),'white','metal')
 prop('rover','hero')
 box((0,0,.46),(.76,.49,.25),'white','metal',.045);box((0,0,.61),(.82,.55,.035),'gold','metal')
 for x in [-.32,0,.32]:
  for side in [-1,1]:
   tube((x,side*.18,.42),(x,side*.40,.22),.025,'metal');tube((x,side*.34,.22),(x,side*.47,.22),.20,'rubber','rubber',24)
   for j in range(15):a=j*math.tau/15;o=box((x+math.cos(a)*.202,side*.405,.22+math.sin(a)*.202),(.022,.14,.026),'metal','metal',.003);o.rotation_euler.y=-a
 tube((.24,0,.62),(.24,0,1.03),.025,'metal');box((.24,0,1.07),(.17,.24,.14),'white','metal')
 for side in [-1,1]:tube((.32,side*.065,1.07),(.35,side*.065,1.07),.032,'glass','glass',20)
 for i in range(6):box((-.32+i*.12,0,.64),(.11,.44,.009),'navy','glass',.001)
 prop('solar_array','hero')
 for x in [-.5,.5]:tube((x,0,.02),(x,0,.70),.035,'metal');box((x,0,.025),(.3,.3,.05),'white','metal')
 box((0,0,.73),(1.70,1.02,.05),'metal','metal',.006)
 for i in range(10):
  for j in range(6):box((-.75+i*.167,-.43+j*.17,.76),(.151,.151,.008),'navy','glass',.002)
 prop('dish','hero')
 box((0,0,.055),(.68,.62,.11),'white','metal');tube((0,0,.1),(0,0,1.05),.06,'metal')
 lathe((0,0,.87),[(.40*(i/12)**2,.035+i*.047)for i in range(13)],'white','metal',36)
 for a in [0,2.094,4.189]:tube((math.cos(a)*.58,math.sin(a)*.58,1.26),(0,0,1.73),.013,'metal')
 sphere((0,0,1.73),(.045,.045,.07),'gold','metal')
 prop('cargo');space_crate((-.27,0,0),(.50,.45,.42),'white');space_crate((.27,.1,0),(.48,.43,.65),'orange')
 prop('astronaut','hero')
 sphere((0,0,.82),(.19,.13,.27),'white','fabric',24,16);box((0,.15,.83),(.30,.19,.38),'white','metal',.04)
 for side in [-1,1]:
  curve([(side*.15,0,1.0),(side*.28,-.04,.82),(side*.29,-.12,.68)],.08,'white','fabric');sphere((side*.29,-.12,.66),(.075,.067,.08),'grey','rubber');curve([(side*.10,0,.66),(side*.11,-.01,.36),(side*.13,-.04,.13)],.09,'white','fabric');box((side*.13,-.07,.08),(.20,.29,.15),'grey','rubber',.04)
  ring((side*.11,-.005,.42),.095,.009,'grey','rubber',n=20)
 sphere((0,0,1.18),(.18,.16,.18),'white','metal',28,18);sphere((0,-.118,1.20),(.135,.065,.116),'gold','glass',24,16);box((0,-.143,.86),(.16,.025,.16),'grey','plastic',.012)
 curve([(.15,-.11,.88),(.28,-.14,.66),(.16,.11,.63)],.018,'gold','rubber')
 prop('experiment');space_crate((0,0,0),(.55,.45,.24),'white')
 for i in range(3):tube((-.16+i*.16,0,.24),(-.16+i*.16,0,.53),.025,'metal');sphere((-.16+i*.16,0,.55),(.055,.055,.07),'glass','glass')
 label('08',(0,-.232,.105),.10,'navy')


def space_crate(p,s,color):
 x,y,z=p;w,d,h=s;box((x,y,z+h/2),s,color,'metal',.025)
 for xx in [-w*.42,w*.42]:box((x+xx,y,z+h+.005),(.045,d*.9,.02),'metal','metal',.004)
 for side in [-1,1]:
  box((x,y+side*(d/2+.006),z+h*.58),(w*.48,.02,.08),'black','rubber',.01)
  for xx in [-w*.39,w*.39]:box((x+xx,y+side*(d/2+.018),z+h*.50),(.035,.023,.09),'metal','metal',.003)


def underwater():
 prop('observation_console','hero')
 box((0,0,.44),(.95,.48,.88),'white','metal',.055);o=box((0,-.08,.96),(1.03,.59,.08),'navy','metal',.018);o.rotation_euler.x=.25
 for x in [-.26,.26]:o=box((x,-.08,1.01),(.40,.37,.012),'glass','screen',.015);o.rotation_euler.x=.25
 for i in range(5):sphere((-.36+i*.18,-.35,.96),(.026,.017,.02),['red','yellow','mint','mint','blue'][i],'plastic',12,6)
 label('OBSERVATORY',(0,-.254,.65),.075,'navy')
 prop('aquarium','hero')
 # Opaque framing and contained miniature reef communicate a dry exhibit.
 lathe((0,0,0),[(0,.50),(.09,.55),(.20,.52),(.22,.45)],'white','metal',36)
 for a in [0,math.pi/2,math.pi,3*math.pi/2]:tube((math.cos(a)*.48,math.sin(a)*.48,.21),(math.cos(a)*.48,math.sin(a)*.48,1.10),.018,'metal')
 for z in [.23,1.10]:ring((0,0,z),.49,.025,'white','metal',n=40)
 coral((0,0,.22),.7);fish((.05,-.10,.75),.7);fish((-.2,.09,.92),.5)
 # Glass is a separate low-opacity finish at runtime; no refraction target.
 o=lathe((0,0,.22),[(0,.485),(.88,.485)],'glass','acrylic',40);o['aquariumGlass']=True
 prop('coral_cluster','hero');coral((0,0,0),1.6)
 prop('kelp')
 for i in range(7):
  x=(i-3)*.10;y=.12*math.sin(i*2.4);h=.8+i*.10;curve([(x,y,0),(x+.10,y,.40),(x-.08,y,h)],.01,'leaf','leaf')
  for j in range(5):z=.15+j*h/6;leaf((x,y,z),(x+(-1 if j%2 else 1)*.22,y+.07,z+.26),.065,'green')
 prop('amphora')
 lathe((0,0,0),[(0,.07),(.06,.12),(.19,.23),(.46,.25),(.63,.12),(.78,.09),(.81,.12),(.84,.12),(.84,.085),(.79,.075)],'terra','ceramic',32)
 for side in [-1,1]:curve([(side*.10,0,.74),(side*.25,0,.70),(side*.30,0,.53),(side*.20,0,.42)],.025,'terra','ceramic')
 prop('submersible','hero')
 sphere((0,0,.43),(.79,.37,.37),'yellow','metal',32,20);sphere((.59,0,.44),(.30,.30,.29),'glass','glass',28,16)
 for side in [-1,1]:
  curve([(-.5,side*.33,.3),(-.5,side*.38,.10),(.45,side*.38,.10),(.58,side*.30,.22)],.028,'metal')
  tube((-.45,side*.35,.43),(-.74,side*.35,.43),.12,'navy','metal',24);ring((-.75,side*.35,.43),.125,.012,'metal','metal',(0,math.pi/2,0));tube((.30,side*.29,.39),(.48,side*.46,.24),.025,'metal')
 prop('fish_school')
 for i in range(5):fish((-.35+i*.18,.13*math.sin(i),.18+.09*(i%3)),.55+.08*(i%2))


def coral(p,scale):
 x,y,z=p
 for i in range(9):
  a=i*2.4;px=x+math.cos(a)*.23*scale;py=y+math.sin(a)*.21*scale;h=(.28+.07*(i%4))*scale
  curve([(px,py,z),(px+.05*scale,py,z+h*.5),(px-.025*scale,py,z+h)],.022*scale,'coral','ceramic')
  for side in [-1,1]:curve([(px,py,z+h*.50),(px+side*.10*scale,py+.02*scale,z+h*.68),(px+side*.13*scale,py,z+h*.85)],.012*scale,'coral','ceramic')
 for i in range(3):sphere((x-.20*scale+i*.20*scale,y+.12*scale,z+.08*scale),(.16*scale,.15*scale,.11*scale),'sand','ceramic',20,12)


def fish(p,scale):
 x,y,z=p;s=scale;sphere(p,(.22*s,.060*s,.11*s),'blue','plastic',20,12);mesh('Tail fin',[(x-.16*s,y,z),(x-.33*s,y,z+.14*s),(x-.32*s,y,z-.13*s)],[(0,1,2)],'yellow','plastic');mesh('Dorsal fin',[(x-.10*s,y,z+.07*s),(x-.10*s,y,z+.21*s),(x+.08*s,y,z+.10*s)],[(0,1,2)],'yellow','plastic')
 for side in [-1,1]:sphere((x+.145*s,y+side*.052*s,z+.025*s),(.017*s,.009*s,.018*s),'black','glass',12,6)


def arcade():
 prop('racing_cabinet','hero')
 # Molded seated racer with recessed instrument monitor and steering wheel.
 box((0,0,.10),(.92,1.65,.20),'navy','plastic',.055);box((0,.55,.68),(.84,.40,1.15),'red','plastic',.055);box((0,.32,.94),(.67,.04,.48),'black','plastic',.018);box((0,.293,.95),(.58,.015,.39),'blue','screen',.015)
 for side in [-1,1]:box((side*.43,.48,1.32),(.10,.52,.45),'red','plastic',.025)
 box((0,.48,1.53),(.92,.56,.14),'red','plastic',.035);label('SLOT 08',(0,.19,1.53),.13,'white')
 tube((0,.29,.65),(0,.03,.77),.033,'metal');ring((0,.00,.79),.15,.025,'black','rubber',(math.pi/2+.4,0,0),32)
 for a in [0,2.094,4.189]:tube((0,0,.79),(math.cos(a)*.14,0,.79+math.sin(a)*.14),.012,'metal')
 pillow((0,-.44,.36),(.58,.55,.12),'black');o=pillow((0,-.68,.64),(.56,.58,.12),'black');o.rotation_euler.x=math.pi/2-.15
 for side in [-1,1]:box((side*.12,.07,.28),(.15,.18,.04),'metal','metal',.01)
 prop('upright_cabinet','hero');arcade_cabinet()
 prop('pinball','hero')
 for x in [-.34,.34]:
  for y in [-.65,.65]:tube((x,y,0),(x*.95,y*.95,.83),.025,'metal')
 o=box((0,0,.87),(.85,1.60,.32),'orange','plastic',.035);o.rotation_euler.x=-.06
 box((0,.67,1.40),(.89,.18,.80),'navy','plastic',.035);box((0,.57,1.45),(.74,.02,.51),'blue','screen',.015);label('ORBIT',(0,.55,1.56),.13,'yellow')
 box((0,0,1.045),(.75,1.43,.018),'navy','glass',.015)
 for x,y in [(-.2,.30),(.20,.36),(0,.0)]:tube((x,y,1.05),(x,y,1.10),.09,'red','plastic',20);ring((x,y,1.11),.073,.01,'yellow','plastic')
 for side in [-1,1]:o=box((side*.17,-.48,1.07),(.24,.06,.035),'white','plastic',.016);o.rotation_euler.z=side*.35
 curve([(-.33,-.60,1.07),(-.34,.25,1.10),(-.20,.60,1.10),(.25,.55,1.10),(.32,-.55,1.07)],.014,'metal')
 prop('air_hockey','hero')
 box((0,0,.76),(1.13,1.90,.22),'white','plastic',.05)
 for x in [-.41,.41]:
  for y in [-.70,.70]:box((x,y,.34),(.13,.13,.68),'navy','metal',.016)
 for side in [-1,1]:box((side*.55,0,.91),(.06,1.90,.10),'red','plastic',.014);box((0,side*.93,.91),(1.12,.07,.10),'red','plastic',.014)
 ring((0,0,.885),.23,.006,'blue','plastic',n=40)
 for y in [-.65,.65]:lathe((0,y,.88),[(0,.075),(.02,.075),(.04,.04),(.08,.035)],'red','plastic',20)
 prop('prize_machine','hero')
 box((0,0,.39),(.93,.78,.78),'mint','plastic',.045);box((0,0,1.65),(.96,.81,.19),'mint','plastic',.03)
 for x in [-.43,.43]:
  for y in [-.35,.35]:box((x,y,1.17),(.055,.055,.83),'metal','metal',.007)
 for i in range(9):sphere((-.27+(i%3)*.26,-.18+(i//3)*.18,.85),(.12,.10,.10),['pink','yellow','blue'][i%3],'fabric',14,8)
 tube((0,0,1.20),(0,0,1.57),.009,'metal')
 for a in [0,2.094,4.189]:curve([(0,0,1.22),(math.cos(a)*.10,math.sin(a)*.10,1.13),(math.cos(a)*.07,math.sin(a)*.07,1.05)],.008,'metal')
 box((0,-.40,.55),(.33,.035,.20),'black','plastic',.015);label('PRIZES',(0,-.42,1.65),.14,'white')
 prop('stool');tube((0,0,.05),(0,0,.61),.045,'metal');lathe((0,0,0),[(0,.25),(.05,.27),(.07,.18)],'metal','metal',28);sphere((0,0,.65),(.27,.27,.07),'red','fabric',24,10);ring((0,0,.25),.19,.015,'metal')
 prop('snack_table');box((0,0,.72),(.72,.72,.055),'wood','wood',.035);tube((0,0,.05),(0,0,.69),.045,'metal');box((0,0,.025),(.48,.48,.05),'metal','metal',.03)
 for x in [-.16,.16]:lathe((x,0,.75),[(0,.045),(.14,.060),(.15,.060),(.15,.050)],'red','plastic',20);tube((x,0,.86),(x+.02,0,1.01),.003,'white','plastic',6)


def arcade_cabinet():
 profile=[(-.38,0),(.40,0),(.40,1.95),(.22,2.10),(-.34,2.10),(-.22,1.35),(-.45,1.12)]
 v=[(side*.45,y,z)for side in [-1,1]for y,z in profile];n=len(profile);f=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]
 o=mesh('Arcade side-profile cabinet',v,f,'blue','plastic',False);b=o.modifiers.new('Edge moldings','BEVEL');b.width=.022;b.segments=2;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=b.name)
 box((0,-.28,1.68),(.74,.04,.53),'black','plastic',.025);box((0,-.31,1.68),(.64,.015,.43),'blue','screen',.025);box((0,-.30,2.01),(.76,.05,.20),'navy','plastic',.009);label('VECTOR',(0,-.332,2.0),.13,'yellow')
 box((0,-.43,1.20),(.81,.28,.06),'navy','metal',.018);tube((-.22,-.43,1.22),(-.22,-.43,1.37),.012,'metal');sphere((-.22,-.43,1.39),(.041,.041,.041),'red')
 for i in range(3):tube((.04+i*.12,-.44,1.23),(.04+i*.12,-.44,1.255),.03,['red','yellow','mint'][i],'plastic',16)
 box((0,-.415,.66),(.22,.04,.28),'black','plastic',.008);box((0,-.44,.73),(.08,.01,.015),'metal','metal',.002)


def paddock():
 prop('garage_bay','hero')
 for x in [-1.25,1.25]:box((x,0,1.32),(.13,1.75,2.64),'plaster','ceramic',.012)
 box((0,.82,1.32),(2.62,.12,2.64),'plaster','ceramic',.01);box((0,0,2.65),(2.88,2.05,.14),'white','metal',.018);box((0,-.96,2.42),(2.70,.12,.28),'navy','plastic',.012);label('PADDOCK 08',(0,-1.03,2.42),.23,'cream')
 for x in [-1.20,1.20]:box((x,-.84,1.24),(.08,.06,2.45),'metal','metal',.006)
 for z in [2.12,2.22,2.32]:box((0,-.78,z),(2.40,.035,.065),'metal','metal',.004)
 box((0,.71,.83),(1.95,.49,.08),'wood','wood');box((0,.73,.40),(1.90,.42,.76),'blue','metal',.025)
 prop('tool_chest','hero')
 box((0,0,.48),(.82,.49,.78),'red','metal',.04)
 for x in [-.32,.32]:
  for y in [-.17,.17]:tube((x,y-.025,.08),(x,y+.025,.08),.065,'rubber','rubber',18)
 for j in range(6):z=.22+j*.105;box((0,-.254,z),(.73,.026,.084),'red','metal',.006);box((0,-.274,z+.020),(.60,.026,.013),'metal','metal',.004)
 box((0,0,.89),(.86,.53,.045),'black','rubber',.012)
 for i in range(4):tube((-.22+i*.14,-.04,.92),(-.22+i*.14,.16,.92),.01,'metal')
 prop('tyre_rack','hero')
 for x in [-.63,.63]:
  for y in [-.22,.22]:box((x,y,.75),(.055,.055,1.5),'blue','metal',.005)
 for z in [.17,.85,1.47]:
  for y in [-.22,.22]:box((0,y,z),(1.3,.04,.04),'metal','metal',.004)
 for z in [.45,1.12]:
  for i in range(4):
   x=-.47+i*.31;tube((x,-.13,z),(x,.13,z),.245,'rubber','rubber',32);ring((x,-.135,z),.15,.048,'black','rubber',(math.pi/2,0,0),28)
 prop('floor_jack')
 box((0,0,.12),(.72,.28,.14),'blue','metal',.025)
 for x in [-.27,.27]:tube((x,-.20,.065),(x,.20,.065),.06,'rubber','rubber',18)
 for side in [-1,1]:tube((-.25,side*.09,.15),(.20,side*.09,.33),.022,'metal')
 tube((.20,0,.29),(.20,0,.35),.09,'black','rubber',20);curve([(-.32,0,.17),(-.62,0,.57),(-.79,0,.81)],.018,'metal');tube((-.73,0,.73),(-.83,0,.87),.025,'rubber','rubber')
 prop('compressor')
 tube((-.35,0,.29),(.35,0,.29),.23,'red','metal',28);sphere((-.35,0,.29),(.06,.23,.23),'red','metal');sphere((.35,0,.29),(.06,.23,.23),'red','metal')
 for x in [-.25,.25]:tube((x,-.20,.11),(x,.20,.11),.10,'rubber','rubber',20)
 box((0,0,.56),(.32,.29,.18),'black','metal',.025);tube((0,-.19,.55),(0,-.24,.55),.055,'white','plastic',20)
 curve([(-.25,0,.48),(-.52,0,.60),(-.53,0,.87)],.018,'metal')
 for i in range(5):ring((.44,0,.16+i*.03),.15,.008,'black','rubber',n=24)
 prop('pit_table')
 box((0,0,.78),(1.4,.64,.06),'metal','metal',.016)
 for x in [-.57,.57]:
  for y in [-.23,.23]:tube((x,y,0),(x,y,.75),.025,'metal')
 space_crate((-.32,0,.82),(.45,.34,.22),'blue');lathe((.40,.05,.82),[(0,.05),(.19,.05),(.20,.035),(.24,.035)],'yellow','plastic',16)
 for i in range(3):tube((.05+i*.10,-.18,.83),(.05+i*.10,.10,.83),.007,'metal')
 prop('cone_stack')
 for i in range(3):
  x=-.28+i*.28;box((x,0,.025),(.25,.25,.05),'rubber','rubber',.01);lathe((x,0,.05),[(0,.09),(.24,.025),(.26,.018)],'orange','plastic',20);lathe((x,0,.14),[(0,.064),(.055,.049)],'white','plastic',20)


def galleon():
 prop('cargo_crane','hero')
 for x in [-.43,.43]:
  for y in [-.43,.43]:box((x,y,.09),(.19,.19,.18),'wood','wood')
 box((0,0,1.45),(.22,.22,2.9),'darkwood','wood');tube((0,0,2.75),(1.55,0,2.28),.09,'wood','wood',10);tube((0,0,1.7),(1.0,0,2.45),.06,'wood','wood',10)
 curve([(0,0,2.85),(1.55,0,2.35),(1.55,0,.55)],.015,'cream','fabric');curve([(1.55,0,.56),(1.51,0,.39),(1.63,0,.36),(1.69,0,.46)],.024,'metal')
 for i in range(8):ring((0,-.20,.85+i*.03),.17,.015,'cream','fabric',n=24)
 prop('cannon','hero')
 for side in [-1,1]:box((0,side*.23,.37),(.98,.11,.30),'darkwood','wood',.014)
 box((0,0,.26),(.93,.55,.08),'wood','wood')
 for x in [-.32,.32]:
  for side in [-1,1]:tube((x,side*.27,.20),(x,side*.36,.20),.19,'wood','wood',24);ring((x,side*.37,.20),.18,.012,'metal','metal',(math.pi/2,0,0),24)
 tube((-.44,0,.54),(.60,0,.54),.14,'black','metal',32,r2=.10)
 for x,r in [(-.42,.15),(-.20,.14),(.20,.125),(.60,.11)]:ring((x,0,.54),r,.013,'metal','metal',(0,math.pi/2,0),28)
 tube((.605,0,.54),(.611,0,.54),.078,'black','rubber',24);sphere((-.49,0,.54),(.08,.09,.09),'black','metal')
 prop('barrels')
 for x,y,s in [(-.28,0,1),(.29,.12,.85)]:barrel((x,y,0),s)
 prop('cargo_chest')
 box((0,0,.24),(.83,.53,.48),'wood','wood',.018)
 # Barrel-vaulted lid and real iron straps.
 v=[];n=20
 for x in [-.43,.43]:
  for j in range(n+1):a=math.pi*j/n;v.append((x,math.cos(a)*.28,.48+math.sin(a)*.20))
 f=[(j,j+1,j+n+2,j+n+1)for j in range(n)];mesh('Curved treasure lid',v,f,'wood','wood')
 for x in [-.32,.32]:
  curve([(x,math.cos(j*math.pi/20)*.285,.48+math.sin(j*math.pi/20)*.205)for j in range(21)],.018,'metal');box((x,-.275,.25),(.045,.018,.48),'metal','metal',.003)
 box((0,-.285,.45),(.09,.025,.14),'metal','metal',.005);ring((0,-.31,.37),.025,.006,'gold','metal',(math.pi/2,0,0))
 prop('anchor_rope')
 tube((0,0,.10),(0,0,1.04),.038,'metal');ring((0,0,1.10),.09,.025,'metal','metal',(math.pi/2,0,0));tube((-.28,0,.83),(.28,0,.83),.035,'metal')
 curve([(-.42,0,.35),(-.30,0,.13),(0,0,.07),(.30,0,.13),(.42,0,.35)],.045,'metal')
 for side in [-1,1]:mesh('Anchor fluke',[(side*.30,-.04,.18),(side*.50,-.04,.40),(side*.27,-.04,.36),(side*.30,.04,.18),(side*.50,.04,.40),(side*.27,.04,.36)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],'metal','metal')
 for i in range(8):ring((.55,0,.02+i*.018),.18-i*.009,.011,'cream','fabric',n=36)
 prop('dock_piles')
 for x in [-.65,0,.65]:
  tube((x,0,0),(x,0,1.07),.11,'darkwood','wood',16,r2=.09)
  for z in [.68,.73,.78]:ring((x,0,z),.112,.014,'cream','fabric',n=24)
 for z in [.35,.85]:box((0,.10,z),(1.58,.08,.10),'wood','wood',.01)
 prop('fishing_net')
 crate((0,0,0),(.90,.60,.36))
 for i in range(13):
  x=-.46+i*.077;curve([(x,-.34,.05),(x,-.29,.42),(x,.25,.43),(x,.38,.07)],.004,'cream','fabric')
 for j in range(11):
  y=-.34+j*.072;z=.43 if abs(y)<.29 else .08;curve([(-.46,y,z),(-.15,y,z+.015),(.16,y,z-.008),(.46,y,z)],.004,'cream','fabric')


def barrel(p,s=1):
 x,y,z=p;lathe(p,[(0,.19*s),(.08*s,.23*s),(.33*s,.26*s),(.60*s,.23*s),(.66*s,.19*s)],'wood','wood',32)
 for zz,rr in [(.09,.235),(.25,.261),(.43,.255),(.58,.235)]:ring((x,y,z+zz*s),rr*s,.014*s,'metal','metal',n=32)
 tube((x,y,z+.647*s),(x,y,z+.66*s),.19*s,'wood','wood',24)
 for i in range(12):a=i*math.tau/12;curve([(x+math.cos(a)*.195*s,y+math.sin(a)*.195*s,z+.02*s),(x+math.cos(a)*.263*s,y+math.sin(a)*.263*s,z+.33*s),(x+math.cos(a)*.195*s,y+math.sin(a)*.195*s,z+.64*s)],.003*s,'darkwood','wood')
