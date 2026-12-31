"""Travellers on the outer circuit. +Y is the nose, origin at the wing roots."""
import sys
from pathlib import Path
from math import cos, sin, tau

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import export, paint

reset_scene()
# Shadow, mantle, breast, accent, eye/light. Linear vertex colour carries
# the painted finish and cavity. The editable masters keep separate paints.
swatches = {
    'observatory': '15253d 486a9a e3efff e99b58 73eaff',
    'heliostat': '2c1831 d95c21 fff1bc ffb532 fff2aa',
    'grotto': '1b1641 6045ba b1e4ff f18cf1 76edff',
    'shipyard': '151d2b 365375 d4e0ea f87822 68f7ff',
    'frost': '16284b 386392 f5faff 547497 ffc653',
    'forge': '281b28 743132 b06445 fc7625 ffdf6c',
    'abyss': '081b3d 17668d 90ddd9 21a9c5 67ffeb',
    'sanctuary': '273342 19847d ffe1a2 db873d ffce64',
    'japan': '181628 48475a fff9e7 cd212e f8af48',
    'greece': '1f3450 648ab7 fff7db e7ac3f fff895',
    'rome': '251729 733823 e9c08d db7629 ffd44a',
    'nordic': '0b1022 25334f 6493b2 517397 bbecff',
    'cyber': '141537 47369a 98b6f0 ff188b 07eaff',
    'steam': '203438 198481 ffe4a5 c77a3b ffb738',
    'springs': '633240 e83648 fff7d5 ffbd23 6dffea',
    'ink': '110e29 1448ad fff3bb f7253b ffcb21'
}


class Hull(Sculpture):
    def __init__(self, key):
        super().__init__()
        self.joints = {}
        self.coats = []
        for i, h in enumerate(swatches[key].split()):
            rgb = tuple((int(h[j:j+2],16)/255)**2.2 for j in (0,2,4))
            self.coats.append(paint(key+' coat '+str(i), rgb, .18, .4, .8 if i==4 else 0))

    def joint(self, start, part):
        for j in range(start,len(self.vertices)):
            self.joints[j] = part

    def spine(self, rows, ink, x=0, n=10):
        # Station, waterline, half beam and height of a transverse section.
        self.loft([[(x+w*cos(tau*j/n),y,z+h*sin(tau*j/n)) for j in range(n)]
                   for y,z,w,h in rows], self.coats[ink[0]], [self.coats[i] for i in ink])

    def spot(self,x,y,z,r,coat):
        self.lathe([(x,y,z-r*.63,r*.58,r*.58),(x,y,z,r,r),
                    (x,y,z+r*.69,r*.53,r*.53)],self.coats[coat],7)

    def foil(self,side,points,coat,edge=0):
        self.blade([(x*side,y,z,w,h) for x,y,z,w,h in points],self.coats[coat],self.coats[edge])


