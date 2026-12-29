"""Mechanical and natural details for the eight campaign landmarks.
Run in Blender with -- <world> to rebuild one model. All origins are mounts.
"""
import bpy
import sys
from pathlib import Path
from math import cos, sin, tau, pi, sqrt
from random import Random

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import Sculpture, plate, reset_scene, export, MODELS
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


class Detail(Sculpture):
    def tube(self, path, r, mat, n=6):
        self.cable([(*p,r) for p in path],mat,n)

    def collar(self, profile, bands, n=16, xy=(0,0)):
        self.lathe([(*xy,h,r,r) for h,r in profile],bands[0],n,bands=bands)

    def band(self, a, b, profile, mat, n=7):
        self.loft([[(r*cos(t),r*sin(t),h) for r,h in profile]
                   for t in (a+(b-a)*i/n for i in range(n+1))],mat)

    def casing(self, x, y, z, w, d, h, shell, top, bevel=.065):
        b=min(w*.38,d*.38,h*.38,bevel)
        plate(self,[(w-b,d-b,b,z),(w,d,2*b,z+b),(w,d,2*b,z+h-b),
                    (w-b,d-b,b,z+h)],shell,[shell,shell,top],(x,y))


def finish(id, budget, *parts):
    objects=[]
    faces=0
    for part,label,pivot in parts:
        obj=part.object(label)
        obj.location=pivot
        finish_surface(obj,reach=.29)
        # Flexible parts use untextured pigments. UV0 stores a shared phase
        # per clump and the bend weight, including on separate petal/tip meshes.
        if hasattr(part,'flex'):
            uv=obj.data.uv_layers.active
            for corner in obj.data.loops:
                uv.data[corner.index].uv=part.flex[corner.vertex_index]
        obj.data.calc_loop_triangles()
        faces+=len(obj.data.loop_triangles)
        if any(f.area<1e-8 for f in obj.data.polygons):
            raise ValueError(f'{id} degenerate face on {label}')
        objects.append(obj)
    bpy.context.view_layer.update()
    name=id+'-atelier'
    print(f'ATELIER {name} {faces}/{budget}',flush=True)
    if faces>budget:
        raise ValueError(name)
    target=MODELS/'scenery'
    export(name,objects,target)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target/(name+'.blend')),compress=True)


def palette(enamel,metal,light):
    global dark,body,trim,bright,lamp
    reset_scene()
    dark=paint('Recess',(.012,.021,.044),.32,.56)
    body=paint('Lacquer',enamel,.33,.32)
    trim=paint('Inlaid metal',metal,.59,.26)
    bright=paint('Burnished edge',(.55,.65,.71),.58,.26)
    lamp=paint('Pilot glass',light,.13,.21,1.58)
    return Detail(),Detail()


