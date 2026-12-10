"""Model the Heliostat Garden's masonry headrace, waterwheel and tailrace."""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import MODELS, Sculpture, plate, render, reset_scene
from tools.style import export
from blender_sculpt import paint


def bank_walk(shell, stone):
    """Follow the outside of the basin from the pump-room steps to the sluice."""
    with bpy.data.libraries.load(str(MODELS/'scenery/heliostat-terrain.blend')) as (_,data):
        data.meshes = ['heliostat-terrain']
    terrain = data.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x,y):
        yaw = -.51
        wx = 22.55+1.17*(x*cos(yaw)-y*sin(yaw))
        wz = 6.65+1.17*(-x*sin(yaw)-y*cos(yaw))
        hit = bed.ray_cast((wx,-wz,100),(0,0,-1))[0]
        return (hit.z-40+8.98)/1.17
    marl = paint("Millbank packed marl",(.236,.183,.105),.025,.91)
    grit = paint("Millbank limestone grit",(.353,.286,.179),.03,.87)
    path = [(-5.95,-3.96),(-6.60,-3.92),(-7.20,-3.55),(-7.60,-2.86),
            (-7.68,-1.85),(-7.69,-.74),(-7.62,.39),(-7.39,1.48),
            (-6.88,2.38),(-6.14,3.31),(-5.63,4.10),(-5.25,4.48)]
    rows = []
    for i,(x,y) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        dx,dy = b[0]-a[0],b[1]-a[1]
        length = hypot(dx,dy)
        row = []
        for w,h in ((-.65,-.08),(-.49,.045),(0,.08),(.49,.045),(.65,-.08)):
            px,py = x-w*dy/length,y+w*dx/length
            row.append((px,py,ground(px,py)+h))
        rows.append(row)
    for a,b in zip(rows,rows[1:]):
        for k in range(4):
            first = len(shell.vertices)
            shell.vertices.extend((a[k],b[k],b[k+1],a[k+1]))
            shell.face(tuple(range(first,first+4)),grit if k in (1,2) else marl)
    # Inset worn flags mark the two landings and the turn around the retaining wall.
    for i in (0,1,2,5,9,10):
        a,b = rows[i],rows[i+1]
        ring = []
        for k,t in ((1,.16),(2,.10),(3,.22),(3,.77),(2,.91),(1,.81)):
            x,y,_ = (p+t*(q-p) for p,q in zip(a[k],b[k]))
            ring.append((x,y,ground(x,y)+.125))
        shell.loft([[(x,y,h-.12) for x,y,h in ring],ring],stone)


