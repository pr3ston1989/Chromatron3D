"""Blender surface accents for the six grounded campaign worlds.

Sample the real triangle surfaces in their campaign transforms. Only the new
meshes are saved. Print the base elevation to use in campaign-worlds.js.
"""
from math import cos, sin, tau, sqrt
from pathlib import Path
from random import Random
import json
import re
import subprocess
import sys
import bpy
from mathutils import Vector, Matrix

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

FOLDER = MODELS / 'scenery'
# Each rule limits growth to a particular host surface. Facets are sampled
# in proportion to surface area, with a bias toward the near bank.
HOSTS = {
    'heliostat': ('plantings|citron|orangery|pine-banks|orchard|ravine|garden-spring|belvedere',
                  'sage leaves|orange foliage|Citron (foliage|sunlit)|Citrus sunlit|Olive .*canopy|Olive crown|olive tips|needle pads|hedge foliage'),
    'sanctuary': ('plantings|terraced-beds|plum',
                   'Plum blossom|Plum blush|Plum burgundy|myrtle|Azalea flower'),
    'grotto': ('colonnade|buttress|geode-banks|foothills|outcrops|crystal-seam|crystal-fan|fault-shelf',
                'basalt|slate|tuff|flowstone|calcite folds|exposed beds|crest|seam matrix|broken calcite'),
    'frost': ('foothills|divide|cirque|outcrops|icefall|calved-shelf',
               'schist|gneiss|old glacier|blue ice|Calved ice|Serac|exposed beds|windslab|snow cornices'),
    'forge': ('foothills|caldera|lava-runs|outcrops',
               'basalt|scoria|ironstone|slag crust|exposed beds|column joints'),
    'abyss': ('foothills|current-scarp|dropoff|table-corals|outcrops|vent-reef',
               'Reef wall|marl|limestone|sulfide wall|Reef encrusting|exposed beds')
}
UP = Vector((0, 0, 1))


def survey(world, models):
    sources, surfaces = HOSTS[world]
    faces = []
    for name, anchor, size, angle, *_ in models:
        if not re.fullmatch(world+'-('+sources+')', name):
            continue
        reset_scene()
        bpy.ops.import_scene.gltf(filepath=str(FOLDER/(name+'.glb')))
        x, y, z = anchor
        sx, sy, sz = size if isinstance(size, list) else (size,)*3
        placement = (Matrix.Translation((x, -z, y)) @ Matrix.Rotation(angle, 4, 'Z')
                     @ Matrix.Diagonal((sx, sz, sy, 1)))
        for obj in bpy.context.scene.objects:
            if obj.type != 'MESH':
                continue
            transform = placement @ obj.matrix_world
            mesh = obj.data
            for tri in mesh.loop_triangles:
                material = mesh.materials[tri.material_index].name
                if not re.search(surfaces, material, re.I):
                    continue
                a, b, c = [transform @ mesh.vertices[i].co for i in tri.vertices]
                center = (a+b+c)/3
                normal = (b-a).cross(c-a)
                area = normal.length*.5
                normal.normalize()
                radius = center.xy.length
                if radius > 43 or center.z > -1.6 or area < .001 or normal.z < -.12:
                    continue
                weight = area / (1 + (radius/22)**4)
                if name.endswith(('crystal-seam','crystal-fan','calved-shelf','icefall','garden-spring')):
                    weight *= 3.2
                if world in ('heliostat','sanctuary'):
                    # Most of the silhouette is seen against the side of a
                    # crown. Give the exposed shoulder more shoots than the cap.
                    weight *= 1.8 if .05 < normal.z < .75 else 1
                    if name.endswith(('garden-spring','plum','orchard')):
                        weight *= 3
                faces.append((a, b, c, normal, material, weight))
    reset_scene()
    return faces


