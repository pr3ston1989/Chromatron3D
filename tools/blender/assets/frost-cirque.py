"""Glacial cirque, crevasse lips and the polar station's core archive."""
from math import cos, exp, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.blender.polar_fault import glacier_fault
from blender_sculpt import paint


def build():
    reset_scene()
    folder = MODELS / 'scenery'
    with bpy.data.libraries.load(str(folder/'frost-terrain.blend')) as (_, library):
        library.meshes = ['frost-terrain']
    terrain = library.meshes[0]
    bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                               [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x, y):
        return bed.ray_cast((x,y,80), (0,0,-1))[0].z-40

    mesh = Sculpture()
    rng = Random(606)
    gneiss = paint('Polar striated gneiss', (.19,.24,.28), .035,.80)
    scree = paint('Blue moraine gravel', (.152,.206,.238), .035,.88)
    ice = paint('Cirque old glacier ice', (.062,.255,.327), .13,.37)
    snow = paint('Cirque sunlit firn', (.61,.72,.76), .015,.83)
    crust = paint('Cirque shaded windslab', (.328,.469,.553), .035,.72)
    alloy = paint('Archive anodised frame', (.11,.162,.204), .53,.44)
    red = paint('Archive oxide enamel', (.36,.095,.044), .32,.52)
    door = paint('Archive insulated door', (.05,.104,.123), .30,.51)
    amber = paint('Archive amber glazing', (.52,.266,.080), .22,.28,.31)
    flag = paint('Polar survey pennant', (.57,.153,.045), .015,.78)

    def strip(rows, materials):
        start = len(mesh.vertices)
        stride = len(rows[0])
        for i,row in enumerate(rows):
            mesh.vertices.extend(row)
            if i:
                for j,mat in enumerate(materials[i-1]):
                    a=start+(i-1)*stride+j
                    mesh.face((a,a+stride,a+stride+1),mat)
                    mesh.face((a,a+stride+1,a+1),mat)

    # Sample a curved arête. Flutes meet the same ridge crest from both
    # sides. The windward flank exposes rock; lee gullies collect firn.
    def ridge(knots, width):
        stations=[]
        for (x,y,h),(xx,yy,hh) in zip(knots,knots[1:]):
            count=max(3,round(hypot(xx-x,yy-y)/1.05))
            for j in range(count):
                t=j/count
                stations.append((x+(xx-x)*t,y+(yy-y)*t,h+(hh-h)*t))
        stations.append(knots[-1])
        rows=[]
        offsets=[-1.08,-.91,-.73,-.60,-.48,-.35,-.24,-.13,-.055,0,.09,.22,.39,.61,.82,1.08]
        for i,(x,y,height) in enumerate(stations):
            ax,ay,_=stations[max(0,i-1)]
            bx,by,_=stations[min(i+1,len(stations)-1)]
            span=hypot(bx-ax,by-ay)
            nx,ny=-(by-ay)/span,(bx-ax)/span
            row=[]
            flute=sin(i*1.10+.56*sin(i*.36))
            for j,d in enumerate(offsets):
                lateral=width*d+1.23*sin(i*.59+2.7*d)*sin(pi*abs(d))
                if x>32 and d<0:
                    # The eastern buttress narrows above the upper throat.
                    lateral*=1-.62*exp(-((y+10.)/5.5)**4)
                xx,yy=x+nx*lateral,y+ny*lateral
                shoulder=max(0,1-abs(d))**(1.35 if d<0 else 1.02)
                gully=1+.25*flute*sin(pi*min(1,abs(d)))+.03*sin(2.4*i+j)
                z=ground(xx,yy)-.75+height*.84*shoulder*gully
                row.append((xx,yy,z))
            rows.append(row)
        strip(rows,[[gneiss]*(len(offsets)-1)]*(len(rows)-1))

    ridge([(-40,11,0),(-34,17,5),(-31,20,10),(-27.5,23,6),(-25,26,12),
           (-21,28,8),(-17,31,16),(-13.5,32,8),(-8,32.4,6),(-3,34,11),
           (1,35.6,6),(7,36,14),(10,36,8),(15,37,5),(21,38.5,11),(31,39,0)],8.2)
    ridge([(43,23,0),(44,17,6),(42.5,12,10),(43,7,5),(41,2,8),(42,-2,5),
           (40,-8,12),(37,-12,7),(34,-16,10),(30,-20,4),(25,-23,8),
           (20,-25,4),(15,-27,6),(9,-28,0)],6.9)
    slopes = BVHTree.FromPolygons(mesh.vertices, mesh.faces)

    def hillside(x,y):
        on_slope=slopes.ray_cast((x,y,60),(0,0,-1))[0]
        return max(ground(x,y),on_slope.z) if on_slope is not None else ground(x,y)

    # Broken rock ribs protrude through the firn above a fan of fallen slabs.
    # Their clipped profiles share a bedding direction along each buttress.
    outline=[(-1,-.28),(-.67,-.93),(-.09,-1.0),(.80,-.69),(1,.06),
             (.73,.83),(-.24,.94),(-.84,.65)]
    for cx,cy,a in [(-27,19,.47),(-18,26,.36),(-5,29,.28),(9,31,.29),
                    (37,9,-1.26),(35.8,-3.3,-.75),(24,-19,-.45)]:
        ca,sa=cos(a),sin(a)
        for i in range(10):
            along=rng.uniform(-4.4,4.4)
            across=rng.uniform(-2.2,2.4)
            x,y=cx+ca*along-sa*across,cy+sa*along+ca*across
            span=rng.uniform(.72,2.0) if i<6 else rng.uniform(.26,.65)
            wide=span*rng.uniform(.39,.66)
            size=span*rng.uniform(.32,.68)
            roof=hillside(x,y)+size
            rings=[]
            for step,spread in [(0,.81),(1,1.),(2,.78)]:
                ring=[]
                for u,v in outline:
                    xx=x+(u*ca*span-v*sa*wide)*spread
                    yy=y+(u*sa*span+v*ca*wide)*spread
                    crown=roof+span*(.23*u+.10*v)
                    z=min(hillside(xx,yy),crown-size)-.24 if not step else crown-size*(.62 if step==1 else 0)
                    ring.append((xx,yy,z))
                rings.append(ring)
            mesh.loft(rings,scree,[scree,crust if i%4==0 else gneiss])

    # Paired lips converge into a hairline at both ends. The exposed face
    # rises from the existing trough; a deck-width notch keeps the bridge's
    # landings and feet free. Depth comes from real sloping ice walls.
    rows_by_side = {1:[], -1:[]}
    for i in range(51):
        t=i/50
        x=15.4+26.8*t
        y=-glacier_fault(x)
        taper=sin(pi*t)**.73
        for side,rows in rows_by_side.items():
            # The face starts below the cut and steepens into a broken
            # serac. Keep the two banks distinct right through the throat.
            inner=.38+.49*taper+.13*sin(i*.92+.81*side)
            outer=1.94+2.15*taper+.31*sin(i*.37)
            relief=(1.49+.70*sin(i*.39+side)+.23*sin(i*1.71))*taper
            clearance=1-.90*exp(-((x-28.75)/2.05)**2)
            row=[]
            # Cut an overhang into the blue face. Its height follows the
            # shoulder, so the rim cannot fold down over the inner wall.
            shoulder=ground(x,y+side*(inner+.86))+relief*clearance
            toe=ground(x,y+side*inner)-.44
            rise=max(.58,shoulder-toe)
            for off,h in [(0,0),(.09,.27),(.29,.57),(.16,.76),(.39,.91),(.58,.98),(.86,1.)]:
                row.append((x,y+side*(inner+off),toe+rise*h))
            for off,h in [(.89*outer,.44*relief*clearance),(outer,-.37)]:
                yy=y+side*off
                row.append((x,yy,ground(x,yy)+h))
            rows.append(row)
    for rows in rows_by_side.values():
        strip(rows,[[ice,ice,ice,ice,crust,snow,snow,crust]]*(len(rows)-1))

    # Buried Quonset core store at the outer end of the lab's service path.
    # A level floor rests on a plinth which follows the slope at each corner.
    px,py=-22.2,12.5
    floor=max(ground(px+d,py+w) for d in (-4.2,0,4.2) for w in (-2.3,0,2.3))+.16
    footprint=[(-4.3,-1.96),(-4,-2.36),(4,-2.36),(4.34,-1.96),
               (4.34,1.96),(4,2.36),(-4,2.36),(-4.3,1.96)]
    mesh.loft([[(px+d,py+w,ground(px+d,py+w)-.40) for d,w in footprint],
               [(px+d,py+w,floor-.13) for d,w in footprint],
               [(px+d*.98,py+w*.98,floor) for d,w in footprint]],alloy,[scree,alloy])
    # Snow packs against the exposed foundations, with a shallower apron at
    # the door. Extend the foot a little below the surveyed ground surface.
    berm=[]
    for spread,h in [(1.74,-.45),(1.38,.35),(1.12,.77),(.995,.95)]:
        ring=[]
        for d,w in footprint:
            dx=d*(spread if d<0 else 1+(spread-1)*.28)
            yy=py+w*spread
            xx=px+dx
            low=ground(xx,yy)
            ring.append((xx,yy,low+h if h<0 else low+(floor-low+.13)*h))
        berm.append(ring)
    strip([r+[r[0]] for r in berm],[[crust]*8,[snow]*8,[snow]*8])

    def arch(d,r,flatten=1.):
        return [(px+d,py+r*cos(j*pi/16),floor+.09+r*flatten*sin(j*pi/16)) for j in range(17)]
    hoops=[arch(d,2.15) for d in (-3.92,-2.61,-1.30,0,1.30,2.61,3.92)]
    strip(hoops,[[red if j<4 or j>12 else alloy for j in range(16)]]*6)
    for d in (-3.92,-2.61,-1.30,0,1.30,2.61,3.92):
        mesh.cable([(*p,.083) for p in arch(d,2.18)],alloy,7)
    for end in (-3.92,3.92):
        points=arch(end,2.15)
        start=len(mesh.vertices)
        mesh.vertices.extend(points)
        mesh.face(tuple(range(start,start+17)),red)
    # Asymmetric snow pillow over the leeward ribs, scalloped at its edge.
    drifts=[]
    for i in range(18):
        d=-3.90+7.82*i/17
        row=[]
        for j in range(8):
            a=.57+.14*sin(i*.73)+(1.46+.15*cos(i*.55))*j/7
            r=2.19+.23*sin(pi*j/7)*(.75+.25*cos(i*.58))
            row.append((px+d,py+r*cos(a),floor+.09+r*sin(a)))
        drifts.append(row)
    strip(drifts,[[snow]*7]*17)

    def panel(x,y,z,dx,dy,dz,mat):
        mesh.loft([[(x+a*dx,y+b*dy,z+h) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                   for h in (0,dz)],mat)
    panel(px+3.99,py,floor+.07,.11,.82,1.88,alloy)
    panel(px+4.12,py,floor+.09,.045,.66,1.72,door)
    panel(px+4.18,py,floor+1.07,.031,.47,.36,amber)
    for w in (-1.36,1.36):
        panel(px+4.,py+w,floor+.61,.11,.31,.43,amber)
    # Compressed snow ramp from the station side. Project every edge onto
    # the local terrain, blending into the entrance landing at the top.
    trail=[]
    for i in range(18):
        t=i/17
        x=px+4.32+4.48*t
        y=py+.69*sin(pi*t)+1.48*t
        row=[]
        for w in (-.92,-.76,.76,.92):
            yy=y+w
            h=max(ground(x,yy)+.055,(1-t)*floor+t*ground(x,yy))
            row.append((x,yy,h+(.11 if abs(w)>.8 else .025)))
        trail.append(row)
    strip(trail,[[snow,crust,snow]]*17)

    # Dog-leg companionway up to the west catwalk. Both flights have steel
    # stringers, individual treads and an intermediate landing on four piles.
    tread=paint('Archive stair tread',(.172,.233,.251),.54,.48)
    def stairs(x,y,direction,run,bottom,top):
        steps=15
        for j in range(steps):
            yy=y+direction*run*(j+.5)/steps
            z=bottom+(top-bottom)*(j+1)/steps
            panel(x,yy,z-.085,.51,run/steps*.49,.085,tread)
        for side in (-.49,.49):
            xx=x+side
            def rail(a,b,r):
                mesh.cable([(*a,r),(*b,r)],alloy,6)
            rail((xx,y,bottom-.09),(xx,y+direction*run,top-.09),.095)
            rail((xx,y,bottom+.86),(xx,y+direction*run,top+.86),.045)
            for t in (0,.34,.67,1):
                yy=y+direction*run*t
                z=bottom+(top-bottom)*t
                rail((xx,yy,z-.07),(xx,yy,z+.88),.042)
    base_y=12.40
    stair_x=-16.95
    base_z=ground(stair_x,base_y)+.10
    landing=-7.55
    stairs(stair_x,base_y,-1,4.76,base_z,landing)
    panel(-16.24,7.26,landing-.19,1.28,.45,.19,tread)
    for xx in (-17.32,-15.15):
        for yy in (6.94,7.57):
            z=ground(xx,yy)
            mesh.cable([(xx,yy,z-.23,.095),(xx,yy,landing-.18,.095)],alloy,6)
    stairs(-15.53,7.65,1,5.00,landing,-4.47)

    markers=[(-17.40,13.55),(-14.35,12.95),(21.0,-3.50),(35.2,-4.32)]
    for x,y in markers:
        z=ground(x,y)
        mesh.cable([(x,y,z-.19,.063),(x+.07,y,z+1.8,.044),(x+.10,y,z+2.50,.037)],alloy,7)
        rows=[]
        for u in (0,.25,.5,.75,1.):
            xx=x+.10+u*1.10
            yy=y+.17*sin(5.1*u)
            rows.append([(xx,yy,z+2.40-.26*u-.44*(1-u)),(xx,yy,z+2.44-.23*u)])
        strip(rows,[[flag]]*4)

    base=min(p[2] for p in mesh.vertices)
    mesh.vertices=[(x,y,h-base) for x,y,h in mesh.vertices]
    name='frost-cirque'
    model=mesh.object(name)
    finish_surface(model,reach=.6)
    for poly in model.data.polygons:
        material=model.data.materials[poly.material_index]
        if material in (snow,crust,gneiss):
            poly.use_smooth=True
        if material==flag:
            x,y=min(markers,key=lambda p: hypot(poly.center.x-p[0],poly.center.y-p[1]))
            for idx in poly.loop_indices:
                v=model.data.vertices[model.data.loops[idx].vertex_index].co
                model.data.uv_layers.active.data[idx].uv=((v.x-x-.10)/1.10,(v.z+base-ground(x,y))/2.5)
    export_model(model,12500,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    print(f'{name} anchor {base:.4f}, archive floor {floor:.3f}')


if __name__=='__main__':
    build()
