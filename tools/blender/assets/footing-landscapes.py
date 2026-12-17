"""Sculpt the exposed ground around the four terrestrial platform footings."""
from math import sin, cos, tau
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


class Bank:
    def __init__(self, world):
        reset_scene()
        self.name = world + '-foothills'
        self.mesh = Sculpture()
        self.r = Random(2471)
        with bpy.data.libraries.load(str(FOLDER / (world + '-terrain.blend'))) as (_, data):
            data.meshes = [world + '-terrain']
        terrain = data.meshes[0]
        self.surface = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                                            [tuple(f.vertices) for f in terrain.polygons])
        bpy.data.meshes.remove(terrain)

    def soil(self, x, z):
        return self.surface.ray_cast((x, -z, 100), (0, 0, -1))[0].z - 40

    def ledge(self, x, z, rx, rz, h, turn, stone, cap, n=7):
        # Inclined bedding with an exposed lip. Each lower vertex penetrates
        # the scanned ground, including on the downhill side of the ledge.
        outline = []
        for j in range(n):
            angle = tau*j/n
            u,v = rx*cos(angle)*self.r.uniform(.78,1.15), rz*sin(angle)*self.r.uniform(.82,1.13)
            outline.append((u*cos(turn)-v*sin(turn), u*sin(turn)+v*cos(turn)))
        top = self.soil(x,z)+h
        rings = []
        for f,lift in [(1,None),(1,-.38),(.91,-.14),(.76,0)]:
            row = []
            for u,v in outline:
                a,b = x+f*u,z+f*v
                ground = self.soil(a,b)
                y = min(ground-.26,top-h*.75-.25) if lift is None else top+h*(lift+(.10*u-.08*v)/max(rx,rz))
                row.append((a,-b,y))
            rings.append(row)
        self.mesh.loft(rings,stone,[stone,stone,cap])
        return top

    def save(self):
        floor = min(v[2] for v in self.mesh.vertices)
        self.mesh.vertices = [(x,y,z-floor) for x,y,z in self.mesh.vertices]
        model = self.mesh.object(self.name)
        finish_surface(model, reach=.52)
        model.data.uv_layers.remove(model.data.uv_layers.active)
        print(self.name, 'anchor', round(floor,5), 'high', round(max(p[2] for p in self.mesh.vertices)+floor,2))
        export_model(model,19000,FOLDER)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(self.name+'.blend')),compress=True)


def crystal_springs():
    b=Bank('grotto')
    rock=paint('Banded flowstone',(.079,.067,.153),.09,.61)
    rim=paint('Calcite terrace rim',(.33,.31,.51),.09,.38)
    pool=paint('Calcite cascade pools',(.017,.218,.31),.23,.20,.23)
    quartz=paint('Glacial quartz prisms',(.064,.30,.53),.14,.20,.25)
    gem=paint('Zoned iris quartz',(.29,.07,.45),.09,.27,.25)
    tip=paint('Water clear termination',(.39,.8,.90),.08,.22,.35)
    r=b.r.uniform
    # Shallow, level pools descend from the two seeps at the arcade
    # towards the flooded fault. A fluted calcite lip surrounds each one.
    def bowl(x,z,w,d,h):
        y=b.soil(x,z)+h
        edge=[(w*cos(a)*(1+.11*cos(5*a)),d*sin(a)*(1+.12*cos(3*a))) for a in [tau*i/23 for i in range(23)]]
        rings=[]
        for f,level in [(1.52,-.72),(1.33,-.52)]:
            row=[]
            for u,t in edge:
                a,c=x+u*f,z+t*f
                row.append((a,-c,min(y+level,b.soil(a,c)+(.16 if rings else -.38))))
            rings.append(row)
        for f,v in [(1.18,-.43),(1.08,-.24),(.96,-.13),(.91,0),(.86,.042),(.79,-.08),(.76,-.117)]:
            rings.append([(x+u*f,-z-t*f,y+v) for u,t in edge])
        b.mesh.loft(rings,rock,[rock,rock,rock,rock,rim,rim,rim,pool])
    for x,z,w,d,h in [(-3,11.44,2.1,1.16,.47),(-3.7,12.76,2.4,1.18,.78),
                      (-5.85,13.8,1.78,1.24,.79),(-3,14.61,1.64,1.07,.64),
                      (-11.6,-4.41,1.13,1.42,.51),(-13.1,-4.35,1.14,1.73,1.25),
                      (-14.6,-4.7,1.41,1.66,1.27),(11.72,-6,1.23,1.95,.49),
                      (13.57,-6.5,1.31,1.37,.89),(-1.6,11.38,1.35,.96,.46)]:
        bowl(x,z,w,d,h)
    for x,z,s in [(-8.1,11.93,1.1),(-6.43,11.58,.74),(-1.3,12.24,.57),(.64,13.51,1.25),
                  (2.47,12.5,.91),(4.2,12.34,.64),(-12.2,-1.34,.78),(-12.6,4.9,.86),
                  (-15.34,-7.2,1.1),(11.85,-3.14,.85),(15.77,3.8,1.2),(24,7.83,1.63),
                  (19,-18.4,2.45),(-30,-9.6,2.2),(-24,13.3,1.8)]:
        y=b.ledge(x,z,s*1.29,s,.69*s,.36,rock,rock)
        for i in range(8):
            a=2.4*i
            h=s*(2.08-.184*i)*r(.74,1.11)
            w=s*r(.124,.26)
            u,v=cos(a),sin(a)
            def point(t,f):
                k=s*(.085*i+t*.078*i)
                return (x+u*k,-z+v*k,y+s*(-.49+.32*t)+h*t,w*f,w*f)
            mat=gem if (i+int(x))%4==0 else quartz
            b.mesh.lathe([point(0,.76),point(.22,1),point(.78,.93),point(.83,.88),point(1,.044)],
                         mat,6,bands=[mat,mat,mat,tip if mat==quartz else gem],phase=a)
        for i in range(6):
            b.ledge(x+r(-1.3,1.3)*s,z+r(-1.1,1.1)*s,.42*s,.24*s,r(.19,.57)*s,i,rock,rim if i%4==0 else rock,5)
    b.save()