def observatory():
    # Turntable around the mast above the two existing wing bearings.
    f,m=palette((.045,.105,.214),(.72,.286,.076),(.19,.835,1.))
    mirror=paint('Microwave ceramic',(.29,.50,.70),.62,.21)
    f.collar([(0,.17),(.17,.33),(.48,.43),(.52,.46),(.66,.46),(.71,.34)],
             [dark,body,trim,lamp,bright])
    m.collar([(-.06,.29),(.01,.47),(.14,.43),(.20,.25),(.48,.18),(.66,.12)],
             [dark,trim,bright,body,dark])
    # Split parabolic horns, with a bright lip on the aperture, a waveguide
    # supported by three struts and a recessed black ceramic feed.
    for side in (-1,1):
        m.cable([(0,0,.24,.14),(side*.64,.02,.36,.15),(side*1.04,0,.64,.12)],body,8)
        m.tube([(0,.04,.16),(side*.54,.19,.23),(side*1.05,0,.60)],.049,trim)
        def dish(r,a,z):
            u,v=r*cos(a),r*sin(a)
            return (side*(1.16+.77*u+.638*z),v,.82-.638*u+.77*z)
        for i in range(10):
            # A rolled edge wraps the ten ceramic vanes.
            a=tau*i/10
            m.loft([[dish(r,a+t,z) for r,z in [(.10,-.04),(.43,.025),(.79,.194),
                    (.83,.29),(.77,.30),(.44,.12),(.10,.055)]]
                    for t in (.007,.21,.418,.621)],mirror if i%2 else bright)
            m.tube([dish(.13,a,-.061),dish(.53,a,.026),dish(.817,a,.22)],.036,body)
            m.tube([dish(.818,a+t,.27) for t in (0,.21,.418,.629)],.04,trim,5)
        for i in range(3):
            a=tau*i/3
            m.tube([dish(.70,a,.21),dish(.105,a,.68)],.025,body,5)
        m.cable([(*dish(0,0,z),r) for z,r in [(-.28,.084),(-.13,.205),(.07,.17),(.13,.103)]],dark,10)
        m.tube([dish(0,0,.085),dish(0,0,.56)],.056,trim)
        m.tube([dish(0,0,.51),dish(0,0,.72)],.119,lamp,10)
    finish('observatory',4500,(f,'Mast',(0,0,0)),(m,'Bearing',(0,0,.70)))


def shipyard():
    # The scanner follows the bogies on the actual travelling crane.
    m,s=palette((.055,.128,.203),(.90,.225,.022),(.032,.772,1.))
    ceramic=paint('Crane porcelain',(.606,.618,.624),.29,.31)
    for side in (-1,1):
        y=2.04*side
        m.casing(0,y,-.09,.67,.36,.25,body,trim)
        m.casing(.03,y,.13,.56,.295,.31,trim,ceramic)
        for k in range(5):
            x=-.35+.18*k
            m.tube([(x,y-.19,.46),(x+.11,y+.16,.46)],.041,dark,4)
        # Curved orange cheek braces clasp each side of the lifting beam.
        for sign in (-1,1):
            m.cable([(sign*x,side*y,z,r) for x,y,z,r in [
                (.39,2.1,.21,.134),(.36,1.94,.76,.158),(.29,1.58,1.34,.12),(.25,1.17,1.50,.085)]],trim,8)
            m.tube([(sign*.43,side*1.97,.70),(sign*.36,side*1.68,1.21)],.041,lamp)
            m.tube([(sign*.24,side*1.38,1.31),(sign*.31,side*1.04,.02),
                    (sign*.34,side*.73,-.37)],.056,bright)
        m.casing(.11,side*.75,-.53,.76,.08,.56,body,trim)
        for i in range(4):
            m.tube([(-.47+i*.37,.85*side,-.41),(-.32+i*.37,.85*side,-.09)],.064,ceramic,4)
    m.casing(.11,0,1.51,.44,1.36,.18,body,bright)
    m.casing(.11,0,1.67,.35,1.22,.13,dark,body)
    for x in (-.17,.39):
        m.tube([(x,-1.13,1.83),(x,1.13,1.83)],.043,trim)
    s.casing(0,0,0,.375,.264,.14,trim,bright)
    s.casing(0,0,.13,.24,.18,.16,dark,lamp)
    for x in (-.36,.36):
        s.cable([(x,0,.1,.085),(x*1.37,0,.015,.083),(x*1.41,0,-.17,.064)],body,6)
        s.tube([(x*1.41,0,-.16),(x*1.41,0,-.25)],.082,lamp)
    finish('shipyard',4300,(m,'Gantry_claws',(0,0,0)),(s,'Carriage',(.11,0,1.79)))


