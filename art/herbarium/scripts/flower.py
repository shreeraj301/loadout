"""
Herbarium flower generator for Loadout.

One file, no other sources needed. It holds the studio (camera, lights, colour
management), the petal surface, the translucent petal material, the stem and the
pollen centre that every Herbarium flower shares, plus every flower made so far.

Run with Blender's Python module (pip install bpy; bpy 5.3 needs Python 3.13):
  python flower.py --list
  python flower.py --preset threads --out leaf5.png
  python flower.py --preset classic:2 --out leaf2.png     # re-renders a shipped flower

Defaults match the shipped art: 1344 px square, 40 Cycles samples, transparent
background, AgX Medium High Contrast. Use --size 672 --samples 24 for studies.
"""
import os,sys,argparse
_ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
_ap.add_argument('--preset');_ap.add_argument('--out');_ap.add_argument('--size',type=int,default=1344);_ap.add_argument('--samples',type=int,default=40);_ap.add_argument('--list',action='store_true')
ARGS=_ap.parse_args()
os.environ['W']=str(ARGS.size);os.environ['S']=str(ARGS.samples)

# ---- Studio and primitives, verbatim from the original render.py. Every flower depends on them: do not change. ----
import bpy as b,math as m,os,random as R
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V, Euler
from mathutils.noise import noise
R.seed(511)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=int(os.getenv('S','12'));s.cycles.use_denoising=False;s.cycles.max_bounces=4
s.render.resolution_x=s.render.resolution_y=int(os.getenv('W','1120'));s.render.film_transparent=True
s.world=b.data.worlds.new('studio');s.world.color=(.085,)*3
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def aim(o,t=(0,0,0)):o.rotation_euler=(V(t)-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-14,0));cam=s.camera=b.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=6.2;aim(cam)
for xyz,p,w,h in [((-4,-3,5),820,3,5),((2,3,3),1050,2,4),((4,-4,1),95,2,6),((-4,1,0),150,2,3)]:
 b.ops.object.light_add(type='AREA',location=xyz);o=b.context.object;aim(o);o.data.energy=p;o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h
