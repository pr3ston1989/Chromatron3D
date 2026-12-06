"""Broken geodes exposed by erosion along the cavern floor."""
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


def build():
    reset_scene()
    folder=MODELS/'scenery'
    with bpy.data.libraries.load(str(folder/'grotto-terrain.blend')) as (_,lib):
        lib.meshes=['grotto-terrain']
    terrain=lib.meshes[0]
    bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                             [tuple(p.vertices) for p in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    def floor(x,y):
        return bed.ray_cast((x,y,80),(0,0,-1))[0].z-40

    mesh=Sculpture()
    rng=Random(3908)
    basalt=paint('Vesicular host basalt',(.068,.070,.103),.09,.84)
    ash=paint('Exposed tuff',(.124,.114,.151),.055,.79)
    plum=paint('Chalcedony rind',(.215,.146,.204),.11,.48)
    opal=paint('Pale agate band',(.423,.349,.385),.17,.40)
    quartz=paint('Smoky quartz lining',(.073,.057,.134),.22,.39)
    violet=paint('Zoned iris quartz',(.228,.105,.347),.25,.25)
    tip=paint('Clear lilac termination',(.382,.258,.482),.21,.20)
    silk=paint('Cave silk',(.139,.264,.253),.12,.41)
    glow=paint('Luminous cave pearls',(.145,.590,.493),.06,.28,.62)
    water=paint('Geode falling drops',(.215,.531,.548),.18,.19,.32)
    falls={}

    def prism(root,axis,h,r,phase):
        axis=Vector(axis).normalized()
        tangent=axis.cross(Vector((0,1,0))).normalized()
        cross=axis.cross(tangent)
        rings=[]
        for dz,rad,twist in [(0,.80,0),(.27,1,.04),(.70,.97,.05),(.79,.92,.05),(1,.055,.18)]:
            row=[]
            for k in range(6):
                a=tau*k/6+phase+twist
                p=Vector(root)+axis*(h*dz)+(tangent*cos(a)+cross*sin(a))*(r*rad)
                row.append(tuple(p))
            rings.append(row)
        mesh.loft(rings,quartz,[quartz,violet,plum,tip])

    def bank(cx,cy,angle,rx,ry,height,phase):
        # A shell with an eroded front lip and a deep, shaded back wall.
        # Every foot reaches its own terrain sample, including across slopes.
        def point(a,r):
            scallop=1+.088*sin(3*a+phase)+.061*cos(5*a+.6)+.026*sin(9*a)
            u,v=rx*scallop*r*cos(a),ry*scallop*r*sin(a)
            return cx+cos(angle)*u-sin(angle)*v,cy+sin(angle)*u+cos(angle)*v

        def crown(a):
            return .20+.80*(.5+.5*sin(a))**.81

        sides=40
        rings=[]
        profile=[(1.07,-.24),(1,.17),(.97,.48),(.91,.70),(.88,.77),(.85,.81),
                 (.81,.84),(.78,.81),(.74,.72),(.68,.42),(.54,.18),(.27,.072),(.04,.052)]
        for r,level in profile:
            row=[]
            for j in range(sides):
                a=tau*j/sides
                x,y=point(a,r)
                row.append((x,y,floor(x,y)+height*level*crown(a)))
            rings.append(row)
        mesh.loft(rings,basalt,[basalt,ash,basalt,plum,opal,plum,opal,quartz,quartz,violet,quartz,quartz])
        # Crystals grow into the cavity, following the edge and clustering
        # around parent prisms. The broken mouth exposes individual facets.
        for j in range(34):
            a=tau*(j+rng.uniform(-.24,.24))/34
            x,y=point(a,.66)
            z=floor(x,y)+height*.34*crown(a)
            cluster=.68+.27*sin(a*3+phase)+.36*(.5+.5*cos(a-1.6))**4
            direction=Vector((cx-x,cy-y,0)).normalized()
            for k in range(rng.randint(2,4)):
                dx,dy=rng.uniform(-.20,.20),rng.uniform(-.20,.20)
                h=height*rng.uniform(.17,.57)*(.74+.26*crown(a))*cluster
                prism((x+dx,y+dy,z-.18),(direction.x*.63+dx,direction.y*.63+dy,1),
                      h,max(.09,h*rng.uniform(.18,.30)),a+k)
        # Mineral blades fallen from the shattered side sit in a talus apron.
        for j in range(29):
            a=rng.uniform(-pi*.98,.06)
            x,y=point(a,rng.uniform(1.02,1.42))
            size=rng.uniform(.16,.63)
            outline=[(size*cos(k*tau/6+a)*rng.uniform(.8,1.25),
                      size*sin(k*tau/6+a)*rng.uniform(.54,.89)) for k in range(6)]
            mesh.loft([[(x+s*u,y+s*v,floor(x+s*u,y+s*v)+size*h) for u,v in outline]
                       for s,h in [(1,-.28),(.99,.16),(.74,.42)]],ash,[basalt,plum if j%5==0 else ash])

        # A fractured shelf overhangs the upper wall. Dew beads hang on
        # threads of different lengths; their upper ends sit inside the lip.
        def ledge(t):
            a=.68+1.66*t
            x,y=point(a,.78)
            return x,y,floor(x,y)+height*crown(a)*.95
        lining=BVHTree.FromPolygons(mesh.vertices,mesh.faces)
        rows=[]
        for i in range(15):
            t=i/14
            a=.68+1.66*t
            x,y,z=ledge(t)
            w=.14+.85*sin(pi*t)**.65
            section=[]
            for r,h in [(1.02,-.24),(.89,-.06),(.66,0),(.60,-.055),(.63,-.14),(.87,-.21)]:
                xx,yy=point(a,.78+(r-.78)*w)
                section.append((xx,yy,z+height*h*w))
            rows.append(section)
        mesh.loft(rows,basalt)
        for i in range(22):
            t=rng.uniform(.09,.91)
            a=.68+1.66*t
            x,y,z=ledge(t)
            w=.14+.85*sin(pi*t)**.65
            x,y=point(a,.78+(.635-.78)*w)
            z-=height*.105*w
            end=z-height*rng.uniform(.16,.40)
            mesh.cable([(x,y,z,.030),(x+.035,y,end,.016)],silk,4)
            radius=rng.uniform(.046,.095)
            mesh.lathe([(x+.035,y,end+dz*radius,r*radius,r*radius)
                        for dz,r in [(-1.3,.16),(-.49,.88),(.08,1),(.80,.32)]],glow,7)
            if i%2==0:
                # The fall ends on the actual quartz face directly below
                # this thread. Store its travel and phase in the drop UVs.
                xx=x+.035
                impact=lining.ray_cast((xx,y,end-.14),(0,0,-1))[0]
                bottom=max(floor(xx,y),impact.z if impact else -40)+.085
                travel=end-.11-bottom
                if travel>.28:
                    first=len(mesh.vertices)
                    mesh.lathe([(xx,y,end-.11+dz,.083*r,.083*r) for dz,r in
                                [(-.081,.19),(-.032,1),(.043,.77),(.14,.16)]],water,7)
                    falls[first,len(mesh.vertices)]=rng.random()

    # Blender Y points north. The second cavity opens towards the portrait
    # view; the larger western exposure borders the natural pump inlet.
    bank(-28.2,-5.3,-.50,5.9,3.8,5.2,.25)
    bank(5.8,27.0,-.99,5.3,3.1,4.5,2.1)
    bank(18.5,-17.2,-.18,4.1,2.65,3.75,4.3)
    # Flowstone aprons follow the fracture behind each cavity. Eroded
    # doorways separate the hanging folded sheet from the lower ribs.
    amber=paint('Honey calcite folds',(.348,.239,.179),.12,.51)
    cream=paint('Translucent calcite lip',(.426,.345,.280),.17,.44)
    undercut=paint('Wet basalt recess',(.058,.063,.078),.08,.61)
    def curtain(start,control,end,height,width,doors):
        ax,ay=start
        bx,by=control
        cx,cy=end
        count=61
        rows=[]
        for i in range(count):
            t=i/(count-1)
            x=(1-t)**2*ax+2*t*(1-t)*bx+t*t*cx
            y=(1-t)**2*ay+2*t*(1-t)*by+t*t*cy
            dx=(1-t)*(bx-ax)+t*(cx-bx)
            dy=(1-t)*(by-ay)+t*(cy-by)
            length=(dx**2+dy**2)**.5
            nx,ny=-dy/length,dx/length
            taper=.10+.90*sin(pi*t)**.66
            pleat=(.5+.5*cos(69*t+2.7*sin(12*t)+sin(21*t)))**1.25
            bedding=.11*sin(23*t+.6)+.072*sin(47*t)+.045*cos(83*t)
            heightHere=height*taper*(.88+.09*cos(11*t)+.06*sin(19*t)+bedding)
            arch=max(max(0.,1.-((t-at)/radius)**2)**.65 for at,radius in doors)
            span=width*(.36+.64*taper)
            row=[]
            for d,z in [(-.98,-.25),(-.83,.34),(-.59,.78),(-.29,.94),
                        (-.08,.99),(.10,.96),(.29,.83),(.42,.75),(.39,.66),
                        (.29,.52),(.18,.37),(.11,.23),(.04,.11),(-.06,.02)]:
                # The broken edge hangs clear across the arch. On the flanks
                # its ribs reach the floor and close the opening at both ends.
                face=max(0.,1.-abs(z-.5)*1.5) if d>0 else 0
                rib=sin(44*t+.8*sin(19*t)+1.4*z)+.45*sin(81*t-1.6*z)
                shift=span*d+pleat*.79*taper*face+rib*.40*taper*abs(d)
                px,py=x+nx*shift,y+ny*shift
                lift=arch*max(0.,(.71-z)) if d>-.10 else 0.
                step=.25*taper*max(0.,z)*sin(39*t+2.6*d)
                row.append((px,py,floor(px,py)+heightHere*(z+lift)+step-.16*(1-arch)))
            rows.append(row)
        first=len(mesh.faces)
        mesh.loft(rows,basalt)
        for j in range(count-1):
            bed=ash if sin(j*.43)+.55*cos(j*.79)>.3 else basalt
            for k,mat in enumerate([basalt,bed,bed,ash,bed,amber,cream,amber,amber,
                                    cream if j%9<3 else amber,amber,plum,undercut,basalt]):
                if mat not in mesh.palette:
                    mesh.palette.append(mat)
                mesh.finishes[first+1+j*14+k]=mesh.palette.index(mat)
    curtain((-25,-2),(-25,13),(-14,22),4.8,4.1,[(.34,.10),(.72,.09)])
    curtain((1,23),(14,30),(25,17),6.3,4.8,[(.41,.11),(.73,.085)])
    curtain((20,-21),(26,-16),(26,-5),4.2,3.6,[(.58,.15)])
    base=min(z for x,y,z in mesh.vertices)
    mesh.vertices=[(x,y,z-base) for x,y,z in mesh.vertices]
    obj=mesh.object('grotto-geode-banks')
    finish_surface(obj,reach=.38)
    # Sample the finished mesh, including the flowstone and nearby banks.
    # Use the bead center and both sides of the exported mineral facets.
    data=obj.data
    data.calc_loop_triangles()
    stone=[tuple(tri.vertices) for tri in data.loop_triangles
           if data.materials[tri.material_index] not in (water,glow,silk)]
    surface=BVHTree.FromPolygons([v.co.copy() for v in data.vertices],stone,all_triangles=True)
    drop_uv={}
    for (first,last),phase in falls.items():
        points=[data.vertices[i].co for i in range(first,last)]
        x,y=[(min(p[k] for p in points)+max(p[k] for p in points))*.5 for k in (0,1)]
        start=min(p.z for p in points)
        hit=surface.ray_cast((x,y,start-.005),(0,0,-1))[0]
        bottom=max(floor(x,y)-base,hit.z if hit else -100)
        for i in range(first,last):
            drop_uv[i]=(max(0,start-bottom),phase)
    uv=obj.data.uv_layers.active.data
    for poly in obj.data.polygons:
        if obj.data.materials[poly.material_index]==water:
            for idx in poly.loop_indices:
                uv[idx].uv=drop_uv[obj.data.loops[idx].vertex_index]
    export_model(obj,34000,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)
    print(f'Geode anchor {base:.4f}')


if __name__=='__main__':
    build()
