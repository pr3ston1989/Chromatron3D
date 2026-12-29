"""Eight second-plane assemblies. Blender Z-up, metres; the first surveyed
attachment is at X=0, subsequent ones lie along +X. See src/horizons.js.
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/horizons.py
"""
from math import sin, cos, pi, tau, hypot
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


class Span(Sculpture):
    def __init__(self,colours,metal=0.,power=.35):
        super().__init__()
        self.swatch=[paint('Vista '+name,rgb,metal if i<4 else .06,
                           (.61,.43,.32,.28,.22)[i],power if i==4 else 0)
                     for i,(name,rgb) in enumerate(zip(
                         ('foot','siding','trim','enamel','lamp'),colours))]

    def pipe(self,colour,r,*points,n=7):
        self.cable([(*p,r) for p in points],self.swatch[colour],n)

    def plinth(self,x,y,w,d,h,k,colour,cap=None):
        bevel=min(w,d,(k-h)*.9)*.13
        plate(self,[(w,d,2*bevel,h),(w,d,2*bevel,k-bevel),
                    (w-bevel,d-bevel,bevel,k)],self.swatch[colour],
              [self.swatch[colour],self.swatch[cap if cap is not None else colour]],(x,y))

    def column(self,x,y,profile,colours,n=12):
        self.lathe([(x,y,z,r,r) for z,r in profile],self.swatch[colours[0]],n,
                   bands=[self.swatch[v] for v in colours],phase=pi/n)


def heliostat():
    """Spring house and four voussoir spans feeding the mill channel."""
    m=Span([(.12,.066,.037),(.337,.202,.097),(.65,.415,.204),
            (.043,.136,.096),(.008,.181,.166)],.04,.14)
    pitch=hypot(10.5,17.5)/4
    for i in range(5):
        x=i*pitch
        m.plinth(x,0,.68,1.08,0,9.3,1,2)
        m.plinth(x,0,.74,1.19,9.24,9.58,0,2)
        m.plinth(x,0,.60,1.1,9.58,12.77,1,2)
        for side in (-1,1):
            m.plinth(x,side*1.04,.34,.19,7.63,9.38,1,2)
        if i==4:
            continue
        # The intrados, projecting stone rim and keystones follow one radius.
        radius=pitch/2-.55
        for j in range(11):
            a,b=(j+.008)*pi/11,(j+.992)*pi/11
            outer=radius+(.67 if j==5 else .46)
            d=1.04 if j==5 else .99
            def stones(y):
                return [(x+pitch/2+r*cos(t),y,9.5+r*sin(t))
                        for r,t in ((radius,a),(radius,b),(outer,b),(outer,a))]
            m.loft([stones(-d),stones(d)],m.swatch[2 if j in (0,5,10) else 1])
            def fill(y):
                return [(x+pitch/2+outer*cos(t),y,h)
                        for t,h in [(a,9.49+outer*sin(a)),(b,9.49+outer*sin(b)),
                                    (b,12.63),(a,12.63)]]
            m.loft([fill(-.86),fill(.86)],m.swatch[1])
        mid=x+pitch/2
        m.plinth(mid,0,pitch/2,.99,12.54,12.91,0,2)
        m.plinth(mid,0,pitch/2+.003,.72,12.88,13.5,4)
        for side in (-1,1):
            m.plinth(mid,side*.85,pitch/2,.18,12.91,13.69,1,2)
            m.plinth(x,side*.89,.48,.26,12.45,13.83,1,2)
            for j in range(4):
                length=.42+.37*(1+sin(i*1.7+j*2.7))
                u=x+.18*j-.25
                v=side*1.16
                m.cable([(u,v,13.85,.115),(u+.08,v,13.51,.192),
                         (u+.12,v,13.21-length,.026)],m.swatch[3],5)
    # Carry water over the mill lip. A single tapered waterfall joins
    # the two channels even when the camera is high above the site.
    m.loft([[(x,y,h) for y,h in ((-w,z-.12),(w,z-.12),(w,z),(-w,z))]
            for x,z,w in ((.37,13.52,.62),(-.38,13.52,.64),(-.67,13.38,.57),
                          (-.91,13.08,.56))],m.swatch[4])
    x=4*pitch
    m.column(x,0,[(0,1.56),(11.4,1.44),(12.48,1.93),(13.51,1.93),
                  (13.73,1.72)],(1,0,1,2))
    for j in range(8):
        a=tau*(j+.5)/8
        m.column(x+1.55*cos(a),1.55*sin(a),[(13.6,.24),(13.98,.16),
              (15.53,.145),(15.72,.23)],(2,1,2),8)
    m.column(x,0,[(15.51,1.75),(15.68,2.1),(15.85,2.12),(16.78,.74),
                  (17.07,.26),(17.36,.1)],(0,2,3,3,2),16)
    return m


