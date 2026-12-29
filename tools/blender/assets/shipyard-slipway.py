"""West fitting-out bay. Blender +Y runs aft, toward the freight terminal."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import MODELS, Sculpture, plate, render, reset_scene
from tools.style import export
from blender_sculpt import paint


def build():
    reset_scene()
    bed, ship, gate = Sculpture(), Sculpture(), Sculpture()
    dark = paint("Slipway recess", (.014,.024,.044), .32,.63)
    blue = paint("Slipway body", (.045,.077,.135), .45,.46)
    steel = paint("Slipway bevel", (.185,.253,.34), .58,.42)
    gold = paint("Rescue orange", (.86,.225,.037), .26,.41)
    amber = paint("Lane lights", (.99,.38,.064), .15,.36,1.8)
    ice = paint("Inspection lamps", (.065,.70,.99), .12,.25,2.4)
    pearl = paint("Shuttle body", (.65,.73,.77), .27,.33)
    glass = paint("Shuttle canopy", (.012,.092,.166), .54,.16,.13)
    cyan = paint("Canopy reflection", (.065,.28,.40), .44,.20)

    def pad(mesh, x, y, z, w, d, h, color, cap=None, cut=.18):
        c = min(cut, w*.65, d*.65)
        b = min(.085, c*.45, h*.44)
        plate(mesh, [(w,d,c,z), (w,d,c,z+h-b), (w-b,d-b,c*.85,z+h)],
              color, [color, cap or color], (x,y))

    def strip(mesh, a, b, r, color, n=5):
        mesh.cable([(*a,r), (*b,r)], color, n)

    # Recessed lift, segmented outboard walkways and twin tie-ins to the
    # station's lower chord. The links carry both a deck and a return line.
    plate(bed, [(2.33,4.52,.83,0), (3.22,5.01,.79,.38), (3.54,5.16,.71,.64),
                (3.54,5.16,.71,.98), (3.40,5.02,.64,1.09)],
          dark, [blue,dark,blue,steel])
    pad(bed,0,0,1.08,2.77,4.73,.07,dark,cut=.66)
    for side in (-1,1):
        y = 3.91*side
        pad(bed,4.66,y,.75,1.85,.85,.39,blue,steel,.26)
        pad(bed,4.89,y,1.12,1.40,.63,.055,dark)
        for i in range(10):
            x = 3.81+.235*i
            strip(bed,(x,y-.53,1.18),(x,y+.53,1.18),.053,steel,4)
        for edge in (-1,1):
            v = y+edge*.77
            strip(bed,(3.25,v,.56),(6.67,v,.96),.155,blue,6)
            strip(bed,(3.33,v,1.16),(6.53,v,1.16),.063,gold)
        pad(bed,6.20,y,.85,.48,.92,.59,blue,steel)
        strip(bed,(5.91,y-.41,1.45),(5.91,y+.41,1.45),.035,amber)
        x = 3.03*side
        for i in (-1,0,1):
            pad(bed,x,3.04*i,1.06,.53,1.49,.20,blue,cut=.29)
            pad(bed,x+.35*side,3.04*i,1.24,.105,1.08,.056,dark)
            strip(bed,(x+.35*side,3.04*i-.57,1.30),(x+.35*side,3.04*i+.57,1.30),.036,amber)
        strip(bed,(x,-4.18,1.31),(x,4.18,1.31),.105,steel,8)
        for end in (-1,1):
            pad(bed,x,4.32*end,1.26,.27,.15,.25,dark,gold)
            for i in range(3):
                v = end*(3.28+.32*i)
                strip(bed,(1.70*side,v,1.16),(2.14*side,v+.14*end,1.16),.069,gold,4)
        for i in (-1,0,1):
            v=2.86*i
            pad(bed,side*3.48,v,.39,.19,.57,.67,blue,steel)
            strip(bed,(side*3.675,v-.34,.80),(side*3.675,v+.34,.80),.042,amber)
        # A segmented circular registration mark around the belly cradle.
        for i in range(4):
            points=[]
            for j in range(6):
                a=tau*(i/8+.01+j*.020)
                points.append((side*2.39*sin(a),2.39*cos(a),1.157,.034))
            bed.cable(points,steel,4)
        # Drain covers along the nose recess, with ribs across the channel.
        pad(bed,side*1.35,-2.61,1.15,.28,.59,.041,blue)
        for i in range(5):
            v=-3.01+.20*i
            strip(bed,(side*1.17,v,1.195),(side*1.53,v,1.195),.034,steel,4)
        pad(bed,0,side*4.68,1.09,1.37,.19,.115,blue,steel)
        for i in (-1,0,1):
            strip(bed,(i*.69-.19,side*4.68,1.21),(i*.69+.19,side*4.68,1.21),.035,ice)

    # Three jacks land beneath the keel and the engines, clear of the tracks.
    for x,y in [(0,-2.14),(-1.04,1.57),(1.04,1.57)]:
        pad(bed,x,y,1.15,.42,.49,.15,blue,steel)
        strip(bed,(x,y,1.30),(x,y,1.69),.19,gold,8)
        pad(bed,x,y,1.63,.32,.38,.16,dark,steel)

    # Variable-section fuselage, wide chines and a wraparound inset canopy.
    # Each station is (longitudinal position, half beam, waterline, height).
    def shell(stations, color, bands, x=0, n=12):
        ship.loft([[(x+w*cos(tau*j/n),y,z+h*sin(tau*j/n)) for j in range(n)]
                   for y,w,z,h in stations], color, bands)

    shell([(-3.96,.14,1.86,.10),(-3.59,.41,1.90,.21),(-3.36,.49,1.92,.26),
           (-2.44,.68,2,.34),(-1.18,.88,2.11,.48),(.18,.93,2.13,.53),
           (1.42,.84,2.12,.48),(2.82,.66,2.08,.42),(3.10,.59,2.08,.36)],
          dark,[dark,gold,pearl,pearl,pearl,pearl,blue,steel])
    shell([(-2.87,.15,2.19,.052),(-2.09,.49,2.32,.34),(-1.21,.57,2.46,.47),
           (-1.12,.58,2.46,.47),(-.57,.54,2.49,.43),(-.45,.54,2.49,.42),
           (.74,.29,2.44,.22)],dark,[glass,glass,steel,glass,gold,pearl],n=16)
    # Rolled frame, level with the shoulder seals at both ends. The forward
    # hoop sits over the joint between the sloping and arched windshields.
    for y,w,z,h in [(-2.09,.49,2.32,.34),(-1.165,.58,2.46,.47)]:
        start = len(ship.vertices)
        for dy,offset in [(-.061,-.028),(-.017,.032),(.061,-.026)]:
            ship.vertices.extend(((w+offset)*cos(tau*j/16),y+dy,
                                  z+dy*.19+(h+offset)*sin(tau*j/16)) for j in range(9))
        for row,mat in enumerate((blue,steel)):
            for j in range(8):
                a = start+row*9+j
                ship.face((a,a+9,a+10,a+1),mat)
    for side in (-1,1):
        # Swept wings with contrasting leading edges, winglet and navigation light.
        def wing(stations, colors):
            ship.loft([[(x*side,y+t*d,z+v*h) for t,v in
                        ((0,0),(.21,1),(.85,.54),(1,0),(.75,-.53),(.12,-.55))]
                       for x,y,z,d,h in stations],blue,colors)
        wing([(.47,-1.89,2.01,4.76,.29),(1.54,-.22,1.99,3.18,.18),
              (2.18,.94,1.99,2.07,.119),(2.44,1.35,2.03,1.66,.102),
              (2.53,1.61,2.12,1.37,.08)], [pearl,pearl,gold,blue])
        strip(ship,(side*2.48,1.68,2.09),(side*2.48,2.33,2.12),.046,ice)
        x=side*1.04
        shell([(-.24,.21,2.08,.20),(.29,.40,2.12,.37),(.62,.425,2.13,.41),
               (1.99,.48,2.15,.49),(2.42,.47,2.15,.48),(2.89,.44,2.15,.43),
               (3.02,.45,2.15,.44),(3.58,.35,2.15,.34),(3.64,.29,2.15,.28)],
              dark,[blue,gold,pearl,gold,blue,steel,dark,steel],x)
        strip(ship,(x,3.63,2.15),(x,3.66,2.15),.246,cyan,12)
        # A removable intake with a dark throat and machined lip. The
        # stepped diameter keeps the rim visible when seen from above.
        shell([(-.335,.134,2.09,.135),(-.318,.211,2.09,.202),
               (-.226,.236,2.09,.216),(-.068,.303,2.12,.283)],
              dark,[dark,steel,blue],x,10)
        for i in range(3):
            y=.69+.18*i
            strip(ship,(x-.205,y,2.49+.009*i),(x+.205,y,2.49+.009*i),.048,dark,5)
        # Two-tone elevons run along the upper wing, following its
        # dihedral rather than crossing the leading edge or rail guides.
        def elevon(zones,color):
            ship.loft([[(side*s,y,z+h) for s,y,z in zones] for h in (-.033,.013)],
                      steel,[color])
        elevon([(1.47,.075,2.123),(2.15,1.20,2.101),(2.15,2.88,2.036),
                (1.63,2.87,2.063)],blue)
        elevon([(1.57,.356,2.147),(1.69,.548,2.128),(1.78,2.88,2.081),
                (1.68,2.88,2.084)],gold)
        elevon([(1.79,.891,2.141),(1.87,1.025,2.126),(1.90,2.88,2.076),
                (1.83,2.88,2.076)],steel)
        # The cockpit sill covers the junction between the bubble canopy
        # and the ceramic hull. A short golden inlay lines each shoulder.
        ship.cable([(side*s,y,z,.041) for s,y,z in [
            (.143,-2.81,2.183),(.467,-2.094,2.369),(.566,-1.21,2.504),
            (.541,-.565,2.544),(.394,.04,2.587)]],blue,6)
        ship.cable([(side*s,y,z,.041) for s,y,z in [
            (.347,-2.52,2.244),(.65,-1.54,2.335),(.72,-.63,2.402)]],gold,5)
        strip(ship,(side*1.93,2.40,2.087),(side*2.087,2.40,2.081),.042,cyan,4)
        strip(ship,(side*1.93,2.61,2.087),(side*2.087,2.61,2.081),.042,cyan,4)
        # Canted empennage, painted tip and a heat shield on the intake.
        ship.loft([[(x+side*(s+w*u),v,z) for u,v in ((-1,a),(1,a),(1,b),(-1,b))]
                   for s,w,a,b,z in [(0,.12,.98,2.76,2.43),(.28,.071,2.24,2.97,3.13),
                                     (.36,.053,2.49,3.03,3.29)]],blue,[blue,gold])
        strip(ship,(side*.38,.48,2.58),(side*.38,1.81,2.49),.066,blue)
    for i in range(5):
        y=.67+.22*i
        strip(ship,(-.29,y,2.63-.017*i),(.29,y,2.63-.017*i),.054,steel,4)

    # The rail trucks and scanner are a single rigid rig in the exported GLB.
    for side in (-1,1):
        x=side*3.03
        pad(gate,x,0,1.37,.29,.45,.28,dark,gold)
        gate.loft([[(s*side+u*w,v*d,z) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
                   for s,w,d,z in [(3.03,.18,.33,1.59),(2.97,.12,.21,2.91),
                                    (2.39,.14,.18,3.63),(2.30,.12,.17,3.76)]],
                  blue,[steel,blue,gold])
        strip(gate,(side*3.21,0,1.75),(side*3.14,0,2.62),.041,ice)
    pad(gate,0,0,3.54,2.45,.165,.22,blue,steel)
    pad(gate,0,0,3.67,.43,.25,.19,blue,gold)
    strip(gate,(-2.29,-.16,3.56),(2.29,-.16,3.56),.052,ice)
    strip(gate,(-2.20,0,3.53),(2.20,0,3.53),.063,ice)

    base=bed.object("shipyard-slipway")
    vehicle=ship.object("Survey_shuttle")
    for face in vehicle.data.polygons:
        face.use_smooth = vehicle.data.materials[face.material_index] == glass
    scanner=gate.object("Inspection_arch")
    vehicle.parent=scanner.parent=base
    scanner.location.y=3.48
    objects=[base,vehicle,scanner]
    for obj,limit in zip(objects,[4400,1850,650]):
        finish_surface(obj,reach=.47)
        obj.data.calc_loop_triangles()
        count=len(obj.data.loop_triangles)
        print(f"{obj.name}: {count}/{limit}")
        if count>limit:
            raise ValueError(obj.name)
    folder=MODELS/"scenery"
    export(base.name,objects,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(base.name+".blend")),compress=True)
    if '--slipway-only' not in sys.argv:
        render("scenery/"+base.name,(-.76,-1,1.16),model=base)


def build_frame():
    """Corner shock mounts and twin feeds on the two outer bays of each face."""
    reset_scene()
    frame=Sculpture()
    casing=paint("Fender body",(.047,.079,.13),.44,.45)
    edge=paint("Fender bevel",(.17,.24,.31),.48,.46)
    rubber=paint("Fender gasket",(.012,.020,.038),.20,.69)
    pipe=paint("Coolant return",(.46,.17,.041),.48,.46)
    glow=paint("Fender marker",(.12,.62,.86),.24,.39,1.5)
    for face in range(4):
        start=len(frame.vertices)
        plate(frame,[(.57,.57,.21,0),(.68,.68,.26,.23),(.68,.68,.26,.57),
                     (.51,.51,.17,.72),(.51,.51,.17,2.13),(.67,.67,.29,2.39),
                     (.67,.67,.29,2.67),(.58,.58,.22,2.82)],
              rubber,[edge,casing,rubber,casing,edge,casing,edge],(9.49,-9.49))
        for sign in (-1,1):
            x=sign*9.49
            plate(frame,[(.31,.13,.06,.65),(.30,.23,.09,.91),
                         (.30,.23,.09,1.91),(.30,.14,.08,2.22)],
                  rubber,[edge,rubber,edge],(x,-9.94))
            frame.cable([(x,-10.177,1.05,.048),(x,-10.177,1.78,.048)],glow,5)
            for h,mat in [(.51,pipe),(.71,rubber)]:
                frame.cable([(sign*3.13,-9.76,h+.55,.083),(sign*3.69,-10.06,h,.083),
                             (sign*8.46,-10.06,h,.083),(sign*9.32,-9.78,h+.52,.083)],mat,6)
            for center in (4.38,7.88):
                plate(frame,[(.13,.19,.06,.19),(.15,.23,.08,.72),(.10,.18,.06,.87)],
                      casing,[casing,edge],(sign*center,-10.02))
            # Recessed heat exchanger set behind the diagonal truss.
            plate(frame,[(1.67,.31,.16,.36),(1.94,.39,.23,.82),
                         (1.94,.39,.23,2.36),(1.78,.36,.19,2.71)],
                  rubber,[casing,rubber,casing],(sign*6.14,-8.97))
            for i in range(5):
                h=.94+i*.30
                frame.cable([(sign*4.38,-9.34,h,.083),(sign*7.9,-9.34,h,.083)],casing,4)
        c,s=cos(tau*face/4),sin(tau*face/4)
        frame.vertices[start:]=[(c*x-s*y,s*x+c*y,z) for x,y,z in frame.vertices[start:]]
    base=frame.object("shipyard-fenders")
    finish_surface(base,reach=.5)
    base.data.calc_loop_triangles()
    count=len(base.data.loop_triangles)
    print(f"{base.name}: {count}/4400")
    if count>4400:
        raise ValueError(base.name)
    folder=MODELS/"scenery"
    export(base.name,[base],folder)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(base.name+".blend")),compress=True)
    render("scenery/"+base.name,(-1,-1,.59),model=base)


def build_tanker():
    """Cradle rolls on the inner lips of the parallel terminal decks."""
    reset_scene()
    s=Sculpture()
    dark=paint("Tank isolator",(.02,.04,.067),.31,.53)
    blue=paint("Tank cradle body",(.08,.14,.23),.51,.49)
    ceramic=paint("Insulated vessel",(.43,.54,.59),.31,.38)
    orange=paint("Cradle bands",(.84,.24,.048),.27,.39)
    light=paint("Coupling pilots",(.07,.55,.72),.22,.30,1.5)
    for x in (-1.10,1.10):
        for side in (-1,1):
            # Narrow skates run between the bevel at 1.327 and cargo at 1.38.
            plate(s,[(.30,.021,.01,0),(.32,.021,.01,.093)],dark,center=(x,side*1.352))
            plate(s,[(.32,.10,.07,.072),(.35,.10,.08,.17),(.28,.09,.07,.29)],
                  dark,[dark,orange],(x,side*1.27))
        plate(s,[(.19,1.34,.10,.10),(.19,1.34,.10,.25),(.14,.98,.08,.58)],
              dark,[blue,blue],(x,0))
        for side in (-1,1):
            s.cable([(x,side*.88,.36,.076),(x,side*.86,.74,.075),
                     (x,side*.68,1.16,.071)],blue,6)
    # Insulated cylindrical cargo with two straps over its saddles.
    stations=[(-1.85,.29),(-1.66,.61),(-1.43,.78),(-1.23,.78),(-1.22,.83),
              (-.98,.83),(-.97,.78),(.97,.78),(.98,.83),(1.22,.83),
              (1.23,.78),(1.43,.78),(1.66,.61),(1.85,.29)]
    s.loft([[(x,r*cos(tau*i/16),1.16+r*sin(tau*i/16)) for i in range(16)]
            for x,r in stations],dark,
           [blue,ceramic,ceramic,dark,orange,dark,ceramic,dark,orange,dark,ceramic,ceramic,blue])
    for sign in (-1,1):
        s.cable([(sign*1.82,0,1.16,.34),(sign*1.97,0,1.16,.34)],dark,12)
        s.cable([(sign*1.96,0,1.16,.24),(sign*1.99,0,1.16,.24)],light,12)
        s.cable([(sign*1.98,0,1.16,.15),(sign*2.08,0,1.16,.15)],blue,10)
        s.cable([(-1.10,sign*.84,.51,.051),(1.10,sign*.84,.51,.051)],dark,6)
    base=s.object("shipyard-tank-cradle")
    finish_surface(base,reach=.45)
    base.data.calc_loop_triangles()
    count=len(base.data.loop_triangles)
    print(f"{base.name}: {count}/1300")
    if count>1300:
        raise ValueError(base.name)
    folder=MODELS/"scenery"
    export(base.name,[base],folder)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(base.name+".blend")),compress=True)
    render("scenery/"+base.name,(-1,-1,.76),model=base)


if __name__=="__main__":
    build()
    if '--slipway-only' not in sys.argv:
        build_frame()
        build_tanker()
