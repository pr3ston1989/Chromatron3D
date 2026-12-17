"""Far ranges and the icefall, in metres in campaign XZ. Blender Z is up."""
from math import sin, cos, atan2, tau, pi, hypot
from random import Random
from pathlib import Path
import sys
import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

FOLDER = MODELS / 'scenery'

# Shadow, freshly exposed face, weathered face, thin band, sunward cap.
STRATA = {
    'frost': [('Calved ice throat','06314e'),('Calved ice cut','148fb3'),('Calved ice lens','4dcce0'),
              ('Calved ice lip','92e7ed'),('Polar firn overhang','eaf8ff')],
    'heliostat': [('Ochre limestone shade','5c4939'),('Ochre limestone','c09461'),('Dry limestone','97734c'),
                  ('Pale limestone ledge','dcbe88'),('High meadow foliage','728338')],
    'sanctuary': [('Highland shade','231d34'),('Highland fluted face','67455c'),('Highland mauve','90667a'),
                   ('Highland quartzite','d19588'),('Highland moss','534553')],
    'grotto': [('Veined basalt recess','150e33'),('Chipped basalt','523976'),('Cleaved tuff','36295c'),
               ('Chalcedony vein','765694'),('Flowstone lip','422d64')],
    'forge': [('Deep basalt shade','211d2b'),('Scorched basalt','4d3540'),('Iron basalt','6a4243'),
              ('Hematite band','ae6140'),('Caldera old ash','755354')],
    'abyss': [('Reef wall cut','082238'),('Reef wall blue','154961'),('Reef wall green','1c6265'),
              ('Reef wall bedding','42888a'),('Reef wall algae','24725e')],
}
# Hand-placed ridgelines (x, z, height above the surveyed bed).
RANGES = {
    'heliostat': [[(-50,2,2),(-43,8,7),(-39,15,4),(-35,20,10),(-27,28,5),(-21,32,8),(-15,36,2)],
                  [(29,51,3),(18,53,10),(10,56,4),(1,54,9),(-10,50,5),(-20,49,11),(-32,43,4)]],
    'sanctuary': [[(47,5,3),(46,12,11),(42,17,6),(44,24,14),(39,27,5),(31,31,11),(24,38,4)],
                   [(-4,39,4),(-10,35,12),(-16,32,5),(-22,30,10),(-30,20,6),(-33,13,12),(-32,4,3)]],
    'forge': [[(-24,-34,3),(-17,-34,9),(-10,-31,5),(-4,-36,12),(3,-38,7),(9,-41,10),(18,-44,3)],
              [(31,-27,4),(35,-21,10),(40,-16,7),(44,-10,13),(43,-3,8),(47,5,12),(42,13,6),(38,19,3)]],
    'abyss': [[(-36,-12,4),(-34,-21,10),(-29,-27,5),(-24,-33,14),(-19,-34,5),(-12,-38,11),(-3,-44,4)],
              [(12,-37,4),(19,-33,13),(27,-25,6),(33,-23,10),(36,-17,4),(40,-8,12),(38,1,4)]],
    'grotto': [[(-29,-20,3),(-24,-26,11),(-19,-31,7),(-14,-38,14),(-6,-42,6),(4,-41,14),(14,-47,7)],
               [(20,-42,3),(26,-39,12),(33,-37,6),(39,-35,14),(45,-30,3),(53,-25,11),(54,-13,4)]],
    'frost': [[(36,25,2),(30,31,9),(24,37,5),(17,42,12),(10,47,5),(3,47,9),(-5,48,3)],
              [(-8,44,2),(-17,41,12),(-23,33,7),(-29,29,12),(-34,21,6),(-42,14,12),(-46,7,5)]]
}


def colour(code):
    return tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4))


