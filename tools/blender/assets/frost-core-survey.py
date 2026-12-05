"""Glacier core sampling site, its transport sledge and paired runner tracks."""
from math import cos, hypot, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, reset_scene
from tools.blender.orbital_finish import finish_surface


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
    if triangles>6500:
        raise ValueError(f"{name}: {triangles} triangles")
    print(f"{name}: {triangles} triangles; placement {floor:.4f}")
    export(name,[stand,head],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+".blend")),compress=True)


if __name__=="__main__":
    build()
