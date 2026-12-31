"""Light-bearing sculptures. The static foot and pivoted pieces share a library.
The GLB keeps modelling pivots. The .blend lays out the parts for inspection.
Run blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-beacons.py
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
life=import_module('court-life')
kit=life.kit
place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
plate,ring,disk=life.towns.plate,life.towns.ring,life.towns.disk
egg=life.egg

# Vertex paint batches the palette into just three physical surface types.
alloy={'Gold','Copper','Iron','Lead','Silver','Bronze','Brass'}
colors={**life.palette,'Silver':'bed3dd','Bronze':'7a4331','Brass':'e39a38',
        'Ember':'ff7021','Lamp':'ffde78','Ice':'74eaff','Rose':'ff44bb',
        'White':'fff8dc','Pool':'35e3cf'}
luminous={'Ember','Lamp','Ice','Rose','White','Pool'}


def bracket():
    # Bridge post, four stepped brackets and a small swept rain cap.
    post(0,0,[(-.3,.18),(.31,.22),(.47,.15),(2.86,.119)],'Scarlet',10)
    for h in (.18,.44,2.14,2.72):
        post(0,0,[(h,.19),(h+.087,.18)],'Brass')
    pole([(0,0,2.1),(.48,0,2.55),(.78,0,2.75)],.095,'Wood',6)
    box(.59,0,2.68,2.05,.26,.23,'Scarlet',.041)
    for j in range(3):
        box(0,0,2.4+.12*j,.57+.17*j,.49,.108,'Wood' if j!=1 else 'Gold')
    for s in (-1,1):
        p=[(-.54+i*.537,s*.33,3+.24*((i-2)/2)**4) for i in range(5)]
        kit.ribbon(p,[(x,0,h+.24) for x,y,h in p],'Iron')
        pole(p,.049,'Gold',5)
    pole([(-.6,0,3.53),(.02,0,3.24),(1.14,0,3.24),(1.72,0,3.53)],.09,'Iron',6)
    post(1.11,0,[(2.57,.087),(2.79,.084)],'Gold',8)


def chochin():
    # Gently fluted silk, dark end caps and a weighted red tassel.
    post(0,0,[(-.32,.19),(-.21,.23),(-.17,.071),(0,.047)],'Wood',8)
    post(0,0,[(-1.48,.21),(-1.36,.41),(-1.16,.55),(-.62,.55),
              (-.41,.46),(-.29,.21)],'Lamp',14)
    for h,r in ((-.37,.42),(-.59,.563),(-.82,.572),(-1.07,.57),(-1.34,.46),(-1.47,.31)):
        post(0,0,[(h-.02,r),(h+.023,r)],'Scarlet',14)
    for i in range(6):
        with place(0,0,0,i*tau/6):
            box(.556,0,-1.167,.04,.038,.61,'Bronze')
    post(0,0,[(-1.66,.08),(-1.55,.29),(-1.45,.31)],'Wood',10)
    post(0,0,[(-2.01,.14),(-1.78,.057),(-1.69,.105),(-1.61,.043)],'Scarlet',8)
    # Six folded copper lozenges along the silk ribs and a gilt fringe.
    for j in range(6):
        with place(0,0,0,(j+.5)*tau/6):
            kit.mesh.loft([[(x,y,-.929+dz) for y,dz in
                            ((-.19,0),(0,-.28),(.19,0),(0,.28))]
                           for x in (.524,.581)],kit.colors['Scarlet'])
            pole([(.574,0,-.93),(.602,0,-.93)],.103,'Gold',4)
            pole([(.04,0,-1.76),(.16,0,-2.07)],.03,'Gold',4)


def meridian():
    for i in range(3):
        box(0,0,i*.16,1.51-.22*i,1.51-.22*i,.17,'Pearl' if i!=1 else 'Cobalt',.043)
    post(0,0,[(.46,.57),(.57,.49),(.7,.32),(1.26,.27),(1.45,.56),(1.59,.64)],'Bronze',12)
    for j in range(8):
        a=tau*j/8
        pole([(.31*cos(a),.31*sin(a),.68),(.29*cos(a),.29*sin(a),1.33)],.061,'Gold',5)
    ring(0,0,2.51,1.077,.091,'Gold',24)
    for x in (-1.077,1.077):
        disk(x,.18,2.51,.162,.36,'Cobalt',10)
    post(0,0,[(1.39,.082),(3.62,.052),(3.83,.012)],'Brass',8)


def orrery():
    for i in range(2):
        with place(0,0,0,i*pi/2):
            ring(0,0,0,.81-i*.22,.043,'Brass' if i else 'Cobalt',20)
    egg(0,0,0,.36,.36,.36,'White')
    egg(.81,0,.04,.154,.154,.154,'Gold')
    egg(-.81,0,.06,.134,.134,.134,'Cobalt')
    for j in range(16):
        a=tau*j/16
        pole([(.79*cos(a),0,.79*sin(a)),(.9*cos(a),0,.9*sin(a))],.027,'Gold',4)
    # A tilted ecliptic with opposing sapphire and amber indices.
    pole([(.923*cos(a),.778*sin(a),.496*sin(a)) for a in
          (j*tau/24 for j in range(25))],.039,'Gold',4)
    for s in (-1,1):
        disk(0,s*.778+.082,s*.496,.116,.164,'Cobalt' if s<0 else 'Lamp',6)


def millrace():
    # Raised shaft cradles straddle the discharge basin.
    for s in (-1,1):
        y=s*.645
        box(0,y,-.04,1.22,.47,.4,'Pearl',.078)
        for t in (-1,1):
            pole([(.43*t,y,.36),(0,y,2.07)],.116,'Bronze',6)
        disk(0,y+.151,2.05,.26,.302,'Brass',12)
    disk(0,.93,2.05,.139,1.86,'Iron',10)
    box(.12,0,.16,.37,1.34,.12,'Wood')
    for s in (-1,1):
        disk(0,.89*s+.077,2.05,.17,.154,'Lamp',10)


def paddles():
    for s in (-1,1):
        y=s*.36
        ring(0,y,0,1.05,.085,'Wood',20)
        ring(0,y,0,.83,.048,'Copper',20)
        for i in range(8):
            a=tau*i/8
            pole([(0,y,0),(1.06*cos(a),y,1.06*sin(a))],.054,'Brass',5)
    for i in range(12):
        a=tau*i/12
        # Fold the outer edge into a water scoop. Bind the lip in bronze.
        kit.mesh.loft([[(r*cos(a)-u*sin(a),y,r*sin(a)+u*cos(a))
                        for r,u in ((.93,-.03),(1.23,-.03),(1.32,.19),
                                    (1.24,.22),(1.16,.09),(.93,.09))]
                       for y in (.51,-.51)],kit.colors['Copper' if i%3==0 else 'Wood'])
        disk(1.283*cos(a)-.205*sin(a),.532,1.283*sin(a)+.205*cos(a),.048,1.064,'Brass',4)


def pyre():
    post(0,0,[(-.14,.91),(.21,.89),(.41,.69),(.64,.62)],'Lead',8)
    post(0,0,[(.59,.61),(.78,.51),(1.86,.34),(2.06,.64)],'Iron',8)
    for h in (.57,1.88):
        post(0,0,[(h,.64),(h+.12,.65)],'Brass',8)
    for j in range(6):
        with place(0,0,0,j*tau/6):
            pole([(.61,0,.61),(.43,0,1.68),(.71,0,2.01),(.88,0,2.77),(.79,0,2.89)],.082,'Bronze')
            pole([(.47,0,1.27),(.51,.21,1.04),(.52,0,.84)],.031,'Ice',4)
    post(0,0,[(1.93,.61),(2.17,.88),(2.37,.91),(2.48,.74)],'Copper',12)
    post(0,0,[(2.44,.68),(2.52,.71)],'Ember',12)
    # The six iron teeth wrap over the copper bowl.
    for j in range(6):
        with place(0,0,0,j*tau/6):
            kit.mesh.lathe([(.76,0,2.14,.11,.14),(.91,0,2.49,.117,.24),
                            (.881,0,2.76,.09,.158),(.691,0,3.027,.023,.02)],kit.colors['Iron'],5)
            pole([(.92,0,2.49),(1.068,0,2.49)],.096,'Gold',4)


def tongues():
    for i in range(6):
        with place(0,0,0,i*tau/6):
            h=1+.29*sin(i*1.72)
            kit.mesh.lathe([(.31,0,0,.31,.25),(.4,0,.29,.26,.24),(.22,.13,.61*h,.18,.16),
                            (.46,.16,h,.016,.018)],kit.colors['Ember' if i%2 else 'Lamp'],7)
    kit.mesh.lathe([(0,0,0,.36,.42),(.14,.08,.56,.31,.25),(-.13,0,1.01,.19,.16),
                    (.14,.06,1.61,.014,.017)],kit.colors['White'],8)


def pylon():
    # Dual neon power feeds, insulated bushings and a suspended hologram hub.
    plate(0,0,0,1.56,1.82,.29,.26,'Lead')
    plate(0,0,.27,1.31,1.51,.31,.16,'Iron')
    for s in (-1,1):
        box(.39*s,0,.49,.36,.37,3.84,'Iron',.071)
        box(.39*s,-.193,.71,.084,.085,3.18,'Rose' if s>0 else 'Ice')
        for h in (1,1.41,3.81):
            box(.4*s,0,h,.53,.49,.16,'Silver',.042)
    plate(0,0,4.23,1.37,.74,.3,.11,'Lead')
    post(0,0,[(4.51,.29),(4.77,.27),(5.4,.15)],'Iron',8)
    post(0,0,[(5.32,.21),(5.67,.154)],'Rose',8)


def prism():
    for j in range(3):
        with place(0,0,0,tau*j/3):
            plate(0,-.55,-1.46,2.03,.22,2.93,.081,'Soot')
            for x in (-.87,.87):
                box(x,-.683,-1.33,.072,.062,2.66,'Rose')
            for t in (-.61,.06,.73):
                pole([(-.59,-.727,t-.21),(0,-.727,t+.17),(.59,-.727,t-.21)],.092,'Ice',6)
            for h in (-1.37,1.37):
                box(0,-.696,h,1.54,.063,.071,'Silver')
            # Raised LED ladders on the turning drum, separated by dark fins.
            for s in (-1,1):
                box(s*.77,-.659,1.404,.231,.306,.32,'Iron',.052)
                for i in range(2):
                    box(s*.77,-.83,1.465+i*.113,.159,.05,.058,'Ice')
            pole([(-.72,-.61,-1.43),(0,-.41,-1.74),(.72,-.61,-1.43)],.062,'Gold',4)


def engine():
    # Foot extends through the cooling pond. The two slide bars guide the ram.
    post(0,0,[(-2.89,1.09),(-.21,1.06),(.17,.91),(.23,.74)],'Iron',12)
    for h,r in ((.25,.84),(.62,.87),(2.31,.91),(2.69,.83)):
        post(0,0,[(h,r),(h+.134,r)],'Brass',12)
    post(0,0,[(.36,.77),(2.7,.76)],'Aqua',16)
    for j in range(10):
        with place(0,0,0,tau*j/10):
            post(.766,0,[(.81,.063),(2.19,.062)],'Lamp',5)
    for s in (-1,1):
        post(.611*s,0,[(2.81,.099),(4.65,.094)],'Silver',8)
        pole([(.68*s,0,.51),(1.06*s,0,.51),(1.06*s,0,2.07),
              (1.45*s,0,2.48),(1.45*s,0,4.24),(.76*s,0,4.61)],.147,'Copper',8)
    plate(0,0,4.55,1.81,.86,.27,.12,'Iron')
    for j in range(5):
        box(0,0,4.84+.13*j,1.36-.16*j,.61,.087,'Brass',.026)
    # Enamel pressure gauge and twin relief valves above the cylinder.
    for y,r,t,m in ((-.59,.49,.282,'Brass'),(-.86,.405,.055,'Pearl')):
        disk(0,y,1.49,r,t,m,12)
    pole([(0,-.925,1.49),(.203,-.925,1.716)],.042,'Scarlet',4)
    for s in (-1,1):
        post(s*.431,0,[(4.84,.177),(5.43,.123),(5.56,.214),(5.65,.205)],'Copper',7)
        post(s*.431,0,[(5.636,.149),(5.663,.147)],'Soot',6)


def ram():
    post(0,0,[(-1.49,.21),(-.12,.21),(.02,.31)],'Silver',10)
    plate(0,0,-.13,1.57,.79,.34,.12,'Copper')
    for s in (-1,1):
        disk(0,.43*s+.076,.04,.233,.152,'Brass',12)
        disk(0,.51*s+.04,.04,.134,.08,'Iron',8)


def stalk():
    pole([(0,0,-.18),(.18,.07,.45),(-.28,0,1.61),(-.21,0,2.19),(0,0,2.88)],.127,'Sage',8)
    for j in range(6):
        h=.53+j*.257
        a=j*2.39
        with place(.1-.06*j,0,h,a):
            kit.mesh.lathe([(0,0,0,.12,.099),(.39,0,.41,.42,.29),
                            (.88,0,.62,.22,.21),(1.04,0,.86,.025,.02)],
                           kit.colors['Sage' if j%2 else 'Aqua'],7)
    disk(0,.15,2.88,.279,.53,'Brass',10)
    post(0,0,[(-.19,.66),(.3,.57),(.41,.71),(.59,.65)],'Copper',10)
    post(0,0,[(.44,.72),(.57,.7)],'Pearl',10)


def petals():
    # Twisted enamel petals rather than a flat, painted pinwheel.
    for i in range(7):
        a=tau*i/7
        kit.mesh.loft([[(r*cos(a)-w*sin(a),depth,r*sin(a)+w*cos(a))
                        for w,depth in ((-b,d-.06),(b,d+.12),(b,d+.21),(-b,d+.04))]
                       for r,b,d in ((.1,.07,0),(.71,.34,-.14),(1.09,.34,-.026),(1.28,.14,.16))],
                      kit.colors[('Scarlet','Pearl','Pink')[i%3]])
    egg(0,0,0,.381,.295,.381,'Lamp')
    # A second, cupped layer catches light as the wind rose turns.
    for i in range(7):
        a=tau*(i+.5)/7
        kit.mesh.loft([[(r*cos(a)-w*sin(a),y+depth,r*sin(a)+w*cos(a))
                        for w,depth in ((-b,0),(0,-.092),(b,0),(0,.092))]
                       for r,b,y in ((.203,.107,-.17),(.457,.209,-.265),(.691,.051,-.32))],
                      kit.colors['Gold' if i%2 else 'Pearl'])


def fork():
    # Roof-mounted floodlight with a worm gear on the azimuth drive.
    plate(0,0,0,1.84,1.53,.39,.19,'Soot')
    post(0,0,[(.36,.71),(.56,.75),(.67,.59)],'Cobalt',12)
    for s in (-1,1):
        pole([(0,0,.61),(.93*s,0,.84),(.93*s,0,1.73)],.146,'Scarlet',8)
        pole([(s*.73,0,1.75),(s*1.12,0,1.75)],.231,'Gold',8)


def spotlight():
    for y,r,t,m in ((1.21,.43,.25,'Soot'),(.98,.61,1.36,'Cobalt'),(.61,.69,.13,'Soot'),
                    (.06,.68,.11,'Gold'),(-.25,.75,.49,'Soot'),(-.63,.8,.18,'Gold'),
                    (-.82,.68,.07,'Ice'),(-.891,.46,.03,'White')):
        disk(0,y,0,r,t,m,16)
    for j in range(6):
        a=tau*j/6
        pole([(.6*cos(a),.96,.6*sin(a)),(.6*cos(a),.13,.6*sin(a))],.056,'Silver',5)
    # Four individually hinged barn doors outside the search cone.
    for j in range(4):
        a=tau*j/4
        kit.mesh.loft([[(r*cos(a)-w*sin(a),d,r*sin(a)+w*cos(a))
                        for w,d in ((-b,y),(b,y),(b,y+.079),(-b,y+.079))]
                       for r,b,y in ((.71,.32,-.79),(.95,.587,-1.116),(1.16,.50,-1.29))],
                      kit.colors['Cobalt'])
        pole([(.77*cos(a)-w*sin(a),-.84,.77*sin(a)+w*cos(a))
              for w in (-.39,.39)],.077,'Gold',6)


def export_parts():
    kit.reset_scene()
    kit.colors={}
    for name,color in colors.items():
        life.towns.pigment(name,color)
    finishes=[kit.paint('Housing',(1,1,1),.065,.61),kit.paint('Inlay',(1,1,1),.69,.28),
              kit.paint('Radiant',(1,1,1),0,.37,.77)]
    parts=[]
    total=0
    for model in (bracket,chochin,meridian,orrery,millrace,paddles,pyre,tongues,
                  pylon,prism,engine,ram,stalk,petals,fork,spotlight):
        kit.mesh=kit.Sculpture()
        model()
        obj=kit.mesh.object(model.__name__)
        kit.finish_surface(obj,reach=.47)
        data=obj.data
        channel=data.color_attributes['Baked cavity']
        response=data.uv_layers.active
        response.name='Roughness and metalness'
        for target in finishes:
            data.materials.append(target)
        for poly in data.polygons:
            if poly.area<1e-8:
                raise ValueError(f'{obj.name}: collapsed face {poly.index}')
            src=data.materials[poly.material_index]
            lit=src.name in luminous
            rough,metal=life.finish(model,src.name)
            if src.name in ('Brass','Silver','Bronze'):
                rough,metal={'Brass':(.28,.65),'Silver':(.21,.76),'Bronze':(.44,.55)}[src.name]
            if lit:rough,metal=.28,0
            if src.name=='Sage':rough,metal=.65,0
            for j in poly.loop_indices:
                response.data[j].uv=(rough,1-metal)
                scale=1 if lit else channel.data[j].color[0]
                channel.data[j].color=(*(scale*c for c in src.diffuse_color[:3]),1)
            poly.material_index=data.materials.find(finishes[2 if lit else int(src.name in alloy)].name)
        data.calc_loop_triangles()
        total+=len(data.loop_triangles)
        parts.append(obj)
        print(f'ANCHOR {obj.name} {len(data.loop_triangles)}')
    if total>=12000:
        raise ValueError(f'Budget exceeded: {total}')
    folder=kit.MODELS/'scenery'
    life.export('court-beacons',parts,folder)
    for i,part in enumerate(parts):
        part.location.x=5*(i%4)
        part.location.y=6*(i//4)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'court-beacons.blend'),compress=True)
    print(f'ASSET court-beacons: {total} triangles')


if __name__=='__main__':
    export_parts()