def frost():
    # Centred on the snow annex. The base is the low shoulder of the dome.
    m,r=palette((.032,.094,.185),(.977,.187,.021),(.023,.66,1.))
    glass=paint('Weather cells',(.024,.159,.295),.51,.16)
    m.collar([(0,1.62),(.13,1.86),(.26,1.87),(.28,1.74),(.34,1.74),(.415,1.67)],
             [body,trim,bright,dark,body],32)
    for i in range(12):
        a=tau*i/12
        m.band(a+.025,a+.49,[(1.84,.17),(1.89,.16),(1.89,.21),(1.84,.21)],lamp if i%3==0 else body,4)
        def p(t,u=0,w=0):
            return ((1.708+w)*cos(t)*cos(a+u),(1.708+w)*cos(t)*sin(a+u),.33+(1.665+w)*sin(t))
        # Open sectors retain a view of the geodesic snow panels.
        if i%3!=1:
            for j in range(3):
                lo=.032+j*.359
                m.loft([[p(lo+q,u,h) for q,h in [(0,-.061),(.349,-.061),(.34,.01),(.011,.01)]]
                        for u in (.023,.146,.26,.38,.50)],glass if j<2 else body)
            # Narrow heater filaments follow the lower two arcs of each
            # glass shutter, terminating at the insulated vertical jambs.
            for h in (.38,.735):
                m.tube([p(h,u,.021) for u in (.017,.143,.26,.377,.51)],.018,bright,4)
        else:
            # Short standoffs carry a triangular high-visibility latch over
            # each uncovered section without blanking the snow panels.
            m.tube([p(.032,.009,.054),p(.18,.26,.074),p(.032,.506,.054)],.039,trim)
            m.tube([p(.18,.26,.027),p(.18,.26,.12)],.055,dark)
        m.band(a+.061,a+.46,[(1.733,.28),(1.777,.28),(1.779,.343),(1.731,.367)],dark,4)
        if i%3==0:
            m.band(a+.135,a+.383,[(1.77,.29),(1.79,.29),(1.79,.337),(1.77,.336)],lamp,3)
        m.tube([p(t,-.002,.027) for t in (.01,.34,.72,1.08,1.42)],.044,bright if i%3 else trim)
    m.collar([(1.89,.45),(2.01,.49),(2.105,.34),(2.23,.23)], [dark,trim,body])
    r.collar([(-.05,.23),(.10,.34),(.17,.32),(.28,.205)],[body,bright,trim])
    for side in (-1,1):
        # An open cantilever and pair of nested optical cells. The angled
        # bearing carries the head clear of the glass throughout the sweep.
        r.cable([(0,0,.22,.141),(side*.87,0,.24,.11),(side*1.23,0,.023,.084)],body,8)
        r.casing(side*1.23,0,-.08,.289,.199,.18,trim,body)
        for offset in (-1,1):
            r.tube([(side*.16,offset*.14,.16),(side*.56,offset*.133,.096),
                    (side*1.096,offset*.105,.042)],.035,bright,5)
        r.tube([(side*.21,0,.33),(side*.78,0,.33)],.035,lamp)
        r.collar([(.06,.171),(.136,.194),(.192,.173),(.196,.117),
                  (.175,.108),(.211,.075)],[dark,trim,bright,dark,lamp],10,(side*1.23,0))
    finish('frost',5100,(m,'Radome_shutter',(0,0,0)),(r,'Bearing',(0,0,2.19)))


