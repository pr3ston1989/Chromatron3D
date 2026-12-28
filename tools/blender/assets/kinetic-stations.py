"""One articulated exhibit at each campaign landmark. Units are local to the host GLB.
Blender +Z is Three +Y. Moving objects keep the origin of their physical bearing.
"""
from pathlib import Path
from math import cos, sin, pi, tau, sqrt
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

OUT = MODELS / 'scenery'


class Part(Sculpture):
    def tube(self, path, r, mat, sides=6):
        self.cable([(*p,r) for p in path],mat,sides)

    def collar(self, profile, bands, n=16, xy=(0,0)):
        self.lathe([(*xy,h,r,r) for h,r in profile],bands[0],n,bands=bands)

    def torus(self, radius, h, wire, mat, n=32):
        self.tube([(radius*cos(i*tau/n),radius*sin(i*tau/n),h) for i in range(n+1)],wire,mat)

    def sector(self, a, b, profile, mat, n=6):
        self.loft([[(r*cos(t),r*sin(t),h) for r,h in profile]
                   for t in (a+(b-a)*i/n for i in range(n+1))],mat)


def kit(bronze, body, lamp):
    reset_scene()
    global dark, case, trim, silver, glow
    dark=paint('Bearing recess',(.014,.028,.052),.41,.5)
    case=paint('Kiln enamel shell',body,.36,.33)
    trim=paint('Chamfered brass',bronze,.64,.27)
    silver=paint('Spun nickel',(.46,.555,.585),.63,.32)
    glow=paint('Beacon lens',lamp,.12,.19,1.58)
    return Part(),Part()


def save(name,limit,*parts):
    objects=[]
    triangles=0
    for m,key,pivot in parts:
        obj=m.object(key)
        finish_surface(obj,reach=.24)
        obj.location=pivot
        obj.data.calc_loop_triangles()
        triangles+=len(obj.data.loop_triangles)
        if any(f.area<1e-8 for f in obj.data.polygons):
            raise ValueError(f'{name} has a degenerate face on {key}')
        objects.append(obj)
    bpy.context.view_layer.update()
    if triangles>limit:
        raise ValueError(f'{name}: {triangles} exceeds {limit}')
    print(f'KIT {name}: {triangles}/{limit}',flush=True)
    export(name,objects,OUT)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(name+'.blend')),compress=True)


def solar():
    # A scalloped shutter ahead of the three support ribs. Leave the hot pupil open.
    _,m=kit((.72,.35,.075),(.045,.22,.172),(1.,.61,.12))
    glass=paint('Solar leaf mirror',(.091,.52,.423),.59,.18)
    m.torus(.354,.082,.084,trim)
    m.torus(.302,.163,.028,glow)
    for i in range(10):
        a=tau*i/10
        def p(r,d,h):
            return (r*cos(a+d),r*sin(a+d),h)
        for side in (-1,1):
            # Two hammered leaves, rising to a polished central arris.
            rows=[(.38,.095,.09),(.67,.202,.16),(.99,.158,.17),(1.24,.065,.09),(1.29,.014,.066)]
            m.loft([[p(r,t,h),p(r,t+side*w,h-.074),p(r,t+side*w,h-.121),
                    p(r,t,h-.052)] for r,w,h in rows for t in [.37*(r-.41)]],
                   trim,[case,glass if (i+side)%3 else trim,glass,trim])
        m.tube([p(r,.37*(r-.41),h) for r,h in [(.37,.105),(.68,.175),(.99,.185),(1.26,.084)]],.023,trim,5)
        m.tube([p(1.05,.24,.14),p(1.17,.285,.12)],.036,glow if i%2 else silver,6)
    save('heliostat-corolla',2400,(m,'Rotor',(0,0,0)))


