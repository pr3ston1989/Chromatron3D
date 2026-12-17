"""Ground-hugging debris fans. Run node tools/bake-scree.mjs --sites first."""
import json
import sys
from math import cos, sin, tau, hypot
from pathlib import Path
from random import Random

import bpy
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

FOLDER = MODELS / 'scenery'
# Bed, weathered side, fresh chip and wind/current deposit.
FINISHES = {
    'frost': ('316d89', '559cbe', 'b5e8ef', 'e0f0f8'),
    'forge': ('3c2631', '583743', '925148', '694441'),
    'grotto': ('31244c', '58407e', '9673b2', '73629d'),
    'abyss': ('163d50', '316461', '75a9a0', '8a9e85'),
    'heliostat': ('6b5830', '997544', 'd4ad75', '859048'),
    'sanctuary': ('48313c', '815760', 'c49084', '73554b')
}


def sculpt(world):
    reset_scene()
    sites = json.loads((ROOT / 'node_modules/.cache/scree' / (world+'.json')).read_text())
    with bpy.data.libraries.load(str(FOLDER / (world+'-terrain.blend'))) as (_, data):
        data.meshes = [world+'-terrain']
    terrain = data.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    mesh = Sculpture()
    rng = Random('scree-'+world)
    rand = rng.uniform
    dark, side, broken, dust = [paint('Talus '+code, tuple((int(code[i:i+2],16)/255)**2.2
                               for i in (0,2,4)), .03, .44 if world=='frost' else .86)
                               for code in FINISHES[world]]

    def floor(x,z):
        return bed.ray_cast((x,-z,80),(0,0,-1))[0].z-40

    def fragment(x,z,angle,w,d,h,bank=False):
        count = 9 if bank else (5 if world in ('grotto','forge') else 6)
        profile = [(-.42,1.08),(.12,.84),(.74,.52),(1,.19)] if bank else [
                   (-.48,1),(.62,.85),(1,rand(.19,.74))]
        outline = [(tau*(i+rand(-.16,.16))/count,rand(.78,1.17),rand(-.12,.13))
                   for i in range(count)]
        rows = []
        for t,span in profile:
            ring = []
            for a,r,offset in outline:
                # The uphill shoulder rises into the parent outcrop.
                u = w*(cos(a)*r*span-(.36 if bank else .15)*t)
                v = d*sin(a)*r*span
                xx,zz = x+u*cos(angle)-v*sin(angle),z+u*sin(angle)+v*cos(angle)
                ring.append((xx,-zz,floor(xx,zz)+h*(t+offset)))
            rows.append(ring)
        top = dust if world=='frost' or rng.random()<.28 else broken
        mesh.loft(rows,dark,[dark,side,dust] if bank else [side,top])

    rng.shuffle(sites)
    centres = []
    for x,z,bearing in sites:
        if any(hypot(x-a,z-b)<2.05 for a,b in centres):
            continue
        centres.append((x,z))
        s = rand(.76,1.22)
        fragment(x,z,bearing,.92*s,.79*s,.24*s,True)
        for i in range(6):
            along = s*(-.32+.215*i)
            lateral = s*rand(-.74,.74)
            xx = x+along*cos(bearing)-lateral*sin(bearing)
            zz = z+along*sin(bearing)+lateral*cos(bearing)
            r = s*rand(.29,.49)*(1-.13*i)
            ratio = {'grotto':1.39,'frost':1.08,'forge':.94,'abyss':.56}.get(world,.64)
            fragment(xx,zz,bearing+rand(-.67,.67),r*.82,r*rand(.74,1.45),r*ratio*rand(.75,1.46))
        if len(centres)==68:
            break

    base = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,h-base) for x,y,h in mesh.vertices]
    obj = mesh.object(world+'-scree')
    finish_surface(obj,reach=.47)
    print(f'ANCHOR {world} {base:.5f} fans {len(centres)}')
    export_model(obj,22000,FOLDER)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(obj.name+'.blend')),compress=True)


for biome in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else FINISHES):
    sculpt(biome)
