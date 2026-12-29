"""Two continuous ridgelines beyond the six terrain basins. One draw per basin."""
from math import cos, sin, tau
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import FOLDER, Site, paint
from tools.blender.style import export_model

# Minimum crest, vertical relief, smoothness and taper of the upper faces.
profiles = {
    'heliostat': (-7, 9, .92, .78),
    'grotto': (-6, 14, .44, .35),
    'frost': (-6, 15, .55, .91),
    'forge': (-7, 12, .68, .47),
    'abyss': (-7, 11, .77, .31),
    'sanctuary': (-7, 13, .80, .62)
}


def skyline(world):
    seed = 711 + sum(map(ord, world))
    low, relief, softness, taper = profiles[world]
    rock = Site(world, (.4, .4, .4), (.2, .22, .28), (.8, .86, 1), False)
    stone = paint('Watershed', (.45, .52, .66), 0, .96)
    # The crests are closed around the map and indexed cyclically. The foot
    # extends below the lowest exposed terrain. Each band has its own skyline.
    n = 448
    for band, radius in enumerate((73, 101)):
        rng = Random(seed + band)
        curves = [[rng.uniform(-1, 1) for _ in range(k)] for k in (12, 31, 74, 173, 346)]

        def noise(i, layer):
            samples = curves[layer]
            t = (i % n) * len(samples) / n
            k, w = int(t), t % 1
            w += softness * (w*w*(3-2*w)-w)
            return samples[k] * (1-w) + samples[(k+1) % len(samples)] * w

        start = len(rock.vertices)
        slopes = [(0, 0), (.38, .44), (.60, .70), (.77, .84), (.92, .95), (1, 1)]
        for i in range(n):
            a = tau * (i + rng.uniform(-.26, .26)) / n
            a0, a1, a2, a3, a4 = (noise(i, j) for j in range(5))
            crown = .49 + .32*a0 + .23*a1 + .14*a2 + .076*a3 + .039*a4
            if world == 'frost':
                crown += .22*(1-abs(a1)) - .18*abs(a2)
            elif world == 'grotto':
                crown += .39*max(0, 1-abs(2.6*a1)) + .07*a3
            elif world == 'forge':
                crown = .68*crown + .24*round(4*crown)/4 + .12*abs(a0)
            elif world == 'abyss':
                crown += .23*max(-.8, min(.8, 4*a2))
            elif world == 'sanctuary':
                crown += .078*sin(13*a+.9*a0) + .13*max(0, a1)
            z = low + 5.2*band + relief*max(0, crown)
            r = radius + 3.9*a0 + 2.4*a1 + 1.15*a2
            flute = 2*a2 + 1.3*a3 + .62*a4
            for h, f in slopes:
                # Outward lean. Flutes broaden into talus fans near the floor.
                b = a + .055*a0*(1-h)
                distance = r - 16*(1-f)**taper + flute*(1.3-.89*h)
                height = (z+30)*h + 3.4*sin(h*3.14159)*noise(i+9, 2)
                rock.vertices.append((distance*cos(b), distance*sin(b), height))
        stride = len(slopes)
        for i in range(n):
            for j in range(stride-1):
                u = start+i*stride+j
                v = start+(i+1)%n*stride+j
                if noise(i, 2) > 0:
                    rock.face([u,u+1,v+1],stone)
                    rock.face([u,v+1,v],stone)
                else:
                    rock.face([u,u+1,v],stone)
                    rock.face([u+1,v+1,v],stone)
    model = rock.object(world+'-watershed')
    export_model(model, 9000, FOLDER)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(model.name+'.blend')), compress=True)


for name in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else profiles):
    skyline(name)