def forge():
    m,axle=palette((.109,.061,.048),(.536,.185,.049),(1.,.207,.018))
    refractory=paint('Kiln lining',(.289,.09,.037),.09,.79)
    # Profile the ladle bands to its inclined rim, leaving the spout open.
    for i in range(12):
        a=tau*(i+.035)/12
        def p(t,r,h):
            x=r*cos(a+t)
            return (x,r*sin(a+t),h-.44*x)
        for h in (.28,-.35):
            m.loft([[p(t,r,h+q) for r,q in [(.90,-.095),(1.074,-.1),(1.12,-.06),
                    (1.12,.055),(1.06,.112),(.92,.10)]] for t in (0,.16,.32,.49)],trim if h<0 else body)
        if i not in (0,11):
            m.tube([p(.03,.93,-.62),p(.03,1.073,.02),p(.03,1.136,.67)],.053,bright)
            m.tube([p(t,.98,.69) for t in (0,.16,.32,.49)],.085,refractory)
            m.tube([p(.11,1.13,.27),p(.38,1.13,.27)],.039,lamp,4)
    for sign in (-1,1):
        m.tube([(0,.83*sign,0),(0,1.43*sign,0)],.31,dark,10)
        m.tube([(0,1.13*sign,0),(0,1.29*sign,0)],.38,trim,12)
        for j in range(3):
            m.cable([(-.21,sign*1.38,-.16,.061),(-.73,sign*(1.24+.16*j),-.43,.053),
                     (-.95,sign*(1.24+.16*j),-1.42,.09),(-.68,sign*1.78,-2.31,.064)],body,6)
        axle.tube([(0,sign*2.125,0),(0,sign*2.19,0)],.345,dark,16)
        for j in range(6):
            a=j*tau/6
            axle.tube([(.12*cos(a),sign*2.2,.12*sin(a)),(.32*cos(a),sign*2.2,.32*sin(a))],.056,trim,5)
        axle.tube([(0,sign*2.15,0),(0,sign*2.27,0)],.14,lamp,10)
    finish('forge',4900,(m,'Ladle_braces',(0,0,0)),(axle,'Trunnions',(0,0,0)))

def petals(mesh, point, a, scale, profile, surface, edge):
    x,y,z=point
    mesh.blade([(x+s*scale*cos(a),y+s*scale*sin(a),z+h*scale,w*scale,.044*scale)
                for s,h,w in profile],surface,edge)


def heliostat():
    m,s=palette((.084,.247,.198),(.52,.249,.075),(.97,.53,.115))
    s.flex=[]
    patina=paint('Patinated rim',(.067,.164,.125),.16,.47)
    jade=paint('Reed',(.037,.21,.103),.03,.61)
    green=paint('Lime',(.26,.478,.071),.05,.48)
    iris=paint('Sun iris',(.996,.28,.041),.04,.36,.19)
    tip=paint('Saffron',(.996,.702,.173),.07,.42,.23)
    rng=Random(235)
    # Bronze troughs clip onto the waterside parapet. Uneven fan leaves and
    # divided standards, with a second smaller flush of flowers at the flume.
    for i,(x,y,z,k) in enumerate([(-5.38,-2.49,.14,.95),(-4.11,-2.49,.14,1.3),
                                 (-1.84,-2.49,.14,.76),(-.74,-2.49,.14,1),
                                 (1.84,-1.18,4.52,.83),(3.4,-1.18,4.61,.71),
                                 (-5.56,1.23,.14,.95),(-4.42,1.23,.14,.73)]):
        m.casing(x,y,z,.49,.24,.31,body,trim)
        m.casing(x,y,z+.245,.545,.27,.11,trim,patina)
        for side in (-.34,.34):
            m.casing(x+side,y,z-.19,.05,.284,.565,trim,bright)
        z+=.31
        for j in range(10):
            a=j*2.4+i
            petals(s,(x+.24*cos(a),y,z),a,k*rng.uniform(.73,1.16),
                   [(0,0,.045),(.19,.39,.122),(.43,.48,.085),(.69,rng.uniform(.11,.52),.009)],
                   green if j%3 else jade,jade)
        for j in range(2 if i<4 else 1):
            u=x+(-.25 if j else .2)
            v=y+rng.uniform(-.165,.165)
            h=z+k*(.67+j*.24)
            s.tube([(x,y,z),((x+u)*.5,v,h-.27),(u,v,h)],.036,jade,5)
            for n in range(5):
                petals(s,(u,v,h),n*tau/5+i,k,[(0,0,.035),(.149,.182,.128),(.314,.14,.074),
                       (.357,.082,.022)],iris if n%2 else tip,iris)
            s.cable([(u,v,h,.077),(u,v,h+.189,.065),(u,v,h+.25,.023)],tip,5)
        if i in (4,5):
            for j in range(2):
                u=x+.19*(-1)**j
                v=y-.4
                down=[(u,y,z),(u,v,z+.05)]+[(u+.106*sin(t*1.52+j),v,z-.13-t*.24) for t in range(4+j)]
                s.tube(down,.039,jade,5)
                for n,p in enumerate(down[2:]):
                    petals(s,p,pi*(n%2)+(-.48 if n%2==0 else .48),.88,
                           [(0,0,.036),(.18,-.116,.134),(.327,-.21,.015)],green,jade)
        s.flex.extend((x*.92,min(1,abs(w-z)*.88)**1.5) for u,v,w in s.vertices[len(s.flex):])
    finish('heliostat',9400,(m,'Planters',(0,0,0)),(s,'Irises',(0,0,0)))


