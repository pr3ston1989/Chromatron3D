"""Broken caldera rim and columnar cooling fronts around the two foundry runs."""
from math import sin, cos, hypot, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from tools.blender.forge_channels import CHANNELS, section
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/'forge-terrain.blend')) as (_, data):
        data.meshes = ['forge-terrain']
    bed = data.meshes[0]
    tree = BVHTree.FromPolygons([v.co.copy() for v in bed.vertices],
                                [list(p.vertices) for p in bed.polygons])
    bpy.data.meshes.remove(bed)

    def floor(x,z):
        return tree.ray_cast((x,-z,80),(0,0,-1))[0].z - 40

    mesh = Sculpture()
    rng = Random(231)
    scoria = paint('Caldera scoria', (.052,.041,.052),.08,.88)
    joint = paint('Caldera column joints', (.039,.038,.058),.11,.75)
    ledge = paint('Caldera ironstone', (.115,.065,.057),.13,.77)
    cap = paint('Caldera ash caps', (.138,.122,.129),.05,.82)
    seam = paint('Caldera exposed melt', (.79,.077,.006),.09,.57,.82)

    # A pair of stepped flows behind the workings. Walk the crest in game XZ.
    # Gaps between the flows preserve the two natural drainage cuts.
    def rim(path,width):
        stations = []
        for (x,z,h),(xx,zz,hh) in zip(path,path[1:]):
            count = max(3,round(hypot(xx-x,zz-z)/2.05))
            for j in range(count):
                t = j/count
                stations.append((x+(xx-x)*t,z+(zz-z)*t,h+(hh-h)*t))
        stations.append(path[-1])
        profile = [(-1,0),(-.83,.24),(-.56,.36),(-.5,.57),(-.30,.65),(-.24,.93),
                   (.11,1),(.38,.84),(.53,.44),(.78,.32),(1,0)]
        stride = len(profile)
        for i,(x,z,h) in enumerate(stations):
            a,b = stations[max(0,i-3)],stations[min(i+3,len(stations)-1)]
            dx,dz = b[0]-a[0],b[1]-a[1]
            span = hypot(dx,dz)
            split = sin(.7*i)+.6*sin(i*1.67)+rng.uniform(-.35,.35)
            peak = min(-1.6,floor(x,z)+h+split+1.12*sin(2.51*i))
            for k,(fraction,lift) in enumerate(profile):
                off = width*(fraction+.083*split+rng.uniform(-.022,.022))
                u,v = x-dz/span*off,z+dx/span*off
                bottom = floor(u,v)-1.2
                rib = .64*sin(i*1.41+k*.55)+.23*cos(i*2.7-k)
                top = min(-1.32,bottom+(peak-bottom)*lift+rib*sin(lift*tau*.5))
                index = len(mesh.vertices)
                mesh.vertices.append((u,-v,top))
                if not i or not k:
                    continue
                mat = ledge if k in (3,5,8) else cap if k==6 else scoria
                mesh.face((index-stride-1,index-1,index),mat)
                mesh.face((index-stride-1,index,index-stride),mat)

    rim([(-56,35,3),(-48,16,10),(-46,0,6),(-51,-20,12),(-40,-39,6),
         (-19,-51,12),(1,-47,7),(9,-50,3)],8)
    rim([(32,-54,5),(39,-38,11),(54,-18,8),(52,1,13),(58,23,4)],8)
    rim([(29,46,3),(18,43,9),(-2,51,13),(-24,43,6),(-40,44,10),(-58,45,3)],8)
    rim([(-32,24,4),(-26,16,8),(-34,3,5),(-31,-16,10),(-37,-28,3)],5.4)
    rim([(27,-29,3),(34,-23,8),(40,-14,6),(44,0,10),(47,14,4)],5.6)
    rim([(24,30,3),(10,32,8),(-6,26,6),(-20,31,9),(-32,30,2)],5.7)
    wall_faces = len(mesh.faces)

    def column(x,z,r,h,lean,hot):
        base = floor(x,z)
        top = min(-1.85,base+h)
        vertices = []
        angle = rng.uniform(-.16,.16)
        for j in range(6):
            a = angle+j*tau/6
            radius = r*rng.uniform(.91,1.10)
            vertices.append((radius*cos(a),radius*sin(a),rng.uniform(-.12,.12)*r))
        bottom = min(floor(x+dx,z-dy) for dx,dy,_ in vertices)-.64
        rings = [(bottom,1.19,0), (base+h*.21,1.05,.12)]
        bands = [scoria]
        if hot:
            rings += [(base+h*.31,.93,.20),(base+h*.31+.074,.96,.20)]
            bands += [joint,seam]
        rings += [(top-min(.22*r,.15*h),1.,.92),(top,.81,1)]
        bands += [joint if rng.random()<.78 else ledge, cap if rng.random()<.73 else ledge]
        mesh.loft([[(x+dx*width+lean*t,-z+dy*width+.23*lean*t,
                     y+t*(chip+.22*dx-.13*dy)) for dx,dy,chip in vertices]
                   for y,width,t in rings],joint,bands)

    # Each row follows a cooling front. The smaller tier breaks into scree
    # towards the service yard, leaving the central access paths unobstructed.
    def bank(path,radius,hot=False):
        for (x,z,h),(xx,zz,hh) in zip(path,path[1:]):
            dx,dz = xx-x,zz-z
            span = hypot(dx,dz)
            count = max(2,round(span/(1.58*radius)))
            for i in range(count):
                for row in range(2):
                    t = (i+.47*row)/count
                    offset = (row*1.31+rng.uniform(-.19,.19))*radius
                    u,v = x+dx*t-dz*offset/span,z+dz*t+dx*offset/span
                    r = radius*rng.uniform(.87,1.16)*(1.-.12*row)
                    rise = (h+(hh-h)*t)*rng.uniform(.76,1.16)*(1-.55*row)
                    for run in CHANNELS:
                        cut = section(run,v)
                        if cut and abs(cut[0]-u)<cut[1]+1.6*r:
                            break
                    else:
                        column(u,v,r,rise,rng.uniform(-.35,.35)*r,hot and not row and rise>3)

    bank([(22,-32,4),(25,-23,9),(31,-16,6),(38,-11,8),(40,-2,5),(40,7,3)],1.42,True)
    bank([(34,1,3),(37,5,6),(39,10,5),(42,17,3)],1.05)
    bank([(26,17,2),(27,22,6),(25,26,3)],1.15)
    bank([(5,-22,2),(6,-29,6),(10,-38,8),(9,-43,3)],1.18)
    bank([(-32,-26,2),(-27,-17,5),(-29,-7,9),(-26,1,4),(-23,6,2)],1.29,True)
    bank([(-11,21,6),(-16,17,8),(-18,10,5),(-14,6,1)],1.21)
    bank([(1,24,2),(-5,21,5),(-9,23,4)],.94,True)
    bank([(19,.4,.6),(20.5,2.1,2.3),(25.8,2.5,1.1)],.65)
    bank([(-6,15,1),(-9,13,2.8),(-12,10,1)],.72)
    bank([(18,-15,1.6),(20,-19,4),(21,-24,2)],.86)
    # Broken columns at the foot of the scarps. Slabs lie obliquely to
    # the face, becoming smaller and flatter towards the clear service pad.
    def apron(start,end,count,width):
        x,z = start
        dx,dz = end[0]-x,end[1]-z
        length = hypot(dx,dz)
        for i in range(count):
            t = (i+rng.random())/count
            offset = rng.random()
            u = x+t*dx-offset*width*dz/length
            v = z+t*dz+offset*width*dx/length
            r = (.22+.69*(1-offset))*rng.uniform(.58,1.22)
            a = rng.uniform(-.45,.45)
            tx,tz = (dx*cos(a)-dz*sin(a))/length,(dz*cos(a)+dx*sin(a))/length
            vertices = []
            for j in range(5):
                rot = j*tau/5
                b,c = cos(rot)*r*rng.uniform(.78,1.25),sin(rot)*r*.62
                vertices.append((b*tx+c*tz,b*tz-c*tx,rng.uniform(.22,.75)*r))
            y = floor(u,v)
            bottom = min(y,min(floor(u+b,v+c) for b,c,_ in vertices))-.26
            rings = [[(u+b*w,-v-c*w,bottom if k==0 else y+h*f)
                      for b,c,h in vertices]
                     for k,(w,f) in enumerate(((.86,0),(1,.19),(.69,1)))]
            mesh.loft(rings,scoria,[scoria,ledge if i%4==0 else joint])

    apron((19,-25),(26,-12),32,3.8)
    apron((6,-31),(-2,-23),18,2.1)
    apron((-23,9),(-14,17),30,2.8)
    apron((-.8,21),(-8.2,17),26,3.5)
    apron((-14,9),(-16,4),16,2.2)
    apron((18,1),(24,3),18,1.95)
    apron((38,8),(42,17),17,1.3)
    apron((27,17),(25,23),20,2.8)
    anchor = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,z-anchor) for x,y,z in mesh.vertices]
    obj = mesh.object('forge-caldera')
    # The rim is open at its buried ends. Orient it towards the sky.
    for i in range(wall_faces):
        face = obj.data.polygons[i]
        if face.normal.z < 0:
            face.flip()
    obj.data.update()
    finish_surface(obj,reach=.94)
    export_model(obj,22000,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'forge-caldera.blend'),compress=True)
    print(f'Caldera anchor {anchor:.5f}')


if __name__ == '__main__':
    build()