def ice_shelf():
    b=Bank('frost')
    ice=paint('Calved ice shear planes',(.025,.219,.426),.05,.32)
    clear=paint('Calved ice lenses',(.136,.51,.73),.09,.23)
    snow=paint('Polar windslab',(.68,.84,.99),.02,.91)
    shale=paint('Banded moraine schist',(.068,.102,.164),.03,.82)
    r=b.r.uniform
    # A wind-scoured trough between the drill pipe and the lab. Shingles
    # rake across the prevailing wind, open at both service crossings.
    for x,z,k,angle,count in [(14,-7.63,1.12,-.54,8),(9.7,-11.8,.89,-.39,7),
                              (4.38,-12.4,.74,.12,6),(-1.69,-13.02,.87,.49,5),
                              (-8.56,-18.2,1.16,.02,6),(-12.46,3.23,1.06,1.28,7),
                              (12.52,6.69,.99,1.65,7),(22.91,1.42,.88,.95,6),
                              (27,18,1.78,.74,8),(-22,13,1.82,-.82,7),(-21,-22,1.77,.53,6)]:
        b.ledge(x,z,3.54*k,1.54*k,.39*k,angle,ice,snow,12)
        for i in range(count):
            u,v=r(-2.41,2.41)*k,r(-1.23,1.23)*k
            a,c=x+u*cos(angle)-v*sin(angle),z+u*sin(angle)+v*cos(angle)
            s=k*r(.60,1.32)
            mat=ice if i%3 else clear
            b.ledge(a,c,1.28*s,.67*s,(.36+1.12*(i%4==0))*s,angle+r(-.24,.24),mat,snow if i%3 else clear)
            for j in range(3):
                b.ledge(a+r(-1,1),c+r(-1,1),r(.21,.60)*s,r(.12,.34)*s,r(.13,.41)*s,angle,
                        shale if j==1 else ice,snow if j!=2 else clear,5)
    b.save()

def slag_beds():
    b=Bank('forge')
    dark=paint('Columnar basalt',(.056,.043,.071),.11,.8)
    crust=paint('Hematite slag crust',(.157,.081,.065),.14,.65)
    heat=paint('Cooling lava seams',(.91,.116,.017),.13,.37,1.52)
    r=b.r.uniform
    # Cellular cooling joints, concentrated along the edge of the slag sump
    # and below the mould train. Fewer embers at the cold end of each run.
    for x,z,heading,count,s in [(-14.18,-2.16,1.47,11,1.2),(-10.56,10.43,.47,10,.89),
                                 (-3.29,12.41,.03,10,.94),(6.12,19.37,.47,9,.94),
                                 (18.6,14.4,-.79,7,.82),(24.5,4.7,-.72,8,1.15),
                                 (21,-12.6,.6,9,1.5),(-12,-19.5,-.4,8,1.62)]:
        for i in range(count):
            for j in range(3):
                if j!=1 and b.r.random() < .28:
                    continue
                u=(i+.5*(j%2)+r(-.19,.19))*.859*s
                v=(j-1+.64*sin(.8*i)+r(-.17,.17))*.745*s
                a=x+u*cos(heading)-v*sin(heading)
                c=z+u*sin(heading)+v*cos(heading)
                y=b.soil(a,c)
                h=s*(r(.5,1.16)+.77*cos(.62*i+j*.82)**2)*(1 if i<count-2 else .6)
                radius=s*r(.43,.73)
                hot=j==1 and i<count*.74 and i%4!=3
                tilt=r(-.31,.31)
                outline=[]
                for k in range(6):
                    angle=tau*k/6-heading+tau/12+r(-.18,.18)
                    size=radius*r(.78,1.16)
                    outline.append((size*cos(angle),size*sin(angle)))
                rings=[]
                for t,f in [(-.9,1),(.41,1),(.54,.91),(.86,.96),(.95,.91),(1,.81)]:
                    rings.append([(a+dx*f,-c+dz*f,min(b.soil(a+dx,c-dz)-.25,y-.56) if t<0
                                   else y+t*(h+tilt*dx-.2*dz)) for dx,dz in outline])
                b.mesh.loft(rings,dark,[dark,crust,dark,heat if hot else crust,dark if i%3 else crust])
            if i%2==0:
                a=x+u*cos(heading)+1.55*sin(heading)
                c=z+u*sin(heading)-1.55*cos(heading)
                b.ledge(a,c,.71*s,.35*s,.43*s,heading,dark,crust,5)
    b.save()


