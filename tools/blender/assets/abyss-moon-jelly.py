"""A moon jelly for the water column around the abyssal observatory."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def build():
    reset_scene()
    mesh=Sculpture()
    bell=paint('Jelly mesoglea',(.32,.54,.66),.04,.26,.055)
    bell.surface_render_method='BLENDED'
    bell.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.40
    pearl=paint('Jelly marginal canal',(.36,.52,.57),.045,.35,.095)
    rose=paint('Jelly rose canals',(.48,.25,.36),.035,.42,.12)
    lilac=paint('Jelly folded oral arms',(.26,.26,.40),.06,.40,.06)
    n=40
    # Bell section turns back below the lip to form a shallow subumbrellar cavity.
    rings=[]
    for r,h in [(.09,2.38),(.39,2.35),(.68,2.25),(.88,2.12),(.98,1.97),
                (1,1.86),(.97,1.82),(.89,1.91),(.68,2.07),(.39,2.15),(.09,2.17)]:
        row=[]
        for i in range(n):
            a=tau*i/n
            rr=r*(1+.029*r*r*cos(8*a))
            row.append((rr*cos(a),rr*sin(a)*.94,h+r**3*.035*cos(8*a)))
        rings.append(row)
    mesh.loft(rings,bell,[bell,bell,bell,bell,bell,pearl,bell,bell,bell,bell])
    # Rosy radial canals lie between the inner and outer bell skins. Free up
    # their triangle cost by sampling each of the eight lobes five times.
    for i in range(8):
        a=tau*i/8+.13
        path=[]
        for r,h in [(.365,2.184),(.53,2.192),(.68,2.167),(.79,2.09),(.90,2.012),(.98,1.88)]:
            angle=a+.11*sin((r-.365)*9)
            path.append((r*cos(angle),r*.94*sin(angle),h+.028*cos(8*angle)*r**3,
                         .012+.011*(1-r)))
        mesh.cable(path,rose,4)
    # Four curved reproductive organs visible through the translucent bell.
    for i in range(4):
        a=tau*i/4+.13
        path=[]
        for j in range(12):
            b=-2.38+4.76*j/11
            rad=.27+.16*cos(b)
            side=.148*sin(b)
            path.append((rad*cos(a)-side*sin(a),rad*sin(a)+side*cos(a),
                         2.20-.06*rad,.033+.016*sin(j*tau/22)))
        mesh.cable(path,rose,6)
    for i in range(4):
        a=tau*i/4
        sections=[]
        for j in range(10):
            t=j/9
            rad=.11+.23*t+.12*sin(5*t+a)
            width=.024+.145*sin(t*2.85+.22)**.82
            spin=a+2.6*t+.38*sin(7*t)
            x,y=rad*cos(a)+.21*t*t,rad*sin(a)
            z=2.15-(1.46+.22*cos(a))*t
            sections.append([(x+w*width*cos(spin),y+w*width*sin(spin),
                              z+dz*width) for w,dz in [(-1,0),(-.21,.66),(1,0),(.20,-.41)]])
        mesh.loft(sections,lilac,[rose if j in (2,6) else lilac for j in range(9)])
    # Fine tentacles sweep down-current from the scalloped margin.
    for i in range(16):
        a=tau*i/16
        length=.7+.93*(.5+.5*cos(a*3+.42))
        path=[]
        for j in range(7):
            t=j/6
            r=.978+.024*cos(8*a)-.28*t+.093*t*sin(6*t+a)
            path.append((r*cos(a)+.28*t*t,r*.94*sin(a)+.055*t*sin(6*t+a),
                         1.85+.035*cos(8*a)-t*length,.010+.013*(1-t)))
        mesh.cable(path,pearl,4)
    floor=min(z for x,y,z in mesh.vertices)
    mesh.vertices=[(x+.11*(z-1.6),y,z-floor) for x,y,z in mesh.vertices]
    obj=mesh.object('abyss-moon-jelly')
    finish_surface(obj,reach=.10)
    for polygon in obj.data.polygons:
        polygon.use_smooth=True
    folder=MODELS/'scenery'
    export_model(obj,3000,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    build()