def frost():
    """Twin ridge trestles, sagging haul rope and an inspection gondola."""
    m=Span([(.022,.048,.083),(.107,.226,.336),(.62,.776,.84),
            (.95,.159,.033),(1.,.51,.06)],.38,.96)
    length=hypot(11,11)
    for x in (0,length):
        m.plinth(x,0,1.08,1.08,0,5.25,0,2)
        for s in (-1,1):
            for t in (-1,1):
                m.pipe(1,.119,(x+s*.76,t*.76,5.12),(x+s*.34,t*.34,11.02))
            for z in (5.16,7.06,8.96):
                a=.76-(z-5.16)*.072
                b=a-.14
                for direction in (-1,1):
                    m.pipe(2,.066,(x+a*s,direction*a,z),(x+b*s,-direction*b,z+1.9))
                    m.pipe(1,.062,(x+direction*a,s*a,z),(x-direction*b,s*b,z+1.9))
                m.plinth(x,0,a+.085,a+.085,z,z+.13,1,2)
        m.plinth(x,0,.64,.86,10.68,10.94,3,2)
        m.plinth(x,0,.35,.72,10.94,11.55,1,2)
        m.column(x,0,[(11.54,.18),(11.72,.15),(11.93,.11)],(0,4))
        for y in (-.57,.57):
            m.pipe(0,.255,(x,y-.13,11.14),(x,y+.13,11.14),n=12)
    for y in (-.57,.57):
        m.pipe(0,.052,*[(length*i/24,y,11.37-.43*sin(pi*i/24)) for i in range(25)])
    cabin=Sculpture()
    foot,side,edge,orange,lamp=m.swatch
    plate(cabin,[(.61,.51,.22,-2.62),(.83,.64,.21,-2.38),(.91,.67,.2,-1.92),
                 (.84,.61,.16,-1.21),(.79,.6,.18,-1.09),(.6,.52,.13,-.98)],
          foot,[foot,orange,side,orange,edge])
    for s in (-1,1):
        for u in (-.55,.09,.55):
            cabin.cable([(u,.67*s,-1.99,.048),(u,.61*s,-1.16,.045)],foot,5)
        cabin.cable([(s*.55,0,-1.,.09),(s*.16,0,-.55,.11),(s*.16,0,0,.11)],foot,7)
        cabin.cable([(s*.825,-.35,-2.26,.072),(s*.87,-.35,-2.12,.08)],lamp,7)
    plate(cabin,[(.46,.15,.035,-.14),(.43,.14,.035,.15)],edge)
    return m,cabin


def grotto():
    """Flowstone curtains growing from the underside of the vault."""
    m=Span([(.055,.027,.145),(.165,.102,.36),(.447,.288,.642),
            (.411,.703,.835),(.18,.706,.89)],.09,.34)
    for i,(root,depth) in enumerate([(6.5,5.2),(8.2,6.6),(10.,7.4),(8.4,6.1),(5.4,6.25)]):
        for j in range(8):
            a=2.4*j+i*.57
            f=j/8
            x=i*5+2.6*f*cos(a)
            y=1.41*f*sin(a)
            length=depth*(1-f*.65)*(.9+.1*cos(7*a))
            r=(1-.81*f)*1.17
            z=root-length
            m.lathe([(x+.15,y,z,.04,.05),(x+.14,y,z+.23*length,.23*r,.18*r,.24),
                     (x,y,z+.46*length,.39*r,.33*r,.31),
                     (x-.14,y,z+.79*length,.81*r,.78*r,.05),
                     (x,y,root,1.18*r,1.02*r)],
                    m.swatch[3],7,bands=[m.swatch[c] for c in
                      ((4,3,2,1) if j%3==0 else (2,1,1,0))])
    return m


