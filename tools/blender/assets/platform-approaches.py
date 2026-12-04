"""Model connections between the six land-based platforms and their surveyed terrain."""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, make_material, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.style import clipped_rectangle
from blender_sculpt import paint


# Two different exits from the deck meet the local landscape. Coordinates
# are X/Z in the game. The second branch has a smaller passive outlet.
SITES = {
    'heliostat': ('limestone','bronze','jade', ((9.4,-3),(20,-1)), ((-3,9.4),(-5,17.4))),
    'grotto': ('plum','amethyst','steel', ((-9.4,1.3),(-20,5.1)), ((4,-9.4),(6,-19))),
    'frost': ('steel','ceramic','bronze', ((9.4,1),(20,-2.5)), ((-3.1,-9.4),(-4,-18.5))),
    'forge': ('graphite','copper','bronze', ((9.4,3.8),(19,7)), ((2,-9.4),(4.5,-18.3))),
    'abyss': ('navy','steel','jade', ((-9.4,1),(-20,-2.6)), ((1,9.4),(-2,19))),
    'sanctuary': ('plum','lilac','bronze', ((9.4,-1.7),(19.8,-5.2)), ((-.7,9.4),(-3.7,17.8)))
}


def build(theme):
    reset_scene()
    folder = MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/(theme+'-terrain.blend'))) as (_,target):
        target.meshes = [theme+'-terrain']
    terrain = target.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    body_key,edge_key,trim_key,*routes = SITES[theme]
    masonry = theme in ('heliostat','grotto','sanctuary')
    pipework = theme in ('frost','abyss')
    shell = make_material(theme+' dressed casing',body_key,.16 if masonry else .51,.67)
    edge = make_material(theme+' wearing edge',edge_key,.24 if masonry else .54,.48)
    trim = make_material(theme+' fittings',trim_key,.49,.42)
    joint = make_material(theme+' deep joints','graphite',.27,.77,shade=-1)
    soil_key={'heliostat':'olive','grotto':'plum','frost':'ceramic','forge':'graphite',
              'abyss':'jade','sanctuary':'limestone'}[theme]
    deposit=make_material(theme+' bank deposits',soil_key,.05,.86,shade=-1)
    rng=Random(170+list(SITES).index(theme))
    if theme=='forge':
        liquid = paint('Runout iron',(.38,.112,.021),.38,.36,.25)
    elif theme in ('grotto','heliostat'):
        liquid = paint('Runnel water',(.048,.172,.162),.37,.26)
    base,rotor = Sculpture(),Sculpture()

    def ground(x,y):
        return bed.ray_cast((x,y,100),(0,0,-1))[0].z-40

    for branch,((x0,z0),(x1,z1)) in enumerate(routes):
        length = hypot(x1-x0,z1-z0)
        dx,dy = (x1-x0)/length,-(z1-z0)/length
        width = .91 if not branch else .62

        def xy(d,v):
            return x0+dx*d-dy*v,-z0+dy*d+dx*v

        def section(d,v,h):
            return (*xy(d,v),h)

        def slab(d,v,a,b,low,top,mat):
            footprint = clipped_rectangle(a,b,min(.22,a*.48,b*.48))
            rings = [[section(d+u*s,v+w*s,h) for u,w in footprint]
                     for s,h in ((.93,low),(1,low+.09),(1,top-.10),(.91,top))]
            base.loft(rings,joint,[shell,mat,mat])

        end = ground(*xy(length,0))+.92
        def deck(d):
            return -1.65+(end+1.65)*min(1,max(0,d/length))

        # Deep, flared foundations at intermediate spans and at the outlet.
        # Each corner is surveyed separately so no bottom edge hangs in air.
        for d in (length*.37,length*.72,length):
            terminal = d==length
            a,b = (1.55,1.59*width) if terminal else (.51,1.17*width)
            footprint = clipped_rectangle(a,b,min(.36,a*.46))
            cap = deck(d)-(.31 if terminal else .44)
            base.loft([[section(d+u,v,ground(*xy(d+u,v))-.72) for u,v in footprint],
                       [section(d+u*.88,v*.88,cap-.27) for u,v in footprint],
                       [section(d+u*.95,v*.95,cap) for u,v in footprint]],joint,[shell,edge])
            if terminal:
                slab(d,0,a,b,cap-.11,cap+.42,edge)

        if pipework:
            for v,r in ((-.36*width,.32*width),(.42*width,.20*width)):
                route = [(0,v,-1.65),(.95,v,-1.65),(length*.27,v,deck(length*.27)),
                         (length*.82,v,deck(length*.82)),(length,v,end)]
                base.cable([(*section(d,w,h),r) for d,w,h in route],shell,12)
                for t in (.23,.38,.55,.72,.88):
                    d=length*t
                    base.cable([(*section(s,v,deck(s)),radius*r) for s,radius in
                                ((d-.15,1.05),(d-.10,1.32),(d+.10,1.32),(d+.15,1.05))],trim,12)
            for t in (.37,.72):
                d=length*t
                slab(d,0,.41,width,deck(d)-.52,deck(d)-.14,edge)
        else:
            steps = theme=='sanctuary'
            segments = 17 if steps else 7
            for j in range(segments):
                lo,hi = length*j/segments,length*(j+1)/segments
                floor = deck(hi)
                def strip(left,right,h0,h1,mat):
                    rings = []
                    for d in (lo,hi-.025):
                        h = floor if steps else deck(d)
                        rings.append([section(d,v,h+lift) for v,lift in
                            ((left+.04,h0),(right-.04,h0),(right,h0+.05),(right,h1-.05),
                             (right-.04,h1),(left+.04,h1),(left,h1-.05),(left,h0+.05))])
                    base.loft(rings,mat)
                strip(-width,width,-.58,-.07,shell)
                if steps:
                    strip(-width*.94,width*.94,-.13,.09,edge)
                    if j%4==0:
                        slab((lo+hi)/2,-width,.23,.17,floor-.13,floor+.37,trim)
                else:
                    for sign in (-1,1):
                        c=sign*(width-.14)
                        strip(c-.14,c+.14,-.18,.23,edge)
                    # The water or iron flows over the joint between stone courses.
                    rings=[[section(d,v,deck(d)+h) for v,h in
                            ((-width+.26,-.10),(width-.26,-.10),(width-.26,.005),(-width+.26,.005))]
                           for d in (lo,hi)]
                    base.loft(rings,liquid)

        hub = section(length,0,end+.10)
        hx,hy,hz = hub
        radius = (1.22 if not branch else .76)*(.85 if theme=='sanctuary' else 1)
        # A discontinuous bank follows the actual bed beyond the outlet.
        # The exposed side of each block is high, its uphill lip buried.
        for i in range(10 if not branch else 5):
            angle=-1.52+3.1*i/(9 if not branch else 4)+rng.uniform(-.13,.13)
            reach=radius+rng.uniform(.72,1.66)
            d,v=length+reach*cos(angle),reach*sin(angle)
            a,b=rng.uniform(.39,.92),rng.uniform(.24,.56)
            h=rng.uniform(.18,.48)
            outline=[(a*cos(j*tau/7)*rng.uniform(.79,1.09),
                      b*sin(j*tau/7)*rng.uniform(.83,1.11)) for j in range(7)]
            courses=[]
            for scale,up in ((.93,-.33),(1,.19),(.72,.87),(.46,1)):
                ring=[]
                for u,w in outline:
                    px,py=xy(d+u*scale,v+w*scale)
                    ring.append((px,py,ground(px,py)+h*(up+.21*u)))
                courses.append(ring)
            base.loft(courses,deposit,[joint,deposit,deposit])
            if theme in ('heliostat','abyss') and i%2==0:
                # Reed fans in wet silt, feathery tube worms on the seabed.
                px,py=xy(d,v)
                root=ground(px,py)+h*.65
                fronds=3 if theme=='abyss' else 5
                for j in range(fronds):
                    ang=j*tau/fronds+rng.uniform(-.36,.36)
                    sx,sy=cos(ang),sin(ang)
                    size=rng.uniform(.48,.91)
                    base.blade([(px,py,root,.07,.045),(px+.29*sx,py+.29*sy,root+size*.81,.12,.065),
                                (px+.63*sx,py+.63*sy,root+size,.018,.012)],deposit,trim)
        rings=[(hx,hy,hz+h,radius*s,radius*s) for h,s in
               ((-.29,.86),(-.12,1.08),(.03,1.03),(.22,.91),(.32,.85))]
        base.lathe(rings,joint,16,bands=[shell,edge,shell,joint])
        if branch:
            # Recessed outlet with a service grate.
            for j in range(-2,3):
                u=j*.19
                slab(length+u,0,.045,radius*.65*(1-abs(u)*.6),hz+.25,hz+.48,trim)
            continue
        pivot_at = (hx,hy,hz+.35)
        blade_count = {'sanctuary':2,'frost':6,'abyss':5,'forge':4,'grotto':7,'heliostat':8}[theme]
        for i in range(blade_count):
            angle=tau*i/blade_count
            rings=[]
            for r,arc,height in ((.16,.22,.11),(.49,.27,.25),(.84,.16,.17)):
                turn=angle+r*(.66 if pipework else .37)
                rings.append([(r*radius*cos(turn+a),r*radius*sin(turn+a),h)
                              for a,h in ((-arc,.05),(arc,.05),(arc,height),(-arc,height+.06))])
            rotor.loft(rings,trim,[edge,trim])
            if theme=='forge':
                # Four refractory cups index in turn under the runout.
                u,v=radius*.64*cos(angle+.28),radius*.64*sin(angle+.28)
                rotor.lathe([(u,v,.13,.20,.20),(u,v,.39,.33,.33),
                             (u,v,.43,.27,.27),(u,v,.27,.18,.18)],shell,9,bands=[shell,trim,liquid])
            if theme=='sanctuary':
                tip=.99 if i==0 else .63
                rotor.blade([(0,0,.24,.13,.08),(.44*cos(angle),.44*sin(angle),.36,.20,.16),
                             (tip*cos(angle),tip*sin(angle),.54,.02,.025)],trim,edge)
        rotor.lathe([(0,0,.02,.23,.23),(0,0,.22,.25,.25),(0,0,.31,.16,.16)],trim,12,bands=[joint,edge])
        for i in range(8):
            angle=tau*i/8
            start=angle+.045
            base.cable([(hx+radius*.94*cos(a),hy+radius*.94*sin(a),hz+.38,.083)
                        for a in (start,angle+pi/8,angle+pi/4-.045)],edge,7)
            if theme=='sanctuary':
                base.cable([(hx+r*cos(angle),hy+r*sin(angle),hz+.41,.034)
                            for r in (radius*.92,radius*1.12)],trim,5)

    floor=min(p[2] for p in base.vertices)
    base.vertices=[(x,y,z-floor) for x,y,z in base.vertices]
    stand=base.object(theme+'-approaches')
    wheel=rotor.object('Outlet_rotor')
    wheel.parent=stand
    wheel.location=(*pivot_at[:2],pivot_at[2]-floor)
    triangles=0
    for part in (stand,wheel):
        finish_surface(part,reach=.45)
        part.data.calc_loop_triangles()
        triangles+=len(part.data.loop_triangles)
    if triangles>5500:
        raise ValueError(f'{theme}: {triangles} exceeds 5500 triangles')
    print(f'{theme} placement {floor:.4f}, {triangles} triangles')
    export(stand.name,[stand,wheel],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(stand.name+'.blend')),compress=True)


if __name__=='__main__':
    for world in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else SITES:
        build(world)
