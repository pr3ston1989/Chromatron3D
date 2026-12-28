"""Water management and orchard walls, registered to the existing mill and collector."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model, plate
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

reset_scene()
folder = MODELS / 'scenery'
with bpy.data.libraries.load(str(folder/'heliostat-terrain.blend')) as (_, data):
    data.meshes = ['heliostat-terrain']
ground = data.meshes[0]
bed = BVHTree.FromPolygons([v.co.copy() for v in ground.vertices],
                          [tuple(p.vertices) for p in ground.polygons])
bpy.data.meshes.remove(ground)

m = Sculpture()
shade = paint('Mill recessed brick', (.132,.062,.032),.03,.86)
stone = paint('Mill honey ashlar', (.32,.191,.093),.04,.77)
cap = paint('Mill limestone trim', (.51,.352,.18),.04,.61)
copper = paint('Mill verdigris', (.033,.146,.119),.48,.42)
gold = paint('Mill burnished brass', (.46,.194,.039),.6,.33)
glass = paint('Mill lantern glass', (1,.48,.082),.14,.28,.84)
leaf = paint('Mill climbing foliage', (.044,.102,.018),.02,.85)
lime = paint('Mill foliage tips', (.172,.249,.031),.02,.82)
rose = paint('Mill trumpet flowers', (.77,.092,.017),.02,.66)
water = paint('Millrace whitewater', (.071,.39,.395),.14,.24)


def site(cx, cy, height, size, angle):
    """Use the local axes of the moving wheel, olive steps or pointing mirror."""
    start = len(m.vertices)
    def world(x,y,z):
        return (cx+size*(x*cos(angle)-y*sin(angle)), cy+size*(y*cos(angle)+x*sin(angle)),
                height+size*z)
    def soil(x,y):
        a,b,_ = world(x,y,0)
        return (bed.ray_cast((a,b,60),(0,0,-1))[0].z-40-height)/size
    def bake():
        m.vertices[start:] = [world(*v) for v in m.vertices[start:]]
    return soil,bake


def course(x,y,z,w,d,h,finish,top,bevel=.05):
    b = min(bevel,h*.4)
    corner = min(.16,w*.29,d*.29)
    plate(m, [(w,d,corner,z),(w,d,corner,z+h-b),(w-b,d-b,corner,z+h)],
          shade,[finish,top],(x,y))


def revetment(soil,x,y,w,d,c,z):
    # Bury every corner and the midpoints of long edges. The stepping is
    # inside the bank, so only the masonry above the hillside is exposed.
    outline = [(-w,-d+c),(-w+c,-d),(w-c,-d),(w,-d+c),
               (w,d-c),(w-c,d),(-w+c,d),(-w,d-c)]
    for i,(u,v) in enumerate(outline):
        p,q = outline[(i+1)%8]
        line = [(u+(p-u)*t,v+(q-v)*t) for t in (0,.5,1)]
        floor = min([z-.73]+[soil(x+a*1.14,y+b*1.14)-.54 for a,b in line])
        m.loft([[(x+a*k,y+b*k,h) for a,b,k in [(u,v,scale),(p,q,scale),(p,q,.68),(u,v,.68)]]
                for h,scale in [(floor,1.14),(z-.29,1),(z-.21,1.035),(z-.12,1.035),(z,1)]],
               shade,[stone,shade,cap,stone])


def climber(x,y,z,length,phase):
    # Alternating folded leaves emerging from the runner on the coping.
    nodes = [(x+.114*sin(i*1.7+phase),y+.08*cos(i*1.3),z-i*length/6) for i in range(7)]
    m.cable([(*v,.042) for v in nodes],leaf,4)
    for i,(a,b,c) in enumerate(nodes):
        for sign in (-1,1):
            t = phase+i*2.35+sign*.65
            dx,dy = .29*sign+.12*sin(t),.21*cos(t)
            color = lime if sin(t)>.13 else leaf
            m.blade([(a,b,c,.023,.02),(a+dx,b+dy,c+.13,.179,.116),
                     (a+1.61*dx,b+1.61*dy,c-.037,.012,.009)],color,leaf)
        if i in (0,2,5):
            m.lathe([(a,b,c,.042,.042),(a,b,c+.17,.164,.135),
                     (a,b,c+.22,.076,.068)],rose,6,bands=[rose,cap])


def pump():
    soil,bake = site(22.55,-6.65,-8.98,1.17,-.51)
    revetment(soil,-.16,.22,6.81,2.4,.28,.08)
    # A ribbed copper lantern penetrates the roof slope. Chamfered stone
    # cheeks and glazing sit in front of the existing louvred ridge.
    x,y = -1.02,-2.83
    profile = [(4.02,1.03),(4.94,1.05),(5.15,1.19),(5.24,1.15),
               (5.36,.91),(6.12,.91),(6.18,1.19),(6.31,1.24),
               (6.42,.83),(6.75,.48),(6.89,.16),(7.11,.055)]
    m.lathe([(x,y,z,r,.79*r) for z,r in profile],copper,12,
            bands=[copper,shade,gold,copper,glass,shade,gold,copper,copper,copper,gold])
    for i in range(12):
        a = tau*i/12
        def spoke(z,r,w):
            return (x+r*cos(a),y+.79*r*sin(a),z,w)
        m.cable([spoke(5.28,.97,.092),spoke(5.92,.93,.067),spoke(6.18,1.04,.119)],copper,5)
        m.cable([spoke(z,r+.01,.038) for z,r in profile[7:11]],gold,4)
    for side in (-1,1):
        m.cable([(x+side*.88,-2.21,5.08,.089),(x+side*2.14,-1.82,4.14,.086),
                 (x+side*2.86,-1.62,4.01,.087)],gold,6)
        climber(x+side*2.48,-1.54,4.08,1.59,side)
    # Metering gate on the two coping stones next to the last arch.
    for sign in (-1,1):
        a,b = 1.65,sign*1.16
        course(a,b,5.28,.25,.23,.39,shade,gold)
        course(a,b,5.65,.139,.133,1.06,copper,gold)
        m.cable([(a+.55,b,5.38,.10),(a,b,6.46,.077)],gold,5)
        m.cable([(a,b,6.46,.18),(a,b*1.16,6.46,.19),(a,b*1.28,6.46,.11)],gold,8)
    m.cable([(1.65,-1.28,6.46,.128),(1.65,1.28,6.46,.128)],shade,8)
    for b in (-.68,.68):
        m.cable([(1.65,b,5.32,.039),(1.65,b,6.48,.047)],gold,5)
    course(1.65,0,5.29,.108,1.06,.31,copper,gold)
    for x in (1.72,3.98,6.05):
        climber(x,1.48,5.21+.047*x,1.56+.51*cos(x),x)
    # Overfall follows the outside of the buckets, then breaks into
    # unequal ribbons. Their shared shader follows gravity into the pond.
    for i in range(6):
        b = -.88+i*.193
        pts = [(1.48,5.152),(.61,5.187),(-.38,5.205),(-1.04,5.17),
               (-1.88,4.91),(-2.51,4.34),(-2.86,3.58),(-3.04,2.40),(-3.19,.832)]
        k = .087+.037*cos(4*i)
        m.cable([(u+min(j/7,1)*.088*sin(i*3.1),b+.028*sin(j+i),v+.04*cos(i+j),
                  k*(1.16+.31*sin(j+i))) for j,(u,v) in enumerate(pts)],water,5)
        m.lathe([(-3.19,b,.80,.24,.14),(-3.15,b,.943+.044*sin(i),.34,.19),
                 (-3.15,b,1.16+.18*sin(i),.064,.053)],water,6)
    for i in range(3):
        m.cable([(-3.14-(.52+.37*i)*sin(t*pi/10),-.3-(.79+.18*i)*cos(t*pi/10),
                  .864+.012*i,.046-.007*i) for t in range(11)],water,5)
    bake()


def gardens():
    soil,bake = site(9.7,-15.8,-9.65,1.27,-.68)
    for x,y,z,w,d in [(-3.45,.44,1.2,1.82,2.91),(0,.22,.72,1.73,2.74),(3.2,-.32,.14,1.64,2.56)]:
        revetment(soil,x,y,w*.967,d*.97,.82,z+.81)
        for side in (-1,1):
            climber(x+side*.79,y+d,z+1.21,1.54+.38*side,x)
    bake()
    soil,bake = site(-10.5,13.4,-9.1,1.25,pi-.26)
    revetment(soil,0,0,3.76,2.8,.82,.04)
    # Stairs descend to the approach. Raised parterres flank the
    # clear service path, with a returned brass handrail on either side.
    risers = 6
    end = -3.99
    landing = soil(0,end)+.05
    for j in range(risers):
        y = -2.94+(end+2.94)*j/(risers-1)
        top = .32+(landing-.32)*j/(risers-1)
        floor = min(top-.31,soil(0,y)-.25)
        course(0,y,floor,1.08,.114,top-floor,stone,cap)
    for sign in (-1,1):
        for x,y,w,d in [(sign*3.14,0,.49,1.99),(sign*2.02,-2.29,.91,.39)]:
            course(x,y,.31,w,d,.38,stone,cap)
            course(x,y,.671,w+.064,d+.064,.115,shade,gold)
            course(x,y,.756,w-.03,d-.03,.136,leaf,leaf)
            for i in (-1,0,1):
                climber(x+i*(w-.29),y+i*(d-.27),.98,.43,i+x)
        for y,z in [(-2.94,.32),(end,landing)]:
            m.cable([(sign*.98,y,z,.081),(sign*.98,y,z+.78,.053)],copper,6)
        m.cable([(sign*.98,-2.48,1.12,.062),(sign*.98,-2.94,1.10,.062),
                 (sign*.98,end,landing+.78,.062),(sign*.98,end-.15,landing+.78,.072)],gold,6)
    bake()


pump()
gardens()
base = min(p[2] for p in m.vertices)
m.vertices = [(x,y,z-base) for x,y,z in m.vertices]
obj = m.object('heliostat-millrace')
finish_surface(obj,reach=.6)
export_model(obj,17000,folder)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)
print('World anchor',base)