def forge():
    """Refractory return flue and paired regenerators."""
    m=Span([(.043,.023,.039),(.185,.074,.054),(.427,.247,.131),
            (.35,.413,.48),(1.,.214,.018)],.56,1.3)
    end=hypot(6,7)
    m.plinth(0,0,.66,1.32,4.26,4.96,1,2)
    m.plinth(end,0,1.48,2.54,1.88,2.74,0,2)
    for y in (-1.12,1.12):
        m.column(end,y,[(2.54,1.1),(3.,1.02),(3.34,.88),(6.45,.88),
                (6.7,.98),(6.94,.97),(7.53,.72),(7.87,.32),(8,.25)],
                 (1,2,1,0,2,1,2,0),16)
        for z in (3.4,4.1,5.43,6.25):
            m.column(end,y,[(z,.87),(z+.08,.99),(z+.21,.99),(z+.27,.89)],(0,2,3),16)
        m.pipe(1,.39,(0,y*.72,4.73),(0,y*.72,6.23),(.3,y*.72,6.64),
               (.84,y*.72,6.78),(end-2,y,6.78),(end-1.42,y,6.44),(end-.4,y,5.67),n=12)
        for j in range(6):
            x=1.19+j*.99
            v=y*(.72+.28*(x-.84)/(end-2.84))
            m.pipe(2,.47,(x,v,6.77),(x+.17,v,6.77),n=10)
        for j in range(8):
            a=tau*j/8
            x,v=end+.886*cos(a),y+.886*sin(a)
            m.pipe(4,.052,(x,v,4.52),(x,v,5.31),n=5)
        m.pipe(3,.154,(end,y,8.),(end,y,8.49),(end-.53,y,8.97),(end-1.75,y,8.97),
               (end-2.17,y,8.43),(end-2.17,y,6.83))
    # Carry the load into the basalt on both sides of the ledge.
    m.vertices=[(x,y,z+4) for x,y,z in m.vertices]
    for y in (-1.25,1.25):
        m.column(end,y,[(0,1.29),(4.92,1.08),(5.47,1.18),(5.64,1.26),
                        (6.12,1.24)],(1,0,2,1),10)
        for side in (-1,1):
            m.pipe(2,.13,(end,side*.08,2.24),(end+side*1.14,y,6.04))
    return m


def abyss():
    """Bladder kelp. Alternating ribbed blades around buoyant stipes."""
    m=Span([(.011,.106,.114),(.029,.328,.271),(.141,.518,.253),
            (.397,.618,.14),(.772,.539,.123)],.02,.37)
    for i,(x,h,z) in enumerate([(0,5.63,2.52),(1.4,4.99,2.68),
                                (2.23,6.45,1.42),(3.55,3.8,.3),(5.83,4.72,2.1)]):
        m.column(x,0,[(z-.75,.31),(z+.21,.38),(z+.43,.126)],(0,1),7)
        for j in range(3):
            a=i*2.39+j*2.09
            height=h*(1.-.19*j)
            def point(u):
                sway=u*(.4+.12*j)+.36*sin(6*u+a)
                return (x+sway*cos(a)+.98*u*u,.92*u*sin(a)+sway*sin(a),z+height*u)
            m.pipe(1,.052,(x,0,z),*[point(k/10) for k in range(1,11)],n=5)
            for k in range(7):
                u=.23+k*.106
                px,py,pz=point(u)
                side=a+pi*k+.32*k
                scale=(.61+.28*cos(k*7.37+i))*(1.16-.37*u)
                rows=[]
                for l,d,w in [(0,0,.03),(.41,.19,.2),(.88,.52,.245),(1.11,1.,.168),(1.06,1.43,.024)]:
                    b=side+d*.53
                    rows.append([(px+scale*(l*cos(b)-s*w*sin(b)),
                                  py+scale*(l*sin(b)+s*w*cos(b)),pz+scale*(d+v*w))
                                 for s,v in [(-1,0),(0,.57),(1,0),(0,-.17)]])
                m.loft(rows,m.swatch[1],[m.swatch[q] for q in (1,2,2,3 if k%3 else 2)])
            x1,y1,h1=point(1.)
            m.column(x1,y1,[(h1-.17,.048),(h1,.11),(h1+.18,.034)],(2,4),6)
    return m


def sanctuary():
    """Paired lantern piers over the high stair, with swept copper eaves."""
    m=Span([(.116,.046,.048),(.358,.167,.085),(.744,.436,.148),
            (.048,.24,.247),(1.,.554,.121)],.31,.84)
    length=hypot(2.5,2.5)
    for x in (0,length):
        m.column(x,0,[(0,.62),(.64,.62),(.74,.53),(.91,.42),(1.,.45),(1.17,.23),
                      (3.44,.2),(3.53,.39),(3.76,.46)],(0,2,1,2,0,1,2,0),8)
        for side in (-1,1):
            m.pipe(2,.05,(x,side*.228,1.11),(x,side*.209,3.53),n=5)
            m.pipe(1,.119,(x,side*.21,2.86),(x,side*.75,3.51),(x,side*.93,3.86))
    mid=length*.5
    m.plinth(mid,0,mid+.68,.83,3.55,3.94,1,2)
    for i in range(-9,10):
        x=mid+.31*i
        tip=.64*(i/9)**6
        m.pipe(3,.197,(x,-1.34,4.07+tip),(x,-.83,4.15+tip*.61),
               (x,0,4.92+tip*.37),(x,.83,4.15+tip*.61),(x,1.34,4.07+tip),n=8)
        for side in (-1,1):
            m.pipe(2,.112,(x,side*1.25,4.07+tip),(x,side*1.44,4.07+tip))
    m.pipe(2,.16,(mid-3.1,0,5.51),(mid-2.53,0,5.12),(mid,0,5.02),
           (mid+2.53,0,5.12),(mid+3.1,0,5.51))
    for j in (-1,0,1):
        m.column(mid+j*.85,0,[(2.42,.042),(2.65,.108),(2.76,.28),
                   (3.29,.29),(3.38,.13),(3.66,.052)],(2,1,4,1,2),8)
    return m