def build(world, models):
    faces = survey(world, models)
    mesh = Sculpture()
    rng = Random('faces-'+world)
    rand = rng.uniform
    garden = world=='heliostat'
    plants = garden or world=='sanctuary'
    reef = world=='abyss'
    ice = world=='frost'
    if plants:
        shade = paint('Deep myrtle foliage', (.023,.071,.036), 0,.88)
        green = paint('Olive tips foliage', (.119,.218,.048) if garden else (.057,.169,.103), 0,.74)
        tip = paint('Sunlit tips foliage', (.282,.398,.098) if garden else (.176,.32,.115), 0,.72)
        bloom = paint('Plum blossom sprays', (.664,.115,.277), 0,.74)
        blush = paint('Plum petals at dawn', (.979,.513,.519), 0,.69)
    elif reef:
        green = paint('Kelp bent blades', (.014,.175,.128), 0,.63)
        tip = paint('Kelp thin margins', (.065,.397,.225), 0,.61)
        bloom = paint('Sea fan twigs', (.426,.058,.045), 0,.62)
        blush = paint('Sea fan ivory tips', (.974,.426,.171), 0,.63)
    else:
        palette = {
            'frost': [('Calved ice foot',(.014,.079,.185)),('Glacier blue ice',(.039,.278,.475)),
                      ('Windblown firn',(.61,.796,.91)),('Calved ice edges',(.188,.61,.831))],
            'forge': [('Deep basalt',(.026,.019,.027)),('Fractured basalt',(.077,.048,.045)),
                      ('Hematite faces',(.193,.089,.055)),('Oxide basalt',(.128,.061,.043))],
            'grotto': [('Wet basalt',(.019,.011,.051)),('Cleaved slate',(.059,.046,.123)),
                       ('Calcite lip',(.231,.151,.319)),('Chalcedony beds',(.094,.071,.205))]
        }[world]
        shade, rock, rim, seam = [paint(name, color, .06, .36 if ice else .71) for name,color in palette]

    flex = []

    def spray(p, n, s, material, tilt):
        # A bent stem with pairs of spreading leaves, or a terminal plum
        # blossom. Root and growing tip share the local crown direction.
        plum = bool(re.search('Plum|Azalea',material))
        pine = 'needle pads' in material
        olive = 'olive' in material.lower()
        axis = Vector((cos(tilt),sin(tilt),0))
        aim = (n*.79+axis*.56+UP*.30).normalized()
        cross = aim.cross(UP)
        if cross.length<.05:
            cross = axis
        cross.normalize()
        root = p-n*(s*.095)
        elbow = p+(aim*.33+UP*.15)*s
        # Bow the leader outward on the sheltered side. Drooping pines,
        # silvery olive shoots and upright citrus catch different light.
        curve = .16*sin(2.4*tilt+p.y)
        bud = elbow+(aim*.39+cross*curve-UP*(.26 if pine else .08))*s
        mesh.cable([(*root,s*.057),(*elbow,s*.041),(*bud,s*.015)],shade,3)

        def leaf(origin, direction, width, mid, light):
            spine = origin+direction*(.54+.12*sin(tilt*7+origin.z))
            edge = direction.cross(UP)
            if edge.length<.001:
                edge = cross
            edge.normalize()
            edge = (edge+UP*(.54*sin(3.2*origin.x+tilt*4))).normalized()*width
            k = len(mesh.vertices)
            mesh.vertices.extend([origin,spine-edge,spine+UP*width*.63,spine+edge,
                                  origin+direction-UP*.38*width])
            for a,b,c in [(0,1,2),(0,2,3),(1,4,2),(2,4,3)]:
                mesh.face((k+a,k+b,k+c),light if c==3 else mid)

        if plum:
            leaf(elbow,(aim*.22+cross*.36)*s,s*.109,shade,green)
            # Cupped petals with a centre in warm shadow.
            up = (UP+n*.77).normalized()
            lateral = up.cross(cross).normalized()
            for j in range(5):
                a = tilt+j*tau/5
                ray = cos(a)*cross+sin(a)*lateral
                rim = (cos(a)*lateral-sin(a)*cross)*.144*s
                petal = bud+s*(ray*rand(.26,.34)+up*.14)
                k = len(mesh.vertices)
                mid = bud.lerp(petal,.65)
                mesh.vertices.extend([bud,mid-rim,mid+rim,petal-rim*.55,petal+rim*.55])
                for face,finish in [((0,1,2),bloom),((1,3,4,2),blush if j%3 else bloom)]:
                    mesh.face(tuple(k+i for i in face),finish)
            return
        for j in range(7):
            origin = elbow.lerp(bud,j/6)
            angle = (1 if j%2 else -1)*(.84-.057*j+.22*cos(tilt+j))
            reach = rand(.40,.67) if pine else rand(.32,.54)
            rise=rand(-.57,.14) if pine else rand(-.36,.41)
            direction=(aim*(.56+.07*j)+cross*angle+UP*rise).normalized()
            width=(.114 if pine else .089 if olive else .17)*s*(1.-.046*j)
            if olive:
                reach*=1.23
            leaf(origin,direction*reach*s,width,shade if j<2 else green,green if j<4 else tip)

    def leaves(p, n, s, tilt):
        # Narrow kelp blades on the reef.
        for j in range(5):
            a = tilt+j*2.39996
            direction = Vector((cos(a),sin(a),0))
            width = Vector((-sin(a),cos(a),0))
            length = s*rand(.62,1.34)
            aim = (direction*(.35+.21*cos(a*3))+n*.18+UP*1.25).normalized()
            root = p-n*.13*length
            mid = root+(aim*.55+width*(.16*cos(tilt+j)))*length
            point = root+(aim+Vector((.3,-.08,-.13))+width*(.28*sin(a)))*length
            span = (width+direction*(.72*sin(a*1.51))).normalized()*length*.136
            ridge = (UP*.16+direction*.10)*length
            first = len(mesh.vertices)
            mesh.vertices.extend([root,mid-span,mid+ridge,mid+span,point,mid-ridge*.66])
            for k,face in enumerate([(0,1,2),(0,2,3),(1,4,2),(2,4,3),
                                    (0,5,1),(0,3,5),(1,5,4),(5,3,4)]):
                mat = tip if k in (2,3) and j%2==0 else green
                mesh.face(tuple(first+m for m in face), mat)

    def fan(p, n, s, tilt):
        axis = Vector((cos(tilt),sin(tilt),0))
        up = (UP+n*.48).normalized()
        for i in range(-2,3):
            bend = p + (up*.44+axis*.15*i)*s
            apex = bend+(up*(.67-.12*abs(i))+axis*.148*i)*s
            mesh.cable([(*v,r*s) for v,r in [(p-.14*s*n,.069),(bend,.044),(apex,.017)]],bloom,4)
            end = bend.lerp(apex,.62)+axis*s*.145
            mesh.cable([(*bend,.037*s),(*end,.013*s)],blush,4)

    def fracture(p, n, s, tilt):
        # Faults share a bedding direction, unlike independent round pebbles.
        along = Vector((cos(tilt),sin(tilt),0))
        if abs(n.z)<.7:
            along = n.cross(UP).normalized()
        across = n.cross(along).normalized()
        along = across.cross(n).normalized()
        for j in range(3):
            w = s*(1-.28*j)
            center = p+along*(0,.55,-.58)[j]*s
            offset = across*rand(-.21,.21)
            height = rand(.44,1.58) if ice else rand(.29,.83)
            shape = [(cos(i*tau/5)*rand(.73,1.22),sin(i*tau/5)*rand(.69,1.16)) for i in range(5)]
            rings = []
            for h,r in [(-.5,.67),(.07,1),(.81,.8),(1,.58)]:
                rings.append([center+w*(along*u*r+across*v*.56*r+offset*h
                              +n*(height*h+.28*u-.08*v)) for u,v in shape])
            mesh.loft(rings,shade,[shade,rock,rim if ice or rng.random()<.42 else seam])

    limit = 490 if plants else 265 if reef else 179
    sites = []
    for a,b,c,n,material,_ in rng.choices(faces,weights=[t[-1] for t in faces],k=limit*12):
        t = sqrt(rng.random())
        p = a.lerp(b.lerp(c,rng.random()),t)
        if max(abs(p.x),abs(p.y))<10.65 or p.z > -1.65:
            continue
        s = rand(.29,.64) if plants else rand(.48,1.21) if reef else rand(.34,1.06)
        if any((p-q).length_squared < (.61*s)**2 for q in sites):
            continue
        tilt = rand(0,tau)
        start = len(mesh.vertices)
        if plants:
            if re.search('needle pads|Olive |orange foliage|Citrus',material,re.I):
                s *= 1.98
            elif 'Plum' in material:
                s *= 1.34
            # Keep extended tips clear of both the beam plane and edge walls.
            s = min(s,(max(abs(p.x),abs(p.y))-9.85)*.65)
            s=min(s,(-.85-p.z)*.65)
            spray(p,n,s,material,tilt)
        elif reef:
            if len(sites)%4==0:
                fan(p,n,s,tilt)
            else:
                leaves(p,n,s,tilt)
        else:
            fracture(p,n,s,.29+.35*sin(.24*p.x)+rand(-.21,.21))
        if plants or reef:
            # One flex value per vertex, shared across material seams.
            # Distances are measured before world elevation is rebased.
            for v in mesh.vertices[start:]:
                distance = (Vector(v)-p).length / s
                flex.append(min(1.,max(0.,(distance-.16)/.82)))
        sites.append(p)
        if len(sites)==limit:
            break

    base = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,h-base) for x,y,h in mesh.vertices]
    obj = mesh.object(world+'-relief')
    if plants:
        for mat in obj.data.materials:
            mat.use_backface_culling=False
    finish_surface(obj,reach=.49)
    if flex:
        assert len(flex)==len(obj.data.vertices)
        uv=obj.data.uv_layers.active.data
        for loop in obj.data.loops:
            uv[loop.index].uv.x=flex[loop.vertex_index]
    print(f'ANCHOR {world} {base:.5f} sites {len(sites)}')
    export_model(obj,21000,FOLDER)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    placements = json.loads(subprocess.check_output([
        'node','--input-type=module','-e',
        "import {CAMPAIGN_WORLDS as w} from './src/campaign-worlds.js';"
        "console.log(JSON.stringify(Object.fromEntries(w.map(s=>[s.id,s.models]))))"
    ],cwd=ROOT))
    for world in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else HOSTS:
        build(world,placements[world])
