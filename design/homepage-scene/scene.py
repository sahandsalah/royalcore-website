import bpy,sys,math
from mathutils import Vector
mode,view,W,H,S,out,lang=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]),sys.argv[6],sys.argv[7]
M=1 if lang=='en' else -1  # Arabic and Kurdish: devices on the left
D=mode=='dark'; R=math.radians
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (1,3,5))+(1,)
def mat(n,c,rough=.5,metal=0,coat=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05
    return m
def stone(n,a,b_,rough,sc_=1.2,bump=.12):
    m=mat(n,a,rough); t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']
    co=N.new('ShaderNodeTexCoord'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=sc_; n1.inputs['Detail'].default_value=12; n1.inputs['Roughness'].default_value=.68
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=38; n2.inputs['Detail'].default_value=8
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=lin(a); r.color_ramp.elements[1].color=lin(b_)
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03
    for x in (n1,n2): L.new(co.outputs['Object'],x.inputs['Vector'])
    L.new(n1.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); L.new(n2.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal']); return m
def screen(n,img,e):
    m=mat(n,'#000000',.08,0,.6); t=m.node_tree; b=t.nodes['Principled BSDF']; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(img); i.interpolation='Cubic'
    t.links.new(i.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=e; return m
def rr(n,w,h,r,t,m,par=None,loc=(0,0,0),bev=0,y0=0,seg=16):
    pts=[]
    for cx,cy,a in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for k in range(seg+1):
            q=R(a+90*k/seg); pts.append((cx+r*math.cos(q),cy+r*math.sin(q)+y0))
    c=len(pts); v=[(x,y,0) for x,y in pts]+[(x,y,t) for x,y in pts]
    f=[list(range(c))[::-1],list(range(c,2*c))]+[[i,(i+1)%c,(i+1)%c+c,i+c] for i in range(c)]
    if t==0: v=v[:c]; f=[list(range(c))]
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); uv=me.uv_layers.new()
    for l in me.loops:
        x,y,_=me.vertices[l.vertex_index].co; uv.data[l.index].uv=(x/w+.5,(y-y0)/h+.5)
    me.materials.append(m); o=bpy.data.objects.new(n,me); col.objects.link(o); o.location=loc; o.parent=par
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; b.limit_method='ANGLE'; b.angle_limit=R(40); b.harden_normals=False
        for p in me.polygons: p.use_smooth=True
        w_=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def empty(loc,rot,par=None):
    o=bpy.data.objects.new('e',None); col.objects.link(o); o.location=loc; o.rotation_euler=[R(a) for a in rot]; o.parent=par; return o
metal=mat('metal','#4B5452' if D else '#C9CFCD',.32,1); edge=mat('edge','#8A9693' if D else '#DDE2E0',.2,1)
glass=mat('glass','#050807',.08,0,1); key=mat('key','#0B0F0E' if D else '#1B2422',.45)
import os; H0=os.path.dirname(os.path.abspath(__file__))
e=1.0 if D else 1.15
sl=screen('sl',H0+'/laptop-'+lang+'.png',e); sp=screen('sp',H0+'/phone-'+lang+'.png',e)
# stones: a long switch-shaped slab with a round disc
s1=stone('s1','#2E3735' if D else '#CFD5D1','#566260' if D else '#EDEFEB',.55); s2=stone('s2','#0B4642' if D else '#7DB9B3','#12665F' if D else '#A9D3CE',.35,.9,.05)
rr('slab',6.9,3.3,1.649,.75,s1,loc=(0,0,-.75),bev=.07,seg=48)
rr('disc',2.36,2.36,1.179,.16,s2,loc=(2.1*M,0,0),bev=.05,seg=48)
# laptop
lp=empty((-.93*M,-.05,.02),(0,0,M*(-13 if view=='wide' else -8)))
rr('base',3.12,2.16,.16,.1,metal,lp,bev=.022)
rr('well',2.72,1.0,.05,.004,key,lp,(0,.36,.0985))
for r_ in range(6):
    n=14 if r_<5 else 9
    for c in range(n):
        if r_==5:
            ws=[.17]*3+[.21,.98,.21]+[.17]*3; x=-1.33+sum(ws[:c])+.0175*c+ws[c]/2; w=ws[c]
        else: w=.172; x=-1.33+c*.1915+w/2
        rr('k',w,.135,.025,.016,key,lp,(x,.79-r_*.17+(.0),.1025),bev=.005,seg=3)
rr('pad',1.05,.66,.05,.002,edge if not D else metal,lp,(0,-.58,.0995))
lid=empty((0,1.05,.085),(72,0,0),lp)
rr('lid',3.12,2.08,.13,.045,metal,lid,(0,0,-.045),bev=.016,y0=1.05)
rr('bez',3.06,2.02,.11,.004,glass,lid,(0,0,.0),y0=1.05)
rr('scr',2.94,2.94*.625,.07,0,sl,lid,(0,0,.0055),y0=1.065)
# phone
ph=empty((2.1*M,-.25,.19),(77,0,M*(-22 if view=='wide' else -14)))
rr('pb',.82,1.7,.135,.085,edge,ph,(0,0,-.085),bev=.022,y0=.85)
rr('pg',.795,1.675,.125,.003,glass,ph,(0,0,0),y0=.85)
rr('ps',.755,.755*1690/780,.108,0,sp,ph,(0,0,.0042),y0=.85)
st=rr('stand',.4,.62,.1,.03,metal,empty((0,.66,-.12),(28,0,0),ph),bev=.01,y0=-.31)
# floor and wall
fl=stone('fl','#0B1513' if D else '#E3EBE8','#13211E' if D else '#EEF4F1',.4 if D else .6,.5,.05); wl=stone('wl','#0D1A17' if D else '#DCEAE6','#152622' if D else '#E8F2EF',.8,.45,.25)
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.75)); bpy.context.object.data.materials.append(fl)
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,4.6,0),rotation=(R(90),0,0)); bpy.context.object.data.materials.append(wl)
def aim(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def area(loc,t,p,c,sx,sy):
    loc=(loc[0]*M,)+loc[1:]; t=(t[0]*M,)+t[1:]
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=p; l.color=lin(c)[:3]; o=bpy.data.objects.new('a',l); col.objects.link(o); o.location=loc; aim(o,t); return o
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']; bg.inputs[0].default_value=lin('#20403A' if D else '#F2FAF8'); bg.inputs[1].default_value=.3 if D else .32
if D:
    area((-3.5,3.2,5.2),(-.5,0,.6),520,'#FFF1DE',3.5,1.2); area((6.5,1.5,3.2),(1.6,0,.6),420,'#7FE0D2',1.2,4); area((-6,-4,3.5),(0,0,.4),170,'#FFF4E6',3,3)
else:
    area((-5,-2.5,7),(0,0,.4),760,'#FFF6EA',2.2,2.2); area((6.5,0,4),(1.5,0,.6),150,'#D6FFF8',2,4)
# slanted window light on the wall
sp_=bpy.data.lights.new('s','SPOT'); sp_.energy=5200 if D else 2600; sp_.spot_size=R(46); sp_.shadow_soft_size=.05; sp_.color=lin('#CFEFE6' if D else '#FFF3E0')[:3]
so=bpy.data.objects.new('s',sp_); col.objects.link(so); so.location=(-8.5*M,-2.2,7.5); aim(so,(1.2*M,4.6,2.0))
g=empty(so.location.lerp(Vector((1.2*M,4.6,2.0)),.35),(0,0,0)); g.rotation_euler=so.rotation_euler
blk=mat('blk','#000000',1)
for i in range(-5,6):
    q=rr('slat',7,.24,.01,.01,blk,g,(0,i*.52,0),seg=1); q.visible_camera=False; q.visible_glossy=False
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co
if view=='wide': co.location=(-.8*M,-13.6,4.1); aim(co,(0,0,.62)); cam.lens=49; cam.shift_x=-.17*M
else: co.location=(.35*M,-12.5,4.0); aim(co,(.35*M,0,.6)); cam.lens=63; cam.shift_y=.12
cam.dof.use_dof=True; cam.dof.focus_distance=14.2 if view=='wide' else 13; cam.dof.aperture_fstop=1.2
sc.render.engine='CYCLES'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=8; sc.cycles.adaptive_threshold=.02
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast' if D else 'AgX - High Contrast'; sc.view_settings.exposure=.25 if D else .75
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
