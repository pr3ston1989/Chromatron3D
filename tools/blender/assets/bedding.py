"""Expose resistant, dipping rock beds across the actual campaign cliffs."""
from math import sin, cos, floor
from pathlib import Path
from random import Random
import json
import re
import subprocess
import sys
import bpy
from mathutils import Vector, Matrix

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

FOLDER = MODELS / 'scenery'
# Vertical spacing, regional dip, projection of ledges, shadow/face/lip.
BEDS = {
    'heliostat': (1.19,.13,.06,.36,'Dry limestone',('493c34','987148','b99a66')),
    'sanctuary': (1.59,-.34,.08,.33,'Highland shale',('362539','694758','a5757b')),
    'grotto': (1.03,-.21,.19,.38,'Chipped basalt',('211942','443366','8562aa')),
    'forge': (1.32,.08,-.16,.45,'Oxide basalt',('2a2128','5c3b39','915347')),
    'frost': (1.75,-.10,.14,.27,'Calved ice',('234f73','639db9','c7e5ef')),
    'abyss': (1.47,.24,.05,.43,'Reef wall',('0a2335','174756','457e7d'))
}

def build(world,models):
    spacing,dx,dy,depth,label,colours = BEDS[world]
    rng = Random(world+'-bedding')
    def level(p):
        return (p.z+dx*p.x+dy*p.y+.45*sin(.47*p.y+.24*p.x)+.21*cos(.72*p.x))/spacing

    cuts = []
    for name,anchor,scale,yaw,*_ in models:
        if not re.search('-(range|outcrops|pine-banks|highlands|divide|cirque|caldera|dropoff|current-scarp|buttress|vault|geode-banks|fault-shelf|icefall|calved-shelf|colonnade|fan-slope|sponge-ledge|vent-reef|crystal-fan|crystal-seam)$',name):
            continue
        reset_scene()
        bpy.ops.import_scene.gltf(filepath=str(FOLDER/(name+'.glb')))
        x,y,z = anchor
        sx,sy,sz = scale if isinstance(scale,list) else [scale]*3
        placement = Matrix.Translation((x,-z,y)) @ Matrix.Rotation(yaw,4,'Z') @ Matrix.Diagonal((sx,sz,sy,1))
        for obj in bpy.context.scene.objects:
            if obj.type!='MESH':
                continue
            transform = placement @ obj.matrix_world
            mesh = obj.data
            for tri in mesh.loop_triangles:
                material = mesh.materials[tri.material_index].name
                if not name.endswith(('-range','-outcrops')) and not re.search(
                    'basalt|slate|tuff|flowstone|Hillside (exposed|ochre)|Highland |ice shear|Calved ice|Serac|schist|gneiss|old glacier|blue ice|Caldera (?!exposed)|Reef wall|marl|Scoured undercut|Carbonate|Garden mineral ledges|sulfide wall|seam matrix|vault strata',material,re.I):
                    continue
                a,b,c = [transform @ mesh.vertices[i].co for i in tri.vertices]
                n = (b-a).cross(c-a).normalized()
                if not -.29 < n.z < .64:
                    continue
                levels = [level(q) for q in (a,b,c)]
                for k in range(floor(min(levels))+1,floor(max(levels))+1):
                    edge = []
                    for i,(u,v) in enumerate(((a,b),(b,c),(c,a))):
                        r,t = levels[i],levels[(i+1)%3]
                        if min(r,t)<=k<max(r,t):
                            edge.append(u.lerp(v,(k-r)/(t-r)))
                    if len(edge)!=2:
                        continue
                    u,v = edge
                    mid = (u+v)*.5
                    length = (u-v).length
                    if length<.45 or mid.xy.length>48 or mid.z < -21 or mid.z > -1.65:
                        continue
                    if min(max(abs(q.x),abs(q.y)) for q in (u,v,mid))<11.1:
                        continue
                    # Prefer walls facing the basin and beds with long runs.
                    facing = n.dot(-mid.normalized())
                    if facing<-.14:
                        continue
                    fold = .65+.25*sin(k*2.7+.3*mid.x)+.19*cos(mid.y*.86)
                    score = min(3,length)*fold*(1+facing)/(1+(mid.xy.length/31)**2)
                    cuts.append((score,u,v,n,fold))

    reset_scene()
    mesh = Sculpture()
    mats = [paint(label+' '+role,tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4)),.045,
                  .38 if world=='frost' else .8)
            for role,code in zip(('cleft','shelf','lip'),colours)]
    for _,a,b,n,fold in sorted(cuts,key=lambda t:t[0],reverse=True)[:340]:
        axis = (b-a).normalized()
        up = n.cross(axis).normalized()
        if up.z<0:
            up.negate()
        # A recessed seam, broken overhang and eroded upper edge. Each cross
        # section intersects the source triangle, including at the broken ends.
        h = depth*fold*rng.uniform(.73,1.14)
        rows = []
        for t,span in ((.01,.26),(.17,.95),(.58,1.14),(.88,.9),(.99,.31)):
            p = a.lerp(b,t)
            width = span*rng.uniform(.72,1.16)
            rows.append([p+h*(up*height+n*offset*width) for height,offset in
                         [(-.56,-.44),(-.21,.74),(.19,1),(.41,.86),(.73,-.42)]])
        first = len(mesh.faces)
        mesh.loft(rows,mats[0],[mats[1]]*4)
        for i in range(4):
            for j,mat in enumerate((0,1,1,2,0)):
                if mats[mat] not in mesh.palette:
                    mesh.palette.append(mats[mat])
                mesh.finishes[first+1+5*i+j] = mesh.palette.index(mats[mat])
    base = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,h-base) for x,y,h in mesh.vertices]
    obj = mesh.object(world+'-bedding')
    finish_surface(obj,reach=.65)
    print(f'ANCHOR {world} {base:.5f} sections {min(340,len(cuts))}')
    export_model(obj,16500,FOLDER)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(obj.name+'.blend')),compress=True)

if __name__=='__main__':
    placements = json.loads(subprocess.check_output([
        'node','--input-type=module','-e',
        "import {CAMPAIGN_WORLDS as w} from './src/campaign-worlds.js';"
        "console.log(JSON.stringify(Object.fromEntries(w.map(s=>[s.id,s.models]))))"
    ],cwd=ROOT))
    for world in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else BEDS:
        build(world,placements[world])
