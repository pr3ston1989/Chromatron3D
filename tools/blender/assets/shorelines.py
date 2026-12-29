"""Blender foreground assemblies surveyed against the eight campaign stages.
Run blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/shorelines.py
Optionally append -- and one or more world IDs. Blender Z up, metres.
"""
from pathlib import Path
from math import cos, sin, tau, pi
import sys
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


class Detail(Sculpture):
    """Five material slots with baked creases and no extra image maps."""
    def __init__(self,colours,metal=0.,light=0.):
        super().__init__()
        self.colours=[paint('Shore '+name,rgb,metal if i<4 else .06,
                         (.48,.40,.34,.27,.25)[i],light if i==4 else 0)
                      for i,(name,rgb) in enumerate(zip(
                          ('root','side','face','lip','heart'),colours))]

    def blade(self,root,azimuth,profile,faces=(1,2,3),skew=0.):
        # A folded, tapered blade. The offset of the raised central rib
        # varies along its length so that the specular line comes and goes.
        x,y,z=root
        rows=[]
        for i,(l,h,w) in enumerate(profile):
            a=azimuth+skew*i
            rows.append([(x+l*cos(a)-v*w*sin(a),y+l*sin(a)+v*w*cos(a),
                          z+h+w*rise) for v,rise in [(-1,0),(.07,.38),(1,0),(0,-.17)]])
        self.loft(rows,self.colours[faces[0]],[self.colours[f] for f in faces])

    def bud(self,base,size):
        x,y,z=base
        self.lathe([(x,y,z-.32*size,size*.65,size*.65),
                    (x,y,z+.45*size,size,size),(x,y,z+size,.49*size,.49*size)],
                   self.colours[4],7)


def blossom(m,base,radius,phase,count=6):
    for i in range(count):
        a=tau*i/count+phase
        r=radius*(.94+.08*cos(4.3*i))
        m.blade(base,a,[(l*r,h*r,w*r) for l,h,w in
                [(.04,0,.065),(.46,.19,.28),(.86,.43+.19*sin(i),.38),(.99,.52,.11)]],
                (2,2,3),.045)
    m.bud(base,.27*radius)


def heliostat():
    # Cascading nasturtiums grow on the clipped hedge beside the sluice.
    m=Detail([(.015,.092,.029),(.053,.21,.048),(.78,.089,.009),(1.,.51,.045),(1.,.86,.19)],light=.28)
    for i,(x,h,s,a) in enumerate([(-2.18,.08,.75,.9),(-1.45,.31,1.,1.4),
            (-.76,-.07,.65,1.9),(0,-.03,.82,.16),(.8,0,1.13,2.4),(1.45,-.23,.86,.81),(2.10,.04,.68,1.4)]):
        p=(x,.12*sin(i*3.),h)
        q=(x+.17*cos(a),p[1]+.28*cos(i),h+.61*s)
        m.cable([(x,0,h-.51,.058),(*p,.049),(x+.16,p[1],h+.35*s,.043),(*q,.031)],m.colours[0],5)
        for k in range(5):
            angle=a+k*tau/5
            m.blade(p,angle,[(r*s,z*s,w*s) for r,z,w in
                [(.02,.01,.042),(.21,.30,.21),(.49,.25,.27),(.67,.07,.045)]],(0,1,1),-.062)
        blossom(m,q,.316*s,a,5)
    return m


def sanctuary():
    # Pink bell flowers spring from a spray of deep green sword leaves.
    m=Detail([(.019,.087,.063),(.08,.247,.131),(.66,.121,.24),(1.,.65,.53),(1.,.58,.074)],light=.46)
    for i,(x,z,h) in enumerate([(-.94,-.15,1.03),(-.59,-.08,1.58),(.06,0,1.25),(.48,.43,1.52),(.78,-.13,1.05)]):
        a=1.5+i*2.39
        p=(x,.04,z)
        def at(t):
            return (x+.41*cos(a)*t*t,.04+.32*sin(a)*t,z+t*h)
        m.cable([(*at(t),r) for t,r in [(-.39,.071),(0,.049),(.43,.042),(.72,.035),(1.,.021)]],m.colours[0],6)
        for j in range(5):
            m.blade(p,a+j*tau/5,[(.012,0,.026),(.12,.29,.12),(.45,.52,.145),
                                 (.74,.51+.27*cos(j+i),.012)],(0,1,1),.072)
        blossom(m,at(1.),.308+.044*cos(i*2.),a)
        if i%2:
            blossom(m,at(.72),.22,a+.81,5)
    return m


