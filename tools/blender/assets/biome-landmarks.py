"""Model the campaign landmarks, bake contact shading and export Blender sources and GLBs."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, export_model, make_material, plate, render, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.style import clipped_rectangle
from blender_sculpt import paint


class Landmark:
    def __init__(self, name, body, edge, signal, stone, *, masonry=False):
        self.s = Sculpture()
        self.dark = make_material("Recessed joints", "obsidian", .22, .65)
        self.body = make_material(name + " body", body, .15 if masonry else .44, .58)
        self.edge = make_material(name + " bevel", edge, .16 if masonry else .53, .42)
        self.stone = make_material(name + " substructure", stone, .08, .78, shade=-1)
        self.glass = make_material(name + " ceramic and glass", signal, .38, .24)
        self.signal = make_material(name + " pilot lights", signal, .12, .36, 1.15)

    def slab(self, center, x, y, base, height, corner, material=None, *, cap=None):
        lip = min(height*.24, corner*.32)
        plate(self.s, [(x*.91,y*.91,corner,base), (x,y,corner,base+lip),
                       (x,y,corner,base+height-lip), (x*.96,y*.96,corner,base+height)],
              material or self.dark, [self.dark,material or self.body,cap or self.edge], center)

    def pipe(self, points, radius, material=None, sides=6):
        self.s.cable([(*point,radius) for point in points], material or self.body, sides)

    def ring(self, center, inner, outer, depth, material, *, segments=18, start=0., span=tau,
             horizontal=False, lights=False):
        """Cut an annulus into individually beveled structural segments."""
        cx,cy,cz = center
        step = span/segments
        gap = min(.024,step/9)
        def point(angle,r,thickness):
            x,y = cos(angle)*r,sin(angle)*r
            return (cx+x,cy+y,cz+thickness) if horizontal else (cx+x,cy+thickness,cz+y)
        for i in range(segments):
            a = start+i*step+gap
            b = a+step-2*gap
            middle = (a+b)*.5
            p = [point(a,inner,-depth),point(a,outer,-depth),point(a,outer,depth),point(a,inner,depth)]
            q = [point(middle,inner,-depth),point(middle,outer,-depth),point(middle,outer,depth),point(middle,inner,depth)]
            r = [point(b,inner,-depth),point(b,outer,-depth),point(b,outer,depth),point(b,inner,depth)]
            self.s.loft([p,q,r],self.dark,[material,self.edge])
            if lights and i%2==0:
                rim = inner+(outer-inner)*.48
                self.pipe([point(a+step*.17,rim,-depth*1.035),point(middle,rim,-depth*1.035),
                           point(b-step*.17,rim,-depth*1.035)],max(.025,depth*.07),self.signal,4)

    def rock(self, xyz, radii, height, seed, *, cap=None):
        """Facet an asymmetric body with separate shelf, fracture and crown contours."""
        rng = Random(seed)
        x,y,z = xyz
        rx,ry = radii
        count = 9
        contour = [rng.uniform(.8,1.14) for _ in range(count)]
        levels = []
        for t,scale,shift in [(0.,.78,0),(.26,1,.05),(.61,.84,-.09),(.85,.60,-.16),(1.,.33,-.08)]:
            ring = []
            for i,k in enumerate(contour):
                a = i*tau/count+t*.09
                w = scale*k*rng.uniform(.87,1.10)
                ring.append((x+rx*(cos(a)*w+shift),y+ry*(sin(a)*w+.13*t),
                             z+height*(t+rng.uniform(-.065,.061) if t else 0.)))
            levels.append(ring)
        self.s.loft(levels,self.stone,[self.stone,self.body,self.stone,cap or self.edge])

    def pod(self, x, y, z, radius, height, *, luminous=True):
        profile = [(x,y,z,radius,radius*.82),(x,y,z+.16,radius*1.12,radius*.92),
                   (x,y,z+height*.57,radius,radius*.83),(x,y,z+height*.79,radius*.85,radius*.68),
                   (x,y,z+height,radius*.45,radius*.36)]
        self.s.lathe(profile,self.dark,12,bands=[self.edge,self.body,self.edge,self.glass if luminous else self.body])
        for i in range(8):
            a = i*tau/8
            self.pipe([(x+radius*cos(a),y+radius*.83*sin(a),z+height*.27),
                       (x+radius*.96*cos(a),y+radius*.79*sin(a),z+height*.49)],.059,
                      self.signal if luminous else self.edge,4)


def aqueduct():
    m = Landmark("Sandstone gallery", "limestone", "ceramic", "amber", "bronze", masonry=True)
    algae = make_material("Moss along the trough","olive",.06,.76,shade=-1)
    for x in (-5.5,-1.85,1.85,5.5):
        m.slab((x,0),1.38,1.61,0,1.74,.39)
        for z in (1.72,2.82,3.92):
            m.slab((x,0),.81,1.19,z,1.09,.24,m.body)
        m.slab((x,0),.98,1.42,4.82,.48,.25)
    for x in (-3.675,0,3.675):
        m.ring((x,0,5.09),1.42,2.12,1.0,m.body,segments=10,span=pi)
    m.slab((0,0),7.42,1.57,6.95,.38,.42)
    m.slab((0,.05),7.17,1.29,7.29,.22,.30,m.glass)
    for x in range(-6,7,2):
        m.slab((x,-1.17),.39,.17,7.48,.42,.11)
        m.pipe([(x-.29,-1.48,7.46),(x-.04,-1.53,7.08),(x+.14,-1.48,6.68)],.058,algae)
        for i in range(3):
            z=7.35-i*.22
            m.s.blade([(x-.08,-1.55,z,.05,.026),(x-.33,-1.65,z-.15,.12,.055),
                       (x-.55,-1.53,z-.26,.015,.012)],algae,m.stone)
    for x in (-5.5,-1.85,1.85,5.5):
        for k in (-.32,.32):
            m.pipe([(x+k,-1.22,1.95),(x+k,-1.22,4.62)],.046,m.stone,4)
    return m


def orchard():
    m = Landmark("Irrigated orchard", "limestone", "copper", "jade", "olive", masonry=True)
    soil=paint("Terraced olive soil",(.191,.148,.080),.03,.86)
    grass=paint("Olive grove floor",(.135,.165,.066),.025,.90)
    stone=paint("Terrace honey limestone",(.295,.212,.133),.035,.85)
    coping=paint("Weathered travertine coping",(.445,.342,.218),.035,.76)
    bark=paint("Gnarled olive timber",(.139,.102,.069),.05,.82)
    shade=paint("Olive canopy shadow",(.054,.103,.059),.04,.78)
    leaf=paint("Olive canopy sage",(.112,.185,.092),.03,.80)
    sun=paint("Silver olive tips",(.219,.276,.145),.03,.77)
    rng=Random(76)
    with bpy.data.libraries.load(str(MODELS/'scenery/heliostat-terrain.blend')) as (_,target):
        target.meshes=['heliostat-terrain']
    terrain=target.meshes[0]
    bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],[tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x,y):
        wx=-16.4+1.04*cos(.38)*x+1.10*sin(.38)*y
        wy=-3.1-1.04*sin(.38)*x+1.10*cos(.38)*y
        return (bed.ray_cast((wx,wy,100),(0,0,-1))[0].z-40+10.6)/1.02
    for front,z in [(-3.1,.56),(.44,1.13)]:
        rows=[]
        for i in range(12):
            x=-7.55+1.24*i
            bend=.44*sin(.47*x)+.07*x
            y=front+bend+.59*max(0,abs(x+.72)-5.20)
            back=front+bend+3.68
            rows.append([(x,y-.25,ground(x,y-.25)-.25),(x,y-.17,z-.13),
                         (x,y-.22,z-.09),(x,y+.03,z),(x,y+.61,z),(x,back,z),
                         (x,back+.98,ground(x,back+.98)-.25)])
        start=len(m.s.vertices)
        for i,row in enumerate(rows):
            a=start+7*i
            m.s.vertices.extend(row)
            if i:
                for j,mat in enumerate([stone,stone,coping,coping,grass,soil]):
                    m.s.face((a-7+j,a+j,a+j+1,a-6+j),mat)
            if i in (0,len(rows)-1):
                m.s.face(tuple(range(a,a+7)),stone)
    for i,(x,y,z,h) in enumerate([(-5.5,-1.30,.56,2.66),(-1.3,-1.42,.56,3.04),(3.50,-.75,.56,2.18),
                                    (-5.25,2.37,1.13,2.39),(-.17,2.62,1.13,3.24),(4.54,2.69,1.13,2.67)]):
        turn=i*.98
        knee=(x+.42*cos(turn),y+.34*sin(turn),z+h*.34)
        m.s.cable([(x,y,z-.17,.32),(*knee,.25),(x+.21,y-.13,z+h*.63,.16)],bark,8)
        for j in range(4):
            a=turn+j*tau/3+.22
            r=h*(.34 if j<3 else .07)
            cx,cy=x+r*cos(a),y+r*sin(a)
            cz=z+h*(.76+.06*sin(a) if j<3 else 1.05)
            m.s.cable([(*knee,.15),(.55*cx+.45*x,.55*cy+.45*y,z+.55*h,.12),(cx,cy,cz,.07)],bark,7)
            olive_crown(m.s,(cx,cy,cz),(h*.42,h*.34,h*.23),a,shade,leaf,sun,rng)
    print(f'heliostat-orchard anchor {-10.6+1.02*min(p[2] for p in m.s.vertices):.4f}')
    return m


def olive_crown(sculpture, center, radii, turn, shade, leaf, sun, rng):
    cx,cy,cz = center
    rx,ry,rz = radii
    contour = [rng.uniform(.90,1.22) if k%2 else rng.uniform(.72,.96) for k in range(12)]
    ridges = [rng.uniform(-.26,.24) for _ in contour]
    rings = []
    for level,spread,shift in [(-.75,.51,-.06),(-.27,1.,0.),(.34,.89,.09),(.86,.39,.18)]:
        ring = []
        for i,outline in enumerate(contour):
            a = turn+i*tau/len(contour)+shift*.85
            radius = spread*outline
            ring.append((cx+rx*(shift+radius*cos(a)),cy+ry*(radius*sin(a)-shift*.35),
                         cz+rz*(level+ridges[i])))
        rings.append(ring)
    start = len(sculpture.faces)
    sculpture.loft(rings,shade,[shade,leaf,sun])
    # Patches facing away from the light break up the continuous crown rim.
    for i in (1,4,6):
        sculpture.finishes[start+1+2*len(contour)+i] = sculpture.palette.index(leaf)


def garden_spring():
    m = Landmark("Spring terraces", "limestone", "bronze", "jade", "olive", masonry=True)
    water = paint("Garden running water", (.017,.158,.121), .22,.25)
    soil = paint("Moss over earth", (.062,.097,.026), .02,.89)
    leaf = paint("Olive mid canopy", (.072,.151,.050), .02,.77)
    leaf_dark = paint("Olive crown shade", (.026,.072,.035), .01,.88)
    leaf_sun = paint("Olive crown sunward", (.145,.226,.074), .025,.70)
    loam = paint("Olive grove loam", (.084,.073,.044), .01,.91)
    blossom = paint("Ocher wildflowers", (.54,.22,.051), 0,.57)
    bark = make_material("Twisted olive bark","bronze",.03,.75,shade=-2)
    rng = Random(83)
    # A string of low retaining walls carries the water toward the ravine.
    for i,(x,y,z,rx,ry) in enumerate([(-3.45,.44,1.2,1.82,2.91),(0,.22,.72,1.73,2.74),(3.2,-.32,.14,1.64,2.56)]):
        m.rock((x,y,0),(rx*1.22,ry*1.18),z+1.18,310+i,cap=soil)
        m.slab((x,y),rx,ry,z+.75,.49,.79,m.body)
        m.slab((x,y+.18),rx*.87,ry*.82,z+1.23,.13,.48,soil)
        rim = [(rx*.70,.78,1.35),(rx*.76,.91,1.49),(rx*.65,.74,1.57),(rx*.59,.66,1.45)]
        start = len(m.s.vertices)
        sides = 12
        m.s.vertices.extend((x+wx*cos(j*tau/sides),y-1.03+wy*sin(j*tau/sides),z+height)
                            for wx,wy,height in rim for j in range(sides))
        for row,material in enumerate((m.body,m.edge,m.dark)):
            for j in range(sides):
                if j in (0,sides-1):
                    continue
                a = start+row*sides+j
                b = start+row*sides+(j+1)%sides
                m.s.face((a,b,b+sides,a+sides),material)
        water_edge = start+3*sides
        m.s.face(tuple(range(water_edge,water_edge+sides)),water)
        for j in range(5):
            pos = x+rx*(j/3.1-.65)
            m.slab((pos,y-2.38),.24,.35,z+1.16,.19,.13,m.stone)
    # The cascade crests and then drops into the next, lower basin.
    for start,fall,landing in [((-2.72,-.59,2.666),(-1.65,-.71,2.60),(-.78,-.82,2.16)),
                               ((.70,-.81,2.186),(1.55,-1.06,2.12),(2.38,-1.35,1.58)),
                               ((3.89,-1.35,1.606),(4.75,-1.46,1.52),(5.18,-1.55,.44))]:
        x,y,z = fall
        dx,dy,dz = landing
        lip = (x+.15,y+.04,z-.10)
        slope = ((x+dx)/2,(y+dy)/2,(z+dz)/2-.06)
        sheet = [[(x,y+offset,z) for offset in (-.22,-.064,.064,.22)]
                 for x,y,z in (start,fall,lip,slope,landing)]
        base = len(m.s.vertices)
        m.s.vertices.extend(point for row in sheet for point in row)
        for i in range(len(sheet)-1):
            for j in range(3):
                v = base+4*i+j
                m.s.face((v,v+1,v+5,v+4),water)
    terrace = BVHTree.FromPolygons(m.s.vertices,m.s.faces)

    def grade(x,y):
        point,_,_,_ = terrace.ray_cast((x,y,8),(0,0,-1))
        if point is None:
            raise ValueError(f"Olive planting leaves the terrace at {x:.2f}, {y:.2f}")
        return point.z

    for index,(x,y,h,turn) in enumerate([(-4.48,1.35,2.30,.15),(-2.46,1.66,2.99,1.18),
                                          (.63,1.49,2.61,2.17),(3.31,.80,1.88,-.52)]):
        z = grade(x,y)
        stem_rng = Random(301+index*37)
        # The planting bed follows the same stone surface as the root ends.
        bed_rng = Random(431+index*17)
        before = len(m.s.vertices)
        m.s.vertices.append((x,y,z+.047))
        for segment in range(9):
            a = turn+segment*tau/9
            r = bed_rng.uniform(.47,.74)
            bx,by = x+r*cos(a),y+r*.85*sin(a)
            m.s.vertices.append((bx,by,grade(bx,by)+.018))
        for segment in range(9):
            first,last = before+1+segment,before+1+(segment+1)%9
            m.s.face((before,first,last),soil if segment in (1,2,7) else loam)

        lean_x,lean_y = .31*cos(turn),.24*sin(turn)
        fork = x-lean_x*.47,y+lean_y*.42,z+h*.44
        tip = x+lean_x,y+lean_y,z+h*.98
        thickness = h*.097
        m.s.cable([(x,y,z-.15,thickness),(*fork,thickness*.70),
                   (x+lean_x*.16,y+lean_y*.8,z+h*.70,thickness*.43),(*tip,.038)],bark,6)
        for branch in range(3):
            angle = turn+branch*tau/3+stem_rng.uniform(-.26,.26)
            dx,dy = cos(angle),sin(angle)
            spread = h*stem_rng.uniform(.22,.34)
            reach_x,reach_y = x+dx*spread,y+dy*spread*.85
            endpoint = z+h*stem_rng.uniform(.58,.84)
            m.s.cable([(*fork,thickness*.50),(x+dx*spread*.49,y+dy*spread*.38,endpoint-.19,thickness*.29),
                       (reach_x,reach_y,endpoint,.024)],bark,5)
            radius = h*stem_rng.uniform(.245,.32)
            olive_crown(m.s,(reach_x,reach_y,endpoint+.18),(radius,radius*.78,h*.24),angle,
                        leaf_dark,leaf,leaf_sun,stem_rng)

            root_x,root_y = x+dx*.57,y+dy*.51
            mid_x,mid_y = (x+root_x)/2,(y+root_y)/2
            m.s.cable([(x,y,z+.16,thickness*.64),(mid_x,mid_y,grade(mid_x,mid_y)+.08,thickness*.34),
                       (root_x,root_y,grade(root_x,root_y)-.10,.038)],bark,4)
        olive_crown(m.s,(tip[0],tip[1],tip[2]-.15),(h*.36,h*.31,h*.25),turn+.7,
                    leaf_dark,leaf,leaf_sun,stem_rng)
        # A narrow, bent leaf fan breaks the smooth edge of the largest lobe.
        side_x,side_y = cos(turn+.7),sin(turn+.7)
        m.s.blade([(tip[0],tip[1],tip[2],h*.044,.024),
                   (tip[0]+side_x*h*.32,tip[1]+side_y*h*.32,tip[2]+h*.15,h*.102,.041),
                   (tip[0]+side_x*h*.46,tip[1]+side_y*h*.46,tip[2]+h*.045,.023,.018)],leaf_sun,leaf)
    for i in range(14):
        x,y = rng.uniform(-5.5,4.4), rng.uniform(-2.14,-1.85)
        point=terrace.ray_cast((x,y,8),(0,0,-1))[0]
        if point is None:
            continue
        z=point.z
        for j in range(3):
            a = i*.68+j*tau/3
            # At this scale a folded lance keeps the raised midrib visible.
            mx,my=x+.12*cos(a),y+.12*sin(a)
            base=len(m.s.vertices)
            m.s.vertices.extend([(x,y,z-.025),(mx-.068*sin(a),my+.068*cos(a),z+.24),
                                 (mx,my,z+.29),(mx+.068*sin(a),my-.068*cos(a),z+.24),
                                 (x+.33*cos(a),y+.33*sin(a),z+.35)])
            for face in [(0,2,1),(0,3,2),(1,2,4),(2,3,4)]:
                m.s.face(tuple(base+k for k in face),leaf)
        if i%3==0:
            m.s.lathe([(x,y,z+.25,.025,.025),(x,y,z+.37,.081,.072),(x+.018,y,z+.40,.045,.034)],
                      leaf,5,bands=[blossom,blossom])
    return m


def heliostat_ravine():
    m = Landmark("Irrigation ravine terraces", "limestone", "ceramic", "jade", "bronze", masonry=True)
    soil = paint("Ravine olive embankment", (.093,.136,.033), .04,.86)
    canopy = paint("Ravine cypress foliage", (.086,.168,.037), .03,.68)
    deep = paint("Ravine sheltered foliage", (.028,.074,.022), .04,.81)
    water = paint("Garden running water", (.030,.21,.17), .26,.24)
    rng = Random(247)
    for i,(x,y,level,width) in enumerate([(-7.1,1.7,3.1,2.91),(-3.1,1.8,4.9,3.30),
                                           (1.4,2.2,5.7,3.45),(5.8,2.6,6.8,3.06),(9.0,3.2,5.1,2.67)]):
        m.rock((x,y,0),(width*1.25,4.83),level+.65,460+i,cap=soil)
        m.slab((x,y-1.60),width,2.53,level-.54,.68,.65,m.body)
        m.slab((x,y-1.40),width*.91,2.15,level+.12,.30,.56,soil,cap=soil)
        m.slab((x-.14,y-2.92),width*.87,.31,level+.39,.14,.19,m.body,cap=m.body)
        for side in (-1,1):
            pier=x+side*width*.63
            m.slab((pier,y-4.06),.28,.37,level-1.55,1.18,.15,m.stone)
        for j in range(3):
            tx=x+(j-1)*width*.47+rng.uniform(-.28,.19)
            ty=y+rng.uniform(-.38,.36)
            height=rng.uniform(1.10,2.38)
            m.pipe([(tx,ty,level),(tx+.11,ty,level+height*.56)],.075,m.stone,5)
            m.s.lathe([(tx,ty,level+.24,.14,.14),(tx+.06,ty,level+height*.52,.41,.37),
                       (tx+.11,ty,level+height*.81,.29,.31),(tx+.14,ty,level+height,.05,.045)],
                      deep,7,phase=.29*i+.76*j,bands=[deep,canopy,canopy])
    for x,y,z in [(-5.09,-2.02,4.93),(-.90,-1.85,5.73),(3.52,-1.42,6.83)]:
        m.slab((x,y),.63,.92,z-.25,.29,.27,m.dark)
        m.slab((x,y-.08),.46,1.01,z+.014,.07,.22,water,cap=water)
        stream=[[(x+u,y+v,z+h) for u in (-.39,-.13,.13,.39)]
                for v,h in [(-.72,.064),(-1.19,-.06),(-1.55,-.55),(-1.69,-1.17),(-1.85,-2.10)]]
        first=len(m.s.vertices)
        m.s.vertices.extend(point for row in stream for point in row)
        for band in range(4):
            for j in range(3):
                a=first+4*band+j
                m.s.face((a,a+1,a+5,a+4),water)
    for x,y,z in [(-8.5,-1.87,2.61),(-3.7,-2.76,3.25),(1.68,-2.62,3.82),(6.25,-1.85,4.20)]:
        m.ring((x,y,z),.82,1.18,.58,m.body,segments=7,span=pi)
        m.slab((x-1.04,y),.37,.62,z-1.36,1.24,.21,m.body)
        m.slab((x+1.04,y),.37,.62,z-1.36,1.24,.21,m.body)
    return m


def heliostat_optical_collector():
    m = Landmark("Terrace heliostat", "bronze", "copper", "jade", "limestone", masonry=True)
    brass = paint("Weathered heliostat brass", (.28,.14,.049), .55,.42)
    patina = paint("Oxidized heliostat backing", (.065,.124,.088), .48,.51)
    glass = paint("Heliostat coated glass", (.041,.224,.176), .53,.23)
    second_glass = paint("Heliostat shadowed panes", (.028,.156,.141), .54,.26)
    steel = make_material("Heliostat machined axles", "titanium", .56,.37,shade=-1)
    sandstone = make_material("Pale limestone footing", "limestone", .04,.73,shade=1)
    m.slab((0,0),3.79,2.84,0,.34,.84,m.stone,cap=sandstone)
    m.slab((0,.13),2.61,1.96,.34,.61,.76,m.body,cap=patina)
    for x in (-2.88,-1.48,-.07,1.34,2.75):
        m.slab((x,-2.23),.64,.38,.32,.12,.26,sandstone,cap=m.stone)
    for y in (-1.72,1.50):
        m.pipe([(-2.15,y,.87),(-1.75,y-.08,1.02),(1.75,y-.08,1.02),(2.15,y,.87)],.041,brass,5)
    m.s.lathe([(0,.06,.65,1.32,1.12),(0,.06,1.16,1.24,1.05),(0,.06,1.26,1.12,.94),
               (0,.06,1.93,.83,.79),(0,.06,2.10,.97,.92)],m.dark,14,
              bands=[m.body,brass,m.body,steel])
    # Cant the dish outboard on the same foundation. On the old elevation
    # the hanging planter occupied the sweep of the north rim.
    setback=1.14
    for side in (-1,1):
        x=2.06*side
        m.slab((x,.40),.74,.77,.89,.41,.27,m.stone)
        m.pipe([(x,.39,1.16),(x*.92,.22,2.39),(x*.95,1.08-setback,3.77),
                (x*1.10,1.07-setback,4.45)],.36,m.body,8)
        m.pipe([(x-.27*side,.46,1.31),(x*.79,.39,2.34),(x*1.04,.84-setback,3.88)],.112,brass,6)
        m.pipe([(x*1.26,1.07-setback,4.45),(x*.76,1.07-setback,4.45)],.29,steel,10)
        m.pipe([(x*.71,.93,1.11),(x*1.28,-.32,.74)],.138,brass,6)
        m.ring((x*1.03,-.05,2.05),.25,.51,.11,m.body,segments=10)
        m.pipe([(x*1.03,-.29,2.05),(x*1.03,-.08,2.05)],.24,steel,8)
        m.pipe([(x*1.07,-.25,2.02),(x*.79,-.46,1.83),(x*.55,-.65,1.62)],.092,brass,6)
        for y in (-1.53,1.45):
            m.s.lathe([(side*2.89,y,.38,.145,.145),(side*2.89,y,.46,.148,.148)],m.edge,6)
    def point(angle,r,depth):
        return (r*cos(angle),.35-setback+.57*r*sin(angle)-.82*depth,4.48+.82*r*sin(angle)+.57*depth)
    curve=[(-.93,.19),(-.87,1.10),(-.61,1.96),(-.12,2.56),(.03,2.61),(.11,2.54),
           (.045,2.43),(-.30,1.68),(-.56,.88),(-.66,.21)]
    m.s.loft([[point(i*tau/24,r,depth) for i in range(24)] for depth,r in curve],m.dark,
             [patina,patina,m.body,brass,m.edge,brass,patina,patina,patina])
    for sector in range(12):
        a=sector*tau/12+.023
        b=(sector+1)*tau/12-.023
        for j,(r0,r1,d0,d1) in enumerate([(.28,.87,-.635,-.534),(.92,1.64,-.519,-.272),
                                          (1.70,2.35,-.255,.028)]):
            ring=[point(a,r0,d0),point((a+b)*.5,r0,d0),point(b,r0,d0),
                  point(b,r1,d1),point((a+b)*.5,r1,d1),point(a,r1,d1)]
            # Keep the front cap clear of the faceted backplate at every radius.
            m.s.loft([ring,[(x,y-.054,z+.038) for x,y,z in ring]],patina,
                     [second_glass if (sector+j)%5==0 else glass])
        m.pipe([point(a-.022,r,d) for d,r in [(-.56,.33),(-.45,.90),(-.19,1.68),(.13,2.49)]],.036,brass,4)
        # A scalloped locking shoe bridges each meridian with the outer lip.
        m.s.loft([[point(phi,r,d) for r,d in [(2.27,.048),(2.57,.087),(2.55,.18),(2.31,.14)]]
                  for phi in (a-.061,a+.017)],brass,[m.edge])
        if sector%3==0:
            m.pipe([point(a,2.59,.07),point(a+.22,2.59,.07)],.035,m.signal,4)
    # A heat receiver at the focus, suspended on three paired ribs.
    # All rings use the reflector's own tilted coordinate system.
    focus = paint("Solar furnace aperture", (1.,.50,.075),.17,.23,1.94)
    def collar(profile, cap, bands):
        m.s.loft([[point(i*tau/16,r,d) for i in range(16)] for d,r in profile],cap,bands)
    collar([(-.74,.39),(-.49,.42),(-.37,.32),(-.34,.16)],m.dark,[brass,m.edge,steel])
    collar([(1.12,.22),(1.23,.41),(1.31,.41),(1.34,.31),(1.61,.31),
            (1.69,.36),(1.79,.27),(1.82,.20)],focus,[brass,m.edge,steel,patina,brass,m.edge,focus])
    for arm in range(3):
        a = arm*tau/3 + pi/2
        for side in (-1,1):
            m.pipe([point(a+side*.26,2.52,.05),point(a+side*.12,1.97,.45),
                    point(a,.31,1.43)],.043,brass,5)
        m.pipe([point(a-.12,1.97,.45),point(a+.12,1.97,.45)],.043,m.edge,5)
    for i in range(12):
        a = i*tau/12
        m.pipe([point(a+j*tau/36,2.58,.12) for j in range(4)],.046,brass,5)
    for side in (-1,1):
        m.pipe([(side*1.97,.49-setback,4.22),(side*.85,.52,2.41),(0,.65,1.28)],.095,brass,6)
        m.s.cable([(x*side,1.07-setback,4.45,r) for x,r in
                   [(2.49,.34),(2.64,.36),(2.73,.26)]],brass,10)
    return m


def glacier():
    m = Landmark("Blue ice escarpment", "steel", "ceramic", "cyan", "navy", masonry=True)
    deep = make_material("Compressed glacial ice", "cyan", .15, .33, shade=-2)
    snow = make_material("Wind polished ice crust", "ceramic", .09, .54, shade=1)
    for i,(x,y,z,rx,ry,h) in enumerate([(-6.5,.4,0,5.3,3.7,5.1),(.4,1.3,0,5.2,3.5,6.7),
                                         (6.2,2.9,0,4.6,4.8,10.1),(10,5.2,1,4.2,4.0,6.7)]):
        m.rock((x,y,z),(rx,ry),h,76+i,cap=snow)
        for j in range(3):
            m.rock((x+(j-1)*1.37,y-ry*.68,z+(.12+j*.17)*h),(.92,1.12),h*(.45+.09*j),151+i*6+j,cap=deep)
    return m


def polar_station():
    m = Landmark("Polar traverser", "steel", "ceramic", "amber", "navy")
    m.slab((0,0),4.1,2.38,1.2,.42,.57)
    for x in (-2.88,2.88):
        for y in (-1.56,1.56):
            m.slab((x,y),.89,.56,0,.33,.29)
            m.pipe([(x,y,.20),(x*.89,y*.88,1.32)],.24)
    for i in range(4):
        x = -2.63+i*1.72
        m.slab((x,0),.83,1.43,1.55,1.49,.45,m.body)
        m.slab((x,0),.77,1.24,3.03,.28,.22,m.edge)
        for k in (-.32,.32):
            m.slab((x+k,-1.43),.21,.046,2.18,.32,.022,m.glass)
        m.pipe([(x-.42,-1.45,2.09),(x+.42,-1.45,2.09)],.035,m.signal,4)
    m.pipe([(2.64,.77,3.20),(2.64,.77,4.82),(1.93,.77,5.13)],.083)
    m.pod(2.64,.77,4.5,.27,.35)
    return m


def frost_optical_lab():
    m = Landmark("Snowline optical station", "steel", "titanium", "amber", "navy")
    enamel = make_material("Orange ceramic cladding", "copper", .29,.44)
    glass = paint("Heated polar glazing", (.065,.133,.168), .39,.24,.12)
    snow = paint("Drift across the roof", (.38,.50,.59), .02,.79)
    deck = paint("Polar grated catwalk", (.056,.077,.097), .27,.61)
    m.slab((0,0),5.04,2.65,.83,.49,.65,m.stone,cap=deck)
    m.slab((-.28,-1.69),4.28,1.11,1.32,.25,.33,m.body,cap=deck)
    for x in (-3.51,3.51):
        for y in (-1.83,1.83):
            m.s.lathe([(x,y,-3.56,.46,.44),(x,y,-3.43,.54,.54),(x,y,-3.19,.54,.54),
                       (x,y,-3.04,.33,.33),(x,y,.13,.29,.29)],m.dark,8,
                      bands=[m.stone,m.body,m.edge,m.body])
            m.slab((x,y),.74,.62,0,.29,.21)
            m.pipe([(x,y,.19),(x*.91,y*.70,.97),(x*.95,y*.60,1.47)],.22,m.body)
            m.pipe([(x-.61,y+.22,.26),(x+.17,y-.13,1.24)],.093,m.edge,5)

    def outline(width,depth,z):
        return [(x,y,z) for x,y in [(-width+.44,-depth),(width-.44,-depth),(width,-depth+.40),
                (width,depth-.40),(width-.44,depth),(-width+.44,depth),(-width,depth-.40),(-width,-depth+.40)]]
    sections = [(4.26,1.92,1.57),(4.48,2.02,1.82),(4.48,2.02,2.28),(4.21,1.91,3.65),
                (3.89,1.63,4.03),(3.62,1.43,4.11)]
    m.s.loft([outline(*section) for section in sections],m.dark,[m.edge,m.stone,m.body,m.edge,m.body])
    for x in (-3.29,-2.17,-1.05,.07,1.19):
        def pane(w,y,low,high):
            return [(x-w,y,low+.09),(x-w+.10,y,low),(x+w-.10,y,low),(x+w,y,low+.09),
                    (x+w,y+.11,high-.08),(x+w-.09,y+.13,high),
                    (x-w+.09,y+.13,high),(x-w,y+.11,high-.08)]
        m.s.loft([pane(.52,-2.02,2.46,3.46),pane(.48,-2.16,2.50,3.42),
                  pane(.39,-2.17,2.59,3.34)],m.dark,[enamel,glass])
        m.pipe([(x-.33,-2.179,2.65),(x+.33,-2.179,2.65)],.033,m.signal,4)
    # The glacier-facing observation gallery follows the batter of the hull.
    # A recessed sill and overhead sun hood protect each pair of lights.
    warm = paint("Polar observation windows", (.54,.246,.064), .22,.21,.69)
    for center in (-2.46,0,2.46):
        for x in (center-.54,center+.54):
            def gasket(w,h,depth):
                rim = [(-w,-h+.09),(-w+.10,-h),(w-.10,-h),(w,-h+.09),
                       (w,h-.09),(w-.10,h),(-w+.10,h),(-w,h-.09)]
                return [(x+dx,1.96+depth-.085*dz,2.99+dz) for dx,dz in rim]
            m.s.loft([gasket(.405,.35,.095),gasket(.50,.45,.125),gasket(.53,.49,-.05)],
                     warm,[m.dark,m.edge])
        m.pipe([(center-1.11,2.06,3.54),(center+1.11,2.06,3.54)],.095,enamel,4)
    for x in (-3.71,-1.23,1.23,3.71):
        m.pipe([(x,2.05,2.12),(x,2.02,3.60),(x*.95,1.53,4.06)],.105,enamel,5)
        m.pipe([(x,2.12,2.26),(x,2.12,2.51)],.054,m.signal,4)
    for z in (2.65,2.94,3.23):
        m.pipe([(4.46,-1.21,z),(4.46,1.21,z)],.112,m.dark,4)
    for side in (-1,1):
        m.pipe([(-3.79,side*2.00,2.19),(.74,side*2.00,2.19),(1.38,side*1.95,2.44)],.053,m.signal,4)
        for x in (-3.68,-.90,1.87,3.72):
            m.pipe([(x,side*2.52,1.54),(x,side*2.52,1.95)],.041,m.edge,5)
        m.pipe([(-3.93,side*2.52,1.95),(3.87,side*2.52,1.95)],.041,m.edge,5)
    m.slab((2.96,-1.95),.85,.18,1.61,1.76,.12,enamel)
    m.slab((2.96,-2.13),.59,.059,1.62,1.50,.035,m.dark)
    for x in (2.57,3.35):
        m.pipe([(x,-2.21,1.91),(x,-2.21,2.76)],.035,m.signal,4)
    for step in range(4):
        m.slab((2.97,-2.97-.20*step),.66,.45,1.29-.14*step,.16,.125,m.body)
    # A drift interrupts the mechanical roof line. The intake and radiators stay exposed.
    roof_drift = [(-3.72,-.72,4.09,.30,.015),(-2.68,-.57,4.15,.75,.07),
                  (-1.82,-.76,4.16,.81,.16),(-.45,-.86,4.13,.57,.095),(.31,-.75,4.09,.19,.022)]
    m.s.blade(roof_drift,snow,m.edge)
    m.slab((1.64,.49),1.34,.67,4.09,.37,.24,m.stone)
    for x in (.76,1.12,1.48,1.84,2.20,2.56):
        m.slab((x,.49),.067,.57,4.46,.17,.047,m.edge)
    m.pipe([(2.82,1.34,3.59),(2.92,1.34,4.57),(3.27,1.34,4.83)],.14,m.body,8)
    m.pipe([(3.27,1.34,4.83),(3.46,1.34,4.83)],.18,enamel,8)
    for x in (-2.72,-2.28,-1.84):
        m.slab((x,1.46),.14,.39,4.03,.15,.069,m.stone,cap=m.body)
    m.pipe([(-3.45,1.02,4.08),(-3.45,1.02,4.54),(-3.24,1.03,4.78)],.053,m.body,5)
    m.pipe([(-3.24,1.03,4.78),(-3.24,1.03,4.91)],.056,m.signal,6)
    polar_telescope(m,enamel)
    # Ice radar behind the heat exchanger. The segmented skirt protects
    # the translucent pressure cap, with a heated slot between the two.
    ice = paint("Polar radar shell",(.33,.56,.68),.16,.33,.13)
    band = paint("Radar deicing strip",(.17,.65,1.),.3,.25,.91)
    m.s.lathe([(1.45,-.86,z,r,r) for z,r in [
        (4.06,.77),(4.17,.83),(4.24,.78),(4.28,.67),(4.43,.66),
        (4.47,.71),(4.55,.71),(4.61,.68),(4.85,.61),(5.04,.43),(5.13,.22)]],
        ice,12,bands=[m.stone,enamel,m.dark,band,m.stone,enamel,m.edge,ice,ice,ice])
    for k in range(4):
        a = k*tau/4+.37
        m.pipe([(1.45+r*cos(a),-.86+r*sin(a),h)
                for r,h in [(.75,4.22),(.68,4.47),(.66,4.65),(.44,5.04),(.16,5.13)]],.039,m.edge,4)
    for side in (-1,1):
        m.pipe([(1.45+side*.57,-.98,4.22),(1.45+side*1.03,-.98,4.22),
                (1.45+side*1.25,-.60,4.22),(1.45+side*1.25,.04,4.25)],.065,enamel,5)
    # Tie the two downhill feet into the deck girder over the crevasse.
    for sign in (-1,1):
        m.pipe([(sign*3.51,1.83,-2.36),(sign*1.35,1.83,.88)],.16,m.body,6)
        m.pipe([(sign*3.51,1.83,-2.54),(sign*3.51,1.83,-2.11)],.36,enamel,8)
    m.pipe([(-3.51,1.83,.62),(3.51,1.83,.62)],.28,m.stone,8)
    return m


def polar_telescope(m,enamel):
    """Two-axis survey instrument with a recessed coated objective and insulated focus motor."""
    lens = paint("Polar survey objective",(.016,.256,.43),.34,.14,.56)
    glint = paint("Polar objective coating",(.118,.49,.59),.31,.16,.43)
    # Keep the instrument sighted across the ice, clear of the board even
    # when the camera orbits down to its lowest permitted elevation.
    axis = Vector((-.40,.85,.074)).normalized()
    side = Vector((axis.y,-axis.x,0)).normalized()
    up = side.cross(axis)
    origin = Vector((-1.44,.02,4.76))
    scale = .70
    def point(a,s=0,h=0):
        return origin+scale*(a*axis+s*side+h*up)
    def drum(profile,finishes,n=16):
        m.s.loft([[tuple(point(a,r*cos(tau*i/n),-r*sin(tau*i/n))) for i in range(n)]
                  for a,r in profile],m.dark,finishes)

    # Azimuth drive, dark slip joint, then the slewing platform.
    m.s.lathe([(origin.x,origin.y,z,r*scale,r*scale) for z,r in
              [(4.07,1.19),(4.13,1.19),(4.17,1.04),(4.19,.94),(4.22,.94),(4.23,1.06),(4.26,1.02)]],
              m.dark,16,bands=[m.stone,m.edge,enamel,m.dark,m.body,m.edge])
    for sign in (-1,1):
        # Tapered cheeks pivot outside the barrel, clear of the cooling collar.
        def cheek(h,w):
            return [tuple(origin+scale*(sign*side*.68+Vector((0,0,h))+
                          side*u+Vector((side.y,-side.x,0))*v))
                    for u,v in [(-.14,-w),(-.14,w),(.14,w),(.14,-w)]]
        m.s.loft([cheek(-.87,.50),cheek(-.76,.46),cheek(.08,.27),cheek(.23,.18)],
                 m.dark,[m.stone,m.body,m.edge])
        m.pipe([point(0,sign*.46),point(0,sign*.88)],.29*scale,m.dark,12)
        m.pipe([point(0,sign*.86),point(0,sign*.93)],.24*scale,enamel,12)
        m.pipe([point(0,sign*.93),point(0,sign*.97)],.14*scale,m.edge,8)
    drum([(-1.26,.26),(-1.19,.34),(-.95,.34),(-.88,.45),(-.78,.45),
          (-.74,.50),(-.56,.50),(-.50,.46),(.27,.46),(.35,.52),(.54,.52),
          (.59,.57),(.70,.57),(.74,.53),(1.24,.55),(1.32,.60),(1.44,.60),
          (1.48,.57),(1.48,.49),(1.42,.46),(1.23,.44),(1.21,.38),(1.27,.31),(1.30,.16)],
         [m.edge,m.dark,m.body,enamel,m.dark,m.edge,m.stone,m.body,m.edge,m.stone,
          m.body,enamel,m.edge,m.body,m.stone,m.edge,m.body,m.edge,m.dark,m.stone,
          m.glass,glint,lens])
    for angle in (.35,.84,1.33,1.82,2.31,2.80):
        m.pipe([point(a,.54*cos(angle),.54*sin(angle)) for a in (.74,1.28)],.038*scale,m.edge,5)
    m.pipe([point(-.98,0,.32),point(-.82,0,.61),point(.32,0,.61),point(.53,0,.47)],.066*scale,m.dark,6)
    m.pipe([point(-.79,0,.61),point(-.28,0,.61)],.105*scale,enamel,8)


def frost_icefall():
    m = Landmark("Layered glacial icefall", "steel", "cyan", "cyan", "navy", masonry=True)
    core = paint("Glacier compressed blue ice", (.031,.125,.211), .19,.38)
    face = paint("Glacier clear fracture", (.061,.24,.37), .22,.28)
    snow = paint("Glacier wind crust", (.30,.43,.53), .03,.72)
    sifted = paint("Glacier drift scallops", (.18,.30,.41), .04,.65)
    rng = Random(418)
    for i,(x,y,rx,ry,height) in enumerate([(-5.1,1.1,3.64,3.1,4.31),(-.93,1.52,3.30,2.97,5.14),
                                         (2.78,1.88,3.43,3.27,6.32),(5.59,2.9,2.78,3.09,7.18),
                                         (-2.87,-1.24,3.08,2.62,3.53),(2.13,-1.21,2.55,2.19,3.27)]):
        count = 10
        outline = [rng.uniform(.84,1.16) for _ in range(count)]
        profile = [(0,.93,-.09),(.18,1.01,-.09),(.48,.94,-.11),(.69,.78,-.16),(.88,.77,-.18),
                   (.94,.71,-.12),(.99,.56,-.05),(1,.32,.02)]
        rings = []
        for j,(level,width,bend) in enumerate(profile):
            ring = []
            for k in range(count):
                a = k*tau/count+.13*i
                skew = outline[k]*width
                crust = max(0.,sin(a-.32))*min(j,5)*.035
                z = (level+crust+(rng.uniform(-.046,.038) if j else 0))*height
                ring.append((x+rx*(cos(a)*skew+bend),y+ry*(sin(a)*skew+.26*level),z))
            rings.append(ring)
        m.s.loft(rings,m.stone,[m.stone,core,face,core,face,sifted,snow])
    for i,(x,y,z,height,w) in enumerate([(-5.6,-1.26,1.85,2.74,.64),(-4.6,-1.42,1.5,2.09,.53),
                                        (.2,-1.91,1.37,2.13,.56),(1.19,-1.99,.94,1.75,.47),
                                        (4.01,-.70,2.20,2.90,.70),(4.92,-.83,2.08,3.36,.62),
                                        (6.03,.19,3.38,3.14,.58)]):
        bend = .28 if i%2 else -.24
        m.s.lathe([(x,y,z,w,w*.84),(x+bend*.31,y-.22,z+.47*height,w*.82,w*.61),
                   (x+bend,y-.31,z+.87*height,w*.63,w*.47),(x+bend+.13,y-.22,z+height,w*.11,w*.09)],
                  core,7,phase=.34*i,bands=[core,face,sifted])
    for x,y,z,rx in [(-6.5,-2.17,.16,1.21),(-3.95,-3.07,.49,.93),(-1.2,-3.11,.20,1.24),
                    (1.1,-3.17,.22,.93),(4.3,-2.88,.10,1.17),(5.8,-2.14,.21,.96)]:
        m.rock((x,y,z),(rx,rx*.72),.53+rx*.46,int((x+7)*78),cap=sifted)
    return m


def frost_calved_shelf():
    m = Landmark("Calved glacier shelf", "steel", "cyan", "cyan", "navy", masonry=True)
    buried = paint("Calved ice in shadow", (.024,.087,.163), .10,.57)
    compressed = paint("Calved ice compression bands", (.061,.202,.305), .15,.37)
    fracture = paint("Calved ice shear faces", (.097,.281,.379), .19,.27)
    rind = paint("Shelf wind-packed frost", (.246,.390,.503), .04,.67)
    snow = paint("Shelf snow cornices", (.468,.580,.651), .01,.86)
    # Three adjoining sections share the lower glacial bed. The higher crowns
    # shear away from each other, leaving a notch seen from across the board.
    outline = [(-1,-.28),(-.79,-.78),(-.27,-1),(.42,-.91),(.87,-.67),
               (1,.08),(.65,.73),(.11,1),(-.61,.84),(-.91,.47)]
    for i,(x,y,w,d,h,skew) in enumerate([(-4.12,.71,2.85,2.95,4.86,-.21),
                                        (-.47,.98,2.70,2.87,7.20,-.12),
                                        (3.31,.52,2.86,2.72,6.20,.22)]):
        rings = []
        ox = (0,-.14,.19)[i]
        for level,spread,drift in [(0,1.05,-.06),(.22,1.04,-.08),(.41,.94,-.09),(.47,.95,-.033),
                                   (.66,.88,0),(.72,.85,.028),(.89,.77,.072),(.98,.74,.112),(1,.49,.138)]:
            ring = []
            for k,(u,v) in enumerate(outline):
                rough = 1+.097*sin(3.18*k+1.72*i)
                bend = ox*level+drift
                height = h*(level+level*(skew*.41*u+.046*sin(k*2.53+.57*i)))
                ring.append((x+w*(spread*u*rough+bend),y+d*(spread*v*rough+.19*level),height))
            rings.append(ring)
        first = len(m.s.faces)
        m.s.loft(rings,buried,[buried,compressed,fracture,compressed,fracture,compressed,rind,snow])
        for band in (1,3,5):
            # Broken darker faces continue downward between the exposed bands.
            for side in ((i+band)%len(outline),(i+band+4)%len(outline)):
                m.s.finishes[first+1+band*len(outline)+side] = m.s.palette.index(buried)

    # Low blocks of ice have tumbled onto the connected toe of the shelf.
    for x,y,rx,ry,h,lean in [(-5.25,-2.09,1.34,1.31,2.64,-.17),(-2.32,-2.28,1.43,1.02,3.35,.23),
                              (.24,-2.40,1.31,1.15,2.62,-.29),(2.60,-2.06,1.47,1.20,3.39,.25),
                              (4.49,-1.66,1.63,1.38,2.06,.13)]:
        rings = []
        contour = [(-1,-.23),(-.54,-.92),(.25,-.82),(.89,-.33),(.88,.42),(.16,.94),(-.71,.66)]
        for height,width in [(0,.9),(.38,1.),(.73,.86),(.93,.71),(1,.42)]:
            rings.append([(x+rx*(width*u+lean*height),y+ry*(width*v-.20*height),
                           h*max(0,height*(1+.11*u-.054*v))) for u,v in contour])
        m.s.loft(rings,buried,[buried,compressed,fracture,rind])

    for x,y,h,w in [(-6.24,-2.16,.91,1.14),(-3.69,-3.02,.77,1.03),(-1.18,-3.31,.82,.94),
                    (1.36,-3.24,.76,1.13),(3.81,-3.10,.83,.88),(5.46,-2.45,.86,1.17)]:
        m.rock((x,y,0),(w,w*.76),h,730+int(15*(x+7)),cap=rind)
    bed = BVHTree.FromPolygons(m.s.vertices,m.s.faces)
    for drift in [[(-6.10,-1.36,.32),(-5.38,-1.45,.66),(-4.52,-1.52,.64),(-3.64,-1.43,.35)],
                  [(.58,-2.12,.33),(1.39,-2.16,.59),(2.29,-2.05,.63),(3.06,-1.98,.38)]]:
        path = []
        for x,y,width in drift:
            surface,_,_,_ = bed.ray_cast((x,y,12),(0,0,-1))
            if surface is None:
                raise ValueError(f"Drift misses the calved ice at {x:.2f}, {y:.2f}")
            path.append((x,y,surface.z-.022,width,.12*width))
        m.s.blade(path,snow,rind)
    # Continue the foot of the shelf below the exposed layers into the slope.
    m.s.vertices[:] = [(x,y,z+4.4*min(1,max(0,z))) for x,y,z in m.s.vertices]
    return m


def frost_ridge():
    m = Landmark("Distant glacial divide", "steel", "titanium", "cyan", "navy", masonry=True)
    snow = paint("Distant snow line", (.37,.49,.60), .02,.84)
    mountains = [(-12,1,4.2,3.4,7.1),(-6.8,0,4.8,3.8,10.2),(-1.8,-.5,4.1,3.3,8.8),
                 (3.5,.2,5.6,4.1,13.3),(9.4,1.3,4.8,3.3,9.9),(13,2.7,3.7,3.15,6.1)]
    for i,(x,y,w,d,h) in enumerate(mountains):
        contour = [(-1,-.24),(-.51,-1),(.14,-.86),(.62,-.59),(1,-.13),(.63,.87),(-.54,.71)]
        tiers = [(0,1,0),(.30,.92,.01),(.61,.51,-.08),(.83,.37,-.15),(1,.07,-.07)]
        m.s.loft([[(x+w*(u*width+shift),y+d*(v*width+.12*height),
                    h*max(0,height+.06*cos(k+i) if height else 0))
                   for k,(u,v) in enumerate(contour)] for height,width,shift in tiers],
                 m.body,[m.body,m.body,snow,snow])
    return m


def frost_core_bridge():
    m = Landmark("Polar core sampling bridge", "steel", "titanium", "amber", "navy")
    grating = paint("Dark polar grating", (.044,.069,.090), .27,.67)
    ceramic = make_material("Weathered sampler enamel", "copper", .30,.61,shade=1)
    cold = paint("Frosted sampling core", (.149,.307,.37), .16,.33)
    # Deck and outriggers share a continuous load path between the two banks.
    for x in (-4.16,4.16):
        for y in (-1.16,1.16):
            m.slab((x,y),.66,.68,0,.31,.23,m.stone,cap=m.body)
            m.pipe([(x,y,.27),(x*.98,y*.91,1.29),(x*.92,y*.85,1.64)],.23,m.body,6)
            m.pipe([(x,y,.31),(x*.85,y*.87,1.36)],.097,m.edge,5)
        m.slab((x,0),.81,1.56,1.16,.39,.31,m.stone,cap=grating)
    m.slab((0,0),4.07,1.36,1.46,.35,.34,m.body,cap=grating)
    for side in (-1,1):
        y = side*1.36
        m.pipe([(-4.49,y,1.37),(4.49,y,1.37)],.079,m.edge,6)
        for x in (-3.85,-2.13,-.72,.72,2.13,3.85):
            m.pipe([(x,y,1.74),(x,y,2.38)],.039,m.edge,5)
        m.pipe([(-4.04,y,2.39),(4.04,y,2.39)],.051,m.body,5)
        for x in (-3.22,3.22):
            m.pipe([(x-.35,y*1.02,1.65),(x+.35,y*1.02,1.65)],.041,m.signal,4)
    for x in (-3.06,-2.57,-2.08,2.08,2.57,3.06):
        m.pipe([(x,-1.09,1.811),(x,1.09,1.811)],.023,m.body,4)
    # The open A-frame exposes the drive head, hose and sample core.
    for y in (-.82,.82):
        for x in (-1.57,1.57):
            m.pipe([(x,y,1.78),(x*.77,y*.87,3.05),(x*.35,y*.72,5.32)],.139,m.edge,6)
        m.pipe([(-1.25,y,3.18),(1.25,y,3.18)],.083,m.body,5)
        m.pipe([(-1.58,y,1.81),(.61,y*.82,4.81)],.062,m.body,5)
    m.slab((0,0),.67,.84,4.95,.52,.21,ceramic,cap=m.body)
    m.slab((.05,0),.34,.48,5.46,.15,.11,m.dark,cap=m.edge)
    for side in (-1,1):
        m.pipe([(-.43,side*.82,5.21),(.43,side*.82,5.21)],.046,m.signal,4)
    m.s.lathe([(0,0,2.12,.32,.34),(0,0,2.29,.39,.41),(0,0,3.01,.43,.45),
               (0,0,3.23,.49,.49),(0,0,3.64,.35,.37),(0,0,3.9,.24,.26)],
              m.dark,10,bands=[m.stone,cold,m.body,ceramic,m.body])
    m.pipe([(0,0,3.84),(0,0,4.98)],.093,m.edge,8)
    m.pipe([(-2.69,.76,2.25),(-2.43,.60,3.01),(-1.20,.25,3.83),
            (-.64,.29,4.86),(-.28,.52,4.89)],.078,m.dark,7)
    m.slab((-2.59,.63),.63,.51,1.80,.65,.20,m.body,cap=ceramic)
    for x in (-2.89,-2.59,-2.29):
        m.pipe([(x,.09,2.28),(x,.09,2.45)],.033,grating,5)
    m.slab((1.97,-.64),.40,.36,1.80,.47,.15,m.stone,cap=m.edge)
    m.pipe([(1.70,-.97,2.08),(2.22,-.97,2.08)],.036,m.signal,4)
    return m


def smelter():
    m = Landmark("Spectral furnace", "graphite", "copper", "amber", "obsidian")
    m.slab((0,0),4.9,3.0,0,.56,.88)
    for x in (-2.8,2.8):
        m.slab((x,0),1.55,2.57,.55,.95,.62)
        m.pipe([(x,-2.48,1.23),(x,-1.42,2.0),(x,-.95,3.56),(x,0,4.45)],.32)
        m.pipe([(x+.21,-2.46,1.23),(x+.21,-1.49,2),(x+.21,-.99,3.57)],.08,m.signal,4)
    m.ring((0,-.07,3.35),1.28,2.78,1.10,m.body,segments=20,lights=True)
    m.ring((0,-1.43,3.35),1.70,1.91,.18,m.edge,segments=16)
    for x in (-3.4,3.4):
        for y in (.24,1.12,1.94):
            m.pipe([(x,y,.82),(x,y,3.52),(x*.90,y,4.12)],.13,m.edge)
    return m


def basalt_basin():
    m = Landmark("Fused basalt", "plum", "bronze", "amber", "obsidian", masonry=True)
    for i in range(15):
        x = (i%5-2)*2.23+(i//5)*.69
        y = (i//5-1)*2.67+(i%3)*.34
        m.rock((x,y,0),(1.43+i%3*.28,1.46),1.42+(.48*y+1.65)**2*.4+(i%4)*.43,12+i)
    for y in (-3.6,-1.55):
        m.pipe([(-6,y,.48),(-3.4,y+.52,.72),(-.6,y-.28,.63),
                (1.45,y+.35,.74),(4.9,y-.60,.58)],.115,m.signal,5)
    return m


def forge_slag_sump():
    m = Landmark("Slag extraction", "graphite", "steel", "amber", "obsidian")
    basalt = paint("Broken basalt benches", (.075,.055,.059), .045,.86)
    crust = paint("Sintered slag crust", (.125,.077,.060), .07,.79)
    scale = paint("Slate fractures", (.10,.076,.084), .06,.83)
    iron = paint("Oxidized extraction iron", (.105,.069,.049), .51,.48)
    ceramic = paint("Refractory chute liner", (.200,.125,.073), .13,.70)
    ember = paint("Slag seam embers", (.53,.086,.016), .03,.75,.68)
    rng = Random(396)
    # A single rock cut has a buried foot, broken terrace and recessed floor.
    count = 15
    rim = [(tau*i/count+.045*sin(i*3.8),rng.uniform(.88,1.10),rng.uniform(-.39,.47))
           for i in range(count)]
    rings = []
    for rx,ry,level,xshift,jag in [(6.65,4.75,0,-.10,0),(6.56,4.58,3.15,-.16,.61),
                                   (5.92,4.27,5.00,-.12,1),(4.24,3.05,5.44,.27,1.2),
                                   (3.79,2.67,4.97,.42,.85),(2.75,1.94,3.91,.51,.26)]:
        rings.append([(xshift+rx*radius*cos(angle),ry*radius*sin(angle),level+jag*height)
                      for angle,radius,height in rim])
    m.s.loft(rings,m.stone,[m.stone,basalt,scale,basalt,crust])
    for i,(x,y,z,rx,ry,h) in enumerate([(-4.89,1.30,3.13,1.41,1.46,2.40),(-3.74,2.99,3.45,1.65,1.24,2.87),
                                         (1.71,3.37,3.53,1.64,1.17,2.75),(3.37,2.82,3.19,1.73,1.57,2.51),
                                         (5.12,.63,3.69,1.50,1.11,1.94),(-3.60,-3.40,3.06,1.63,1.25,2.04)]):
        m.rock((x,y,z),(rx,ry),h,62+i,cap=scale)

    # Chilled crust floats in the bottom, with narrow hot seams between rafts.
    m.s.loft([[(.5+rx*cos(a),ry*sin(a),z) for a,_,_ in rim]
              for rx,ry,z in [(2.84,2.04,3.80),(2.75,1.97,4.06)]],crust,[ember])
    for i,cx in enumerate([-1.23,-.03,1.39,2.20]):
        outline = [(-.78,-.66),(.04,-.92),(.74,-.49),(.91,.21),(.34,.80),(-.48,.68)]
        cy = (.34,-.53,.40,-.48)[i]
        m.s.loft([[(cx+factor*u,cy+.84*factor*v,level+.02*sin(j*2+i))
                   for j,(u,v) in enumerate(outline)] for factor,level in [(1.,4.035),(.94,4.14+i*.025)]],
                 basalt,[crust])

    # A shielded intake hangs between two grouted steel columns.
    for y in (-2.35,2.36):
        m.slab((2.91,y),.73,.52,3.82,1.74,.31,m.stone)
        m.slab((2.91,y),.43,.32,5.33,2.93,.16,m.body)
        for k in (-.28,.28):
            m.pipe([(2.44,y+k,5.50),(1.95,y+k,6.87),(1.75,y+k,7.38)],.087,m.edge,4)
        m.slab((2.52,y),.37,.41,7.93,.26,.13,iron)
    m.slab((2.62,0),.56,2.73,7.77,.39,.21,m.body)
    hood = [(-2.07,1.42,6.40),(-1.84,1.28,6.69),(-.77,.75,7.45),(.36,.68,7.57)]
    for y in (-1,1):
        panels = [[(x,y*r,z) for x,r,z in hood],[(x,y*(r+.13),z+.12) for x,r,z in hood]]
        m.s.loft(panels,iron,[m.edge])
    m.s.loft([[(x,-r,z),(x,r,z),(x,r,z+.15),(x,-r,z+.15)] for x,r,z in hood],
             ceramic,[iron,m.body,m.dark])
    m.pipe([(-2.04,-1.30,6.44),(-2.04,1.30,6.44)],.072,ceramic)
    for y in (-.85,-.43,0,.43,.85):
        m.pipe([(-1.92,y,6.52),(-.52,y*.54,7.44)],.072,m.dark,4)
    m.pipe([(.22,0,7.56),(1.28,0,7.65),(2.40,0,7.95),(3.72,0,7.95),
            (4.36,0,7.73),(4.78,0,7.05),(4.98,0,5.83)],.40,iron,10)
    for x in (2.62,3.61):
        m.pipe([(x-.10,0,7.95),(x+.10,0,7.95)],.48,m.edge,10)
    for y in (-.53,.53):
        m.pipe([(4.68,y,5.24),(4.88,y,6.03),(5.20,y,6.72)],.21,iron,8)
        m.pipe([(5.18,y,6.68),(5.25,y,6.86)],.29,m.edge,8)
        m.pipe([(5.23,y,6.80),(5.27,y,6.90)],.155,m.dark,8)
    for y in (-1.28,1.28):
        m.pipe([(2.01,y,7.93),(2.38,y,7.93)],.044,m.signal,4)
    return m


def bathysphere():
    m = Landmark("Abyssal habitat", "jade", "titanium", "cyan", "navy")
    m.slab((0,0),4.35,3.35,.95,.37,.78)
    for x in (-2.84,2.84):
        for y in (-1.84,1.84):
            m.pipe([(x*1.24,y*1.23,.12),(x,y,1.16),(x*.89,y,1.60)],.29)
            m.slab((x*1.24,y*1.23),.68,.57,0,.24,.28)
    for x,y,r in [(-1.3,-.25,2.18),(1.85,.71,1.65),(-.7,2.0,1.26)]:
        m.pod(x,y,1.27,r,2.78)
        for z in (1.69,2.72):
            m.ring((x,y,z),r*.88,r*1.06,.082,m.edge,segments=12,horizontal=True)
    m.pipe([(-2.8,-.37,2.01),(-4.1,-.37,2.01),(-4.61,-.37,1.50)],.46,m.body,10)
    m.pipe([(-2.3,1.8,3.62),(-2.3,1.8,5.07),(-1.52,1.8,5.07)],.093)
    return m


def reef():
    m = Landmark("Deep reef", "navy", "jade", "cyan", "obsidian", masonry=True)
    frond = make_material("Translucent kelp blades","jade",.08,.49,shade=1)
    for i in range(8):
        x,y = (i%4-1.5)*2.67,(i//4-1)*3.06
        m.rock((x,y,0),(2.1,2.37),3.05+i%3*.65,99+i)
        for j in range(3):
            sx,sy,z = x+(j-1)*.68,y+.18*j,2.1+i%3*.54
            bend = .82+.18*j
            m.s.blade([(sx,sy,z,.12,.05),(sx+.47,sy+.26,z+.79,bend*.45,.11),
                       (sx-.40,sy+.8,z+2.04,bend*.32,.12),(sx-.81,sy+1.19,z+2.82,.04,.034)],
                      frond,m.glass if j==1 else m.body)
    return m


def bathysphere(m, copper, steel):
    """A ribbed observation cupola on the main pressure hull, with twin gas bottles."""
    glass = paint("Bathyal sonar dome", (.018,.141,.184), .36,.17,.13)
    m.s.lathe([(0,0,z,r,r) for z,r in [(3.77,.97),(4.20,1.30),(4.32,1.35),
               (4.39,1.34),(4.43,1.17),(4.51,1.16),(4.56,1.09)]],m.dark,24,
              bands=[steel,m.edge,copper,m.dark,m.signal,copper])
    profile = [(4.54,1.07),(4.86,1.02),(5.16,.85),(5.39,.59),(5.51,.24)]
    m.s.lathe([(0,0,z,r,r) for z,r in profile],glass,24)
    for i in range(8):
        a = i*tau/8
        x,y = cos(a),sin(a)
        m.s.cable([(r*x,r*y,z,.054 if z<5 else .037) for z,r in profile],copper,5)
        # Flanged dogs lock the rear retaining ring to the pressure hull.
        m.pipe([(.92*x,.92*y,4.59),(1.24*x,1.24*y,4.51),(1.28*x,1.28*y,4.26)],.084,m.edge,5)
    m.s.lathe([(0,0,z,r,r) for z,r in [(5.45,.32),(5.54,.34),(5.60,.20),(5.64,.13)]],
              m.dark,12,bands=[copper,steel,m.signal])
    for side in (-1,1):
        y = side*.37
        m.s.cable([(x,y,4.62,r) for x,r in [(1.57,.14),(1.74,.31),(2.73,.31),(2.94,.18)]],steel,10)
        for x in (1.91,2.52):
            m.s.cable([(x-.064,y,4.62,.35),(x+.064,y,4.62,.35)],copper,10)
        m.pipe([(2.90,y,4.62),(3.20,y,4.62),(3.38,y*1.41,4.34),(3.38,y*2.7,3.44)],.087,copper)
        # A pair of floodlights throwing warm light across the gantry.
        x = side*1.43
        m.pipe([(x,-.88,3.88),(x,-1.49,4.05),(x,-1.82,3.89)],.146,steel)
        m.pipe([(x,-1.77,3.93),(x,-1.99,3.80)],.19,m.dark,8)
        m.pipe([(x,-1.98,3.81),(x,-2.05,3.76)],.146,m.signal,8)


def abyss_observatory():
    m = Landmark("Bathyal observatory", "jade", "steel", "amber", "navy")
    glass = paint("Bathyal coated glass", (.035,.18,.23), .32,.21,.09)
    copper = make_material("Bronze hatch seal", "bronze", .57,.39)
    fairing = make_material("Pressure hull fairing", "steel", .41,.53,shade=-1)
    walkway = paint("Bathyal perforated gantry deck", (.066,.090,.103), .32,.65)
    # The hull narrows into pressure bulkheads at both ends.
    sections = [(-4.8,.54,.60),(-4.62,.94,.93),(-3.85,1.55,1.31),(-3.29,1.69,1.40),
                (2.99,1.69,1.40),(3.36,1.55,1.32),(4.27,.94,.93),(4.50,.64,.63)]
    def section(x,width,height):
        return [(x,width*cos(a*tau/16),2.82+height*sin(a*tau/16)) for a in range(16)]
    m.s.loft([section(*row) for row in sections],m.dark,
             [m.dark,m.body,m.edge,m.body,m.edge,m.body,m.dark])
    for x in (-3.09,-1.39,1.39,2.77):
        m.s.loft([section(x-.17,1.70,1.42),section(x-.11,1.77,1.47),
                  section(x+.11,1.77,1.47),section(x+.17,1.70,1.42)],m.dark,[m.dark,m.edge,m.body])
    bathysphere(m,copper,fairing)
    for x in (-2.27,2.05):
        m.slab((x,.16),.56,.76,4.12,.29,.21,fairing)
        for y in (-.11,.14,.39):
            m.pipe([(x-.32,y,4.43),(x+.32,y,4.43)],.029,m.dark,4)

    # A broad convex observation window and two small instrumentation ports.
    for x,z,r,front in [(-.10,2.79,1.06,-1.55),(-2.22,2.82,.51,-1.55),(2.06,2.72,.49,-1.55)]:
        m.ring((x,front-.21,z),r*.79,r,.19,m.edge,segments=12)
        m.ring((x,front-.42,z),r*.75,r*.84,.055,copper,segments=12)
        dome = []
        for radius,offset in [(.80,0),(.71,.18),(.46,.27),(.18,.30)]:
            dome.append([(x+r*radius*cos(a*tau/12),front-.44-r*offset,z+r*radius*sin(a*tau/12))
                         for a in range(12)])
        m.s.loft(dome,glass,[glass]*3)
        for side in (-1,1):
            m.pipe([(x+side*r*.48,front-.44,z+r*.80),(x+side*r*.69,front-.44,z+r*.68)],.033,m.signal,4)

    m.slab((.2,0),5.1,2.96,.74,.45,.75,m.stone,cap=walkway)
    for x in (-3.62,3.35):
        for y in (-2.42,2.42):
            m.slab((x,y),.61,.68,0,.23,.23)
            m.pipe([(x,y,.16),(x*.93,y*.68,1.30),(x*.87,y*.47,1.75)],.24,m.body)
            m.pipe([(x-.51,y,.2),(x+.10,y*.74,1.08)],.093,m.edge,5)
    for y in (-2.41,2.41):
        m.pipe([(-4.2,y,1.29),(4.35,y,1.29)],.135,m.edge)
        for x in (-3.4,-1.7,0,1.7,3.4):
            m.pipe([(x-.34,y-.04,1.36),(x+.34,y-.04,1.36)],.046,m.signal,4)
    for x in (-4.08,-2.89,1.22,2.38,3.65,4.40):
        m.pipe([(x,-2.61,1.10),(x,-2.61,1.60)],.044,fairing,5)
    for left,right in [(-4.08,-2.89),(1.22,4.40)]:
        m.pipe([(left,-2.61,1.61),(right,-2.61,1.61)],.047,m.body,5)
    for x in (-4.02,-3.75,2.74,3.01):
        m.pipe([(x,-2.08,1.207),(x,-1.82,1.207)],.025,copper,4)
    m.pipe([(-3.25,1.28,2.28),(-3.75,2.11,2.04),(-.75,2.10,1.97),(2.79,1.80,2.22)],.21,copper,8)
    m.pipe([(-2.9,1.03,3.66),(-3.27,1.07,4.58),(-3.14,1.1,5.04)],.083,m.body)
    m.pipe([(-3.14,1.1,5.04),(-3.14,1.1,5.31)],.071,m.signal,5)
    return m


def abyss_vent_reef():
    m = Landmark("Hydrothermal outcrop", "navy", "jade", "cyan", "obsidian", masonry=True)
    shell = paint("Sulfide chimney rim", (.185,.132,.070), .16,.69)
    crust = paint("Mineral-rich sulfide wall", (.047,.078,.096), .16,.79)
    mussel = paint("Blue mussel valves", (.042,.113,.152), .20,.39)
    polyp = paint("Cold-water anemone tips", (.205,.119,.092), .06,.55)
    weed = paint("Sea fan membranes", (.045,.171,.157), .06,.65)
    fan_stem = paint("Sea fan branch tips", (.12,.271,.216), .07,.68)
    rng = Random(131)
    for i,(x,y,rx,ry,height) in enumerate([(-3.0,.38,3.3,3.6,2.73),(1.1,1.4,3.55,3.1,3.01),
                                           (3.6,-.6,2.7,2.8,1.87),(-.2,-1.4,2.5,2.75,2.32)]):
        m.rock((x,y,0),(rx,ry),height,711+i,cap=m.body)
    for i,(x,y,z,height,radius) in enumerate([(-1.8,.73,1.3,3.7,.79),(-.75,1.02,1.5,2.74,.52),
                                               (-2.92,.59,1.3,1.94,.55),(1.34,1.92,1.5,2.1,.62),
                                               (2.03,1.54,1.5,3.02,.61),(2.43,2.0,1.5,1.7,.37)]):
        profile = [(0,1.18,0),(.22,.90,.02),(.45,.60,-.04),(.68,.65,-.05),
                   (.93,.43,.015),(1,.58,.035),(.99,.36,.035),(.74,.30,.018)]
        rings = []
        for rise,width,dx in profile:
            ring = []
            for side in range(9):
                a = side*tau/9+i*.47
                tooth = .17*sin(side*3.3+i*.54)+.086*cos(side*2.1-rise)
                lip = (.092*sin(side*2.5+i)+.055*cos(side*3.8))*min(1,rise*1.6)
                r = radius*width*(1+tooth)
                ring.append((x+dx*height+r*cos(a),y-dx*.63+r*.88*sin(a),z+rise*height+lip))
            rings.append(ring)
        m.s.loft(rings,m.stone,[m.body,m.stone,crust,crust,shell,shell,m.dark])
    for x,y,z,size in [(-4.33,-.73,1.65,1.26),(-3.66,-1.60,1.75,1.77),(.37,-1.82,1.67,1.56),
                       (1.62,-1.09,1.98,1.64),(3.69,-1.48,1.34,1.44)]:
        for j in range(5):
            side = (j-2)*.38
            h = size*(1-.135*abs(j-2))
            m.s.blade([(x,y,z,.025,.021),(x+side*.24,y+.12,z+h*.52,.12,.067),
                       (x+side*.69,y-.11,z+h*.86,.19,.06),(x+side,y-.30,z+h,.012,.012)],weed,fan_stem)
            if j%2==0:
                m.pipe([(x+side*.31,y-.01,z+h*.58),(x+side*.67+.20,y-.14,z+h*.86),
                        (x+side*.83+.25,y-.24,z+h*.98)],.024,fan_stem,4)
    for x,y,z in [(-2.85,-1.10,1.6),(-1.57,-1.14,1.82),(.4,-1.93,1.64),(3.38,-1.06,1.34)]:
        for j in range(5):
            cx,cy = x+rng.uniform(-.40,.40),y+rng.uniform(-.32,.32)
            rad = rng.uniform(.105,.19)
            m.s.lathe([(cx,cy,z,rad,rad*.65),(cx+.09,cy,z+.16,rad*.85,rad*.71),
                       (cx+.13,cy,z+.30,rad*.18,rad*.23)],mussel,5,bands=[mussel,polyp if j==0 else mussel])
    tubes = paint("Pale tubeworm sheaths", (.223,.207,.156), .06,.66)
    for i,(x,y,z) in enumerate([(-3.75,-1.11,1.44),(-.86,-1.43,1.94),(2.7,-1.38,1.41)]):
        for j in range(4):
            angle = (i*1.21+j*1.57)
            dx,dy = cos(angle)*.25,sin(angle)*.26
            h = .31+.091*((j*3+i)%5)
            m.pipe([(x+dx*.39,y+dy*.39,z),(x+dx*.84,y+dy*.81,z+h*.61),
                    (x+dx*1.37,y+dy*1.33,z+h)],.035,tubes,4)
            m.pipe([(x+dx*1.15,y+dy*1.12,z+h*.83),(x+dx*1.44,y+dy*1.36,z+h+.074)],.055,polyp,4)
    return m


def abyss_survey_rov():
    m = Landmark("Deepwater survey drone", "steel", "titanium", "amber", "navy")
    enamel = make_material("Safety orange composite", "copper", .23,.44,shade=1)
    lens = paint("Inspection camera glass", (.065,.19,.25), .32,.20,.33)
    m.slab((0,-.08),.99,.73,.43,.37,.28,enamel)
    m.slab((0,.03),.62,.58,.71,.43,.28,m.stone)
    for x in (-1.0,1.0):
        m.pipe([(x,-.93,.11),(x,-.54,.05),(x,.84,.05),(x,.99,.18)],.071,m.body)
        for y in (-.44,.47):
            m.pipe([(x,y,.05),(x*.91,y,.44),(x*.74,y,.73)],.063,m.body)
        sections = [(-.77,.20),(-.69,.30),(-.53,.31),(.43,.26),(.53,.20)]
        m.s.loft([[(x+r*cos(i*tau/10),y,.61+r*sin(i*tau/10)) for i in range(10)] for y,r in sections],
                 m.dark,[m.body,m.edge,m.body,m.dark])
        m.ring((x,.53,.61),.16,.21,.065,m.edge,segments=6)
        m.pipe([(x*.61,-.67,.82),(x*.61,-.91,.82)],.10,m.signal,8)
    m.pipe([(0,-.63,.60),(0,-.96,.58)],.20,m.dark,10)
    m.pipe([(0,-.94,.58),(0,-1.01,.58)],.14,lens,10)
    for y in (-.22,-.03,.16):
        m.pipe([(-.32,y,1.15),(.34,y,1.15)],.035,m.edge,4)
    m.pipe([(-.40,.32,1.07),(-.37,.32,1.30),(.40,.32,1.30),(.43,.32,1.07)],.061,enamel,6)
    m.pipe([(.69,-.49,.51),(.58,-1.04,.40),(.77,-1.27,.22)],.082,m.edge,6)
    for x in (.68,.86):
        m.pipe([(.77,-1.26,.22),(x,-1.39,.20),(x,-1.49,.20)],.037,m.stone,4)
    m.pipe([(.28,.56,.91),(.29,.71,1.28),(.29,.78,1.42)],.04,m.edge,5)
    m.pipe([(.29,.78,1.42),(.30,.85,1.46)],.048,m.signal,5)
    return m


def abyss_rov_berth():
    m = Landmark("Benthic docking berth", "navy", "steel", "amber", "obsidian")
    grate = paint("Benthic wet deck grating", (.044,.075,.096), .35,.55)
    copper = make_material("Berth safety enamel", "copper", .27,.57)
    lamp = paint("Dock approach markers", (.035,.28,.32), .1,.4,.59)
    for x in (-2.78,2.78):
        for y in (-1.63,1.63):
            m.slab((x,y),.68,.73,0,.36,.29,m.stone,cap=m.body)
            m.pipe([(x,y,.34),(x*.93,y*.88,1.34)],.22,m.body,8)
            m.pipe([(x,y,.32),(x*.81,y*.81,1.27)],.11,m.edge,6)
    m.slab((0,0),3.64,2.22,1.18,.39,.47,m.body,cap=grate)
    for side in (-1,1):
        x = side*1.85
        m.slab((x,.14),.30,1.68,1.53,.22,.22,m.edge,cap=copper)
        for y in (-1.35,-.56,.23,1.02):
            m.pipe([(x-.06,y-.15,1.779),(x-.06,y+.15,1.779)],.043,lamp,5)
        # The armored shoulders leave a clear approach for the survey vehicle.
        m.slab((side*2.76,.85),.46,.74,1.54,1.47,.17,m.body,cap=copper)
        m.pipe([(side*2.61,.59,2.43),(side*2.09,.64,3.98),(side*1.46,.61,4.53)],.175,m.edge,8)
        m.pipe([(side*2.85,1.38,2.24),(side*2.21,.78,3.76),(side*1.76,.79,4.12)],.09,m.body,6)
        m.pipe([(side*2.73,-.71,1.60),(side*2.71,-1.69,1.14),(side*3.20,-1.90,.42)],.12,m.stone,7)
    m.slab((0,.68),1.76,.43,4.38,.34,.26,m.body,cap=grate)
    m.pipe([(-1.44,.30,4.56),(-.64,.30,4.56)],.049,lamp,5)
    m.pipe([(.64,.30,4.56),(1.44,.30,4.56)],.049,lamp,5)
    for x in (-.59,0,.59):
        m.slab((x,.79),.21,.40,4.68,.18,.11,m.stone,cap=m.edge)
    return m


def sanctuary_gate():
    m = Landmark("Ancient lens gate", "plum", "lilac", "cyan", "amethyst", masonry=True)
    for x in (-4.13,4.13):
        m.slab((x,0),1.66,2.35,0,.71,.47)
        m.slab((x,0),1.40,1.82,.68,1.15,.48)
        m.slab((x,0),1.21,1.49,1.80,1.46,.37,m.body)
        m.pipe([(x,-1.48,2.12),(x,-1.48,2.98)],.043,m.signal,4)
    m.ring((0,0,2.97),3.79,5.18,1.27,m.body,segments=16,start=.05,span=pi-.1,lights=True)
    m.ring((0,-1.38,2.97),4.80,5.09,.14,m.edge,segments=16,start=.05,span=pi-.1)
    return m


def reliquary():
    m = Landmark("Collimator reliquary", "amethyst", "lilac", "cyan", "plum", masonry=True)
    m.slab((0,0),3.86,2.73,0,.88,.73)
    m.slab((0,0),3.15,2.14,.85,.61,.48,m.body)
    for x in (-2.11,2.11):
        m.slab((x,.26),.77,1.07,1.45,2.98,.24,m.body)
        m.pipe([(x,-.79,2.31),(x,-.79,4.07)],.049,m.signal,4)
    m.ring((0,-.20,3.99),1.63,2.27,.55,m.body,segments=14,lights=True)
    m.ring((0,-.84,3.99),.97,1.28,.13,m.edge,segments=12)
    m.pipe([(0,-.20,2.08),(0,-.20,5.88)],.10,m.edge)
    m.pipe([(-1.8,-.27,4.12),(1.8,-.27,4.12)],.075,m.edge)
    return m


def sanctuary_terrace():
    m = Landmark("Meridian approach", "plum", "amethyst", "cyan", "obsidian", masonry=True)
    tread = paint("Approach worn slate", (.147,.120,.141), .04,.88)
    riser = paint("Approach dark risers", (.065,.049,.069), .03,.87)
    coping = paint("Approach edge stones", (.196,.155,.165), .04,.80)
    bronze = paint("Approach oxidized bronze", (.139,.079,.049), .54,.53)
    first, run, rise = -5.10, .57, .45
    steps = [(first+i*run,1.18+i*rise) for i in range(8)]
    landing = steps[-1][1]

    # The step profile is a closed volume from the rock bed to the upper landing.
    core = [(-6.46,0),(2.35,0),(2.35,landing+.23),(1.18,landing+.23),(1.18,landing-.11)]
    for y,z in reversed(steps):
        core.extend(((y+run,z-.11),(y,z-.11)))
    core.extend(((first,.61),(-6.46,.61)))
    m.s.loft([[(x,y,z) for y,z in core] for x in (-2.13,2.13)],m.stone,[riser])

    for i,(y,z) in enumerate(steps):
        seam = .23*sin(i*2.14)
        for left,right in [(-2.19,seam-.024),(seam+.024,2.19)]:
            center,width = (left+right)/2,(right-left)/2
            plate(m.s,[(width,.302,.10,z-.16),(width,.302,.10,z-.065),
                       (width-.045,.271,.087,z)],riser,[riser,tread],(center,y+run/2))
        if i in (1,4,7):
            for side in (-1,1):
                m.slab((side*2.42,y+.32),.34,.40,z-.60,.83,.13,riser,cap=coping)
                if i!=4:
                    m.slab((side*2.44,y+.25),.23,.28,z+.23,.18,.09,bronze,cap=m.signal)

    curb = [(first,.48),(steps[-1][0]+run,.48)]
    for y,z in reversed(steps):
        curb.extend(((y+run,z+.07),(y,z+.07)))
    for side in (-1,1):
        m.s.loft([[(side*x,y,z) for y,z in curb] for x in (2.13,2.37)],m.body,[coping])

    for left,right in [(-2.13,-.66),(-.62,.91),(.95,2.13)]:
        center,width = (left+right)/2,(right-left)/2
        m.slab((center,-5.79),width,.66,.61,.31,.14,m.body,cap=tread)
        m.slab((center,.31),width,.82,landing-.14,.14,.14,m.body,cap=tread)
        m.slab((center,1.77),width,.54,landing+.16,.19,.14,m.body,cap=tread)
    for side in (-1,1):
        m.slab((side*2.38,-5.74),.27,.66,0,.97,.14,m.stone,cap=coping)
        m.slab((side*2.37,.27),.32,.80,landing-.63,.91,.11,m.body,cap=coping)
        m.slab((side*2.48,1.34),.32,.46,landing-.18,.73,.14,m.stone,cap=coping)
        m.rock((side*2.77,-3.7,0),(.50,.85),.82,385+side,cap=riser)
    return m


def sanctuary_leaf_court():
    m = Landmark("Meridian planting court", "plum", "limestone", "jade", "obsidian", masonry=True)
    soil = paint("Court thyme and earth", (.082,.083,.073), .02,.94)
    bark = paint("Twisted olive bark", (.103,.077,.059), .04,.82)
    stone = paint("Old violet limestone", (.168,.139,.160), .04,.85)
    shade = paint("Ginkgo shaded lamina", (.037,.101,.098), .02,.77)
    blade = paint("Ginkgo sage lamina", (.112,.236,.176), .02,.70)
    tip = paint("Ginkgo pale new growth", (.292,.335,.164), .02,.69)

    # A retaining wall bends around the slope. Stagger the joints between courses
    # and leave the uphill side open so the planted bed runs into the hillside.
    contour = [(-3.7,-.72),(-3.1,-1.80),(-1.6,-2.16),(.12,-1.98),(2.03,-1.36),
               (3.4,-.46),(3.63,.67),(2.52,1.52),(.42,1.96),(-2.44,1.38)]
    m.s.loft([[(x*s,y*s,z+.095*x) for x,y in contour]
              for s,z in ((1.24,-1.30),(1.14,.42),(.98,1.49),(.86,1.84))],soil,[m.stone,stone,soil])
    for row in range(2):
        for i in range(7):
            a = -pi+.41*i+row*.18
            rings = []
            for z,outer,inner in ((.24+.67*row,1.0,.76),(.84+.67*row,1.0,.76),
                                  (.91+.67*row,.975,.78)):
                rings.append([(3.86*r*cos(a+d),2.18*r*sin(a+d),z+.34*r*cos(a+d))
                              for d,r in ((.01,outer),(.21,outer+.025),(.40,outer),
                                          (.40,inner),(.21,inner),(.01,inner))])
            m.s.loft(rings,m.stone,[stone,m.body])

    def fan(origin,angle,size,lift,young):
        # A bifid leaf with a rolled edge, radial pleats and a deep central notch.
        center = Vector(origin)
        forward = Vector((cos(angle),sin(angle),0))
        across = Vector((-sin(angle),cos(angle),0))
        start = len(m.s.vertices)
        m.s.vertices.extend([tuple(center),tuple(center+Vector((0,0,-.045*size)))])
        for j in range(9):
            theta = (j-4)*.26
            reach = size*(.72 if j==4 else 1.-.048*abs(j-4))
            direction = forward*cos(theta)+across*sin(theta)
            for radius,rise in ((.57,.31+lift+.12*(j%2)),(1.,.27+lift*1.52+.085*(j%2))):
                m.s.vertices.append(tuple(center+direction*reach*radius+Vector((0,0,rise*reach))))
        for j in range(8):
            k = start+2+2*j
            m.s.face((start,k,k+2),shade if j%2==0 else blade)
            m.s.face((k,k+1,k+3,k+2),tip if young and j in (1,2,5,6) else blade)
            m.s.face((start+1,k+3,k+1),shade)
        for k in (start+2,start+18):
            m.s.face((start,start+1,k+1,k),shade)

    def tree(x,y,height,turn):
        ground = 1.77+.095*x
        def point(dx,dy,h):
            return (x+dx*height,y+dy*height,ground+h*height)
        m.s.cable([(*point(dx,dy,h),r*height) for dx,dy,h,r in
                   ((0,0,-.03,.12),(.05,-.02,.16,.085),(-.035,.035,.40,.067),
                    (.02,.015,.59,.049),(.125,-.025,.83,.021))],bark,8)
        for i in range(4):
            angle=turn+i*1.63
            m.s.cable([(*point(cos(angle+.22)*d,sin(angle)*d,h),r*height)
                       for d,h,r in ((.028,.105,.061),(.13,.027,.039),(.25,-.012,.013))],bark,5)
        for i in range(5):
            a = turn+i*2.39
            spread = (.30 if i<4 else .10)
            z = .49+.074*i
            end = point(spread*cos(a),spread*sin(a),z+.16)
            m.s.cable([(*point(.015,.01,z-.14),height*.049),
                       (*point(spread*.68*cos(a),spread*.68*sin(a),z-.03),height*.035),
                       (*end,height*.016)],bark,6)
            for j in range(5):
                fan(end,a+j*1.255,height*(.265+.028*((i+j)%3)),.12+.065*((i+j)%2),i>=3)
    tree(-1.18,.37,4.35,.35)
    tree(1.69,.13,2.77,2.2)
    for i,(x,y) in enumerate([(-2.53,-.42),(-.57,-1.05),(.48,.75),(2.29,-.48)]):
        for j in range(5):
            fan((x,y,1.83+.095*x),i+j*tau/5,.46+.11*(j%2),.36,True)
    # Weathered fragments form a low scree below the exposed face; at the
    # uphill end they run under the existing ground, breaking up the silhouette.
    for i,(x,y,r) in enumerate([(-3.43,-1.32,.68),(-2.11,-2.14,.72),
                                 (-1.10,-2.23,.81),(.10,-2.12,.66),(1.08,-1.93,.55),
                                 (2.11,-1.58,.72),(3.45,-.58,.47)]):
        m.rock((x,y,-.09+.095*x),(r,r*.61),.65+.37*r,327+i,cap=stone)
    return m


def sanctuary_collimator():
    m = Landmark("Sanctuary collimator", "navy", "amethyst", "cyan", "plum", masonry=True)
    bronze = paint("Dark engraved bronze", (.23,.107,.060), .61,.38)
    glyph = paint("Etched copper inlay", (.39,.175,.068), .54,.31)
    lens_body = paint("Sanctuary active lens", (.034,.122,.151), .50,.16,.095)
    deep_glass = paint("Smoked edge glass", (.011,.055,.098), .32,.14)
    m.slab((0,0),4.3,2.72,0,.57,.68,m.stone)
    m.slab((0,0),3.81,2.34,.57,.60,.54,m.body)
    m.slab((0,0),3.19,1.90,1.16,.26,.42,m.dark)
    center = 4.09
    # Two tapering, counterweighted buttresses carry the cradles and lens.
    for side in (-1,1):
        for lane in (-.59,.66):
            outlines = [
                [(side*x,lane+y,z) for x,y,z in [(2.10,-.56,1.39),(3.49,-.46,1.39),(3.39,.53,1.39),(2.09,.64,1.39)]],
                [(side*x,lane+y,z) for x,y,z in [(2.53,-.48,2.33),(3.23,-.40,2.33),(3.18,.50,2.33),(2.50,.50,2.33)]],
                [(side*x,lane+y,z) for x,y,z in [(2.30,-.44,4.32),(2.85,-.37,4.32),(2.86,.40,4.32),(2.31,.43,4.32)]],
                [(side*x,lane+y,z) for x,y,z in [(1.97,-.36,5.28),(2.45,-.23,5.28),(2.42,.28,5.28),(1.94,.32,5.28)]]
            ]
            m.s.loft(outlines,m.dark,[m.stone,m.body,m.edge])
        m.pipe([(side*3.13,-1.08,1.65),(side*2.95,-1.06,2.82),(side*2.59,-1.01,4.12)],.063,glyph,5)
        m.pipe([(side*2.70,-1.05,2.04),(side*2.60,-1.032,2.91),(side*2.41,-1.0,4.16)],.042,m.signal,4)
    m.ring((0,.09,center),2.00,2.44,.44,m.body,segments=18,lights=True)
    m.ring((0,-.44,center),1.88,2.07,.17,bronze,segments=20)
    m.ring((0,-.635,center),1.83,1.88,.047,glyph,segments=20)
    radii = [(.33,1.70),(.08,1.86),(-.27,1.90),(-.54,1.80),(-.76,1.43),(-.86,.75),(-.90,.20)]
    face = [[(cos(i*tau/24)*r,y+r*sin(i*tau/24)*.19,center+r*sin(i*tau/24))
             for i in range(24)] for y,r in radii]
    m.s.loft(face,deep_glass,[deep_glass,bronze,deep_glass,lens_body,lens_body,lens_body])
    # The reverse surface was a flat end cap in the campaign view.
    # A second crown and inward-pointing vanes frame a convex rear element.
    halo = paint("Collimator dichroic halo",(.085,.41,.54),.24,.19,.68)
    m.ring((0,.57,center),1.85,2.17,.13,bronze,segments=16)
    m.s.loft([[(r*cos(i*tau/32),d,center+r*sin(i*tau/32)) for i in range(32)]
              for d,r in [(.24,1.76),(.53,1.91),(.69,1.83),(.78,1.71),(.94,1.30),
                          (1.03,.86),(1.08,.42),(1.09,.13)]],
             lens_body,[deep_glass,bronze,halo,lens_body,lens_body,lens_body,lens_body])
    for i in range(12):
        a = i*tau/12
        def talon(angle,r,d):
            return (r*cos(angle),d,center+r*sin(angle))
        m.s.loft([[talon(a+u,r,d) for u,d in [(-w,y),(0,y+.105),(w,y),(0,y-.12)]]
                  for r,w,y in [(2.39,.054,.48),(2.15,.095,.69),(1.83,.078,.85),
                                (1.44 if i%3==0 else 1.65,.006,.96)]],bronze,[bronze,glyph,bronze])
        m.pipe([talon(a+j*.055,2.29,.552) for j in range(2,8)],.026,halo,4)
    for i in range(12):
        a = i*tau/12
        m.pipe([(cos(a)*2.23,-.375,center+sin(a)*2.23),
                (cos(a)*2.32,-.418,center+sin(a)*2.32)],.034,glyph,4)
    for x in (-2.97,2.97):
        m.slab((x,-1.44),.45,.34,1.43,.34,.11,bronze)
        for z in (1.48,1.56,1.64):
            m.pipe([(x-.31,-1.77,z),(x+.32,-1.77,z)],.022,m.dark,4)
    return m


def sanctuary_broken_span():
    m = Landmark("Broken processional span", "plum", "amethyst", "cyan", "obsidian", masonry=True)
    cut = paint("Processional slate scars", (.087,.078,.116), .07,.81)
    for i,(x,y,scale) in enumerate([(-4,.11,1),(-.73,.38,.93),(3.18,.22,.76)]):
        m.rock((x,y,0),(1.93,2.15),2.24*scale,138+i)
        m.slab((x,y),1.18,1.24,1.52*scale,.55,.28,m.body)
        for z in (2.03,2.70,3.36,4.02):
            m.slab((x,y),.79,.90,z*scale,.66*scale,.13,m.body,cap=cut)
        m.slab((x,y),1.01,1.12,4.65*scale,.30,.25,m.edge)
    m.ring((-2.36,.26,4.85),1.32,1.98,.68,m.body,segments=9,start=.02,span=pi-.11)
    m.ring((1.20,.24,4.47),1.45,2.12,.67,m.body,segments=3,start=.12,span=.91)
    m.ring((1.20,.24,4.47),1.45,2.12,.67,m.body,segments=2,start=2.42,span=.68)
    for i in range(4):
        m.rock((3.2+i*.52,.84+i*.38,0),(.91,1.07),1.64+i*.11,180+i)
    return m


def sanctuary_meridian():
    m = Landmark("Ruin of the meridian instrument", "plum", "amethyst", "cyan", "navy", masonry=True)
    trim = make_material("Oxidized meridian copper", "copper", .46,.53,shade=-1)
    carved = paint("Meridian cut stone", (.105,.088,.127), .08,.77)
    dashes = paint("Meridian inlaid indicators", (.045,.24,.32), .26,.38,.63)
    for i,(x,y,w,d,h) in enumerate([(-6.7,.38,3.46,3.6,2.67),(-.80,.58,4.43,4.04,2.72),(4.9,1.16,3.41,4.31,3.34)]):
        m.rock((x,y,0),(w,d),h,871+i,cap=m.body)
        m.slab((x,y-.85),w*.91,d*.70,h-.82,.62,.57,m.body,cap=carved)
    for i,(x,y,z,h) in enumerate([(-6.4,-1.48,1.77,4.35),(-3.02,-1.53,1.74,3.25),(.48,-1.63,1.78,4.41),
                                   (3.42,-1.13,2.38,2.43),(6.46,-.86,2.66,4.12)]):
        m.slab((x,y),.89,.86,z,.58,.30,m.dark)
        for j in range(4):
            cx=x+.10*j*(-1 if i%2 else 1)
            m.slab((cx,y+.046*j*(i%3-1)),.69-j*.064,.73-j*.057,z+.54+j*h/4,h/4-.035,.16,
                   carved,cap=m.body if (i+j)%3 else carved)
            if j%2==0:
                m.pipe([(cx-.31,y-.77+j*.06,z+.82+j*h/4),(cx+.14,y-.77+j*.06,z+.82+j*h/4)],.037,dashes,4)
        m.slab((cx,y),.56,.63,z+.52+h,.30,.21,trim,cap=carved)
    ring_start=len(m.s.vertices)
    m.ring((-1.37,.42,3.68),2.34,3.00,.61,carved,segments=11,start=.35,span=2.43)
    m.ring((-1.37,.33,3.68),2.65,2.89,.76,trim,segments=10,start=.43,span=2.28)
    m.ring((-1.37,.32,3.68),2.18,2.33,.44,m.body,segments=7,start=3.03,span=1.38)
    glass = paint("Meridian fractured filter", (.049,.107,.164), .47,.27)
    for start,end in [(.53,1.23),(1.39,1.78),(2.07,2.55)]:
        for i in range(5):
            a=start+(end-start)*i/5
            b=start+(end-start)*(i+1)/5-.012
            rim=[(-1.37+r*cos(t),y,3.68+r*sin(t)) for t,r,y in [
                (a,1.71,-.21),(b,1.72,-.22),(b,2.30,-.31),(a,2.31,-.33)]]
            m.s.loft([[(x,y+.045,z) for x,y,z in rim],rim],m.body,[glass])
        m.pipe([(-1.37+2.34*cos(t),-.315,3.68+2.34*sin(t)) for t in (start,(start+end)/2,end)],.042,trim,5)
    for angle in (.56,.94,1.32,1.70,2.08,2.46,2.71):
        c,s=cos(angle),sin(angle)
        m.pipe([(-1.37+c*2.48,-.27,3.68+s*2.48),(-1.37+c*2.65,-.30,3.68+s*2.65)],.043,dashes,4)
    m.s.vertices[ring_start:]=[(-1.37+1.33*(x+1.37),y,4.46+1.21*(z-3.68))
                             for x,y,z in m.s.vertices[ring_start:]]
    for i in range(5):
        m.rock((4.8+.58*i,-2.49+.23*i,1.1+i*.10),(.87,.64),1.56,931+i)
    # The outer shelves project over the slope behind the colonnade.
    # Socket both ends into bedrock, keeping the dial at its surveyed height.
    for i,(x,y,rx,ry,top) in enumerate([
        (-6.7,.38,3.54,3.62,1.52),(-4.3,.73,2.38,3.5,1.13),
        (2.14,.36,2.72,3.32,1.45),(4.9,1.16,3.62,4.12,1.92),
        (6.38,-.53,2.24,2.82,1.42),(6.85,2.09,1.63,2.62,.75),
        (4.38,3.67,1.91,2.28,.96)
    ]):
        m.rock((x,y,-6),(rx,ry),6+top,1174+i,cap=carved)
    return m


def amethyst_point(sculpture, base, height, radius, lean, phase, smoky, violet, highlight):
    # Six growth faces, a narrow band around the shoulder and an offset
    # termination. The tilted cross sections remain normal to the growth axis.
    origin = Vector(base)
    axis = Vector((*lean,height))
    spine = axis.normalized()
    side = spine.cross(Vector((0,1,0))).normalized()
    other = spine.cross(side)
    rings = []
    levels = [(0,.68),(.22,.97),(.52,1.0),(.72,.97),(.81,.79)]
    for level,width in levels:
        center = origin+axis*level
        ring = []
        for i in range(6):
            a = phase+i*tau/6
            uneven = 1+.095*sin(i*2.17+phase*3.)
            edge = radius*width*uneven*(cos(a)*side+sin(a)*other)
            if level>=.72:
                # Break the shoulder into alternating rhombohedral planes.
                edge += spine*(.050*height*cos(i*pi+phase*.4))
            ring.append(tuple(center+edge))
        rings.append(ring)
    start = len(sculpture.vertices)
    sculpture.vertices.extend(point for ring in rings for point in ring)
    sculpture.facet_uv[len(sculpture.faces)]=[(.5,0)]*6
    sculpture.face(tuple(reversed(range(start,start+6))),smoky)
    bright_face = int(phase*4)%6
    for band in range(len(rings)-1):
        a,b = start+band*6,start+(band+1)*6
        for i in range(6):
            j = (i+1)%6
            finish = highlight if i==bright_face or (band==3 and (i-bright_face)%2==0) else (
                smoky if band==0 or (i-bright_face)%6==3 else violet)
            low,high=levels[band][0],levels[band+1][0]
            sculpture.facet_uv[len(sculpture.faces)]=[(0,low),(1,low),(1,high),(0,high)]
            sculpture.face((a+i,a+j,b+j,b+i),finish)
    apex = len(sculpture.vertices)
    sculpture.vertices.append(tuple(origin+axis+radius*(.22*side-.12*other)))
    last = start+(len(rings)-1)*6
    for i in range(6):
        sculpture.facet_uv[len(sculpture.faces)]=[(0,levels[-1][0]),(1,levels[-1][0]),(.5,1)]
        sculpture.face((last+i,last+(i+1)%6,apex),highlight if (i-bright_face)%6 in (0,1,5) else violet)


def crystal_seam(fan=False):
    m = Landmark("Amethyst seam", "plum", "amethyst", "lilac", "obsidian", masonry=True)
    m.s.facet_uv = {}
    smoky = paint("Smoky amethyst roots", (.092,.054,.141), .22,.40,.024)
    violet = paint("Amethyst growth faces", (.157,.057,.286), .34,.22,.072)
    facets = paint("Amethyst fracture highlights", (.281,.173,.435), .25,.17,.13)
    m.body = paint("Amethyst seam matrix", (.046,.039,.077), .11,.82)
    m.edge = paint("Amethyst seam broken calcite", (.143,.116,.188), .13,.64)
    if fan:
        banks = [(-2.58,.66,2.18,1.95,2.47),(-.12,.43,2.91,2.28,3.04),
                 (2.35,.86,2.64,2.12,2.46),(4.05,1.33,1.40,1.77,1.78)]
        strands = [(-3.08,.15,2.19,.49,(-1.08,-.24)),(-2.07,.28,3.45,.68,(-1.24,-.43)),
                   (-1.12,.76,4.29,.77,(-.76,.19)),(.02,.42,4.61,.75,(.52,-.46)),
                   (1.18,.46,3.95,.64,(1.39,.27)),(2.34,.73,3.12,.57,(1.26,.47)),
                   (3.9,.83,2.20,.46,(.92,-.39)),(-2.71,-.65,1.40,.31,(-.31,-.66)),
                   (-1.33,-.77,2.21,.41,(-.52,-.82)),(.26,-.91,1.29,.31,(.21,-.43)),
                   (1.48,-.58,2.22,.38,(.75,-.64)),(2.77,.08,1.33,.25,(.48,-.31)),
                   (-.50,1.38,2.53,.44,(.50,.69)),(3.04,1.58,1.74,.31,(.53,.62))]
        crust = [(-3.1,-.56,1.69,.55),(-.87,-.66,2.39,.72),(.93,-.65,2.26,.60),(3.26,-.42,1.73,.69)]
    else:
        banks = [(-3.21,.70,2.55,1.78,2.41),(-.64,.47,2.91,2.07,2.99),
                 (2.10,.78,2.54,2.09,2.62),(4.12,1.12,1.58,1.75,1.86)]
        strands = [(-4.06,.39,1.87,.43,(-1.07,-.24)),(-3.15,.43,2.97,.57,(-.89,-.31)),
                   (-2.14,.47,3.19,.65,(-.51,-.64)),(-.99,.32,3.78,.67,(-.66,-.49)),
                   (.29,.43,3.23,.60,(.60,-.50)),(1.21,.79,2.62,.43,(.65,-.41)),
                   (2.07,.65,2.31,.51,(1.23,-.48)),(3.31,.58,2.08,.47,(1.15,-.54)),
                   (4.13,.86,1.42,.31,(.79,-.42)),(-3.38,-.46,1.26,.30,(-.61,-.42)),
                   (-1.86,-.73,1.58,.34,(-.52,-.78)),(-.38,-.91,1.38,.28,(.07,-.61)),
                   (1.17,-.62,1.62,.35,(.45,-.58)),(2.66,-.21,1.03,.23,(.49,-.30))]
        crust = [(-4.11,.31,1.53,.58),(-2.35,-.13,1.99,.72),(-.29,-.55,2.39,.64),(1.89,-.43,1.78,.67)]
    for i,(x,y,rx,ry,h) in enumerate(banks):
        m.rock((x,y,0),(rx,ry),h,481+i+(21 if fan else 0),cap=m.body)
    if fan:
        # These sloping slate ribs extend the shelf into the deeper basin bed.
        for x,y,width,turn in [(-1.74,.18,2.24,.14),(2.19,.74,2.39,.43)]:
            rings = []
            for level,spread,drift in [(-2.5,.59,-.37),(-1.95,.90,-.20),(-.55,1.,.11),(.86,.77,.27)]:
                ring = []
                for i in range(7):
                    a = turn+i*tau/7
                    rough = 1+.09*cos(i*2.6+turn)
                    ring.append((x+width*(drift+spread*rough*cos(a)),y+1.52*spread*rough*sin(a),level))
                rings.append(ring)
            m.s.loft(rings,m.stone,[m.stone,m.body,m.body])
    for x,y,z,w in crust:
        plate(m.s,[(w,.41,.18,z-.12),(w*1.08,.48,.17,z),(w*.77,.30,.13,z+.16)],
              m.body,[m.body,m.edge],(x,y))

    bed = BVHTree.FromPolygons(m.s.vertices,m.s.faces)
    for i,(x,y,h,r,lean) in enumerate(strands):
        point,_,_,_ = bed.ray_cast((x,y,8),(0,0,-1))
        if point is None:
            raise ValueError(f"Amethyst base leaves its rock bed at {x:.2f}, {y:.2f}")
        amethyst_point(m.s,(x,y,point.z-.29),h,r,lean,.19+.23*i,smoky,violet,facets)
        # Twins nucleate in the same fracture. Lean them away from the long
        # axis so they silhouette against the dark rock, even from above.
        if h>2.1:
            for k in (-1,1):
                a = .55*i+k*1.67
                v = (.73*cos(a),.73*sin(a))
                offset = (.26*lean[0]+v[0]*r,.26*lean[1]+v[1]*r)
                base = (x+offset[0],y+offset[1],point.z+.23*h-.37)
                amethyst_point(m.s,base,h*(.35+.09*sin(i+k)),r*.39,
                               (v[0]+.23*lean[0],v[1]+.23*lean[1]),a,smoky,violet,facets)
    # Fine druses sit directly on the sampled exposed edge of the shelf.
    rng = Random(31 if fan else 84)
    for cx,cy in [(-3.64,-.29),(-1.85,-1.05),(.71,-1.13),(2.72,-.57),(4.1,.20)]:
        for i in range(5):
            a = tau*i/5+cx
            x,y = cx+.36*cos(a),cy+.28*sin(a)
            point,_,_,_ = bed.ray_cast((x,y,8),(0,0,-1))
            if not point:
                continue
            h = rng.uniform(.35,.91)
            amethyst_point(m.s,(x,y,point.z-.21),h,.10+h*.14,
                           (.32*cos(a),.27*sin(a)-.22),a,smoky,violet,facets)
    return m


def crystal_fan():
    return crystal_seam(fan=True)


def grotto_calcite_spring():
    m = Landmark("Travertine spring", "plum", "amethyst", "cyan", "obsidian", masonry=True)
    wet = paint("Wet slate at the spring", (.039,.051,.077), .12,.43)
    calcite = paint("Calcite terraces", (.175,.158,.194), .09,.66)
    mineral = paint("Manganese seams", (.095,.063,.134), .03,.80)
    stream = paint("Grotto falling water", (.034,.138,.182), .19,.22,.05)
    m.rock((-2.15,1.38,0),(3.05,2.11),4.43,841,cap=mineral)
    m.rock((2.07,1.71,0),(2.05,1.94),3.59,872,cap=calcite)
    m.rock((-3.71,.11,.06),(1.57,1.63),2.51,492,cap=wet)
    # Beveled rims keep the shallow pools distinct when seen from above.
    rows = [(0,1.76,4.17,1.34,1.22),(.28,.33,3.04,1.59,1.17),
            (.57,-1.07,1.88,1.73,1.26),(.83,-2.55,.92,1.88,1.22)]
    for i,(x,y,z,rx,ry) in enumerate(rows):
        m.rock((x,y,0),(rx*1.21,ry*1.14),z,345+i,cap=wet)
        profile = [(.90,z-.50),(1.03,z-.20),(1.0,z),(.85,z+.055),(.76,z-.16)]
        start = len(m.s.vertices)
        sides = 10
        for factor,height in profile:
            for side in range(sides):
                a = side*tau/sides
                spread = 1+.07*sin(side*3.5+i)
                m.s.vertices.append((x+rx*cos(a)*factor*spread,y+ry*sin(a)*factor*spread,height+.023*sin(a*3+i)))
        for row,material in enumerate((wet,mineral,calcite,wet)):
            for side in range(sides):
                a = start+row*sides+side
                b = start+row*sides+(side+1)%sides
                m.s.face((a,b,b+sides,a+sides),material)
        surface = start+(len(profile)-1)*sides
        m.s.face(tuple(range(surface,surface+sides)),stream)
        next_z = rows[i+1][2]-.16 if i+1<len(rows) else -.13
        path = [(x,y-ry*.58,z-.10,.37),(x+.07,y-ry*.91,z-.046,.46),
                (x+.14,y-ry*1.09,z-.29,.40),(x+.22,y-ry*1.32,next_z,.48)]
        start = len(m.s.vertices)
        for cx,cy,cz,w in path:
            for j in range(5):
                q = j*.50-1
                m.s.vertices.append((cx+q*w,cy+.061*cos(j*3.1+cz),cz+.030*sin(j*2.1+cy)))
        for row in range(len(path)-1):
            for side in range(4):
                a = start+5*row+side
                m.s.face((a,a+5,a+6,a+1),stream)
    m.s.vertices = [(x,y,z+3.8) for x,y,z in m.s.vertices]
    m.rock((-.25,-.72,0),(3.47,3.44),4.03,968,cap=wet)
    return m


def graving_dock():
    m = Landmark("Orbital graving dock", "navy", "titanium", "amber", "obsidian")
    for y in (-2.18,2.18):
        m.slab((0,y),7.19,1.22,0,.54,.68)
        for x in (-5.5,-1.87,1.87,5.5):
            m.slab((x,y),.94,1.12,.53,.84,.26)
            m.pipe([(x-.56,y-.95,.93),(x+.56,y-.95,.93)],.054,m.signal,4)
    for x in (-5.5,-1.87,1.87,5.5):
        m.pipe([(x,-2.18,1.17),(x,-1.61,3.63),(x,-.90,4.52),
                (x,.90,4.52),(x,1.61,3.63),(x,2.18,1.17)],.34,m.body,8)
        for y in (-1.66,1.66):
            m.pipe([(x-.51,y,2.55),(x+.51,y,2.55)],.19,m.edge)
    for y in (-1.61,1.61):
        m.pipe([(-6.2,y,3.66),(6.2,y,3.66)],.15)
        m.pipe([(-6.2,y,3.80),(6.2,y,3.80)],.035,m.signal,4)
    return m


def shipyard_transfer_dock():
    m = Landmark("Orbital freight terminal", "navy", "titanium", "amber", "obsidian")
    enamel = make_material("Dock ceramic shutters", "steel", .22,.50)
    deck = paint("Dock graphite walkway", (.046,.072,.106), .37,.63)
    warning = make_material("Dock ochre safety inlay", "amber", .12,.58,shade=-1)
    glass = paint("Freight control windows", (.022,.092,.142), .52,.24,.16)
    for y in (-2.22,2.22):
        m.slab((0,y),6.95,1.01,.50,.51,.49,m.stone,cap=m.body)
        m.slab((0,y),6.65,.93,1.01,.21,.39,m.body,cap=deck)
        for x in (-5.5,-3.3,-1.1,1.1,3.3,5.5):
            m.pipe([(x-.23,y-.69,1.225),(x+.23,y-.50,1.225)],.030,warning,4)
        m.pipe([(-6.25,y+.73,1.24),(6.25,y+.73,1.24)],.041,m.edge,4)
        for x in (-5.30,-1.76,1.76,5.30):
            m.slab((x,y),.80,.94,0,.52,.37,m.dark)
            m.pipe([(x-.53,y-.88,.83),(x+.53,y-.88,.83)],.047,m.signal,4)
            m.pipe([(x,0,.22),(x,y*.58,.57),(x+.48,y,1.38)],.23,m.edge,5)
    for x in (-4.84,-1.56,1.72,4.80):
        for side in (-1,1):
            m.pipe([(x-.32,side*2.5,1.20),(x,side*2.31,2.83),
                    (x,side*1.54,3.69),(x,side*.96,3.77)],.25,m.body,6)
            m.slab((x,side*2.08),.47,.43,2.57,.52,.22,m.edge)
            m.pipe([(x-.22,side*2.52,2.72),(x+.22,side*2.52,2.72)],.041,m.signal,4)
        m.pipe([(x,-.97,3.75),(x,.97,3.75)],.20,enamel,6)
    for y in (-1.67,1.67):
        m.pipe([(-5.03,y,3.54),(4.88,y,3.54)],.135,m.edge)
        m.pipe([(-4.72,y,3.66),(4.56,y,3.66)],.033,m.signal,4)
    m.slab((-4.83,.71),1.44,1.02,3.76,.20,.21,m.body)
    m.slab((-4.83,.71),1.18,.77,3.96,.77,.26,enamel)
    m.slab((-4.83,-.087),.93,.083,4.22,.33,.069,glass)
    m.slab((-4.74,.77),1.21,.87,4.69,.18,.24,m.edge,cap=enamel)
    m.pipe([(-4.60,1.26,4.82),(-4.53,1.26,5.61),(-4.03,1.26,5.96)],.060)
    m.pipe([(-4.05,1.26,5.94),(-3.91,1.26,6.04)],.075,m.signal,6)
    for x in (-2.8,-.88,1.16,3.43):
        m.slab((x,1.95),.66,.57,1.23,.66,.20,enamel,cap=m.body)
        m.pipe([(x-.32,1.34,1.56),(x+.32,1.34,1.56)],.036,m.signal,4)
    return m


def shipyard_cargo_tug():
    m = Landmark("Orbital cargo tug", "navy", "titanium", "amber", "obsidian")
    glass = paint("Tug cockpit canopy", (.022,.117,.176), .49,.21,.10)
    drive = paint("Tug ion thrusters", (.044,.35,.54), .22,.24,1.9)
    enamel = paint("Tug safety enamel", (.38,.178,.058), .32,.49)
    ceramic = paint("Tug slate thermal panels", (.091,.147,.184), .24,.59)
    profile = [(1.35,.61,.24),(1.06,.92,.43),(.34,.97,.49),(-.68,.83,.51),(-1.22,.59,.35),(-1.45,.43,.21)]
    m.s.loft([[(w*cos(tau*i/8+.39),y,.64+h*sin(tau*i/8+.39)) for i in range(8)]
              for y,w,h in profile],m.dark,[m.body,ceramic,m.body,m.body,m.dark])
    cabin = [(.54,.30,1.13),(.26,.49,1.39),(-.49,.48,1.42),(-.98,.34,1.19)]
    m.s.loft([[(-w,y,1.03),(w,y,1.03),(w*.87,y,h),(-w*.87,y,h)] for y,w,h in cabin],
             m.body,[m.body,glass,m.body])
    for x in (-.29,0,.29):
        m.pipe([(x,-.98,1.19),(x*1.32,-.49,1.427),(x*1.33,.26,1.397)],.023,m.edge,4)
    for side in (-1,1):
        x=side*1.05
        # Two forward grapples give the workboat a split silhouette.
        m.s.blade([(x*.82,.51,.53,.22,.14),(x*1.12,-.53,.56,.25,.18),
                   (x*1.06,-1.38,.48,.18,.14),(x*.82,-2.02,.40,.11,.10),
                   (x*.60,-2.14,.41,.067,.079)],ceramic,m.dark)
        m.pipe([(x*1.08,-1.23,.61),(x*.83,-1.94,.51),(x*.61,-2.09,.48)],.049,enamel,5)
        m.pipe([(x*.84,-1.76,.50),(x*.72,-1.97,.45)],.031,m.signal,4)
        m.s.loft([[(x+r*cos(tau*i/8),y,.41+r*sin(tau*i/8)) for i in range(8)]
                  for y,r in ((.35,.23),(.57,.33),(1.18,.33),(1.38,.26),(1.60,.25),
                              (1.63,.17),(1.53,.154))],
                 drive,[m.body,ceramic,enamel,m.body,m.dark,m.dark])
        m.pipe([(x,1.51,.41),(x,1.55,.41)],.13,drive,8)
        m.pipe([(x*.86,.33,.76),(x*.98,.14,.98),(x*.87,.89,1.02)],.078,m.edge,5)
        for y in (.62,.84,1.06):
            m.pipe([(x*.88,y,.768),(x*1.09,y,.793)],.027,m.dark,4)
        m.slab((x*.53,-.78),.16,.42,0,.17,.10,m.dark)
    return m


def forge_furnace_bank():
    m = Landmark("Spectral foundry hearth", "graphite", "steel", "amber", "obsidian")
    enamel = make_material("Heat resistant ceramic", "bronze", .28,.57,shade=-1)
    fire = paint("Furnace refractory throat", (.66,.176,.025), .06,.64,.92)
    dark_steel = paint("Hearth blued steel", (.049,.055,.065), .52,.63)
    grate = paint("Hearth perforated apron", (.082,.083,.086), .32,.72)
    m.slab((0,0),5.80,3.31,0,.42,.72,m.stone,cap=grate)
    for x in (-3.55,3.55):
        for y in (-2.56,2.32):
            m.slab((x,y),.91,.59,.38,.62,.29,m.dark)
            m.pipe([(x,y,.79),(x*.94,y*.96,2.48),(x*.67,y*.74,4.67)],.31,m.body,6)
    shell = [(-1.80,1.25),(-1.68,1.98),(-.86,2.18),(1.02,2.18),(1.45,1.83),(1.83,1.29)]
    m.s.loft([[(r*cos(i*tau/16),y,3.01+r*sin(i*tau/16)) for i in range(16)] for y,r in shell],
             m.dark,[dark_steel,m.body,m.stone,m.body,dark_steel])
    m.ring((0,-1.86,3.01),.92,1.63,.22,m.edge,segments=12)
    # Refractory arch around a recessed, incandescent opening with a flat sill.
    brick = paint("Hearth scorched firebrick", (.31,.124,.046), .08,.87)
    mouth = [(-.82,-.60),(.82,-.60),(.88,-.08),(.81,.37),(.56,.73),
             (.24,.90),(-.24,.90),(-.56,.73),(-.81,.37),(-.88,-.08)]
    throat = [[(x*scale,y,3.01+z*scale) for x,z in mouth]
              for y,scale in ((-1.84,1.20),(-2.21,1.29),(-2.29,1.21),
                              (-2.29,.94),(-1.91,.73),(-1.85,.70))]
    m.s.loft(throat,dark_steel,[dark_steel,m.edge,brick,enamel,fire])
    # Charred grate fingers rise from the sill in front of the incandescent bed.
    for x, height in ((-.45,.26),(-.21,.38),(.07,.31),(.36,.43)):
        m.s.cable([(x,-2.16,2.52,.083),(x,-2.06,2.78,.075),
                   (x+.025,-1.98,2.78+height,.046)],dark_steel,5)
    for a in (34,62,90,118,146):
        angle = a*pi/180
        m.pipe([(.90*cos(angle),-2.295,3.01+.92*sin(angle)),
                (1.11*cos(angle),-2.295,3.01+1.08*sin(angle))],.031,dark_steel,4)
    # Overlapping heat shields follow the barrel rather than clipping through it.
    for angle in (30,60,90,120,150):
        middle = angle*pi/180
        angles = [middle+offset*pi/180 for offset in (-14,0,14)]
        profiles = []
        for y,r in ((-1.31,2.13),(-.84,2.25),(.82,2.25),(1.32,2.03)):
            profiles.append([(r*cos(a),y,3.01+r*sin(a)) for a in angles]
                            + [((r-.10)*cos(a),y,3.01+(r-.10)*sin(a)) for a in reversed(angles)])
        m.s.loft(profiles,dark_steel,[m.edge,brick if angle in (60,120) else enamel,dark_steel])
    # The V-shaped runner carries a hot seam from the hearth down to the apron.
    trough = []
    for y,z,width in ((-1.97,2.52,.62),(-2.51,2.39,.69),(-3.17,1.79,.44)):
        trough.append([(x*width,y,z+h) for x,h in
                       ((-1,.17),(-.75,.18),(-.43,0),(.43,0),(.75,.18),(1,.17),(.69,-.17),(-.69,-.17))])
    m.s.loft(trough,enamel,[brick,enamel])
    m.pipe([(0,-2.01,2.54),(0,-2.51,2.43),(0,-3.18,1.83)],.103,fire,7)
    for i in range(8):
        a = tau*i/8
        x,z = 1.38*cos(a),3.01+1.38*sin(a)
        m.pipe([(x,-2.10,z),(x,-2.18,z)],.091,enamel,6)
    for x in (-1.29,1.29):
        m.pipe([(x,-1.48,1.55),(x*1.52,-1.99,1.19),(x*2.13,-2.43,.94)],.19,m.edge)
    for x in (-3.64,3.64):
        m.s.lathe([(x,.67,.55,.77,.78),(x,.67,.79,.89,.85),(x,.67,2.16,.77,.76),
                   (x,.67,2.57,.64,.63),(x,.67,4.39,.57,.56),(x,.67,4.64,.73,.70),
                   (x,.67,4.87,.62,.61),(x,.67,4.82,.45,.44),(x,.64,4.33,.42,.40)],
                  m.stone,11,bands=[m.edge,m.body,enamel,m.body,m.edge,m.body,enamel,m.dark])
        m.pipe([(x,.24,3.60),(x,-.84,3.64),(x*.76,-1.52,4.20),(x*.47,-1.25,4.24)],.20,m.body)
    for y in (-2.78,2.73):
        m.pipe([(-5.02,y,.78),(4.98,y,.78)],.089,enamel)
        for x in (-4.4,-2.2,2.13,4.4):
            m.pipe([(x-.35,y-.04,.87),(x+.35,y-.04,.87)],.044,m.signal,4)
    return m


def ladle_drive(m, cx, axle, oxide, mould):
    """Spoked reduction wheel at the pouring pivot and an induction collar downstream."""
    winding = paint("Foundry induction winding",(.89,.17,.024),.34,.32,.78)
    # Keep the bore open. A turned dovetail carries an inset hot copper rim.
    for side in (-1,1):
        y = side*2.25
        for i in range(8):
            a = tau*i/8
            def radial(r,angle=a):
                return (cx+r*cos(angle),y,axle+r*sin(angle))
            m.pipe([radial(.23),radial(.76,a+.22)],.078,m.edge,5)
            m.pipe([radial(.82,a+.02),radial(.82,a+.38),radial(.82,a+.76)],.121,oxide,6)
            m.pipe([radial(.71,a+.08),radial(.71,a+.38),radial(.71,a+.71)],.034,winding,4)
        m.s.cable([(cx,side*d,axle,r) for d,r in [(2.02,.18),(2.17,.33),(2.34,.34),(2.46,.21)]],mould,12)
        m.pipe([(cx,side*2.45,axle),(cx,side*2.50,axle)],.16,m.edge,8)
    # The arches cover only the transition between the last hot mould
    # and the cooled billet, keeping the pour and all five pans visible.
    for x in (.46,.74,1.02,1.30):
        for side in (-1,1):
            y = side*1.72
            m.pipe([(x,y,2.41),(x,y,3.58),(x,side*1.39,4.07)],.124,mould,6)
        path = [(x,1.54*cos(a),3.49+1.35*sin(a)) for a in (pi*i/12 for i in range(13))]
        m.pipe(path,.087,winding if x in (.74,1.02) else oxide,6)
    for side in (-1,1):
        y = side*1.87
        m.pipe([(-1.49,y,2.52),(-1.49,y,2.83),(-1.24,y,3.10),
                (.75,y,3.10),(.75,side*1.68,3.61)],.105,oxide,8)
        for x in (-1.10,-.53,.04):
            m.pipe([(x,y,3.1),(x+.10,y,3.1)],.145,m.edge,8)


def forge_casting_line():
    m = Landmark("Lava foundry ingot line", "graphite", "steel", "amber", "obsidian")
    hot = paint("Foundry flowing metal", (.56,.113,.014), .07,.42,.69)
    lining = make_material("Casting slag liner", "bronze", .16,.72,shade=-2)
    mould = paint("Cast iron moulds", (.050,.044,.044), .45,.62)
    for x in (-3.10,0,3.10):
        m.slab((x,0),1.34,2.14,0,.41,.43,m.stone,cap=m.body)
        for y in (-1.60,1.60):
            m.pipe([(x,y,.28),(x+.19,y*.76,1.52),(x-.38,y*.90,2.18)],.20,m.body,6)
    for y in (-1.81,1.81):
        m.slab((0,y),5.32,.39,2.01,.42,.28,m.body)
        m.pipe([(-4.99,y,2.48),(4.90,y,2.48)],.103,m.edge,5)
    for i,x in enumerate((-3.96,-2.02,-.08,1.86,3.8)):
        low = .50+.12*i
        m.slab((x,0),.86,1.33,2.21,.47+low,.29,m.stone)
        m.slab((x,0),.77,1.23,2.68+low,.20,.32,lining,cap=mould)
        upper = 2.94+low
        frame = [(.78,1.23,.31,upper-.13),(.76,1.20,.31,upper),
                 (.60,.97,.23,upper),(.53,.88,.20,upper-.21)]
        start = len(m.s.vertices)
        for wx,wy,cut,z in frame:
            m.s.vertices.extend((x+dx,dy,z) for dx,dy in clipped_rectangle(wx,wy,cut))
        for row,material in enumerate((mould,m.edge,lining)):
            for segment in range(8):
                a = start+row*8+segment
                b = start+row*8+(segment+1)%8
                m.s.face((a,b,b+8,a+8),material)
        if i<3:
            # Fill each recessed pan just below its rim, with the actual hot material on top.
            m.slab((x,0),.593,.957,upper-.13,.083,.20,hot,cap=hot)
        for y in (-1.22,1.22):
            m.pipe([(x-.50,y,2.92+low),(x+.50,y,2.92+low)],.061,m.edge,5)
        # Flared steel shoes locate the moulds on the stepped feed line.
        # Each pair has a black retaining pin below the refractory lip.
        for side in (-1,1):
            def lug(dx,dy,z):
                return (x+dx,side*dy,z)
            for dx in (-.43,.43):
                m.s.loft([[lug(dx+u*w,y,z) for u,y in [(-1,1.19),(1,1.19),(1,d),(-1,d)]]
                         for z,d,w in [(2.36,1.54,.166),(upper-.51,1.42,.119),
                                       (upper-.12,1.32,.08)]],mould,[mould,lining])
            m.pipe([lug(-.56,1.39,upper-.40),lug(.56,1.39,upper-.40)],.076,m.edge,6)
            if i<3:
                # The bent cooling return keys into the side manifold. Round
                # both elbows to keep the tube frame clear of a right angle.
                m.pipe([lug(-.37,1.55,2.42),lug(-.31,1.41,upper-.38),
                        lug(-.19,1.41,upper-.29),lug(.19,1.41,upper-.29),
                        lug(.31,1.41,upper-.38),lug(.37,1.55,2.42)],.046,m.edge,5)
    for y in (-2.27,2.27):
        for x in (-4.57,-1.54,1.47,4.56):
            m.pipe([(x,y,2.19),(x,y,3.29)],.041,m.edge,5)
        m.pipe([(-4.65,y,3.31),(4.61,y,3.31)],.052,m.edge,5)
    # A tilting ladle pours into the second mould. The shell turns back
    # inside its lip so both the refractory lining and the melt read from above.
    oxide = paint("Ladle oxidised steel", (.136,.065,.044), .52,.61)
    brick = paint("Ladle fired refractory", (.38,.168,.075), .08,.81)
    heat = paint("Ladle pouring stream", (.95,.32,.034), .08,.31,1.06)
    cx, axle = -4.22, 4.77
    ladle_drive(m,cx,axle,oxide,mould)
    rings = []
    for radius, height, beak in ((.61,-.87,0),(.72,-.70,0),(.90,-.43,0),
                                (.94,-.35,0),(.95,-.24,0),(1.04,.54,.23),
                                (1.07,.69,.49),(.91,.67,.54),(.64,-.52,0)):
        ring = []
        for i in range(16):
            a = tau*i/16
            x = radius*cos(a) + beak*max(0,cos(a))**12
            ring.append((cx+x,radius*sin(a),axle+height-.44*x))
        rings.append(ring)
    m.s.loft(rings,mould,[oxide,mould,m.edge,mould,oxide,m.edge,brick,brick])
    # The free liquid surface stays horizontal as the crucible tips.
    pool = []
    for rim, foot in zip(rings[-2],rings[-1]):
        t = (axle-foot[2])/(rim[2]-foot[2])
        pool.append((foot[0]+t*(rim[0]-foot[0]),foot[1]+t*(rim[1]-foot[1]),axle))
    pool[0] = (-2.67,0,4.77)
    m.s.loft([[(x,y,z-.045) for x,y,z in pool],pool],hot,[hot])
    m.pipe([(-2.70,0,4.78),(-2.55,0,4.72),(-2.44,0,4.48),
            (-2.38,0,4.08),(-2.35,0,3.47)],.095,heat,7)
    for side in (-1,1):
        y = side*1.80
        # A triangular cheek and two bearing collars transfer the load to the rail.
        m.s.loft([[(cx-.69,y-.20,2.44),(cx+.63,y-.20,2.44),(cx+.23,y-.20,4.81),(cx-.25,y-.20,4.89)],
                  [(cx-.69,y+.20,2.44),(cx+.63,y+.20,2.44),(cx+.23,y+.20,4.81),(cx-.25,y+.20,4.89)]],
                 m.body,[oxide])
        m.pipe([(cx,side*.77,axle),(cx,side*2.08,axle)],.24,m.edge,10)
        m.pipe([(cx,side*1.58,axle),(cx,side*2.02,axle)],.38,mould,12)
        m.pipe([(cx,side*2.01,axle),(cx,side*2.13,axle)],.26,lining,10)
    # A cooled casting has shrunk back from the wall of the final mould.
    plate(m.s,[(.45,.76,.14,3.70),(.53,.87,.19,3.82),(.47,.80,.20,3.92)],
          oxide,[lining,mould],(3.8,0))
    return m


def forge_tapping_furnace():
    """Same local origin as the spillway. The tap runs downhill into its gate."""
    m = Landmark("Tapping furnace", "navy", "steel", "amber", "obsidian")
    oxide = paint("Kiln iron oxide", (.235,.085,.042), .47,.51)
    hot = paint("Tapping race", (.94,.184,.011), .11,.41,1.4)
    brick = paint("Kiln brick lining", (.128,.076,.073), .07,.84)
    # Two lintels carry the race over the gap between the gate and the hearth.
    m.slab((0,3.54),1.48,2.38,6.20,.62,.22,m.dark,cap=brick)
    for sign in (-1,1):
        x = sign*1.14
        m.slab((x,3.54),.31,2.32,6.72,.72,.10,brick,cap=oxide)
        m.pipe([(x,5.92,3.9),(x,3.31,6.35)],.24,m.body,6)
        for y in (2.24,3.84,5.27):
            m.slab((x,y),.39,.11,6.06,1.48,.08,m.body)
    m.s.loft([[(x,y,h+dz) for x,dz in [(-.84,-.35),(.84,-.35),(.84,0),(-.84,0)]]
              for y,h in [(1.13,6.93),(3.36,7.01),(5.85,7.17)]],hot)

    m.slab((0,7.56),3.12,2.24,0,4.76,.68,m.stone,cap=brick)
    m.slab((0,7.56),2.82,2.14,4.67,4.71,.56,m.body)
    m.slab((0,7.56),3.09,2.36,9.30,.54,.66,m.dark)
    m.slab((0,5.32),1.05,.18,6.94,1.19,.13,hot)
    m.slab((0,5.14),1.39,.36,8.04,.35,.15,oxide)
    for sign in (-1,1):
        for x in (1.35,2.30):
            m.slab((sign*x,5.32),.18,.27,4.29,5.23,.12,m.body,cap=oxide)
        for h in (6.16,7.76,8.31):
            m.pipe([(sign*1.56,5.36,h),(sign*2.08,5.36,h)],.068,m.signal)
        m.pipe([(sign*2.66,6.11,4.14),(sign*3.13,6.11,5.10),(sign*3.13,6.11,8.52),
                (sign*2.71,6.11,9.16)],.26,oxide,8)

    # Recessed flue mouths, a pair of steel hoops and an exposed lower firebox.
    for x,y,height,r in [(-1.04,7.94,15.72,1.21),(1.34,7.08,13.43,.88)]:
        profile = [(9.62,1.13),(10.23,1.13),(10.49,.95),(10.78,.92),(10.9,.94),
                   (height-.91,.69),(height-.80,.76),(height-.54,.76),
                   (height-.41,.68),(height,.68),(height,.47),(height-.64,.47)]
        m.s.lathe([(x,y,z,r*w,r*w) for z,w in profile],m.dark,14,
                  bands=[m.body,oxide,m.dark,m.signal,m.body,m.edge,oxide,m.dark,m.body,m.edge,m.stone])
        for i in range(8):
            a = i*tau/8
            m.pipe([(x+r*w*cos(a),y+r*w*sin(a),z) for w,z in ((.93,10.76),(.69,height-.88))],
                   .083,m.edge,5)
        m.s.lathe([(x,y,height-.58,r*.46,r*.46),(x,y,height-.51,r*.46,r*.46)],hot,12)
    return m


def forge_spillway():
    m = Landmark("Foundry spillway", "graphite", "steel", "amber", "obsidian")
    refractory = paint("Firebrick under the gate", (.141,.077,.056), .04,.85)
    basalt = paint("Cinder-black basalt", (.057,.053,.069), .04,.91)
    ash = paint("Ash on fractured ledges", (.091,.081,.083), .03,.87)
    copper = make_material("Blackened spillway copper", "copper", .36,.66,shade=-2)
    hot = paint("Spillway molten glass", (.81,.104,.009), .09,.48,1.18)
    # Stone bases and tapered piers carry the gate above the open channel.
    for side in (-1,1):
        x = side*2.68
        m.rock((x, .79, 0),(3.07,3.22),3.64,284+side,cap=ash)
        m.rock((x*1.61,1.63,.11),(1.96,2.40),4.08,306+side,cap=basalt)
        m.slab((x,.62),1.14,1.65,1.08,1.58,.39,m.stone,cap=basalt)
        tower = [(x,.45,.0,1.07,.89),(x,.42,2.40,1.06,.86),(x*.87,.55,6.7,.72,.71),
                 (x*.88,.55,7.90,.69,.68),(x*.90,.57,8.10,.62,.62)]
        m.s.lathe(tower,m.dark,8,bands=[m.stone,m.body,m.edge,m.body],phase=tau/16)
        m.pipe([(x*1.15,1.76,2.22),(x*1.14,1.86,5.11),(x*.89,.87,7.63)],.27,m.body,8)
        m.pipe([(x,-.52,2.93),(x*.86,-.43,6.93),(x*.81,-.52,7.37)],.106,copper)
        for z in (4.04,6.68,7.24):
            m.slab((x*.91,-.49),.46,.22,z,.22,.08,m.stone,cap=copper)
        for z in (6.95,7.43):
            m.pipe([(x*.83,-.75,z),(x*.96,-.76,z+.02)],.044,m.signal,4)
    m.slab((0,.53),3.69,1.30,7.86,.58,.40,m.body,cap=ash)
    m.slab((0,.33),2.27,1.38,6.38,.52,.31,m.dark,cap=refractory)
    for x in (-2.64,-1.36,0,1.36,2.64):
        m.slab((x,.34),.54,.93,8.32,.17,.18,m.stone,cap=m.body)
    for x in (-3.22,-1.57,1.57,3.22):
        m.pipe([(x,-.67,8.41),(x,-.67,8.91)],.047,m.edge,5)
    m.pipe([(-3.22,-.67,8.91),(3.22,-.67,8.91)],.057,m.edge,5)
    for x in (-1.78,1.78):
        m.pipe([(x,-.12,7.96),(x,.08,8.64),(x,.05,9.06),(x,.76,9.06),(x,1.08,8.81)],.155,copper,8)
        m.s.lathe([(x,1.00,8.29,.49,.39),(x,1.00,8.44,.56,.46),(x,1.00,8.61,.51,.42),
                   (x,1.00,8.96,.43,.39),(x,1.00,9.08,.39,.36)],m.stone,10,bands=[m.edge,m.body,m.stone,m.edge])
    for x in (-1.55,-1.18,1.18,1.55):
        m.pipe([(x,-.79,6.63),(x,-1.0,7.82)],.126,refractory,5)
    m.pipe([(-2.92,-.85,7.80),(0,-1.14,7.80),(2.92,-.85,7.80)],.081,copper,6)
    # A continuous sheet bends over the lip and widens where it hits the channel.
    section = [(1.43,6.92,.68),(.12,6.90,.78),(-1.13,6.79,.78),(-1.45,6.48,.71),
               (-1.66,5.70,.61),(-1.90,3.67,.53),(-2.34,1.37,.64),(-2.96,.34,.93),(-4.41,.23,1.55)]
    start = len(m.s.vertices)
    for y,z,width in section:
        for i in range(6):
            t = -1+i*.4
            m.s.vertices.append((t*width+.09*sin(y*1.2),y+.11*sin(i*2.1+y),z+.076*cos(i*1.7+y)))
    for row in range(len(section)-1):
        for i in range(5):
            a = start+row*6+i
            m.s.face((a,a+6,a+7,a+1),hot)
    return m


def grotto_pump_causeway():
    m = Landmark("Grotto intake gallery", "navy", "titanium", "cyan", "obsidian")
    for x in (-3.7,-1.37,1.12,3.54):
        m.slab((x,0),.60,1.22,0,.43,.31,m.stone)
        m.slab((x,0),.48,.77,.42,.97,.22,m.body)
        m.pipe([(x,.79,.36),(x+.52,.52,1.60)],.108,m.edge,5)
    m.slab((0,0),4.74,1.34,1.47,.37,.44,m.body)
    for y in (-1.27,1.27):
        for x in (-4.09,-2.11,0,2.11,4.09):
            m.pipe([(x,y,1.79),(x,y,2.58)],.042,m.edge,5)
        m.pipe([(-4.19,y,2.60),(4.19,y,2.60)],.043,m.edge,5)
    for x in (-3.27,0,3.19):
        m.pipe([(x,-1.26,1.67),(x+.55,-1.26,1.67)],.037,m.signal,4)
    m.slab((-2.42,.33),1.05,.81,1.84,.38,.29,m.stone)
    m.ring((-2.42,-.03,2.83),.28,.75,.23,m.edge,segments=10,lights=True)
    m.pipe([(-2.42,.25,2.81),(-1.63,.71,2.82),(1.17,.71,2.82),(1.43,.71,2.18)],.145,m.body)
    m.pipe([(-2.45,-.28,2.81),(-2.45,-1.67,2.81),(-2.41,-1.97,1.79),(-2.41,-1.97,.61)],.12,m.body)
    lifting = 4.12
    m.s.vertices = [(x,y,z+lifting) for x,y,z in m.s.vertices]
    for x in (-3.7,-1.37,1.12,3.54):
        m.s.lathe([(x,0,0,.77,.80),(x,0,.69,.63,.66),(x,0,lifting-.45,.40,.62),
                   (x,0,lifting+.12,.47,.71)],m.stone,8,bands=[m.edge,m.body,m.stone],phase=tau/16)
        m.pipe([(x,-.59,1.22),(x,-.76,lifting+.28)],.09,m.edge,5)
    for a,b in [(-3.7,-1.37),(-1.37,1.12),(1.12,3.54)]:
        m.pipe([(a,-.43,1.32),((a+b)*.50,-.43,2.30),(b,-.43,3.28)],.079,m.edge,5)
        m.pipe([(a,-.41,3.28),(b,-.41,1.32)],.079,m.body,5)
    m.pipe([(-2.41,-1.97,lifting+.73),(-2.41,-1.97,4.10),(-1.38,-2.12,3.76),
            (-1.05,-2.12,3.48)],.154,m.body,8)
    for z in (4.15,4.56):
        m.pipe([(-2.41,-1.98,z),(-2.41,-1.98,z+.24)],.218,m.edge,8)
    return m


def support_frame(materials, masonry):
    m = Landmark(*materials, masonry=masonry)
    m.slab((0,0),9.59,9.59,4.68,.49,.77,m.body)
    m.slab((0,0),8.91,8.91,3.76,.99,.77,m.stone)
    for angle in (0,pi/2,pi,3*pi/2):
        def face(x,y,z):
            return (x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z)
        for x in (-7.24,0,7.24):
            rings = [[face(x-w,y-d,z),face(x+w,y-d,z),face(x+w,y+d,z),face(x-w,y+d,z)]
                     for w,d,y,z in [(1.1,1.24,-7.89,0),(1.17,1.28,-7.90,.35),
                                     (.72,1.12,-8.12,1.23),(.63,.79,-8.64,3.2),
                                     (1.28,.94,-8.31,4.84)]]
            m.s.loft(rings,m.dark,[m.edge,m.stone,m.body,m.edge])
        for x in (-3.62,3.62):
            m.pipe([face(x-2.6,-8.94,4.27),face(x+2.6,-8.94,4.27)],.084,m.edge,4)
            if masonry:
                path = [face(x+2.85*cos(i*pi/10),-8.52,1.39+2.79*sin(i*pi/10)) for i in range(11)]
                m.pipe(path,.43,m.body,5)
                m.pipe([(px,py,pz+.10) for px,py,pz in path],.13,m.edge,4)
            else:
                for direction in (-1,1):
                    m.pipe([face(x+direction*2.65,-8.41,.75),face(x+direction*.31,-8.83,2.05),
                            face(x-direction*2.65,-8.71,4.02)],.31,m.body)
                m.pipe([face(x-.61,-9.04,4.45),face(x+.61,-9.04,4.45)],.057,m.signal,4)
    return m


def alloy_support():
    return support_frame(("Service deck truss","navy","steel","cyan","obsidian"),False)


def stone_support():
    return support_frame(("Stone arcade foundations","amethyst","lilac","amber","plum"),True)


def nacelle(m, x, z, stations, finishes, sides=8):
    """Swept cowling, local -Y points along the flight path."""
    m.s.loft([[(x+r*cos(i*tau/sides),y,z+r*sin(i*tau/sides))
               for i in range(sides)] for y,r in stations], m.dark, finishes)


def ambient_quay_courier():
    m = Landmark("Quay courier", "navy", "titanium", "cyan", "graphite")
    enamel = paint("Courier rescue stripes", (.88,.24,.046), .25,.37)
    window = paint("Courier windscreen", (.016,.086,.128), .64,.12,.19)
    # Short lifting body. The cargo keel nestles between two long engine pods.
    stations = [(-2.3,.16,.13),(-1.85,.56,.27),(-1.16,.71,.40),
                (-.36,.88,.57),(.91,.83,.47),(1.54,.59,.32)]
    m.s.loft([[(x,y,.61+z) for x,z in clipped_rectangle(w,h,h*.61)]
              for y,w,h in stations], m.stone, [enamel,m.edge,window,m.body,m.stone])
    m.slab((0,.26),.65,.99,.02,.44,.17,enamel)
    for sign in (-1,1):
        x=1.36*sign
        m.s.blade([(sign*.48,.18,.61,1.08,.22),(x,.42,.55,.72,.19),
                   (sign*2.15,1.06,.62,.44,.09),(sign*2.44,1.5,.83,.13,.04)],m.body,enamel)
        nacelle(m,x,.60,[(-1.48,.13),(-1.18,.32),(-.95,.36),(.65,.39),
                         (1.34,.32),(1.48,.40),(1.71,.38)],
                [m.edge,enamel,m.body,m.edge,m.dark,m.stone])
        m.pipe([(x,1.66,.60),(x,1.76,.60)],.285,m.signal,8)
        m.pipe([(x,-1.47,.60),(x,-1.52,.60)],.089,m.signal,6)
        fin=[(.46,.93),(1.01,1.39),(1.58,1.64),(1.67,1.58),(1.24,.81)]
        m.s.loft([[(x+d*sign+(z-.8)*sign*.31,y,z) for y,z in fin]
                  for d in (-.084,.084)],enamel,[m.edge])
        m.pipe([(sign*.34,-1.36,.94),(sign*.39,-.32,1.19),(sign*.38,.84,1.09)],.042,m.edge,5)
        # Shoulder intakes, vented spines and a recessed accelerator bell.
        m.s.blade([(sign*.55,-1.07,.75,.14,.08),(sign*.92,-.72,.80,.25,.13),
                   (sign*1.13,.14,.73,.27,.11),(sign*1.23,.7,.63,.18,.07)],enamel,m.edge)
        for i in range(4):
            y=-.60+i*.24
            m.pipe([(x-.24,y,.88),(x,y+.09,1.02),(x+.24,y,.88)],.042,m.edge,4)
        nacelle(m,x,.60,[(1.55,.37),(1.74,.44),(1.93,.44),(1.95,.32),(1.79,.27)],
                [enamel,m.dark,m.edge,m.body],12)
        m.pipe([(x,1.75,.6),(x,1.86,.6)],.235,m.signal,10)
        m.pipe([(sign*2.08,.87,.7),(sign*2.38,1.46,.86)],.065,m.signal,6)
    m.slab((0,.93),.50,.50,1.01,.12,.12,m.dark,cap=enamel)
    for i in range(3):
        y=.65+.26*i
        m.pipe([(-.42,y,1.14),(.42,y,1.14)],.058,m.stone,5)
    # Split cockpit frame and the high-visibility shoulders of the cargo bay.
    for sign in (-1,1):
        m.pipe([(sign*.15,-2.16,.72),(sign*.38,-1.23,.99),(sign*.36,-.46,1.17),
                (sign*.47,.39,1.1)],.057,enamel,6)
        m.s.blade([(sign*.28,-1.39,.86,.06,.021),(sign*.63,-.69,.99,.24,.051),
                   (sign*.77,-.06,.92,.16,.045),(sign*.78,.43,.83,.03,.021)],m.edge,enamel)
        for i in range(8):
            a=tau*i/8
            x=sign*1.36
            m.pipe([(x+.36*cos(a),1.52,.60+.36*sin(a)),(x+.44*cos(a),1.8,.60+.44*sin(a)),
                    (x+.38*cos(a),2.02,.60+.38*sin(a))],.049,enamel,4)
    m.slab((0,.26),.31,.17,1.06,.16,.071,m.body,cap=m.signal)
    return m


def ambient_relay_probe():
    m = Landmark("Relay probe", "ceramic", "copper", "cyan", "navy")
    cell = paint("Probe cobalt wafer", (.034,.118,.36),.47,.21)
    # Split arrays flank a forward-facing optical barrel and a parabolic uplink.
    nacelle(m,0,.49,[(-1.38,.26),(-1.28,.34),(-1.1,.31),(-.81,.49),
                     (.63,.49),(.91,.33),(1.13,.37)],
            [m.edge,m.dark,m.stone,m.body,m.edge,m.stone],12)
    m.pipe([(0,-1.36,.49),(0,-1.41,.49)],.19,m.signal,10)
    m.pipe([(0,1.11,.49),(0,1.21,.49)],.25,m.signal,8)
    for sign in (-1,1):
        m.pipe([(sign*.39,0,.48),(sign*2.68,0,.76)],.084,m.edge)
        for i in range(3):
            x=sign*(.7+.66*i)
            # Each solar cassette folds up from the central spar.
            m.s.loft([[(x+sign*u,y,.51+i*.082+u*.124+h) for u,y in clipped_rectangle(w,d,.092)]
                      for w,d,h in ((.312,.95,.0),(.312,.95,.081),(.276,.89,.099))],m.stone,[m.edge,cell])
            for y in (-.46,0,.46):
                m.pipe([(x-sign*.28,y,.58+i*.082),(x+sign*.28,y,.65+i*.082)],.018,m.edge,4)
        m.pipe([(sign*2.66,-.16,.77),(sign*2.66,.16,.77)],.09,m.signal)
    m.s.lathe([(0,.13,.91,.17,.17),(0,.13,1.14,.11,.11),(0,.13,1.31,.51,.51),
               (0,.13,1.49,.62,.62),(0,.13,1.49,.55,.55),(0,.13,1.24,.09,.09)],
              m.body,12,bands=[m.stone,m.body,m.body,m.edge,m.dark])
    m.pipe([(0,.13,1.22),(0,.13,1.59)],.046,m.edge)
    m.pipe([(0,.13,1.55),(0,.13,1.70)],.094,m.signal)
    for i in range(3):
        a=i*tau/3
        m.pipe([(.58*cos(a),.13+.58*sin(a),1.48),(0,.13,1.62)],.032,m.edge,5)
    for y in (-.66,.47):
        nacelle(m,0,.49,[(y-.06,.49),(y-.03,.55),(y+.04,.55),(y+.07,.49)],
                [m.stone,m.edge,m.stone],12)
    for side in (-1,1):
        m.pipe([(side*.29,.49,.59),(side*.58,1.2,.73),(side*.64,1.77,.82)],.061,m.edge,6)
        m.pipe([(side*.63,1.65,.80),(side*.67,1.94,.86)],.069,m.signal,6)
        # Copper bus bars and hinged return panels under the solar cassettes.
        for i in range(3):
            x=side*(.70+i*.66)
            for dx in (-.162,.162):
                h=.633+i*.082+dx*.124
                m.pipe([(x+side*dx,-.88,h),(x+side*dx,.88,h)],.021,m.edge,4)
            h=.53+i*.082
            m.s.blade([(x,.91,h,.29,.05),(x,1.16,h-.16,.24,.045),
                       (x,1.32,h-.22,.19,.018)],cell,m.edge)
        m.pipe([(side*.43,-.23,.54),(side*.71,-1.03,.76),(side*1.36,-1.,.82),
                (side*2.48,-.98,.97)],.039,m.edge,5)
        m.pipe([(side*2.4,-.98,.97),(side*2.56,-.98,1.)],.066,m.signal,6)
    nacelle(m,0,.49,[(1.06,.39),(1.19,.41),(1.29,.34),(1.27,.262)],
            [m.edge,m.dark,m.edge],12)
    return m


def ambient_survey_glider():
    m = Landmark("Survey glider", "bronze", "titanium", "amber", "obsidian")
    cells = paint("Glider solar laminate", (.013,.227,.235), .43,.24)
    window = paint("Glider instrument canopy", (.033,.117,.149), .51,.23,.12)
    profile = [(-1.59,.12,.19),(-1.21,.42,.28),(-.40,.48,.38),(.74,.35,.34),(1.32,.15,.16)]
    m.s.loft([[(w*cos(i*tau/12),y,.66+h*sin(i*tau/12)) for i in range(12)] for y,w,h in profile],
             m.dark,[m.edge,m.body,m.body,m.edge])
    m.s.blade([(0,-1.20,.83,.11,.02),(0,-.73,.93,.28,.09),(0,-.16,.99,.34,.15),
               (0,.49,.94,.22,.07)],window,m.body)
    for side in (-1,1):
        m.s.blade([(side*.22,-.20,.69,.30,.09),(side*.83,-.10,.69,.57,.15),
                   (side*1.83,.28,.76,.42,.09),(side*2.87,.55,.97,.20,.068),
                   (side*3.29,.64,1.08,.037,.023)],cells,m.edge)
        m.pipe([(side*.38,-.25,.67),(side*1.09,-.35,.76),(side*2.37,.13,.87),(side*3.25,.60,1.08)],.066,m.edge,5)
        m.pipe([(side*2.94,.41,1.01),(side*3.25,.60,1.08)],.047,m.signal,5)
        m.s.blade([(side*.17,.74,.77,.17,.047),(side*.52,1.00,.87,.21,.039),
                   (side*.95,1.32,1.13,.035,.021)],m.body,m.edge)
        m.pipe([(side*.27,-.18,.47),(side*.31,.57,.41),(side*.36,.83,.41)],.085,m.body)
        # An articulated fan of bronze-edged vanes trails the solar wing.
        for j in range(4):
            x=.86+.49*j
            m.s.blade([(side*x,.21+.17*j,.69+.061*j,.16,.058),
                       (side*(x+.21),.84+.127*j,.65+.067*j,.22,.036),
                       (side*(x+.68),1.31+.041*j,.62+.091*j,.036,.014)],cells,m.body)
            m.pipe([(side*x,.22+.17*j,.73+.061*j),
                    (side*(x+.22),.84+.127*j,.695+.067*j)],.028,m.body,4)
        m.pipe([(side*.19,-1.25,.84),(side*.31,-.72,1.01),(side*.35,-.18,1.04),
                (side*.20,.52,.99)],.031,m.body,5)
        # Ribbed leading edge and swept gilt tips on the solar feathers.
        for i in range(4):
            x=.86+.49*i
            m.pipe([(side*(x-.09),-.43+.17*i,.79+.060*i),
                    (side*x,.08+.17*i,.85+.047*i),
                    (side*(x+.10),.41+.17*i,.76+.054*i)],.033,m.edge,5)
            m.s.blade([(side*(x+.31),.93+.106*i,.67+.078*i,.17,.029),
                       (side*(x+.65),1.30+.041*i,.63+.091*i,.089,.028),
                       (side*(x+.82),1.45+.048*i,.64+.09*i,.014,.009)],m.edge,m.body)
        m.s.blade([(side*2.50,.44,.92,.16,.058),(side*3.1,.60,1.07,.20,.045),
                   (side*3.38,.83,1.38,.12,.037),(side*3.45,1.03,1.54,.02,.02)],m.body,m.edge)
    m.s.lathe([(0,-.55,.09,.12,.12),(0,-.55,.20,.25,.25),(0,-.55,.44,.21,.21)],
              window,10,bands=[window,m.body])
    m.pipe([(0,.98,.60),(0,1.37,.60)],.137,m.stone)
    m.pipe([(0,1.35,.60),(0,1.44,.60)],.093,m.signal)
    # Twin upright steering vanes, with a bright tip and two fillets that
    # fair the glass observation blister into the centre of the hull.
    for side in (-1,1):
        m.s.blade([(side*.41,.87,.85,.18,.048),(side*.54,1.04,1.15,.22,.07),
                   (side*.72,1.26,1.42,.125,.036),(side*.81,1.34,1.474,.034,.018)],cells,m.body)
        m.pipe([(side*.41,.73,.85),(side*.58,.97,1.26),(side*.77,1.29,1.46)],.041,m.edge,5)
        m.pipe([(side*.27,-1.04,.93),(side*.10,-.91,1.),(0,-.87,1.015)],.03,m.body,5)
        m.pipe([(side*.35,-.18,1.04),(side*.22,-.16,1.097),(0,-.16,1.15)],.03,m.edge,5)
        m.s.blade([(side*.29,-.92,.8,.046,.026),(side*.64,-.26,.75,.19,.063),
                   (side*.68,.32,.71,.18,.065),(side*.54,.76,.66,.033,.021)],m.body,m.edge)
        for j in range(3):
            x=side*(.89+j*.47)
            m.pipe([(x,.027+.17*j,.85+.05*j),(x+side*.27,.114+.17*j,.85+.05*j)],.027,m.glass,4)
    return m


def station_service_gallery():
    m = Landmark("Station service gallery", "graphite", "titanium", "amber", "navy")
    deck = paint("Gallery gunmetal tread", (.066,.099,.140), .55,.58)
    paintline = paint("Gallery ochre route stripe", (.39,.218,.073), .22,.64)
    # Flared docking ends and a widened inspection bay. Cross frames and
    # pipes carry on under the opaque plates across the open grating bays.
    stations=[(-12,1.67),(-10.5,1.67),(-9.45,1.21),(-4.2,1.21),(-3.3,1.88),
              (1.14,1.88),(2.28,1.21),(8.95,1.21),(10.1,1.66),(12,1.66)]
    for sign in (-1,1):
        beam=[[(x,sign*(w+dy),z) for dy,z in ((-.17,.04),(.13,0),(.20,.20),
               (.16,.64),(.07,.78),(-.17,.73))] for x,w in stations]
        m.s.loft(beam,m.dark,[m.body]*(len(beam)-1))
        m.pipe([(x,sign*(w+.15),.40) for x,w in stations],.082,m.edge,8)
    for i in range(12):
        x=-11+i*2
        w=next(w0+(w1-w0)*(x-a)/(b-a) for (a,w0),(b,w1) in zip(stations,stations[1:]) if a<=x<=b)
        m.slab((x,0),.99,w-.12,.23,.25,.19,m.dark,cap=m.stone)
        if i in (2,5,6,9):
            for j in range(7):
                m.slab((x-.80+j*.265,0),.064,w-.14,.48,.16,.036,m.body,cap=m.edge)
        else:
            m.slab((x,0),.94,w-.09,.48,.20,.14,m.body,cap=deck)
            m.slab((x,-w+.29),.72,.049,.68,.028,.023,paintline)
        if i%3==0:
            m.slab((x,w+.03),.36,.096,.78,.045,.045,m.dark,cap=m.signal)
    return m


def gallery_carriage():
    m = Landmark("Gallery parts carrier","steel","titanium","amber","graphite")
    m.slab((0,0),1.01,.57,.17,.26,.18,m.dark,cap=m.edge)
    m.slab((-.14,0),.75,.49,.42,.29,.16,m.body)
    # A low copper sample canister in two retaining hoops on the trolley.
    for radius,start,end,mat in ((.33,-.80,.31,m.body),(.36,-.66,-.55,m.edge),(.36,.09,.20,m.edge)):
        m.s.cable([(start,0,.79,radius*.92),(start+.04,0,.79,radius),
                   (end-.04,0,.79,radius),(end,0,.79,radius*.92)],mat,12)
    m.slab((.67,0),.27,.45,.43,.50,.13,m.stone,cap=m.edge)
    m.slab((.68,0),.14,.28,.93,.08,.07,m.signal)
    for x in (-.68,.67):
        for side in (-1,1):
            m.s.cable([(x,side*.44,.205,.18),(x,side*.50,.205,.205),
                       (x,side*.63,.205,.205),(x,side*.655,.205,.14)],m.dark,12)
    return m.s.object("Gallery_carriage")


def ambient_meridian_aerostat():
    m = Landmark("Meridian observatory aerostat", "bronze", "copper", "amber", "plum")
    silk = paint("Sunbleached sailcloth", (.58,.44,.28), .06,.82)
    ochre = paint("Saffron sail gores", (.50,.24,.073), .10,.77)
    indigo = paint("Indigo pennant", (.038,.056,.152), .12,.58)
    lens = paint("Aerostat observation lens", (.042,.20,.22), .45,.22,.14)
    # Taper the envelope towards the stern. Alternating cloth gores run
    # continuously from nose to tail; the two hoop belts carry the basket.
    stations = [(-3.35,.13),(-2.87,.76),(-1.78,1.22),(-.32,1.38),
                (1.25,1.29),(2.45,.90),(3.10,.47),(3.53,.10)]
    start = len(m.s.vertices)
    for y,r in stations:
        for i in range(16):
            a = tau*i/16
            m.s.vertices.append((r*cos(a),y,2.38+r*.85*sin(a)))
    m.s.face(tuple(range(start+15,start-1,-1)),m.edge)
    for row in range(len(stations)-1):
        for i in range(16):
            a = start+16*row+i
            b = start+16*row+(i+1)%16
            cloth = ochre if i%4==0 else silk
            if (i in (0,7,12) and 1 <= row <= 5) or row in (0,6):
                cloth = indigo
            m.s.face((a,b,b+16,a+16),cloth)
    last_ring = start+16*(len(stations)-1)
    m.s.face(tuple(range(last_ring,last_ring+16)),m.edge)
    for y,r in (stations[2],stations[4]):
        hoop = [((r+.025)*cos(tau*i/16),y,2.38+(.85*r+.025)*sin(tau*i/16)) for i in range(17)]
        m.pipe(hoop,.035,m.edge,5)
        for side in (-1,1):
            m.pipe([(side*r,y,2.38),(side*.40,y*.51,.60)],.031,m.body,5)
    m.s.loft([[(x,y,z) for x,y in clipped_rectangle(w,d,.14)]
              for z,w,d in ((.08,.24,.69),(.31,.44,1.08),(.57,.46,1.17),(.65,.38,1.06))],
             m.dark,[m.body,indigo,m.edge])
    m.pipe([(0,-.55,.39),(0,-1.30,.40),(0,-1.49,.41)],.19,m.body,10)
    m.pipe([(0,-1.48,.41),(0,-1.54,.41)],.15,lens,10)
    for side in (-1,1):
        m.s.blade([(side*.37,2.47,2.40,.38,.07),(side*.89,3.01,2.62,.49,.06),
                   (side*1.35,3.62,2.81,.08,.019)],indigo,m.edge)
        # Brass trunnions carry the glass survey ports outboard of the basket.
        m.pipe([(side*.37,-.29,.43),(side*.56,-.29,.43)],.22,m.body,10)
        m.pipe([(side*.55,-.29,.43),(side*.60,-.29,.43)],.165,lens,10)
        # Twin outriggers carry the meridian lights below the envelope.
        x=side*1.14
        m.pipe([(side*.32,-.64,.53),(x,.04,.89),(side*.37,.74,.57)],.052,m.edge,5)
        nacelle(m,x,.89,[(-.86,.062),(-.54,.21),(.28,.24),(.64,.13),(.78,.15)],
                [m.edge,indigo,m.body,m.edge],7)
        m.pipe([(x,.76,.89),(x,.85,.89)],.116,m.signal,7)
        m.pipe([(x,-.85,.89),(x,-.92,.89)],.06,m.signal,5)
    # A swept vertical rudder reads above the envelope from the game camera.
    rudder = [(2.03,2.97),(2.36,3.36),(3.38,4.03),(3.54,4.01),(3.19,2.61)]
    m.s.loft([[(x,y,z) for y,z in rudder] for x in (-.055,.055)],indigo,[m.edge])
    # Brass crown, silk seams and two swept pennant fins.
    for a in (3*tau/16,5*tau/16):
        m.pipe([((r+.018)*cos(a),y,2.38+(.85*r+.018)*sin(a)) for y,r in stations],
               .045,m.edge,5)
    for side in (-1,1):
        m.s.blade([(side*.56,1.51,3.32,.19,.04),(side*1.09,2.24,3.14,.36,.078),
                   (side*1.58,2.97,3.22,.25,.06),(side*1.67,3.61,3.39,.03,.023)],indigo,m.edge)
    m.s.lathe([(0,-.32,z,r,r) for z,r in ((3.48,.29),(3.59,.31),(3.69,.13),(3.73,.11))],
              m.body,12,bands=[m.body,m.edge,m.signal])
    # Gilded load net. Follow the actual sixteen-sided envelope so the ribs
    # never float above a narrowing end or clip through an inflated gore.
    for i in (0,1,2,6,7,8):
        a=i*tau/16
        m.pipe([((r+.026)*cos(a),y,2.38+(.85*r+.026)*sin(a)) for y,r in stations],.029,m.edge,4)
    for y,r in [stations[1],stations[3],stations[5]]:
        m.pipe([((r+.02)*cos(tau*i/16),y,2.38+(.85*r+.02)*sin(tau*i/16))
                for i in range(17)],.034,m.body,4)
    for sign in (-1,1):
        for y in (-1.78,1.25):
            m.pipe([(sign*1.18,y,2.52),(sign*1.29,y,2.41),(sign*1.21,y,2.21)],.091,m.edge,6)
            m.pipe([(sign*1.285,y,2.44),(sign*1.347,y,2.44)],.084,m.signal,7)
        m.pipe([(sign*.72,-2.89,2.47),(sign*.42,-1.03,.53),(sign*.47,1.01,.54),
                (sign*.83,2.43,2.27)],.028,m.edge,4)
    return m


def ambient_polar_mapper():
    m = Landmark("Polar mapping aircraft", "ceramic", "titanium", "amber", "navy")
    orange = paint("Survey rescue orange", (.76,.19,.040), .24,.48)
    blue = paint("Polar observation glazing", (.023,.092,.14), .48,.20)
    hull = [(-1.94,.13,.14),(-1.60,.39,.33),(-.96,.49,.48),
            (-.13,.53,.47),(.74,.37,.31),(1.06,.22,.22)]
    m.s.loft([[(w*cos(i*tau/10),y,.75+h*sin(i*tau/10)) for i in range(10)] for y,w,h in hull],
             orange,[orange,blue,m.body,m.body,m.stone])
    for sign in (-1,1):
        wing = [(sign*x,y,z,w,h) for x,y,z,w,h in
                ((.27,-.23,.90,.50,.11),(1.42,-.06,.91,.58,.13),
                 (2.82,.20,.99,.38,.07),(3.63,.40,1.15,.16,.043))]
        m.s.blade(wing[:3],m.body,m.stone)
        m.s.blade(wing[2:],orange,m.edge)
        x = sign*1.44
        m.s.loft([[(x+w*cos(i*tau/8),y,z+h*sin(i*tau/8)) for i in range(8)]
                  for y,z,w,h in ((-.96,.84,.16,.17),(-.70,.86,.27,.25),(.44,.89,.23,.22),
                                  (1.74,1.03,.12,.12),(2.64,1.14,.08,.09))],m.dark,[orange,m.body,m.stone,m.body])
        m.s.blade([(x,2.25,1.14,.28,.05),(x*.95,2.45,1.46,.27,.048),
                   (x*.87,2.59,1.72,.10,.03)],orange,m.stone)
        # Annular intakes, pitot fairings, swept wingtip fences and a roof frame.
        nacelle(m,x,.84,[(-1.12,.104),(-1.08,.21),(-.97,.23),(-.84,.204)],
                [m.stone,m.edge,orange],9)
        m.pipe([(x,-1.10,.84),(x,-1.19,.84)],.066,m.signal,6)
        fence=[(.14,1.14),(.48,1.59),(.76,1.68),(.62,1.13)]
        m.s.loft([[(sign*(3.52+d+.39*(z-1.13)),y,z) for y,z in fence]
                  for d in (-.053,.053)],orange,[m.edge])
        m.pipe([(sign*.24,-1.64,.95),(sign*.28,-1.00,1.16),(sign*.24,.09,1.18)],.044,m.body,5)
        m.pipe([(sign*2.51,-.47,.96),(sign*2.51,.68,.96)],.069,m.stone,6)
        m.pipe([(sign*2.51,-.54,.96),(sign*2.51,-.43,.96)],.047,m.signal,6)
    m.s.blade([(0,-1.03,1.19,.13,.05),(0,-.2,1.19,.18,.097),(0,.44,1.10,.09,.037)],orange,m.body)
    m.s.blade([(-1.44,2.46,1.15,.24,.05),(0,2.37,1.15,.31,.06),(1.44,2.46,1.15,.24,.05)],m.body,m.stone)
    m.s.lathe([(0,-.92,.17,.22,.22),(0,-.92,.28,.29,.28),(0,-.92,.54,.22,.22)],
              blue,10,bands=[blue,m.stone])
    for side in (-1,1):
        # Striped control surfaces and ski struts below each engine.
        for i in range(2):
            x=2.14+.26*i
            m.s.blade([(side*x,-.29,.99,.074,.039),(side*x,.10,1.065,.082,.042),
                       (side*x,.59,.99,.083,.027)],orange,m.stone)
        x=side*1.44
        m.pipe([(x,-.4,.74),(x,-.12,.28),(x,.66,.28),(x,.21,.76)],.064,m.stone,5)
        m.s.blade([(x,-.91,.37,.09,.04),(x,-.62,.21,.17,.06),
                   (x,.82,.21,.17,.05),(x,1.1,.25,.13,.04)],orange,m.stone)
        # Leading edge de-icers, airfoil fences and a stepped engine cowl.
        m.pipe([(side*.38,-.72,.92),(side*1.4,-.63,.93),(side*2.78,-.18,1.),
                (side*3.59,.25,1.17)],.05,m.stone,5)
        for j in range(4):
            y=-.59+.214*j
            m.pipe([(x-.22,y,.988),(x-.12,y,1.087),(x+.12,y,1.087),(x+.22,y,.988)],.032,m.stone,4)
        m.pipe([(x,1.37,1.15),(x,.82,1.13),(x,.23,1.12)],.045,orange,5)
        m.pipe([(side*.397,-1.22,.93),(side*.27,-1.23,1.072),(0,-1.24,1.16)],.029,m.body,5)
        m.s.blade([(side*.37,-.98,.68,.054,.041),(side*.52,-.62,.77,.128,.045),
                   (side*.54,.18,.77,.136,.047),(side*.35,.87,.79,.05,.016)],orange,m.stone)
        m.pipe([(side*3.69,.53,1.64),(side*3.72,.74,1.68)],.064,m.signal,6)
    return m


def ambient_cavern_moth():
    m = Landmark("Cavern moth", "plum", "lilac", "lilac", "obsidian")
    wing = paint("Moth velvet wing", (.155,.035,.28), .13,.45,.13)
    spot = paint("Moth luminous wing eyes", (.15,.79,.96), .08,.37,.85)
    m.pipe([(0,-.39,.43),(0,-.05,.48),(0,.46,.37)],.108,m.body,7)
    for side in (-1,1):
        m.s.blade([(side*.04,.03,.42,.06,.025),(side*.43,-.23,.55,.30,.047),
                   (side*.80,-.40,.64,.21,.035),(side*1.04,-.41,.68,.025,.013)],wing,spot)
        m.s.blade([(side*.05,.14,.43,.065,.028),(side*.40,.33,.48,.24,.042),
                   (side*.69,.47,.55,.16,.037),(side*.82,.61,.59,.02,.015)],m.glass,wing)
        m.pipe([(side*.02,-.33,.44),(side*.13,-.47,.53),(side*.26,-.54,.62)],.019,spot,5)
        # Concentric eyespots ride the same wing bend as the leading edge.
        m.s.lathe([(side*.58,-.32,z,w,w*1.16) for z,w in
                  ((.55,.168),(.65,.15),(.66,.09),(.67,.065))],wing,8,bands=[m.body,spot,wing])
        m.pipe([(side*.09,.08,.48),(side*.43,.08,.58),(side*.81,-.19,.67)],.029,m.glass,4)
        m.s.blade([(side*.19,.28,.47,.12,.046),(side*.39,.56,.54,.13,.033),
                   (side*.49,.81,.49,.045,.02)],wing,spot)
        m.s.blade([(side*.54,.47,.54,.085,.023),(side*.65,.82,.46,.045,.02),
                   (side*.55,1.03,.37,.075,.016),(side*.49,1.18,.34,.012,.008)],spot,wing)
        m.pipe([(side*.08,-.28,.47),(side*.45,-.5,.56),(side*.83,-.57,.65)],.026,spot,4)
        # Forewing veins terminate in scalloped, violet marginal scales.
        for j in range(3):
            x=.48+.168*j
            h=.57+.032*j
            m.pipe([(side*.14,-.066,.495),(side*x,-.128-.082*j,h+.031),
                    (side*(x+.10),-.40-.08*j,h+.047)],.013,m.glass,4)
            m.s.blade([(side*x,-.35-.06*j,h,.084,.023),
                       (side*(x+.18),-.57-.063*j,h+.05,.097,.022),
                       (side*(x+.31),-.54-.091*j,h+.097,.019,.011)],wing,spot)
        m.pipe([(side*.07,-.35,.458),(side*.122,-.432,.437)],.046,spot,6)
        m.pipe([(side*.23,-.52,.609),(side*.31,-.71,.66),(side*.44,-.76,.70)],.017,m.body,4)
    for i in range(3):
        y=.13+i*.108
        m.pipe([(0,y,.45-i*.023),(0,y+.045,.44-i*.023)],.109-i*.012,m.glass,7)
    return m


def ambient_pelagic_fish():
    m = Landmark("Bathyal lanternfish", "navy", "jade", "cyan", "obsidian")
    belly = paint("Lanternfish silver side", (.046,.139,.161), .31,.42)
    stripe = paint("Lanternfish photophore", (.054,.62,.67), .09,.35,1.18)
    pupil = paint("Lanternfish dark iris", (.026,.050,.057), .11,.31)
    profile = [(-1.02,.064,.104),(-.81,.165,.211),(-.40,.269,.348),(.13,.24,.317),(.68,.094,.147),(.98,.052,.080)]
    m.s.loft([[(w*cos(i*tau/10),y,.50+h*sin(i*tau/10)) for i in range(10)] for y,w,h in profile],
             m.stone,[belly]*5)
    dorsal = len(m.s.palette)
    m.s.palette.append(m.body)
    for row in range(len(profile)-1):
        for flank in (1,2,3):
            m.s.finishes[1+row*10+flank] = dorsal
    for side in (-1,1):
        m.s.blade([(side*.10,.06,.46,.078,.042),(side*.34,.20,.39,.14,.025),(side*.54,.42,.36,.024,.014)],
                  belly,m.body)
        m.pipe([(side*.16,-.73,.56),(side*.195,-.69,.57)],.054,pupil,7)
        m.pipe([(side*.192,-.65,.42),(side*.237,-.48,.39),(side*.257,-.22,.38),
                (side*.205,.16,.39),(side*.131,.46,.43)],.013,stripe,5)
        # Swept translucent shoulder fins and a second line of pearl scales.
        m.s.blade([(side*.19,-.49,.56,.08,.037),(side*.4,-.17,.54,.13,.04),
                   (side*.59,.23,.47,.043,.018),(side*.62,.44,.48,.015,.008)],m.body,stripe)
        for x,y,z in ((.256,-.31,.58),(.196,.25,.58)):
            m.pipe([(side*(x-.027),y,z),(side*(x+.028),y,z)],.044,stripe,4)
        m.pipe([(side*.18,-.60,.66),(side*.21,-.37,.74),(side*.18,.12,.73),
                (side*.08,.69,.60)],.027,stripe,5)
        m.s.blade([(side*.13,-.34,.66,.10,.045),(side*.38,-.15,.66,.16,.052),
                   (side*.57,.21,.60,.085,.033),(side*.60,.52,.54,.019,.02)],belly,stripe)
    m.pipe([(0,-.46,.79),(0,-.55,.99),(0,-.9,1.04),(0,-1.03,.93)],.019,m.body,4)
    m.pipe([(0,-1.03,.96),(0,-1.03,.86)],.065,stripe,6)
    m.s.loft([[(x,y,z) for y,z in [(-.44,.77),(-.29,1.01),(.27,.76),(.14,.71)]] for x in (-.022,.022)],m.body)
    for sign in (-1,1):
        m.s.loft([[(x,y,.50+sign*z) for y,z in
                   ((.86,-.018),(1.13,.23),(1.62,.53),(1.41,.16),(1.19,.014),(.94,-.044))]
                  for x in (-.046,.046)],belly,[m.body])
        m.pipe([(0,1.12,.50+sign*.21),(0,1.58,.50+sign*.49)],.026,stripe,4)
    # A silver gill plate separates the face from the long striped flank.
    for side in (-1,1):
        m.pipe([(side*.144,-.708,.551),(side*.184,-.705,.551)],.093,stripe,9)
        m.pipe([(side*.187,-.71,.554),(side*.213,-.71,.554)],.062,pupil,8)
        m.s.blade([(side*.123,-.71,.60,.04,.021),(side*.25,-.46,.63,.156,.121),
                   (side*.313,-.37,.54,.145,.12),(side*.253,-.21,.423,.04,.02)],belly,m.body)
        m.pipe([(side*.09,-.45,.78),(side*.26,-.37,.73),(side*.32,-.3,.55),
                (side*.228,-.21,.36)],.024,m.body,4)
        for i in range(5):
            m.pipe([(side*(.24-.025*i),-.09+.15*i,.58),
                    (side*(.284-.025*i),-.08+.15*i,.566)],.034,stripe,5)
    return m


def ambient_forge_hauler():
    m = Landmark("Foundry ore hauler", "graphite", "copper", "amber", "obsidian")
    load = paint("Glowing ore fragments", (.94,.23,.033), .09,.64,1.36)
    m.slab((0,0),1.79,1.08,.36,.31,.26,m.body)
    wheel=paint('Hauler steel tyre',(.048,.075,.11),.72,.38)
    flange=paint('Hauler brass hub',(.64,.247,.067),.61,.27)
    for x in (-1.21,1.21):
        for side in (-1,1):
            y=side*.92
            m.s.cable([(x,y+side*dy,.35,r) for dy,r in
                       [(-.185,.31),(-.156,.35),(.126,.35),(.18,.30),(.184,.19)]],wheel,12)
            m.pipe([(x,y+.18*side,.35),(x,y+.24*side,.35)],.146,flange,9)
            for k in range(5):
                a=k*tau/5
                m.pipe([(x+r*cos(a),y+side*.19,.35+r*sin(a)) for r in (.105,.288)],.032,flange,4)
    for side in (-1,1):
        y=side*1.04
        m.pipe([(-1.26,y,.795),(-.84,y,.795),(-.61,y,.58),(.61,y,.58),(.84,y,.795),
                (1.26,y,.795)],.072,m.dark,6)
        for i in range(4):
            x=(i-1.5)*.24
            m.pipe([(x-.14,y,.57),(x+.06,y,.78)],.055,m.edge,4)
    m.slab((0,-.10),1.41,.87,.66,.69,.30,m.stone,cap=load)
    for x,y,z in [(-.78,.21,1.20),(.08,-.44,1.29),(.79,.14,1.24),(-.56,-.52,1.11),(.18,.37,1.34)]:
        m.rock((x,y,z),(.49,.41),.71,int((x+1)*93),cap=load)
    for y in (-.96,.86):
        m.pipe([(-1.23,y,1.14),(1.25,y,1.14)],.044,m.edge,4)
        m.pipe([(-1.42,y,.81),(-1.04,y,.81)],.051,m.signal,4)
        for x in (-.93,0,.93):
            m.pipe([(x*.89,y,.55),(x,y,1.14)],.083,m.edge,5)
        m.pipe([(-.73,y,.87),(.74,y,.87)],.041,load,4)
        m.pipe([(-1.35,y,1.32),(1.35,y,1.32)],.097,m.edge,6)
        for x in (-.98,0,.98):
            m.pipe([(x,y,.73),(x,y*1.08,1.31)],.096,m.body,5)
            m.pipe([(x,y*1.08,1.28),(x,y*1.08,1.48)],.122,m.edge,6)
    for sign in (-1,1):
        x=1.56*sign
        m.pipe([(x,-.71,.53),(x,-.68,1.01),(x,.68,1.01),(x,.71,.53)],.066,m.stone,5)
        m.pipe([(x,-.48,1.01),(x,.48,1.01)],.073,m.signal,5)
        m.slab((x,0),.21,.57,.97,.38,.085,m.stone,cap=m.edge)
        m.pipe([(x,-.36,1.37),(x,.36,1.37)],.073,m.signal,6)
    return m


def forge_service_rail():
    m = Landmark("Foundry loading trestle", "graphite", "copper", "amber", "obsidian")
    for x in (-5.11,-2.68,0,2.68,5.11):
        m.slab((x,0),.71,1.63,0,.39,.34,m.stone)
        for y in (-1.06,1.06):
            m.pipe([(x,y,.37),(x+.17,y*.84,1.26),(x-.24,y*.98,2.37)],.26,m.body,6)
            m.pipe([(x-.92,y,1.28),(x+.62,y,2.24)],.117,m.edge,5)
    for y in (-1.08,1.08):
        m.slab((0,y),5.84,.42,2.30,.42,.33,m.body)
        m.pipe([(-5.61,y*.50,2.75),(5.61,y*.50,2.75)],.092,m.edge,6)
        for x in (-4.7,0,4.7):
            m.pipe([(x-.35,y-.37,2.61),(x+.35,y-.37,2.61)],.039,m.signal,4)
    for x in (-5,-3.34,-1.67,0,1.67,3.34,5):
        m.pipe([(x,-1.11,2.63),(x,1.11,2.63)],.083,m.edge,5)
    return m


def shipyard_service_arm():
    m = Landmark("Dock transfer arm", "navy", "steel", "amber", "graphite")
    # Long spar with heavy collars, open diagonal webs and a continuous conduit.
    for y in (-.81,.81):
        for z in (.24,1.48):
            m.slab((0,y),5.12,.39,z,.27,.13,m.body)
        for i,x in enumerate((-4.8,-2.4,0,2.4,4.8)):
            m.slab((x,y),.33,.38,.16,1.63,.13,m.stone)
            if i<4:
                levels = (.36,1.53) if i%2==0 else (1.53,.36)
                m.pipe([(x,y,levels[0]),(x+2.4,y,levels[1])],.15,m.edge,4)
        m.pipe([(-4.92,y,1.13),(-2.4,y,1.17),(2.4,y,1.17),(4.92,y,1.13)],.083,m.glass,6)
    for x in (-4.84,0,4.84):
        m.slab((x,0),.49,1.34,0,1.93,.33,m.stone)
        for y in (-1.01,1.01):
            m.slab((x,y),.22,.28,1.68,.12,.08,m.signal)
    for x in (-2.4,2.4):
        m.slab((x,0),.58,.64,1.45,.14,.16,m.body)
    return m


BUILDERS = {
    "heliostat-aqueduct": aqueduct, "heliostat-orchard": orchard,
    "heliostat-garden-spring": garden_spring,
    "heliostat-ravine": heliostat_ravine,
    "heliostat-optical-collector": heliostat_optical_collector,
    "frost-escarpment": glacier, "frost-traverser": polar_station,
    "frost-optical-lab": frost_optical_lab, "frost-icefall": frost_icefall,
    "frost-calved-shelf": frost_calved_shelf,
    "frost-ridge": frost_ridge,
    "frost-core-bridge": frost_core_bridge,
    "forge-smelter": smelter, "forge-basalt": basalt_basin, "forge-slag-sump": forge_slag_sump,
    "abyss-habitat": bathysphere, "abyss-reef": reef,
    "abyss-observatory": abyss_observatory, "abyss-vent-reef": abyss_vent_reef,
    "abyss-survey-rov": abyss_survey_rov, "abyss-rov-berth": abyss_rov_berth,
    "sanctuary-gate": sanctuary_gate, "sanctuary-reliquary": reliquary,
    "sanctuary-terrace": sanctuary_terrace,
    "sanctuary-leaf-court": sanctuary_leaf_court,
    "sanctuary-collimator": sanctuary_collimator, "sanctuary-broken-span": sanctuary_broken_span,
    "sanctuary-meridian": sanctuary_meridian,
    "grotto-crystal-seam": crystal_seam, "grotto-crystal-fan": crystal_fan, "grotto-calcite-spring": grotto_calcite_spring,
    "shipyard-graving-dock": graving_dock,
    "shipyard-transfer-dock": shipyard_transfer_dock, "shipyard-cargo-tug": shipyard_cargo_tug,
    "shipyard-service-arm": shipyard_service_arm,
    "station-service-gallery": station_service_gallery,
    "forge-furnace-bank": forge_furnace_bank, "forge-casting-line": forge_casting_line,
    "forge-spillway": forge_spillway,
    "forge-tapping-furnace": forge_tapping_furnace,
    "grotto-pump-causeway": grotto_pump_causeway,
    "biome-deck-truss": alloy_support, "biome-deck-arcade": stone_support,
    "ambient-survey-glider": ambient_survey_glider, "ambient-cavern-moth": ambient_cavern_moth,
    "ambient-quay-courier": ambient_quay_courier, "ambient-relay-probe": ambient_relay_probe,
    "ambient-meridian-aerostat": ambient_meridian_aerostat, "ambient-polar-mapper": ambient_polar_mapper,
    "ambient-pelagic-fish": ambient_pelagic_fish, "ambient-forge-hauler": ambient_forge_hauler,
    "forge-service-rail": forge_service_rail,
}

LANDMARK_BUDGETS = {
    "abyss-observatory": 6200, "abyss-vent-reef": 3300, "abyss-survey-rov": 1200, "abyss-rov-berth": 2350,
    "frost-optical-lab": 5200, "frost-icefall": 2400, "frost-calved-shelf": 1750, "frost-ridge": 480,
    "frost-core-bridge": 2600,
    "shipyard-transfer-dock": 3800, "shipyard-cargo-tug": 1400, "shipyard-service-arm": 1800,
    "forge-furnace-bank": 3800, "forge-casting-line": 6100, "forge-spillway": 2600,
    "forge-tapping-furnace": 3800,
    "forge-slag-sump": 2310, "grotto-pump-causeway": 2300,
    "grotto-crystal-seam": 4100, "grotto-crystal-fan": 4100, "grotto-calcite-spring": 2400,
    "heliostat-ravine": 4600, "heliostat-optical-collector": 4600, "sanctuary-meridian": 4300,
    "sanctuary-terrace": 2600,
    "sanctuary-leaf-court": 4400,
    "station-service-gallery": 5200,
    "ambient-survey-glider": 2200, "ambient-cavern-moth": 1100,
    "ambient-quay-courier": 2200, "ambient-relay-probe": 2300,
    "ambient-meridian-aerostat": 3300, "ambient-polar-mapper": 2200,
    "ambient-pelagic-fish": 1300, "ambient-forge-hauler": 2600, "forge-service-rail": 1800,
}


def flight_rotors(model, floor, polar):
    """Local origin on the engine axis. Blender -Y becomes glTF +Z."""
    dx, y, z, radius = (1.44,-1.126,.84,.64) if polar else (1.14,-.875,.89,.49)
    enamel = paint("Propeller enamel", (.031,.056,.098),.46,.32)
    rotors = []
    for sign in (-1,1):
        rotor = Sculpture()
        for i in range(3):
            a = tau*i/3
            rings = []
            for r,w,sweep in ((.06,.032,0),(.38,.111,.025),(.86,.119,.14),(1,.043,.19)):
                rings.append([(radius*(r*cos(a)-(sweep+u)*sin(a)), d+sign*u*.29,
                               radius*(r*sin(a)+(sweep+u)*cos(a)))
                              for u,d in ((-w,0),(0,-.021),(w,0),(0,.021))])
            rotor.loft(rings,enamel)
        hub = rotor.object("Rotor_L" if sign<0 else "Rotor_R")
        hub.parent = model
        hub.location = (dx*sign,y,z-floor)
        finish_surface(hub,reach=.10)
        rotors.append(hub)
    return rotors


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    names = [arg for arg in args if arg != "--preview"] or BUILDERS
    folder = MODELS/"scenery"
    bpy.context.preferences.filepaths.save_version = 0
    for name in names:
        reset_scene()
        sculpture = BUILDERS[name]().s
        floor = min(vertex[2] for vertex in sculpture.vertices)
        sculpture.vertices = [(x,y,z-floor) for x,y,z in sculpture.vertices]
        model = sculpture.object(name)
        finish_surface(model,reach=.72)
        # Per-face width and continuous root-to-tip height. The runtime
        # uses these coordinates for internal colour and fine edge glints.
        for face, coords in getattr(sculpture, 'facet_uv', {}).items():
            for loop, uv in zip(model.data.polygons[face].loop_indices, coords, strict=True):
                model.data.uv_layers.active.data[loop].uv = uv
        if name in ("ambient-polar-mapper","ambient-meridian-aerostat"):
            parts = [model,*flight_rotors(model,floor,name=="ambient-polar-mapper")]
            for part in parts:
                part.data.calc_loop_triangles()
            triangles = sum(len(part.data.loop_triangles) for part in parts)
            if triangles > LANDMARK_BUDGETS[name]:
                raise ValueError(f"{name}: {triangles} exceeds its triangle budget")
            print(f"{name}: {triangles} triangles")
            export(name,parts,folder)
        elif name=="station-service-gallery":
            cart=gallery_carriage()
            cart.parent=model
            cart.location=(-8.0,0,.68)
            finish_surface(cart,reach=.25)
            triangles=0
            for part in (model,cart):
                part.data.calc_loop_triangles()
                triangles+=len(part.data.loop_triangles)
            if triangles>LANDMARK_BUDGETS[name]:
                raise ValueError(f"{name}: {triangles} exceeds its triangle budget")
            print(f"{name}: {triangles} triangles")
            export(name,[model,cart],folder)
        else:
            olives=name in ("heliostat-orchard","heliostat-garden-spring")
            if olives:
                # Soften the olive sprays while retaining crisp stonework and
                # separate sunward, midtone and shaded leaf materials.
                for face in model.data.polygons:
                    finish=model.data.materials[face.material_index].name
                    if finish.startswith(("Olive canopy","Silver olive tips","Olive crown","Olive mid canopy")):
                        face.use_smooth=True
            export_model(model,LANDMARK_BUDGETS.get(name,4900),folder,preserve_shading=olives)
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+".blend")),compress=True)
        if "--preview" in args:
            render("scenery/"+name,model=model)
