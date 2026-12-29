"""Dry dock refit. Blender Z up, +Y towards the tank terminal."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.blender.receiver_cuts import jewel
from tools.style import export
from blender_sculpt import paint


def palette():
    global ink,blue,steel,orange,ivory,amber,frost,glass,cell
    ink=paint('Keel graphite',(.008,.015,.037),.27,.53)
    blue=paint('Marine enamel',(.035,.072,.15),.49,.34)
    steel=paint('Forged edges',(.24,.34,.49),.64,.35)
    orange=paint('Rescue lacquer',(.96,.205,.019),.27,.36)
    ivory=paint('Ablative ceramic',(.62,.705,.79),.23,.38)
    amber=paint('Guide filament',(1,.284,.034),.13,.3,2.4)
    frost=paint('Service beacon',(.085,.65,1),.18,.27,2.1)
    glass=paint('Polarised glazing',(.008,.078,.164),.53,.18,.19)
    cell=paint('Photovoltaic wafers',(.029,.086,.32),.47,.31)


def save(name,parts,limit,reach=.38):
    objects=[]
    total=0
    for label,mesh in parts.items():
        obj=mesh.object(label)
        finish_surface(obj,reach=reach)
        obj.data.calc_loop_triangles()
        total+=len(obj.data.loop_triangles)
        objects.append(obj)
    print(name,total,'/',limit)
    if total>limit:
        raise ValueError(name)
    folder=MODELS/'scenery'
    export(name,objects,folder)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)


def pad(m,x,y,h,w,d,t,body,cap=None):
    cut=.32*min(w,d)
    b=min(t*.4,cut*.6,.092)
    plate(m,[(w,d,cut,h),(w,d,cut,h+t-b),(w-b,d-b,cut*.81,h+t)],
          body,[body,cap or body],(x,y))


def tube(m,a,b,r,mat,n=6):
    m.cable([(*a,r),(*b,r)],mat,n)


def sector(m,x,y,r,w,z,t,a,b,n,mat,lip=None):
    # Radial profile swept between end frames. Leave the centre open.
    bevel=min(.095,w*.3,t*.3)
    section=[(r-w,z),(r+w,z),(r+w,z+t-bevel),(r+w-bevel,z+t),
             (r-w+bevel,z+t),(r-w,z+t-bevel)]
    rings=[[(x+v*cos(u),y+v*sin(u),h) for v,h in section]
           for u in (a+(b-a)*i/n for i in range(n+1))]
    m.loft(rings,mat)
    if lip:
        if lip not in m.palette:
            m.palette.append(lip)
        for i in range(n):
            m.finishes[-1-6*(i+1)+3]=m.palette.index(lip)
    if b-a==tau:
        # A continuous rail needs no radial caps. Weld the last profile
        # to the first so that even a grazing ray sees only the outer skin.
        first=len(m.vertices)-6*(n+1)
        del m.vertices[-6:]
        for values in (m.faces,m.finishes):
            del values[-1]
            del values[-6*n-1]
        for i in range(-6,0):
            m.faces[i]=tuple(first+(v-first)%(6*n) for v in m.faces[i])


def build_apron():
    # 5.86 m below the tabletop. The same ring supports all four berths.
    m=Sculpture()
    sector(m,0,0,15.52,1.30,0,.92,0,tau,96,ink,blue)
    sector(m,0,0,14.42,.12,.87,.39,0,tau,96,steel)
    sector(m,0,0,16.62,.14,.87,.46,0,tau,96,steel)
    for i in range(24):
        a,b=i*tau/24,(i+1)*tau/24
        sector(m,0,0,15.62,.76,.914,.21,a+.005,b-.005,4,blue,steel if i%3==0 else blue)
        sector(m,0,0,16.62,.067,1.32,.047,a+.051,b-.051,3,amber if i%3 else frost)
        sector(m,0,0,15.27,.044,1.125,.023,a+.008,b-.008,3,ink)
        sector(m,0,0,15.94,.044,1.125,.023,a+.008,b-.008,3,ink)
        if i%3==1:
            sector(m,0,0,15.56,1.39,.24,1.06,a+.017,b-.017,4,ink,steel)
            for k in range(5):
                angle=a+.041+.042*k
                sector(m,0,0,15.55,.93,1.29,.108,angle,angle+.018,1,blue)
    # Angled braces meet the underside of the ring at the four corner shoes.
    for sx in (-1,1):
        for sy in (-1,1):
            x,y=sx*9.5,sy*9.5
            pad(m,x,y,.36,1.09,1.09,1.10,blue,steel)
            pad(m,x,y,1.42,.76,.76,.88,ink,orange)
            for k in (-.58,.58):
                tube(m,(x+sx*k,y-sy*k,.93),(sx*10.91+sx*k,sy*10.91-sy*k,.42),.29,steel)
        # Saddles on the ring under the refit bay and the elevated freight line.
        for y in ((-2.72,2.72) if sx<0 else (-.85,.85)):
            pad(m,sx*15.0,y,1.02,.71,.58,1.04,blue,steel)
            pad(m,sx*15.0,y,2.02,.61,.49,.64 if sx<0 else .38,ink,orange)
        # Brackets below the cargo berth and the gas terminal.
        x=2+sx*3
        pad(m,x,-14.91,.54,.62,1.08,.55,blue,steel)
        x=sx*2.7-5.8
        tube(m,(x,17.42,-.66),(x,15.25 if sx>0 else 12.93,.44),.36,blue)
    return m


def build_rim():
    m=Sculpture()
    # Each edge carries three valved service wells. The centre of the well
    # aligns with the navigation lamp beneath the top plate.
    for side in range(4):
        a=side*tau/4
        def xyz(x,d,z):
            return (x*cos(a)+d*sin(a),x*sin(a)-d*cos(a),z)
        def panel(x,d,z,w,t,h,mat,cap=None):
            start=len(m.vertices)
            pad(m,x,d,z,w,t,h,mat,cap)
            m.vertices[start:]=[xyz(*v) for v in m.vertices[start:]]
        for x in (-6.085,0,6.085):
            panel(x,10.15,3.763,2.91,.222,.047,ink,blue)
            panel(x,10.155,3.81,2.23,.108,.022,steel)
            for k in (-1,1):
                panel(x+k*2.54,10.15,3.81,.21,.153,.045,orange)
                panel(x+k*1.83,10.15,3.831,.25,.056,.014,frost)
                panel(x+k*2.41,10.516,2.93,.19,.075,.49,steel,blue)
                panel(x+k*2.01,10.521,2.995,.078,.056,.357,orange)
            panel(x,10.512,3.013,1.46,.105,.35,ink,steel)
            panel(x,10.62,3.106,.84,.026,.13,amber)
            for k in (-1,1):
                for i in range(3):
                    panel(x+k*(1.015+.137*i),10.618,3.068,.033,.026,.207,steel)
        for x in (-9.45,9.45):
            panel(x,10.02,3.764,.29,.238,.061,orange,ivory)
    return m


def build_vessel():
    # A cargo runner points down the local X axis of the graving dock.
    # Longitudinal bands remain below the curved overhead welding frames.
    m=Sculpture()
    def hull(profile,mat,bands):
        m.loft([[(x,y+w*u,h+t*v) for u,v in
                 [(-.66,-1),(.66,-1),(1,-.37),(1,.40),(.63,1),(-.63,1),(-1,.40),(-1,-.37)]]
                for x,y,h,w,t in profile],mat,bands)
    hull([(x,0,h,w,t) for x,h,w,t in [
        (-8,2.02,.38,.28),(-7.65,2.13,.57,.45),(-6.19,2.22,1.02,.81),(-5.84,2.23,1.04,.89),
        (-3.82,2.29,1.08,1.13),(-3.36,2.27,1.11,1.17),(3.8,2.27,1.10,1.18),
        (4.28,2.27,1.1,1.02),(6.56,2.27,1.22,1.04),(7.1,2.27,1.1,.90)]],
        ink,[orange,ivory,blue,ivory,orange,blue,steel,ivory,blue])
    hull([(-7.24,0,2.625,.39,.09),(-6.46,0,2.85,.56,.27),(-5.83,0,2.93,.63,.24)],
         glass,[glass,glass])
    # Twin pressure frames around the flight deck. A single sill below
    # each side window continues into the orange service stripe.
    lamps=paint('Docking bay floodlights',(.36,.78,1.),.19,.24,2.18)
    for x,w,h in [(-6.51,.56,3.126),(-5.85,.64,3.19)]:
        m.cable([(x,u*w,h+v,.043) for u,v in
                 [(-1,-.38),(-1,-.14),(-.64,0),(.64,0),(1,-.14),(1,-.38)]],steel,5)
    tube(m,(-7.26,0,2.74),(-6.47,0,3.13),.04,ivory)
    tube(m,(-6.47,0,3.13),(-5.83,0,3.19),.04,ivory)
    for s in (-1,1):
        hull([(x,s*y,z,w,t) for x,y,z,w,t in [
            (-7.68,.54,2.14,.11,.15),(-6.31,1.,2.16,.19,.28),
            (-5.85,1.04,2.16,.21,.27),(-4.42,1.05,2.16,.16,.19),
            (-4.2,1.05,2.16,.08,.14)]],ink,[steel,orange,blue,steel])
        tube(m,(-7.73,s*.54,2.16),(-7.64,s*.54,2.16),.101,lamps,8)
        for x in (-5.56,-5.24,-4.92,-4.60):
            tube(m,(x,s*1.25,2.082),(x+.11,s*1.242,2.27),.057,steel,4)
        for j in range(4):
            x=-2.69+1.79*j
            hull([(u,s*.66,2.80,.48,t) for u,t in [(x-.81,.39),(x-.71,.69),(x+.71,.69),(x+.81,.39)]],
                 steel,[steel,ivory if j%2 else blue,steel])
            tube(m,(x-.54,s*.70,3.50),(x+.54,s*.70,3.50),.06,orange)
            # Recessed paired locks and the tiedown strip on each cargo door.
            pad(m,x,s*.66,3.486,.53,.26,.032,ink,steel)
            for k in (-1,1):
                pad(m,x+k*.37,s*.61,3.517,.067,.16,.047,orange)
            tube(m,(x-.47,s*1.149,2.92),(x+.47,s*1.149,2.92),.044,amber,5)
        for j in range(7):
            x=-4.92+j*1.5
            tube(m,(x,s*1.13,2.2),(x+.63,s*1.13,2.2),.062,frost,5)
        for x in (-5.5,-1.87,1.87,5.5):
            tube(m,(x,2.15*s,1.17),(x,.66*s,1.69),.23,orange)
            pad(m,x,2.36*s,1.34,.73,.60,.27,ink,steel)
            m.cable([(x,dy*s,z,.108) for dy,z in [(2.69,1.60),(2.25,1.95),
                     (1.81,2.02),(1.49,1.66)]],blue,6)
            tube(m,(x-.43,2.41*s,1.84),(x+.43,2.41*s,1.84),.064,lamps,5)
            tube(m,(x,1.55*s,3.77),(x,.81*s,4.69),.176,orange)
        for x in (-3.6,0,3.6):
            pad(m,x,s*2.43,.49,.98,.69,.32,blue,steel)
            tube(m,(x-.62,s*2.91,.83),(x+.62,s*2.91,.83),.06,amber)
        for h in (1.87,2.68):
            y=.56*s
            for x,length,r,mat in [(6.99,.43,.433,ink),(7.4,.15,.447,orange),(7.55,.54,.39,steel),
                                  (8.09,.054,.32,ink),(8.144,.03,.225,frost)]:
                tube(m,(x,y,h),(x+length,y,h),r,mat,12)
    return m


def build_array():
    # Fixed coolant header and four folding radiator leaves on the outer rail.
    m=Sculpture()
    pad(m,0,0,0,1.26,.84,.34,ink,steel)
    m.lathe([(0,0,z,r,r) for z,r in [(.29,.83),(.58,.68),(.68,.68),(.78,.48),(1.39,.37)]],
            ink,12,bands=[blue,orange,steel,ink])
    tube(m,(-5.43,0,1.18),(5.43,0,1.18),.19,steel,8)
    for s in (-1,1):
        # Connect to the outboard catwalk without crossing the tank guide.
        tube(m,(s*.75,0,.03),(s*.75,-2.94,-.29),.23,blue)
        tube(m,(s*.75,-2.39,-.18),(s*.75,-2.9,-.18),.29,orange)
        for i in range(2):
            x=s*(1.73+i*2.41)
            start=len(m.vertices)
            pad(m,x,0,1.15,1.16,2.38,.18,blue,steel)
            for k in range(4):
                y=(k-1.5)*1.13
                pad(m,x,y,1.328,1.055,.531,.04,ink,cell)
                tube(m,(x-.99,y,1.371),(x+.99,y,1.371),.014,steel,4)
            for r in (-1,1):
                tube(m,(x+r*.98,-2.30,1.38),(x+r*.98,2.30,1.38),.031,orange,4)
            m.vertices[start:]=[(u,v*.93,1.18+(h-1.18)+v*.367) for u,v,h in m.vertices[start:]]
        tube(m,(s*.44,0,1.18),(s*.59,0,1.18),.35,orange,10)
    return m


def build_head():
    # Opposed bogies travel between the second and third fixed dock portals.
    m=Sculpture()
    for s in (-1,1):
        pad(m,0,s*1.61,3.54,.48,.27,.54,ink,orange)
        for x in (-.26,.26):
            tube(m,(x,s*1.62,3.77),(x,s*1.916,3.77),.154,steel,10)
        tube(m,(0,s*1.61,3.98),(0,s*.97,4.76),.207,orange)
        tube(m,(-.23,s*1.61,3.97),(-.23,s*1.02,4.65),.071,steel)
    pad(m,0,0,4.5,.41,1.15,.42,blue,steel)
    pad(m,0,0,4.87,.29,.86,.22,orange)
    for i in (-1,0,1):
        pad(m,0,.34*i,5.08,.18,.079,.04,ink)
    m.lathe([(0,0,z,r,r) for z,r in [(3.54,.07),(3.69,.13),(3.75,.22),(4.13,.22),
             (4.18,.32),(4.34,.32),(4.37,.25),(4.54,.25)]],frost,10,
            bands=[frost,steel,ink,blue,frost,steel,blue])
    return m


def build_dispatch():
    # Dockside transponder on the control room. A pair of removable pressure
    # bottles sit in the two locator blocks at the far end of the crane rails.
    m=Sculpture()
    pad(m,-5.19,.70,3.43,.83,.58,.14,ink,steel)
    for i in range(5):
        x=-5.80+i*.205
        tube(m,(x,.39,3.58),(x,.91,3.58),.048,blue,4)
    x,y=-4.85,.76
    m.lathe([(x,y,z,r,r) for z,r in [(3.54,.34),(3.72,.35),(3.87,.21),(4.03,.21),(4.19,.125)]],
            ink,10,bands=[blue,orange,steel,blue])
    tube(m,(x,y,4.16),(x,y,4.85),.044,steel)
    tube(m,(x,y,4.83),(x,y,4.96),.061,amber)
    for i in range(4):
        x=-5.86+i*.443
        tube(m,(x,-.154,2.50),(x,-.05,3.22),.047,blue)
        tube(m,(x+.071,-.18,2.53),(x+.344,-.18,2.53),.026,frost,4)
    for s in (-1,1):
        y=s*1.25
        pad(m,4.58,y,1.82,.38,.42,.19,blue,steel)
        m.lathe([(4.58,y,z,r,r) for z,r in [(2,.305),(2.09,.39),(2.24,.39),(2.25,.36),
                 (2.98,.36),(3.01,.385),(3.12,.385),(3.31,.176),(3.39,.152)]],
                ink,12,bands=[steel,orange,blue,ivory,blue,orange,steel,ink])
        m.cable([(4.58,y,3.38,.074),(4.58,y,3.56,.075),(4.58,0,3.56,.076)],blue,7)
        for i in range(6):
            x=-3.3+1.32*i
            tube(m,(x-.26,s*2.88,1.568),(x+.13,s*2.69,1.569),.039,orange,4)
    return m


def build_tools():
    # The laser axis at .78 m and the splitter's four non-axial windows
    # are kept open. All three assemblies fit the same 1.30 m pitch.
    gun,splitter,target=Sculpture(),Sculpture(),Sculpture()
    lock=paint('Receiver lock',(.015,.052,.10),.28,.32)
    for s in (-1,1):
        # Paired liquid-cooled cheeks, with a ceramic spine and exhaust slots.
        gun.loft([[(s*x,y,z) for x,z in [(.18,h-.09),(w-.035,h-.09),(w,h-.05),
                  (w,h+.04),(w-.065,h+.086),(.18,h+.086)]]
                  for y,h,w in [(-.39,.81,.29),(-.28,.815,.357),(-.20,.83,.36),
                                (.062,.84,.348),(.182,.82,.253)]],ink,[blue,orange,ivory,steel])
        for i in range(3):
            y=-.149+.071*i
            tube(gun,(s*.21,y,.928),(s*.303,y+.02,.915),.019,ink,4)
        gun.cable([(s*.325,-.24,.784,.033),(s*.405,-.21,.61,.039),
                   (s*.387,.174,.339,.038),(s*.31,.22,.21,.03)],orange,7)
        tube(gun,(s*.34,-.21,.59),(s*.378,-.21,.59),.095,steel,8)
        # Tall forked axial end stops and white inlays delineate the
        # splitter plane even in the overhead view.
        splitter.loft([[(x,s*(v+y),h) for x,y in [(-w,-d),(w,-d),(w,d*.45),
                        (w*.65,d),(-w*.65,d),(-w,d*.45)]]
                       for h,v,w,d in [(.18,.32,.16,.085),(.39,.406,.139,.086),(.50,.45,.115,.072),
                                        (.90,.453,.08,.066),(.99,.429,.1,.076),(1.04,.42,.071,.055)]],
                      ink,[blue,steel,orange,blue,ivory])
        tube(splitter,(0,s*.508,.56),(0,s*.518,.87),.026,ink,6)
        for k in (-1,1):
            tube(splitter,(s*.067,k*.369,.978),(s*.427,k*.054,1.186),.026,ivory,6)
        tube(splitter,(s*.43,-.057,1.185),(s*.43,.057,1.185),.031,orange,6)
    for i in range(4):
        a=i*pi/2
        sector(target,0,0,.48,.088,.301,.127,a-.529,a+.529,4,blue,orange)
        sector(target,0,0,.49,.048,.423,.034,a-.405,a+.405,4,lock)
        # Segmented ceramic collet below the crystal girdle.
        u=a+pi/4
        target.loft([[((r+x)*cos(u)-y*sin(u),(r+x)*sin(u)+y*cos(u),h)
                      for x,y in [(-d,-w),(d*.48,-w),(d,-w*.58),(d,w*.58),(d*.48,w),(-d,w)]]
                     for h,r,w,d in [(.138,.457,.113,.063),(.245,.463,.119,.071),(.352,.437,.103,.071),
                                    (.56,.375,.069,.059),(.632,.368,.067,.042)]],
                    ink,[blue,orange,ivory,steel])
    # A two-stage collar follows the exciter behind its light aperture.
    for y,r,t,material in [(.238,.265,.071,orange),(.316,.254,.038,blue),(.356,.255,.03,ivory)]:
        gun.loft([[(w*cos(k*tau/16),v,.78+w*sin(k*tau/16)) for k in range(16)]
                  for v,w in [(y,.228),(y+.006,r),(y+t,r),(y+t,.228)]],ink,[steel,material,steel])
        # Loft end caps would obstruct the aperture. Keep just the annulus.
        del gun.faces[-1],gun.finishes[-1]
        del gun.faces[-49],gun.finishes[-49]
    return {'Yard_laser':gun,'Yard_target':target,'Yard_splitter':splitter,'Jewel':jewel('drydock')}


if __name__=='__main__':
    bpy.context.preferences.filepaths.save_version=0
    if '--tools-only' not in sys.argv:
        reset_scene()
        palette()
        save('shipyard-refit',{'Transfer_ring':build_apron(),'Apron_lights':build_rim(),
             'Freighter':build_vessel(),'Radiator':build_array(),'Welding_head':build_head(),
             'Dispatch':build_dispatch()},30000)
    if '--refit-only' not in sys.argv:
        reset_scene()
        palette()
        save('shipyard-tooling',build_tools(),3400,.10)
