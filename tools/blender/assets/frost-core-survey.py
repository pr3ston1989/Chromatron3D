"""Glacier core sampling site, its transport sledge and paired runner tracks."""
from math import cos, hypot, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.style import clipped_rectangle


def recovery_bench(frame,ground,dx,dy,bore,steel,pale,enamel,dark,ice):
    """Levelled work deck and wireline headframe beside the active borehole."""
    deck_z = ground(dx-4.06,dy)+.28
    winch_x = dx-1.88
    def casing(x,y,z,w,d,height,mat,lip=None):
        bevel = min(.075,min(w,d)*.20,height*.20)
        frame.loft([[(x+u,y+v,z+up) for u,v in clipped_rectangle(hw,hd,min(hw,hd)*.25)]
                    for hw,hd,up in [(w-bevel,d-bevel,0),(w,d,bevel),
                                      (w,d,height-bevel),(w-bevel,d-bevel,height)]],
                   mat,[mat,mat,lip or mat])
    def cable(pts,r,mat,sides=8):
        frame.cable([(*p,r) for p in pts],mat,sides)
    def crossbar(x,y,z,w,d,h,mat):
        frame.loft([[(x+i*w,y+j*d,z+k) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                    for k in (0,h)],mat)

    # Each screw shoe sits on the measured snow surface. The two downhill
    # legs are longer, but the samples rest on a single level work surface.
    deck_x = dx-2.91
    for x in (deck_x-1.05,deck_x+1.05):
        for y in (dy-1.22,dy+1.22):
            floor = ground(x,y)
            casing(x,y,floor-.13,.27,.25,.23,dark,steel)
            cable([(x,y,floor+.07),(x,y,deck_z)],.104,pale)
    casing(deck_x,dy,deck_z-.12,1.30,1.48,.21,steel,dark)
    for i in range(10):
        crossbar(deck_x,dy-1.32+i*.29,deck_z+.08,1.20,.12,.038,steel)

    # The portal is open towards the operator. Its curved knees carry the
    # cantilever beam while keeping the original rotating assembly exposed.
    beam_z = bore+5.48
    for side in (-1,1):
        yfoot = dy+side*.88
        casing(winch_x,yfoot,deck_z+.10,.35,.30,.15,pale)
        rows=[]
        for x,y,z,w,d in [(winch_x,yfoot,deck_z+.21,.21,.17),
                          (winch_x-.10,yfoot,deck_z+.63,.24,.17),
                          (winch_x-.13,dy+side*.44,beam_z-.78,.145,.11),
                          (winch_x+.40,dy+side*.27,beam_z-.20,.15,.13)]:
            rows.append([(x+a,y+b,z) for a,b in clipped_rectangle(w,d,.045)])
        frame.loft(rows,steel,[enamel,steel,pale])
    for y in (dy-.24,dy+.24):
        profile=[(winch_x-.31,beam_z-.57),(winch_x+.21,beam_z-.69),
                 (dx-.08,beam_z-.21),(dx+.31,beam_z-.19),
                 (dx+.34,beam_z+.12),(dx-.05,beam_z+.23),(winch_x-.32,beam_z+.04)]
        frame.loft([[(x,y+j,z) for x,z in profile] for j in (-.06,.06)],enamel,[enamel])
        cable([(winch_x-.24,y,beam_z+.035),(dx-.05,y,beam_z+.22)],.04,pale,6)
    drum_z = deck_z+.88
    # Spool axis crosses the mast, with flanged cheeks and individual turns.
    frame.cable([(winch_x,dy+y,drum_z,r) for y,r in
                 [(-.93,.19),(-.78,.21),(-.74,.47),(-.63,.47),(-.60,.31),
                  (.60,.31),(.63,.47),(.74,.47),(.78,.21),(.93,.19)]],steel,12)
    for i in range(6):
        y=dy-.51+i*.20
        frame.cable([(winch_x,y,drum_z,.335),(winch_x,y+.09,drum_z,.335)],dark,10)
    for x,z in ((winch_x-.14,beam_z-.08),(dx,beam_z+.01)):
        frame.cable([(x,dy+y,z,r) for y,r in
                     [(-.30,.12),(-.24,.23),(-.13,.23),(-.10,.17),(.10,.17),
                      (.13,.23),(.24,.23),(.30,.12)]],pale,12)
    cable([(winch_x-.32,dy,drum_z),(winch_x-.34,dy,beam_z-.08),
           (winch_x-.14,dy,beam_z+.12),(dx,dy,beam_z+.19),
           (dx+.17,dy,beam_z),(dx+.14,dy,bore+3.68)],.041,dark)

    # The open insulated case exposes cross-banded cores in two cradles.
    # The far lip is the lid hinge; the near side stays low for unloading.
    table_x = dx-3.48
    for y in (dy-.91,dy+.91):
        crossbar(table_x,y,deck_z+.12,.33,.13,.67,steel)
    z = deck_z+.80
    casing(table_x,dy,z,.52,1.21,.19,enamel,steel)
    for y in (dy-.80,dy+.80):
        crossbar(table_x,y,z+.18,.42,.065,.08,dark)
    for lane in (-.21,.21):
        for a,b in ((-.97,-.43),(-.36,.22),(.29,.98)):
            cable([(table_x+lane,dy+a,z+.32),(table_x+lane,dy+b,z+.32)],.136,ice,9)
        cable([(table_x+lane,dy+.03,z+.32),(table_x+lane,dy+.10,z+.32)],.139,pale,9)
    lid_profile=[(-.48,.15),(-.53,.20),(-.75,.72),(-.68,.78),(-.60,.72),(-.40,.23)]
    frame.loft([[(table_x+x,dy+y,z+up) for x,up in lid_profile]
                for y in (-1.18,1.18)],pale,[steel])
    for y in (-.89,.89):
        cable([(table_x-.61,dy+y,z+.66),(table_x-.43,dy+y,z+.27)],.047,enamel,6)

    # A short ribbed stair faces the bore on its downhill side. Both stringers
    # reach the snow independently; the uphill landing is bolted to the deck.
    start = deck_x+1.23
    stair_y = dy+2.22
    crossbar(start-.37,dy+1.91,deck_z-.025,.49,.59,.14,steel)
    for x in (start-.77,start-.06):
        cable([(x,dy+1.26,deck_z-.44),(x,dy+2.39,deck_z-.04)],.071,pale,6)
    finish = start+2.18
    bottom = ground(finish,stair_y)+.10
    top = deck_z+.12
    for sign in (-1,1):
        y=stair_y+sign*.34
        cable([(start,y,top-.10),(finish,y,bottom-.09),(finish,y,ground(finish,y)-.12)],.085,steel,6)
    for n in range(8):
        t=n/7
        crossbar(start+(finish-start)*t,stair_y,top+(bottom-top)*t-.07,
                 .153,.41,.075,pale if n in (0,7) else steel)
    for t in (0,1):
        x=start+t*(finish-start)
        height=top+(bottom-top)*t
        cable([(x,stair_y+.37,height-.07),(x,stair_y+.37,height+.69)],.053,pale,6)
    cable([(start,stair_y+.37,top+.69),(finish,stair_y+.37,bottom+.69)],.060,enamel,8)

    # A tensioned lee screen keeps drifting snow out of the open core case.
    # The shorter side wings leave the aisle between the bench and winch free.
    canvas = make_material("Polar windscreen canvas","navy",.015,.90,shade=1)
    hem = make_material("Polar windscreen binding","copper",.18,.60)
    profile=[(-1.26,-.64,1.67),(-1.20,-1.34,2.52),(-.34,-1.43,2.77),
             (.48,-1.40,2.54),(.71,-1.09,2.08)]
    ribs=[]
    for u,v,peak in profile:
        x,y=deck_x+u,dy+v
        cable([(x,y,deck_z+.08),(x,y,deck_z+peak)],.051,pale,7)
        ribs.append([(x,y,deck_z+.33),(x,y-.06,deck_z+peak*.59),(x,y,deck_z+peak)])
    panels=[]
    for a,b in zip(ribs,ribs[1:]):
        # A bowed centre seam catches the light on the woven panels.
        fold=[((p[0]+q[0])*.5,(p[1]+q[1])*.5-.12,(p[2]+q[2])*.5-.095) for p,q in zip(a,b)]
        panels.extend((a,fold))
        cable([a[-1],fold[-1],b[-1]],.034,hem,6)
    panels.append(ribs[-1])
    frame.loft([rib+[(x,y-.027,z) for x,y,z in reversed(rib)] for rib in panels],canvas)
    lamp = make_material("Core inspection light","ceramic",.09,.29,.45)
    lx,ly=table_x,dy-1.14
    cable([(lx,ly,deck_z+.14),(lx,ly,deck_z+2.11),
           (lx,ly+.12,deck_z+2.24),(lx,ly+.70,deck_z+2.24)],.055,steel,7)
    casing(lx,ly+.73,deck_z+2.19,.29,.15,.11,enamel)
    crossbar(lx,ly+.73,deck_z+2.165,.23,.115,.035,lamp)


def build():
    reset_scene()
    folder = MODELS / "scenery"
    with bpy.data.libraries.load(str(folder / "frost-terrain.blend")) as (_, target):
        target.meshes = ["frost-terrain"]
    terrain = target.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x,y):
        return bed.ray_cast((x,y,100),(0,0,-1))[0].z - 40

    frame, auger = Sculpture(), Sculpture()
    enamel = make_material("Polar rescue orange","copper",.29,.43,shade=1)
    steel = make_material("Galvanised frame","steel",.49,.43)
    dark = make_material("Survey rubber","graphite",.09,.77)
    pale = make_material("Frosted alloy","titanium",.38,.50,shade=1)
    core = make_material("Stratified core ice","cyan",.19,.33,shade=1)
    track = make_material("Compacted runner bed","titanium",.03,.86)
    snow = make_material("Disturbed snow lip","titanium",.02,.92,shade=2)
    for mat,alpha in [(track,.52),(snow,.28)]:
        mat.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value=alpha
    def tube(mesh,points,r,mat,n=8):
        mesh.cable([(*point,r) for point in points],mat,n)

    # East bank: three individually levelled shoes and a survey drive that
    # turns on its bearing. The hole is a recessed collar around the shaft.
    dx,dy = 17.45,-1.80
    h = ground(dx,dy)
    frame.lathe([(dx,dy,h+z,r,r) for z,r in
                 [(-.30,.76),(.09,.83),(.18,.72),(.18,.43),(.02,.38)]],
                dark,20,bands=[steel,pale,steel,dark])
    for i in range(3):
        a = tau*i/3+.31
        x,y = dx+1.67*cos(a),dy+1.67*sin(a)
        floor = ground(x,y)
        frame.lathe([(x,y,floor+z,r,r*.86) for z,r in [(-.41,.51),(.12,.53),(.24,.35)]],
                    dark,10,bands=[dark,enamel])
        tube(frame,[(x,y,floor+.15),(dx+.48*cos(a),dy+.48*sin(a),h+3.18)],.14,pale)
        tube(frame,[(x,y,floor+.20),(x*.64+(dx+.48*cos(a))*.36,
                    y*.64+(dy+.48*sin(a))*.36,(floor+.20)*.64+(h+3.18)*.36)],.23,enamel)
    frame.lathe([(dx,dy,h+z,r,r) for z,r in [(2.95,.49),(3.10,.71),(3.44,.68),(3.54,.48)]],
                steel,12,bands=[dark,enamel,pale])
    auger.lathe([(0,0,z,r,r) for z,r in [(-.19,.21),(.13,.25),(2.27,.25),(2.29,.39),
                                           (2.78,.40),(2.86,.24),(3.18,.24)]], steel,12,
                bands=[dark,steel,pale,enamel,pale,dark])
    # The helical flight is an actual ruled blade, visible through the tripod.
    sections=[]
    for i in range(65):
        t=i/64
        a=3.5*tau*t
        sections.append([(r*cos(a),r*sin(a),.04+t*2.15+dz)
                         for r,dz in [(.22,-.055),(.45,-.04),(.46,.018),(.22,.056)]])
    auger.loft(sections,pale)
    tube(auger,[(0,0,2.60),(.47,0,2.60),(.55,.13,2.46)],.075,dark)
    auger.lathe([(0,0,z,r,r) for z,r in [(3.12,.21),(3.55,.21),(3.58,.40),
                                         (3.68,.37),(3.71,.30)]],dark,12,
                bands=[steel,steel,enamel,dark])
    tube(auger,[(.06,0,3.72),(.30,0,3.72)],.056,enamel,6)
    # Insulated drive controller, with a service loop rising into the gearbox.
    cx,cy=dx+1.93,dy-.72
    floor=ground(cx,cy)
    frame.loft([[(cx+x*w,cy+y*d,floor+z) for x,y in
                 [(-1,-.62),(-.74,-1),(.74,-1),(1,-.62),(1,.62),(.74,1),(-.74,1),(-1,.62)]]
                for w,d,z in [(.70,.40,-.28),(.72,.44,.17),(.67,.42,.66),(.58,.36,.78)]],
               enamel,[dark,enamel,pale])
    for x in (-.31,0,.31):
        tube(frame,[(cx+x,cy-.29,floor+.78),(cx+x,cy+.29,floor+.78)],.047,dark,6)
    tube(frame,[(cx,cy+.28,floor+.57),(cx-.49,cy+.41,floor+.46),
                (dx+1.18,dy+.28,h+.73),(dx+.67,dy+.35,h+2.52),
                (dx+.34,dy+.12,h+3.12)],.095,dark)
    recovery_bench(frame,ground,dx,dy,h,steel,pale,enamel,dark,core)

    # North bank: a loaded sledge rests on two rockered runners. Align its
    # long axis with the last straight length of the survey trail.
    sx,sy = 2.45,15.10
    ax,ay = cos(.29),sin(.29)
    def xy(d,v):
        return sx+ax*d-ay*v,sy+ay*d+ax*v
    # Keep the bed level, with separate risers up from the runners.
    deck=max(ground(*xy(d,v)) for d in (-1.6,0,1.6) for v in (-.90,.90))+.42
    def local(d,v,z):
        return (*xy(d,v),z)
    for v in (-.91,.91):
        rows=[]
        for d,rise in [(-2.61,.39),(-2.37,.13),(-1.95,0),(-.9,0),(0,0),(.9,0),
                       (1.90,0),(2.35,.20),(2.65,.53)]:
            rows.append([local(d,v+w,ground(*xy(d,v+w))+rise+z)
                         for w,z in [(-.14,-.045),(.14,-.045),(.16,.095),(-.16,.095)]])
        frame.loft(rows,steel)
        for d in (-1.44,.0,1.44):
            foot=ground(*xy(d,v))
            tube(frame,[local(d,v,foot+.04),local(d,v,deck+.08)],.12,enamel)
    def tray(d,v,w,b,z,height,mat):
        rings=[]
        for s,up in [(.93,0),(1,.06),(1,height-.06),(.94,height)]:
            cut=min(w,b)*.24
            rings.append([local(d+x*s,v+y*s,z+up) for x,y in
                         [(-w+cut,-b),(w-cut,-b),(w,-b+cut),(w,b-cut),
                          (w-cut,b),(-w+cut,b),(-w,b-cut),(-w,-b+cut)]])
        frame.loft(rings,mat,[steel,mat,mat])
    tray(0,0,2.05,1.03,deck,.24,dark)
    tray(-1.49,0,.49,.93,deck+.23,.68,enamel)
    for d in (-1.68,-1.30):
        tube(frame,[local(d,-.90,deck+.71),local(d,-.82,deck+.94),
                    local(d,.82,deck+.94),local(d,.90,deck+.71)],.064,steel)
    for v in (-.59,0,.59):
        tray(.59,v,1.36,.25,deck+.24,.22,enamel)
        for d,end in [(-.64,-.02),(.06,.73),(.81,1.77)]:
            tube(frame,[local(d,v,deck+.51),local(end,v,deck+.51)],.19,core,10)
        for d in (-.70,1.84):
            tube(frame,[local(d-.042,v,deck+.51),local(d+.042,v,deck+.51)],.235,pale,10)
        for d in (-.24,.39,1.32):
            tube(frame,[local(d,v,deck+.51),local(d+.051,v,deck+.51)],.193,pale,10)
    tube(frame,[local(1.86,-.87,deck+.19),local(2.78,0,deck+.27),
                local(1.86,.87,deck+.19)],.095,pale)

    # Cubic route, with a second curve around the outer end of the pipework.
    # Lift the ribbon just above the sampled snow and roll a lip on each side.
    curves=[[(sx,sy),xy(5,0),(16.4,17.4),(20.8,11.8)],
            [(20.8,11.8),(25.7,5.6),(24.7,-.9),(21.4,-2.0)],
            [(21.4,-2.0),(20.3,-2.37),(19.7,-2.65),(18.8,-2.37)]]
    for side in (-1,1):
        rows=[]
        for j,(a,b,c,e) in enumerate(curves):
            for i in range(0 if not j else 1,29):
                t=i/28
                k=1-t
                x,y=[k**3*A+3*k*k*t*B+3*k*t*t*C+t**3*E for A,B,C,E in zip(a,b,c,e)]
                vx,vy=[k*k*(B-A)+2*k*t*(C-B)+t*t*(E-C) for A,B,C,E in zip(a,b,c,e)]
                length=hypot(vx,vy)
                ring=[]
                drift=.22+.78*(.5+.5*cos(x*.85+y*.57+side*.24))**.45
                for off,z in [(-.24,.050),(-.13,.089),(-.095,.055),(.11,.055),(.19,.084),(.24,.050)]:
                    u=x-vy/length*(side*.91+off*drift)
                    v=y+vx/length*(side*.91+off*drift)
                    ring.append((u,v,ground(u,v)+z))
                rows.append(ring)
        for i,row in enumerate(rows):
            start=len(frame.vertices)
            frame.vertices.extend(row)
            if i:
                for j,mat in enumerate([snow,snow,track,snow,snow]):
                    frame.face((start-6+j,start+j,start+j+1,start-5+j),mat)

    name="frost-core-survey"
    floor=min(z for x,y,z in frame.vertices)
    frame.vertices=[(x,y,z-floor) for x,y,z in frame.vertices]
    stand,head=frame.object(name),auger.object("Coring_spindle")
    head.parent=stand
    head.location=(dx,dy,h-floor)
    triangles=0
    for obj in [stand,head]:
        finish_surface(obj,reach=.30)
        obj.data.calc_loop_triangles()
        triangles+=len(obj.data.loop_triangles)
    if triangles>8000:
        raise ValueError(f"{name}: {triangles} triangles")
    print(f"{name}: {triangles} triangles; placement {floor:.4f}")
    export(name,[stand,head],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+".blend")),compress=True)


if __name__=="__main__":
    build()