def render(name):
 s.render.filepath=os.path.abspath(name+'.png');b.ops.render.render(write_still=True)
 for o in list(s.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
def mat(x,r=.48,metal=0,freq=0,bump=.02):
 a=b.data.materials.new('a');a.use_nodes=True;t=a.node_tree;n=t.nodes.get('Principled BSDF').inputs
 n['Base Color'].default_value=(*(x if type(x)==tuple else [x]*3),1);n['Roughness'].default_value=r;n['Metallic'].default_value=metal
 if freq:
  no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=freq;no.inputs['Detail'].default_value=4
  u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.58;u.inputs['Distance'].default_value=bump;t.links.new(no.outputs['Fac'],u.inputs['Height']);t.links.new(u.outputs[0],n['Normal'])
 return a
def mesh(P,F,a):
 me=b.data.meshes.new('mesh');me.from_pydata(P,[],F);me.update();o=b.data.objects.new('o',me);s.collection.objects.link(o);o.data.materials.append(a)
 for p in me.polygons:p.use_smooth=True
 return o
def patch(f,n,l,P=[],F=[]):
 off=len(P)
 for i in range(n+1):
  for k in range(l+1):
   P.append(f(i/n,k/l))
   if i*k:
    q=off+i*(l+1)+k;F.append((q-l-2,q-1,q,q-l-1))
 return P,F
def grid(f,n,l,a):return mesh(*patch(f,n,l,[],[]),a)
def sp(x):return 1 if x>=0 else -1
def bul(t):return max(0,sin(pi*t))
def ball(C,r,P,F,scale=(1,1,1)):
 def f(u,v):
  return C+V((cos(u*2*pi)*sin(v*pi)*scale[0],sin(u*2*pi)*sin(v*pi)*scale[1],cos(v*pi)*scale[2]))*r
 patch(f,7,6,P,F)

# ---- The five original flowers, verbatim. They share one random stream seeded 511 and were rendered
# in the order 0,2,1,3,4, so reproducing flower j means building the ones before it first.
def classic(j,out=None):
 a=mat([.74,.47,.78,.65,.78][j],.55,0,130,.001)
 t=a.node_tree;tr=t.nodes.new('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(.84,.83,.84,1)
 mix=t.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.29;t.links.new(tr.outputs[0],mix.inputs[2]);t.links.new(t.nodes['Principled BSDF'].outputs[0],mix.inputs[1]);t.links.new(mix.outputs[0],t.nodes['Material Output'].inputs['Surface'])
 dark=mat(.015,.55,0,42,.009);pollen=mat([.12,.7,.43,.04,.68][j])
 tilt=[.91,1.25,1.69,1.1,1.36][j]
 T=Euler((tilt,[.42,-.32,.46,-.42,.28][j],[-.35,.22,-.4,.2,-.05][j]),'ZYX').to_matrix()
 C=V((-.08,0,[.14,.25,.45,.1,.28][j]))
 def stem(u,t):
  p=V((.67*sin(t*4.5)-.24*t,.22*sin(3*t),-4.4*t))*(t**.45)
  return C+p+V((cos(u*2*pi),sin(u*2*pi),0))*(.022+.052*exp(-8*t))
 grid(stem,20,100,dark)
 N=[9,28,6,16,11][j];width=[.88,.31,1.57,.7,.61][j]
 for i in range(N):
  theta=i*2*pi/N+R.uniform(-.055,.055);h=R.uniform(.91,1.06);rand=R.uniform(-.25,.25);tw=R.uniform(-.43,.43)
  def petal(u,v):
   y=(2*v-1)
   scale=bul(u**[1.55,1.37,1.61,1.07,.82][j])**[.32,.45,.29,.59,.64][j]
   x=(.106+u*[2.4,2.36,2.19,2.45,2.46][j]*h)*(1+u**4*(.025*sin(v*33+i)+.016*cos(60*v)))
   r=width*scale*y
   z=[.61,.11,1.01,.28,.5][j]*sin(u*2.59)+(.47 if i%2 else -.12)*u+tw*y*u+.27*y*y*scale+rand*(u**2)+.12*sin(7*v+i+u*4)*u*u+.045*sin(32*v+u*3+i)*u**4+.015*sin(68*v+u)*scale+.007*sin(149*v+u*1.7)*scale
   return C+T@V((x*cos(theta)-r*sin(theta),x*sin(theta)+r*cos(theta),z))
  grid(petal,52,136,a)
 P=[];F=[];Q=[];G=[]
 size=[.44,.34,.49,.52,.22][j]
 for k in range(580):
  u=k*2.39996;r=sqrt(k/580)*size
  z=.33+.13*sqrt(1-(r/size)**2)+R.uniform(0,.036)
  if k>330:z+=.15*(k-330)/250+.09*sin(7*u)
  d=V((cos(u),sin(u),0));tip=C+T@(d*r+V((0,0,z)))
  if k>330:
   def filament(w,v):
    return C+T@(d*r*(.43+v*.57)+V((.006*cos(w*2*pi),.006*sin(w*2*pi),v*z)))
   patch(filament,6,3,Q,G)
  ball(tip,.016+R.random()*.02,P if k>330 else Q,F if k>330 else G,(1,1,1.38))
 mesh(P,F,pollen);mesh(Q,G,dark)
 if out:render(out)
 else:
  for o in list(s.objects):
   if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
CLASSIC_ORDER=[0,2,1,3,4]
def classic_render(j,out):
 for k in CLASSIC_ORDER[:CLASSIC_ORDER.index(j)]:classic(k)
 classic(j,out)

# ---- Shared parts for new flowers ----
def petal_mat(base):
 a=mat(base,.55,0,130,.001)
 t=a.node_tree;tr=t.nodes.new('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(.84,.83,.84,1)
 mix=t.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.29;t.links.new(tr.outputs[0],mix.inputs[2]);t.links.new(t.nodes['Principled BSDF'].outputs[0],mix.inputs[1]);t.links.new(mix.outputs[0],t.nodes['Material Output'].inputs['Surface'])
 return a
def centre(C,T,size,pollen_tone,dark,count=580,lift=.33):
 pollen=mat(pollen_tone);P=[];F=[];Q=[];G=[]
 for k in range(count):
  u=k*2.39996;r=sqrt(k/count)*size
  z=lift+.13*sqrt(max(0,1-(r/size)**2))+R.uniform(0,.036)
  hi=int(count*.57)
  if k>hi:z+=.15*(k-hi)/(count-hi)+.09*sin(7*u)
  d=V((cos(u),sin(u),0));tip=C+T@(d*r+V((0,0,z)))
  if k>hi:
   def filament(w,v,d=d,r=r,z=z):return C+T@(d*r*(.43+v*.57)+V((.006*cos(w*2*pi),.006*sin(w*2*pi),v*z)))
   patch(filament,6,3,Q,G)
  ball(tip,.016+R.random()*.02,P if k>hi else Q,F if k>hi else G,(1,1,1.38))
 mesh(P,F,pollen);mesh(Q,G,dark)
def stem(C,dark,bend=(.67,4.5,.24,.22,3)):
 def f(u,t):
  p=V((bend[0]*sin(t*bend[1])-bend[2]*t,bend[3]*sin(bend[4]*t),-4.4*t))*(t**.45)
  return C+p+V((cos(u*2*pi),sin(u*2*pi),0))*(.022+.052*exp(-8*t))
 grid(f,20,100,dark)

def smoothstep(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)

# ---- New flowers. Each is one arrangement rule; everything else is shared. ----
def threads(out):
 # C: 21 thread petals, each bent by the same flow field, so neighbours curl together like iron filings round a magnet.
 R.seed(4181);a=petal_mat(.72);dark=mat(.015,.55,0,42,.009)
 T=Euler((.95,.5,-.25),'ZYX').to_matrix();C=V((-.1,0,.3))
 stem(C,dark,(.6,3.6,.3,.25,2.2))
 N=21
 for i in range(N):
  theta=i*2*pi/N+R.uniform(-.05,.05);h=R.uniform(.9,1.08)
  def petal(u,v,theta=theta,h=h,i=i):
   y=2*v-1
   L=2.6*h
   bend=1.1*sin(theta*2+.8)+.6*cos(theta*3)
   ang=theta+bend*u**2.2
   rad=.12+L*u*(1-.18*u**3)
   scale=bul(u**.7)**.5
   r=.16*scale*y
   z=.9*sin(u*2.1)-1.3*u**3.2+.05*y*y*scale+.03*sin(9*v+i)
   cx,cy=rad*cos(ang),rad*sin(ang)
   nx,ny=-sin(ang),cos(ang)
   return C+T@V((cx+nx*r,cy+ny*r,z))
  grid(petal,90,24,a)
 centre(C,T,.38,.55,dark,520)
 render(out)

def guides(out):
 # fixing-accessibility: five broad open petals carrying dark nectar guides, the lines that lead a bee to the centre.
 R.seed(610);a=petal_mat(.78);dark=mat(.015,.55,0,42,.009);ink=mat(.05,.6,0,60,.002)
 T=Euler((1.18,.52,-.2),'ZYX').to_matrix();C=V((-.06,0,.2))
 stem(C,dark,(.55,4.2,.1,.2,2.4))
 N=5
 for i in range(N):
  theta=i*2*pi/N+R.uniform(-.09,.09);h=R.uniform(.88,1.06);tw=R.uniform(-.35,.35);curl=R.uniform(.2,.45)
  def petal(u,v,theta=theta,h=h,tw=tw,i=i,lift=0,curl=curl):
   y=2*v-1;scale=bul(u**1.3)**.42
   x=.1+u*2.3*h
   r=1.04*scale*y*(1+.05*sin(9*v+i))
   z=.34*sin(u*2.1)-curl*u**3+tw*y*u+.34*y*y*scale+.07*sin(5*v+i+u*3)*u*u+.035*sin(23*v+u*3+i)*u**3+.01*sin(97*v+u)*scale+lift
   return C+T@V((x*cos(theta)-r*sin(theta),x*sin(theta)+r*cos(theta),z))
  grid(petal,60,170,a)
  # guides: thin raised strips that start at the throat and fade out by mid-petal
  for g in range(7):
   v0=.5+(g-3)*.055
   def guide(u,w,v0=v0,petal=petal):
    uu=.06+u*(.42-.05*abs(v0-.5)*6)
    return petal(uu,v0+(w-.5)*.012*(1-u*.8),lift=.006)
   grid(guide,40,3,ink)
 centre(C,T,.26,.62,dark,380)
 render(out)

def timelapse(out):
 # remotion-best-practices: twelve petals of one flower, each a frame further into opening, so the bloom turns as you read round it.
 R.seed(987);a=petal_mat(.72);dark=mat(.015,.55,0,42,.009)
 T=Euler((1.18,.3,-.3),'ZYX').to_matrix();C=V((-.05,0,.3))
 stem(C,dark,(.62,4,.22,.2,3))
 N=12
 for i in range(N):
  f=i/(N-1);theta=i*2*pi/N;open_=f**1.2
  L=1.25+1.05*open_;wd=.48+.2*open_;rise=1.7*(1-open_)**1.3+.06
  def petal(u,v,theta=theta,L=L,wd=wd,rise=rise,i=i,f=f):
   y=2*v-1;scale=bul(u**1.25)**.45
   x=.1+u*L
   r=wd*scale*y
   z=rise*u+(.35-.2*f)*y*y*scale+.05*sin(7*v+i)*u*u+.03*sin(29*v+u*3+i)*u**3+.009*sin(131*v)*scale-.25*f*u*u
   return C+T@V((x*cos(theta)-r*sin(theta),x*sin(theta)+r*cos(theta),z))
  grid(petal,48,120,a)
 centre(C,T,.3,.4,dark,460)
 render(out)

def pompon(out):
 # A: 89 petals placed by the golden angle. Inner petals short and upright, outer ones long and open: a pompon that grows like a seed head.
 R.seed(1597);a=petal_mat(.7);dark=mat(.015,.55,0,42,.009)
 T=Euler((1.22,.34,-.2),'ZYX').to_matrix();C=V((-.05,0,.32))
 stem(C,dark)
 N=55
 for i in range(N):
  f=i/(N-1);theta=i*2.39996+R.uniform(-.03,.03);L=.7+1.95*f**.75;wd=.2+.42*f**.7
  rise=1.4*(1-f)**1.4+.05;cup=.6-.35*f;tw=R.uniform(-.2,.2)
  def petal(u,v,theta=theta,L=L,wd=wd,rise=rise,cup=cup,tw=tw,i=i):
   y=2*v-1;scale=bul(u**1.2)**.5
   x=(.08+u*L)
   r=wd*scale*y
   z=rise*u+.35*(1-cup)*u*u*0+cup*y*y*scale*.6+tw*y*u+.06*sin(7*v+i)*u*u+.03*sin(31*v+u*3+i)*u**3+.008*sin(149*v)*scale
   return C+T@V((x*cos(theta)-r*sin(theta),x*sin(theta)+r*cos(theta),z+.1))
  grid(petal,40,90,a)
 centre(C,T,.22,.7,dark,300,.45)
 render(out)


PRESETS={
 'classic:0':('frontend-design','leaf0',lambda o:classic_render(0,o)),
 'classic:1':('taste-skill','leaf1',lambda o:classic_render(1,o)),
 'classic:2':('emil-design-eng','leaf2',lambda o:classic_render(2,o)),
 'classic:3':('gsap-scrolltrigger','leaf3',lambda o:classic_render(3,o)),
 'classic:4':('squeeze','leaf4',lambda o:classic_render(4,o)),
 'threads':('algorithmic-art','leaf5',threads),
 'guides':('fixing-accessibility','leaf6',guides),
 'timelapse':('remotion-best-practices','leaf7',timelapse),
 'pompon':('(study, not used)','-',pompon),
}
if ARGS.list or not ARGS.preset:
 for k,(skill,stem_,_) in PRESETS.items():print(f'{k:12} {skill:26} {stem_}')
 sys.exit(0)
out=ARGS.out or PRESETS[ARGS.preset][1]
if out.endswith('.png'):out=out[:-4]
PRESETS[ARGS.preset][2](out)
print('rendered',out+'.png')
