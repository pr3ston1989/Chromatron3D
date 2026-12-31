"""Bearing walls between the laser deck and each quay, one bay assembly per shore.

blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-foundations.py
The local Y axis faces the player. The back keys into the plinth. The bottom
shares the district's 8.30 m course. Instance a quarter-turn around each side.
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
lamps=import_module('court-beacons')
import court_corners
import court_entries
kit=lamps.kit
place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
disk=lamps.disk
colors={**lamps.colors,'Ivory':'dbc594','Onyx':'121328','Cinnabar':'a12b20',
        'Pine':'254348','Indigo':'272763','Oak':'8a4c26','Cream':'faeacb',
        'Delft':'195191','Cherry':'dc3241','Dark':'30233a','Card':'5094bc',
        'Paper':'ffc26a','Honey':'ffad21','Azure':'97f9ff','Teal':'8ffdd6'}
shine={'Paper','Honey','Azure','Teal','Rose','Ice','Lamp'}

# These are mechanical joints in the wall plane. Preserve their local
# centres on the actual vertices so moving a bay in Blender needs no JS edit.
hinges={}
def axle(start,x,z):
    for i in range(start,len(kit.mesh.vertices)):
        hinges[i]=(x,z)


def relief(outline,y,depth,mat):
    kit.mesh.loft([[(x,v,z) for x,z in outline] for v in (y-depth,y)],kit.colors[mat])


def bead(x,z,rx,rz,r,mat,count=14,y=.292):
    # A chased metal rim, with its seam at the foot of the medallion.
    path=[(x+rx*sin(tau*i/count),y,z-rz*cos(tau*i/count)) for i in range(count+1)]
    pole(path,r,mat,5)


def frame(body,line,rail):
    # Full depth at the shoulders. The stepped sole bears on the stone ledge.
    box(0,-.22,.052,18.42,.61,2.38,body,.064)
    box(0,-.16,0,18.59,.78,.203,rail,.044)
    box(0,.177,.198,18.53,.129,.065,line,.016)
    box(0,-.123,2.242,18.55,.694,.204,rail,.047)
    box(0,.195,2.165,18.48,.095,.075,line,.016)
    # One mitred pier finishes the right end. On installation its return
    # meets the left jamb of the next wall, leaving the stair lights clear.
    with place(9.883,-.522,0):
        plate=lamps.plate
        plate(0,0,0,1.396,1.396,.246,.312,rail)
        plate(0,0,.244,1.31,1.31,.119,.292,line)
        plate(0,0,.355,1.229,1.229,1.691,.293,body)
        plate(0,0,2.019,1.297,1.297,.113,.28,line)
        plate(0,0,2.123,1.368,1.368,.334,.291,rail)
        with place(0,0,0,-pi/4):
            box(0,.636,.314,.349,.115,1.732,rail,.028)
            box(0,.713,.817,.102,.049,.79,line,.018)


def jamb(x,stone,trim):
    box(x,.09,.221,.38,.384,1.98,stone,.033)
    for z in (.232,1.956):
        box(x,.159,z,.566,.384,.199,trim,.026)
        box(x,.16,z+.072,.602,.413,.041,stone)


# Two centre bays open onto the stairs. Keep the four populated bays and
# the posts at each side of the door. The Roman arcade has a shorter pitch.
bays=(0,1,4,5)
posts=(-3,-2,-1,1,2,3)


def japan():
    # Shoji screens, paired lattice muntins and a gilded rising sun.
    frame('Dark','Brass','Cinnabar')
    for i in posts:
        x=i*3
        jamb(x,'Cinnabar','Bronze')
        disk(x,.324,1.22,.112,.12,'Brass',8)
    for i in bays:
        x=3*i-7.5
        box(x,.085,.51,2.39,.093,1.427,'Paper')
        for k in range(-2,3):
            box(x+k*.44,.149,.49,.068,.056,1.47,'Wood')
        for z in (.473,1.262,1.892):
            box(x,.18,z,2.55,.069,.076,'Cinnabar')
        box(x,.131,.34,2.52,.23,.144,'Wood')
        for s in (-1,1):
            relief([(x+1.306*s,2.2),(x+.65*s,2.2),(x+1.306*s,1.654)],.265,.129,'Cinnabar')
        disk(x,.25,1.27,.407,.085,'Scarlet',12)
        bead(x,1.27,.39,.39,.052,'Brass',12,.24)
        relief([(x-.235,1.29),(x,1.553),(x+.235,1.29),(x,.987)],.287,.051,'Gold')


def greece():
    # Six metopes, meander frieze over a colonnade, flared capitals.
    frame('Delft','Gold','Ivory')
    for j in posts:
        x=j*3
        post(x,.106,[(.216,.36),(.407,.33),(.462,.244),(1.72,.195),
                        (1.87,.309),(1.96,.325)],'Cream',10)
        box(x,.124,1.937,.79,.576,.227,'Ivory',.061)
        post(x,.106,[(1.654,.221),(1.727,.226)],'Gold',10)
    for j in bays:
        x=j*3-7.5
        for s in (-1,1):
            box(x+s*.887,.158,.33,.109,.15,1.27,'Ivory',.018)
            box(x+s*.685,.174,1.46,.425,.113,.139,'Ivory')
            box(x+s*.511,.172,1.17,.102,.107,.301,'Ivory')
        box(x,.159,1.811,2.67,.126,.118,'Cream')
        disk(x,.2,1.03,.375,.104,'Brass',12)
        start=len(kit.mesh.vertices)
        for k in range(8):
            a=k*pi/4
            def tip(r,angle):
                return (x+cos(angle)*r,1.03+sin(angle)*r)
            relief([tip(.236,a-.25),tip(.626,a),tip(.236,a+.25)],.264,.078,'Gold')
        axle(start,x,1.03)
        disk(x,.292,1.03,.21,.103,'Azure',10)


def rome():
    # Recessed arcades. Each brick closes against a voussoir or keystone.
    frame('Wood','Gold','Bronze')
    for i in (-4,-3,-2,-1,1,2,3,4):
        x=i*2.235
        jamb(x,'Ivory','Copper')
        box(x,.295,.46,.165,.099,.96,'Cinnabar')
    for j in (0,1,2,5,6,7):
        x=(j-3.5)*2.235
        for k in range(9):
            def arch(r,t):
                return (x+r*cos(t),1.04+r*sin(t))
            a,b=(k+.013)*pi/9,(k+.987)*pi/9
            r=.712 if k!=4 else .638
            relief([arch(r,a),arch(1.065,a),arch(1.065,b),arch(r,b)],
                   .289 if k!=4 else .374,.18,'Ivory' if k!=4 else 'Gold')
        for side in (-1,1):
            box(x+.813*side,.167,.236,.214,.245,.808,'Ivory')
            box(x+.799*side,.2,.972,.402,.262,.111,'Gold')
        box(x,.119,.296,1.37,.078,.164,'Aqua')
        box(x,.17,.323,1.19,.048,.052,'Teal')
        start=len(kit.mesh.vertices)
        pole([(x,.14,1.73),(x,.14,1.252)],.033,'Bronze',5)
        post(x,.154,[(.842,.08),(.997,.18),(1.209,.151),(1.303,.042)],'Honey',6)
        axle(start,x,1.73)


def nordic():
    # A shield wall over clinker planks. Gold bands lock the posts to the sill.
    frame('Pine','Brass','Oak')
    for i in range(5):
        box(0,.09,.29+i*.37,18.11,.104,.325,'Wood' if i%2 else 'Oak',.026)
    for i in posts:
        x=i*3
        jamb(x,'Iron','Bronze')
        for side in (-1,1):
            if abs(x+side)>9:continue
            pole([(x+side*.08,.232,.36),(x+side*.37,.232,1.04),
                  (x+side*1.17,.232,2.09)],.101,'Pine',5)
    for i in bays:
        x=i*3-7.5
        disk(x,.295,1.225,.832,.172,'Cinnabar' if i%2 else 'Delft',16)
        bead(x,1.225,.791,.791,.073,'Brass',16,.298)
        for a in range(4):
            def cross(u,v):
                return x+u*cos(a*pi/2)-v*sin(a*pi/2),1.225+v*cos(a*pi/2)+u*sin(a*pi/2)
            relief([cross(.12,-.104),cross(.628,-.219),cross(.686,.082),cross(.12,.104)],
                   .344,.068,'Ivory')
        disk(x,.429,1.225,.246,.115,'Iron',10)
        disk(x,.459,1.225,.144,.123,'Ice',8)


def cyber():
    # Vent slats draw across each heat exchanger towards the lit central bus.
    frame('Onyx','Ice','Indigo')
    for i in posts:
        x=i*3
        relief([(x-.217,.247),(x-.286,1.66),(x-.185,2.18),(x+.21,2.18),
                (x+.285,.69),(x+.198,.247)],.417,.376,'Lead')
        box(x,.425,.812,.126,.038,1.014,'Ice')
    for i in bays:
        x=3*i-7.5
        for k in range(7):
            a=x-1.159+k*.303
            relief([(a,.647),(a+.198,.647),(a+.538,1.782),(a+.338,1.782)],
                   .26,.175,'Indigo' if k%2 else 'Lead')
        for s in (-1,1):
            box(x+s*.614,.193,1.923,.983,.087,.103,'Rose' if i%3 else 'Azure')
            box(x+s*.67,.192,.423,.692,.083,.061,'Glass')


def steam():
    # Insulated mains pass underneath riveted collars and pressure windows.
    frame('Pine','Brass','Wood')
    for z in (.645,1.715):
        pole([(-9.18,.162,z),(9.18,.162,z)],.178,'Copper',10)
        for j in posts:
            x=j*3
            pole([(x-.154,.162,z),(x+.154,.162,z)],.246,'Brass',10)
    for i in bays:
        x=i*3-7.5
        disk(x,.254,1.171,.785,.21,'Iron',14)
        disk(x,.312,1.171,.54,.161,'Aqua',14)
        bead(x,1.171,.584,.584,.091,'Gold',14,.334)
        for s in (-1,1):
            disk(x+s*.711,.362,1.171,.073,.135,'Brass',6)
        start=len(kit.mesh.vertices)
        pole([(x,.36,1.171),(x+.392*cos(i),.36,1.171+.392*sin(i))],.049,'Lamp',5)
        axle(start,x,1.171)
        disk(x,.413,1.171,.131,.109,'Copper',8)


def springs():
    # Stems rooted at the pipe joints, cream five-lobed flowers at the span.
    frame('Aqua','Honey','Delft')
    for j in posts:
        x=j*3
        post(x,.102,[(.225,.263),(1.855,.268),(1.86,.36),(2.168,.361)],'Sage',10)
        post(x,.102,[(.415,.307),(.554,.307)],'Brass',10)
    for j in bays:
        x=j*3-7.5
        for side in (-1,1):
            relief([(x+side*.364,.434),(x+side*.87,.452),(x+side*1.102,.854),
                    (x+.71*side,.797)],.208,.112,'Sage')
        start=len(kit.mesh.vertices)
        for k in range(5):
            a=k*tau/5
            disk(x+.395*sin(a),.265,1.302+.395*cos(a),.281,.148,
                 'Cream' if j%2 else 'Cherry',9)
        axle(start,x,1.302)
        disk(x,.398,1.302,.342,.18,'Gold',12)
        disk(x,.431,1.302,.175,.1,'Honey',10)


def ink():
    # A radio lightning emblem with offset black keylines and screen-print rays.
    frame('Indigo','Gold','Onyx')
    for i in bays:
        x=i*3-7.5
        for k in range(3):
            box(x,.137,.711+k*.524,2.603,.095,.108,'Card')
        disk(x,.23,1.213,.923,.094,'Onyx',10)
        disk(x,.258,1.213,.783,.123,'Cherry',10)
        points=[(-.144,1.976),(.487,1.976),(.034,1.35),(.515,1.35),
                (-.354,.414),(-.084,1.089),(-.594,1.089)]
        for offset,depth,mat in ((.1,.301,'Onyx'),(0,.362,'Gold')):
            relief([(x+u+offset,v-offset) for u,v in points],depth,.06,mat)
    for j in posts:
        x=j*3
        box(x,.15,.23,.284,.39,1.94,'Onyx')
        for k in range(3):
            box(x,.367,.729+k*.406,.148,.106,.161,'Azure')


def export():
    kit.reset_scene()
    kit.colors={}
    for name,color in colors.items():
        lamps.life.towns.pigment(name,color)
    finishes=[kit.paint('Housing',(1,1,1),.072,.62),kit.paint('Inlay',(1,1,1),.62,.29),
              kit.paint('Radiant',(1,1,1),0,.41,.81)]
    parts=[]
    models=(japan,greece,rome,nordic,cyber,steam,springs,ink)
    for builder in models:
        kit.mesh=kit.Sculpture()
        hinges.clear()
        builder()
        obj=kit.mesh.object('Sill_'+builder.__name__)
        kit.finish_surface(obj,reach=.38)
        data=obj.data
        channel=data.color_attributes['Baked cavity']
        if hinges:
            pivots=data.uv_layers.new(name='Local axle')
            for corner in data.loops:
                # Blender converts V to 1-V on glTF export.
                x,z=hinges.get(corner.vertex_index,(0,0))
                pivots.data[corner.index].uv=(x,1-z)
        for target in finishes:
            data.materials.append(target)
        for poly in data.polygons:
            if poly.area<1e-8:
                raise ValueError(f'{obj.name}: collapsed face {poly.index}')
            src=data.materials[poly.material_index]
            lit=src.name in shine
            for j in poly.loop_indices:
                scale=1 if lit else channel.data[j].color[0]
                channel.data[j].color=(*(scale*c for c in src.diffuse_color[:3]),1)
            poly.material_index=data.materials.find(finishes[2 if lit else int(src.name in lamps.alloy)].name)
        data.calc_loop_triangles()
        count=len(data.loop_triangles)
        print(f'COURSE {obj.name} {count}')
        if count>4800:raise ValueError('Bearing wall too dense')
        parts.append(obj)
    finish=kit.paint('Corner',(1,1,1),.124,.58)
    parts.extend(court_corners.build(builder.__name__,finish) for builder in models)
    parts.extend(court_entries.entries(kit.paint('Entry',(1,1,1),.124,.58)))
    folder=kit.MODELS/'scenery'
    lamps.life.export('court-foundations',parts,folder)
    for i,part in enumerate(parts):
        part.location.y=(i%len(models))*3
        if i>=2*len(models):
            part.location.x=-13
        elif i>=len(models):
            part.location.x=12
            part.location.z=3.7
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'court-foundations.blend'),compress=True)


if __name__=='__main__':
    export()