def meridian():
    foot,m=kit((.68,.301,.08),(.043,.158,.19),(1.,.57,.14))
    aqua=paint('Lunar opal',(.055,.54,.67),.32,.19,.68)
    foot.collar([(0,.136),(.23,.29),(.34,.32),(.47,.19),(.72,.12),(.85,.29),(.94,.24)],
                [case,trim,case,trim,case,trim])
    # Rings share a spindle. The two stones balance the ecliptic across its diameter.
    for r,tilt,mat in [(1.57,.67,trim),(1.48,.67,case),(1.25,-.63,trim),(.93,-.63,silver)]:
        def point(t,x=r):
            return (x*cos(t),x*sin(t)*cos(tilt),x*sin(t)*sin(tilt))
        m.tube([point(i*tau/40) for i in range(41)],.063 if r>1 else .043,mat)
        if r==1.57:
            for j in range(16):
                a=tau*j/16
                m.tube([point(a,1.42),point(a,1.74 if j%4==0 else 1.63)],.046,
                       glow if j%4==0 else trim,5)
    m.tube([(-1.73,0,0),(1.73,0,0)],.064,trim,8)
    m.tube([(0,0,-1.34),(0,0,1.04)],.071,trim,8)
    for x,r,mat in [(0,.46,glow),(-1.15,.236,aqua),(1.53,.21,aqua)]:
        m.collar([(r*sin(t),r*cos(t)) for t in (-1.48,-1.02,-.48,0,.48,1.02,1.48)],
                 [trim,mat,mat,mat,mat,trim],12,(x,0))
    m.torus(.49,0,.044,trim)
    m.collar([(.61,.07),(.81,.196),(1.02,.16),(1.43,.017)],[trim,aqua,trim],8)
    save('sanctuary-ecliptic',4500,(foot,'Pedestal',(0,0,0)),(m,'Rotor',(0,0,2.18)))


def spectrum():
    # Filter carousel on the lip of the tilted objective. The inner aperture
    # never clips the original lens. Radial cuts split each sample into facets.
    _,m=kit((.59,.232,.087),(.112,.063,.193),(.37,.87,1.))
    violet=paint('Pleochroic quartz',(.497,.161,.82),.40,.16,.31)
    blue=paint('Cut blue quartz',(.083,.61,.77),.44,.14,.32)
    for radius,z,width,mat in [(.716,.054,.084,case),(.68,.12,.033,trim),
                               (.62,.102,.016,glow),(1.079,.014,.033,trim)]:
        m.torus(radius,z,width,mat)
    for j in range(8):
        t=j*tau/8
        m.sector(t-.324,t+.324,[(.706,.02),(.88,-.096),(1.103,.01),
                                 (1.072,.106),(.8,.115)],case)
        x,y=.912*cos(t),.912*sin(t)
        m.lathe([(x,y,z,rx,ry,z*1.6) for z,rx,ry in
                 [(.06,.172,.181),(.133,.218,.204),(.21,.184,.176),(.345,.101,.092)]],
                dark,6,bands=[trim,blue if j%2 else violet,glow if j%4==1 else violet])
        m.tube([(.74*cos(t+.39),.74*sin(t+.39),.086),
                (1.095*cos(t+.39),1.095*sin(t+.39),.047)],.037,silver,5)
    save('grotto-carousel',3300,(m,'Rotor',(0,0,0)))


