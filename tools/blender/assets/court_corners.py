"""Cantilevered lights for the eight outside mitres of the quay library.

Built by court-foundations.py. Local X runs along the bevel, +Y faces
out to sea, Z=0 is the plane of the puzzle. A 45-degree installation
puts the inner end of the bracket directly on the corner pier.
"""
from importlib import import_module
from math import cos, sin, tau, pi

lamps=import_module('court-beacons')
kit=lamps.kit
place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
plate=lamps.plate

# Material at the root and collar.
finishes={
    'japan':('Cinnabar','Brass'), 'greece':('Ivory','Gold'),
    'rome':('Bronze','Brass'), 'nordic':('Oak','Silver'),
    'cyber':('Onyx','Lead'), 'steam':('Pine','Brass'),
    'springs':('Delft','Cream'), 'ink':('Indigo','Gold')
}


def landing(name,band):
    # Turn back from the diagonal to the axis of the course. The stone
    # pier projects from the 23.8 m sea wall. Its cap bridges the parapet
    # and seats the moving orrery or the fire basket, clear of the lamp.
    stone='Ivory' if name=='greece' else 'Lead'
    trim='Delft' if name=='greece' else 'Pine'
    with place(-3.49/2**.5,-.83/2**.5,0,pi/4):
        plate(0,-.386,-6.966,1.756,1.936,2.088,.424,stone)
        plate(0,-.309,-4.918,1.849,2.12,.285,.404,trim)
        plate(0,-.212,-4.666,1.894,2.248,.569,.457,stone)
        plate(0,-.214,-4.166,1.943,2.258,.145,.43,band)
        plate(0,-.214,-4.037,2.0,2.315,.257,.448,stone)
        for i in (-1,0,1):
            box(i*.414,.603,-6.819,.162,.09,1.802,trim,.021)
            box(i*.414,.672,-5.476,.094,.035,.43,band)


def bracket(name):
    body,band=finishes[name]
    if name in ('greece','nordic'):
        landing(name,band)
    # Two shaped cheeks carry the shelf. The rebate at their heel
    # fits over the vertical moulding between the upper and lower ledge.
    for sign in (-1,1):
        x=sign*.391
        rings=[(x,-1.34,-2.945,.29,.45),(x,-1.23,-2.57,.29,.67),
               (x,-.73,-1.64,.29,1.52),(x,-.616,-1.41,.344,1.798)]
        kit.mesh.loft([[(u+a*w/2,v+b*d/2,h) for a,b in
                        ((-1,-1),(1,-1),(1,1),(-1,1))]
                       for u,v,h,w,d in rings],kit.colors[body])
        pole([(x,-1.14,-2.86),(x,-.888,-2.57),(x,.06,-1.635),(x,.28,-1.4)],.064,band,6)
    plate(0,-.441,-1.429,1.52,2.214,.235,.392,body)
    plate(0,-.358,-1.215,1.61,2.09,.102,.434,band)
    post(0,0,[(-1.125,.693),(-.98,.666),(-.799,.488),(-.677,.525)],body,8)
    post(0,0,[(-.814,.556),(-.746,.567)],band,8)


def japan():
    # A yukimi lantern. The four hips lift at the tips of the tiled roof.
    plate(0,0,-.705,1.23,1.23,.177,.169,'Cinnabar')
    box(0,0,-.53,.81,.81,.662,'Paper')
    for i in range(4):
        with place(0,0,0,pi*i/2):
            box(.41,.41,-.575,.107,.107,.762,'Wood')
            for x in (-.166,.166):
                box(x,.419,-.544,.039,.037,.692,'Cinnabar')
            box(0,.438,-.163,.812,.049,.043,'Wood')
    def tier(w,h,curve):
        return [(w*cos(i*pi/4)*f,w*sin(i*pi/4)*f,h+curve*(i%2))
                for i in range(8) for f in [1.4142 if i%2 else 1.]]
    kit.mesh.loft([tier(.52,.079,.0),tier(.804,.174,.198),tier(.798,.239,.201),
                   tier(.424,.392,.052),tier(.136,.699,.0)],kit.colors['Iron'],
                  [kit.colors[c] for c in ('Cinnabar','Gold','Iron','Iron')])
    for i in range(4):
        with place(0,0,0,pi*i/2):
            pole([(.803,.803,.446),(.423,.423,.46),(.112,.112,.689)],.041,'Lead',5)
    post(0,0,[(.669,.138),(.76,.19),(.867,.146),(.998,.029)],'Gold',8)


