"""Rigid subassemblies in a single draw. All dimensions in the author's local frame."""
from contextlib import contextmanager
from math import cos, sin
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
import bpy


def bake_local_light(mesh, parts):
    """Short-range irradiance in each assembly's own frame.

    A moving lamp can illuminate its bezel, but must never leave light or
    a shadow on the track at its rest position. The world probe handles
    longer paths. Store one exact RGB8 integer per corner in a glTF float.
    """
    mesh.attributes.new('_spill','FLOAT','CORNER')
    output=mesh.attributes['_spill'].data
    emission=mesh.uv_layers[1].data
    tint=mesh.color_attributes['Baked cavity'].data
    points=[v.co.copy() for v in mesh.vertices]
    bodies=[0]*len(points)
    for group,(start,stop,*_) in enumerate(parts,1):
        bodies[start:stop]=[group]*(stop-start)
    faces=[[] for _ in range(len(parts)+1)]
    for face in mesh.polygons:
        faces[bodies[face.vertices[0]]].append(face)
    mesh.calc_loop_triangles()
    lamps=[[] for _ in faces]
    for tri in mesh.loop_triangles:
        i=tri.loops[0]
        power=emission[i].uv.x
        if power<.55:
            continue
        colour=Vector(tint[i].color[:3])*power
        a,b,c=(points[j] for j in tri.vertices)
        # Split broad light strips so that their ends also reach the frame.
        pending=[(a,b,c,tri.area)]
        while pending:
            a,b,c,area=pending.pop()
            sides=((a,b,c),(b,c,a),(c,a,b))
            u,v,w=max(sides,key=lambda t:(t[0]-t[1]).length_squared)
            if (u-v).length>1. and area>.012:
                mid=.5*(u+v)
                pending.extend([(u,mid,w,area*.5),(mid,v,w,area*.5)])
            else:
                lamps[bodies[tri.vertices[0]]].append(((a+b+c)/3,tri.normal.copy(),colour*area))
    for group,sources in zip(faces,lamps):
        if not sources:
            continue
        walls=BVHTree.FromPolygons(points,[list(face.vertices) for face in group])
        tree=KDTree(len(sources))
        for i,(centre,_,_) in enumerate(sources):
            tree.insert(centre,i)
        tree.balance()
        for face in group:
            if emission[face.loop_start].uv.x>=.55:
                continue
            n=face.normal
            for idx in face.loop_indices:
                p=points[mesh.loops[idx].vertex_index]
                start=p.lerp(face.center,.034)+.009*n
                rgb=Vector()
                for centre,j,d in tree.find_range(start,1.8):
                    if d<.021:
                        continue
                    _,axis,flux=sources[j]
                    direction=(centre-start)/d
                    cosine=n.dot(direction)*max(0.,-axis.dot(direction))
                    if cosine<=0. or walls.ray_cast(start,direction,d-.013)[0] is not None:
                        continue
                    rgb+=flux*(cosine*(1.-d/1.8)**2/(.077+d*d))
                # Saturate smoothly and give faint penumbras more codes.
                output[idx].value=sum(round(255*(v/(v+.65))**.5)<<(8*k) for k,v in enumerate(rgb))


class Bearings:
    def __init__(self, kit):
        self.kit = kit
        self.frames = []
        self.parts = []

    @contextmanager
    def place(self, x, y, z, turn=0, size=1):
        self.frames.append((x, y, z, cos(turn), sin(turn), size))
        try:
            with self.kit.place(x, y, z, turn, size):
                yield
        finally:
            self.frames.pop()

    @contextmanager
    def drive(self, pivot, axis, speed, sweep=0, *, start=None):
        """Radians/sec. Zero sweep spins, positive rocks, negative slides by metres."""
        if start is None:
            start = len(self.kit.mesh.vertices)
        yield
        stop = len(self.kit.mesh.vertices)
        x, y, z = pivot
        i, j, k = Vector(axis).normalized()
        for u, v, w, c, s, scale in reversed(self.frames):
            x, y, z = u+scale*(c*x-s*y), v+scale*(s*x+c*y), w+scale*z
            i, j = c*i-s*j, s*i+c*j
            if sweep < 0:
                sweep *= scale
        assert stop > start and speed and i*i+j*j+k*k > .999
        # The glTF exporter converts positions, but custom attributes are raw.
        self.parts.append((start, stop, (x, z, -y), (i, k, -j), speed, sweep))

    def export(self, obj, folder):
        data = obj.data
        assert self.parts and len(self.kit.mesh.vertices) == len(data.vertices)
        data.attributes.new('_hinge', 'FLOAT_VECTOR', 'POINT')
        data.attributes.new('_axis', 'FLOAT_VECTOR', 'POINT')
        data.uv_layers.new(name='Angular velocity and excursion')
        # Blender may reallocate attribute buffers when a new one is created.
        pivot = data.attributes['_hinge']
        axis = data.attributes['_axis']
        speed = [(0., 1.)] * len(data.vertices)
        for start, stop, centre, direction, rate, sweep in self.parts:
            for i in range(start, stop):
                assert speed[i][0] == 0
                pivot.data[i].vector = centre
                axis.data[i].vector = direction
                speed[i] = (rate, 1.-sweep)
        cycles = data.uv_layers[2]
        for loop in data.loops:
            cycles.data[loop.index].uv = speed[loop.vertex_index]
        bake_local_light(data,self.parts)
        self.parts.clear()
        folder.mkdir(parents=True, exist_ok=True)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.export_scene.gltf(filepath=str(folder/(obj.name+'.glb')), use_selection=True,
                                  export_format="GLB", export_yup=True, export_attributes=True,
                                  export_vertex_color="ACTIVE")
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')), compress=True)
