"""Model low relief along surveyed terrain lines in five campaign landscapes."""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from blender_sculpt import paint


# The surveyed lines cross the frame, leaving breaks for each landmark, path
# and watercourse. Coordinates are in the game's horizontal X/Z plane.
WORLDS = {
    'heliostat': [
        [(-28,-15),(-23,-10),(-23,-4),(-21,2)], [(14,-12),(19,-9),(23,-8),(29,-11)],
        [(-7,16),(-1,18),(5,18),(13,22)], [(1,-30),(5,-24),(9,-22)]],
    'grotto': [
        [(-32,10),(-26,12),(-20,11),(-14,14)], [(12,-23),(17,-19),(23,-17),(30,-20)],
        [(13,19),(17,22),(24,24)], [(-8,-27),(-14,-29),(-19,-34)]],
    'frost': [
        [(-29,-1),(-23,2),(-19,7),(-14,11)], [(12,-19),(17,-13),(21,-9),(27,-8)],
        [(-3,19),(2,23),(9,26)], [(1,-34),(8,-27),(15,-25)]],
    'forge': [
        [(-27,13),(-21,8),(-17,5),(-12,4)], [(13,-17),(17,-14),(22,-15),(25,-20)],
        [(-5,18),(0,21),(7,23)], [(13,14),(19,17),(25,21)]],
    'abyss': [
        [(-25,13),(-21,8),(-17,5),(-14,2)], [(13,-18),(16,-14),(22,-11),(30,-13)],
        [(-6,18),(1,21),(7,24)], [(-7,-27),(-13,-30),(-19,-35)]]}

PALETTES = {
    'heliostat': ((.162,.125,.076),(.280,.224,.141),(.128,.173,.077)),
    'grotto': ((.055,.052,.095),(.107,.102,.164),(.178,.194,.226)),
    'frost': ((.062,.172,.252),(.177,.311,.385),(.509,.623,.648)),
    'forge': ((.044,.034,.039),(.107,.073,.064),(.160,.115,.091)),
    'abyss': ((.048,.095,.102),(.112,.172,.155),(.218,.230,.177))}


