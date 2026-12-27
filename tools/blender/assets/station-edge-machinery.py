"""Hull-mounted antenna and umbilical reel. Blender -Y runs out from the hull."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, plate, reset_scene
from tools.blender.orbital_finish import finish_surface


def build(antenna):
    reset_scene()
    hull = make_material("Painted sill", "navy", .46, .48)
    edge = make_material("Tool steel", "titanium", .55, .4)
    copper = make_material("Anodised copper", "copper", .48, .42)
    dark = make_material("Recess", "graphite", .34, .58)
    base, head = Sculpture(), Sculpture()

    def tube(mesh, points, radius, material, sides=8):
        mesh.cable([(*p, radius) for p in points], material, sides)

    # Each bracket has an embedded heel, a bearing surface and an open web.
    for x in (-1.35, 1.35):
        heel = 1.02 if antenna else 2.12  # Reach the plinth above the shipyard's open truss.
        plate(base, [(.35,.68,.10,0),(.36,.7,.10,heel-.12),(.32,.68,.08,heel)], hull,
              [hull, edge], (x, .1))
        tube(base, [(x,.50,.89),(x,-3.85,.89)], .19, edge)
        tube(base, [(x,.40,.12),(x,-1.0,.13),(x,-3.85,.86)], .17, hull)
        tube(base, [(x,-1,.88),(x,-1.8,.33),(x,-2.55,.88)], .09, copper)
    plate(base, [(1.48,1.20,.38,.77),(1.60,1.30,.42,.86),(1.60,1.30,.42,1.02),
                 (1.50,1.24,.40,1.10)], hull, [hull, edge, dark], (0,-3.35))

    if antenna:
        ceramic = make_material("Reflector enamel", "ceramic", .28, .34)
        silver = make_material("Reflector facets", "titanium", .42, .34, shade=1)
        base.lathe([(0,-3.35,z,r,r) for z,r in [(1.07,.82),(1.18,.88),(1.35,.72),
                                                    (1.45,.42),(1.59,.43)]], hull, 16,
                   bands=[edge,hull,copper,dark])
        # Twelve curved petals with copper joints and a raised feed on three stays.
        for i in range(12):
            rings = []
            for r,h in [(.21,.02),(.69,.09),(1.35,.34),(1.83,.64)]:
                a,b = tau*i/12+.012, tau*(i+1)/12-.012
                rings.append([(r*cos(k),r*sin(k),h+d) for k,d in
                              [(a,-.095),(b,-.095),(b,0),((a+b)/2,.022),(a,0)]])
            head.loft(rings, ceramic if i%3 else silver)
            a = tau*i/12
            tube(head, [(r*cos(a),r*sin(a),h) for r,h in [(.3,-.08),(1.35,.25),(1.85,.59)]],
                 .047, copper, 6)
            if i%4 == 0:
                tube(head, [(1.66*cos(a),1.66*sin(a),.57),(.14*cos(a),.14*sin(a),1.26)], .044, dark)
        # A continuous signal path from the phased feed through the hub to
        # the gimbal. Spaces between the ribs expose the dark back frame.
        pilot = make_material("Receiver sapphire", "cyan", .22, .17, 1.65)
        head.lathe([(0,0,z,r,r) for z,r in [
            (-.14,.42),(.06,.41),(.10,.30),(.14,.28),(.16,.21)]],
            pilot,16,bands=[hull,edge,copper,dark])
        head.lathe([(0,0,z,r,r) for z,r in [
            (1.01,.12),(1.07,.23),(1.17,.23),(1.22,.19),(1.24,.23),
            (1.36,.23),(1.41,.19),(1.44,.14)]],pilot,16,
            bands=[edge,hull,copper,pilot,hull,edge,copper])
        for i in range(12):
            a=tau*i/12
            def at(u,r,h):
                return (r*cos(a+u),r*sin(a+u),h)
            # Bevelled segmented bumper, with alternate sockets for the stays.
            head.loft([[at(u,r,h) for r,h in [(1.77,.49),(1.88,.55),(1.90,.64),
                        (1.85,.70),(1.78,.67)]] for u in (.006,.26,.517)],dark,[hull,edge])
            if i%2==0:
                tube(head,[at(u,1.835,.703) for u in (.08,.26,.44)],.023,pilot,5)
                tube(head,[at(0,.27,-.13),at(.24,1.13,.019),at(0,1.83,.52)],.058,hull,5)
                tube(head,[at(0,1.31,.37),at(0,1.69,.55)],.075,copper,6)
            tube(head,[at(u,.91,.171) for u in (.008,.26,.516)],.018,edge,4)
        name, part, pivot = "observatory-feed-dish", "Dish_azimuth", (0,-3.35,1.59)
    else:
        rubber = make_material("Umbilical jacket", "jade", .15, .55)
        ochre = make_material("Safety enamel", "amber", .32, .48)
        for x in (-1.40,1.40):
            for y in (-4.12,-2.58):
                tube(base, [(x,y,1.08),(x,-3.35,2.1)], .16, edge)
        tube(head, [(-1.55,0,0),(1.55,0,0)], .38, dark, 20)
        for x in (-1.17,1.17):
            tube(head, [(x-.09,0,0),(x+.09,0,0)], .95, ochre, 24)
            for i in range(6):
                a=tau*i/6
                out=x*1.10
                tube(head, [(out,.29*cos(a),.29*sin(a)),(out,.84*cos(a),.84*sin(a))], .062, hull)
        # A continuous helix exposes its pitch and moving termination from above.
        coil=[]
        for step in range(145):
            t=step/144
            a=tau*8*t
            coil.append((-1.03+2.06*t,.70*cos(a),.70*sin(a)))
        tube(head, coil, .13, rubber)
        tube(head, [(.91,.70,.02),(1.01,.70,.16),(1.01,.53,.42)], .145, copper)
        name, part, pivot = "shipyard-umbilical-reel", "Reel_drum", (0,-3.35,2.10)

    if antenna:
        # A shorter cantilever keeps the complete rim below the compact map header.
        base.vertices = [(x, y*.80 if y<0 else y, z) for x,y,z in base.vertices]
        pivot = (pivot[0], pivot[1]*.80, pivot[2])
    stand, moving = base.object(name), head.object(part)
    moving.parent = stand
    moving.location = pivot
    tris = 0
    for obj in [stand, moving]:
        finish_surface(obj, reach=.28)
        obj.data.calc_loop_triangles()
        tris += len(obj.data.loop_triangles)
    if tris > 5400:
        raise ValueError(f"{name}: {tris} triangles")
    print(f"{name}: {tris} triangles")
    folder = MODELS / "scenery"
    export(name, [stand,moving], folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name+".blend")), compress=True)


if __name__ == "__main__":
    for antenna in ((True,) if "--dish-only" in sys.argv else (True, False)):
        build(antenna)
