"""Inclined ore tramway, basalt cutting and rail loading bin for Spectral Forge."""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    name = 'forge-ore-ropeway'
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder / 'forge-terrain.blend')) as (_, target):
        target.meshes = ['forge-terrain']
    terrain = target.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    start, end = (-17, 25), (21.2, 8.5)
    dx, dy = end[0] - start[0], end[1] - start[1]
    span = hypot(dx, dy)
    c, s = dx / span, dy / span
    base = -24
    def ground(u, v):
        x, y = start[0] + c*u - s*v, start[1] + s*u + c*v
        return bed.ray_cast((x, y, 100), (0, 0, -1))[0].z - 40 - base

    frame = Sculpture()
    iron = paint('Mill scale', (.051,.068,.084), .59,.60)
    steel = paint('Weathered zinc', (.28,.34,.36), .55,.49)
    ox = paint('Iron oxide primer', (.31,.124,.056), .48,.61)
    stone = paint('Cut basalt footing', (.146,.128,.145), .04,.89)
    shale = paint('Quarry basalt', (.071,.064,.081), .06,.91)
    seam = paint('Hematite seam', (.24,.117,.088), .25,.76)
    ore = paint('Crushed magnetite', (.117,.129,.15), .42,.70)
    stripe = make_material('Kiln ochre','bronze',.49,.62,shade=1)
    def ring(x,y,z,w,d,b):
        return [(x+u,y+v,z) for u,v in
                [(-w+b,-d),(w-b,-d),(w,-d+b),(w,d-b),(w-b,d),(-w+b,d),(-w,d-b),(-w,-d+b)]]
    def shell(mesh,x,y,rows,mat,bands=None):
        mesh.loft([ring(x,y,z,w,d,b) for z,w,d,b in rows],mat,bands)
    def beam(mesh,a,b,r,mat,n=6):
        mesh.cable([(*a,r),(*b,r)],mat,n)
    def empty(label):
        obj = bpy.data.objects.new(label,None)
        bpy.context.collection.objects.link(obj)
        return obj

    # Stagger the fractured ledges around an open loading bay; bury the low
    # ring of every individual rock into the sampled hillside.
    rng = Random(82)
    for bench in range(2):
        for i in range(9 if bench == 0 else 7):
            x = -10.8 + i*2.35 + bench*1.1
            y = 4.7 + 1.65*bench + .025*x*x + rng.uniform(-.45,.45)
            h = 2.7 + 1.6*bench + rng.uniform(-.64,.74)
            w, d = rng.uniform(1.6,2.4), rng.uniform(1.55,2.0)
            outline = []
            for j in range(7):
                a = tau*j/7 + rng.uniform(-.15,.15)
                k = rng.uniform(.84,1.10)
                u,v = w*k*cos(a),d*k*sin(a)
                outline.append((u,v,ground(x+u,y+v),rng.uniform(-.4,.4)))
            rings = []
            for fraction,k,shift in [(0,1.1,0),(.46,1,.13),(.53,.98,.18),(.89,.94,.33),(1,.81,.45)]:
                rings.append([(x+k*u+shift,y+k*v+.34*fraction,
                               g-.65+fraction*(h+.65+relief+.19*u))
                              for u,v,g,relief in outline])
            frame.loft(rings,shale,[shale,seam,shale,shale])
    # The rail bed follows the trestle heading. An asymmetric fan of coarse
    # ballast spreads below its western loading bay and tapers at the far end.
    rail = []
    for offset,width,lift in [(-4.2,1.30,.26),(-2.2,3.10,.66),(0,3.74,.94),
                              (3.4,3.28,.78),(7.2,2.52,.62),(10.1,1.98,.44),(11.3,.80,.20)]:
        x, y = span+offset, -.135*offset
        section = []
        for across,h in [(-1.0,-.31),(-.74,.34),(-.49,.78),(.48,1),(.81,.46),(1,-.28)]:
            v = y+width*across
            section.append((x,v,ground(x,v)+h*lift))
        rail.append(section)
    for a,b in zip(rail,rail[1:]):
        for j in range(len(a)-1):
            first = len(frame.vertices)
            frame.vertices.extend([a[j],b[j],b[j+1],a[j+1]])
            frame.face(tuple(range(first,first+4)),ore if 0<j<4 else shale)
    # Waste rock falls down the freshly exposed face; spilled fines and
    # progressively smaller stones collect below the ore tipple.
    for i in range(36):
        if i<22:
            x = rng.uniform(-12,9)
            v = rng.uniform(-.1,1.3)+.025*x*x
        else:
            x = span+rng.uniform(-2.8,9.3)
            v = rng.choice((-1,1))*rng.uniform(2.4,3.9)-.135*(x-span)
        r = rng.uniform(.19,.62)
        z = ground(x,v)
        n = 4
        phase = rng.uniform(0,tau)
        outline = [(r*cos(phase+j*tau/n)*rng.uniform(.8,1.3),
                    r*sin(phase+j*tau/n)*rng.uniform(.66,1.0)) for j in range(n)]
        frame.loft([[(x+k*u+shift*r,v+k*w,z+r*(h+.19*u))
                     for u,w in outline] for k,h,shift in [(1,-.29,0),(.96,.35,.08),(.44,.67,.23)]],
                   seam if i%7==0 else shale)
    # Ground-cleated gantries carry running wheels on both sides. The east
    # structure has an open throat and an offset discharge above the railway.
    west, east = 20.25, 21.3
    sheaves = []
    for x,head in [(0,west),(span,east)]:
        for u in (-1.52,1.52):
            for v in (-2.35,2.35):
                foot = min(ground(x+u+i,v+j) for i in (-.6,.6) for j in (-.6,.6))-.35
                plinth = ground(x+u,v)+.49
                shell(frame,x+u,v,[(foot,.7,.68,.14),(plinth-.12,.66,.65,.13),
                      (plinth,.54,.53,.12),(plinth+.09,.49,.48,.12)],stone,[stone,stone,iron])
                beam(frame,(x+u,v,plinth),(x+u*.85,v*.83,head-.22),.215,iron,4)
            beam(frame,(x+u,-2.14,head-3.85),(x+u*.85,-1.92,head-.20),.16,ox)
            beam(frame,(x+u,-2.1,head-3.65),(x+u*.85,1.95,head-.20),.13,steel,4)
            beam(frame,(x+u,2.1,head-3.65),(x+u*.85,-1.95,head-.20),.13,iron,4)
        for v in (-1.9,1.9):
            beam(frame,(x-1.6,v,head-.18),(x+1.6,v,head-.18),.24,iron,4)
        for u in (-1.28,1.28):
            beam(frame,(x+u,-2.16,head-.16),(x+u,2.16,head-.16),.21,iron,4)
        # A horizontal return sheave sits on an open crosshead. Keep daylight
        # between the spokes so the overhead view shows the machine's function.
        wheel = head+.18
        rotor = Sculpture()
        contour = [(.80,-.13),(1.13,-.13),(1.16,-.05),(1.09,.01),
                   (1.16,.11),(1.12,.17),(.84,.17),(.80,.10)]
        for i in range(24):
            a = tau*i/24
            rotor.vertices.extend((r*cos(a),r*sin(a),z) for r,z in contour)
        for i in range(24):
            row, after = i*8, (i+1)%24*8
            for j in range(8):
                k = (j+1)%8
                rotor.face((row+j,after+j,after+k,row+k),steel if j==2 else ox)
        for i in range(7):
            a = tau*i/7
            beam(rotor,(.18*cos(a-.2),.18*sin(a-.2),0),
                 (.87*cos(a),.87*sin(a),.04),.085,steel,4)
        sheave = rotor.object('Drive_sheave' if x==0 else 'Tension_sheave')
        sheaves.append((sheave,(x,0,wheel)))
        frame.lathe([(x,0,wheel+h,r,r) for h,r in [(-.39,.24),(.08,.31),(.28,.28),(.35,.19)]],
                    iron,14,bands=[iron,steel,stripe])
        if x == 0:
            # Finned motor and reduction housing, offset from the haul lanes.
            shell(frame,x,.72,[(wheel+.31,1.05,.60,.21),(wheel+.48,1.14,.65,.24),
                  (wheel+.92,.92,.57,.23),(wheel+1.02,.77,.48,.21)],iron,[ox,iron,ox])
            for u in (-.68,-.41,-.14,.13,.40,.67):
                shell(frame,x+u,.72,[(wheel+.94,.045,.44,.03),(wheel+1.12,.045,.38,.03)],steel)
            for u in (-.72,.72):
                beam(frame,(x+u,.72,wheel-.17),(x+u,.72,wheel+.39),.18,iron,6)
        else:
            # Counterweight cassette and visible slide rods on the downhill bent.
            for v in (-.68,.68):
                beam(frame,(x+1.45,v,head-3.1),(x+1.45,v,head+.11),.09,steel)
            for j in range(4):
                h = head-2.85+.22*j
                shell(frame,x+1.45,0,[(h,.36,.83,.09),(h+.16,.36,.83,.09)],iron)
        # Inverted open funnel, grate lip and discharge boot below the bucket.
        lip = head-2.95
        shell(frame,x,0,[(lip-2.0,.48,.5,.13),(lip-1.8,.51,.53,.13),
              (lip-.36,1.41,1.57,.23),(lip-.16,1.42,1.59,.23),(lip-.08,1.5,1.65,.24),
              (lip,1.50,1.65,.24),(lip,1.33,1.48,.21),(lip-1.69,.33,.32,.11)],
              iron,[steel,ox,iron,ox,stripe,steel,iron])
        for v in (-1.5,1.5):
            beam(frame,(x-1.71,v,lip-.42),(x+1.71,v,lip-.42),.16,steel,4)

    sag = span*.054
    def cable_height(t):
        return west+(east-west)*t-4*sag*t*(1-t)
    for lane in (-1.08,1.08):
        frame.cable([(span*j/32,lane,cable_height(j/32),.077) for j in range(33)],steel,6)
    rig = frame.object(name)
    rig.location = (*start,0)
    rig.rotation_euler.z = atan2(dy,dx)
    guide = empty('Midspan_saddle')
    guide.parent = rig
    guide.location = (span/2,0,cable_height(.5))
    objects = [rig,guide]
    for sheave,location in sheaves:
        sheave.parent = rig
        sheave.location = location
        objects.append(sheave)
    for loaded in (True,False):
        tub = Sculpture()
        shell(tub,0,0,[(-2.39,.54,.39,.17),(-2.24,.66,.46,.17),(-1.72,.91,.65,.20),
                       (-1.68,1.00,.72,.21),(-1.54,1.00,.72,.21),(-1.54,.87,.61,.18),
                       (-2.16,.52,.33,.13)],ox,[iron,ox,iron,stripe,steel,iron])
        for side in (-1,1):
            tub.cable([(0,side*.63,-1.83,.083),(0,side*.77,-1.33,.092),
                       (0,side*.34,-.53,.10),(0,side*.15,-.12,.09)],steel,8)
        for u in (-.32,.32):
            beam(tub,(u,-.18,.13),(u,.18,.13),.19,iron,14)
        beam(tub,(-.57,.14,.12),(.57,.14,.12),.12,ox,6)
        carrier = tub.object('Loaded_skip' if loaded else 'Return_skip')
        carrier.parent = rig
        carrier.location = (0,-1.08,west) if loaded else (span,1.08,east)
        objects.append(carrier)
        fill = Sculpture()
        for i in range(8):
            x,y = rng.uniform(-.47,.47),rng.uniform(-.28,.28)
            r = rng.uniform(.26,.41)
            fill.lathe([(x,y,-1.78,r,r*.79),(x+.04,y,-1.58,r*.93,r*.72),
                        (x+.09,y,-1.40+rng.uniform(-.07,.10),r*.42,r*.37)],
                       ore,5,phase=rng.uniform(0,pi))
        payload = fill.object('Outbound_ore' if loaded else 'Inbound_ore')
        payload.parent = carrier
        objects.append(payload)
    tris = 0
    for obj in objects:
        if obj.type == 'MESH':
            finish_surface(obj,reach=.38)
            obj.data.calc_loop_triangles()
            tris += len(obj.data.loop_triangles)
    if tris > 6500:
        raise ValueError(f'Ropeway over budget: {tris} triangles')
    print(f'{name}: {tris} triangles')
    export(name,objects,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name+'.blend')),compress=True)


if __name__ == '__main__':
    build()