def grotto():
    # Asymmetric skirts and radial gills over a slender, leaning stalk.
    m=Detail([(.042,.035,.15),(.135,.055,.34),(.048,.36,.53),(.47,.92,.93),(.083,.86,1.)],light=.75)
    for i,(x,y,z,h,r) in enumerate([(-1.1,-.12,-.07,.92,.40),(-.8,.24,-.05,1.53,.61),
          (-.45,.04,0,.68,.26),(.14,-.28,-.04,.96,.33),(.71,.03,-.05,1.69,.67),
          (1.14,-.31,-.06,.83,.44),(1.35,.31,-.05,1.18,.37)]):
        a=i*2.4
        def at(k):
            return (x+r*.34*cos(a)*k,y+r*.24*sin(a)*k,z+k*h)
        m.cable([(*at(t),w*r) for t,w in [(-.26,.33),(0,.25),(.36,.13),(.83,.156),(1.,.29)]],m.colours[1],7)
        tx,ty,tz=at(1.)
        def v(theta,w,level):
            return (tx+r*w*cos(theta),ty+r*w*sin(theta),
                    tz+r*(level+(.085*sin(theta*3.+a)+.15*cos(theta+a))*w))
        m.loft([[v(tau*j/14,w,l) for j in range(14)]
                for w,l in [(.21,-.16),(.62,-.13),(1.,-.28),(1.,-.155),(.74,.204),(.36,.49),(.086,.608)]],
               m.colours[0],[m.colours[j] for j in (3,4,3,2,1,2)])
        for k in range(7):
            angle=tau*k/7
            m.cable([(*v(angle,w,l),.039*r) for w,l in [(.18,-.21),(.62,-.17),(.97,-.29)]],m.colours[1],4)
            m.bud(v(angle+.1,.39,.472),r*(.043+.045*abs(cos(k))))
    return m


def abyss():
    # Rooted fans either side of the pressurised service line. The amber
    # edge lights turn towards the shallows. Keep the pipe visible between them.
    m=Detail([(.034,.025,.17),(.089,.12,.43),(.35,.076,.4),(.85,.12,.18),(1.,.44,.073)],light=.61)
    for i,(x,y,z,h) in enumerate([(.72,.94,.18,1.46),(.52,.48,-.02,1.93),(.69,-.07,-.29,1.59),
            (.88,-.55,-.50,1.18),(-.88,.62,.03,1.28),(-1.39,.18,-.18,1.63)]):
        m.cable([(x,y,z-.58,.19),(x,y,z+.15,.145),(x+.065,y,z+.34,.116)],m.colours[0],7)
        for j in range(6):
            a=(.92 if x<0 else -.36)+1.63*j+.66*i
            s=h*(.74+.23*sin(2.4*j+i))
            # The leaf follows a continuous curve and tapers at both ends.
            profile=[(.03,0,.039),(.12,.26,.12),(.265,.52,.14),(.21,.78,.115),(.34,1.,.04)]
            m.blade((x,y,z+.12),a,[(l*s,v*s,w*s) for l,v,w in profile],
                    (0,1,2,3 if j%2 else 4),.133)
    return m

def frost():
    # A fracture at the windward toe, with broken shelves and a frosted lip.
    m=Detail([(.028,.103,.24),(.076,.275,.48),(.18,.48,.61),(.51,.81,.94),(.62,.85,.98)],light=.11)
    for i,(x,y,z,lean,h,w) in enumerate([(-1.28,-.04,.02,-.26,.91,.44),(-.74,.22,-.08,-.32,1.56,.54),
         (-.12,-.02,.08,.17,1.93,.72),(.49,.26,.23,.33,1.27,.39),(1.04,-.05,-.13,.42,1.14,.42),
         (1.43,.23,-.17,.54,.67,.23)]):
        a=i*.44-.63
        def corner(k,d,e):
            u,v=[(-.97,-.46),(-.62,-1.),(.56,-.92),(1.,-.24),(.71,.81),(-.82,.72)][k]
            t=(.79+.15*cos(i))*e
            return (x+lean*e+d*w*(u*cos(a)+.72*v*sin(a)),
                    y+.15*t+d*w*(-u*sin(a)+.72*v*cos(a)),
                    z+h*e+.23*w*d*(v-.6*u)*max(0.,e))
        m.loft([[corner(k,d,e) for k in range(6)] for d,e in
                [(1.,-.48),(.96,.27),(.84,.59),(.88,.63),(.64,.905),(.65,.97),(.53,1.)]],
                m.colours[0],[m.colours[j] for j in (0,1,2,1,3,4)])
        for k in (3,4):
            q=Vector(corner(k,.68,.95))
            m.lathe([(q.x,q.y,q.z+l*h,w*r,w*r) for l,r in
                [(-.30+.09*sin(i+k),.012),(-.13,.059),(0,.14)]],m.colours[3],5)
    return m


