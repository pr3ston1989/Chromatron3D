"""Shared metre-scale profiles and terrain survey for the campaign architecture.
Site anchors use Three.js XYZ. Details are drawn in the host's Blender XY plane.
"""
from math import cos, sin, tau
import bpy
from mathutils.bvhtree import BVHTree
from tools.blender.style import MODELS, Sculpture, plate, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

FOLDER = MODELS/'scenery'


class Site(Sculpture):
    def __init__(self, biome, accent, body, light, ground=True):
        reset_scene()
        super().__init__()
        self.ink = paint('Service gaskets',(.019,.028,.052),.31,.56)
        self.shell = paint('Panelled alloy',body,.41,.38)
        self.steel = paint('Brushed steel',(.37,.45,.52),.61,.33)
        self.trim = paint('Enamel fittings',accent,.38,.35)
        self.lamp = paint('Marker lamps',light,.17,.28,1.43)
        self.bed = None
        self.surface_uv = {}
        if ground:
            name = biome+'-terrain'
            with bpy.data.libraries.load(str(FOLDER/(name+'.blend'))) as (_, data):
                data.meshes = [name]
            mesh = data.meshes[0]
            self.bed = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices],
                                          [tuple(p.vertices) for p in mesh.polygons])
            bpy.data.meshes.remove(mesh)
        self.frame(0,0,0)

    def frame(self,x,y,z,scale=1,yaw=0):
        self.bake()
        self.transform = x,y,z,scale,cos(yaw),sin(yaw)
        self.start = len(self.vertices)

    def world(self,u,v,h):
        x,y,z,k,c,s = self.transform
        return (x+k*(u*c-v*s),-z+k*(u*s+v*c),y+k*h)

    def floor(self,u,v):
        x,y,z = self.world(u,v,0)
        return (self.bed.ray_cast((x,y,80),(0,0,-1))[0].z-40-z)/self.transform[3]

    def bake(self):
        if self.vertices:
            self.vertices[self.start:] = [self.world(*p) for p in self.vertices[self.start:]]
            self.start = len(self.vertices)

    def pad(self,x,y,h,w,d,t,body,cap=None,corner=.14):
        b = min(.065,w*.23,d*.23,t*.32)
        r = min(corner,w*.45,d*.45)
        plate(self,[(w-b,d-b,r,h),(w,d,r,h+b),(w,d,r,h+t-b),(w-b,d-b,r,h+t)],
              self.ink,[body,body,cap or body],(x,y))

    def drum(self,x,y,profile,mats,n=12):
        self.lathe([(x,y,z,r,r) for z,r in profile],mats[0],n,bands=mats)

    def pipe(self,path,r,mat,n=6):
        self.cable([(*p,r) for p in path],mat,n)

    def ring(self,x,y,z,r,thick,mat,n=24):
        self.pipe([(x+r*cos(a*tau/n),y+r*sin(a*tau/n),z) for a in range(n+1)],thick,mat)

    def save(self,name,limit):
        self.bake()
        base = min(v[2] for v in self.vertices)
        self.vertices = [(x,y,z-base) for x,y,z in self.vertices]
        obj = self.object(name)
        finish_surface(obj,reach=.47)
        # Semantic coordinates (ice depth, flexible tips, water centres) are
        # authored before the frame transform. Other faces keep their grain.
        if self.surface_uv:
            uv = obj.data.uv_layers.active.data
            for loop in obj.data.loops:
                if loop.vertex_index in self.surface_uv:
                    uv[loop.index].uv = self.surface_uv[loop.vertex_index]
        export_model(obj,limit,FOLDER)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(name+'.blend')),compress=True)
        print(f'World anchor {name}: {base:.5f} top {base+obj.dimensions.z:.3f}')
