"""Dry stone terraces and cypress windbreaks on both sides of the valley."""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder / 'heliostat-terrain.blend')) as (_, library):
        library.meshes = ['heliostat-terrain']
    terrain = library.meshes[0]
    ground = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                                   [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def soil(x, y):
        return ground.ray_cast((x, y, 100), (0, 0, -1))[0].z - 40

    mesh = Sculpture()
    rng = Random(412)
    wall = paint('Belvedere dry stone', (.234, .165, .093), .01, .88)
    cap = paint('Belvedere sunlit coping', (.39, .31, .19), .02, .76)
    grass = paint('Belvedere pasture', (.132, .158, .041), .01, .93)
    olive = paint('Belvedere hedge foliage', (.093, .146, .046), .01, .89)
    dark = paint('Belvedere cypress foliage', (.018, .078, .041), .01, .84)
    bark = paint('Belvedere cypress bark', (.108, .061, .031), .01, .94)

    def cypress(x, y, z, height):
        # A narrow, wind-combed crown with a ragged skirt and swept tips.
        height = min(height, -1.2-z)
        mesh.lathe([(x, y, z-.38, .19, .19), (x, y, z+.37*height, .13, .13)], bark, 5)
        rings = []
        width = rng.uniform(.121, .160)*height
        bend = rng.uniform(.12, .51)
        for lift, spread in [(.15,.43), (.25,1), (.48,.82), (.74,.56), (.95,.23), (1,.05)]:
            ring = []
            for j in range(7):
                angle = j*tau/7+.68*lift
                radius = width*spread*rng.uniform(.81, 1.18)
                ring.append((x+radius*cos(angle)+bend*lift**2, y+radius*sin(angle),
                             z+lift*height+rng.uniform(-.17,.17)*spread))
            rings.append(ring)
        mesh.loft(rings, dark)

    def terrace(start, end, bank, phase, relief, groves):
        # A continuous ledge follows a contour. Both ends taper into the soil.
        count = round((end-start)/1.6)
        side = 1 if bank > 0 else -1
        def line(t):
            x = start+t*(end-start)
            y = bank+2.6*sin(.119*x+phase)+.76*cos(.25*x+phase)
            h = relief*sin(pi*t)**.65
            return x, y, soil(x,y)+h-.25

        rows = []
        for j in range(count+1):
            x,y,z = line(j/count)
            row = []
            for offset, level in [(-.55,None),(-.18,-.34),(-.26,-.23),(-.21,0),
                                  (.32,0),(.38,-.16),(3.25,-.11),(6.,None)]:
                yy = y+side*offset
                bottom = soil(x, yy)-.52
                row.append((x, yy, bottom if level is None else max(bottom+.12, z+level)))
            rows.append(row)
        for a,b in zip(rows,rows[1:]):
            k = len(mesh.vertices)
            mesh.vertices.extend(a+b if side > 0 else b+a)
            for j,mat in enumerate([wall,wall,cap,cap,wall,grass,olive]):
                mesh.face((k+j,k+j+8,k+j+9,k+j+1),mat)
        for t, number, length in groves:
            for j in range(number):
                x,y,z = line(t+j*2.35/(end-start))
                yy = y+side*rng.uniform(1.,2.8)
                cypress(x,yy,max(soil(x,yy),z-.15),length*rng.uniform(.69,1.08))

    terrace(-39, 12, -23.8, .2, 3.2, [(.10,4,6.7),(.47,3,7.6),(.72,5,5.9)])
    terrace(-28, 43, -34.6, 2.4, 5.2, [(.12,4,6.8),(.44,5,8.2),(.79,3,6.3)])
    terrace(-47, 42, -47., .9, 6., [(.18,5,9.),(.52,3,8.3),(.72,9,7.4)])
    terrace(-19, 51, 35., 1.8, 3.1, [(.13,5,6.),(.48,4,7.4),(.85,3,8.)])
    terrace(-30, 55, 51., .4, 5.8, [(.15,6,6.),(.44,7,9.),(.74,4,7.3)])

    # Follow the clipped corners and yaw of the collector's 1.25x paving.
    # The orchard walk meets the uphill corner, the others span a steep bank.
    def ledge(a, b, chamfer, level):
        points = []
        for u,v in [(a,b-chamfer),(a-chamfer,b),(-a+chamfer,b),(-a,b-chamfer),
                    (-a,-b+chamfer),(-a+chamfer,-b),(a-chamfer,-b),(a,-b+chamfer)]:
            x = -10.5+cos(.26)*u+sin(.26)*v
            y = 13.4-sin(.26)*u+cos(.26)*v
            points.append((x,y,min(-11.,soil(x,y)-.65) if level is None else level))
        return points

    mesh.loft([ledge(4.46,3.32,1.,None), ledge(4.21,3.08,.96,-9.6),
               ledge(4.42,3.21,1.,-9.37), ledge(4.42,3.21,1.,-9.22),
               ledge(4.22,3.09,1.,-9.05)], wall, [wall,wall,cap,wall])

    # The upper and lower basins overhang the sloping ends of the spring.
    # Carry their rock beds down to grade in the spring's local axes.
    for cx,cy,radius in [(-3.45,.44,1.82), (3.2,-.32,1.64)]:
        rings = []
        for width,z in [(1.07,None),(.93,-9.94),(1.,-9.82),(1.,-9.66),(.94,-9.31)]:
            ring = []
            for j in range(12):
                angle = j*tau/12+pi/12
                u = 1.27*(cx+radius*width*cos(angle))
                v = 1.27*(cy+2.64*width*sin(angle))
                x = 9.7+cos(.68)*u+sin(.68)*v
                y = -15.8-sin(.68)*u+cos(.68)*v
                ring.append((x,y,min(-10.25,soil(x,y)-.42) if z is None else z))
            rings.append(ring)
        mesh.loft(rings, wall, [wall,wall,cap,wall])

    # Clipped myrtle along the outer edges of the two channels. Keep a gap
    # around the wheel so the brass, moving paddles and water stay readable.
    for ax,ay,bx,by,count in [(11.,1.98,17.4,1.98,9),(22.5,.4,27.,-.28,7),
                              (-5.9,11.8,-5.1,14.4,5),(-15.6,9.3,-16.8,5.1,6)]:
        for j in range(count):
            x = ax+(bx-ax)*j/(count-1)+rng.uniform(-.12,.12)
            y = ay+(by-ay)*j/(count-1)+rng.uniform(-.19,.19)
            z = soil(x,y)
            r = rng.uniform(.47,.81)
            mesh.lathe([(x,y,z-.43,r*.66,r*.68),(x,y,z+r*.56,r,r*.93),
                        (x+.08,y,z+r*1.14,r*.78,r*.67),(x,y,z+r*1.39,r*.27,r*.23)],
                       olive,7,ribs=3,relief=.14,phase=j*1.3)

    floor = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,z-floor) for x,y,z in mesh.vertices]
    name = 'heliostat-belvedere'
    obj = mesh.object(name)
    finish_surface(obj, reach=.55)
    export_model(obj, 12000, folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')), compress=True)
    print(f'{name} anchor {floor:.5f}')


if __name__ == '__main__':
    build()