def boom(is_yard):
    """Cantilever boxed truss, tapered end bearing and paired conduits."""
    m=Span([(.014,.028,.062),(.082,.156,.246),(.496,.649,.79),
            (.93,.275,.039),(.097,.748,1.)],.42,1.28)
    pitch=hypot(4,5)/4 if is_yard else hypot(8,4)/5
    n=4 if is_yard else 5
    end=n*pitch
    m.column(0,0,[(0,.74),(.34,.83),(.58,.68),(1.44,.68),(1.71,.89),(1.96,.89)],
             (1,2,0,1,3))
    for side in (-1,1):
        for z in (.54,1.4):
            m.pipe(1,.138,(0,side*.46,z),(end,side*.46,z),n=8)
        for j in range(n):
            x=j*pitch
            m.pipe(2,.066,(x,.46*side,.58),(x+pitch/2,.46*side,1.38),(x+pitch,.46*side,.58))
            m.plinth(x,.46*side,.097,.129,.45,1.46,0,2)
        m.pipe(3,.104,(0,.24*side,1.43),(end,.24*side,1.43))
    m.plinth(end,0,.95,.87,.29,1.63,0,2)
    m.column(end,0,[(1.61,.91),(1.72,.92),(1.87,.74),(2.03,.74)],(2,1,3),12)
    if is_yard:
        for y in (-.96,.96):
            for x in (1.55,4.41):
                m.pipe(0,.177,(x,0,.99),(x,y,.99))
            m.cable([(x,y,1.,r) for x,r in [(.74,.21),(1.13,.49),(1.47,.56),(4.39,.56),
                    (4.72,.49),(5.08,.24)]],m.swatch[2],14)
            for x in (1.42,4.22):
                m.pipe(1,.607,(x,y,1.),(x+.23,y,1.),n=14)
                m.pipe(3,.593,(x+.23,y,1.),(x+.37,y,1.),n=14)
            m.pipe(1,.112,(5.,y,1.),(end,y,1.),(end,y,2.32),(end,0,2.32))
        m.column(end,0,[(2.,.54),(2.13,.47),(2.58,.41),(2.68,.37),(2.94,.26)],(0,1,4,2))
    else:
        # Sweep receiver, with exposed segmented waveguide and raised feed.
        m.column(end,0,[(1.98,.49),(2.33,.452),(2.58,.58),(2.77,.68),
                       (2.83,.77),(3.19,1.45),(3.36,1.46),(3.29,1.31),(2.92,.17)],
                  (1,2,0,3,1,2,0,1),18)
        for j in range(6):
            a=j*tau/6
            m.pipe(2,.035,(end+1.32*cos(a),1.32*sin(a),3.29),(end,0,4.2))
        m.column(end,0,[(4.,.14),(4.24,.19),(4.39,.076)],(0,4),8)
        for j in range(n):
            m.plinth(.5*pitch+j*pitch,0,.31,.11,1.4,1.52,4)
    return m


def observatory():
    return boom(False)


def shipyard():
    return boom(True)


def build(key):
    reset_scene()
    result=globals()[key]()
    parts=result if isinstance(result,tuple) else (result,)
    name=key+'-horizon'
    actors=[]
    faces=0
    for part,label in zip(parts,(name,'Gondola')):
        obj=part.object(label)
        if label=='Gondola':
            obj.location=(hypot(11,11)*.5,-.57,10.94)
        finish_surface(obj,reach=.47)
        obj.data.calc_loop_triangles()
        faces+=len(obj.data.loop_triangles)
        if any(f.area<1e-8 for f in obj.data.polygons):
            raise ValueError(f'{key} has a degenerate polygon')
        actors.append(obj)
    print(f'VISTA {name} {faces} tris',flush=True)
    if faces>6800 or len(parts[0].palette)!=5:
        raise ValueError(key)
    target=MODELS/'scenery'
    export(name,actors,target)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target/(name+'.blend')),compress=True)


worlds=['observatory','heliostat','grotto','shipyard','frost','forge','abyss','sanctuary']
for key in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else worlds):
    build(key)