def bird(m, key):
    # Length of neck, tip sweep, primary count, remiges, shoulder, crown, tail.
    neck,sweep,count,tips,cover,crown,tail = {
        'japan':(.84,.19,7,0,2,3,.54), 'greece':(.34,.63,5,0,1,2,.61),
        'nordic':(.39,.25,6,0,1,0,.81), 'rome':(.41,.14,7,1,1,2,.64),
        'frost':(.29,.09,8,2,2,2,.48), 'sanctuary':(.36,.44,5,3,1,3,.78)
    }[key]
    owl = key=='frost'
    breast = 1 if key in ('rome','nordic','sanctuary') else 2
    m.spine([(-.48,.06,.062,.051),(-.21,.009,.148,.118),(.11,0,.18,.176),
             (.29,.015,.118,.123),(neck,.087,.067,.068)], [tips,breast,breast,crown if owl else tips])
    size=.177 if owl else .107
    m.spot(0,neck,.101,size,crown if key!='japan' else 2)
    if key=='japan':
        m.spot(0,neck,.167,.068,3)
    for s in (-1,1):
        m.spot(s*size*.73,neck+size*.59,.119,.047 if owl else .025,0 if owl else 4)
        if owl:
            m.spot(s*.13,neck+.127,.126,.024,4)
        if key=='japan':
            m.cable([(s*.05,-.28,-.022,.024),(s*.058,-.84,.018,.02),
                     (s*.08,-1.11,.03,.011)],m.coats[0],5)
    beak = .34 if key=='japan' else .239 if key=='nordic' else .19
    m.spine([(neck+.046,.091,.066,.055),(neck+beak*.81,.067,.042,.03),
             (neck+beak,.04,.008,.01)], [0 if key in ('japan','nordic') else 3]*2,n=6)
    for i in range(-3,4):
        tip=tail+.225-abs(i)*.047
        m.foil(1,[(i*.017,-.236,.051,.041,.018),(i*.046,-.49,.044,.067,.036),
                  (i*.077,-tip,.08,.019,.017)],tips if i%2 else cover)
    for s in (-1,1):
        first=len(m.vertices)
        m.foil(s,[(.072,.014,.025,.166,.063),(.41,.021,.061,.215,.085),
                  (.79,.085,.092,.17,.054),(1.2,-sweep*.56,.04,.025,.018)],cover)
        for i in range(6):
            x=.155+i*.11
            m.foil(s,[(x,.091,.06,.064,.029),(x+.087,-.137,.078,.099,.037),
                      (x+.167,-.305-.037*cos(i*.8),.049,.032,.013)],cover if i%2 else breast)
        for i in range(count):
            u=i/(count-1)
            x=.885+.53*u+.119*sin(u*3.14)
            m.foil(s,[(.56+.21*u,.055,.068,.07,.029),
                      (.74+.32*u,-.15+u*.16,.07,.121,.047),
                      (x,-.415+.421*u-sweep,.049+.058*u,.014+.032*(1-u),.018)],
                   tips if not owl or i%2 else 3)
        if key in ('sanctuary','nordic','frost','rome'):
            for i in range(4):
                x=.38+i*.156
                m.foil(s,[(x,.055,.147,.024,.016),(x+.142,-.104,.118,.043,.018),
                          (x+.19,-.17,.102,.008,.009)],2 if key!='frost' else 1)
        m.joint(first,1)


def swimmer(m,key):
    ray = key=='abyss'
    m.spine([(-.91,.039,.037,.039),(-.46,0,.161,.12),(.063,0,.282,.18),
             (.403,.014,.252,.166),(.566,-.004,.088,.048)],[1,1,1,3])
    start=len(m.vertices)
    m.cable([(0,-.685,.033,.072),(0,-1.15,.036,.034),(.108,-1.573,.109,.019),
             (.188,-1.83,.08,.009)],m.coats[3],7)
    m.joint(start,2)
    for s in (-1,1):
        m.cable([(s*.131,.398,.025,.101),(s*.261,.528,.048,.077),
                 (s*.218,.767,.081,.02)],m.coats[2],8)
        m.spot(s*.188,.327,.137,.05,4)
        start=len(m.vertices)
        m.foil(s,[(.09,-.167,.02,.536,.11),(.474,-.097,.018,.465,.126),
                  (.834,-.019,.032,.32,.117),(1.46,.255 if ray else -.38,.162,.014,.022)],1)
        m.foil(s,[(.245,.346,.069,.056,.031),(.553,.322,.1,.049,.045),
                  (.857,.279,.122,.043,.028),(1.426,.245 if ray else -.38,.172,.022,.015)],3)
        for i in range(7):
            x=.281+i*.118
            m.spot(s*x,.173-.144*sin(i*.88)-(.345*x if not ray else 0),
                   .14+.029*x,.043 if i%2 else .028,4 if i%2 else 2)
        if not ray:
            for i in range(4):
                x=.26+i*.191
                m.foil(s,[(x,-.076,.097,.083,.045),(x+.09,-.331,.12,.124,.062),
                          (x+.15,-.82+.104*i,.066,.01,.018)],2 if i%2 else 3)
        m.joint(start,3)


def pollinator(m,key):
    butterfly=key=='heliostat'
    m.spine([(-.83,.038,.027,.02),(-.39,.012,.097,.103),(.11,0,.138,.125),
             (.37,.065,.09,.092),(.45,.065,.044,.046)],[0,3,0,0])
    for s in (-1,1):
        m.spot(s*.078,.375,.096,.043,4)
        m.cable([(s*.047,.32,.097,.012),(s*.128,.546,.166,.014),
                 (s*.271,.716,.21,.03)],m.coats[0],5)
        first=len(m.vertices)
        for i in range(2):
            y=.32 if i==0 else -.35
            dx=1.27 if i==0 else .96
            m.foil(s,[(.09,.075,.034,.079,.031),(.51,.68*y,.071,.328,.085),
                      (dx*.82,1.43*y,.092,.396,.083),(dx,1.98*y,.104,.123,.021)],0,0)
            for k in range(5):
                m.foil(s,[(.11,.077,.064,.025,.026),(.55,.79*y+(k-2)*.124,.142,.077,.031),
                    (dx*.87,1.45*y+(k-2)*.131,.176,.041,.021)],3 if k!=1 else 1)
            for j in range(4):
                m.spot(s*(dx-.106-j*.024),y*1.72+(j-2)*.111,.174,.043,2 if butterfly else 4)
        if butterfly:
            m.foil(s,[(.623,-.45,.078,.097,.02),(.88,-1.12,.1,.052,.023),
                      (.93,-1.21,.073,.014,.015)],0)
        m.joint(first,1)