def weather():
    foot,m=kit((.89,.155,.018),(.049,.122,.22),(1.,.24,.037))
    foot.collar([(0,.57),(.21,.54),(.29,.44),(.38,.43),(.49,.24),(1.52,.118),
                 (1.68,.18),(1.84,.184),(1.98,.128),(2.36,.108)],
                [case,silver,trim,case,silver,case,trim,case,silver],12)
    for j in range(3):
        a=j*tau/3
        foot.tube([(r*cos(a),r*sin(a),h) for r,h in [(.68,.022),(.51,.32),(.12,1.64)]],.054,case)
        foot.collar([(.08,.14),(.21,.133),(.26,.095)],[silver,trim],8,(.62*cos(a),.62*sin(a)))
    m.collar([(-.18,.158),(-.11,.29),(.12,.29),(.25,.19),(.54,.154),(.62,.085)],
             [dark,trim,silver,glow,case])
    for j in range(3):
        a=j*tau/3
        def p(u,v,h):
            return (u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),h)
        m.tube([p(.19,0,0),p(.85,0,0),p(1.06,0,.1)],.067,silver)
        # Hemispherical cups with a rolled lip. Concavity faces the wind.
        m.loft([[p(1.22+r*cos(t),d,.1+r*sin(t)) for t in (i*tau/12 for i in range(12))]
                for d,r in [(-.36,.057),(-.318,.193),(-.22,.309),(-.1,.37),(.03,.389),
                            (.05,.327),(-.127,.299),(-.25,.172),(-.29,.056)]],
               case,[trim,trim,silver,trim,silver,case,dark,dark])
    save('frost-anemometer',2400,(foot,'Pedestal',(0,0,0)),(m,'Rotor',(0,0,2.36)))


def extractor():
    _,m=kit((.56,.171,.033),(.061,.053,.066),(1.,.22,.025))
    # Turbine ventilator, open on both ends. The central column is the smoke path.
    for r,h,w,mat in [(.69,.055,.086,case),(.733,.12,.034,trim),
                      (.74,.805,.045,silver),(.731,.843,.026,glow)]:
        m.torus(r,h,w,mat,24)
    for j in range(14):
        a=tau*j/14
        def fin(t,r,h):
            return (r*cos(a+t),r*sin(a+t),h)
        m.loft([[fin(t,r-.12,h),fin(t,r,h),fin(t+.085,r+.033,h),fin(t+.157,r-.143,h)]
                for t,r,h in [(0,.75,.054),(.07,.934,.202),(.21,1.009,.466),
                              (.31,.931,.666),(.4,.754,.815)]],case,[trim,case,case,trim])
        if j%2:
            m.tube([fin(t,r,h) for t,r,h in [(.08,.953,.225),(.225,1.026,.47),(.319,.947,.648)]],
                   .023,glow,5)
    save('forge-turbovent',2900,(m,'Rotor',(0,0,0)))

