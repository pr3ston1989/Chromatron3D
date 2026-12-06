"""Current-cut escarpment, carbonate terraces and sea pens of the benthic station."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from blender_sculpt import paint


def build():
    reset_scene()
    name = 'abyss-current-scarp'
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder/'abyss-terrain.blend')) as (_, library):
        library.meshes = ['abyss-terrain']
    terrain = library.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def floor(x,y):
        return bed.ray_cast((x,y,80),(0,0,-1))[0].z - 40

    mesh = Sculpture()
    rng = Random(5401)
    marl = paint('Bathyal marl', (.081,.129,.143), .06,.86)
    shade = paint('Scoured undercut', (.046,.079,.098), .08,.84)
    strata = paint('Carbonate bedding', (.136,.172,.165), .05,.82)
    silt = paint('Settled foraminiferal ooze', (.138,.179,.172), .04,.91)
    iron = paint('Ferromanganese crust', (.086,.111,.121), .22,.74)
    stalk = paint('Sea pen rachis', (.261,.128,.120), .04,.71)
    tissue = paint('Sea pen polyp leaves', (.407,.178,.146), .045,.62)
    edge = paint('Sea pen feeding fringe', (.488,.303,.201), .03,.68,.055)
    sponge = paint('Vase sponge ochre wall', (.312,.165,.084), .025,.85)
    mantle = paint('Vase sponge rolled lip', (.465,.298,.155), .025,.74)

    def bank(cx,cy,angle,length,depth,height,windows,phase):
        # A continuous section sweeps round the lip, underside and sheltered
        # back. The lower surface lifts clear of the seabed at the tidal cuts.
        heading=(cos(angle),sin(angle))
        across=(-heading[1],heading[0])
        sections=[]
        for i in range(35):
            t=i/34
            u=(t-.5)*length
            taper=sin(pi*t)**.86
            bends=1.38*sin(t*tau+.48*phase)+.41*sin(t*12+phase)
            ripple=.19*sin(32*t+phase)+.17*sin(15*t)
            crest=height*(.68+.21*sin(7*t+phase)+.13*cos(13*t))*taper
            opening=0
            for centre,radius in windows:
                d=(t-centre)/radius
                if abs(d)<1:
                    opening=max(opening,(1-d*d)**.59)
            joint=.32*sin(21*t+.51*phase)+.17*cos(43*t+phase)
            ledge=max(.30,depth*(.32+.67*taper)*(1+joint))
            section=[]
            for lateral,level in [(-.72,0),(0,0),(.68,0),(.94,.24),(1,.57),(.89,.80),
                                  (.61,.96),(.02,1),(-.54,.95),(-.86,.87),(-1.04,.78),
                                  (-.99,.70),(-.82,.64),(-.91,.54),(-.86,.42),(-.73,.28)]:
                d=bends+ledge*lateral+.48*taper*sin(35*t+level*3+phase)
                x=cx+u*heading[0]+d*across[0]
                y=cy+u*heading[1]+d*across[1]
                g=floor(x,y)
                roof=g-.27+crest*(1+.19*sin(32*t+1.6*lateral))+.38*taper*(ripple-lateral)
                sole=min(g-.90+opening*(.65*crest+.77),roof-.85)
                z=sole+(roof-sole)*level
                section.append((x,y,z))
            sections.append(section)
        first=len(mesh.vertices)
        n=len(sections[0])
        mesh.vertices.extend(p for row in sections for p in row)
        bands=[shade,shade,shade,marl,marl,marl,silt,silt,marl,strata,marl,shade,strata,marl,shade,shade]
        for i in range(len(sections)-1):
            for j in range(n):
                a=first+i*n+j
                b=first+i*n+(j+1)%n
                mesh.face((a,a+n,b+n,b),bands[j])
        mesh.face(tuple(first+i for i in reversed(range(n))),shade)
        mesh.face(tuple(first+n*(len(sections)-1)+i for i in range(n)),shade)

    bank(-14.6,25.1,.19,30,3.8,8.4,[(.39,.16),(.73,.09)],.38)
    bank(17.7,20.1,-.60,20,2.7,5.4,[(.54,.14)],1.26)
    bank(-24.6,-4.4,1.01,18,3.0,4.7,[],1.86)
    bank(21.3,-17.5,-.88,16,2.5,4.1,[],.22)
    # Fractured blocks on the outside bend rise behind the station. The
    # lower tiers overlap the bank rather than terminating in a clean edge.
    for cx,cy,sx,sy,rise in [(-29,21,5.6,3.8,5.1),(-23,27,6.2,4.2,6),
                             (-11,28,4.9,3.3,5.8),(15,26,6.8,5.2,7.8),
                             (25,23,6,4.7,8.2),(32,16,5.4,3.4,6.8),
                             (-26,-3,3.8,3.4,3.8),(20,-20,4.8,3.6,3.6)]:
        for spur in range(3):
            x,y=cx+spur*1.52,cy-spur*1.16
            size=1-.18*spur
            outline=[]
            for j in range(9):
                a=tau*j/9+rng.uniform(-.17,.17)
                k=size*rng.uniform(.72,1.14)
                outline.append((sx*k*cos(a),sy*k*sin(a),rng.uniform(-.42,.34)))
            crown=min(-2.2,floor(x,y)+rise*size)
            rings=[]
            for k,level,shift in [(1.02,0,0),(.93,.43,0),(.92,.62,-.13),
                                  (.82,.71,-.10),(.85,.77,-.09),(.67,1,-.28)]:
                row=[]
                for u,v,crack in outline:
                    xx,yy=x+k*u+shift*sx,y+k*v
                    g=floor(xx,yy)-.56
                    z=g+(crown+.25*u-.20*v+crack-g)*level
                    row.append((xx,yy,z))
                rings.append(row)
            mesh.loft(rings,marl,[shade,marl,strata,iron,silt])
    ledges=BVHTree.FromPolygons(mesh.vertices,mesh.faces)

    def surface(x,y):
        hit=ledges.ray_cast((x,y,60),(0,0,-1))[0]
        return max(floor(x,y),hit.z) if hit else floor(x,y)

    # Part-buried nodules in flow shadows, plus thin overlapping carbonate
    # flags at each bank's toe. Their bedding dips in the same direction.
    for cx,cy,radius in [(-20,17,4.2),(-23,-8,3.5),(17.7,16.3,4.0),(24,-13,3.1)]:
        for i in range(19):
            a=rng.uniform(0,tau)
            r=radius*rng.random()**.5
            x,y=cx+r*cos(a),cy+.77*r*sin(a)
            scale=rng.uniform(.25,.62) if i>5 else rng.uniform(.72,1.45)
            footprint=[(scale*cos(t*tau/7+a)*rng.uniform(.8,1.2),
                        scale*sin(t*tau/7+a)*rng.uniform(.54,.91)) for t in range(7)]
            z=surface(x,y)
            mesh.loft([[(x+k*u,y+k*v,min(z,surface(x+k*u,y+k*v))-.22 if level==0
                         else z+scale*level+.20*u) for u,v in footprint]
                       for k,level in [(1,0),(.97,.29),(.66,.38)]],
                      marl,[iron if i>5 else marl, strata if i<6 else iron])

    weights={}
    # Flattened paired polyp leaves branch from a single curved rachis. The
    # exported UV height weights all tissues equally at shared points.
    for cx,cy,count in [(-18.2,17.4,11),(-23,-5,9),(16.4,17.1,12),(21,-15.8,9)]:
        for i in range(count):
            angle=rng.uniform(0,tau)
            reach=rng.uniform(.45,3.5)
            x,y=cx+reach*cos(angle),cy+.69*reach*sin(angle)
            z=surface(x,y)-.12
            h=rng.uniform(1.0,2.2)
            a=rng.uniform(-.6,.6)+.22
            dx,dy=cos(a),sin(a)
            first=len(mesh.vertices)
            def axis(t):
                return x+.28*h*t*t,y+.09*h*t*t,z+h*t
            mesh.cable([(*axis(t),h*w) for t,w in [(0,.068),(.22,.047),(.60,.036),(1,.017)]],stalk,5)
            for k in range(6):
                t=.23+k*.116
                reach=h*(.12+.17*sin(pi*k/6))
                for side in (-1,1):
                    xx,yy,zz=axis(t)
                    rings=[]
                    for run,lift,w in [(0,0,.033),(.59,.072,.084),(1,.19,.015)]:
                        u=side*reach*run
                        rings.append([(xx+u*dx-q*dy*h*w,yy+u*dy+q*dx*h*w,zz+h*(lift+v*w))
                                      for q,v in [(0,-.6),(.48,0),(0,.62),(-.5,0)]])
                    mesh.loft(rings,tissue,[tissue,edge])
            for index in range(first,len(mesh.vertices)):
                # Store authored flex above the local sediment line, in metres.
                weights[index]=max(0,mesh.vertices[index][2]-z)

    # Colonies on the exposed crowns attach directly to rock, above the
    # sediment dwellers. Undulating hollow cups share a narrow holdfast.
    for cx,cy in [(-27,20),(-23,25),(16,25),(25,23),(33,15),(21,-19)]:
        for i in range(4):
            a=tau*i/4+rng.uniform(-.45,.45)
            x,y=cx+1.05*cos(a),cy+.77*sin(a)
            z=surface(x,y)-.14
            h=rng.uniform(.78,1.52)
            w=h*rng.uniform(.45,.71)
            rings=[]
            for level,radius in [(0,.24),(.22,.38),(.62,.67),(.91,.97),(1,1),
                                 (.96,.85),(.69,.61),(.39,.20)]:
                ring=[]
                for j in range(10):
                    theta=tau*j/10
                    flute=1+.14*sin(theta*3+a)+.08*cos(4*theta+1.7)
                    ring.append((x+w*radius*flute*cos(theta)+level*.31*cos(a),
                                 y+w*radius*flute*sin(theta)+level*.31*sin(a),
                                 z+h*level+level**2*.18*sin(theta*3+a)))
                rings.append(ring)
            mesh.loft(rings,sponge,[sponge,sponge,sponge,mantle,mantle,sponge,sponge])
    base=min(z for x,y,z in mesh.vertices)
    mesh.vertices=[(x,y,z-base) for x,y,z in mesh.vertices]
    obj=mesh.object(name)
    finish_surface(obj,reach=.47)
    # Sculpture.object recalculates normals without reordering vertices.
    uv=obj.data.uv_layers.active.data
    for polygon in obj.data.polygons:
        material=obj.data.materials[polygon.material_index]
        if material in (tissue,edge,stalk):
            for idx in polygon.loop_indices:
                vertex=obj.data.loops[idx].vertex_index
                uv[idx].uv=(weights[vertex],0)
    export_model(obj,25500,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    print(f'{name} anchor {base:.4f}')


if __name__=='__main__':
    build()