def grotto():
    m,s=palette((.106,.037,.24),(.404,.182,.54),(.29,.83,1.))
    glass=paint('Chalcedony',(.111,.32,.678),.25,.126,.21)
    aqua=paint('Prismatic point',(.049,.659,.929),.32,.132,.57)
    heart=paint('Violet core',(.38,.09,.69),.23,.158,.22)
    rng=Random(310)
    # A seam of intergrown crystals follows the irregular underside of the arch.
    for i,(x,y,length) in enumerate([(-2.39,-.55,2.25),(-1.77,.14,3.8),(-1.12,-.72,2.02),
            (-.45,.36,2.68),(.34,-.67,1.79),(.95,-.46,3.49),(1.68,.22,2.81),(2.28,-.43,2.35)]):
        h=4.52-.145*x*x
        m.lathe([(x,y,h-.92,.25,.25),(x,y,h-.54,.555,.596),(x,y,h+.48,.59,.63)],body,8,4,.21,[trim,body])
        for j in range(5):
            a=j*2.27+i
            r=.34 if j==0 else rng.uniform(.121,.215)
            dx=.0 if j==0 else .43
            u,v=x+dx*cos(a),y+dx*sin(a)
            deep=length*(1 if not j else rng.uniform(.48,.79))
            tx,ty=u+.64*dx*cos(a),v+.64*dx*sin(a)
            s.lathe([(tx,ty,h-deep,.021,.022), (tx,ty,h-deep+.88*r,r*.81,r*.84),
                     (u,v,h-.61,r,r), (u,v,h+.31,r*.72,r*.78)],glass,6,
                    bands=[aqua if j%3==0 else glass,glass if j%2==0 else heart,body],phase=a)
            if j==0:
                s.tube([(tx,ty-r*.82,h-deep+.29),(u,v-r,h-.69)],.023,aqua,4)
        for j in range(3):
            a=j*.82+i
            m.cable([(x,y,h,.15),(x+.46*cos(a),y+.51*sin(a),h-.71,.165),
                     (x+.53*cos(a),y+.6*sin(a),h-1.09,.035)],trim,5)
    finish('grotto',4600,(m,'Seam',(0,0,0)),(s,'Spar',(0,0,0)))


def sanctuary():
    m,s=palette((.037,.227,.268),(.685,.327,.122),(.185,.847,.978))
    pearl=paint('Ivory inlay',(.94,.735,.542),.34,.28)
    spray=paint('Rill',(.169,.672,.789),.37,.153,.29)
    for i in range(8):
        a=i*pi/4
        x,y=2.736*cos(a),2.736*sin(a)
        k=1 if i%2==0 else .68
        m.collar([(.06,.3*k),(.286,.336*k),(.349,.263*k),(.52*k,.166*k),(.63*k,.198*k)],
                 [body,trim,body,trim],10,(x,y))
        for j in range(7):
            petals(m,(x,y,.51*k),a+j*tau/7,k,[(0,0,.062),(.161,.123,.119),
                   (.27,.302,.134),(.404,.414,.021)],trim if j%2 else pearl,trim)
        s.cable([(x,y,.56*k,.122*k),(x,y,.89*k,.159*k),(x,y,1.02*k,.048*k)],lamp,8)
        # Jets leave the four cardinal flowers, clear the lower lip and
        # disappear below the actual pond. Each tube has a tapered end.
        if i%2==0:
            s.cable([((2.736-1.32*t)*cos(a),(2.736-1.32*t)*sin(a),
                      .94+2.42*t-3.46*t*t,.046+.022*t) for t in (j/18 for j in range(19))],spray,7)
    finish('sanctuary',5500,(m,'Lotus',(0,0,0)),(s,'Jets',(0,0,0)))