def pump_house(stone, cap, bronze, brass, timber, water):
    """Rear axle housing, with a hipped copper roof and a discharge to the tailrace."""
    shell = Sculpture()
    clay = paint("Pump house fired brick", (.266,.132,.066), .035,.81)
    shadow = paint("Pump house recessed joinery", (.059,.062,.047), .11,.75)
    pane = paint("Pump house bottle glass", (.064,.147,.117), .29,.25)
    copper = paint("Pump house aged copper", (.111,.221,.173), .49,.52)
    light = paint("Pump house weathered pans", (.157,.260,.202), .45,.57)
    reed = paint("Millbank reed leaves", (.153,.200,.064), .02,.81)

    cx, cy = -1.02, 3.09
    front = 1.18
    def course(w,d,z,h,mat,lip,center=(cx,cy)):
        bevel = min(.057,h*.21)
        corner = min(.19,w*.20,d*.20)
        plate(shell,[(w,d,corner,z),(w,d,corner,z+h-bevel),
                     (w-bevel,d-bevel,corner,z+h)],mat,[mat,lip],center)

    course(2.78,2.01,-.14,.91,stone,cap)
    course(2.65,1.91,.73,3.05,clay,clay)
    course(2.72,1.98,.89,.16,cap,stone)
    for x in (cx-2.53,cx+2.53):
        for y in (front+.13,cy+1.79):
            for n in range(5):
                course(.22 if n%2 else .33,.21 if n%2 else .26,
                       1.05+n*.51,.47,stone,cap,(x,y))
    course(2.77,2.01,3.65,.21,stone,cap)

    # Arched openings with splayed reveals and individually cut voussoirs.
    def front_panel(contour,y0,y1,mat):
        shell.loft([[(x,y,z) for x,z in contour] for y in (y0,y1)],mat)
    for x in (-2.82,.74):
        spring, radius = 2.71, .47
        upper = [(x+radius*cos(i*pi/10),spring+radius*sin(i*pi/10)) for i in range(11)]
        front_panel([(x-radius,1.57),(x+radius,1.57),*upper], front-.06,front+.02,pane)
        for side in (-1,1):
            course(.085,.12,1.48,1.24,stone,cap,(x+side*.54,front-.085))
        for n in range(7):
            a,b = n*pi/7+.012,(n+1)*pi/7-.012
            outer = .70 if n==3 else .63
            front_panel([(x+r*cos(t),spring+r*sin(t)) for r,t in
                         ((.47,a),(.47,b),(outer,b),(outer,a))],front-.22,front-.04,cap if n==3 else stone)
        course(.63,.20,1.43,.17,stone,cap,(x,front-.13))
        for dx in (-.18,.18):
            shell.cable([(x+dx,front-.09,1.59,.033),(x+dx,front-.09,3.09,.033)],bronze,6)
        shell.cable([(x-.45,front-.10,2.42,.033),(x+.45,front-.10,2.42,.033)],bronze,6)

    # The rear end of the existing rotating shaft enters this stationary gland.
    shell.cable([(-.79,y,2.99,r) for y,r in ((.89,.22),(.94,.38),(1.03,.44),(1.18,.42))],bronze,16)
    # Swept, hipped roof. Broad folded pans change value at the vertical seams.
    roof_rows = [(2.94,2.14,3.83),(2.98,2.18,3.97),(2.58,1.77,4.14),
                 (1.84,1.01,4.94),(1.35,.49,5.51),(1.22,.34,5.59)]
    def roof_corner(w,d,z):
        return [(cx-w,cy-d,z),(cx+w,cy-d,z),(cx+w,cy+d,z),(cx-w,cy+d,z)]
    rings = [roof_corner(*row) for row in roof_rows]
    shell.loft(rings[:2],timber,[shadow])
    for side in range(4):
        next_side = (side+1)%4
        count = 8 if side%2==0 else 6
        def line(t):
            return [tuple(a+t*(b-a) for a,b in zip(row[side],row[next_side])) for row in rings[1:]]
        for i in range(count):
            left,fold,right = line(i/count),line((i+.075)/count),line((i+1)/count)
            for j in range(len(left)-1):
                for a,b,za,zb,mat in ((left,fold,.038,0,bronze),
                                       (fold,right,0,.038,light if (i+side)%4==0 else copper)):
                    first = len(shell.vertices)
                    shell.vertices.extend((p[0],p[1],p[2]+dz) for p,dz in
                                          ((a[j],za),(b[j],zb),(b[j+1],zb),(a[j+1],za)))
                    shell.face(tuple(range(first,first+4)),mat)
    shell.loft([rings[-1],roof_corner(1.20,.33,5.63)],copper)
    # Louvered ridge lantern draws air from the pump room.
    course(1.11,.36,5.53,.47,shadow,shadow)
    for z in (5.66,5.82):
        course(1.16,.41,z,.074,bronze,brass)
    plate(shell,[(1.31,.53,.12,5.98),(1.30,.53,.12,6.08),
                 (.97,.13,.09,6.39)],bronze,[brass,copper],(cx,cy))

    # Low side porch joins the masonry apron. Water returns under it to the basin.
    for n in range(4):
        course(.36,.58,-.38,.69+n*.17,stone,cap,(cx-4.77+n*.56,cy+.15))
    course(.52,.67,.34,.47,stone,cap,(cx-3.00,cy+.15))
    door_x = cx-2.68
    shell.loft([[(x,cy+dy,z) for dy,z in ((-.48,.80),(.48,.80),(.48,2.34),(.31,2.53),(-.31,2.53),(-.48,2.34))]
                for x in (door_x-.05,door_x+.07)],timber)
    for y in (cy-.53,cy+.53):
        course(.14,.11,.80,1.85,stone,cap,(door_x,y))
    course(.29,.70,2.62,.16,cap,cap,(door_x,cy))
    discharge = [(-3.31,1.19,1.85),(-3.31,.86,1.85),(-3.54,.56,1.59),
                 (-3.54,.37,1.28),(-3.54,.18,1.19)]
    shell.cable([(*p,.18) for p in discharge],bronze,10)
    shell.cable([(-3.54,.31,1.24,.23),(-3.54,.15,1.18,.24)],brass,10)
    shell.cable([(-3.54,.14,1.18,.17),(-3.54,.13,1.17,.17)],shadow,10)
    shell.cable([(-3.54,.12,1.17,.12),(-3.54,.04,1.12,.115),
                 (-3.54,-.04,1.01,.10),(-3.54,-.10,.85,.115)],water,8)

    # Three fans of reeds follow the damp, low edge below the steps.
    for n,(x,y) in enumerate([(-5.71,1.54),(-5.28,1.56),(-4.81,1.61)]):
        for j in range(6):
            angle = j*2.39+n*.82
            dx,dy = cos(angle),sin(angle)
            top = 1.29+.17*((j+n)%3)
            shell.blade([(x,y,.61,.038,.023),(x+.12*dx,y+.12*dy,top-.24,.10,.045),
                         (x+.41*dx,y+.41*dy,top,.009,.006)],reed,reed)
    # Build on the far bank in the landscape view. The opposite bank carries
    # the exposed sluice and must keep a clear sightline to the turning buckets.
    axle_y = -.36
    shell.vertices = [(x,2*axle_y-y,z) for x,y,z in shell.vertices]
    shell.faces = [tuple(reversed(face)) for face in shell.faces]
    bank_walk(shell,stone)
    return shell.object("Mill_Pump_House")