def build(theme):
    reset_scene()
    folder = MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/(theme+'-terrain.blend'))) as (_,target):
        target.meshes = [theme+'-terrain']
    terrain = target.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(face.vertices) for face in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    shape = Sculpture()
    rng = Random(546+list(WORLDS).index(theme))
    dark,face,cap = [paint(theme+' '+name,color,.045,.84) for name,color in
                     zip(('weathered joints','exposed beds','crest'),PALETTES[theme])]

    def point(x,z,lift):
        hit = bed.ray_cast((x,-z,100),(0,0,-1))[0]
        return (x,-z,hit.z+lift)

    def block(x,z,dx,dz,length,width,h,n):
        # A broken, tilted cap over a wider embedded base. Keep each corner
        # seated independently even where a block crosses a terrain triangle.
        twist = rng.uniform(-.12,.12)
        contour = [(cos(j*tau/n+twist)*rng.uniform(.86,1.08),
                    sin(j*tau/n+twist)*rng.uniform(.92,1.04)) for j in range(n)]
        rings=[]
        for scale,rise in ((.97,-.6),(1,.34),(.91,.83),(.78,1)):
            ring=[]
            for u,v in contour:
                a,b=u*length*scale,v*width*scale
                ring.append(point(x+dx*a-dz*b,z+dz*a+dx*b,h*(rise+.18*u-.09*v)))
            rings.append(ring)
        shape.loft(rings,dark,[dark,face,cap])

    # Cross sections of snow over blue ice, an overhanging slate bed, and
    # a softer, asymmetrical shell bank washed by the deepwater current.
    sections={
        'frost':[(-1,-.38),(-.83,.24),(-.64,.36),(-.56,.86),(-.39,1.01),
                 (.13,.89),(.63,.42),(1,-.24)],
        'grotto':[(-1,-.26),(-.88,.27),(-.66,.35),(-.69,.56),(-.55,.61),
                  (-.51,.91),(-.25,1),(.48,.49),(1,-.29)],
        'abyss':[(-1,-.16),(-.54,.36),(-.15,.85),(.09,1),(.33,.51),(.77,.14),(1,-.21)]}
    def ribbon(path, profile, offset):
        # Reuse the cross section at each bend. A bisector turns its crest
        # smoothly while retaining the abrupt stepped face of the material.
        directions = []
        for (x,z),(nx,nz) in zip(path,path[1:]):
            length = hypot(nx-x,nz-z)
            directions.append(((nx-x)/length,(nz-z)/length))
        width = (1.68 if theme=='frost' else 1.31)*rng.uniform(.81,1.31)
        height = (1.41 if theme=='grotto' else 1.03)*rng.uniform(.78,1.35)
        last = None
        segments = len(directions)
        for seg,((ax,az),(bx,bz)) in enumerate(zip(path,path[1:])):
            for j in range(1 if seg else 0,8):
                t = j/7
                phase = seg+t
                dx,dz = directions[seg]
                if j==7 and seg+1<segments:
                    nx,nz = directions[seg+1]
                    magnitude = hypot(dx+nx,dz+nz)
                    dx,dz = (dx+nx)/magnitude,(dz+nz)/magnitude
                taper = .12+.88*sin(pi*phase/segments)**.61
                across = offset+.49*sin(2.3*phase)+.17*sin(5.1*phase)
                row = []
                for u,h in profile:
                    v = across+u*width*taper*(1+.16*cos(3.2*phase))
                    rise = height*taper*(h*(1+.22*sin(4.5*phase))+.09*sin(6.7*phase+u))
                    row.append(len(shape.vertices))
                    shape.vertices.append(point(ax+(bx-ax)*t-dz*v,az+(bz-az)*t+dx*v,rise))
                if last is None:
                    shape.face(tuple(reversed(row)),dark)
                else:
                    for col in range(len(profile)-1):
                        mat = cap if profile[col][1]>=.82 else dark if col==1 else face
                        shape.face((last[col],last[col+1],row[col+1],row[col]),mat)
                last = row
        shape.face(tuple(last),dark)

    for path in WORLDS[theme]:
        if theme in sections:
            ribbon(path,sections[theme],0)
            if theme=='abyss':
                ribbon(path,sections[theme],1.85)
        for seg,((ax,az),(bx,bz)) in enumerate(zip(path,path[1:])):
            length=hypot(bx-ax,bz-az)
            dx,dz=(bx-ax)/length,(bz-az)/length
            if theme in ('heliostat','forge'):
                count=max(2,round(length/(1.6 if theme=='heliostat' else 2.4)))
                for i in range(count):
                    t=(i+.5)/count
                    x,z=ax+(bx-ax)*t,az+(bz-az)*t
                    if theme=='heliostat':
                        block(x,z,dx,dz,length/count*.67,.61,rng.uniform(.53,.86),8)
                        if i%2==0:
                            block(x-dz*.81,z+dx*.81,dx,dz,.65,.38,.35,6)
                    else:
                        for k in range(1+i%3):
                            offset=(k-.5)*1.25
                            block(x-dz*offset,z+dx*offset,dx,dz,rng.uniform(.79,1.41),rng.uniform(.60,1.03),
                                  rng.uniform(.43,1.63),6)
                continue
            if theme=='grotto' and seg%2==0:
                for j in range(4):
                    t=rng.uniform(.14,.81)
                    block(ax+dx*length*t-dz*1.5,az+dz*length*t+dx*1.5,dx,dz,.63,.36,.71,5)
    floor=min(v[2] for v in shape.vertices)
    shape.vertices=[(x,y,z-floor) for x,y,z in shape.vertices]
    print(f"{theme} placement Y = {floor-40:.4f}")
    model=shape.object(theme+'-outcrops')
    finish_surface(model,reach=.47)
    export_model(model,4300,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(model.name+'.blend')),compress=True)


if __name__=='__main__':
    for theme in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else WORLDS:
        build(theme)