def forge():
    # A colonnade of splitting basalt, thin bands of hot rock beneath
    # the cooler upper faces. Each fracture forks back into its own cap.
    m=Detail([(.041,.014,.028),(.096,.032,.031),(.164,.069,.061),(.324,.066,.015),(1.,.165,.008)],light=1.44)
    for i,(x,y,h,r) in enumerate([(-.19,1.2,1.21,.45),(.28,.99,.80,.24),(-.29,.54,1.65,.43),
            (.11,.13,1.12,.33),(-.31,-.23,1.38,.36),(.21,-.51,.80,.30),(-.18,-.93,1.16,.37),(.32,-1.23,.69,.27),
            (-.13,-1.59,.66,.37),(.18,-1.88,.82,.22)]):
        def stone(a,d,v):
            return (x+d*r*cos(a)+.13*v,y+d*r*sin(a),h*v+.11*d*r*sin(a+i))
        m.loft([[stone(k*tau/6+i*.43,d,v) for k in range(6)] for d,v in
            [(1.,-.49),(.93,.22),(.94,.57),(.89,.59),(.98,.64),(.94,.93),(.8,1.)]],
            m.colours[0],[m.colours[j] for j in (0,1,4,3,1,2)])
        if i%2==0:
            for a,l in [(.37,.84),(-.86,.46)]:
                m.cable([(*stone(i+a+.18*sin(12*k),k,1.001),.016+.009*k)
                         for k in (.02,.21,.38,l)],m.colours[4],4)
    return m


def beacon(m,x,y,h,s):
    # Recessed segmented collar, heat shield and a split optical beacon.
    def pad(w,d,z,b,mat,cap):
        plate(m,[(w*.90,d*.93,.04,z),(w,d,.054,z+.025),
              (w,d,.054,z+b-.026),(w*.9,d*.93,.05,z+b)],
              m.colours[mat],[m.colours[mat],m.colours[mat],m.colours[cap]],(x,y))
    pad(.286,.34,-.039,.176,0,2)
    pad(.224,.286,.115,.115,1,0)
    m.lathe([(x,y,z,r,r) for z,r in [(.186,.202),(.286,.193),(.37,.139),
          (h-.24,.131),(h-.207,.18),(h-.075,.17),(h,.13)]],
          m.colours[1],10,bands=[m.colours[j] for j in (0,2,1,3,4,2)])
    for side in (-1,1):
        m.cable([(x+side*.17,y+.12,.17,.049),(x+side*.19,y+.093,h-.26,.045),
                 (x+side*.127,y+.055,h-.012,.048)],m.colours[0],5)
    m.cable([(x,y+.19,.29,.041),(x+.059*s,y+.145,h-.26,.027)],m.colours[3],5)


def observatory():
    # Directional perimeter lamps on the existing rectilinear pad. They
    # sit outboard of the chevrons and below the path of the departing ship.
    m=Detail([(.011,.026,.069),(.088,.185,.35),(.55,.674,.82),(.67,.221,.039),(.04,.68,1.)],.46,1.66)
    for s in (-1,1):
        beacon(m,s*1.315,.264*s,.87,s)
    return m


def shipyard():
    # Recessed charging cabinets flank the nose on the loading line, ahead
    # of the last stop of the mobile inspection arch.
    m=Detail([(.012,.026,.061),(.052,.126,.22),(.45,.562,.64),(.86,.274,.032),(.1,.79,1.)],.49,1.52)
    for side in (-1,1):
        x=1.39*side
        beacon(m,x,0,.81,side)
        u=x+.368*side
        plate(m,[(.12,.29,.062,-.037),(.147,.328,.065,.028),
                 (.147,.31,.05,.403),(.094,.22,.031,.46)],m.colours[0],
              [m.colours[j] for j in (0,3,2)],(u,0))
        for y in (-.12,.12):
            m.cable([(u,y,.411,.04),(u,y,.535,.035),(x+.158*side,y,.63,.03)],m.colours[1],6)
    return m


budgets={'observatory':1800,'shipyard':2100,'heliostat':3100,'sanctuary':3100,
         'grotto':5700,'frost':1600,'forge':1600,'abyss':2500}


def build(name):
    reset_scene()
    m=globals()[name]()
    obj=m.object(name+'-shore')
    finish_surface(obj,reach=.245)
    obj.data.calc_loop_triangles()
    faces=len(obj.data.loop_triangles)
    if any(f.area<1e-8 for f in obj.data.polygons):
        raise ValueError(f'{name} has a degenerate polygon')
    print(f'SHORE {name} {faces}/{budgets[name]} tri',flush=True)
    if faces>budgets[name] or len(m.palette)!=5:
        raise ValueError(name)
    target=MODELS/'scenery'
    export(obj.name,[obj],target)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target/(obj.name+'.blend')),compress=True)


for key in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else budgets):
    build(key)
