"""Folded basalt galleries, quartz in exposed joints and littoral breccia."""
from math import cos, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder/'grotto-terrain.blend')) as (_, lib):
        lib.meshes = ['grotto-terrain']
    terrain = lib.meshes[0]
    rock = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                                [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def floor(x, y):
        return rock.ray_cast((x, y, 80), (0, 0, -1))[0].z-40

    mesh = Sculpture()
    rng = Random(2137)
    basalt = paint('Cleaved basalt', (.034,.040,.075), .07, .70)
    crust = paint('Damp basalt lip', (.079,.086,.152), .15, .41)
    vein = paint('Fluorite vein', (.124,.166,.223), .18, .38)
    quartz = paint('Glacial quartz', (.050,.236,.34), .18, .24)
    tip = paint('Water clear termination', (.21,.45,.53), .23, .16)

    def spur(x,y,r,h,lean):
        # A broken column widens into a foot that wraps around the slope.
        # The slanted cap and the seams follow the same fracture.
        phase = rng.random()*tau
        top = min(-1.6,floor(x,y)+h)
        tilt = rng.uniform(-.57,.57)
        outline = [(cos(phase+i*tau/7)*rng.uniform(.83,1.15),
                    sin(phase+i*tau/7)*rng.uniform(.69,1.)) for i in range(7)]
        rings = []
        for lift,spread in [(0,1.3),(.28,1.),(.64,.85),(.69,.89),(.86,.64),(1.,.28)]:
            row = []
            for dx,dy in outline:
                xx = x+r*(dx*spread+lean*lift)
                yy = y+r*(dy*spread+.15*lift)
                foot = floor(xx,yy)-.56
                height = min(-1.05,top+r*(tilt*dx+.15*sin(3*dy+phase)))
                row.append((xx,yy,foot+(height-foot)*lift))
            rings.append(row)
        joint = vein if h>8 and phase<2.8 else crust
        mesh.loft(rings,basalt,[basalt,basalt,joint,basalt,crust])

    # Two discontinuous ribs leave a channel through the distant vault.
    # Each larger mass breaks down towards the opening into shorter flutes.
    for x,y,r,h,lean in [(-31,34,8,12,.26),(-19,43,9,16,.21),(-5,47,7,9,.16),
                          (11,40,8,11,-.34),(22,47,9,15,-.30),(35,53,8,12,-.20),
                          (-11,65,13,16,.21),(9,72,11,14,.32),(48,69,12,16,-.25),
                          (59,8,10,14,.29),(48,-14,9,15,-.28),(34,-35,7,12,-.14),
                          (15,-41,10,14,-.16),(-1,-51,9,13,.22),(-25,-38,8,10,.26),
                          (-42,-22,9,14,-.31),(-52,3,10,12,.18),(-43,21,8,14,.22)]:
        spur(x,y,r,h,lean)
        a = Vector((-x,-y)).normalized()
        for side in (-1,0,1):
            d = r*rng.uniform(.68,1.03)
            spur(x+d*a.x+side*r*.61*a.y, y+d*a.y-side*r*.61*a.x,
                 r*rng.uniform(.31,.53),h*rng.uniform(.42,.93),lean)

    def bloom(x,y,size,azimuth):
        # The mother prism and its twins fork from one fracture, with
        # individual foot heights even on the steep side of a pool.
        for i in range(6):
            a = azimuth+i*2.40
            length = size*(1. if i==0 else rng.uniform(.29,.80))
            width = length*rng.uniform(.11,.18)
            tilt = .18 if i==0 else rng.uniform(.39,1.08)
            xx, yy = x+.14*size*tilt*cos(a), y+.14*size*tilt*sin(a)
            base = Vector((xx,yy,floor(xx,yy)-.08*length))
            axis = Vector((tilt*cos(a),tilt*sin(a),1.)).normalized()
            side = Vector((-sin(a),cos(a),0))
            cross = axis.cross(side)
            rings = []
            for t,spread in [(0,.72),(.37,1.),(.78,.89),(1.,.048)]:
                ring = []
                for j in range(6):
                    phase = j*tau/6+.19*i
                    u = t+(.054*cos(3*phase) if t==.78 else 0)
                    ring.append(tuple(base+axis*(u*length)+
                                      (side*cos(phase)+cross*sin(phase))*spread*width))
                rings.append(ring)
            mesh.loft(rings,basalt,[crust,quartz,tip])

    for site in [(-11.8,-3.0,2.1,1.),(-13.3,-1.7,1.22,2.7),(-12.4,4.2,2.4,-.8),
                 (-14.4,5.3,1.58,.4),(12.3,-2.,2.15,1.3),(14.6,-2.8,1.35,.8),
                 (9.5,-13.,1.4,.5),(6.3,-12.4,2.5,-.4),(4.9,-12.9,1.1,-.8),
                 (-4.2,13.,2.3,.54),(-5.65,13.4,1.2,.9),(10.,31.,4.7,.4),
                 (-7.2,32.,6.2,2.),(32.,-11.5,4.,1.9),(32.,-13.,2.96,2.1),
                 (25.,22.,2.4,-.23),(-25.,-19.,4.7,-1.),(-23.,-17.,2.8,1.2)]:
        bloom(*site)
        x,y,h,angle = site
        for j in range(3):
            t = angle+j*2.3
            r = h*rng.uniform(.09,.20)
            spur(x+.34*h*cos(t),y+.34*h*sin(t),r,r*rng.uniform(.58,1.4),.15)
        # A continuous matrix joins the twins even on broken ground.
        spur(x,y,.29*h,.24*h,.05)

    bottom = min(z for x,y,z in mesh.vertices)
    mesh.vertices = [(x,y,z-bottom) for x,y,z in mesh.vertices]
    obj = mesh.object('grotto-colonnade')
    finish_surface(obj,reach=.47)
    export_model(obj,16500,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'grotto-colonnade.blend'),compress=True)
    print(f'Colonnade anchor {bottom:.5f}')


if __name__ == '__main__':
    build()
