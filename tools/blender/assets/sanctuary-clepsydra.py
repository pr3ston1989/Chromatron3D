"""Water clock and flowering plum beds on the processional ascent."""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, plate, render, reset_scene, export, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


FOLDER = MODELS/'scenery'


def save(name, obj):
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(name+'.blend')), compress=True)
    if '--preview' in sys.argv:
        render('scenery/'+name, direction=(.88,.52,.86), model=obj)


def clepsydra():
    reset_scene()
    with bpy.data.libraries.load(str(FOLDER/'sanctuary-terrain.blend')) as (_, data):
        data.meshes = ['sanctuary-terrain']
    terrain = data.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def ground(x,y):
        return bed.ray_cast((20.52+x,-2.46+y,80),(0,0,-1))[0].z-40

    m, hand = Sculpture(), Sculpture()
    stone = paint('Clepsydra violet ashlar',(.158,.129,.185),.05,.82)
    seat = paint('Clepsydra pink limestone',(.364,.265,.205),.04,.74)
    trim = paint('Clepsydra sunlit edges',(.59,.451,.306),.06,.65)
    ink = paint('Clepsydra shadow joints',(.037,.045,.086),.12,.80)
    gold = paint('Clepsydra gold leaf',(.71,.34,.071),.53,.32,.13)
    bronze = paint('Clepsydra aged bronze',(.296,.125,.043),.55,.47)
    jade = paint('Clepsydra verdigris',(.035,.207,.19),.38,.50)
    water = paint('Clepsydra pool',(.017,.168,.218),.26,.22,.11)
    jet = paint('Clepsydra streams',(.19,.62,.68),.16,.19,.25)
    moon = paint('Clepsydra moonstone',(.42,.91,.94),.19,.24,.71)

    def course(radius,outer,a,b,base,top,face,cap):
        corners = [(r*cos(t),r*sin(t)) for r,t in
                   [(radius,a),(outer,a),(outer,(a+b)/2),(outer,b),(radius,b),(radius,(a+b)/2)]]
        cx,cy = ((radius+outer)*f((a+b)/2)*.5 for f in (cos,sin))
        low = [(x,y,ground(x,y)-.25 if base is None else base) for x,y in corners]
        if base is None:
            # The projecting pavement covers the retaining wall's upper joint.
            m.loft([low,[(x,y,top) for x,y in corners]],face,[cap])
            return
        m.loft([low,[(x,y,top-.061) for x,y in corners],
                [(cx+.95*(x-cx),cy+.91*(y-cy),top) for x,y in corners]],face,[face,cap])

    # A retaining wall stepped into the actual slope, topped by a continuous
    # walking ring. A narrower inner course carries twelve brass hour indices.
    for i in range(24):
        a = i*tau/24
        course(2.73,3.83,a+.003,a+tau/24-.003,None,-12.22,stone,ink)
        course(2.85,3.91,a+.005,a+tau/24-.005,-12.26,-12.01,seat,trim if i%4==0 else seat)
        course(2.53,2.94,a-.126,a+.126,-12.28,-11.68,bronze if i%2==0 else jade,gold if i%2==0 else jade)
        if i%2==0:
            m.cable([(r*cos(a),r*sin(a),-11.991,.051) for r in (3.03,3.66 if i%6==0 else 3.38)],gold,5)
        if i not in (0,1,23) and i%3==0:
            x,y=3.82*cos(a),3.82*sin(a)
            lo=ground(x,y)-.28
            m.lathe([(x,y,z,r,r) for z,r in [(lo,.34),(-12.52,.23),(-12.42,.34),(-12.15,.33)]],
                    stone,8,bands=[stone,bronze,seat])
    m.lathe([(0,0,-13.1,3.64,3.64),(0,0,-12.09,3.83,3.83)],ink,40)
    m.lathe([(0,0,-12.07,2.62,2.62),(0,0,-11.91,2.62,2.62)],water,48)

    # The outermost tread intersects the existing paved route on the bend.
    for i in range(12):
        x=3.94+i*.30
        h=-12.05-.237*i
        w=.88+.014*i
        m.loft([[(x+u*d,v*width,z) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                for d,width,z in [(.15,w,ground(x,0)-.30),(.15,w,h-.14),
                                  (.15,w,h-.046),(.134,w-.04,h)]],stone,[stone,seat,trim])
    for side in (-1,1):
        for i in range(4):
            x=4.24+.9*i
            y=side*(1.+i*.042)
            h=-12.05-.711*i
            plate(m,[(.45,.16,.08,ground(x,y)-.33),(.45,.16,.08,h+.17),
                     (.426,.145,.07,h+.24)],stone,[stone,seat],(x,y))

    # Four cast spouts pour into the annular cistern. Their parabolic streams
    # cross water level at radius 2.02, also the origins of the shader ripples.
    m.lathe([(0,0,h,r,r) for h,r in [(-12.2,1.05),(-11.74,1.05),(-11.61,.91),
             (-11.55,.81),(-11.10,.59),(-10.95,.87),(-10.83,1.09),
             (-10.64,1.09),(-10.60,.91),(-10.60,.48),(-10.20,.31),(-10.11,.36)]],
            bronze,16,bands=[stone,trim,bronze,jade,bronze,gold,jade,gold,water,bronze,gold])
    for i in range(4):
        a=tau*(i+.5)/4
        def point(r,z,w):
            return (r*cos(a),r*sin(a),z,w)
        m.cable([point(.91,-10.77,.16),point(1.15,-10.72,.128),point(1.22,-10.71,.16),
                 point(1.29,-10.71,.15)],gold,8)
        m.cable([point(1.27+.75*t,-10.71+.20*t-1.40*t*t,.085-.039*t)
                 for t in (j/9 for j in range(11))],jet,7)

    # A counterbalanced pointer turns around the vertical pivot. The cage and
    # its luminous sphere are carried by the arm, not suspended above the dial.
    hand.cable([(0,0,-.18,.18),(0,0,.24,.20),(0,0,.53,.107)],gold,12)
    hand.cable([(-.94,0,.07,.095),(0,0,.07,.132),(1.54,0,.07,.069),
                (2.43,0,-.94,.04),(2.65,0,-1.23,.015)],gold,8)
    hand.lathe([(-.91,0,h,r,r) for h,r in [(-.14,.18),(.05,.26),(.26,.17)]],bronze,10)
    # Eight enamel sepals hold the opal at the centre of the gimbal.
    # The tips stop inside the meridian hoops and turn with the pointer.
    for i in range(8):
        a=tau*(i+.5)/8
        hand.loft([[(r*cos(a+b),r*sin(a+b),z+dz)
                    for b,dz in [(-w,0),(0,.03),(w,0),(0,-.045)]]
                   for r,z,w in [(.11,.276,.16),(.324,.38,.32),(.467,.64,.041)]],
                  bronze,[gold,jade])
    for side in (-1,1):
        hand.cable([(0,.094*side,.15,.043),(.95,.182*side,.12,.033),
                    (1.55,0,.068,.041)],gold,5)
        hand.cable([(1.45,0,.11,.025),(1.83,.166*side,-.23,.047),
                    (2.35,0,-.82,.024)],jade,5)
    for angle in (0,pi/2):
        hand.cable([(.73*cos(a)*cos(angle),.73*cos(a)*sin(angle),.80+.73*sin(a),.045)
                    for a in (i*tau/24 for i in range(25))],gold,5)
    hand.lathe([(0,0,.80+.40*sin(a),.4*cos(a),.4*cos(a))
                for a in (-1.47,-1.0,-.56,0,.56,1.0,1.47)],moon,16)
    name='sanctuary-clepsydra'
    base=min(p[2] for p in m.vertices)
    m.vertices=[(x,y,h-base) for x,y,h in m.vertices]
    obj=m.object(name)
    spindle=hand.object('Clepsydra_pointer')
    spindle.parent=obj
    spindle.location=(0,0,-10.10-base)
    count=0
    for part in (obj,spindle):
        finish_surface(part,reach=.33)
        part.data.calc_loop_triangles()
        count+=len(part.data.loop_triangles)
    if count>6200:
        raise ValueError(f'{count} triangles')
    print(f'ASSET {name}: {count} triangles at {base:.5f}')
    export(name,[obj,spindle],FOLDER)
    save(name,obj)


def plum():
    reset_scene()
    rng=Random(739)
    m=Sculpture()
    bark=paint('Plum fluted bark',(.104,.048,.045),.01,.92)
    earth=paint('Plum roots',(.088,.064,.071),.02,.92)
    moss=paint('Plum moss',(.095,.161,.064),.02,.86)
    dark=paint('Plum foliage',(.038,.114,.092),.03,.86)
    shade=paint('Plum burgundy',(.229,.049,.107),.01,.82)
    rose=paint('Plum blossom',(.582,.151,.269),.01,.78)
    light=paint('Plum blush',(.861,.386,.421),.01,.73)
    bloom=paint('Plum petals',(.975,.648,.613),.01,.65,.065)
    # Buttress roots radiate across a hummock. The lower skirt is buried.
    m.lathe([(0,0,h,r,.83*r) for h,r in [(0,1.15),(.72,1.54),(1.24,1.37),(1.54,.70)]],
            earth,12,5,.11,[earth,dark,moss])
    m.cable([(0,0,1.28,.51),(-.21,.04,1.82,.38),(-.43,.04,2.50,.293),
             (-.12,.16,3.04,.23),(.07,.08,3.68,.176),(-.54,.18,4.52,.083)],bark,9)
    for i in range(6):
        x,y=cos(i*tau/6),sin(i*tau/6)
        m.cable([(-.18,0,1.89,.19),(.72*x,.60*y,1.48,.148),
                 (1.3*x,1.06*y,1.21,.052)],bark,6)

    def spray(x,y,h,r,green=False):
        # Cupped irregular lobes of blossom with a deeper shaded underside.
        n=7 if green else 9
        edge=[rng.uniform(.63,1.24) for _ in range(n)]
        drift=rng.uniform(0,tau)
        rings=[]
        for w,z,turn in [(.21,-.51,0),(.89,-.22,.19),(1,.07,0),(.76,.37,.31),(.28,.53,.2)]:
            row=[]
            for j in range(n):
                a=tau*j/n+drift+turn
                v=r*w*edge[j]*(1+.17*sin(a*2+drift+z*.83))
                row.append((x+v*cos(a),y+v*.83*sin(a),h+r*z+.12*v*cos(a*3+drift)))
            rings.append(row)
        m.loft(rings,dark,[dark,dark,moss,moss] if green else [dark,shade,rose,light])
        # Grow out from the actual shoulder vertices. The outskirts
        # of each branch form an uneven fringe against the sky.
        for j in range(n):
            u,v,w=rings[2+j%2][j]
            angle=drift+j*tau/n
            c,d=cos(angle),sin(angle)
            if green:
                if j%2:
                    continue
                start=len(m.vertices)
                reach=r*(.45+.13*sin(angle*4))
                m.vertices.extend((u+reach*(c*t-d*l),v+reach*(d*t+c*l),
                                   w+reach*lift) for t,l,lift in [
                                   (-.13,0,-.076),(.45,-.29,.041),(.58,0,.24),
                                   (.46,.18,.18),(1,.19,-.18)])
                for a,b,f in [(0,1,2),(0,2,3),(1,4,2),(2,4,3)]:
                    m.face((start+a,start+b,start+f),moss if a else dark)
                continue
            # Five curled petals around a recessed burgundy eye. The
            # lower sprays point out, the upper sprays turn towards light.
            size=r*rng.uniform(.135,.283)
            slope=.39 if j%2 else .81
            tilt=cos(slope)
            for k in range(5):
                a=tau*k/5+angle*.65
                start=len(m.vertices)
                for t,l,b in [(0,0,0),(.62,-.42,.09),(.60,.42,.19),
                              (1.,-.24,.51),(.96,.27,.39)]:
                    o=cos(a)*t-sin(a)*l
                    across=sin(a)*t+cos(a)*l
                    out=o*tilt+b*sin(slope)
                    m.vertices.append((u+size*(out*c-across*d),v+size*(out*d+across*c),
                                       w+size*(b*tilt-o*sin(slope))))
                m.face((start,start+1,start+2),shade if j%3==0 else rose)
                m.face((start+1,start+3,start+4,start+2),bloom if (j+k)%3 else light)

    for i,(x,y,z,r) in enumerate([(-2.01,-.18,3.44,1.06),(-1.32,1.26,3.93,1.11),
                                    (-.45,-1.34,3.72,.97),(.85,-1.02,4.16,1.04),
                                    (1.97,-.03,4.39,1.09),(1.03,1.41,4.32,1.06),
                                    (-.81,.15,4.88,1.27),(.51,.29,5.08,1.16)]):
        joint=(-.40,.06,2.49,.18) if i<3 else (-.11,.15,3.02,.156)
        elbow=(x*.63,y*.67,z-.84,.117)
        m.cable([joint,elbow,(x,y,z-.32,.089),(x+.07,y,z,.041)],bark,7)
        m.cable([elbow,(x*.74+.31,y*.80,z-.51,.066),(x+.38,y+.12,z-.17,.04)],bark,5)
        spray(x,y,z,r)
        if i<6:
            spray(x*1.03+.23,y*1.05,z-.43,r*.78,True)
    for i in range(5):
        a=i*2.4
        spray(1.05*cos(a),.84*sin(a),1.31,.49,True)

    name='sanctuary-plum'
    obj=m.object(name)
    finish_surface(obj,reach=.24)
    export_model(obj,4200,FOLDER)
    save(name,obj)


def beds():
    """Dry garden borders follow the contours between the two stair flights."""
    reset_scene()
    with bpy.data.libraries.load(str(FOLDER/'sanctuary-terrain.blend')) as (_, data):
        data.meshes = ['sanctuary-terrain']
    terrain = data.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x,y):
        return bed.ray_cast((x,y,80),(0,0,-1))[0].z-40

    m=Sculpture()
    rng=Random(238)
    rock=paint('Garden retaining stone',(.163,.125,.141),.04,.83)
    cream=paint('Garden limestone lip',(.371,.31,.224),.03,.82)
    green=paint('Garden myrtle',(.021,.101,.078),.02,.87)
    tips=paint('Garden myrtle tips',(.112,.233,.112),.01,.87)
    hue=paint('Garden golden thyme',(.365,.337,.089),.01,.79)
    sage=paint('Garden salvia',(.134,.216,.166),.02,.71)
    bloom=paint('Garden salvia bloom',(.4,.152,.438),.01,.66)
    light=paint('Garden salvia tip',(.684,.401,.71),.01,.64)
    # Control points in the game's horizontal XZ plane. Each run has an
    # independent grade. Plants sit on the uphill side of the coping.
    runs=[
        ([(15.05,-2.8),(15.78,-1.62),(15.95,.58),(15.46,2.75),(15.62,4.7),(16.6,6.21)],-1),
        ([(16.6,6.21),(18.04,6.32),(19.97,6.85),(21.72,7.77),(22.63,9.12),(22.58,10.81)],-1),
        ([(28.2,-2.53),(29.54,-3.17),(31.38,-3.67),(32.83,-4.88),(33.46,-6.73)],1),
        # Leave a gap for the two rows of flagstones to the north orrery.
        ([(11.47,-8.22),(13.02,-8.3)],1),
        ([(16.64,-8.15),(17.83,-8.85),(18.84,-9.91)],1),
        ([(-13.8,-1.89),(-13.03,-.21),(-13.69,1.56),(-14.63,2.38)],1),
    ]
    for path,side in runs:
        for (x0,z0),(x1,z1) in zip(path,path[1:]):
            length=((x1-x0)**2+(z1-z0)**2)**.5
            n=max(1,round(length/.91))
            u,v=(x1-x0)/length,(z0-z1)/length
            for i in range(n):
                x=x0+(x1-x0)*(i+.5)/n
                y=-z0+(z0-z1)*(i+.5)/n
                def at(s,t):
                    return (x+u*s-v*t,y+v*s+u*t)
                rings=[]
                height=rng.uniform(.31,.42)
                for w,z in [(.96,-.41),(1,height-.071),(.91,height)]:
                    row=[]
                    for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                        px,py=at(a*length*.494*w/n,b*.196*w)
                        row.append((px,py,ground(px,py)+z))
                    rings.append(row)
                m.loft(rings,rock,[rock,cream])
                for k in range(2):
                    px,py=at(rng.uniform(-.42,.42),side*(.57+.53*k))
                    h=ground(px,py)
                    r=rng.uniform(.36,.69)
                    m.lathe([(px,py,h+z*r,r*w,.92*r*w) for z,w in
                             [(-.61,.62),(.33,1),(.85,.68),(1.03,.23)]],
                            green,6,3,.14,[green,green,tips if rng.random()<.77 else hue])
                if i==0:
                    for j in range(4):
                        px,py=at(rng.uniform(-.41,.4),side*rng.uniform(.37,.84))
                        h=ground(px,py)
                        stem=rng.uniform(.61,.97)
                        lean=rng.uniform(-.19,.18)
                        m.lathe([(px+lean*z,py,h+stem*z,r,r) for z,r in
                                 [(-.05,.034),(.84,.043),(1.06,.107),(1.36,.018)]],
                                sage,4,bands=[sage,bloom,light])
    name='sanctuary-terraced-beds'
    base=min(p[2] for p in m.vertices)
    m.vertices=[(x,y,h-base) for x,y,h in m.vertices]
    obj=m.object(name)
    finish_surface(obj,reach=.31)
    export_model(obj,7500,FOLDER)
    print(f'Garden anchor {base:.5f}')
    save(name,obj)


if __name__=='__main__':
    if '--plum-only' in sys.argv:
        plum()
    elif '--clock-only' in sys.argv:
        clepsydra()
    else:
        if '--beds-only' not in sys.argv:
            clepsydra()
            plum()
        beds()