def craft(m,key):
    # Each airframe has its own keel, sweep and engine station. +Y forward.
    chine,reach,pod,span = {
        'observatory':(.24,1.18,.542,1.38), 'shipyard':(.386,.897,.688,1.06),
        'forge':(.293,.97,.644,1.25), 'cyber':(.213,1.33,.89,1.212),
        'steam':(.216,.927,.72,1.23), 'ink':(.279,1.49,.738,1.43)
    }[key]
    biplane=key=='steam'
    tug=key=='shipyard'
    m.spine([(-1.045,.082,.084,.085),(-.811,.067,.173,.166),(-.521,.014,chine,.23),
             (.267,0,chine,.216),(reach*.744,.027,chine*.65,.142),(reach,.015,.039,.037)],
            [3,0,1,2,3],n=8)
    m.spine([(-.33,.174,.059,.127),(-.028,.24,chine*.81,.162),(.307,.224,chine*.68,.108),
             (reach*.69,.113,.044,.036)],[2,0,1])
    m.spine([(-.159,.284,.064,.038),(.011,.379,.072,.028),(.294,.328,.085,.029),
             (.42,.286,.018,.012)],[2,4,0],n=6)
    for s in (-1,1):
        m.foil(s,[(.05,-.858,.122,.125,.044),(.317,-.946,.22,.111,.063),
                  (.513,-1.115,.518 if tug else .322,.016,.029)],3,0)
        sweep={'cyber':.34,'ink':-.775,'observatory':-.591,'shipyard':-.14,'steam':.04,'forge':-.41}[key]
        for z in ([0,.654] if biplane else [0]):
            m.foil(s,[(.03,.024,z,.367,.089),(span*.55,sweep*.345,z+.042,.336,.135),
                      (span,sweep,z+.14,.119,.052)],2 if not biplane else 3,1)
            m.foil(s,[(.164,-.198,z+.047,.097,.04),(span*.56,sweep*.345-.205,z+.1,.098,.061),
                      (span,sweep-.084,z+.15,.041,.045)],3 if not biplane else 1)
            if biplane:
                for d in (-1,1):
                    m.cable([(s*.967,.003,.084,.025),(s*1.03,d*.177,.756,.025)],m.coats[0],6)
        if key=='ink':
            # Black silhouette line and a lightning-shaped yellow edge.
            m.foil(s,[(.153,-.263,.043,.125,.061),(.765,-.562,.018,.145,.09),
                      (1.507,-.884,.123,.035,.064)],0)
            for dx,dy in [(0,0),(.5,-.285)]:
                m.foil(s,[(.288+dx,-.024+dy,.187,.041,.018),(.631+dx,-.261+dy,.193,.083,.045),
                          (.868+dx,-.442+dy,.21,.019,.016)],4,0)
        if key=='cyber':
            # Forward raked outriggers, each with a luminous split tip.
            for j in range(2):
                x=.819+.229*j
                m.foil(s,[(x,-.093,.144,.059,.046),(x+.152,.432,.228,.088,.068),
                          (x+.236,1.112-.29*j,.306,.018,.023)],3 if j else 1)
                m.foil(s,[(x+.069,.107,.194,.019,.017),(x+.182,.523,.304,.03,.021),
                          (x+.233,1.093-.29*j,.32,.009,.014)],4)
        if key=='forge':
            for j in range(3):
                x=.282+.149*j
                m.foil(s,[(x,-.245,.114,.071,.104),(x+.035,-.596,.252,.078,.099),
                          (x+.129,-.766,.277,.029,.035)],3,0)
        m.spine([(-.91,.083,.101,.091),(-.842,.083,.125,.119),(-.772,.083,.174,.17),
                 (-.484,.083,.193,.181),(.196,.083,.169,.166),(.428,.083,.087,.082),
                 (.487,.083,.044,.043)],[4,0,3,1,3,2],x=s*pod,n=8)
        m.spot(s*pod,-.909,.083,.099,4)
        if tug:
            # Opposed salvage grapples below the deck, split knuckles at the jaw.
            m.cable([(s*.338,.135,-.084,.111),(s*.625,.376,-.275,.129),
                     (s*.627,.79,-.261,.082)],m.coats[0],8)
            m.spine([(.521,-.253,.109,.127),(.938,-.217,.154,.172),
                     (1.065,-.191,.089,.147)],[3,2],x=s*.625,n=8)
            for z in (-.318,-.11):
                m.cable([(s*.642,1.004,z,.064),(s*.544,1.238,z,.053),
                         (s*.412,1.296,z,.024)],m.coats[3],6)
            for j in range(4):
                z=.248-.012*abs(j-1)
                m.foil(s,[(.09,-.509+j*.178,z,.068,.059),
                          (.516,-.442+j*.178,z,.057,.032)],3 if j%2==0 else 0)
        if key=='observatory':
            # Articulated photovoltaic leaves. A copper hinge runs down the spine.
            m.cable([(s*.531,-.139,.119,.052),(s*1.471,-.388,.272,.031)],m.coats[3],6)
            for j in range(4):
                x=.768+.174*j
                y=-.067-.044*j
                z=.185+.028*j
                for d in (-1,1):
                    m.spine([(y+d*.12,z,.081,.017),(y+d*.17,z+.009,.081,.021),
                             (y+d*.536,z+.05,.081,.023),(y+d*.56,z+.05,.077,.022)],
                            [3,0 if j%2 else 1,2],s*x,n=6)
        start=len(m.vertices)
        if biplane or key=='forge':
            for i in range(3):
                a=tau*i/3
                m.loft([[(s*pod+r*cos(a)-u*sin(a),.505+v,.083+r*sin(a)+u*cos(a))
                         for u,v in [(-w,0),(0,.021),(w,0),(0,-.021)]]
                        for r,w in [(.012,.025),(.206,.062),(.374,.023)]],m.coats[0],[m.coats[0],m.coats[4]])
            m.joint(start,4)
        else:
            for j in range(3):
                a=tau*j/3
                m.loft([[(s*pod+cos(a+u)*r,y,.083+sin(a+u)*r)
                        for u,r in [(-.404,.166),(-.386,.205),(.351,.208),(.381,.162)]]
                       for y in [-.732,-.618,-.521]],m.coats[2],[m.coats[2],m.coats[4]])
            m.joint(start,5)
        if not biplane:
            # A tapering exhaust with a bright shoulder and narrow pilot flame.
            start=len(m.vertices)
            m.spine([(-1.64,.083,.009,.009),(-1.288,.083,.063,.068),
                     (-1.053,.083,.117,.112),(-.918,.083,.091,.092)],
                    [4,4,4],x=s*pod,n=8)
            m.joint(start,6)


