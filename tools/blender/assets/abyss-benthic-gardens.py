"""Model two distinct colonies on the abyssal observatory's rock shelves."""
from math import cos, sin, tau
from pathlib import Path
from mathutils import Vector
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import MODELS, Sculpture, export_model, render, reset_scene
from blender_sculpt import paint


def build(name, sponge_bank):
    reset_scene()
    shape = Sculpture()
    rock = paint("Garden dark basalt", (.027,.045,.065), .03,.86)
    silt = paint("Garden manganese silt", (.057,.083,.096), .08,.79)
    lip = paint("Garden mineral ledges", (.083,.115,.130), .07,.75)
    copper = paint("Gorgonian copper cartilage", (.300,.134,.094), .10,.62,.035)
    wine = paint("Gorgonian wine branches", (.192,.067,.122), .09,.70,.034)
    rose = paint("Gorgonian amber polyps", (.540,.218,.130), .12,.55,.27)
    tissue = paint("Gorgonian perforated tissue", (.374,.110,.136), .08,.68,.08)
    tissue_gold = paint("Gorgonian honeycomb tissue", (.390,.175,.087), .10,.63,.075)
    rim_light = paint("Gorgonian polyp fringe", (.623,.275,.179), .09,.61,.16)
    sponge = paint("Glass sponge lattice", (.058,.179,.177), .20,.53)
    throat = paint("Glass sponge inner walls", (.022,.074,.077), .11,.70)
    collar = paint("Glass sponge pale collars", (.142,.307,.283), .15,.52,.13)
    rng = Random(402 if sponge_bank else 78)

    def shelf(x,y,rx,ry,height,phase,floor=0.):
        outline = [(cos(i*tau/9+phase),sin(i*tau/9+phase),rng.uniform(.79,1.19))
                   for i in range(9)]
        rings = [[(x+rx*(u*r*f+lean),y+ry*(v*r*f-.05*i),
                   floor+height*(z+.031*cos(k*1.17+i) if i else 0))
                  for k,(u,v,f) in enumerate(outline)]
                 for i,(r,z,lean) in enumerate(((.91,0,-.11),(1,.25,0),(.94,.65,.10),(.78,.88,.11),(.60,1,.14)))]
        shape.loft(rings,rock,[rock,silt,rock,lip])

    def fan(x,y,z,height,width,angle,count,material):
        u,v = cos(angle),sin(angle)

        def point(a,depth,h,radius):
            return (x+width*a*u-depth*v,y+width*a*v+depth*u,z+height*h,radius)

        shape.cable([point(0,0,0,.12),point(-.07,.07,.24,.094),
                     point(.025,.16,.51,.077),point(.11,.26,.77,.056),point(.16,.30,1.0,.037)],
                    material,6)
        margins = {}
        for j in range(count):
            side = -1 if j%2 else 1
            reach = .51+.39*rng.random()
            base = .14+.064*j
            elbow = .18+rng.random()*.12
            top = min(1.13,base+.40+rng.random()*.24)
            drift = rng.uniform(-.16,.15)
            root = (-.06+j*.011,.075+j*.014,base)
            shoulder = (side*elbow,.12+drift,base+.19)
            rim = (side*reach*.76,.20+drift,top-.16)
            tip = (side*reach,.29+drift,top)
            shape.cable([point(*root,.063),point(*shoulder,.050),point(*rim,.034),point(*tip,.018)],material,4)
            if side in margins:
                # Short anastomoses join nearby branches into a fan.
                shape.cable([point(*margins[side],.017),point(*rim,.013)],material,4)
            margins[side] = rim
            fork_x,fork_y,fork_z = shoulder
            for branch in (0,1):
                a = side*reach*(.38+branch*.33)
                h = top+.094+branch*.057
                d = .21+drift+branch*.063
                shape.cable([point(fork_x,fork_y,fork_z,.038),point(a*.83,d-.08,h-.19,.027),
                             point(a,d,h,.012)],material,4)
                if (branch==0 and j%2==0) or (branch==1 and j%3==0):
                    shape.cable([point(a,d,h-.044,.023),point(a,d,h+.006,.014)],rose,4)

    def tube(x,y,z,height,width,lean,phase):
        rings = []
        n = 8
        profile = [(0,.75),(.25,.91),(.58,1.0),(.87,1.13),(1,1.19),
                   (1,.88),(.89,.74),(.60,.61),(.21,.40)]
        for j,(h,r) in enumerate(profile):
            ring = []
            for k in range(n):
                a = k*tau/n+phase
                twist = .15*sin(a*3)+.087*cos(a*2+j*.45)
                mouth = .08*sin(a*2+phase)
                ring.append((x+cos(a)*width*r*(1+twist)+lean*h*h,
                             y+sin(a)*width*r*(1+twist)+h*.19,
                             z+height*(h+mouth*(h*h))))
            rings.append(ring)
        shape.loft(rings,throat,[sponge,sponge,sponge,collar,collar,throat,throat,throat])

    def sea_fan(x,y,z,height,width,angle,spokes,bias,material,web):
        """Sculpt an asymmetric, pierced fan with ribs on its curved face."""
        u,v = cos(angle),sin(angle)
        origin = Vector((x,y,z))
        up = Vector((0,0,1))
        across,depth = Vector((u,v,0)),Vector((-v,u,0))
        radii = (.20,.46,.73,1.)
        grid = []
        for row,r in enumerate(radii):
            arc = []
            for i in range(spokes+1):
                theta = (2*i/spokes-1)*1.22
                theta += bias*(.2+.8*r)+.09*sin(2.43*i+1.67*row+bias*5)
                edge = 1+.10*cos(i*2.15-.71*row)+.12*sin(i*.97+bias*6)
                lateral = width*r**.82*(sin(theta)*edge+.25*bias*r)
                bend = height*r*(.052+.26*sin(theta)**2+.085*sin(3.8*theta+row*.23))
                rise = height*(.14+.86*r*(.55+.45*cos(theta))*edge)
                point = origin+lateral*across+bend*depth+rise*up
                arc.append(point)
            grid.append(arc)

        def layers(points):
            start = len(shape.vertices)
            shape.vertices.extend(tuple(point+offset*depth) for point in points for offset in (-.04,.04))
            return list(range(start,len(shape.vertices),2))

        grid_vertices = [layers(row) for row in grid]

        def open_cell(outer, inset, face_material):
            points = [Vector(shape.vertices[index])+.04*depth for index in outer]
            center = sum(points,Vector())/len(points)
            opening = layers([p.lerp(center,inset+.11*sin(1.5*i+center.z)) for i,p in enumerate(points)])
            for j,a in enumerate(outer):
                k = (j+1)%len(outer)
                b,c,d = outer[k],opening[k],opening[j]
                shape.face((a,b,c,d),face_material)
                shape.face((d+1,c+1,b+1,a+1),face_material)
                shape.face((d,c,c+1,d+1),material)

        for row,(lower,upper) in enumerate(zip(grid_vertices,grid_vertices[1:])):
            for i in range(spokes):
                patch = [lower[i],lower[i+1],upper[i+1],upper[i]]
                inset = (.53,.45,.37)[row]+.085*cos(i*1.87+row)
                if (i+2*row)%4==1:
                    open_cell([patch[0],patch[1],patch[2]],inset,material)
                    open_cell([patch[0],patch[2],patch[3]],inset,web)
                else:
                    open_cell(patch,inset,web if (i+row)%3 else material)
        outline = (grid_vertices[0]+[row[-1] for row in grid_vertices[1:]]
                   +grid_vertices[-1][-2::-1]+[row[0] for row in grid_vertices[-2:0:-1]])
        for a,b in zip(outline,outline[1:]+outline[:1]):
            shape.face((a,a+1,b+1,b),material)

        stem = [origin,origin+.15*height*up,grid[0][spokes//2]]
        shape.cable([(*p,r) for p,r in zip(stem,(.146,.116,.086))],material,6)
        for i in range(spokes+1):
            if i not in (1,spokes//2+1,spokes-1):
                continue
            rib = [stem[1],*(row[i]-.043*depth for row in grid)]
            shape.cable([(*point,r) for point,r in zip(rib,(.071,.062,.050,.035,.021))],material,4)
        for i,tip in enumerate(grid[-1]):
            if i%3==1:
                root = grid[-2][i].lerp(tip,.87)
                bud = tip+.034*height*up+.04*across
                shape.cable([(*root,.042),(*tip,.058),(*bud,.022)],rim_light,4)

    if sponge_bank:
        shelf(-.82,.18,4.83,2.62,1.47,.20)
        shelf(2.28,.27,2.13,1.89,1.30,.63,.27)
        for x,y,z,h,w,curve in [(-2.90,-.12,1.21,2.67,.53,-.37),(-2.23,-.49,1.37,1.89,.39,-.26),
                                 (-1.04,.63,1.38,2.29,.49,-.14),(-.21,.29,1.38,2.73,.56,.29),
                                 (.41,-.57,1.34,1.72,.37,.24),(1.59,.35,1.50,1.83,.41,-.20),
                                 (2.14,-.05,1.45,1.28,.34,.13)]:
            tube(x,y,z,h,w,curve,rng.uniform(0,tau))
        fan(3.0,.25,1.48,2.33,1.29,.66,5,wine)
        fan(-.71,-1.31,1.15,1.33,1.14,-.45,5,copper)
    else:
        shelf(-.72,.36,4.12,2.36,1.40,.40)
        shelf(1.92,.82,2.57,1.76,1.13,.18,.31)
        sea_fan(-2.42,-.86,1.01,2.74,1.47,-.68,6,-.26,wine,tissue)
        sea_fan(-.95,.43,1.32,4.40,2.63,-.27,8,.16,copper,tissue_gold)
        sea_fan(1.97,.70,1.39,3.88,2.06,-.87,7,.38,wine,tissue)
        for x in (-2.78,2.55):
            tube(x,.19,1.22,1.27,.29,rng.uniform(-.2,.2),rng.uniform(0,tau))
    model = shape.object(name)
    finish_surface(model,reach=.54)
    folder = MODELS/"scenery"
    export_model(model,3000,folder)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+".blend")),compress=True)
    render("scenery/"+name,direction=(-.52,-.86,.69),model=model)


if __name__ == "__main__":
    gardens = {"abyss-fan-slope":False,"abyss-sponge-ledge":True}
    names = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else gardens
    for name in names:
        build(name,gardens[name])
