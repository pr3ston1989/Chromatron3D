"""Fit the sanctuary's low planting, moss and fallen limestone to its authored slopes."""
from math import cos, sin, tau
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
    folder = MODELS / "scenery"
    with bpy.data.libraries.load(str(folder / "sanctuary-terrain.blend")) as (_, target):
        target.meshes = ["sanctuary-terrain"]
    mesh = target.meshes[0]
    surface = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices],
                                   [tuple(poly.vertices) for poly in mesh.polygons])
    bpy.data.meshes.remove(mesh)
    shape = Sculpture()
    leaf = paint("Twilight sedge blades", (.098,.158,.110), .02,.81)
    light = paint("Twilight sedge tips", (.196,.235,.146), .02,.79)
    violet = paint("Heather flower heads", (.304,.149,.245), .02,.84)
    rock = paint("Fallen lilac limestone", (.132,.112,.129), .05,.89)
    rim = paint("Lichen on broken limestone", (.181,.188,.145), .03,.86)
    rng = Random(82)

    def ground(x,y):
        hit = surface.ray_cast((x,y,100),(0,0,-1))[0]
        if hit is None:
            raise ValueError(f"No sanctuary terrain at {x}, {y}")
        return hit.z

    # X/Z stations form interrupted ribbons either side of the processional
    # walk, across the rock behind the far arch and beside the lens plinth.
    stations = [(-17,-12.1,1.3),(-17.4,-9.6,.88),(-12.4,-5.7,1.12),(-10.2,-4.2,.83),
                (-10.9,-1.7,.93),(-10.3,1.2,.63),(3.3,11.0,.78),(5.4,12.2,1.04),
                (7.4,13.8,.83),(8.2,16.0,.79),(16.0,12.6,.85),(17.6,14.2,1.13),
                (20.2,13.1,.90),(27.3,8.6,1.32),(30.0,9.0,1.06),(33.5,6.1,.81),
                (40.2,-5.6,1.32),(44.1,-3.9,1.49),(47.2,-2.8,.88),
                (8.5,-23.8,1.46),(11.3,-25.1,1.13),(14.6,-27.9,1.25)]
    for i,(cx,cz,s) in enumerate(stations):
        cy = -cz
        turn = rng.uniform(-1.3,1.3)
        for k in range(3+i%3):
            a,b = rng.uniform(-1.63,1.55)*s,rng.uniform(-.85,.85)*s
            x,y = cx+a*cos(turn)-b*sin(turn),cy+a*sin(turn)+b*cos(turn)
            root = ground(x,y)-.035*s
            for j in range(5):
                a = j*tau/5+rng.uniform(-.28,.28)
                length = s*rng.uniform(.29,1.02)
                # Each blade has a raised midrib, an asymmetric bend and a fine tip.
                base = len(shape.vertices)
                for d,z,w in ((0,-.08,.046),(.36,.55,.13),(.76,.71,.084)):
                    bx,by = x+cos(a)*d*length,y+sin(a)*d*length
                    shape.vertices.extend([(bx-sin(a)*w*s,by+cos(a)*w*s,root+z*length),
                                           (bx,by,root+z*length+.065*s),
                                           (bx+sin(a)*w*s,by-cos(a)*w*s,root+z*length)])
                shape.vertices.append((x+cos(a+.12)*length,y+sin(a+.12)*length,root+length*.62))
                for row in (base,base+3):
                    shape.face((row,row+1,row+4,row+3),leaf)
                    shape.face((row+1,row+2,row+5,row+4),light if j==2 else leaf)
                shape.face((base+6,base+7,base+9),leaf)
                shape.face((base+7,base+8,base+9),light)
            if (k+i)%3==0:
                for off in (-.12,.15):
                    tx,ty=x+off*s,y+.16*s
                    shape.lathe([(x,y,root,.037*s,.037*s),(tx,ty,root+.67*s,.041*s,.041*s),
                                 (tx+.035*s,ty,root+.77*s,.104*s,.092*s),(tx+.087*s,ty,root+.92*s,.047*s,.044*s)],
                                leaf,5,bands=[leaf,violet,violet])
        if i%3==1:
            continue
        x,y = cx+cos(turn)*1.42*s,cy+sin(turn)*1.2*s
        stone = []
        for extent,rise in ((.95,-.23),(1.,.18),(.71,.37)):
            ring = []
            for j in range(6):
                a = j*tau/6+i*.31
                u,v = x+cos(a)*extent*s*.76,y+sin(a)*extent*s*.41
                ring.append((u,v,ground(u,v)+rise*s))
            stone.append(ring)
        shape.loft(stone,rock,[rock,rim])
    floor = min(v[2] for v in shape.vertices)
    shape.vertices = [(x,y,z-floor) for x,y,z in shape.vertices]
    print(f"Campaign verge elevation: {floor-40:.4f} m")
    model = shape.object("sanctuary-verges")
    finish_surface(model,reach=.38)
    export_model(model,8500,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(model.name+".blend")),compress=True)


if __name__ == "__main__":
    build()