def greece():
    # A gilded palmette. Leaf sections swell from a narrow folded foot.
    post(0,0,[(-.704,.57),(-.552,.638),(-.469,.584),(-.33,.704)],'Delft',12)
    post(0,0,[(-.384,.721),(-.29,.733)],'Gold',12)
    post(0,0,[(-.302,.48),(-.129,.49),(.146,.343),(.373,.102)],'Lamp',12)
    for i in range(9):
        with place(0,0,0,i*tau/9):
            def leaf(z,y,w,d):
                return [(0,y-d,z),(w,y,z),(0,y+d,z),(-w,y,z)]
            kit.mesh.loft([leaf(-.42,.39,.092,.055),leaf(-.06,.512,.181,.105),
                           leaf(.199,.598,.132,.071),leaf(.42,.738,.017,.02)],
                          kit.colors['Gold'],[kit.colors[c] for c in ('Bronze','Brass','Gold')])
            pole([(0,.519,-.27),(0,.62,-.064),(0,.683,.213)],.023,'Ivory',5)


def rome():
    # Pierced bronze brazier and three curling tongues above its coals.
    post(0,0,[(-.708,.553),(-.603,.567),(-.48,.29),(-.363,.481),
              (-.175,.731),(-.011,.743)],'Bronze',12)
    for z,r in ((-.56,.488),(-.175,.765),(-.026,.793)):
        post(0,0,[(z,r),(z+.066,r)],'Gold',12)
    for i in range(12):
        with place(0,0,0,tau*i/12):
            pole([(0,.39,-.469),(0,.703,-.192)],.05,'Brass',5)
    post(0,0,[(-.013,.694),(.099,.581),(.161,.338)],'Ember',12)
    for i in range(3):
        with place(0,0,.071,i*tau/3,[1,.783,.66][i]):
            kit.mesh.lathe([(x,y,h,r,r*.79) for x,y,h,r in
                            [(-.08,.242,0,.204),(.04,.319,.195,.247),(.152,.299,.389,.15),
                             (.105,.156,.54,.083),(-.054,.191,.817,.009)]],kit.colors['Ember' if i else 'Honey'],8)


def nordic():
    # Blue storm glass held between the two returning ends of a carved keel.
    post(0,0,[(-.702,.56),(-.53,.614),(-.419,.488)],'Iron',10)
    post(0,0,[(-.458,.294),(-.116,.467),(.236,.374),(.58,.142)],'Ice',8)
    for h,r in ((-.386,.394),(-.136,.473),(.301,.356)):
        post(0,0,[(h,r),(h+.051,r)],'Silver',8)
    for sign in (-1,1):
        points=[(.23,-.549,.177),(.627,-.235,.187),(.794,.122,.14),
                (.779,.476,.114),(.608,.678,.092),(.466,.657,.079),(.437,.52,.027)]
        kit.mesh.lathe([(sign*x,0,h,r,.156) for x,h,r in points],kit.colors['Oak'],8)
        for side in (-1,1):
            pole([(sign*x,.157*side,h) for x,h,r in points[:-1]],.03,'Gold',5)
    post(0,0,[(.457,.267),(.571,.323),(.748,.089)],'Iron',8)


def cyber():
    # A stack of recessed neon fins, strip light and safety rails.
    plate(0,0,-.714,1.26,1.22,.328,.277,'Onyx')
    plate(0,0,-.424,1.287,1.213,.072,.264,'Rose')
    for i in range(3):
        z=-.363+i*.317
        plate(0,0,z,1.29-.13*i,1.19-.11*i,.209,.242,'Indigo')
        plate(0,0,z+.197,1.074-.116*i,.986-.118*i,.126,.19,'Rose' if i!=1 else 'Ice')
    plate(0,0,.567,.871,.827,.155,.227,'Onyx')
    for s in (-1,1):
        for y in (-.248,.248):
            pole([(s*.642,y,-.643),(s*.703,y,-.141),(s*.523,y,.517),(s*.359,y,.691)],.063,'Lead',6)
        pole([(0,s*.341,.727),(s*.29,0,.727),(0,-s*.341,.727)],.04,'Ice',5)


