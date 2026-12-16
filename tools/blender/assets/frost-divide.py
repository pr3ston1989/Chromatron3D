"""Glacier terminus, stair-stepped seracs and exposed rock divides."""
from math import cos, sin, pi, hypot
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
    with bpy.data.libraries.load(str(folder/'frost-terrain.blend')) as (_, library):
        library.meshes = ['frost-terrain']
    terrain = library.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def floor(x,y):
        return bed.ray_cast((x,y,80),(0,0,-1))[0].z-40

    mesh = Sculpture()
    rng = Random(829)
    dark = paint('Polar headwall schist', (.085,.12,.19), .035,.78)
    snow = paint('Polar powder cornice', (.66,.76,.81), .01,.82)
    firn = paint('Polar dense firn', (.34,.50,.61), .03,.59)
    blue = paint('Serac deep ice', (.014,.12,.19), .08,.28)
    aqua = paint('Serac fracture', (.035,.33,.41), .11,.22)

    # Each windward rib starts below the local snow line. The overhanging
    # lee cornice and sharp shoulders follow the same broken ridgeline.
    ridges = []
    def divide(path, width, step):
        begin = len(mesh.faces)
        stations = []
        for (x,y,h),(xx,yy,hh) in zip(path,path[1:]):
            count = max(3,round(hypot(xx-x,yy-y)/step))
            for i in range(count):
                t = i/count
                stations.append((x+(xx-x)*t,y+(yy-y)*t,h+(hh-h)*t))
        stations.append(path[-1])
        cross = [(-1,0),(-.74,.16),(-.51,.31),(-.24,.63),(-.08,.91),
                 (.04,1),(.025,.92),(.21,.60),(.43,.39),(.72,.15),(1,0)]
        stride = len(cross)
        for i,(x,y,h) in enumerate(stations):
            ax,ay,_ = stations[max(0,i-4)]
            bx,by,_ = stations[min(i+4,len(stations)-1)]
            span = hypot(bx-ax,by-ay)
            tx,ty = (bx-ax)/span,(by-ay)/span
            start = len(mesh.vertices)
            flute = .65*sin(i*1.78)+.35*sin(.75*i)
            peak = min(-1.35,floor(x,y)+h*.79-.7+flute*.68)
            for j,(d,fraction) in enumerate(cross):
                off = d*width+flute*width*.081+sin(i*.46)*.84
                shift = abs(d)*width*.12*sin(i*.27)+rng.uniform(-.13,.13)
                xx,yy = x-ty*off+tx*shift,y+tx*off+ty*shift
                bottom = floor(xx,yy)-.84
                groove = (.105*flute+rng.uniform(-.041,.041))*sin(fraction*pi)
                z = bottom+(peak-bottom)*(fraction+groove)
                mesh.vertices.append((xx,yy,z))
                if i and j:
                    k = start+j
                    mat = snow if j in (5,6) else firn if j in (1,10) else dark
                    mesh.face((k-stride-1,k-1,k),mat)
                    mesh.face((k-stride-1,k,k-stride),mat)
        ridges.append(range(begin,len(mesh.faces)))

    divide([(-56,12,0),(-50,-2,11),(-43,-9,7),(-37,-16,16),(-27,-22,8),
            (-18,-28,13),(-9,-32,7),(-2,-34,14),(6,-37,6),(16,-40,0)],8.6,1.)
    divide([(-75,25,0),(-72,4,14),(-64,-14,8),(-54,-27,22),(-42,-33,10),
            (-34,-45,16),(-18,-53,7),(0,-58,17),(14,-60,9),(31,-53,0)],13,1.6)
    divide([(-68,5,0),(-57,23,11),(-46,31,7),(-32,43,17),(-17,51,9),
            (-5,54,14),(13,52,5),(21,50,16),(40,47,0)],10,1.4)
    divide([(60,47,0),(62,25,15),(60,12,9),(55,-4,19),(53,-24,7),
            (42,-36,13),(27,-54,0)],11,1.4)

    # A sheared ice tongue. Adjacent slabs share a flow direction but split
    # at staggered heights. A chipped lip separates snow from compressed ice.
    contour = [(-.98,-.53),(-.67,-1.),(.19,-.96),(.84,-.81),(1.,-.24),
               (.82,.77),(.47,.95),(-.56,.90),(-1.,.51)]

    crystals = {}
    def serac(x,y,a,w,d,h):
        ca,sa = cos(a),sin(a)
        lean = rng.uniform(-.36,.40)
        slope = rng.uniform(-.54,.48)
        crest = min(-1.48,floor(x,y)+h)
        rings = []
        chips = [rng.uniform(.83,1.12) for _ in contour]
        start = len(mesh.vertices)
        for level,span in [(0,1.32),(.48,1.),(.82,.85),(.9,.90),(.97,.76),(1.,.44)]:
            row = []
            for (u,v),chip in zip(contour,chips):
                du = w*(u*chip*span+lean*level)
                dv = d*(v*chip*span+.13*level)
                xx,yy = x+du*ca-dv*sa,y+du*sa+dv*ca
                crown = min(-.92,crest+h*(.07*chip+slope*.52*u+.085*v))
                foot = min(floor(xx,yy)-.40,crown-h*.32)
                row.append((xx,yy,foot+(crown-foot)*level))
                crystals[start+len(rings)*len(contour)+len(row)-1] = (lean+.5,level)
            rings.append(row)
        mesh.loft(rings,snow,[blue,aqua if lean<.18 else blue,aqua,firn,snow])

    def tongue(x,y,a,count,step,height):
        for i in range(count):
            t = i/(count-1)
            w = step*rng.uniform(.51,.83)
            h = height*(.41+.59*sin(pi*t))*rng.uniform(.68,1.24)
            angle = a+.29*sin(t*4.8)
            u,v = step*i,1.54*sin(t*4.8)
            xx,yy = x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)
            serac(xx,yy,angle,w,step*1.18,h)
            serac(xx+step*sin(angle),yy-step*cos(angle),angle+.32,
                  w*.52,step*.63,h*rng.uniform(.27,.58))

    tongue(-31,5,-1.16,9,2.38,8.2)
    tongue(-17,-18,-.34,8,2.08,6.6)
    tongue(16,-24,.06,6,2.,4.7)
    tongue(33,18,.97,7,2.46,6.9)
    tongue(-31,12,.46,6,1.92,5.1)
    # Fallen fragments fan out along the margin, clear of the service runs.
    for x,y,a in [(-18,-6,.82),(-23,-10,.20),(-10,-16,.34),(4,-18,-.3),
                  (-24,5,-1.3),(14,-16,.53),(29,13,.8)]:
        for i in range(5):
            spread = rng.uniform(.26,.83)
            u,off = [(0,0),(.68,.27),(-.58,.42),(.18,-.56),(1.38,-.16)][i]
            serac(x+u*cos(a)-off*sin(a),y+u*sin(a)+off*cos(a),a+rng.random(),
                  spread,spread*.68,spread*rng.uniform(.54,1.44))

    anchor = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,z-anchor) for x,y,z in mesh.vertices]
    obj = mesh.object('frost-divide')
    # The strips are open underneath. Blender's closed-mesh normal repair
    # can orient an entire strip towards the bed. Use signed footprint area.
    for indices in ridges:
        faces = [obj.data.polygons[i] for i in indices]
        if sum(poly.area*poly.normal.z for poly in faces)<0:
            for poly in faces:
                poly.flip()
    obj.data.update()
    finish_surface(obj,reach=.65)
    for poly in obj.data.polygons:
        mat = obj.data.materials[poly.material_index]
        if mat == dark:
            poly.use_smooth = True
        if mat in (aqua,blue):
            for idx in poly.loop_indices:
                obj.data.uv_layers.active.data[idx].uv = crystals[obj.data.loops[idx].vertex_index]
    export_model(obj,19000,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'frost-divide.blend'),compress=True)
    print(f'Divide anchor {anchor:.5f}')


if __name__ == '__main__':
    build()