def reef():
    b=Bank('abyss')
    stone=paint('Reef wall marl',(.069,.17,.182),.04,.83)
    algae=paint('Reef encrusting mineral',(.11,.29,.238),.05,.72)
    fan=paint('Gorgonian gold',(.83,.265,.071),.02,.65,.16)
    branch=paint('Reef violet fingers',(.44,.108,.28),.01,.65,.17)
    tip=paint('Reef new growth',(.99,.611,.36),.02,.45,.28)
    tube=paint('Vase sponge amber',(.813,.294,.026),.01,.62)
    dark=paint('Vase sponge throat',(.054,.031,.045),.01,.79)
    r=b.r.uniform
    # Branches bifurcate in a shared plane across the current. The crests
    # are kept low next to the umbilical; taller fans face the deep trench.
    def antler(x,z,y,h,angle,mat):
        def limb(start,d,w,tilt,depth):
            u,v,t=start
            reach=sin(tilt)*d
            top=(u+reach*cos(angle),v+reach*sin(angle),t+d*cos(tilt))
            b.mesh.cable([(*start,w),(*top,w*.68)],mat if depth else tip,4)
            if depth:
                for side in (-1,1):
                    limb(top,d*r(.61,.83),w*.66,tilt*.78+side*r(.27,.57),depth-1)
        for t in [-.71,0,.68]:
            limb((x,-z,y-.09),h*r(.29,.48),h*.057,t,3)
    for i,(x,z,s) in enumerate([(-20.3,-8.55,1.15),(-18.51,-6.27,.79),(-15.53,-3.53,.81),
                                 (-12.15,-3.93,.74),(-11.47,5.83,.94),(-11.05,8.52,.88),
                                 (-8.37,11.44,.95),(-5.65,12.34,1.24),(2.62,13.07,.91),
                                 (11.62,6.45,.99),(13.67,4.57,1.06),(-23.56,-14.22,1.30),
                                 (-27.4,-17.29,1.36),(-31.2,-19.75,1.9),(23.43,12.34,1.76)]):
        h=b.ledge(x,z,s*1.41,s*.99,s*.83,.41,stone,algae)
        antler(x,z,h,s*2.35,r(-.96,.14),fan if i%3==0 else branch)
        # Thin, scalloped shelves grow out of the side facing the trench.
        if i%3!=1:
            for tier in range(2):
                shell=[]
                for f,lift in [(.29,-.61),(.89,-.11),(1,0),(.94,.022),(.51,-.14)]:
                    row=[]
                    for j in range(15):
                        t=tau*j/15
                        w=f*(1+.11*cos(6*t))*(1-.28*tier)
                        row.append((x+s*(w*cos(t)-.72),-z+s*(.67*w*sin(t)-.34),
                                    h+s*(lift+tier*.35-.09+w*(.06*cos(4*t)-.19*cos(t)))))
                    shell.append(row)
                b.mesh.loft(shell,branch,[branch,fan,tip,fan])
        for j in range(3):
            a,c=x+cos(2.4*j)*s*.68,z+sin(2.4*j)*s*.54
            radius=s*r(.148,.265)
            height=s*r(.49,.93)
            b.mesh.lathe([(a+.14*t,-c,h+height*t,radius*w,radius*w) for t,w in
                          [(-.67,.66),(.25,.79),(.91,1),(1,.99),(.98,.75),(.38,.47)]],
                         tube,7,bands=[tube,tube,tip,tip,dark])
        for j in range(4):
            b.ledge(x+r(-1.5,1.5)*s,z+r(-1,1)*s,.64*s,.41*s,.41*s,j,stone,algae,6)
    b.save()


if __name__ == '__main__':
    crystal_springs()
    ice_shelf()
    slag_beds()
    reef()
