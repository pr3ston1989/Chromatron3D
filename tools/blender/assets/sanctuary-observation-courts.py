"""Stepped outdoor galleries built into the two orrery slopes."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder/'sanctuary-terrain.blend')) as (_, data):
        data.meshes = ['sanctuary-terrain']
    terrain = data.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def ground(x, y):
        return bed.ray_cast((x, y, 80), (0, 0, -1))[0].z - 40

    mesh = Sculpture()
    masonry = paint('Amphitheatre ashlar', (.224,.173,.158), .05,.82)
    ochre = paint('Ochre limestone seats', (.42,.305,.212), .03,.76)
    chalk = paint('Honed seat lip', (.51,.407,.311), .04,.72)
    bronze = paint('Gallery bronze', (.226,.152,.073), .55,.45)
    ceramic = paint('Oxidised column collar', (.092,.199,.19), .35,.51)
    linen = paint('Observatory woven linen', (.132,.298,.277), .02,.91)
    braid = paint('Observatory linen border', (.474,.337,.179), .04,.82)
    weights = {}
    rng=Random(712)

    for cx,cy,bearing,scale,dais,bays in [
            (-19.3,-3.8,pi,1.12,-13.12,4), (2.9,17.8,pi/2,.92,-12.36,3)]:
        def xy(r, a):
            return (cx+scale*r*cos(bearing+a), cy+scale*r*sin(bearing+a))

        def block(r0, r1, a0, a1, top, finish):
            corners = [xy(r,a) for r,a in [(r0,a0),(r1,a0),(r1,(a0+a1)/2),
                                             (r1,a1),(r0,a1),(r0,(a0+a1)/2)]]
            mx = sum(p[0] for p in corners)/len(corners)
            my = sum(p[1] for p in corners)/len(corners)
            footing = [(x,y,min(ground(x,y)-.25,top-.24)) for x,y in corners]
            rings = [footing, [(x,y,top-.14) for x,y in corners],
                     [(mx+.97*(x-mx),my+.97*(y-my),top-.055) for x,y in corners],
                     [(mx+.95*(x-mx),my+.95*(y-my),top) for x,y in corners]]
            mesh.loft(rings,masonry,[masonry,finish,finish])

        # A central stair cuts through the rows. The retaining blocks descend
        # into the sampled hillside and their horizontal seats share a datum.
        for row in range(3):
            r=4.25+row*1.10
            for side in (-1,1):
                for j in range(7):
                    a0,a1=sorted((side*(.10+j*.158),side*(.10+(j+1)*.158-.009)))
                    block(r,r+1.08,a0,a1,dais+scale*(.24+row*.43),
                          chalk if (j+row)%5==0 else ochre)
            for i in range(2):
                block(r+i*.55,r+(i+1)*.55-.018,-.095,.095,
                      dais+scale*(.12+row*.43+i*.205),chalk)

        # The gallery is shaded by a fan of tailored sails. Both ends of
        # every stay meet metal fittings on the two arcades.
        angles=[-1.11+2.22*i/bays for i in range(bays+1)]
        for a in angles:
            for r,h in [(5.33,2.77),(7.22,4.10)]:
                x,y=xy(r,a)
                base=dais+(.24 if r<6 else 1.10)*scale
                top=dais+h*scale
                profile=[(base-.23,.22),(base+.08,.25),(base+.20,.17),
                         (base+.26,.12),(top-.24,.087),(top-.19,.146),
                         (top-.09,.146),(top-.035,.115),(top,.055)]
                mesh.lathe([(x,y,z,rad*scale,rad*scale) for z,rad in profile],
                           bronze,10,bands=[ochre,chalk,bronze,bronze,bronze,ceramic,bronze,bronze])
                if r<6:
                    u,v=xy(7.22,a)
                    mesh.cable([(x,y,top-.105*scale,.041*scale),
                                (u,v,dais+4.0*scale,.041*scale)],bronze,6)
        for a0,a1 in zip(angles,angles[1:]):
            rails=[[xy(r,a) for a in (a0,a1)] for r in (5.33,7.22)]
            for row,ends in enumerate(rails):
                height=dais+(2.67+row*1.33)*scale
                mesh.cable([(*p,height,.049*scale) for p in ends],bronze,6)
            start=len(mesh.vertices)
            for j in range(7):
                v=j/6
                for i in range(13):
                    u=i/12
                    p=[tuple(ends[0][k]*(1-u)+ends[1][k]*u for k in (0,1)) for ends in rails]
                    x,y=[p[0][k]*(1-v)+p[1][k]*v for k in (0,1)]
                    slack=sin(pi*u)*sin(pi*v)
                    sag=.24*sin(pi*u)+.56*slack+.082*sin(6*pi*u)*sin(pi*v)
                    h=dais+scale*(2.67+1.33*v-sag)
                    weights[len(mesh.vertices)]=slack
                    mesh.vertices.append((x,y,h))
            for j in range(6):
                for i in range(12):
                    n=start+j*13+i
                    mesh.face((n,n+1,n+14,n+13),braid if i in (0,11) else linen)

    # Split flagstones follow the natural gradient from each court to an
    # existing approach. The spacing opens up where stones have been lost.
    for path in [[(-18,-7.7),(-14,-11.6),(-6,-13.5),(1,-14.5),(9,-13.2)],
                 [(6.5,17.4),(10.2,15.5),(13,12.4),(15,8.8),(15,5.7)]]:
        for seg,((x,y),(xx,yy)) in enumerate(zip(path,path[1:])):
            dx,dy=xx-x,yy-y
            length=(dx**2+dy**2)**.5
            steps=max(2,round(length/1.05))
            for j in range(steps):
                for side in (-1,1):
                    if (seg*3+j+side)%13==0:
                        continue
                    corners=[]
                    for t,w in [(.05,.05),(.11,.76),(.72,.86),(.95,.68),(.93,.04)]:
                        f=(j+t)/steps
                        half=side*w+.11*sin(seg*2+j)
                        px,py=x+dx*f-half*dy/length,y+dy*f+half*dx/length
                        corners.append((px,py,ground(px,py)))
                    mesh.loft([[(px,py,z+h) for px,py,z in corners] for h in (-.18,.075)],
                              masonry,[ochre if (seg+j)%4==0 else masonry])

    rind=paint('Weathered rose limestone',(.275,.194,.158),.035,.85)
    fault=paint('Clay-filled bedding joints',(.138,.107,.099),.025,.92)
    bedrock=paint('Sunlit marl beds',(.355,.276,.208),.035,.86)
    thyme=paint('Dry thyme mat',(.142,.153,.083),.025,.93)
    bark=paint('Cypress furrowed trunk',(.142,.107,.079),.03,.86)
    shadow=paint('Cypress inner sprays',(.047,.094,.084),.025,.83)
    needles=paint('Cypress outer sprays',(.085,.163,.125),.025,.78)
    tips=paint('Cypress sunlit tips',(.148,.217,.151),.025,.77)

    def cypress(x,y,z,height,phase):
        radius=height*.145
        mesh.cable([(x,y,z-.18,.11*height),(x+.09,y,z+.23*height,.07*height),
                    (x+.14,y,z+.69*height,.03*height)],bark,7)
        # Upright sprays overlap the dark heart of the crown. Each tapers to
        # its own twisted tip, breaking up the silhouette in both cameras.
        for i in range(6):
            a=i*tau/5+phase
            outer=i<5
            foot=height*(.18+.095*(1+sin(a*2))) if outer else height*.22
            length=height*(.48+.16*(1+cos(3*a+phase))) if outer else height*.80
            rings=[]
            for h,w,d in [(0,.18,.40),(.24,.60,.80),(.52,.61,.90),(.83,.30,.55),(1,.045,.36)]:
                drift=radius*d if outer else 0
                xx=x+drift*cos(a)+height*.058*h*h
                yy=y+drift*sin(a)+height*.028*h
                rings.append([(xx+radius*w*cos(t*tau/5+a+h*.41),
                               yy+radius*w*sin(t*tau/5+a+h*.41),z+foot+length*h) for t in range(5)])
            mesh.loft(rings,shadow,[shadow,needles,needles,tips if i%3==0 else needles])

    # Broken limestone ribs and their cypress stands frame the open central
    # saddle. Coordinates here follow Blender's XY plane, Y towards north.
    for cx,cy,angle,length,width,height in [
            (-18.7,21.2,.24,16,5.7,2.4),(23,3.8,1.08,18,4.6,2.9),
            (-21.7,-16.3,-.48,14,4.8,2.3),(13.7,-21.5,.25,17,5.6,2.6),
            (12.6,29.3,-.13,18,5.8,3.4),(-32,1.0,1.23,18,4.0,2.9)]:
        phase=rng.uniform(0,tau)
        def place(t,d):
            along=(t-.5)*length
            bend=d+.70*sin(t*5+phase)+.29*sin(9*t)
            return (cx+along*cos(angle)-bend*sin(angle),cy+along*sin(angle)+bend*cos(angle))
        # Individual beds dip along the strike. Narrow dark horizons recede
        # beneath each pale cap. Split the outcrop along real joints.
        for bay in range(4):
            rows=[]
            for j in range(6):
                t=(bay+.014+j*.972/5)/4
                taper=.26+.74*max(0,sin(pi*t))**.61
                w=width*taper*(.91+.09*cos(17*t+phase))
                h=height*taper*(.86+.15*cos(11*t+phase))
                row=[]
                for d,dh in [(-.56,-.44),(-.54,.18),(-.51,.25),(-.44,.27),
                             (-.48,.46),(-.46,.53),(-.39,.56),(-.42,.78),
                             (-.36,.87),(-.11,1.),(.19,.81),(.45,.32),(.52,-.41)]:
                    x,y=place(t,d*w)
                    row.append((x,y,ground(x,y)+h*dh))
                rows.append(row)
            start=len(mesh.faces)
            mesh.loft(rows,rind)
            for j in range(len(rows)-1):
                for edge,mat in enumerate([rind,bedrock,fault,rind,bedrock,fault,rind,bedrock,
                                           bedrock,thyme,thyme,rind,rind]):
                    if mat not in mesh.palette:
                        mesh.palette.append(mat)
                    mesh.finishes[start+1+j*13+edge]=mesh.palette.index(mat)
        for j in range(6):
            t=.11+.146*j+rng.uniform(-.031,.031)
            x,y=place(t,width*(.58+rng.uniform(0,.27)))
            cypress(x,y,ground(x,y),rng.uniform(1.7,3.95),rng.uniform(0,tau))
        for j in range(17):
            x,y=place(rng.uniform(.04,.96),-width*rng.uniform(.58,.85))
            r=rng.uniform(.18,.65)
            shape=[(r*cos(t*tau/7)*rng.uniform(.8,1.2),r*sin(t*tau/7)*rng.uniform(.58,.90)) for t in range(7)]
            mesh.loft([[(x+dx*k,y+dy*k,ground(x+dx*k,y+dy*k)+r*dz) for dx,dy in shape]
                       for k,dz in [(1,-.22),(1,.16),(.72,.39)]],rind,[rind,bedrock])

    base=min(z for x,y,z in mesh.vertices)
    mesh.vertices=[(x,y,z-base) for x,y,z in mesh.vertices]
    obj=mesh.object('sanctuary-observation-courts')
    finish_surface(obj,reach=.24)
    uv=obj.data.uv_layers.active.data
    for face in obj.data.polygons:
        if obj.data.materials[face.material_index] in (linen,braid):
            for i in face.loop_indices:
                uv[i].uv=(weights[obj.data.loops[i].vertex_index],0)
    export_model(obj,31000,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)
    print(f'Court anchor {base:.4f}')


if __name__=='__main__':
    build()