def steam():
    # Double return pipes, riveted flanges and a slotted pressure cap.
    post(0,0,[(-.74,.61),(-.49,.663),(-.364,.468)],'Copper',12)
    post(0,0,[(-.403,.446),(.262,.448)],'Honey',12)
    post(0,0,[(.19,.539),(.318,.617),(.474,.564),(.578,.294)],'Copper',12)
    for h in (-.461,.206):
        post(0,0,[(h,.653),(h+.085,.654)],'Brass',12)
    for sign in (-1,1):
        pole([(sign*.434,0,.424),(sign*.712,0,.433),(sign*.862,0,.231),
              (sign*.86,0,-.331),(sign*.62,0,-.612),(sign*.49,0,-.653)],.106,'Copper',8)
        post(sign*.862,0,[(-.213,.152),(-.085,.152)],'Brass',8)
    for i in range(8):
        with place(0,0,0,tau*i/8):
            box(0,.468,-.391,.097,.097,.633,'Bronze')
            post(0,.576,[(.289,.068),(.361,.067)],'Iron',6)
    post(0,0,[(.54,.315),(.625,.356),(.684,.29)],'Pine',10)
    for i in range(-1,2):
        box(i*.109,0,.68,.069,.389,.023,'Lamp')


def springs():
    # Enamel flower on a real helical spring. The lobes wrap around a pearl.
    post(0,0,[(-.709,.6),(-.588,.664),(-.46,.63),(-.384,.451)],'Cherry',12)
    post(0,0,[(-.392,.214),(.343,.215)],'Aqua',10)
    pole([(.373*cos(tau*i/11),.373*sin(tau*i/11),-.399+.026*i) for i in range(30)],.073,'Gold',6)
    for i in range(7):
        with place(0,0,0,tau*i/7):
            kit.mesh.lathe([(0,y,h,w,d) for y,h,w,d in
                           [(.416,.075,.09,.08),(.528,.215,.223,.275),
                            (.643,.405,.293,.255),(.714,.578,.163,.125),
                            (.772,.622,.036,.035)]],kit.colors['Cream' if i%2 else 'Cherry'],8)
    post(0,0,[(.184,.352),(.45,.463),(.652,.341),(.78,.172),(.804,.047)],'Lamp',12)


def ink():
    # Deco wings and a faceted radio lamp with hand-drawn black keylines.
    plate(0,0,-.739,1.351,1.087,.317,.183,'Onyx')
    plate(0,0,-.452,1.396,1.212,.119,.162,'Gold')
    for s in (-1,1):
        for j in range(3):
            x=s*(.476+.181*j)
            h=1.052-.253*j
            box(x,0,-.409,.198,.636+j*.074,h,'Onyx',.044)
            box(x,0,-.329,.09,.694+j*.074,h-.194,'Cherry')
            box(x,0,h-.422,.171,.57,.062,'Gold')
    post(0,0,[(-.362,.397),(.529,.401),(.708,.254)],'Azure',8)
    for i in range(4):
        with place(0,0,0,tau*i/4):
            box(0,.385,-.347,.059,.067,.948,'Indigo')
    post(0,0,[(.593,.399),(.725,.297),(.91,.068)],'Onyx',8)
    post(0,0,[(.667,.361),(.738,.309)],'Gold',8)


def build(name,finish):
    models=(japan,greece,rome,nordic,cyber,steam,springs,ink)
    model=next(fn for fn in models if fn.__name__==name)
    kit.mesh=kit.Sculpture()
    bracket(name)
    model()
    obj=kit.mesh.object('Crown_'+name)
    kit.finish_surface(obj,reach=.287)
    data=obj.data
    data.materials.append(finish)
    cavity=data.color_attributes['Baked cavity']
    response=data.uv_layers.active
    response.name='Roughness and metalness'
    control=data.uv_layers.new(name='Illuminant and flame tip')
    for face in data.polygons:
        if face.area<1e-8:raise ValueError(f'{name}: degenerate face {face.index}')
        src=data.materials[face.material_index]
        rough,metal=lamps.life.finish(model,src.name)
        if src.name in lamps.alloy:rough,metal=.324,.593
        if src.name in ('Ivory','Oak','Wood'):rough,metal=.74,.012
        lit=src.name in ('Ember','Paper','Lamp','Ice','Honey','Rose','Azure')
        for index in face.loop_indices:
            vertex=data.vertices[data.loops[index].vertex_index]
            tint=cavity.data[index]
            power=1 if lit else tint.color[0]
            tint.color=(*(power*c for c in src.diffuse_color[:3]),1)
            response.data[index].uv=(rough,1-metal)
            tip=max(0,vertex.co.z-.22) if lit and name=='rome' else 0
            control.data[index].uv=(float(lit),1-tip)
        face.material_index=data.materials.find(finish.name)
    data.calc_loop_triangles()
    total=len(data.loop_triangles)
    if total>1800:raise ValueError(f'{name}: {total} triangles')
    print(f'CROWN {name} {total}',flush=True)
    return obj
