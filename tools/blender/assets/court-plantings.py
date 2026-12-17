"""Plant the mill walk and the sanctuary moon garden on their sculpted ground."""
from math import cos, sin, tau, hypot, atan2
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

FOLDER = MODELS / 'scenery'


def build(world):
    reset_scene()
    garden = world == 'heliostat'
    rng = Random(317 if garden else 477)
    rand = rng.uniform
    with bpy.data.libraries.load(str(FOLDER / (world + '-terrain.blend'))) as (_, data):
        data.meshes = [world + '-terrain']
    terrain = data.meshes[0]
    surface = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                                   [tuple(poly.vertices) for poly in terrain.polygons])
    bpy.data.meshes.remove(terrain)

    # Sites use the game's X/Z plan. Heights and bases follow the actual terrain.
    def level(x, z):
        return surface.ray_cast((x, -z, 100), (0, 0, -1))[0].z - 40

    mesh = Sculpture()
    leaf = paint('Mill sage leaves' if garden else 'Moon garden myrtle', (.19,.32,.115), .01,.82)
    stone = paint('Mill path limestone' if garden else 'Garden schist',
                  (.43,.335,.207) if garden else (.224,.187,.246), .04,.88)
    blossom = paint('Lavender bells' if garden else 'Azalea flower heads', (.69,.44,.74), 0,.72)
    wood = paint('Furrowed bark', (.104,.052,.034), 0,.87)
    # Hue gradients on the vertices share a single material per plant tissue.
    tints = []

    def tint(color, rise=0):
        tints.extend([(color, rise)] * (len(mesh.vertices)-len(tints)))

    def pad(x, z, y, r, h, color, mat=leaf, n=7, stretch=.88):
        # Uneven basal skirt, scalloped shoulders and a folded crown.
        phase = rand(0, tau)
        angles = [phase + tau*i/n for i in range(n)]
        widths = [r*rand(.76,1.14) for _ in angles]
        rings = []
        for f, v in [(.65,0), (1,.45), (.58,.86)]:
            rings.append([(x+cos(a)*w*f+.14*v*r, -z+sin(a)*w*f*stretch,
                           y+h*(v+rand(-.12,.12))) for a,w in zip(angles,widths)])
        mesh.loft(rings,mat)
        tint(color,.53)

    def pillar(x,z,h):
        # Narrow, layered cypresses leave sightlines open between the courts.
        y = level(x,z)
        mesh.lathe([(x,-z,y-.28,.16,.16),(x,-z,y+h*.63,.085,.085)],wood,6)
        tint((.78,.76,.82))
        crown=[]
        for lift,w in [(.09,.4),(.19,.89),(.41,1),(.58,.78),(.76,.59),(.95,.21),(1,.05)]:
            r=h*.15*w
            crown.append([(x+r*rand(.75,1.14)*cos(a)+.32*lift*lift,
                           -z+r*rand(.77,1.11)*sin(a),y+h*(lift+w*rand(-.06,.06)))
                          for a in [tau*j/8+.76*lift for j in range(8)]])
        mesh.loft(crown,leaf)
        tint((.24,.39,.68),.43)
        for j in range(9):
            a=j*2.4
            lift=.22+j*.065
            d=h*.111*(1.16-lift)
            pad(x+d*cos(a)+.27*lift**2,z+d*sin(a),y+h*(lift-.056),h*.079,h*.26,
                (.24+lift*.28,.48+lift*.30,.77),n=5)

    def block(x,z,angle,length,width,h):
        outline = [(-.45,-.5),(.41,-.5),(.5,-.35),(.5,.36),(.39,.5),(-.42,.5),(-.5,.32),(-.5,-.39)]
        rings = []
        for f,dh in [(1,-.18),(1,h-.048),(.914,h)]:
            pts = []
            for u,v in outline:
                a = x+f*(length*u*cos(angle)-width*v*sin(angle))
                b = z+f*(length*u*sin(angle)+width*v*cos(angle))
                pts.append((a,-b,level(a,b)+dh))
            rings.append(pts)
        mesh.loft(rings,stone)
        k=rand(.64,1)
        tint((k,k,.96*k),.24)

    def planting(x,z,s,flowers=True):
        # Mounded groundcover with sprays of pointed, ridged leaves.
        y = level(x,z)
        pad(x,z,y-.14*s,s*.69,.58*s,(.41,.63,.55),n=6)
        for i in range(7):
            a = tau*i/7+rand(-.21,.21)
            dx,dz = cos(a)*s,sin(a)*s
            h = s*rand(.44,.95)
            k = len(mesh.vertices)
            mesh.vertices.extend([(x,-z,y), (x+.39*dx-.17*dz,-z-.39*dz-.17*dx,y+h*.63),
                                  (x+.38*dx,-z-.38*dz,y+h*.85),
                                  (x+.39*dx+.17*dz,-z-.39*dz+.17*dx,y+h*.58),
                                  (x+.84*dx,-z-.84*dz,y+h*.89)])
            mesh.face((k,k+1,k+4,k+2),leaf)
            mesh.face((k,k+2,k+4,k+3),leaf)
            tint((rand(.54,1),rand(.74,1),rand(.48,1)),.25)
        if not flowers:
            return
        phase=rand(0,tau)
        for j in range(4):
            a=phase+j*2.4
            u,v=x+s*cos(a)*.33,z+s*sin(a)*.33
            if garden:
                h=s*rand(.9,1.33)
                mesh.lathe([(x,-z,y+.22*s,.036*s,.036*s),(u,-v,y+h*.68,.056*s,.056*s),
                            (u,-v,y+h*.81,.116*s,.106*s),(u+.05*s,-v,y+h,.040*s,.040*s)],
                           leaf,4,bands=[leaf,blossom,blossom])
                tint((.59,.48,1) if phase>1.3 else (1,.99,.14),.3)
            else:
                pad(u,v,y+.39*s,.26*s,.35*s,(1,.38,.56) if phase>2 else (1,.98,.90),blossom,5)

    def drift(x,z,dx,dz,count,s):
        for i in range(count):
            u,v = x+i*dx+rand(-.3,.3),z+i*dz+rand(-.3,.3)
            planting(u,v,s*rand(.64,1.12),i%4!=0)
            if i%3==0:
                pad(u+.48,v-.4,level(u+.48,v-.4)-.14,.62*s,.55*s,(.65,.69,.73),stone,5)

    def path(points, count, width, lift):
        # The long axis of each paver follows the curve tangent.
        for i in range(count):
            t=(i+.5)/count
            x,z=[a*(1-t)**2+2*b*t*(1-t)+c*t*t for a,b,c in zip(*points)]
            dx,dz=[2*((b-a)*(1-t)+(c-b)*t)/count for a,b,c in zip(*points)]
            angle=atan2(dz,dx)
            span=width*rand(.94,1.03)
            if width>1 and i%3!=1:
                # Break joints along the walk with a staggered second course.
                joint=.12 if i%2 else -.12
                for start,end in [(-.5,joint),(joint,.5)]:
                    mid=(start+end)*span*.5
                    block(x-mid*sin(angle),z+mid*cos(angle),angle,hypot(dx,dz)*.95,
                          (end-start)*span*.966,lift)
            else:
                block(x,z,angle,hypot(dx,dz)*.95,span,lift)

    if garden:
        # Connect the lower pump landing to the draw well. Stagger the
        # herb beds on the higher and lower side of the retaining curb.
        path([(19.95,-1.47),(11.3,-10.94),(.69,-12.85)],22,1.26,.096)
        path([(20.7,-2.16),(17.65,-6.7),(13.5,-8.4)],10,.43,.32)
        drift(22.1,-1.7,-.84,-.93,8,1.16)
        drift(17.37,-1.87,-.86,-.73,6,.93)
        drift(11.45,-6.66,-1.01,-.59,6,.84)
        drift(5.11,-9.6,-.84,-.16,6,.78)
        drift(29.3,4.14,-1.03,-.21,6,.96)
        drift(12.46,-10.43,-.97,-.45,6,1.13)
        drift(6.7,-13.97,-1.06,-.07,5,.88)
        drift(-3.2,-11.8,-.25,-1.02,6,.91)
        drift(15.6,2.4,-.92,.17,5,.94)
        drift(16.1,7.3,-1.04,.49,5,.99)
        drift(24.4,1.02,1.15,.42,6,.92)
        drift(-17,-10,-.18,.97,7,1.25)
        for args in [(23.7,-2.35,4.6),(22.35,-3.1,3.3),(16,-8.64,3.72),
                     (12.52,6.11,4.2),(11.77,7.17,2.83),(-5.47,-17.1,3.8),
                     (-17.87,-7.6,5.63),(-18.53,-5.7,3.87),(-15.53,8.36,5.7)]:
            pillar(*args)
        # Groups of olive trees on the two open slopes beyond the mill.
        for x,z,h in [(25.3,19.5,4.7),(22.5,18.3,3.4),(18,16,5.1),
                      (-22.1,16,5.1),(-25,13,4.5),(-29,13,4.3),
                      (-31,21,6.2),(-34,19,4.3),(-33,24,4.8)]:
            y=level(x,z)
            mesh.cable([(x,-z,y-.32,.38),(x+.27,-z,y+h*.37,.27),
                        (x-.18,-z,y+h*.82,.13)],wood,6)
            tint((.97,.78,.62))
            for i in range(6):
                u,v=x+cos(i*2.4)*h*.29,z+sin(i*2.4)*h*.27
                lift=y+h*rand(.52,.75)
                mesh.cable([(x+.25,-z,y+h*.36,.18),(u,-v,lift+.22,.084)],wood,4)
                tint((.87,.79,.69))
                pad(u,v,lift,h*.32,h*.36,(.39,.66,.72))
            pad(x,z,y+.75*h,h*.42,h*.46,(.55,.73,.60))
        # Broken runs of olive scrub below the high cypress walk.
        for x,z,dx,dz in [(24,14,-1.4,.74),(1,19,-1.88,.12),(-20,-8,.42,1.62)]:
            for i in range(10):
                u,v=x+i*dx,z+i*dz+rand(-.8,.8)
                pad(u,v,level(u,v)-.49,rand(1.3,2.1),rand(1.7,2.7),(.56,.78,.64))
        # Train evergreen shrubs along the two high retaining walls. Use the
        # built terrace heights here, not the valley hidden underneath them.
        with bpy.data.libraries.load(str(FOLDER/'heliostat-belvedere.blend')) as (_, data):
            data.meshes=['heliostat-belvedere']
        terrace=data.meshes[0]
        bank=BVHTree.FromPolygons([v.co.copy() for v in terrace.vertices],
                                   [tuple(poly.vertices) for poly in terrace.polygons])
        for bank_y,phase,start,count in [(-23.8,.2,-8,17),(-34.6,2.4,-12,39)]:
            for i in range(count):
                u=start+1.23*i
                v=bank_y+2.6*sin(.119*u+phase)+.76*cos(.25*u+phase)-.73
                hit=bank.ray_cast((u,v,100),(0,0,-1))[0]
                if hit and -19.71012+hit.z<level(u,-v)+5.2:
                    pad(u,-v,hit.z-19.71012-.35,.93,rand(1.07,1.59),(.39,.64,.59),n=6)
        bpy.data.meshes.remove(terrace)
    else:
        lamp = paint('Sanctuary lantern glass',(.98,.47,.12),.03,.3,1.12)
        def lantern(x,z):
            y=level(x,z)
            # Flared glass has a real footprint in the overhead light bake.
            profile=[(-.24,.46),(.17,.46),(.28,.29),(.92,.17),(1.05,.40),(1.12,.16),
                     (1.32,.37),(1.69,.29),(1.74,.54),(1.81,.46),(2.02,.15),(2.18,.064)]
            mesh.lathe([(x,-z,y+h,r,r) for h,r in profile],stone,6,
                       bands=[stone]*5+[lamp]*2+[stone]*4)
            tint((.91,.85,.85),.23)
            for i in range(6):
                a=tau*i/6
                u,v=x+.365*cos(a),z+.365*sin(a)
                mesh.lathe([(u,-v,y+1.03,.038,.038),(u,-v,y+1.75,.036,.036)],wood,4)
                tint((.93,.81,.76))

        def maple(x,z,h):
            y=level(x,z)
            mesh.cable([(x,-z,y-.35,.096*h),(x-.11*h,-z,y+.32*h,.06*h),
                        (x+.06*h,-z,y+.72*h,.041*h),(x-.12*h,-z,y+.91*h,.023*h)],wood,7)
            tint((.76,.7,.83))
            for i in range(8):
                a=i*2.4
                d=h*(.38-i*.034)
                u,v=x+d*cos(a),z+d*sin(a)
                elevation=y+h*(.47+.067*i)
                mesh.cable([(x-.04*h,-z,elevation-.26*h,.037*h),(u,-v,elevation-.14*h,.023*h),
                            (u+.12,-v,elevation,.013*h)],wood,5)
                tint((.85,.79,.92))
                for j in range(5):
                    r=h*rand(.12,.22)
                    px,pz=u+cos(j*2.4)*r*.8,v+sin(j*2.4)*r*.8
                    top=elevation+rand(-.18,.36)
                    pad(px,pz,top,r,r*.74,(rand(.57,.89),.21+.047*i,rand(.28,.6)),blossom,7)
                    # Pale, separate flower sprays on the tips of the boughs.
                    for m in range(2):
                        a=2.1*m+.37*j
                        pad(px+.72*r*cos(a),pz+.62*r*sin(a),top+.39*r,r*.32,r*.30,
                            (.99,rand(.46,.93),.66),blossom,4)
        # Two quiet islands in raked gravel. Leave the centreline of the
        # stair and the concentric path to the orrery completely clear.
        for x,z,s in [(11.65,-12.35,1.45),(12.7,-11.78,.87),(10.47,-12.55,.68),
                      (23.9,-1.84,.85),(25,-1.28,.63),(-13.1,6.1,1.02)]:
            y=level(x,z)
            pad(x,z,y-.24*s,s,1.34*s,(.61,.62,.75),stone,6)
            for j in range(4):
                a=j*2.4
                pad(x+.36*s*cos(a),z+.32*s*sin(a),y+.86*s,.48*s,.38*s,(.47,.72,.44),n=5)
        drift(12.3,-9.5,.51,-1,6,.83)
        drift(10.85,-13.56,-.88,-.41,6,.74)
        drift(17.92,-7.79,.94,.06,7,1.12)
        drift(21.33,-2.12,.96,.08,5,.98)
        drift(15.92,-1.7,.32,.94,6,.74)
        drift(28.58,2.08,.27,.87,6,1.14)
        drift(-14.76,9.3,.46,-.91,7,1.02)
        drift(-12.2,-4.83,-.31,-.92,5,.88)
        drift(9.02,-10.5,-.88,-.36,5,.72)
        for x,z in [(16.77,-7.52),(25.42,-2.32),(24.14,6.43),(10.11,-10.97),(-13.6,7.88)]:
            lantern(x,z)
        for args in [(22.5,-7.51,3.56),(29.98,-1.67,3.88),(-16.5,6.68,5.31)]:
            maple(*args)
        for args in [(26.97,-7.83,4.1),(26.32,-8.72,3.12),(14,7.32,4.1),
                     (-17.4,3.5,5.27),(-14.6,9.4,4.31),(33.8,11,6.2),(34.93,9.48,4.6)]:
            pillar(*args)
        # A low retaining bed follows the outer radius of the processional
        # pavement. Leave breaks at the stairs and either side of the dial.
        for start,count in [(-1.96,10),(-1.02,6),(-.26,8)]:
            for i in range(count):
                a=start+i*.076
                block(12.16*cos(a),12.16*sin(a),a+tau/4,.90,.38,.28)
                u,v=12.78*cos(a),12.78*sin(a)
                pad(u,v,level(u,v)-.24,.81,rand(.84,1.42),(.47,.67,.53),n=6)
                if i%2==1:
                    planting(13.13*cos(a),13.13*sin(a),rand(.79,1.09))

    floor = min(v[2] for v in mesh.vertices)
    mesh.vertices = [(x,y,h-floor) for x,y,h in mesh.vertices]
    obj = mesh.object(world + '-plantings')
    finish_surface(obj,reach=.47)
    obj.data.uv_layers.remove(obj.data.uv_layers.active)
    colors = obj.data.color_attributes.active_color.data
    for face in obj.data.polygons:
        tissue = obj.data.materials[face.material_index]
        face.use_smooth = tissue == leaf
        for j in face.loop_indices:
            tint_rgb,contrast = tints[obj.data.loops[j].vertex_index]
            tone = colors[j].color[0]*(1-contrast*.6*(1-face.normal.z))
            colors[j].color = (*(c*tone for c in tint_rgb),1)
    print(obj.name,'anchor',round(floor,5),len(obj.data.loop_triangles))
    export_model(obj, 26000, FOLDER, preserve_shading=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(obj.name+'.blend')),compress=True)


if __name__ == '__main__':
    for world in ('heliostat','sanctuary'):
        build(world)
