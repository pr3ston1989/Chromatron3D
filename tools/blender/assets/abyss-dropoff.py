"""Reef pass around the pressure station. Author in campaign XZ, metres."""
from math import sin, cos, tau, pi
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS/'scenery'
    rng = Random(6904)
    with bpy.data.libraries.load(str(folder/'abyss-terrain.blend')) as (_, data):
        data.meshes = ['abyss-terrain']
    bed = data.meshes[0]
    tree = BVHTree.FromPolygons([v.co.copy() for v in bed.vertices],
                                [list(p.vertices) for p in bed.polygons])
    bpy.data.meshes.remove(bed)

    def floor(x,z):
        return tree.ray_cast((x,-z,80),(0,0,-1))[0].z-40

    reef = Sculpture()
    marl = paint('Reef wall marl',(.045,.100,.122),.03,.82)
    cave = paint('Reef wall shade',(.017,.039,.074),.06,.9)
    crust = paint('Reef wall crust',(.088,.155,.145),.02,.75)
    crown = paint('Reef wall cap',(.159,.212,.176),.02,.88)
    fold = paint('Foliose coral flutes',(.295,.069,.113),.03,.64)
    rim = paint('Foliose coral polyps',(.94,.317,.15),.03,.47,.16)
    frond = paint('Laminaria stipe',(.012,.098,.092),.03,.66)
    blade = paint('Laminaria blade',(.027,.235,.141),.03,.53)
    tip = paint('Laminaria margins',(.19,.475,.21),.02,.61,.038)

    # Narrow pedestals, wave-cut grooves and overhanging mushroom heads.
    # Receding groups leave two sandy channels open through the back wall.
    def spur(x,z,rx,rz,rise,count=10):
        outline = []
        for j in range(count):
            angle = j*tau/count+rng.uniform(-.135,.135)
            k = rng.uniform(.72,1.12)
            outline.append((rx*k*cos(angle),rz*k*sin(angle),rng.uniform(-.069,.069)))
        base = floor(x,z)
        top = min(-1.85,base+rise)
        tilt = rng.uniform(-.38,.38)
        rings = []
        for w,t in [(1.13,0),(.93,.22),(.64,.52),(.75,.59),(.69,.66),(.86,.78),
                    (.83,.86),(.63,.97),(.39,1)]:
            row = []
            for u,v,crack in outline:
                xx,zz = x+w*u+tilt*rx*t,z-w*v+.21*rz*sin(5*t)
                low = floor(xx,zz)-.92
                y = low+(top-low)*t+rise*crack*t+.33*u*t
                row.append((xx,-zz,min(-1.12,y)))
            rings.append(row)
        reef.loft(rings,cave,[marl,cave,crust,marl,cave,crust,marl,crown])

    for x,z,r,h in [(-45,-8,7.3,14),(-41,-21,6.6,10),(-34,-29,6,14),(-22,-43,9,13),
                    (-9,-48,8,11),(12,-39,8,13),(23,-36,6.9,10),(39,-24,8,15),
                    (46,-6,9,12),(44,14,7,10),(32,30,9,13),(17,42,11,15),
                    (-4,36,7,11),(-19,34,8,14),(-37,23,8,13),(-45,9,7,9)]:
        spur(x,z,r,.79*r,h)
        spur(.89*x+.23*r,.91*z-.4*r,.61*r,.54*r,.59*h,8)
        spur(1.05*x-.64*r,.96*z+.3*r,.57*r,.63*r,.85*h,7)

    # Smaller buttresses bracket the camera-side cable runs, outside the
    # manta circuit, the ROV berth and both existing swim-throughs.
    for x,z,r,h in [(-32,-12,2.4,6),(-34,-6,3.8,9),(-34,3,2.8,5),
                    (-15,13,3.6,6),(-20,17,3.2,8),(-7,18,2.2,3.8),
                    (19,-11,2.2,4.2),(27,-6,3.5,6.6),(23,19,3.1,4.5),
                    (-13,6.9,1.35,1.84),(13,-1,1.52,1.71)]:
        spur(x,z,r,r*.79,h,8)
        spur(x+r*.68,z+.46*r,r*.54,r*.52,h*.66,7)
    rock = BVHTree.FromPolygons(reef.vertices,reef.faces)
    def bedrock(x,z):
        hit = rock.ray_cast((x,-z,80),(0,0,-1))[0]
        return max(floor(x,z),hit.z) if hit else floor(x,z)

    # Scroll coral grows in overlapping lobes, with scalloped mouths,
    # recessed centres and differently pigmented growing edges.
    def colony(x,z,scale):
        for j in range(6):
            angle = j*2.39996
            r = scale*(1-j*.076)
            u,v = x+.39*j*scale*cos(angle),z+.34*j*scale*sin(angle)
            y = bedrock(u,v)
            outline = []
            for k in range(11):
                a = k*tau/11
                size = r*(1+.14*sin(4*a+angle))
                outline.append((size*cos(a),size*sin(a),.21*sin(3*a+angle)+.25*cos(a)))
            rings = [[(u+dx*w,-v+dy*w*.87,y+r*(h+c*w)) for dx,dy,c in outline]
                     for w,h in [(.14,-.38),(.76,.38),(1,.72),(.91,.78),(.48,.39),(.13,.25)]]
            reef.loft(rings,fold,[fold,fold,rim,fold,fold])

    for patch in [(-32,-12,1.13),(-33,-5,1.28),(-13,6.9,.75),(-15,13,1.21),
                  (-7,18,.97),(13,-1,.86),(19,-11,1.0),(26,-6,1.24),(23,19,1.21)]:
        colony(*patch)

    # A single mesh for the entire forest. Each blade takes its animation
    # weight from height on the parent stipe, not from its distance to shore.
    weights = {}
    def kelp(x,z,h,phase):
        y = bedrock(x,z)-.23
        h = min(h,-1.62-y)
        if h<1.6:
            return

        def axis(t):
            return (x+h*(.15*t*t+.052*sin(6*t+phase)*t),-z+.095*h*t*sin(phase+t*4),y+h*t)

        def strip(rows,values,mat,bands):
            start = len(reef.vertices)
            reef.loft(rows,mat,bands)
            for i,value in enumerate(values):
                for j in range(len(rows[0])):
                    weights[start+i*len(rows[0])+j] = (value,phase/tau)

        steps = [i/8 for i in range(9)]
        stem = []
        for t in steps:
            xx,yy,zz = axis(t)
            width = (.053+.009*h)*(1-.69*t)
            stem.append([(xx+width*cos(a),yy+width*sin(a),zz) for a in (0,tau/3,2*tau/3)])
        strip(stem,steps,frond,[frond]*8)
        for k in range(8):
            t = .16+.109*k
            xx,yy,zz = axis(t)
            a = phase+2.72*k
            rows = []
            for b,width in [(0,.025),(.36,.17),(.73,.135),(1,.008)]:
                dx = b*h*(.13+.08*cos(t*3))
                side = width*h*.24
                heading = a+.66*b
                u,v = xx+dx*cos(a)+h*.084*b*b,yy+dx*sin(a)
                w = zz+h*(.21*b-.11*b*b+.045*sin(b*pi))
                rows.append([(u-i*side*sin(heading),v+i*side*cos(heading),w+j*side)
                             for i,j in [(-1,0),(0,.55),(1,.21)]])
            strip(rows,[t]*4,frond,[frond,blade,tip if k>4 else blade])

    for x,z,h,n in [(-35,-15,10,5),(-36,-1,11,4),(-28,-31,10,4),(-6,-31,9,4),
                    (12,-32,11,4),(30,-10,8,5),(39,10,11,4),(14,30,12,4),
                    (-9,22,10,5),(-21,19,10,4),(-15,9,4.1,4),(16,-1,4.2,3)]:
        for i in range(n):
            kelp(x+1.16*(i-n/2),z+1.45*sin(i*1.7),h*rng.uniform(.52,1.21),rng.random()*tau)

    anchor = min(v[2] for v in reef.vertices)
    reef.vertices = [(x,y,z-anchor) for x,y,z in reef.vertices]
    obj = reef.object('abyss-dropoff')
    finish_surface(obj,reach=.68)
    uv = obj.data.uv_layers.active.data
    for loop in obj.data.loops:
        if loop.vertex_index in weights:
            uv[loop.index].uv = weights[loop.vertex_index]
    export_model(obj,28000,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'abyss-dropoff.blend'),compress=True)
    print(f'Dropoff anchor {anchor:.5f}')


if __name__ == '__main__':
    build()
