"""Sculpt paired patches of near-field scenery in the six campaign landscapes."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


# The first site reads beside the landscape board, the second above/below
# the portrait board. X and Z match the campaign terrain coordinates.
SITES = {
    'heliostat': [(-20.4,8.8,-.42,1.22),(1.2,-17.5,1.15,.98)],
    'grotto': [(18.2,-4.8,.92+pi,1.0),(-2.7,17.4,.15,.87)],
    'frost': [(19.3,6.1,-.34,1.08),(2.6,18.3,-.48,.93)],
    'forge': [(-19.1,1.4,-.78,1.06),(-4.2,17.6,.37,.87)],
    'abyss': [(19,.38,.24,1.08),(3.8,-18.3,-.69,.89)],
    'sanctuary': [(-19.3,3.8,.33,1.12),(2.9,-17.8,-.81,.92)]
}


class Patch:
    def __init__(self, mesh, bed, site, rng):
        self.mesh,self.bed,self.rng=mesh,bed,rng
        self.x,self.z,self.angle,self.scale=site
        self.basin_samples={}
        self.flow_uv={}
        self.mantle_flex={}

    def xy(self,u,v):
        a,s=self.angle,self.scale
        return (self.x+s*(u*cos(a)-v*sin(a)),-self.z+s*(u*sin(a)+v*cos(a)))

    def floor(self,u,v):
        x,y=self.xy(u,v)
        hit=self.bed.ray_cast((x,y,100),(0,0,-1))[0]
        return hit.z-40

    def pt(self,u,v,h=0):
        return (*self.xy(u,v),self.floor(u,v)+h*self.scale)

    def blade(self,u,v,a,length,width,height,mat,trim):
        root=self.floor(u,v)
        path=[]
        for t,w,h in ((0,.14,-.06),(.57,1,.79),(1,.05,1)):
            bend=a+.42*t
            x,y=self.xy(u+length*t*cos(bend),v+length*t*sin(bend))
            path.append((x,y,root+self.scale*height*h,width*w*self.scale,.057*w*self.scale))
        self.mesh.blade(path,mat,trim)


def orchard(p):
    soil=paint_once('Irrigated furrow',(.116,.073,.039))
    leaf=paint_once('Saffron foliage',(.091,.204,.070))
    bud=paint_once('Crocus petals',(.48,.25,.31))
    for row in range(3):
        def line(t):
            return -3.1+6.6*t,row*1.03-1.1+.77*sin(2.65*t+.3*row)
        rings=[]
        for i in range(13):
            t=i/12
            u,v=line(t)
            w=.12+.34*sin(t*pi)
            rings.append([p.pt(u,v+w*k,h) for k,h in
                          ((-1,-.12),(-.84,.12),(-.37,.23),(.36,.21),(.90,.09),(1,-.11))])
        p.mesh.loft(rings,soil)
        for i in range(6-row%2):
            u,v=line((i+.6)/6.7)
            for j in range(4):
                p.blade(u,v,j*tau/4+.37*i,.63,.18,.61,leaf,leaf)
            if (i+row)%3!=0:
                # Upright crocus petals fold toward each other at the base.
                for j in range(3):
                    p.blade(u,v,.62+j*tau/3,.37,.16,.89,bud,bud)


def rimstone(p):
    rock=paint_once('Ochre cave travertine',(.195,.139,.111))
    rim=paint_once('Calcite rim',(.37,.32,.249))
    water=paint_once('Drip basin surface',(.039,.145,.155),.28,.29)
    landing=None
    centers=[(-2.55,.53,1.89,1.36),(.44,-.87,1.76,1.10),(2.94,-1.27,1.18,.74),
             (1.84,.99,.94,.61),(-1.15,2.25,.78,.49)]
    for u,v,rx,ry in centers:
        contour=[]
        for j in range(22):
            a=tau*j/22
            s=1+.17*sin(3*a+u)+.09*cos(5*a+v)
            contour.append((rx*s*cos(a),ry*s*sin(a)))
        # A horizontal pool within a rim that grows out of the surveyed bank.
        level=max(p.floor(u+du,v+dv) for du,dv in contour)+.13
        wall=[]
        for scale,lip in ((1.30,None),(1.17,-.23),(1.08,-.16),(1.03,-.08),
                          (.98,.10),(.91,.14),(.83,-.02)):
            ring=[]
            for j,(du,dv) in enumerate(contour):
                a,b=u+du*scale,v+dv*scale
                h=p.floor(a,b)-.28 if lip is None else level+lip+.04*sin(j*1.9)
                ring.append((*p.xy(a,b),h))
            wall.append(ring)
        p.mesh.loft(wall,rock,[rock,rock,rim,rock,rim,rim])
        depth=level+.025
        if landing is None:
            landing=(u-.56,v,depth)
            center=p.xy(*landing[:2])
        else:
            center=p.xy(u+.17,v-.12)
        # Colour the shelf beneath shallow water and deepen the pool centre.
        # The surface stays level, including where the cascade hits it.
        start=len(p.mesh.vertices)
        for i,r in enumerate((.858,.68,.22)):
            for j,(du,dv) in enumerate(contour):
                xy=p.xy(u+du*r,v+dv*r)
                p.mesh.vertices.append((*xy,depth))
                p.basin_samples[tuple(Vector(xy))]=(center,
                    ((1.,1.,.89),(.53,.78,.85),(.25,.48,.69))[i])
                if i:
                    k=start+i*22+j
                    n=start+i*22+(j+1)%22
                    p.mesh.face((k-22,n-22,n,k),water)
        p.mesh.face(tuple(range(start+44,start+66)),water)
    flowstone(p,*landing)


def flowstone(p,landing_u,landing_v,waterline):
    """A ribbed calcite curtain feeds the largest pool on each bank."""
    rock=paint_once('Wet flowstone',(.163,.132,.170),.10,.55)
    calcite=paint_once('Honed calcite flutes',(.41,.34,.286),.11,.48)
    ivory=paint_once('Translucent calcite edge',(.52,.46,.39),.07,.42)
    film=paint_once('Calcite cascade',(.095,.259,.266),.16,.22)
    # Each cross section runs from bedrock over the crown and down the face.
    # The sinuous toes merge into the bank at different lengths.
    def section(v):
        arch=max(0,1-(v/3.2)**2)
        flute=.5+.5*cos(v*5.7+.51*sin(v*1.6))
        head=landing_u-3.54+.66*cos(v*1.3)+.28*flute
        toe=landing_u-1.10+.68*flute-.87*abs(v)
        back=head-.66-1.56*arch
        crest=max(waterline+.38,p.floor(head,v+landing_v)+.24)+arch*(2.37+.60*flute)*p.scale
        foot=p.floor(toe,v+landing_v)-.20
        return [(back,p.floor(back,v+landing_v)-.23),(back+.42,crest-.89*arch-.23),
                (head-.36,crest),(head,crest+.08*flute),(head+.26,crest-.31),
                (head*.55+toe*.45,foot+(crest-foot)*.35),(toe,foot+.26),(toe+.12,foot)]
    for j in range(35):
        v=-3.12+6.24*j/34
        row=[(*p.xy(u,landing_v+v),h) for u,h in section(v)]
        a=len(p.mesh.vertices)
        p.mesh.vertices.extend(row)
        if j==0:
            p.mesh.face(tuple(range(a+7,a-1,-1)),rock)
        else:
            # Share the open faces between flutes; close only the two ends.
            for k in range(8):
                n=(k+1)%8
                finish=ivory if k in (2,3) and j%5==1 else calcite if k in (2,3,4,5) else rock
                p.mesh.face((a-8+k,a-8+n,a+n,a+k),finish)
            if j==34:
                p.mesh.face(tuple(range(a,a+8)),rock)
    # The sheet runs along the crown, clears the lip and lands at the
    # origin of the receiving pool's expanding rings.
    v=landing_v
    cross=section(0)
    head,crest=cross[3]
    profile=[(head-.66,crest+.12,.19,.09),(head-.26,crest+.10,.31,.06),
             (head+.08,crest+.08,.49,0),(head+.34,crest-.13,.47,-.10),
             (head+.61,crest-.44,.40,-.18),(head+.95,crest-.83,.37,-.20),
             (landing_u-.54,waterline+.79,.31,-.12),(landing_u-.23,waterline+.33,.34,-.03),
             (landing_u,waterline+.012,.45,0)]
    start=len(p.mesh.vertices)
    for i,(u,h,w,bend) in enumerate(profile):
        for side in (-1,0,1):
            # The centre tongue carries further into the landing pool.
            setback=(.34 if i==len(profile)-1 else .12)*abs(side)+.055*sin(i+side)
            xy=p.xy(u-setback if side else u,v+bend+w*side)
            p.mesh.vertices.append((*xy,h+(.043 if side==0 else 0)))
            p.flow_uv[tuple(Vector(xy))]=((side+1)/2,1-i/(len(profile)-1))
        if i:
            k=start+3*i
            for n in (k,k+1):
                p.mesh.face((n-3,n,n+1,n-2),film)


def irrigation(p, uphill):
    """Split a header tank into two gravity-fed stone channels beside the crocuses."""
    stone=paint_once('Irrigation limestone',(.35,.25,.157),.05,.80)
    cap=paint_once('Pale coping',(.51,.39,.25),.06,.68)
    bronze=paint_once('Garden valve bronze',(.23,.135,.064),.51,.44)
    wet=paint_once('Irrigation current',(.024,.177,.146),.20,.30)
    u0=uphill*5.15
    tank_top=max(p.floor(u0+du,dv) for du in (-1.6,0,1.6) for dv in (-1.4,0,1.4))+.28
    def at(u,v,z):
        return (*p.xy(u,v),z)
    def water_strip(rows):
        first=len(p.mesh.vertices)
        distance=0
        previous=None
        for row in rows:
            midpoint=tuple(sum(pair)/2 for pair in zip(*row))
            if previous:
                distance+=sum((a-b)**2 for a,b in zip(midpoint,previous))**.5
            for side,point in enumerate(row):
                # Use Blender's mesh precision for the lookup after finishing.
                p.flow_uv[tuple(Vector(point).xy)]=(side,1-distance)
            previous=midpoint
        p.mesh.vertices.extend(pt for row in rows for pt in row)
        for i in range(len(rows)-1):
            a=first+2*i
            p.mesh.face((a,a+1,a+3,a+2),wet)

    # Tapered channel beds have a slight continuous fall. Work uphill from
    # the last outlet so that small humps in the sampled terrain never dam it.
    branches=[]
    for side in (-1,1):
        path=[]
        for i in range(19):
            t=i/18
            reach=7.65 if side==uphill else 6.62
            u=uphill*(3.42-reach*t)
            bend=max(0,(t-.67)/.33)
            v=side*(.56+1.55*sin(min(1,t*3.1)*pi/2)-1.48*bend*bend)+.35*sin(t*pi)
            path.append((u,v))
        heights=[max(p.floor(u,v+d) for d in (-.43,0,.43))+.14*p.scale for u,v in path]
        for i in reversed(range(len(heights)-1)):
            heights[i]=max(heights[i],heights[i+1]+.025*p.scale)
        tank_top=max(tank_top,heights[0]+.18*p.scale)
        branches.append((side,path,heights))
    for side,path,heights in branches:
        rows=[[at(u0-uphill*r,side*.56+k*.23,tank_top+dh) for k in (uphill,-uphill)]
              for r,dh in [(1.26,.012),(1.54,.006)]]
        walls={}
        for i,((u,v),h) in enumerate(zip(path,heights)):
            width=(.26-.15*i/18)*p.scale
            before,after=path[max(0,i-1)],path[min(18,i+1)]
            dx,dy=after[0]-before[0],after[1]-before[1]
            length=(dx*dx+dy*dy)**.5
            nx,ny=-dy/length,dx/length
            def offset(k,z):
                return at(u+k*nx/p.scale,v+k*ny/p.scale,z)
            rows.append([offset(-width,h),offset(width,h)])
            for sign in (-1,1):
                outer=sign*(width+.17*p.scale)
                inner=sign*width
                ring=[offset(outer,p.floor(u,v)-.35*p.scale),offset(outer,h+.09*p.scale),
                      offset(sign*(width+.13*p.scale),h+.16*p.scale),offset(inner,h+.13*p.scale),
                      offset(inner,h-.08*p.scale)]
                if i:
                    old=walls[sign]
                    p.mesh.loft([old,ring],stone,[cap if i%4==0 else stone])
                walls[sign]=ring
        water_strip(rows)

    # Wedge-shaped blocks form an open cistern. Two gaps opposite the
    # intake let the two channels draw from the same horizontal waterline.
    sides=24
    for i in range(sides):
        a,b=tau*i/sides+.012,tau*(i+1)/sides-.012
        rings=[]
        for scale,lip in ((1.06,None),(1.04,-.09),(1.0,.13),(.83,.16),(.79,-.12)):
            ring=[]
            for angle in (a,b):
                u=u0+uphill*1.65*scale*cos(angle)
                v=1.36*scale*sin(angle)
                outlet=i in (10,13)
                z=p.floor(u,v)-.36 if lip is None else tank_top+(lip-(.42 if outlet else 0))*p.scale
                ring.append(at(u,v,z))
            rings.append(ring)
        p.mesh.loft([[row[j] for row in rings] for j in (0,1)],stone,[cap if i%4==0 else stone])
    outline=[at(u0+uphill*1.54*cos(i*tau/sides),1.25*sin(i*tau/sides),tank_top) for i in range(sides)]
    basin=paint_once('Garden running water',(.022,.176,.133),.21,.24)
    p.mesh.loft([[(x,y,h-.05) for x,y,h in outline],outline],basin)
    # An elbow and a spoked handwheel stand above the buried intake.
    def pipe(points,radius,mat,sides=8):
        p.mesh.cable([(*at(u,v,h),radius*p.scale) for u,v,h in points],mat,sides)
    pipe([(u0,2.38,p.floor(u0,2.38)-.14),(u0,2.38,tank_top+.48),
          (u0,2.08,tank_top+.71),(u0,1.04,tank_top+.71),
          (u0,.83,tank_top+.49),(u0,.83,tank_top+.06)],.19,bronze)
    pipe([(u0,2.08,tank_top+.56),(u0,2.08,tank_top+1.05)],.075,bronze)
    wheel=[(u0+.42*cos(i*tau/12),2.08+.42*sin(i*tau/12),tank_top+1.05) for i in range(13)]
    pipe(wheel,.055,bronze,6)
    for j in (0,4,8):
        pipe([(u0,2.08,tank_top+1.05),wheel[j]],.043,bronze,6)


def ice_fault(p):
    ice=paint_once('Fractured glacial blue',(.074,.224,.32),.14,.45)
    frost=paint_once('Wind-scoured ice lip',(.405,.535,.57))
    for bank in (-1,1):
        for i in range(10):
            a=-4.75+i*.91
            b=a+p.rng.uniform(.78,.93)
            def crack(u):
                return .56*sin(u*.77)+.12*sin(2.6*u)
            outline=[(a,.12),(b,.12),(b+.14,.71),(b-.22,p.rng.uniform(.98,1.65)),(a-.21,.95)]
            courses=[]
            for layer in range(3):
                ring=[]
                for u,v in outline:
                    spread=v if layer!=1 else v*.96
                    h=(-.24 if layer==0 else .15 if layer==1 else .27+.56*(1-v))
                    ring.append(p.pt(u,crack(u)+bank*spread,h))
                courses.append(ring)
            p.mesh.loft(courses,ice,[ice,frost if i%4!=1 else ice])


def lava(p):
    rind=paint_once('Basalt clinker',(.064,.046,.048))
    scoria=paint_once('Cinder fold',(.126,.075,.059))
    slag=paint_once('Cooling lava seams',(.39,.091,.022),.18,.55,.49)
    for branch in range(2):
        def path(u):
            return -.28*u+.68*sin(u*.71)+branch*(1.16+.13*u)
        rings=[]
        for i in range(22):
            t=i/21
            u=-4+8.7*t
            w=(.15+.82*sin(pi*t)**.66)*(1-.32*branch)
            rings.append([p.pt(u,path(u)+s*w,h) for s,h in
                         ((-1,-.12),(-.91,.12),(-.48,.21),(.59,.20),(.96,.08),(1,-.12))])
        p.mesh.loft(rings,slag)
        for i in range(12):
            u=-3.68+.69*i+p.rng.uniform(-.14,.14)
            w=(.25+.52*sin(pi*(i+.4)/12))*p.rng.uniform(.73,1.12)
            skew=p.rng.uniform(-.27,.33)
            offset=p.rng.uniform(-.18,.18)
            outline=[(-.36,-.76),(-.17,-1),(.38,-.88),(.42,-.22),(.19,.87),(-.13,1),(-.41,.63)]
            courses=[]
            for s,h in ((1,.13),(1,.25),(.78,.40)):
                courses.append([p.pt(u+(x+skew*y)*s,path(u+x*s)+y*s*w+offset,h+.07*y) for x,y in outline])
            p.mesh.loft(courses,rind,[rind,scoria if i%4==0 else rind])


def kelp(p):
    olive=paint_once('Kelp olive blade',(.103,.203,.096))
    jade=paint_once('Kelp jade blade',(.046,.167,.120))
    rock=paint_once('Kelp holdfast',(.119,.124,.088))
    for i in range(6):
        u=-4.3+i*1.42+p.rng.uniform(-.30,.30)
        v=1.20+.90*sin(i*.82)+p.rng.uniform(-.44,.44)
        rings=[[p.pt(u+r*cos(j*tau/7),v+r*.72*sin(j*tau/7),h) for j in range(7)]
               for r,h in ((.49,-.18),(.45,.14),(.21,.32))]
        p.mesh.loft(rings,rock)
        for j in range(3):
            length=p.rng.uniform(1.66,2.73)
            height=p.rng.uniform(1.56,2.28)
            root=p.floor(u,v)
            spine=[]
            for k,width in enumerate((.04,.16,.34,.29,.16,.026)):
                t=k/5
                a=.7+j*1.81+i*.29+t*(.74+.32*sin(i+j))
                x,y=p.xy(u+t*length*cos(a)+.77*t*t,v+t*length*sin(a))
                h=root+p.scale*(.16+height*(1.60*t-.81*t*t)+.18*sin(t*tau+j)*t)
                spine.append((x,y,h,width*p.scale,.095*p.scale))
            p.mesh.blade(spine,jade if j%2==0 else olive,olive)
    clam(p,-2.75,-1.96,1.21,.38)
    clam(p,1.75,-1.64,.92,-.55)
    clam(p,4.1,-.75,.56,.71)


def clam(p,u,v,size,angle):
    """Two ribbed valves around a scalloped mantle and recessed siphon."""
    shell=paint_once('Fluted shell limestone',(.36,.265,.182),.06,.58)
    pearl=paint_once('Shell nacre lip',(.58,.50,.367),.19,.40)
    hinge=paint_once('Shell growth bands',(.204,.143,.112),.09,.65)
    mantle=paint_once('Abyss clam mantle',(.031,.172,.181),.15,.42)
    throat=paint_once('Clam siphon interior',(.014,.053,.064),.06,.59)
    def coords(x,y):
        return (u+size*(x*cos(angle)-y*sin(angle)),v+size*(x*sin(angle)+y*cos(angle)))
    bed=max(p.floor(*coords(x,y)) for x,y in [(-1.35,0),(1.35,0),(0,-.8),(0,.8)])
    def at(x,y,h):
        return (*p.xy(*coords(x,y)),bed+h*size*p.scale)
    steps=24 if size>1 else 16 if size>.7 else 12
    lobes=5 if size>1 else 4 if size>.7 else 3
    for side in (-1,1):
        start=len(p.mesh.vertices)
        for j in range(steps+1):
            t=j/steps
            x=(t-.5)*3.37
            taper=.12+.88*sin(pi*t)**.66
            flute=(.5-.5*cos(t*tau*lobes+.42*sin(t*tau)))**1.25
            width=taper*(.93+.26*flute)*(1+.12*side*sin(t*tau+.4))
            lip=.55+taper*(.32+.41*flute)
            foot=coords(x,side*.37*width)
            bottom=(p.floor(*foot)-bed-.22)/(size*p.scale)
            # The mantle folds back over a pearl lip. Broad ribs fan out
            # toward the lip and converge under the shell at the hinge.
            rows=[(.37,bottom),(.88,.19+.10*flute),(1.045,lip-.085),
                  (.90,lip+.064),(.59,lip+.005),(.22,.61+.20*taper+.09*flute),(0.,.62+.14*taper)]
            for w,h in rows:
                vertex=at(x*(.83+.17*min(1,w)),side*w*width,h)
                p.mesh.vertices.append(vertex)
                if w<=.90:
                    p.mantle_flex[tuple(Vector(vertex).xy)]=sin(pi*t)*max(0,1-abs(w-.53)/.30)
            n=len(rows)
            if j:
                for k,finish in enumerate((hinge,hinge if flute<.12 else shell,pearl,mantle,mantle,mantle)):
                    a=start+(j-1)*n+k
                    p.mesh.face((a,a+1,a+n+1,a+n) if side==1 else (a+n,a+n+1,a+1,a),finish)
            if j in (0,steps):
                p.mesh.face(tuple(range(start+j*n,start+(j+1)*n)),hinge)
    rings=[]
    for r,h in ((1.,.67),(.95,.94),(.70,1.00),(.58,.91),(.44,.84)):
        rings.append([at(.52+r*.30*cos(j*tau/14),r*.20*sin(j*tau/14),h) for j in range(14)])
    p.mesh.loft(rings,mantle,[mantle,pearl,throat,throat])


def mosaic(p):
    stone=paint_once('Worn porphyry',(.173,.127,.144))
    light=paint_once('Pale tesserae',(.33,.282,.242))
    patina=paint_once('Meridian patina',(.097,.205,.168),.46,.53)
    for course,(r,w,n) in enumerate(((1.46,.33,17),(2.22,.31,23),(3.28,.45,29))):
        for i in range(n):
            a=i*tau/n+.12*course
            if (i+2*course)%9 in (0,1) or (course==2 and i%6==0):
                continue
            angles=[a+.023,a+pi/n,a+tau/n-.026]
            floor=p.rng.uniform(.03,.13)
            loops=[]
            for angle in angles:
                loops.append([p.pt((r+d)*cos(angle),(r+d)*sin(angle),h) for d,h in
                             ((-w,-.15),(w,-.15),(w,floor),(w-.06,floor+.05),(-w+.06,floor+.05),(-w,floor))])
            face=patina if course==1 and i%3==0 else light if (i+course)%4==0 else stone
            p.mesh.loft(loops,face)
    for a in (.28,1.85,3.42,4.99):
        p.mesh.blade([(*p.pt(r*cos(a),r*sin(a),.12),w,.058)
                      for r,w in ((.16,.06),(.61,.20),(1.23,.035))],patina,stone)
    # Follow the slope from the outer mosaic to the adjoining meridian court.
    # The joints alternate across the path so they never form a central seam.
    west=p.x<0
    heading=.78 if west else -2.57
    track=paint_once('Court screenings',(.129,.113,.113),.04,.93)
    bed=[]
    for row in range(7 if west else 8):
        gap=p.rng.uniform(.25,.68)
        distance=3.64+row*.74
        bend=.075*(row**1.5)*(1 if west else -1)
        # A feathered bed of crushed porphyry shows through the open joints.
        for offset in (-.36,.36):
            along=distance+offset
            section=[]
            for edge,h in [(-1.22,-.13),(-1.05,.028),(0,.045),(1.04,.03),(1.24,-.16)]:
                drift=bend+edge*(1+.07*sin(row*1.72+edge))
                section.append(p.pt(along*cos(heading)-drift*sin(heading),
                                    along*sin(heading)+drift*cos(heading),h))
            bed.append(section)
        for left,right in [(-.98,gap-.46),(gap-.37,1.03)]:
            if row in (1,5) and right>1:
                continue
            slab=[]
            corners=[(-.25,left),(.23,left+.025),(.34,left+.14),(.32,right-.10),
                     (.20,right),(-.28,right-.024),(-.34,right-.13),(-.35,left+.13)]
            for shrink,h in [(1,-.28),(1,.09),(.90,.15)]:
                points=[]
                for d,w in corners:
                    drift=bend+(left+right)*.5+(w-(left+right)*.5)*shrink
                    along=distance+d*shrink
                    points.append(p.pt(along*cos(heading)-drift*sin(heading),
                                       along*sin(heading)+drift*cos(heading),h))
                slab.append(points)
            p.mesh.loft(slab,stone,[stone,light if row%3==0 else stone])
    p.mesh.loft(bed,track)
    ochre=paint_once('Fallen copper leaves',(.30,.154,.055))
    for j in range(13):
        a=p.rng.uniform(-1.6,2.1)
        r=p.rng.uniform(1.0,4.0)
        u,v=r*cos(a),r*sin(a)
        p.mesh.blade([(*p.pt(u+t*.66,v+.19*t*t,.20+h),width,.036)
                      for t,width,h in ((0,.029,0),(.49,.16,.09),(1,.024,.016))],ochre,ochre)


def paint_once(name,color,metal=0,rough=.8,emission=0):
    return bpy.data.materials.get(name) or paint(name,color,metal,rough,emission)


BUILDERS=dict(heliostat=orchard,grotto=rimstone,frost=ice_fault,forge=lava,abyss=kelp,sanctuary=mosaic)


def build(theme, *, irrigated=False):
    reset_scene()
    folder=MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/(theme+'-terrain.blend'))) as (_,target):
        target.meshes=[theme+'-terrain']
    terrain=target.meshes[0]
    bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],[tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    shape=Sculpture()
    basin_samples={}
    flow_uv={}
    mantle_flex={}
    for index,site in enumerate(SITES[theme]):
        patch=Patch(shape,bed,site,Random(64+index))
        if irrigated:
            irrigation(patch,1 if index==0 else -1)
        else:
            BUILDERS[theme](patch)
        basin_samples.update(patch.basin_samples)
        flow_uv.update(patch.flow_uv)
        mantle_flex.update(patch.mantle_flex)
    floor=min(z for x,y,z in shape.vertices)
    shape.vertices=[(x,y,z-floor) for x,y,z in shape.vertices]
    model=shape.object(theme+('-irrigation' if irrigated else '-ground-detail'))
    finish_surface(model,reach=.38)
    if flow_uv:
        uv=model.data.uv_layers.active.data
        for face in model.data.polygons:
            if model.data.materials[face.material_index].name in ('Irrigation current','Calcite cascade'):
                for idx in face.loop_indices:
                    vertex=model.data.vertices[model.data.loops[idx].vertex_index].co
                    uv[idx].uv=flow_uv[tuple(vertex.xy)]
    if basin_samples:
        uv=model.data.uv_layers.active.data
        cavity=model.data.color_attributes.active_color.data
        for face in model.data.polygons:
            if model.data.materials[face.material_index].name!='Drip basin surface':
                continue
            for idx in face.loop_indices:
                v=model.data.vertices[model.data.loops[idx].vertex_index].co
                (cx,cy),tint=basin_samples[tuple(v.xy)]
                uv[idx].uv=(.5+(v.x-cx)*.25,.5+(v.y-cy)*.25)
                ao=cavity[idx].color[0]
                cavity[idx].color=(*[ao*t for t in tint],1)
    if not irrigated and theme in ('heliostat','abyss'):
        # Store height above local ground in UV.x so animated tips can move
        # while roots on either hillside stay fixed.
        uv=model.data.uv_layers.active.data
        for face in model.data.polygons:
            membrane=model.data.materials[face.material_index].name=='Abyss clam mantle'
            for idx in face.loop_indices:
                point=model.data.vertices[model.data.loops[idx].vertex_index].co
                if membrane:
                    uv[idx].uv.x=mantle_flex.get(tuple(point.xy),0)
                else:
                    ground=bed.ray_cast((point.x,point.y,100),(0,0,-1))[0].z-40
                    uv[idx].uv.x=max(0,point.z+floor-ground)
    print(f'{theme} placement {floor:.4f}')
    export_model(model,7000,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(model.name+'.blend')),compress=True)


if __name__=='__main__':
    for world in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [*SITES,'heliostat-irrigation']:
        if world=='heliostat-irrigation':
            build('heliostat',irrigated=True)
        else:
            build(world)
