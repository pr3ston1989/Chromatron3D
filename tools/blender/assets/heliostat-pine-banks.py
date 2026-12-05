"""Model the limestone pineta around the cultivated Heliostat Garden."""
from math import cos, hypot, pi, sin, tau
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
    rng = Random(829)
    limestone = paint('Hillside exposed limestone', (.32, .254, .162), .015, .89)
    seams = paint('Hillside ochre bedding', (.192, .142, .095), .015, .93)
    thyme = paint('Hillside thyme turf', (.144, .177, .072), .01, .94)
    bark = paint('Stone pine russet bark', (.172, .077, .035), .01, .85)
    needles = paint('Stone pine needle pads', (.063, .159, .075), .005, .80)
    herbs = paint('Silver sage leaves', (.183, .248, .139), .01, .90)
    lavender = paint('Wild lavender blossom', (.278, .161, .310), .01, .84)

    # The crown of each scarp slopes back into the existing hillside. Taper
    # the exposed rock to buried tips, instead of ending in a cut-off wall.
    ledge_sites = []
    def scarp(path, width, relief):
        rows = []
        for i, (x, y) in enumerate(path):
            ax, ay = path[max(0, i-1)]
            bx, by = path[min(len(path)-1, i+1)]
            distance = hypot(bx-ax, by-ay)
            nx, ny = -(by-ay)/distance, (bx-ax)/distance
            taper = sin(pi*i/(len(path)-1))**.62
            ledge = rng.uniform(.72, 1.15)*relief*taper
            row = []
            for offset, height in [(-.38, -.45), (-.18, .24*ledge), (-.10, .51*ledge),
                                   (-.16, .58*ledge), (-.08, .68*ledge), (0, .92*ledge),
                                   (.16, ledge), (.50, .79*ledge), (1.0, -.49)]:
                xx, yy = x+nx*width*offset, y+ny*width*offset
                row.append((xx, yy, soil(xx, yy)+height-.32*(1-taper)))
            rows.append(row)
            if 0 < i < len(path)-1:
                # Broken courses project out of the parent rock. Their long
                # axes follow the face, rather than all pointing downhill.
                for step in (0, 1):
                    offset = -.17-.13*step
                    xx, yy = x+nx*width*offset, y+ny*width*offset
                    ledge_sites.append((xx, yy, abs(width)*(.27-.10*step), nx, ny,
                                        ledge*(.34-.18*step)))
        stride = len(rows[0])
        first = len(mesh.vertices)
        for j, row in enumerate(rows):
            mesh.vertices.extend(row)
            if j:
                a = first+(j-1)*stride
                for k, finish in enumerate([thyme, limestone, seams, limestone,
                                            limestone, limestone, thyme, thyme]):
                    # Individual triangles follow the undulating terrain.
                    mesh.face((a+k, a+stride+k, a+k+1), finish)
                    mesh.face((a+k+1, a+stride+k, a+stride+k+1), finish)

    scarp([(20, 42), (15, 41), (10, 39), (6.2, 39.5), (1.4, 38), (-3.8, 39),
           (-8, 38), (-14, 37), (-18, 35), (-22, 32), (-25, 30)], -8.1, 4.8)
    scarp([(-26, 31), (-25, 26), (-27, 21), (-24.8, 16), (-25.1, 11),
           (-26.5, 6), (-28, 2), (-28.5, -4), (-30.5, -8), (-32, -14)], -5.8, 3.2)
    scarp([(35, -25), (30, -24), (25, -24.8), (21, -25), (18, -24),
           (13.5, -24.6), (9, -26), (3, -28)], 5.2, 2.6)
    banks = BVHTree.FromPolygons(mesh.vertices, mesh.faces)
    def surface(x, y):
        point = banks.ray_cast((x, y, 60), (0, 0, -1))[0]
        return max(soil(x, y), point.z) if point is not None else soil(x, y)

    for x, y, length, nx, ny, height in ledge_sites:
        # A long chipped block and two beds of contrasting stone. Each foot
        # is below grade, including on the steep side of a bent scarp.
        front = rng.uniform(.40, .80)*length
        outline = [(-.98,-.28),(-.76,-.81),(-.24,-1.),(.52,-.87),
                   (1.,-.30),(.80,.65),(.08,.98),(-.83,.56)]
        contour = [(a*rng.uniform(.87,1.14), b*rng.uniform(.80,1.12)) for a,b in outline]
        top = max(surface(x,y)+.12, soil(x,y)+height)
        tilt = rng.uniform(-.24,.19)
        rings = []
        for spread, lift in [(.75,-1.),(1.,-.28),(.92,-.13),(.84,0.)]:
            ring = []
            for a,b in contour:
                xx,yy=x+(ny*a*length+nx*b*front)*spread,y+(-nx*a*length+ny*b*front)*spread
                z=soil(xx,yy)-.33 if lift==-1. else top+length*(lift+tilt*a+.07*b)
                ring.append((xx,yy,z))
            rings.append(ring)
        mesh.loft(rings,limestone,[limestone,seams,limestone])

    def crown(x, y, z, radius, turn):
        # A scalloped umbrella pad has a flattened sunlit back and a darker,
        # hanging rim. Vary both lobes and winding to avoid repeated spheres.
        n = 16
        outline = [rng.uniform(.96, 1.19) if i%2 else rng.uniform(.71, .90) for i in range(n)]
        edge = [rng.uniform(-.13, .13) for _ in outline]
        rings = []
        for height, spread, twist in [(-.29, .41, -.08), (-.23, .86, 0),
                                      (.035, 1, .05), (.31, .76, .13), (.45, .29, .20)]:
            ring = []
            for i, r in enumerate(outline):
                a = turn+tau*i/n+twist
                ring.append((x+radius*(spread*r*cos(a)+height*.19),
                             y+radius*.82*spread*r*sin(a),
                             z+radius*(height+edge[i]*spread+.065*cos(a))))
            rings.append(ring)
        mesh.loft(rings, needles)

    def pine(x, y, h, turn):
        z = surface(x, y)
        lean = .18*h
        dx, dy = cos(turn), sin(turn)
        fork = (x+dx*lean, y+dy*lean, z+.59*h)
        mesh.cable([(x, y, z-.32, h*.084), (x+.18*lean*dx, y+.18*lean*dy, z+.22*h, h*.064),
                    (*fork, h*.049), (x+.77*dx*lean, y+.77*dy*lean, z+.86*h, h*.025)], bark, 8)
        for i in range(5):
            angle = turn+tau*i/5+rng.uniform(-.19, .19)
            reach = h*rng.uniform(.25, .48)
            ex, ey = fork[0]+reach*cos(angle), fork[1]+reach*sin(angle)
            ez = z+h*rng.uniform(.79, .99)
            mesh.cable([(*fork, h*.039), (fork[0]+.68*reach*cos(angle), fork[1]+.68*reach*sin(angle),
                        ez-h*.165, h*.027), (ex, ey, ez, h*.012)], bark, 6)
            crown(ex, ey, ez, h*rng.uniform(.245, .35), angle)
        crown(fork[0], fork[1], z+1.015*h, h*.32, turn)

    # Tall pines form a broken skyline behind the glasshouse. Lower pairs
    # mark bends in the western path and the return bank beyond the mill.
    for tree in [(-23.3, 18.4, 6.7, 2.1), (-26.8, 15.0, 4.5, 1.5), (-26.2, 6, 4.8, 2.7),
                 (-28.9, -5.4, 6.3, 1.85), (-16.4, 37, 7.3, 2.1), (-13.6, 39.4, 5.1, 2.55),
                 (-3.5, 39.8, 8.3, 1.75), (5.8, 40.3, 5.9, 2.4), (12.2, 43.1, 7.1, 1.8),
                 (33.4, -26.4, 6.3, 2.15), (26.4, -25.6, 5.0, 2.5), (12.9, -26.5, 4.85, 1.8)]:
        pine(*tree)

    # Flowering drifts follow the contours at the feet of the three banks.
    for cx, cy, orientation in [(-22.8, 15.2, 1.3), (-24.1, 4.9, 1.6), (-26.4, -8.0, 1.9),
                                (-12.3, 34.6, .35), (7.5, 36.2, .15), (22.5, -22.4, -.18)]:
        for j in range(13):
            along = (j-6)*.69
            cross = rng.uniform(-.82, .82)
            x = cx+along*cos(orientation)-cross*sin(orientation)
            y = cy+along*sin(orientation)+cross*cos(orientation)
            z = surface(x, y)
            for k in range(5):
                a = rng.uniform(0, tau)
                reach = rng.uniform(.25, .59)
                xx, yy = x+reach*cos(a), y+reach*sin(a)
                h = rng.uniform(.36, .86)
                base = len(mesh.vertices)
                mx, my = (x+xx)/2, (y+yy)/2
                mesh.vertices.extend([(x,y,z-.07), (mx-.14*sin(a),my+.14*cos(a),z+h*.42),
                                      (mx,my,z+h*.60), (mx+.14*sin(a),my-.14*cos(a),z+h*.42),
                                      (xx,yy,z+h)])
                for face in [(0,2,1), (0,3,2), (1,2,4), (2,3,4)]:
                    mesh.face(tuple(base+i for i in face), herbs)
                if k%2 == 0:
                    base=len(mesh.vertices)
                    mesh.vertices.append((xx,yy,z+h-.14))
                    for j in range(5):
                        angle=a+tau*j/5
                        mesh.vertices.append((xx+.10*cos(angle),yy+.085*sin(angle),z+h+.045))
                    mesh.vertices.append((xx+.038,yy,z+h+.27))
                    for j in range(5):
                        first,last=base+1+j,base+1+(j+1)%5
                        mesh.face((base,last,first),lavender)
                        mesh.face((first,last,base+6),lavender)

    floor = min(p[2] for p in mesh.vertices)
    mesh.vertices = [(x, y, z-floor) for x, y, z in mesh.vertices]
    name = 'heliostat-pine-banks'
    obj = mesh.object(name)
    finish_surface(obj, reach=.64)
    for poly in obj.data.polygons:
        if obj.data.materials[poly.material_index] == needles:
            poly.use_smooth = True
            # Bake the variation into the existing cavity attribute. Tree
            # shadows stay cool while upward-facing needles catch warm sun.
            up = max(0, poly.normal.z)
            light = .81 + .19*up
            colors = obj.data.color_attributes.active_color.data
            for idx in poly.loop_indices:
                value = colors[idx].color[0]
                colors[idx].color = (value*light*(.77+.23*up), value*light,
                                     value*(.98-.19*up), 1)
    export_model(obj, 22500, folder, preserve_shading=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')), compress=True)
    print(f'{name} anchor {floor:.4f}')


if __name__ == '__main__':
    build()