def turtle():
    reset_scene()
    body=Part()
    skin=paint('Hawksbill olive',(.126,.344,.144),.033,.58)
    honey=paint('Hawksbill honey',(.72,.363,.072),.09,.31)
    rim=paint('Ivory plastron',(.812,.674,.335),.028,.45)
    scute=paint('Tortoiseshell',(.184,.063,.021),.101,.29)
    darkeye=paint('Obsidian pupil',(.005,.009,.014),.11,.16)
    # A pear-shaped carapace with individually vaulted, interlocking scutes.
    def shell(x,y,dh=0):
        return (x*(.96-.19*y),y*1.22,.148+.53*(1-x*x-y*y)+dh)
    body.lathe([(0,0,h,w,d) for h,w,d in
                [(-.253,.3,.44),(-.19,.74,.96),(.073,.979,1.22),(.17,.969,1.19),
                 (.37,.735,.965),(.55,.41,.58),(.61,.163,.22)]],
               rim,22,bands=[rim,rim,honey,scute,scute,scute])
    def scale(polygon,mat):
        x=sum(p[0] for p in polygon)/len(polygon)
        y=sum(p[1] for p in polygon)/len(polygon)
        body.loft([[shell(x+(u-x)*k,y+(v-y)*k,h) for u,v in polygon]
                   for k,h in [(1.02,-.085),(.97,.032),(.82,.065),(.46,.081)]],
                  scute,[scute,honey,mat])
    for i in range(4):
        y=-.77+i*.385
        scale([(0,y-.095),(.344,y),(.344,y+.238),(0,y+.406),
               (-.344,y+.238),(-.344,y)],honey if i==0 else scute)
    for side in (-1,1):
        for i in range(4):
            y=-.756+i*.385
            scale([(side*x,b) for x,b in [(.345,y),(.604-.077*abs(y),y-.076),
                  (sqrt(1.0-(y+.124)**2)*.933,y+.124),
                  (sqrt(1.0-(y+.267)**2)*.952,y+.267),(.345,y+.364)]],
                  honey if i==2 else scute)
        for i in range(10):
            a=pi*(i+.48)/10
            scale([(side*r*sin(a+t),r*cos(a+t)) for r,t in
                   [(.895,-.15),(1.001,-.15),(1.037,.091),(.98,.15),(.876,.125)]],honey)
    # Flexible neck and a hooked beak. Forward in local Three +Z.
    body.cable([(0,-.82,.064,.305),(0,-1.34,.1,.247),(0,-1.52,.149,.22)],skin,12)
    body.loft([[(w*cos(i*tau/12),y,h+v*sin(i*tau/12)) for i in range(12)]
               for y,h,w,v in [(-1.3,.14,.203,.219),(-1.49,.182,.34,.312),
               (-1.71,.19,.321,.28),(-1.928,.128,.203,.137),(-2.01,.038,.061,.057)]],
              rim,[skin,skin,rim,honey])
    body.tube([(0,-1.45,.443),(0,-1.63,.468),(0,-1.81,.356)],.048,honey,5)
    parts=[(body,'Carapace',(0,0,0))]
    for side in (-1,1):
        body.cable([(side*x,-1.643,.245,r) for x,r in [(.19,.109),(.311,.081),(.342,.064)]],
                   darkeye,8)
        for i in range(3):
            body.collar([(.08,.069),(.113,.06)],[honey],6,(side*(.315-.014*i),-1.54-.055*i))
        body.blade([(side*.41,.41,.07,.111,.14),(side*.7,.91,.068,.245,.15),
                    (side*.84,1.29,-.027,.16,.098),(side*.66,1.45,-.08,.031,.042)],skin,rim)
        fin=Part()
        fin.blade([(side*x,y,z,w,h) for x,y,z,w,h in [(-.08,.05,.01,.217,.16),
                   (.47,-.28,.133,.361,.178),(1.02,-.03,.181,.321,.132),
                   (1.39,.38,.096,.245,.084),(1.63,.86,-.014,.117,.045),
                   (1.64,1.06,-.068,.022,.023)]],skin,rim)
        for i,(x,y,z,r) in enumerate([(.45,-.32,.293,.123),(.77,-.213,.28,.112),
                                      (1.04,-.015,.3,.101),(1.27,.263,.216,.088),
                                      (1.45,.503,.129,.072)]):
            fin.collar([(z-.029,r),(z+.015,r*.85)],[honey if i%2 else rim],6,(side*x,y))
        parts.append((fin,'Flipper_L' if side<0 else 'Flipper_R',(side*.667,-.642,.017)))
    save('abyss-hawksbill',3900,*parts)


