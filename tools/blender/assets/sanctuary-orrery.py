"""Brass planetary instrument for the two meridian courts."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    frame,arm,outer=Sculpture(),Sculpture(),Sculpture()
    stone=paint('Dial porphyry',(.123,.096,.116),.07,.72)
    dark=paint('Gunmetal clockwork',(.063,.074,.073),.52,.46)
    brass=paint('Satin instrument brass',(.43,.244,.092),.62,.39)
    trim=paint('Turned gold lip',(.58,.373,.172),.52,.35)
    teal=paint('Celadon enamel',(.049,.207,.19),.38,.33)
    midnight=paint('Midnight chapter dial',(.030,.070,.087),.41,.42)
    ivory=make_material('Porcelain moon','ceramic',.12,.34)
    def lathe(mesh,x,y,z,profile,mats,n=24):
        mesh.lathe([(x,y,z+h,r,r) for h,r in profile],mats[0],n,bands=mats)
    # A buried shaft carries a stepped plinth and a dished enamel chapter ring.
    lathe(frame,0,0,0,[(0,1.30),(2.71,1.30),(2.80,1.39),(2.97,1.39),
          (3.08,1.17),(3.25,.78),(3.34,.73),(3.38,1.70),(3.45,1.79),
          (3.56,1.79),(3.61,1.73),(3.61,1.45),(3.53,1.36),(3.50,.43)],
          [stone,stone,trim,stone,stone,dark,dark,brass,dark,trim,midnight,brass,midnight],40)
    # Fine interrupted azimuth rings and four lozenge-shaped cardinal points
    # sit just above the shallow conical dial face.
    for r in (.81,1.25):
        z=3.506+.03*(r-.43)/.93
        for quadrant in range(4):
            band=[]
            for j in range(10):
                a=(quadrant+(j+.35)/9.7)*tau/4
                band.append([(rr*cos(a),rr*sin(a),z+h) for rr,h in
                             [(r-.018,0),(r+.018,0),(r+.018,.014),(r-.018,.014)]])
            frame.loft(band,brass)
    for i in range(4):
        a=i*tau/4
        pts=[(r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),3.548)
             for r,w in [(.57,0),(.93,-.068),(1.24,0),(.93,.068)]]
        start=len(frame.vertices)
        frame.vertices.extend(pts)
        frame.face(tuple(range(start,start+4)),teal)
    for i in range(32):
        a=i*tau/32
        length=.25 if i%4==0 else .13
        mark=[(r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),3.619) for r,w in
              [(1.69,-.025),(1.69,.025),(1.69-length,.016),(1.69-length,-.016)]]
        start=len(frame.vertices)
        frame.vertices.extend(mark)
        frame.face(tuple(range(start,start+4)),ivory if i%4==0 else trim)
    lathe(frame,0,0,3.49,[(0,.43),(.12,.48),(.18,.35),(.46,.29),(.52,.38)],
          [dark,brass,teal,trim])
    # The moving assembly is built around the upper spindle, in its local frame.
    lathe(arm,0,0,0,[(0,.28),(.11,.35),(.18,.29),(.34,.20)],[brass,trim,dark])
    def globe(mesh,x,y,z,r,body):
        profile=[(r*sin(a),r*cos(a)) for a in [-1.52,-1.18,-.79,-.39,-.07,.07,.39,.79,1.18,1.52]]
        lathe(mesh,x,y,z,profile,[body]*4+[trim]+[body]*4,16)
    globe(arm,0,0,1.11,.48,brass)
    # Two continuous thin-section cast hoops. Their inclinations leave the
    # sun visible and read as different ellipses from directly overhead.
    for radius,tilt,turn,finish in [(1.30,.72,.28,brass),(.95,1.11,-.74,teal)]:
        rows=[]
        for i in range(41):
            a=tau*i/40
            row=[]
            for dr,dz in [(-.055,-.052),(.055,-.052),(.063,.031),(.039,.058),(-.055,.058)]:
                r=radius+dr
                x,y=r*cos(a),r*sin(a)*cos(tilt)-dz*sin(tilt)
                row.append((x*cos(turn)-y*sin(turn),x*sin(turn)+y*cos(turn),1.11+r*sin(a)*sin(tilt)+dz*cos(tilt)))
            rows.append(row)
        arm.loft(rows,finish)
        arm.cable([(0,0,1.11,.045),(radius*cos(turn),radius*sin(turn),1.11,.045)],brass,8)
    arm.cable([(0,0,.14,.12),(0,0,1.55,.105),(0,0,1.81,.062)],dark,10)
    for mesh,x,y,z,r,material,h in [(outer,1.72,.44,1.22,.31,ivory,.18),(arm,-.88,-1.01,1.54,.21,teal,.37)]:
        # The long arm runs below the inclined hoops before climbing
        # outside their sweep. Its own bearing shares the central spindle.
        mesh.cable([(0,0,h,.073),(.76*x,.76*y,h,.073),(x,y,h+.12,.085),(x,y,z,.075)],brass,8)
        globe(mesh,x,y,z,r,material)
    name='sanctuary-orrery'
    base=frame.object(name)
    spindle=arm.object('Orrery_spindle')
    spindle.parent=base
    spindle.location.z=3.98
    planet=outer.object('Lunar_carriage')
    planet.parent=spindle
    for obj in [base,spindle,planet]:
        finish_surface(obj,reach=.24)
        obj.data.calc_loop_triangles()
    triangles=sum(len(obj.data.loop_triangles) for obj in [base,spindle,planet])
    if triangles>4700:
        raise ValueError(f'orrery exceeds budget: {triangles}')
    folder=MODELS/'scenery'
    export(name,[base,spindle,planet],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    # Seat each plinth outside the playable tiles, level across its footprint.
    with bpy.data.libraries.load(str(folder/'sanctuary-terrain.blend')) as (_,target):
        target.meshes=['sanctuary-terrain']
    terrain=target.meshes[0]
    bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],[tuple(f.vertices) for f in terrain.polygons])
    for x,z,s in [(-19.3,3.8,1.12),(2.9,-17.8,.92)]:
        heights=[bed.ray_cast((x+1.35*s*cos(i*tau/24),-z+1.35*s*sin(i*tau/24),100),(0,0,-1))[0].z-40 for i in range(24)]
        print(f'{name} {triangles} tris, anchor {x} {max(heights)-2.57*s:.4f} {z}, scale {s}')


if __name__=='__main__':
    build()