def abyss():
    from mathutils.bvhtree import BVHTree
    m,s=palette((.073,.028,.107),(.235,.035,.092),(.844,.224,.098))
    s.flex=[]
    with bpy.data.libraries.load(str(MODELS/'scenery'/'abyss-terrain.blend')) as (src,dst):
        dst.meshes=src.meshes
    rock=max(dst.meshes,key=lambda obj:len(obj.vertices))
    reef=BVHTree.FromPolygons([v.co for v in rock.vertices],[p.vertices[:] for p in rock.polygons])
    flame=paint('Actinia',(.699,.071,.091),.09,.29,.12)
    lilac=paint('Sea lavender',(.528,.095,.395),.067,.36,.09)
    disc=paint('Peristome',(.684,.132,.068),.09,.35,.08)
    rng=Random(782)
    for x,z,k in [(2.1,16.9,1.12),(5.15,20.55,1.36),(-7,13.4,1.13),(-16.8,-1.88,1.57)]:
        for index in range(3):
            a=index*2.24
            r=1.16*k if index else 0
            u,v=x+r*cos(a),-z+r*sin(a)
            p,pnormal,_,_=reef.ray_cast((u,v,80),(0,0,-1))
            scale=k*(1 if not index else rng.uniform(.47,.67))
            h=p.z-22+.57*scale
            # A pleated pedal disc follows the slope. The ridges taper into
            # a curved neck below the ring of feeding tentacles.
            rings=[]
            for rad,level,shift in [(.79,-1.26,.09),(.86,-.54,.08),(.52,-.37,.11),
                                    (.46,-.21,.05),(.58,-.06,0),(.62,.016,0),(.27,.084,0),(.09,.036,0)]:
                row=[]
                for j in range(16):
                    az=tau*j/16+index+shift
                    dist=rad*scale*(1+.139*(-1)**j+.064*sin(3*az))
                    dh=dist*(cos(az)*pnormal.x+sin(az)*pnormal.y)/max(.6,pnormal.z)
                    wave=.038*scale*sin(3*az+index)
                    row.append((u+shift+dist*cos(az),v+dist*sin(az),h+level*scale+wave-dh*min(1,max(0,-level*2))))
                rings.append(row)
            m.loft(rings,body,[body,body,trim,trim,disc,disc,trim])
            for j in range(15):
                a=j*2.4+u*.36
                r=.38 if j%3 else .235
                h1=scale*rng.uniform(.63,1.09)
                def point(t,radius):
                    bend=a+(.37+.39*sin(a*3+v))*t
                    offset=scale*r*(.94+1.38*t+.165*sin(4*t+a))
                    return (u+offset*cos(bend),v+offset*sin(bend),h+t*h1-.134*scale*t*t*t,scale*radius)
                s.cable([point(0,.106),point(.44,.082),point(.76,.051),point(.89,.049)],lilac if index else flame,5)
                s.cable([point(.86,.053),point(.947,.081),point(1,.03)],lamp,5)
            s.flex.extend((u*.81+v*.39,max(0,w-h)**1.4) for a,b,w in s.vertices[len(s.flex):])
    finish('abyss',15100,(m,'Corallites',(0,0,0)),(s,'Tentacles',(0,0,0)))


models = {f.__name__: f for f in (observatory,shipyard,frost,forge,heliostat,grotto,sanctuary,abyss)}
for name in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else models):
    models[name]()
