"""Outboard solar tracking table and freight transfer skid for the two orbital galleries."""
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build(solar):
    reset_scene()
    name='observatory-solar-table' if solar else 'shipyard-pallet-cradle'
    base,moving=Sculpture(),Sculpture()
    hull=paint('Bay dark enamel',(.060,.088,.120),.60,.55)
    edge=paint('Brushed rail',(.26,.32,.34),.66,.47)
    brass=paint('Bay copper',(.32,.172,.074),.45,.52)

    def slab(shape,x,y,a,b,h,thickness,mat):
        c=min(.22,a*.35,b*.4)
        plate(shape,[(a*.94,b*.94,c,h),(a,b,c,h+.04),(a,b,c,h+thickness-.04),
                     (a*.96,b*.96,c,h+thickness)],mat,[hull,mat,mat],(x,y))

    # Twin cantilevers start inside the gallery sill and carry the outer
    # turntable/rails. Blender -Y points outboard along glTF +Z.
    for x in (-1.25,1.25):
        base.cable([(x,.35,.40,.22),(x,-.73,.40,.22),(x,-2.62,.65,.16),(x,-4.75,.65,.15)],edge,8)
        base.cable([(x,.35,.07,.17),(x,-.3,.04,.16),(x,-2.9,.51,.14),(x,-4.68,.64,.12)],hull,8)
    slab(base,0,-2.75,1.56,2.1,.64,.25,hull)
    if solar:
        cell=paint('Cobalt photovoltaic wafer',(.065,.13,.245),.53,.32)
        other=paint('Indigo photovoltaic wafer',(.097,.10,.206),.50,.34)
        for x in (-1.24,1.24):
            slab(base,x,-3.15,.22,.52,.86,.75,brass)
        moving.cable([(-2.87,0,0,.12),(2.87,0,0,.12)],edge,10)
        for sign in (-1,1):
            mid=sign*1.72
            slab(moving,mid,0,1.40,1.64,.07,.12,edge)
            for row in range(4):
                for col in range(3):
                    x=mid+(col-1)*.86
                    y=(row-1.5)*.775
                    slab(moving,x,y,.40,.36,.19,.09,other if (col+row)%4==0 else cell)
        pivot=(0,-3.15,1.64)
        part='Tracking_wings'
    else:
        orange=paint('Ochre freight enamel',(.399,.172,.052),.34,.62)
        for x in (-.99,.99):
            slab(base,x,-2.8,.11,1.93,.89,.16,edge)
        slab(moving,0,0,1.14,.91,.01,.21,edge)
        for x in (-.55,.55):
            slab(moving,x,0,.46,.74,.22,.76,orange)
            for y in (-.44,.44):
                slab(moving,x,y,.48,.076,.95,.12,hull)
            slab(moving,x,.06,.22,.039,.98,.12,brass)
        for y in (-.94,-4.64):
            slab(base,0,y,1.30,.11,.91,.33,brass)
        pivot=(0,-2.80,1.05)
        part='Freight_sled'
    stand=base.object(name)
    equipment=moving.object(part)
    equipment.parent=stand
    equipment.location=pivot
    triangles=0
    for obj in (stand,equipment):
        finish_surface(obj,reach=.38)
        obj.data.calc_loop_triangles()
        triangles+=len(obj.data.loop_triangles)
    if triangles>3700:
        raise ValueError(f'{name}: {triangles} exceeds 3700')
    print(f'{name}: {triangles} triangles')
    folder=MODELS/'scenery'
    export(name,[stand,equipment],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)


if __name__=='__main__':
    for solar in (True,False):
        build(solar)