masters=[]
packed=[]
carrier=paint('Flight colours',(1,1,1),.16,.47)
for key in swatches:
    m=Hull(key)
    if key in ('greece','rome','nordic','japan','frost','sanctuary'):
        bird(m,key)
    elif key in ('abyss','grotto'):
        swimmer(m,key)
    elif key in ('heliostat','springs'):
        pollinator(m,key)
    else:
        craft(m,key)
    master=m.object('Master '+key)
    masters.append(master)
    model=master.copy()
    model.data=master.data.copy()
    bpy.context.collection.objects.link(model)
    model.name='visitor_'+key
    finish_surface(model,reach=.158)
    mesh=model.data
    drive=mesh.uv_layers.new(name='Articulation')
    color=mesh.color_attributes['Baked cavity']
    for p in mesh.polygons:
        material=mesh.materials[p.material_index]
        glow=material==m.coats[4]
        for i in p.loop_indices:
            j=mesh.loops[i].vertex_index
            drive.data[i].uv=(m.joints.get(j,0),0 if glow else 1)
            ao=color.data[i].color[0]
            color.data[i].color=(*[c*ao for c in material.diffuse_color[:3]],1)
    mesh.materials.clear()
    mesh.materials.append(carrier)
    mesh.calc_loop_triangles()
    triangles=len(mesh.loop_triangles)
    assert 400<=triangles<=1950 and min(p.area for p in mesh.polygons)>1.e-8,(key,triangles)
    print('Flight',key,triangles)
    packed.append(model)

folder=MODELS/'scenery'
export('visitors',packed,folder)
for obj in packed:
    bpy.data.objects.remove(obj,do_unlink=True)
for i,model in enumerate(masters):
    model.location=(4*(i%4),4*(i//4),0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'visitors.blend'),compress=True)
