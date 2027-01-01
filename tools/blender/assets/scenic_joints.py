"""Rigid subassemblies in a single draw. All dimensions in the author's local frame."""
from contextlib import contextmanager
from math import cos, sin
from mathutils import Vector
import bpy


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
