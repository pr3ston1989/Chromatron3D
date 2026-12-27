"""Twilight transit observatories. Plan in world XZ, heights above the terrain datum."""
from math import cos, sin, tau, pi, hypot, atan2
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS/'scenery'
    rng = Random(727)
    with bpy.data.libraries.load(str(folder/'sanctuary-terrain.blend')) as (_, data):
        data.meshes = ['sanctuary-terrain']
    bed = data.meshes[0]
    tree = BVHTree.FromPolygons([v.co.copy() for v in bed.vertices],
                                [list(p.vertices) for p in bed.polygons])
    bpy.data.meshes.remove(bed)

    def floor(x,z):
        return tree.ray_cast((x,-z,80),(0,0,-1))[0].z-40

    mesh = Sculpture()
    stone = paint('Hill gallery ashlar',(.256,.172,.182),.04,.85)
    rim = paint('Gallery travertine',(.498,.344,.229),.04,.73)
    ink = paint('Gallery shadow courses',(.071,.061,.106),.1,.81)
    roof = paint('Dome verdigris',(.029,.194,.197),.44,.44)
    gold = paint('Dome hammered bronze',(.50,.21,.057),.63,.37)
    lamp = paint('Sanctuary lantern glass',(.98,.34,.058),.1,.25,2.4)
    aperture = paint('Transit scope sapphire',(.041,.35,.47),.29,.17,.81)
    cliff = paint('Highland shale',(.115,.108,.174),.03,.86)
    crag = paint('Highland chalk',(.33,.243,.23),.02,.92)
    grass = paint('Highland moss',(.092,.161,.102),.02,.88)
    stems = paint('Cypress heartwood',(.082,.045,.054),.02,.86)
    spruce = paint('Cypress inner boughs',(.014,.064,.071),.02,.86)
    leaf = paint('Cypress dusk tips',(.052,.154,.118),.02,.73)

    def roundel(x,z,profile,mats,n=12):
        mesh.lathe([(x,-z,h,r,r) for h,r in profile],mats[0],n,bands=mats)

    # The copper shells are divided by a recessed meridian shutter. The
    # drum is open between its columns, with a second, illuminated inner wall.
    def tower(x,z,angle,s):
        y = -8.78
        def rail(profile,mats,n=16):
            roundel(x,z,[(y+h*s,r*s) for h,r in profile],mats,n)
        low = min(floor(x+3.6*s*cos(i),z+3.6*s*sin(i)) for i in range(12))
        rail([((low-y-.7)/s,3.54),(-1.3,3.29),(-1.07,3.47),(-.74,3.47),
              (-.48,3.31),(-.16,3.74),(0,3.74),(.10,3.55)],
             [stone,ink,rim,stone,stone,rim,rim])
        rail([(.09,2.86),(.27,2.86),(.52,2.52),(1.01,2.50),(1.1,2.12),
              (2.05,2.12),(2.18,2.71),(2.4,2.71),(2.52,2.95),(2.71,2.95)],
             [ink,rim,stone,gold,lamp,ink,stone,gold,ink])
        for i in range(16):
            a = i*tau/16
            roundel(x+s*2.35*cos(a),z+s*2.35*sin(a),
                    [(y+h*s,r*s) for h,r in [(.96,.27),(1.23,.20),(1.91,.19),(2.16,.27)]],
                    [gold,stone,rim],6)
        for i in range(16):
            a = angle+i*tau/16
            slot = i in (0,8)
            shell = []
            for j in range(6):
                t = 1.49*j/5
                r = 2.74*cos(t)*s
                h = y+s*(2.68+2.86*sin(t))
                shell.append([(x+w*r*cos(a+b*tau/16),-z-w*r*sin(a+b*tau/16),h)
                              for b,w in [(0,.80),(0,1.02),(.11,1.02),(.14,.97),(.99,.97),(.99,.8)]])
            mesh.loft(shell,ink if slot else roof)
            if not slot:
                mesh.cable([(row[1][0],row[1][1],row[1][2],.053*s) for row in shell],gold,5)
        rail([(5.49,.47),(5.67,.47),(5.73,.19),(6.1,.23),(6.26,.17),(6.87,.038)],
             [gold,ink,lamp,gold,gold],8)
        # Each meridian slit faces the shared optical bench. Seat the
        # telescope inside the drum, in the same frame as the shutters.
        ca,sa=cos(angle+pi/16),sin(angle+pi/16)
        def objective(d,r,t):
            u,v=r*cos(t),r*sin(t)
            return (x+s*(d*ca-u*sa),-z-s*(d*sa+u*ca),y+s*(3.28+.245*d+v))
        mesh.loft([[objective(d,r,i*tau/12) for i in range(12)] for d,r in [
            (1.68,.42),(2.55,.47),(2.62,.39),(3.16,.38),(3.22,.47),
            (3.40,.47),(3.49,.40),(3.49,.34),(3.41,.30),(3.46,.17)]],
            aperture,[ink,gold,roof,gold,ink,gold,gold,ink,aperture])

    # A continuous walking surface over a succession of vaulted openings.
    def gallery(start,end,count,first,last):
        x,z = start
        dx,dz = end[0]-x,end[1]-z
        length = hypot(dx,dz)
        step = length/count
        dx,dz = dx/length,dz/length
        def point(u,v,h):
            return (x+dx*u-dz*v,-z-dz*u-dx*v,h)
        def block(u,profiles,mats):
            mesh.loft([[point(u+a*w,b*d,h) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                       for h,w,d in profiles],mats[0],mats)
        y = -8.78
        r = step*.412
        spring = y-r-.83
        for i in range(count+1):
            if (i==0 and not first) or (i==count and not last):
                continue
            u = step*i
            xx,zz,_ = point(u,0,0)
            base = min(spring-.77,floor(xx,-zz)-1.12)
            block(u,[(base,.93,1.49),(spring-.49,.62,1.13),(spring-.27,.82,1.31),
                     (spring,.82,1.31)], [stone,ink,rim])
            block(u,[(spring,.55,1.04),(y-.38,.55,1.04)], [stone])
            block(u,[(y-.22,.44,1.32),(y+.36,.44,1.32),(y+.47,.50,1.41)], [stone,rim])
            for side in (-1,1):
                xx,zz,_ = point(u,side*1.04,0)
                roundel(xx,-zz,[(y+.43,.23),(y+.55,.18),(y+.87,.16),(y+1.02,.04)],
                        [gold,lamp,gold],6)
        for i in range(count):
            u = (i+.5)*step
            arch = []
            for j in range(10):
                t = pi*j/9
                arch.append([point(u+r*cos(t),w,h) for w,h in
                             [(-1.05,spring+r*sin(t)),(1.05,spring+r*sin(t)),(1.05,y-.32),(-1.05,y-.32)]])
            mesh.loft(arch,stone)
            for k in range(9):
                rows = []
                for j in [k+.014,k+.986]:
                    a = j*pi/9
                    rows.append([point(u+rad*cos(a),v,spring+rad*sin(a))
                                 for rad,v in [(r-.054,-1.15),(r-.054,1.15),(r+.32,1.15),(r+.32,-1.15)]])
                mesh.loft(rows,rim if k!=4 else gold)
            block(u,[(y-.42,step*.5,1.11),(y-.23,step*.5,1.32),(y,step*.5,1.32)],
                  [ink,rim])
            for side in (-1,1):
                if start==(35.8,12) and i==0 and side==1:
                    continue
                mesh.loft([[point(u+du,side*v,h) for v,h in [(.91,y),(1.24,y),(1.24,y+.28),(.91,y+.28)]]
                           for du in (-step*.5,step*.5)],stone)

    towers = [(27,15,.99),(-21,22,.86),(-29,-22,1.1),(26,-38,.81)]
    occupied = {(x,z) for x,z,s in towers}
    for x,z,s in towers:
        tower(x,z,atan2(-z,-x)-pi/16,s)
    for a,b,n in [((35.8,12),(27,15),2),((27,15),(12,34),4),((12,34),(-9,33),4),
                  ((-9,33),(-21,22),3),((-21,22),(-38,6),4),((-38,6),(-39,-8),2),
                  ((-39,-8),(-29,-22),3),((-29,-22),(-11,-37),4),
                  ((-11,-37),(7,-42),3),((7,-42),(26,-38),3)]:
        gallery(a,b,n,a not in occupied,b not in occupied)
        occupied.update([a,b])

    # Rise from the upper bend in the calibration walk to the first open bay.
    for i in range(20):
        x,z = 34.05-.021*i,6.83+.239*i
        top = -13.69+4.91*i/19
        mesh.loft([[(x+dx*w,-z+dz*d,h) for dx,dz in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                   for h,w,d in [(floor(x,z)-.61,.87,.146),(top-.08,.87,.146),(top,.91,.16)]],
                  stone,[stone,rim])

    # Copper sconces are attached to the outward face of each arcade pier.
    for i in range(4):
        angle=i*pi/2
        for offset in (-7.2,0,7.2):
            x,z = 9.37*cos(angle)-offset*sin(angle),9.37*sin(angle)+offset*cos(angle)
            roundel(x,z,[(-7.09,.046),(-6.48,.29),(-6.32,.39),(-6.22,.31),
                         (-5.49,.28),(-5.41,.4),(-5.12,.105)], [gold,ink,gold,lamp,gold,roof],8)
            mesh.cable([(x-.63*cos(angle),-z+.63*sin(angle),-6.64,.115),
                        (x,-z,-6.49,.115)],gold,6)

    def cypress(x,z,h):
        y = floor(x,z)
        roundel(x,z,[(y-.34,h*.052),(y+.4*h,h*.022)],[stems],5)
        for k in range(2):
            a = 2.4*k
            r = h*(.118 if k==0 else .079)
            crown = []
            for t,w in [(.16,.42),(.28,.99),(.58,.8),(.84,.38),(1,.048)]:
                d = 0 if k==0 else .09*h*(1.-t*.62)
                u,v = x+d*cos(a)+h*.058*t*t,z+d*sin(a)
                crown.append([(u+w*r*cos(a+b*1.257+t),-v+w*r*sin(a+b*1.257+t),
                               y+t*h*(1-.12*k)) for b in range(5)])
            mesh.loft(crown,spruce,[spruce,spruce,leaf,leaf])

    for x,z,h in [(25,11,4.8),(32,9,5.7),(38,8,4.4),(19,24,5.6),
                  (-18,22,4.7),(-28,12,4),(-24,-20,5.8),(-8,-28,6),
                  (27,-18,4.7),(15,-15.5,4.8),(-18,-6,3.8),(37,-2,3.4)]:
        for i in range(4):
            a = i*2.39
            cypress(x+i*.79*cos(a),z+i*.79*sin(a),h*rng.uniform(.63,1.17))

    # Radial ridges beyond the outer gallery. The saddles intentionally
    # alternate with taller peaks so that mist can separate successive spurs.
    def summit(x,z,rise,r):
        top = min(-1.85,floor(x,z)+rise)
        profile = [(a,r*rng.uniform(.69,1.12),rng.uniform(-1.0,1.0)) for a in
                   (j*tau/10 for j in range(10))]
        rows = []
        for t,w in [(0,1.12),(.39,.89),(.49,.69),(.64,.60),(.86,.43),(1,.18)]:
            row = []
            for a,radius,tilt in profile:
                u,v = x+w*radius*cos(a)+.21*r*t,z+w*.77*radius*sin(a)+.18*r*t
                y = floor(u,v)-.9
                row.append((u,-v,min(-1.14,y+(top-y+tilt)*t)))
            rows.append(row)
        mesh.loft(rows,cliff,[cliff,grass,cliff,cliff,crag])
    for i in range(26):
        a = i*tau/26
        r = 51+5.4*sin(3*a)+rng.uniform(-3,4)
        summit(r*cos(a),r*sin(a),rng.uniform(7,17),rng.uniform(8.5,14.4))
        summit(1.43*r*cos(a+.11),1.43*r*sin(a+.11),rng.uniform(16,28),rng.uniform(13,19))
    for x,z in [(38,22),(25,32),(-31,27),(-39,-28),(21,-46),(-43,2)]:
        summit(x,z,7.5,7)

    # Fine silhouettes on the far ridge, anchored to the exposed rock.
    rock = BVHTree.FromPolygons(mesh.vertices,mesh.faces)
    for i in range(80):
        a = i*.079+rng.uniform(-.05,.05)
        r = 43+3.1*cos(7*a)+rng.uniform(-1.6,2.4)
        x,z = r*cos(a),r*sin(a)
        hit = rock.ray_cast((x,-z,40),(0,0,-1))[0]
        y = max(hit.z,floor(x,z)) if hit else floor(x,z)
        h = min(rng.uniform(2.7,6.7),-1.6-y)
        if h>2:
            roundel(x,z,[(y-.51,.33*h),(y+.49*h,.19*h),(y+h,.054)], [spruce,leaf],5)

    base = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,z-base) for x,y,z in mesh.vertices]
    obj = mesh.object('sanctuary-highlands')
    finish_surface(obj,reach=.51)
    export_model(obj,42000,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'sanctuary-highlands.blend'),compress=True)
    print(f'Highlands anchor {base:.5f}')


if __name__ == '__main__':
    build()