class Range:
    def __init__(self, world):
        reset_scene()
        self.world=world
        self.mesh=Sculpture()
        self.r=Random('mountains-'+world)
        self.m=[paint(name,colour(code),.035,.33 if world=='frost' and i<4 else .79)
                for i,(name,code) in enumerate(STRATA[world])]
        with bpy.data.libraries.load(str(FOLDER/(world+'-terrain.blend'))) as (_, data):
            data.meshes=[world+'-terrain']
        terrain=data.meshes[0]
        self.bed=BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                                      [tuple(p.vertices) for p in terrain.polygons])
        bpy.data.meshes.remove(terrain)

    def floor(self,x,z):
        return self.bed.ray_cast((x,-z,80),(0,0,-1))[0].z-40

    def spur(self,x,z,turn,width,depth,h,small=False):
        # The vertical section changes with the parent rock. Shoulders
        # on one side follow the dip of the seam across the whole slope.
        w=self.world
        rand=self.r.uniform
        dark,cut,body,band,top=self.m
        if w=='forge':
            profile=[(0,1.35),(.38,1),(.89,.94),(.96,.91),(1,.74)]
            bands=[dark,cut,body,top]
        elif w=='heliostat':
            profile=[(0,1.48),(.34,1),(.40,1.04),(.44,.9),(.72,.76),(.79,.8),(.95,.7),(1,.57)]
            bands=[dark,body,band,cut,band,cut,top]
        elif w=='frost':
            profile=[(0,1.31),(.52,.81),(.81,.59),(.95,.39),(1,.19)]
            bands=[dark,cut,body,top]
        elif w=='sanctuary':
            profile=[(0,1.33),(.26,1),(.74,.67),(.91,.42),(1,.17)]
            bands=[dark,cut,body,band]
        elif w=='abyss':
            profile=[(0,1.6),(.36,.86),(.64,.75),(.73,1),(.88,.9),(1,.57)]
            bands=[dark,cut,body,band,top]
        else:
            profile=[(0,1.43),(.36,1),(.5,.93),(.53,.89),(.85,.46),(1,.08)]
            bands=[dark,cut,band,body,top]
        if small:
            profile=[(0,1.2),(.63,.91),(1,.47)]
            bands=[dark,body if rand(0,1)>.38 else cut]
        count=6 if w=='forge' or small else 9
        outline=[]
        for j in range(count):
            angle=tau*(j+rand(-.16,.16))/count
            r=rand(.77,1.16)
            outline.append((r*cos(angle),r*sin(angle),rand(-.079,.079)))
        rows=[]
        base=self.floor(x,z)
        tilt=rand(-.42,.39)
        for t,span in profile:
            ring=[]
            for u,v,tip in outline:
                a=width*(u*span+tilt*t)
                b=depth*(v*span+.11*t)
                xx=x+a*cos(turn)-b*sin(turn)
                zz=z+a*sin(turn)+b*cos(turn)
                bottom=min(self.floor(xx,zz)-.62,base-1.05)
                height=base+h*(1+.11*u+.057*v+tip)
                crown=min(-1.32+.30*tip,height)
                ring.append((xx,-zz,bottom+(crown-bottom)*t))
            rows.append(ring)
        self.mesh.loft(rows,dark,bands)

    def ridge(self,path):
        rand=self.r.uniform
        s={'forge':1.48,'grotto':2.52,'frost':2.96,'sanctuary':2.38}.get(self.world,3.3)
        for (x,z,h),(xx,zz,hh) in zip(path,path[1:]):
            a=atan2(zz-z,xx-x)
            count=max(2,round(hypot(xx-x,zz-z)/s))
            for i in range(count):
                t=i/count
                px=x+(xx-x)*t
                pz=z+(zz-z)*t
                height=(h+(hh-h)*t)*rand(.73,1.23)
                self.spur(px,pz,a,s*.82,s*1.52,height)
                # Buttresses and fans of scree face in towards the valley.
                length=hypot(px,pz)
                for j in range(3):
                    inset=s*(1.15+.52*j)
                    ax=px-px*inset/length
                    az=pz-pz*inset/length
                    spread=rand(-s*.48,s*.48)
                    self.spur(ax+spread*cos(a),az+spread*sin(a),a+.27,s*(.63-.1*j),
                              s*(.89-.18*j),height*(.73-.24*j),j==2)

    def glacier(self):
        # Longitudinal cracks divide the ice stream into tapering rafts.
        # Each raft has a deep keel, retreating bands and a broken snow cap.
        dark,cut,blue,rim,snow=self.m
        rand=self.r.uniform
        def slab(x,z,a,w,d,h):
            lean=rand(-.48,.46)
            base=self.floor(x,z)
            shape=[(-1,-.72),(-.67,-1),(.26,-.95),(.83,-.74),(1,.51),(.49,.97),(-.71,.89),(-.97,.2)]
            corners=[(u*rand(.88,1.08),v*rand(.86,1.11),rand(-.13,.11)) for u,v in shape]
            rings=[]
            for t,span in [(0,1.26),(.41,.95),(.58,.88),(.61,.91),(.86,.81),(.91,.88),(.96,.75),(1,.43)]:
                row=[]
                for u,v,chip in corners:
                    px=w*(span*u+t*lean)
                    pz=d*(span*v+t*.31)
                    xx=x+px*cos(a)-pz*sin(a)
                    zz=z+px*sin(a)+pz*cos(a)
                    foot=min(self.floor(xx,zz)-.4,base-.81)
                    face=min(-1.6+.23*chip,base+h*(1+.097*u-.14*v+chip))
                    row.append((xx,-zz,foot+(face-foot)*t))
                rings.append(row)
            self.mesh.loft(rings,dark,[dark,cut,blue,cut,rim,blue,snow])
        # Flow from the saddle towards the radiometer. Leave the bridge,
        # glider route and the service lines on the open valley floor clear.
        for x,z,bearing,rows,scale in [(31,31,-2.61,8,1.04),(-32,14,-.96,7,.93),(-23,-10,-1.34,6,.76)]:
            for j in range(rows):
                t=j/(rows-1)
                a=bearing+.21*sin(4*t)
                for k in range(-2,3):
                    across=(k*1.35+.32*sin(4*t+k))*scale
                    along=(2.05*j+.36*k+rand(-.32,.32))*scale
                    xx=x+along*cos(bearing)-across*sin(a)
                    zz=z+along*sin(bearing)+across*cos(a)
                    h=scale*(7.9-4.9*t+.96*cos(k*2.7+.3*j))*rand(.72,1.21)
                    slab(xx,zz,a,scale*rand(1.02,1.53),scale*rand(.56,.86),h)
            for i in range(14):
                s=scale*rand(.28,.91)
                along=scale*(rows*2.1+rand(0,2.1))
                offset=rand(-3.9,3.9)
                slab(x+along*cos(bearing)-offset*sin(bearing),
                     z+along*sin(bearing)+offset*cos(bearing),bearing+rand(-.53,.61),s,s*.6,s*1.68)

    def save(self):
        for path in RANGES[self.world]:
            self.ridge(path)
        if self.world=='frost':
            self.glacier()
        write(self.mesh,self.world+'-range',36000 if self.world=='frost' else 24000)