def build():
    reset_scene()
    masonry = Sculpture()
    wheel = Sculpture()
    stone = paint("Waterworks ashlar", (.274,.198,.122), .04,.80)
    ochre = paint("Waterworks dressed coping", (.417,.303,.179), .04,.67)
    seam = paint("Waterworks recessed mortar", (.104,.084,.059), .04,.88)
    moss = paint("Waterworks damp moss", (.078,.129,.034), .02,.87)
    timber = paint("Waterworks soaked oak", (.148,.079,.041), .08,.68)
    bronze = paint("Waterworks patinated bronze", (.085,.169,.141), .53,.46)
    brass = paint("Waterworks bearing edges", (.383,.205,.076), .53,.37)
    water = paint("Garden running water", (.022,.176,.133), .21,.24)
    rng = Random(69)

    def slab(x,y,w,d,z,h,material=stone,cap=ochre):
        bevel = min(.10,h*.29)
        profile = [(w,d,z),(w,d,z+h-bevel),(w-.042,d-.042,z+h)]
        if min(w,d)>.9:
            plate(masonry,[(u,v,.27,height) for u,v,height in profile],seam,[material,cap],(x,y))
        else:
            masonry.loft([[(x+u*s,y+v*t,height) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]
                          for u,v,height in profile],seam,[material,cap])

    # The gallery recedes into the uphill bank. Its lower terraces hold water.
    slab(-.16,.22,6.83,2.43,0,.68)
    slab(-2.83,-.55,3.66,1.73,.56,.22,seam,seam)
    for y in (-2.49,1.23):
        for x,w in ((-5.49,.82),(-3.85,.78),(-2.32,.72),(-.72,.83)):
            slab(x,y,w,.23,.59,.47,stone,ochre)
    slab(-6.42,-.59,.24,1.72,.59,.44)
    for x in (-6.62,5.09):
        for y in (-1.90,1.89):
            slab(x,y,.39,.47,.36,.52,stone,stone)

    def sheet(rows):
        first = len(masonry.vertices)
        masonry.vertices.extend(point for row in rows for point in row)
        for i in range(len(rows)-1):
            a = first+i*3
            for j in range(2):
                k = a+j
                masonry.face((k,k+1,k+4,k+3),water)

    sheet([[(x,y,.86) for y in (-2.17,-.56,1.04)] for x in (-6.10,-4.67,-2.89,-.84,1.09)])

    # Two barrel arches support the sloped headrace. Individual wedge blocks
    # reveal the joints on the facade and continue through the barrel vault.
    for x in (1.64,3.89,6.16):
        for y in (-.55,.88):
            slab(x,y,.59,.57,.42,.64,seam,stone)
            for j in range(4):
                slab(x+rng.uniform(-.05,.05),y,.40+rng.random()*.045,.49,1.02+j*.59,.57,stone,stone)
            slab(x,y,.55,.62,3.32,.28,stone,ochre)
    for span in (2.77,5.02):
        for i in range(8):
            a = i*pi/8+.012
            b = (i+1)*pi/8-.012
            loops = [[(span+r*cos(t),y,3.48+r*sin(t))
                      for r,t in ((.71,a),(.71,b),(1.14,b),(1.14,a))]
                     for y in (-1.03,1.48)]
            masonry.loft(loops,ochre if i in (3,4) else stone,[stone])
    for i in range(7):
        x = 1.06+i*.78
        z = 5.52+.044*i
        slab(x,.02,.44,1.35,z-.82,.31,stone,stone)
        for y in (-1.18,1.19):
            slab(x,y,.403,.22,z-.55,.42,stone,ochre)
            if i%2==0:
                slab(x+.07,y-.07,.24,.22,z-.64,.091,moss,moss)
    sheet([[(x,y,z) for y in (-.91,.01,.96)] for x,z in
           ((6.18,5.39),(3.88,5.26),(1.27,5.114),(.85,5.09))])
    # Water leaves the lip in the wheel's plane and runs out through the basin.
    sheet([[(x,y,z) for y in (-.98,-.36,.28)] for x,z in
           ((1.05,5.101),(.73,5.07),(.48,4.82),(.04,4.13),(-.42,2.49),(-.68,.84))])

    # The rear bearing is built into the gallery. Two cheeks support the
    # exposed front bearing while leaving the millrace visible beneath it.
    for x,y in ((-.79,1.00),(-1.63,-1.83),(.09,-1.83)):
        slab(x,y,.58,.49,.64,.39,stone,stone)
        for i in range(3):
            slab(x,y,.41-.025*i,.39,1.015+i*.55,.54,stone,stone)
    masonry.cable([(x,y,z,.21) for x,y,z in
                   ((-1.66,-1.82,2.49),(-1.28,-1.77,2.75),(-.79,-1.72,2.95),
                    (-.29,-1.77,2.75),(.14,-1.82,2.49))],stone,6)
    for y0,y1 in ((-1.96,-1.50),(.77,1.27)):
        masonry.cable([(-.79,y0,2.99,.29),(-.79,y1,2.99,.25)],brass,10)
    for x in (-5.79,-3.57,-.61,1.90,4.73,5.59):
        y = -1.83 if x>0 else -2.44
        z = 5.22 if x>0 else .98
        masonry.blade([(x,y,z,.051,.023),(x+.11,y-.10,z+.24,.087,.032),
                       (x+.29,y-.17,z+.32,.016,.008)],moss,stone)

    def radial(angle,r,y):
        return (r*cos(angle),y,r*sin(angle))

    for i in range(10):
        angle = i*tau/10
        for depth in (-.51,.49):
            loops = [[radial(a,r,y) for r,y in ((1.80,depth-.079),(2.02,depth-.079),
                                               (2.02,depth+.079),(1.80,depth+.079))]
                     for a in (angle+.012,angle+tau/10-.012)]
            wheel.loft(loops,timber,[bronze])
        # Broad radial scoops link the two hoops.
        loops = [[radial(angle+a,r,y) for r,a in ((1.45,-.034),(2.02,-.060),
                                                 (1.98,.018),(1.51,.074))]
                 for y in (-.50,.50)]
        wheel.loft(loops,brass,[timber])
        if i%2==0:
            spoke = []
            for r,w in ((.25,.26),(1.27,.11),(1.90,.13)):
                spoke.append([(r*cos(angle)-d*sin(angle),y,r*sin(angle)+d*cos(angle))
                              for d,y in ((-w,-.29),(w,-.29),(w,.28),(-w,.28))])
            wheel.loft(spoke,timber,[timber,bronze])
    wheel.cable([(0,-1.40,0,.15),(0,-.61,0,.15),(0,-.51,0,.37),(0,-.34,0,.41),
                 (0,.38,0,.35),(0,.49,0,.16),(0,1.59,0,.16)],brass,12)

    base = masonry.object("heliostat-waterworks")
    rotor = wheel.object("Sluice_Wheel")
    rotor.parent = base
    rotor.location = (-.79,-.36,2.99)
    house = pump_house(stone,ochre,bronze,brass,timber,water)
    house.parent = base
    objects = [base,rotor,house]
    triangles = 0
    for obj in objects:
        finish_surface(obj,reach=.66)
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)
    if triangles>6800:
        raise ValueError(f"Waterworks: {triangles} triangles exceeds 6800")
    print(f"ASSET {base.name} · {triangles}/6800 triangles")
    folder = MODELS/"scenery"
    export(base.name,objects,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(base.name+".blend")),compress=True)
    render("scenery/"+base.name,model=base)


if __name__ == "__main__":
    build()
