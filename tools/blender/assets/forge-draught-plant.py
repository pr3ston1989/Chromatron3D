"""Foundry air circuit. Coordinates are Blender X/Y and campaign elevations."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder=MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/'forge-terrain.blend')) as (_,target):
        target.meshes=['forge-terrain']
    terrain=target.meshes[0]
    bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                             [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x,y):
        return bed.ray_cast((x,y,100),(0,0,-1))[0].z-40

    stand,rotor=Sculpture(),Sculpture()
    iron=paint('Blackened furnace iron',(.056,.067,.077),.59,.49)
    shell=paint('Petrol enamel',(.072,.148,.143),.41,.56)
    rim=make_material('Turned steel lips','titanium',.63,.40)
    brass=make_material('Oxidised couplings','copper',.52,.47)
    firebrick=paint('Firebrick plinth',(.20,.117,.081),.06,.87)
    def pipe(shape,points,r,mat,n=12):
        shape.cable([(*p,r) for p in points],mat,n)
    def drum(x,y,z,profile,mat,bands,n=24):
        stand.lathe([(x,y,z+h,r,r) for h,r in profile],mat,n,bands=bands)
    def pier(x,y,top,w):
        foot=min(ground(x+u,y+v) for u in (-w,w) for v in (-w,w))-.24
        plate(stand,[(w,w,.18,foot),(w,w,.18,top-.24),(w*.84,w*.84,.15,top)],
              firebrick,[firebrick,iron],(x,y))
    def duct(points,r):
        pipe(stand,points,r,iron,14)
        for a,b in zip(points,points[1:]):
            axis=(Vector(b)-Vector(a)).normalized()
            for t in ((.19,.74) if (Vector(b)-Vector(a)).length>3 else (.48,)):
                mid=Vector(a).lerp(Vector(b),t)
                pipe(stand,[mid-axis*.075,mid+axis*.075],r+.085,brass,14)

    # North bank. A cast scroll wraps around the impeller and widens into a
    # tangential discharge. Build the casing as an open annulus.
    x,y=-.70,15.1
    z=max(ground(x+u,y+v) for u in (-1.6,1.6) for v in (-1.45,1.45))+.38
    for u in (-1.55,1.55):
        for v in (-1.43,1.43):
            pier(x+u,y+v,z,.48)
    plate(stand,[(2.04,1.95,.49,z-.05),(2.14,2.01,.54,z+.09),(2.05,1.96,.51,z+.27)],
          iron,[iron,shell],(x,y))
    drum(x,y,z,[(.20,1.62),(.31,1.68),(.42,1.53)],iron,[rim,iron])
    for i in range(32):
        ends=[]
        for j in (i,i+1):
            t=j/32
            a=t*tau+tau/4
            outer=1.73+.46*t
            ends.append([(x+r*cos(a),y+r*sin(a),z+h) for r,h in
                         [(1.26,.39),(outer-.13,.31),(outer,.47),(outer,1.11),
                          (outer-.12,1.26),(1.40,1.37),(1.30,1.26)]])
        stand.loft(ends,shell,[brass if i%8==0 else shell])
    # Curved backward-swept blades mounted on a single spindle. All vane
    # geometry is authored about its pivot, which becomes Three's local Y.
    rotor.lathe([(0,0,h,r,r) for h,r in [(-.04,.43),(.12,.47),(.39,.32),(.45,.22)]],
                iron,18,bands=[brass,shell,rim])
    for i in range(9):
        a=i*tau/9
        rings=[]
        for r,twist,lo,hi in [(.33,0,.03,.24),(.64,.15,.02,.37),(.98,.36,.04,.48),(1.25,.56,.11,.44)]:
            # A broad pitched face catches the key light as the fan turns.
            rings.append([(r*cos(a+twist+d),r*sin(a+twist+d),h) for d,h in
                          [(-.12,lo),(.065,lo+.09),(.092,hi),(-.105,hi-.07)]])
        rotor.loft(rings,rim,[iron,shell,rim])
    for a in (0,tau/3,2*tau/3):
        pipe(stand,[(x+1.42*cos(a),y+1.42*sin(a),z+1.35),
                    (x+.18*cos(a),y+.18*sin(a),z+1.55)],.055,iron,6)
    drum(x,y,z,[(1.48,.22),(1.58,.26),(1.63,.18)],brass,[iron,brass],12)
    # Both furnace connections meet the existing left/right stack barrels.
    duct([(x,y+1.76,z+.76),(x-2.1,y+1.76,z+.76),(-4.33,16.0,-6.8),
          (-5.85,13.36,-4.65),(-6.19,12.50,-4.65)],.49)

    # Two cyclones on the western bank. Gas enters tangentially; the
    # removable ash hoppers sit underneath the tapered collection cones.
    cx,cy=-21.8,-1.7
    deck=max(ground(cx+u,cy+v) for u in (-1.25,1.25) for v in (-2.32,2.32))+.29
    for u in (-1.15,1.15):
        for v in (-2.29,2.29):
            pier(cx+u,cy+v,deck,.46)
            pipe(stand,[(cx+u,cy+v,deck),(cx+u,cy+v,deck+1.93)],.14,iron,8)
        pipe(stand,[(cx+u,cy-2.40,deck+1.90),(cx+u,cy+2.40,deck+1.90)],.17,iron,8)
        pipe(stand,[(cx+u,cy-2.29,deck+.11),(cx+u,cy,deck+1.87),
                    (cx+u,cy+2.29,deck+.11)],.095,rim,6)
    for v in (-1.23,1.23):
        yy=cy+v
        plate(stand,[(.62,.65,.16,deck-.09),(.70,.71,.18,deck+.07),
                     (.68,.69,.15,deck+.62)],iron,[iron,brass],(cx,yy))
        drum(cx,yy,deck,[(.59,.31),(.76,.38),(.92,.39),(1.86,.99),(2.02,1.08),
                         (2.12,1.01),(3.17,1.04),(3.27,1.10),(3.40,.89),(3.40,.48),
                         (3.87,.46),(3.91,.54),(4.03,.54),(4.03,.38),(3.66,.35)],
             iron,[iron,brass,shell,rim,brass,shell,brass,iron,shell,iron,brass,rim,iron,iron])
        for i in range(6):
            a=tau*(i+.3)/6
            ribs=[]
            for r,h,width in [(.48,3.46,.06),(.62,3.48,.085),(.97,3.33,.07)]:
                ribs.append([(cx+r*cos(a)-d*sin(a),yy+r*sin(a)+d*cos(a),deck+h+height)
                             for d,height in [(-width,-.09),(width,-.09),(width*.58,.07),(-width*.58,.07)]])
            stand.loft(ribs,shell,[shell,rim])
        for side in (-1,1):
            pipe(stand,[(cx+.51,yy+side*.85,deck+2.26),(cx+.51,yy+side*.85,deck+3.03)],
                 .052,rim,6)
        duct([(cx+.55,yy-.60,deck+2.74),(cx+1.48,yy-.60,deck+2.74),
              (cx+1.90,yy,deck+2.74)],.32)
    points=[(cx+1.90,cy-1.23,deck+2.74),(cx+1.90,cy+1.23,deck+2.74),
            (-22.24,2.25,deck+2.74),(-22.50,7.40,-11.25),(-20.67,12.4,-9.40),
            (-17.09,16.26,-5.43),(-15.05,16.30,-4.65)]
    duct(points,.48)
    for px,py,h in points[2:-1]:
        pier(px,py,h-.42,.55)
    name='forge-draught-plant'
    floor=min(p[2] for p in stand.vertices)
    stand.vertices=[(u,v,h-floor) for u,v,h in stand.vertices]
    frame=stand.object(name)
    fan=rotor.object('Blast_impeller')
    fan.parent=frame
    fan.location=(x,y,z+.59-floor)
    tris=0
    for obj in [frame,fan]:
        finish_surface(obj,reach=.38)
        obj.data.calc_loop_triangles()
        tris+=len(obj.data.loop_triangles)
    if tris>7000:
        raise ValueError(f"{name}: {tris} triangles")
    print(f"{name}: {tris} triangles; placement {floor:.4f}")
    export(name,[frame,fan],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)


if __name__=='__main__':
    build()