def write(mesh,name,budget):
    base=min(p[2] for p in mesh.vertices)
    mesh.vertices=[(x,y,h-base) for x,y,h in mesh.vertices]
    obj=mesh.object(name)
    finish_surface(obj,reach=1.2)
    print(f'ANCHOR {name} {base:.5f} crest {base+max(v.co.z for v in obj.data.vertices):.2f}')
    export_model(obj,budget,FOLDER)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(name+'.blend')),compress=True)


def debris():
    reset_scene()
    mesh=Sculpture()
    shade=paint('Chondrite fissure',(.023,.018,.032),.08,.84)
    body=paint('Nickel regolith',(.12,.111,.118),.23,.62)
    edge=paint('Chondrite cleavage',(.27,.192,.13),.34,.42)
    rand=Random(3682).uniform
    # Contact binary with a saddle of regolith and offset broken shoulder.
    for x,y,h,r in [(0,0,.03,1),(.76,.06,-.13,.63),(-.56,-.27,.23,.49),(.06,.48,-.01,.54)]:
        rings=[]
        outline=[(tau*i/10,rand(.81,1.15)) for i in range(10)]
        for t,span in [(-.74,.35),(-.47,.84),(-.13,1),(.24,.87),(.35,.91),(.56,.68),(.75,.29)]:
            row=[]
            for angle,width in outline:
                u,v=cos(angle)*width*span,sin(angle)*span*width
                row.append((x+r*(u*.87+.28*t),y+r*(v*.68-.15*t),h+r*(t+.14*u+rand(-.072,.072))))
            rings.append(row)
        mesh.loft(rings,shade,[shade,body,body,shade,edge,body])
    write(mesh,'orbital-chondrite',850)


if __name__=='__main__':
    chosen=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [*RANGES,'orbital']
    for world in chosen:
        if world=='orbital':
            debris()
        else:
            Range(world).save()
