"""Bake diffuse floor visibility from the local meshes of optical-bench.blend."""
import base64
import json
import math
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree
import numpy as np


BENCH = Path(__file__).resolve().parents[3] / "assets/models/optical-bench"
SIZE, WIDTH, SAMPLES = 48, 2.4, 128


def hemisphere():
    # Cosine-weighted hemisphere, deterministic even on a different machine.
    for i in range(SAMPLES):
        radius = math.sqrt((i + .5) / SAMPLES)
        angle = i * math.pi * (3 - math.sqrt(5))
        yield radius * math.cos(angle), radius * math.sin(angle), math.sqrt(1 - radius**2)


def bake(obj):
    # Discard the display layout in the blend. Buffer row 0 is Blender -Y,
    # corresponding to Three +Z after the glTF axis conversion.
    scale = 1 if obj.name == "wall" else 1.05
    tree = BVHTree.FromPolygons(
        [(v.co.x*scale, v.co.y*scale, v.co.z) for v in obj.data.vertices],
        [list(f.vertices) for f in obj.data.polygons])
    coords = ((np.arange(SIZE) + .5) / SIZE - .5) * WIDTH
    rays = list(hemisphere())
    field = np.zeros((SIZE, SIZE))
    for j, y in enumerate(coords):
        for i, x in enumerate(coords):
            point = (x, y, .004)
            occlusion = 0
            for ray in rays:
                depth = tree.ray_cast(point, ray, 2.4)[3]
                if depth is not None:
                    occlusion += 1 / (1 + 1.8 * depth * depth)
            field[j, i] = occlusion / SAMPLES
    # A small area filter preserves the corners of mounting feet. Reserve
    # a transparent border for bilinear sampling next to the following tile.
    for axis in (0, 1):
        field = (np.roll(field, 1, axis) + 2*field + np.roll(field, -1, axis)) / 4
    fade = np.clip((WIDTH/2 - abs(coords) - WIDTH/SIZE) / .32, 0, 1)
    alpha = (1 - np.exp(-3.9 * field)) * np.outer(fade, fade)
    return base64.b64encode(np.rint(255 * alpha).astype('uint8')).decode('ascii')


with bpy.data.libraries.load(str(BENCH / "optical-bench.blend")) as (source, library):
    library.objects = sorted(source.objects)
tiles = {obj.name: bake(obj) for obj in library.objects if obj.type == "MESH"}
atlas = {"size": SIZE, "width": WIDTH, "tiles": tiles}
(BENCH / "floor-visibility.json").write_text(json.dumps(atlas, indent=2) + "\n", encoding="ascii")
print("Baked", len(tiles), "optical instrument footprints")
