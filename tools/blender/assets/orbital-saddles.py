"""An instrument rail below Kepler and a jacketed coolant manifold for the yard.
Each asset is a single quarter. The runtime instances it at the four hull faces.
"""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build(yard):
    reset_scene()
    m=Sculpture()
    ink=paint('Lower hull graphite',(.034,.061,.101),.51,.49)
    alloy=paint('Coolant body' if yard else 'Dock | Blue grey alloy',(.136,.205,.318),.52,.38)
    edge=paint('Sleeve bevel' if yard else 'Dock | Cut titanium',(.39,.50,.61),.65,.32)
    trim=paint('Anodised collars',(.71,.198,.037) if yard else (.14,.32,.43),.52,.37)
    lamp=paint('Yard guide lamps' if yard else 'Amber guides',
               (1,.29,.035) if yard else (.092,.64,.98),.06,.22,1.56)
    def polar(a,r,h):
        return (r*cos(a),r*sin(a),h)

    def sector(start,end,section,material,bands=(),steps=6):
        # Section coordinates are radius and height. The rings of the loft
        # are perpendicular to the local tangent at each end.
        rings=[[polar(start+(end-start)*i/steps,r,h) for r,h in section] for i in range(steps+1)]
        first_side=len(m.faces)+1  # skip the end cap
        m.loft(rings,material)
        for i in range(steps):
            for j,mat in enumerate(bands):
                if mat not in m.palette:
                    m.palette.append(mat)
                m.finishes[first_side+i*len(section)+j]=m.palette.index(mat)

    def rail(start,end,r,h,w,d,mat):
        sector(start,end,[(r-w,h),(r-w*.74,h+d),(r+w*.74,h+d),(r+w,h),
                          (r+w*.74,h-d),(r-w*.74,h-d)],mat)

    def shoe(x,y,base,top,w,d,mat,lip):
        outline=[(-.78,-1),(.78,-1),(1,-.72),(1,.72),(.78,1),(-.78,1),(-1,.72),(-1,-.72)]
        m.loft([[(x+a*w*f,y+b*d*f,h) for a,b in outline]
                for h,f in [(base,.88),(base+.06,1),(top-.055,1),(top,.87)]],
               mat,[ink,mat,lip])

    # The rail is suspended from the load-bearing plinth at two points.
    # Kepler leaves room for the tender; the yard feeds three parallel pipes.
    radius=12.46 if yard else 12.22
    span=.645
    section=[(radius-.72,.11),(radius-.66,.85),(radius-.54,.96),(radius+.54,.96),
             (radius+.71,.78),(radius+.71,.16),(radius+.50,0),(radius-.53,0)]
    sector(-span,span,section,ink,[alloy,edge,ink,edge,alloy,ink,ink,ink],24)
    for sign in (-1,1):
        a=.37*sign
        x,y,_=polar(a,radius,0)
        # Undersides at world Y -1.245 (yard) and -2.293 (observatory).
        crown=6.36 if yard else 5.16
        shoe(9.23,y,1.43,crown,.57,.49,ink,alloy)
        shoe(9.25,y,crown-.79,crown-.13,.74,.66,alloy,edge)
        shoe((x+9.28)*.5,y,1.18,1.77,(x-8.7)*.5,.51,alloy,edge)
        shoe(x,y,.76,1.89,.83,.57,ink,edge)
        for dz in (-.31,.31):
            m.cable([(9.4,y+dz,3.58,.15),(x,y+dz,1.74,.19)],alloy,7)
        for k in range(3):
            shoe(x-.38+k*.36,y,1.87,2.035,.10,.39,trim,trim)
    for i in range(8):
        a=-span+i*span*.25
        end=a+span*.25
        if yard:
            for j in range(3):
                r=radius+(j-1)*.43
                rail(a,end,r,1.12,.185,.186,edge if j!=1 else trim)
                sector(a+.005,a+.032,[(r-.2,.93),(r-.21,1.21),(r-.158,1.36),
                       (r+.158,1.36),(r+.21,1.21),(r+.2,.93)],ink,[ink,alloy,edge,alloy,ink,ink],1)
            rail(a+.05,end-.022,radius+.67,.86,.06,.085,lamp)
        else:
            sector(a+.006,end-.006,[(radius-.62,.90),(radius-.52,1.13),(radius+.32,1.17),
                       (radius+.53,.93)],alloy,[edge,alloy,edge,ink],3)
            rail(a+.016,end-.016,radius+.47,1.055,.052,.082,lamp)
            for j in range(5):
                c=a+.024+j*.025
                sector(c,c+.014,[(radius-.4,1.11),(radius-.38,1.21),(radius+.10,1.25),
                                  (radius+.2,1.13)],ink,[ink,edge,alloy,ink],1)
    # Armoured end caps enclose the pipe returns / electronics.
    for sign in (-1,1):
        sector(sign*(span-.064),sign*(span+.025),[(radius-.74,.0),(radius-.82,1.19),
               (radius-.55,1.5),(radius+.54,1.5),(radius+.84,1.19),(radius+.72,0)],
               ink,[alloy,edge,trim,edge,alloy,ink],2)
    obj=m.object('shipyard-manifold' if yard else 'observatory-radiator')
    finish_surface(obj,reach=.6)
    folder=MODELS/'scenery'
    export_model(obj,4600,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    build(False)
    build(True)
