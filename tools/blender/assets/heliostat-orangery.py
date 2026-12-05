"""Northern garden: stone terraces, espalier rows and a glazed winter house."""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    folder=MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/'heliostat-terrain.blend')) as (_,target):
        target.meshes=['heliostat-terrain']
    terrain=target.meshes[0]
    bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],[tuple(f.vertices) for f in terrain.polygons])
    bpy.data.meshes.remove(terrain)
    def ground(x,y):
        return bed.ray_cast((x,y,100),(0,0,-1))[0].z-40

    mesh=Sculpture()
    rng=Random(692)
    stone=paint('Terrace honey limestone',(.295,.212,.133),.035,.85)
    chalk=paint('Weathered travertine coping',(.445,.342,.218),.035,.76)
    clay=paint('Warm marl bank',(.161,.116,.067),.025,.91)
    sod=paint('Orchard herb carpet',(.139,.177,.056),.02,.92)
    gravel=paint('Walk of crushed limestone',(.32,.259,.166),.025,.90)
    posts=paint('Orangery verdigris',(.063,.151,.127),.47,.54)
    lead=paint('Slate bronze trim',(.127,.096,.067),.45,.49)
    copper=paint('Hammered copper lantern',(.38,.206,.105),.47,.44)
    glass=paint('Orangery bottle glass',(.085,.213,.186),.36,.27)
    sky=paint('Orangery clerestory glass',(.173,.323,.289),.32,.30)
    wood=paint('Espalier orchard bark',(.128,.084,.046),.04,.87)
    leaf=paint('Bitter orange foliage',(.095,.174,.059),.02,.78)
    sage=paint('Citrus sunlit tips',(.177,.237,.079),.03,.72)
    fruit=paint('Bitter orange fruit',(.59,.247,.037),.05,.60)
    def block(x,y,z,rx,ry,h,mat,cap=None):
        bevel=min(.09,rx*.19,ry*.19,h*.22)
        rings=[]
        for w,d,height in [(rx,ry,z),(rx,ry,z+h-bevel),(rx-bevel,ry-bevel,z+h)]:
            c=min(w,d)*.15
            rings.append([(x+a,y+b,height) for a,b in
                         [(-w+c,-d),(w-c,-d),(w,-d+c),(w,d-c),(w-c,d),(-w+c,d),(-w,d-c),(-w,-d+c)]])
        mesh.loft(rings,mat,[mat,cap or mat])
    def pipe(points,r,mat,sides=6):
        mesh.cable([(*point,r) for point in points],mat,sides)
    def bend(x):
        return .72*sin(x*.21)+.36*cos(x*.36)

    # Three continuous benches step uphill. The retaining face, soil and
    # walk are cross-sections of one landform, ending below the surveyed slope.
    levels=[(-16,14,20.6,3.8,-12.1),(-14,14,24.3,3.8,-10.65),(-12,13,28,5.1,-9.20)]
    for tier,(left,right,front,depth,z) in enumerate(levels):
        sections=[]
        bays=round((right-left)/1.8)
        for j in range(bays+1):
            x=left+(right-left)*j/bays
            y=front+bend(x)
            end=min(1.,j/2,(bays-j)/2)
            edge=y+.76*(1-end)
            back=y+depth-.54*(1-end)
            rear=back+(3.7 if tier==2 else .6)
            sections.append([(x,edge-.21,ground(x,edge-.21)-.35),(x,edge-.14,z-.35),
                             (x,edge-.19,z-.22),(x,edge-.19,z-.08),(x,edge+.04,z),
                             (x,edge+1.23,z),(x,back,z),(x,rear,ground(x,rear)-.34)])
        start=len(mesh.vertices)
        n=len(sections[0])
        for j,row in enumerate(sections):
            mesh.vertices.extend(row)
            a=start+j*n
            if j:
                for k,mat in enumerate([stone,stone,chalk,chalk,gravel,sod,clay]):
                    mesh.face((a-n+k,a+k,a+k+1,a-n+k+1),mat)
            if j in (0,bays):
                mesh.face(tuple(range(a,a+n)),stone)
        # Buttresses mark alternate bays. They continue down to real earth.
        for j in range(1,bays,2):
            x=sections[j][0][0]
            if abs(x+5.8)<1.9:continue
            y=front+bend(x)-.27
            foot=ground(x,y)-.25 if tier==0 else levels[tier-1][-1]-.22
            if foot<z-.25:
                block(x,y,foot,.24,.31,z-.13-foot,stone,chalk)
    # One stair climbs from the collector promenade to the winter house.
    sx=-5.8
    for tier in (1,2):
        front=levels[tier][2]+bend(sx)
        low,high=levels[tier-1][-1],levels[tier][-1]
        for step in range(8):
            top=low+(high-low)*(step+1)/8
            block(sx,front-2.65+.37*step,low-.08,1.05,.20,top-low+.08,stone,chalk)
        for side in (-1,1):
            pipe([(sx+side*1.14,front-2.73,low+.70),(sx+side*1.14,front,high+.70)],.062,posts)
            for d,h in [(-2.70,low),(0,high)]:
                pipe([(sx+side*1.14,front+d,h),(sx+side*1.14,front+d,h+.72)],.067,posts)

    # Taper the approach into the existing collector's outer paving.
    walk=[]
    for i in range(14):
        t=i/13
        x=-11.2+5.4*t
        y=16.1+(20.95+bend(sx)-16.1)*t-.71*sin(t*tau/2)
        row=[]
        for d in (-.77,.77):
            xx,yy=x-.62*d,y+.78*d
            h=max(ground(xx,yy)+.06,levels[0][-1]+.045 if t>.85 else -40)
            row.append((xx,yy,h))
        walk.append(row)
    for a,b in zip(walk,walk[1:]):
        base=len(mesh.vertices)
        mesh.vertices.extend([a[0],b[0],b[1],a[1]])
        mesh.face(tuple(range(base,base+4)),gravel)

    # Narrow glass wings feed a taller, octagonal lantern at the stair head.
    gy=30.35
    floor=levels[2][-1]
    for x0,x1 in [(-10.8,-7.10),(-4.50,6.6)]:
        width=x1-x0
        block((x0+x1)/2,gy,floor-.13,width/2,1.60,.67,stone,chalk)
        bays=round(width/1.30)
        for i in range(bays):
            a=x0+width*i/bays
            b=x0+width*(i+1)/bays
            for side in (-1,1):
                verts=[(a,gy+side*1.45,floor+.51),(b,gy+side*1.45,floor+.51),
                       (b,gy+side*1.45,floor+2.25),(a,gy+side*1.45,floor+2.25),
                       (a,gy,floor+3.45),(b,gy,floor+3.45)]
                k=len(mesh.vertices)
                mesh.vertices.extend(verts)
                mesh.face(tuple(k+j for j in [0,1,2,3]),glass)
                if side<0 and i in (1,4,6):
                    # The bottom rail lifts away from the eave. Leave a
                    # real opening under this pane with a slender stay.
                    s=len(mesh.vertices)
                    mesh.vertices.extend([(a,gy-1.72,floor+2.86),(b,gy-1.72,floor+2.86)])
                    mesh.face((s,s+1,k+5,k+4),sky)
                    pipe([verts[3],mesh.vertices[s],mesh.vertices[s+1]],.052,copper)
                    pipe([mesh.vertices[s],verts[4]],.048,posts)
                else:
                    mesh.face(tuple(k+j for j in [3,2,5,4]),sky if (i+side)%5==0 else glass)
                pipe([verts[0],verts[3],verts[4]],.049,posts)
        for side in (-1,1):
            for d,h in [(1.45,1.45),(1.45,2.25),(.67,2.90)]:
                pipe([(x0,gy+d*side,floor+h),(x1,gy+d*side,floor+h)],.047,posts)
        pipe([(x0,gy,floor+3.45),(x1,gy,floor+3.45)],.096,copper)
        for x in (x0,x1):
            base=len(mesh.vertices)
            mesh.vertices.extend([(x,gy+d,floor+h) for d,h in [(-1.45,.54),(1.45,.54),(1.45,2.25),(0,3.45),(-1.45,2.25)]])
            mesh.face(tuple(range(base,base+5)),glass)
            pipe([(x,gy-1.45,floor+.54),(x,gy-1.45,floor+2.25),(x,gy,floor+3.45),
                  (x,gy+1.45,floor+2.25),(x,gy+1.45,floor+.54)],.072,posts)
    profile=[(-.10,1.98),(.49,1.98),(.60,1.86),(2.86,1.86),(2.97,1.99),
             (3.15,2.04),(4.16,1.28),(4.36,.92),(4.44,.63),(5.02,.60),(5.13,.73),(5.57,.14)]
    mesh.lathe([(sx,gy,floor+h,r,r) for h,r in profile],stone,8,phase=tau/16,
               bands=[stone,chalk,sky,posts,copper,glass,posts,copper,sky,posts,copper])
    for i in range(8):
        a=(i+.5)*tau/8
        pipe([(sx+r*cos(a),gy+r*sin(a),floor+h) for h,r in profile[2:8]],.083,posts)
    # Oak double doors, fanlight and broad entrance landing face the stair.
    block(sx,gy-1.85,floor-.03,1.11,.50,.23,stone,chalk)
    for side in (-1,1):
        block(sx+side*.37,gy-1.77,floor+.19,.35,.10,1.72,wood)
        block(sx+side*.37,gy-1.88,floor+.92,.22,.036,.70,glass)

    def citrus(x,y,z,s):
        lean=rng.uniform(-.26,.26)
        pipe([(x,y,z-.06),(x+.10,y,z+.77*s),(x+lean,y,z+1.5*s)],.15*s,wood,7)
        for j in range(4):
            a=j*tau/3+.36*x
            reach=(.75 if j<3 else .09)*s
            cx,cy=x+lean+reach*cos(a),y+reach*sin(a)
            cz=z+s*(1.71+(.54 if j==3 else rng.uniform(-.15,.14)))
            pipe([(x+lean,y,z+1.1*s),(cx,cy,cz)],.084*s,wood)
            rings=[]
            for h,r in [(-.47,.55),(-.11,1.),(.36,.79),(.62,.27)]:
                rings.append([(cx+s*r*cos(k*tau/8+a)*(1+.09*sin(k*2+j)),
                              cy+s*r*.82*sin(k*tau/8+a),cz+s*(h+.10*sin(k+j))) for k in range(8)])
            mesh.loft(rings,leaf,[leaf,sage if j%3==0 else leaf,sage])
            if j<3:
                fx,fy=cx+s*.79*cos(a),cy+s*.61*sin(a)
                mesh.lathe([(fx,fy,cz+s*h,s*r,s*r) for h,r in [(-.23,.05),(-.08,.16),(.055,.13),(.11,.04)]],fruit,7)
    for x in (-12.4,-9.3,-1.7,1.6,5.3,8.9,12):
        y=24.3+bend(x)+2.19
        citrus(x,y,-10.65,rng.uniform(.78,1.13))
    for x in (-13.6,-9.8,.4,4.2,8.0,12.0):
        y=20.6+bend(x)+2.12
        block(x,y,-12.14,1.25,.68,.22,clay,sod)
        citrus(x,y,-11.94,rng.uniform(.62,.83))

    # Across the valley an intake on the upper ravine ledge lifts water to
    # a header. An arched conduit then falls gently to the millrace lip.
    # Space is in Blender metres. Its final centreline follows the existing
    # waterworks' local X axis through the yawed and scaled mill model.
    water=paint('Garden running water',(.026,.167,.144),.23,.26)
    stations=[(28.1,12.4),(31.95,9.12),(34.30,5.04),(36.1,.22),
              (36.20,-4.58),(35.04,-8.70),(32.43,-12.17),(28.78,-10.13)]
    lengths=[0.]
    for (x,y),(xx,yy) in zip(stations,stations[1:]):
        lengths.append(lengths[-1]+hypot(xx-x,yy-y))
    heights=[-2.67+.94*(1-d/lengths[-1]) for d in lengths]
    cross=[]
    for i,(x,y) in enumerate(stations):
        ax,ay=stations[max(0,i-1)]
        bx,by=stations[min(i+1,len(stations)-1)]
        length=hypot(bx-ax,by-ay)
        cross.append((-(by-ay)/length,(bx-ax)/length))
    def ledge(i,side,dz):
        x,y=stations[i]
        nx,ny=cross[i]
        return (x+side*nx,y+side*ny,heights[i]+dz)
    for i,((x,y),(xx,yy)) in enumerate(zip(stations,stations[1:])):
        # A continuous U-channel with wet floor and light slab edge.
        section=[(-1.04,-.79),(-1.14,-.64),(-1.14,.20),(-1.04,.28),(-.83,.28),
                 (-.79,-.08),(.79,-.08),(.83,.28),(1.04,.28),(1.14,.20),(1.14,-.64),(1.04,-.79)]
        mesh.loft([[ledge(j,d,h) for d,h in section] for j in (i,i+1)],stone)
        for side in (-1,1):
            mesh.loft([[ledge(j,side*d,h) for d,h in [(.82,.24),(1.15,.22),(1.14,.33),(.81,.33)]]
                       for j in (i,i+1)],chalk)
        v=len(mesh.vertices)
        mesh.vertices.extend([ledge(i,-.80,.012),ledge(i+1,-.80,.012),ledge(i+1,.80,.012),ledge(i,.80,.012)])
        mesh.face(tuple(range(v,v+4)),water)
        length=hypot(xx-x,yy-y)
        ux,uy=(xx-x)/length,(yy-y)/length
        h=min(heights[i:i+2])
        def vault(t,w,z):
            return (x+ux*t-uy*w,y+uy*t+ux*w,z)
        sill=h-3.72
        for j in range(9):
            loops=[]
            for a in (pi*j/9+.008,pi*(j+1)/9-.008):
                d=length*.5+(length*.5-.48)*cos(a)
                soffit=sill+2.23*sin(a)
                loops.append([vault(d,w,z) for w,z in [(-.83,soffit),(.83,soffit),
                              (.83,h-.74),(-.83,h-.74)]])
            mesh.loft(loops,chalk if j==4 else stone)
        if i<len(stations)-1:
            foot=ground(x,y)-.67
            block(x,y,foot,.88,1.05,sill-foot+.08,stone,chalk)
            block(x,y,sill-.22,1.,1.15,.36,stone,chalk)
    hx,hy=stations[0]
    top=heights[0]
    foot=min(ground(hx+dx,hy+dy) for dx in (-1.6,1.6) for dy in (-1.6,1.6))-.45
    block(hx,hy,foot,1.73,1.66,top-foot-.18,stone,chalk)
    block(hx,hy,top-.24,1.84,1.79,.21,lead,water)
    block(hx-1.74,hy,top-.045,.12,1.75,.39,stone,chalk)
    block(hx+1.74,hy+.89,top-.045,.12,.87,.39,stone,chalk)
    block(hx,hy+1.67,top-.045,1.73,.12,.39,stone,chalk)
    # Goose-neck intake dips into the authored terrace spring. Its collar
    # and brass housing distinguish pressure lift from gravity conveyance.
    pipe([(24.68,11.96,-5.69),(24.68,11.96,-4.35),(25.1,12.04,-4.02),
          (26.15,12.26,-4.02),(26.42,12.30,-3.76),(26.42,12.30,top+.71),
          (26.76,12.32,top+1.03),(27.56,12.32,top+1.03),(27.83,12.32,top+.73),
          (27.83,12.32,top+.04)],.29,posts,12)
    mesh.lathe([(26.42,12.30,z,r,r) for z,r in [(-3.78,.44),(-3.67,.53),(-3.39,.53),(-3.29,.40)]],
               lead,16,bands=[copper,lead,copper])
    # A descending orchard walk ties the collector landing to the old grove.
    # The low wall on the valley side also retains the walking surface.
    rows=[]
    outer=[]
    for j in range(19):
        t=j/18
        x=-12.94-4.9*t-.95*sin(pi*t)
        y=11.15-10.83*t
        z=-8.79-1.46*t
        row=[]
        for w in (-1.,-.85,.85,1.):
            xx=x+w
            row.append((xx,y,max(z,ground(xx,y)+.095)))
        rows.append(row)
        ox=x-1.06
        floor=ground(ox,y)-.25
        edge=max(z,ground(ox,y)+.10)
        outer.append([(ox+dx,y,h) for dx,h in [(-.29,floor),(-.24,edge+.28),(-.29,edge+.36),
                      (-.28,edge+.47),(.20,edge+.47),(.22,edge+.36),(.16,edge+.28),(.16,floor)]])
        if j in (2,7,12,17):
            block(ox,y,floor,.37,.38,edge+.77-floor,stone,chalk)
    for a,b in zip(rows,rows[1:]):
        v=len(mesh.vertices)
        mesh.vertices.extend(a+b)
        for k,finish in enumerate([chalk,gravel,chalk]):
            mesh.face((v+k,v+4+k,v+5+k,v+k+1),finish)
    mesh.loft(outer,stone)
    name='heliostat-orangery'
    base=min(p[2] for p in mesh.vertices)
    mesh.vertices=[(x,y,h-base) for x,y,h in mesh.vertices]
    model=mesh.object(name)
    finish_surface(model,reach=.38)
    export_model(model,18500,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    print(f'{name} anchor {base:.4f}')


if __name__=='__main__':
    build()
