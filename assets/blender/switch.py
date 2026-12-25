from pathlib import Path
ROOT=Path(__file__).resolve().parent
import bpy as b,math as m
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=21;s.cycles.use_denoising=False;s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=1024
s.world=b.data.worlds.new('studio');s.world.color=(.3,.32,.36)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def mat(c,r=.28,metal=0,t=0):
 a=b.data.materials.new(str(c));a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',(*c,1)),('Roughness',r),('Metallic',metal),('Transmission Weight',t)]:p.inputs[k].default_value=v
 return a
orange=mat((.95,.052,.003),.31);dark=mat((.019,.021,.023),.29,.35);silver=mat((.65,.68,.72),.22,1);gold=mat((.84,.39,.085),.21,1);glass=mat((.55,.58,.62),.14,.1,.78);white=mat((.91,.87,.8));ink=mat((.004,.004,.005))
def obj(a,r):
 o=b.context.object;o.data.materials.append(a)
 if r:
  d=o.modifiers.new('edge','BEVEL');d.width=r;d.segments=6;d.harden_normals=True;o.modifiers.new('n','WEIGHTED_NORMAL')
 return o
def cube(x,y,z,w,h,l,a=dark,r=.035):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=b.context.object;o.dimensions=(w,h,l);b.ops.object.transform_apply(location=False,rotation=False,scale=True);return obj(a,r)
def cyl(x,y,z,r,h,a):
 b.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=h,location=(x,y,z));obj(a,.014)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(4,-8,5.6));s.camera=b.context.object;aim(s.camera);s.camera.data.type='ORTHO';s.camera.data.ortho_scale=3.4
for pos,en,size,color in [((-4,-3,6),550,4,(1,.93,.87)),((2,4,3),740,3,(.86,.92,1)),((4,-1,1),150,1,(1,.54,.29)),((-3,1,-2),240,2,(1,.26,.08))]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;aim(o);o.data.energy=en;o.data.size=size;o.data.color=color
def render(n):
 s.render.filepath=str(ROOT.parent/'renders'/(n+'.png'));b.ops.render.render(write_still=True)
 for o in list(s.objects):
  if o.type not in ('CAMERA','LIGHT'):b.data.objects.remove(o,do_unlink=True)
def cap(a,label):
 o=cube(0,0,0,2,2,.87,a,.125)
 for v in o.data.vertices:
  if v.co.z>0:v.co.x*=.82;v.co.y*=.82
 b.ops.object.text_add(location=(0,0,.437));o=b.context.object;o.data.body=label;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.46 if len(label)>1 else .89;o.data.font=b.data.fonts.load(str(ROOT/'Inter_700Bold.ttf'));o.data.materials.append(ink)
cap(orange,'TEST');render('cap')
cube(0,0,-.16,1.81,1.81,.18,glass,.06)
for i in [-1,1]:
 cube(i*.64,0,.065,.34,1.59,.45,glass,.06);cube(0,i*.625,.065,1,.37,.45,glass)
 for j in [-1,1]:cube(i*.58,j*.8,-.22,.24,.13,.38,glass)
 cube(i*.4,-.828,.04,.19,.052,.22,silver)
cube(0,0,.05,.8,.8,.44,orange);cube(0,0,.37,.57,.17,.32,orange,.018);cube(0,0,.37,.17,.57,.32,orange,.018)
render('stem')
cu=b.data.curves.new('coil','CURVE');cu.dimensions='3D';cu.bevel_depth=.05;cu.bevel_resolution=5;p=cu.splines.new('POLY');p.points.add(799)
for i,v in enumerate(p.points):
 f=i/799;u=14*m.pi*f;v.co=(.365*m.cos(u),.365*m.sin(u),1.14*(f-.5),1)
o=b.data.objects.new('spring',cu);s.collection.objects.link(o);cu.materials.append(silver);render('coil')
cube(0,0,-.12,1.69,1.69,.38);cube(0,0,.04,1.94,1.94,.16)
for i in [-1,1]:
 cube(i*.79,0,.2,.14,1.67,.24);cube(0,i*.79,.2,1.53,.14,.24)
 cube(i*.58,-.925,.02,.26,.14,.24,glass)
 cube(i*.54,i*.24,-.52,.13,.065,.64,gold,.012);cyl(i*.57,-i*.48,-.41,.088,.32,dark)
 for j in [-1,1]:cyl(i*.61,j*.61,.21,.074,.18,silver)
 cube(i*.49,.05,.24,.05,.65,.23,gold,.01)
cyl(0,0,.17,.44,.14,silver);cyl(0,0,.27,.25,.21,dark);cyl(0,0,-.48,.24,.4,dark)
render('base')
for a,n in [(white,'w'),(orange,'r')]:
 for l in '258':cap(a,l);render(n+l)
