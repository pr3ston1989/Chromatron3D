"""An enamel and brass transit table on the existing sanctuary arcade."""
from math import cos, sin, pi
from pathlib import Path
from runpy import run_path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, plate, rotation_from_profile, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

inlay = run_path(str(Path(__file__).with_name('platform-deck.py')))['inlay']


def build():
    reset_scene()
    m = Sculpture()
    ink = paint('Inlay seam',(.136,.117,.154),.05,.72)
    tile = paint('Uniform playing surface',(.47,.475,.513),.04,.5)
    gold = paint('Meridian chased brass',(.61,.302,.073),.56,.36)
    bright = paint('Machined upper bevel',(.74,.508,.251),.49,.33)
    rim = paint('Meridian brass lip',(.69,.396,.13),.50,.29,.12)
    stone = paint('Load-bearing plinth',(.117,.096,.153),.09,.77)
    bronze = paint('Meridian dark bronze',(.182,.091,.059),.53,.39)
    well = paint('Meridian intaglio',(.017,.025,.054),.21,.56)
    enamel = paint('Meridian enamel',(.014,.127,.146),.39,.38)
    light = paint('Meridian warm index',(1,.41,.067),.12,.33,1.42)
    # The plinth bears on the full width of the stone arcade at y=-3.71.
    plate(m,[(9.38,9.38,.94,0),(9.63,9.63,.93,.15),(9.63,9.63,.91,.29),
             (9.42,9.42,.84,.42),(9.42,9.42,.84,.54),(9.88,9.88,.97,2.44),
             (10.13,10.13,1.02,2.62),(10.13,10.13,1.02,2.76),(10.,10.,1.,2.84),
             (10.,10.,.91,3.33),(10.46,10.46,.86,3.50),(10.46,10.46,.86,3.63),
             (10.40,10.40,.74,3.72)],stone,
          [stone,bronze,gold,well,stone,bronze,rim,well,enamel,bronze,gold,ink])
    inlay(m,tile,bright,.619)
    for i in range(4):
        angle=i*pi/2
        def fascia(points,a,b,material):
            rotation_from_profile(m,points,[-a,-b],angle,material)

        def top(points,h,material):
            start=len(m.vertices)
            m.vertices.extend((x*cos(angle)+d*sin(angle),x*sin(angle)-d*cos(angle),h)
                              for x,d in points)
            m.face(tuple(reversed(range(start,start+len(points)))),material)

        # Bronze bands and a graduated scale on the narrow rim outside the grid.
        top([(-9.75,9.88),(9.75,9.88),(9.75,10.28),(-9.75,10.28)],3.786,enamel)
        top([(-9.75,10.19),(9.75,10.19),(9.75,10.26),(-9.75,10.26)],3.793,rim)
        for k in range(-14,15):
            x=k*.65
            w=.074 if k%2==0 else .03
            d=9.94 if k%2==0 else 10.067
            top([(x-w,d+.032),(x,d),(x+w,d+.032),(x+w,10.18),(x-w,10.18)],3.794,bright)

        # Recessed enamel panels taper with the side walls. Brass keystones
        # on the vertical axes of the arcade carry amber diamond apertures.
        for x in (-7.2,0,7.2):
            fascia([(x-.46,.22),(x+.46,.22),(x+.64,2.51),(x+.77,2.78),
                    (x+.70,3.46),(x-.70,3.46),(x-.77,2.78),(x-.64,2.51)],9.22,10.23,bronze)
            for w,h,d,mat in [(.57,1.02,10.26,gold),(.46,.86,10.29,well),(.23,.52,10.32,light)]:
                fascia([(x-w,1.72),(x,1.72-h),(x+w,1.72),(x,1.72+h)],d-.046,d,mat)
        for x in (-3.6,3.6):
            def contour(w,h,b):
                return [(x+u,1.527+v) for u,v in
                        [(-w+b,-h),(w-b,-h),(w,-h+b),(w,h-b),(w-b,h),(-w+b,h),(-w,h-b),(-w,-h+b)]]
            for w,h,d,mat in [(2.86,.91,9.92,well),(2.72,.8,9.96,gold),(2.65,.72,10.0,enamel)]:
                fascia(contour(w,h,.36),9.38,d,mat)
            for j in range(-4,5):
                u=x+.53*j
                extent=.21 if j%2 else .35
                fascia([(u-.039,2.24-extent),(u+.039,2.24-extent),(u+.039,2.24),(u-.039,2.24)],
                       9.997,10.027,rim)
        for x in (-9.1,9.1):
            fascia([(x-.28,2.65),(x+.28,2.65),(x+.21,3.43),(x-.21,3.43)],9.73,10.21,gold)
    obj=m.object('overhaul-platform-sanctuary')
    finish_surface(obj,reach=.24)
    export_model(obj,4200)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(MODELS/'overhaul-platform-sanctuary.blend'),compress=True)


if __name__=='__main__':
    build()
