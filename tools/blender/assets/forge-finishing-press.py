"""Fit the finishing stand, transfer rollers and hydraulic press to the casting line."""
from math import cos, sin
from pathlib import Path
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, plate, render, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder/'forge-terrain.blend')) as (_, data):
        data.meshes = ['forge-terrain']
    terrain = data.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def ground(x,y):
        # Local Blender coordinates of forge-casting-line, including its yaw.
        wx = 9.8 + 1.23*(x*cos(-.51)-y*sin(-.51))
        wz = 15.1 + 1.23*(-x*sin(-.51)-y*cos(-.51))
        height = bed.ray_cast((wx,-wz,100),(0,0,-1))[0].z - 40
        return (height+9.29)/1.23

    frame, slide = Sculpture(), Sculpture()
    basalt = paint('Foundry basalt bedding',(.073,.051,.056),.06,.86)
    iron = paint('Blackened press iron',(.037,.045,.066),.54,.58)
    blue = paint('Tempered press cheeks',(.103,.133,.182),.51,.49)
    oxide = paint('Kiln enamel',(.329,.094,.035),.33,.49)
    lip = paint('Scuffed press trim',(.385,.238,.132),.52,.40)
    bright = paint('Polished roller steel',(.272,.322,.371),.70,.31)
    red = paint('Hot scale',(.42,.063,.012),.21,.55,.44)
    orange = paint('Billet incandescence',(.69,.105,.009),.12,.41,.71)
    pilot = paint('Press inspection strip',(.96,.43,.109),.17,.34,1.14)

    def seat(x,y,w,d,lo,hi,mat,cap,mesh=frame):
        edge=min(.085,w*.19,d*.19,(hi-lo)*.20)
        cut=min(w,d)*.23
        plate(mesh,[(w-edge,d-edge,cut,lo),(w,d,cut,lo+edge),
                    (w,d,cut,hi-edge),(w-edge,d-edge,cut,hi)],mat,[iron,mat,cap],(x,y))

    def rail(points,r,mat,sides=7):
        frame.cable([(*p,r) for p in points],mat,sides)

    def girder(x1,z1,x2,z2,y,width,depth,mat):
        length=((x2-x1)**2+(z2-z1)**2)**.5
        u,v=(z2-z1)*width/length,(x1-x2)*width/length
        frame.loft([[(x+i*u,y+j*depth,z+i*v) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                    for x,z in [(x1,z1),(x2,z2)]],mat)

    # The original three foundation shoes span a sloping bank. Step their
    # plinths into the lowest rock under each corner, including the downhill lip.
    for x in (-3.10,0,3.10):
        foot=min(ground(x+u,v) for u in (-1.30,0,1.30) for v in (-2.09,0,2.09))-.18
        seat(x,0,1.36,2.13,foot,.09,basalt,iron)
        for side in (-1,1):
            seat(x,side*1.83,1.38,.26,-.12,.21,blue,iron)
            for u in (-.90,.90):
                girder(x+u,.35,x+u*.44,2.10,side*1.71,.105,.115,blue)

    # Access from the high shoulder of the bank. The old guardrail keeps
    # operators on the cool side of the moulds, facing the roller bearings.
    seat(-2.20,-2.84,.62,.75,-1.34,.19,basalt,blue)
    seat(3.42,-2.81,1.98,.69,2.14,2.39,blue,iron)
    for i in range(10):
        x=-1.98+.36*i
        z=.30+.22*i
        girder(x-.178,z,x+.178,z,-2.84,.063,.60,bright if i%3==0 else blue)
    for i in range(16):
        x=1.60+.238*i
        girder(x-.065,2.41,x+.065,2.41,-2.84,.025,.55,bright)
    for y in (-2.32,-3.36):
        girder(-2.15,.095,1.60,2.38,y,.102,.069,iron)
    for x in (1.55,3.54,5.08):
        rail([(x,-1.78,1.19),(x,-3.28,2.20)],.109,blue,6)
        rail([(x,-1.78,2.19),(x,-3.42,2.19)],.098,iron,6)
    for x,z in ((-2.10,.19),(-.30,1.29),(1.50,2.39),(3.36,2.39),(5.27,2.39)):
        rail([(x,-3.38,z-.08),(x,-3.38,z+.94)],.049,iron,6)
        rail([(x,-3.38,z+.72),(x,-3.38,z+.86)],.064,pilot,6)
    for h in (.48,.94):
        rail([(-2.10,-3.38,.19+h),(1.50,-3.38,2.39+h),
              (5.27,-3.38,2.39+h),(5.27,-2.22,2.39+h)],.052,lip if h>.5 else iron,6)
    rail([(5.27,-2.22,2.30),(5.27,-2.22,3.33)],.05,iron,6)

    # One anchored frame carries the lower die, the roller bearings and four
    # guide columns. Open X braces leave the hillside visible.
    cx=7.30
    for side in (-1,1):
        y=side*1.44
        for x in (5.70,8.52):
            foot=min(ground(x+i,y+j) for i in (-.54,.54) for j in (-.50,.50))-.23
            seat(x,y,.62,.58,foot,foot+.85,basalt,blue)
            seat(x,y,.45,.43,foot+.75,foot+1.05,iron,lip)
            girder(x,foot+.91,x,2.95,y,.23,.22,blue)
            seat(x,y,.32,.32,1.98,2.19,oxide,lip)
        for start,end in ((5.70,8.52),(8.52,5.70)):
            girder(start,ground(start,y)+.83,end,2.64,y,.114,.104,iron)
        girder(4.44,2.24,5.88,2.99,y,.15,.13,blue)
        seat(6.78,y,2.12,.21,2.71,3.16,blue,bright)
    seat(7.10,0,1.89,1.73,3.08,3.34,iron,blue)
    seat(cx,0,1.02,1.06,3.32,3.66,blue,bright)
    seat(cx,0,.81,.97,3.64,3.88,iron,lip)
    for i in range(5):
        x=4.83+.335*i
        frame.cable([(x,y,3.73,r) for y,r in [(-1.26,.084),(-1.13,.089),(-1.07,.15),
                     (1.07,.15),(1.13,.089),(1.26,.084)]],bright,10)
    for side in (-1,1):
        y=side*1.18
        seat(5.47,y,.91,.12,3.37,3.78,oxide,lip)
        for x in (4.92,5.99):
            girder(x,3.10,x,3.51,y,.11,.08,iron)
        for i in range(5):
            x=4.83+.335*i
            rail([(x,y,3.73),(x,y+side*.17,3.73)],.095,iron,8)

    # Forged yoke, split guides and a recessed hydraulic cylinder. The lower
    # face of the moving die stops on the bright top face of the billet.
    for side in (-1,1):
        y=side*1.32
        seat(cx,y,.82,.39,3.33,3.65,oxide,lip)
        for offset in (-.52,.52):
            x=cx+offset
            frame.lathe([(x,y,z,r,r) for z,r in [(3.54,.23),(3.86,.23),(3.94,.145),
                         (5.65,.145),(5.76,.21),(6.03,.22)]],iron,10,bands=[blue,lip,bright,lip,blue])
        seat(cx,y,.90,.38,5.82,6.21,oxide,lip)
        for x in (cx-.57,cx+.57):
            frame.lathe([(x,y,6.18,.18,.18),(x,y,6.34,.16,.16)],bright,6)
        rail([(cx-.41,y+side*.38,6.01),(cx+.41,y+side*.38,6.01)],.042,pilot)
    seat(cx,0,.81,1.54,5.83,6.17,blue,iron)
    frame.lathe([(cx,0,z,r,r) for z,r in [(5.66,.56),(5.75,.71),(6.28,.71),
                 (6.34,.63),(6.66,.62),(6.76,.52),(6.78,.40),(6.78,.29)]],
                iron,16,bands=[bright,blue,lip,oxide,lip,blue,iron])
    for offset in (-.32,.32):
        x=cx+offset
        rail([(x,.22,6.52),(x,.76,6.52),(x,1.03,6.25),(x,1.03,6.12)],.077,iron)
    # Banded accumulator and pressure line on the far side.
    frame.lathe([(8.55,.97,z,r,r) for z,r in [(3.29,.32),(3.51,.37),(3.63,.32),
                 (4.94,.32),(5.05,.26),(5.12,.12)]],blue,12,bands=[iron,lip,oxide,blue,bright])
    rail([(8.55,.97,5.08),(8.55,.97,5.82),(8.36,.97,6.06),(7.94,.97,6.06)],.078,iron)
    for z in (3.92,4.71):
        frame.lathe([(8.55,.97,z,.34,.34),(8.55,.97,z+.088,.34,.34)],iron,12)
    # Match the stepped rims of the last two pans in forge-casting-line.
    for x,rim in ((1.86,3.80),(3.80,3.92)):
        seat(x,0,.53,.85,rim-.20,rim+.075,red,orange)
    seat(cx,0,.54,.79,3.87,4.15,red,orange)
    seat(0,0,.63,.85,0,.19,iron,bright,slide)
    seat(0,0,.76,1.11,.17,.43,oxide,lip,slide)
    slide.lathe([(0,0,z,r,r) for z,r in [(.41,.44),(.49,.44),(.56,.32),(1.68,.32)]],
                blue,14,bands=[iron,lip,bright])

    name='forge-finishing-press'
    floor=min(p[2] for p in frame.vertices)
    frame.vertices=[(x,y,z-floor) for x,y,z in frame.vertices]
    stand=frame.object(name)
    ram=slide.object('Forging_ram')
    ram.parent=stand
    ram.location=(cx,0,5.13-floor)
    triangles=0
    for part in (stand,ram):
        finish_surface(part,reach=.38)
        part.data.calc_loop_triangles()
        triangles+=len(part.data.loop_triangles)
    if triangles>5800:
        raise ValueError(f'{name}: {triangles} triangles')
    print(f'{name}: {triangles} triangles, anchor {-9.29+1.23*floor:.5f}')
    export(name,[stand,ram],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    if '--preview' in sys.argv:
        render('scenery/'+name,direction=(-.31,-.92,.55),model=stand)


if __name__=='__main__':
    build()