def radar():
    foot,m=kit((.84,.216,.032),(.039,.104,.18),(.052,.674,1.))
    wafer=paint('Phased array glass',(.047,.23,.356),.56,.19)
    foot.collar([(0,.51),(.145,.53),(.213,.58),(.35,.548),(.46,.36),(.588,.34)],
                [case,trim,silver,case,dark])
    m.collar([(-.146,.322),(.026,.378),(.17,.3),(.64,.193),(.78,.182)],
             [dark,trim,case,silver])
    # Serrated ends, chamfered waveguide, two ranks of inset ceramic tiles.
    for sign in (-1,1):
        m.tube([(0,0,.177),(.69*sign,0,.418),(1.16*sign,0,.654)],.112,trim)
        m.tube([(sign*1.51,0,.77),(sign*1.59,0,1.98)],.063,silver)
        m.tube([(sign*1.59,0,1.82),(sign*1.61,0,2.13)],.071,glow)
    m.loft([[(x,y,h+y*.26) for x,h in [(-1.59,.723),(-1.35,.55),(1.35,.55),(1.59,.723),
              (1.59,1.454),(1.415,1.687),(-1.415,1.687),(-1.59,1.454)]]
            for y in (-.243,.146,.214)],dark,[silver,case])
    for side in (-1,1):
        for i in range(8):
            x=(i-3.5)*.359
            for z in (.90,1.363):
                m.loft([[(x+dx,y,z+dz) for dx,dz in [(-w,-w),(w,-w),(w,w),(-w,w)]]
                        for y,w in [(side*.194,.18),(side*.287,.17),(side*.32,.147)]],
                       case,[case,wafer])
            m.tube([(x-.116,side*.33,.92),(x+.116,side*.33,.92)],.027,
                   glow if i in (0,1,6,7) else trim,4)
        m.tube([(-1.36,side*.275,1.67),(1.36,side*.275,1.67)],.053,trim)
    save('shipyard-array',2800,(foot,'Pedestal',(0,0,0)),(m,'Rotor',(0,0,.56)))


def drone():
    # A short-range twin duct work pod. Bronze grapple tips sit ahead of the optics.
    _,m=kit((.86,.297,.057),(.059,.124,.198),(.14,.79,1.))
    shell=paint('Survey porcelain',(.627,.723,.78),.28,.29)
    lens=paint('Survey sapphire',(.014,.127,.308),.54,.122,.14)
    m.loft([[(x*w,y,h+z*v) for x,z in [(-.68,-1),(.68,-1),(1,-.53),(1,.5),(.51,1),(-.51,1),(-1,.5),(-1,-.53)]]
            for y,w,v,h in [(-1.27,.32,.334,0),(-1.11,.55,.49,0),(-.78,.74,.61,0),
                            (-.06,.78,.62,.066),(.49,.69,.531,.078),(.92,.44,.296,.051)]],
           case,[trim,shell,case,shell,trim])
    for y,r,mat in [(-1.24,.354,dark),(-1.312,.319,silver),(-1.37,.282,lens),(-1.41,.148,glow)]:
        m.tube([(0,y+.14,0),(0,y,0)],r,mat,12)
    m.cable([(0,-.65,.429,.237),(0,-.32,.584,.324),(0,.22,.635,.248),(0,.536,.418,.153)],lens,10)
    for i in (-1,0,1):
        x=i*.233
        m.tube([(x,.742,.04),(x,1.015,.04)],.134,case,8)
        m.tube([(x,.992,.04),(x,1.046,.04)],.093,glow,8)
    for sign in (-1,1):
        x=1.041*sign
        m.collar([(-.368,.313),(-.219,.44),(-.137,.52),(.132,.53),(.252,.467),
                  (.269,.372),(.167,.321),(.16,.233),(.141,.198)],
                 [trim,dark,case,shell,trim,dark,glow,lens],16,(x,0))
        m.collar([(-.435,.273),(-.353,.292)],[glow],12,(x,0))
        m.tube([(x,.316,0),(x,.736,.126),(x,.98,.508)],.067,silver)
        m.tube([(x,.965,.474),(x,1.05,.678)],.068,trim)
        m.cable([(sign*u,y,z,r) for u,y,z,r in [(.41,-.43,-.26,.162),
                 (.66,-.81,-.42,.122),(.67,-1.22,-.48,.089),(.48,-1.56,-.39,.064)]],silver,7)
        m.tube([(.55*sign,-1.48,-.435),(.465*sign,-1.62,-.383)],.088,trim)
        m.tube([(.521*sign,-1.075,.07),(.458*sign,-1.197,.038)],.061,glow)
    save('observatory-sentry',3600,(m,'Sentry',(0,0,0)))


for machine in (solar,meridian,spectrum,weather,extractor,turtle,radar,drone):
    machine()
