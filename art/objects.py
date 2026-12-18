import bpy as b,math as m,os,random
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V, Euler
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=int(os.getenv('S','12'));s.cycles.use_denoising=False;s.cycles.max_bounces=5
s.render.resolution_x=s.render.resolution_y=int(os.getenv('W','1080'));s.render.film_transparent=True
s.world=b.data.worlds.new('studio');s.world.color=(.18,)*3
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def aim(o,t=(0,0,0)):o.rotation_euler=(V(t)-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-14,0));cam=s.camera=b.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=6.2;aim(cam)
for xyz,p,w,h in [((-4,-3,6),980,3,5),((2,3,3),850,2,4),((4,-4,1),138,.9,6),((-5,2,0),220,1,3)]:
 b.ops.object.light_add(type='AREA',location=xyz);o=b.context.object;aim(o);o.data.energy=p;o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h
def render(name):
 s.render.filepath=os.path.abspath(name+'.png');b.ops.render.render(write_still=True)
 for o in list(s.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
def mat(x,r=.48,metal=0,freq=0,bump=.02):
 a=b.data.materials.new('a');a.use_nodes=True;t=a.node_tree;n=t.nodes.get('Principled BSDF')
 n.inputs['Base Color'].default_value=(*(x if type(x)==tuple else [x]*3),1);n.inputs['Roughness'].default_value=r;n.inputs['Metallic'].default_value=metal
 if freq:
  no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=freq;no.inputs['Detail'].default_value=4
  u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.58;u.inputs['Distance'].default_value=bump;t.links.new(no.outputs['Fac'],u.inputs['Height']);t.links.new(u.outputs[0],n.inputs['Normal'])
 return a
def add(a,bevel=0):
 o=b.context.object;o.data.materials.append(a)
 for p in o.data.polygons:p.use_smooth=True
 if bevel:
  d=o.modifiers.new('soft','BEVEL');d.width=bevel;d.segments=4;o.modifiers.new('normals','WEIGHTED_NORMAL')
 return o
def sphere(pos,r,a):
 b.ops.mesh.primitive_uv_sphere_add(segments=112,ring_count=68,radius=r,location=pos);return add(a)
def rod(p,q,r,mt,bevel=0):
 d=V(q)-V(p);b.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=d.length,location=(V(p)+V(q))/2)
 o=add(mt,bevel);o.rotation_euler=d.to_track_quat('Z','X').to_euler();return o
white=mat((.81,.82,.835),.62,0,96,.0012)
silver=mat(.62,.23,1,164,.0014)
whiteMetal=mat(.67,.38,.82,162,.0008)
black=mat(.014,.36,.15,80,.009)
red=mat((.73,.024,.005),.235,.1,94,.001)
def relief():
 for i in range(50):
  t=i/49;a=(t-.5)*3.46
  P=[];F=[];l=160
  for k in range(l+1):
   x=3.46*(k/l-.5);z=1.13+.48*cos(x*2.14-.94+2*sin(t*pi)-3*t)+.30*cos(x*1.04+4*t-1.4)+.16*cos(x*1.6+3.3*t)
   z+=.23*sin(x*1.7+t*6.28)
   P.extend([(x,a,0),(x,a,z)])
   if k:F.append((k*2-2,k*2,k*2+1,k*2-1))
  me=b.data.meshes.new('shell');me.from_pydata(P,[],F);me.update();o=b.data.objects.new('o',me);s.collection.objects.link(o);o.data.materials.append(white)
  for p in me.polygons:p.use_smooth=True
  mod=o.modifiers.new('stock','SOLIDIFY');mod.thickness=.053;mod.offset=0
  d=o.modifiers.new('r','BEVEL');d.width=.008;d.segments=3;d.limit_method='ANGLE';d.angle_limit=.7
  o.modifiers.new('norm','WEIGHTED_NORMAL')
def weight():
 rod((0,0,-2.05),(0,0,-1.84),.839,black,.062)
 rod((0,0,-1.84),(0,0,-1.785),.422,silver,.018)
 b.ops.mesh.primitive_cone_add(vertices=120,radius1=.318,radius2=.046,depth=2.46,location=(0,0,-.556));add(black,.025)
 rod((0,0,.63),(0,0,1.42),.023,silver)
 a=V((-1.45,-.16,1.78));z=V((1.61,.17755,1.02))
 rod(a,z,.034,silver,.012)
 sphere((0,0,1.42),.098,black);sphere((0,-.08,1.42),.04,silver)
 for p in [a,z]:sphere(p,.07,silver)
 r=a+V((0,0,-1.53));rod(a,r,.0096,black);sphere(r,.674,red)
 rod(r+V((0,0,.64)),r+V((0,0,.72)),.041,black,.008)
 k=z+V((0,0,-1.945))
 rod(z,k+V((0,0,.59)),.01,black)
 b.ops.mesh.primitive_torus_add(major_radius=.476,minor_radius=.149,major_segments=128,minor_segments=56,location=k,rotation=(1.61,.07,-.46));add(black)
 sphere(k+V((0,0,.619)),.04,silver)
 p=z.lerp(a,.28)
 rod(p,p+V((0,0,-.718)),.009,black);sphere(p,.049,black)
 rr=p+V((0,0,-.93));sphere(rr,.23,whiteMetal)
j=os.getenv('OBJ','em')
if 'e' in j:
 relief();cam.location=(6.8,-12,8.3);cam.data.ortho_scale=5.46;aim(cam,(0,0,.893));render('tides')
if 'm' in j:
 weight();cam.location=(.3,-13,1.69);cam.data.ortho_scale=4.96;aim(cam,(0,0,-.064));render('pivot')

if 'p' in j:
 s.world.color=(.045,)*3
 relief()
 cam.location=(-7,-9,4.2);cam.data.ortho_scale=2.54;aim(cam,(.2,-.25,1.07));render('pleats')
if 'b' in j:
 s.world.color=(.06,)*3;weight()
 cam.location=(2,-9,1.9);cam.data.ortho_scale=2.08;aim(cam,(-1.32,0,.75));render('porbit')

