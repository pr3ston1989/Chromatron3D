"""Reef manta and table corals for the observatory channel. Blender +Y is the nose."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, render, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


def ocellus(mesh, quad, skin, mark, radius):
    """Inset a pigment spot into the same skin, so a wing beat cannot peel it off."""
    a,b,c,d=quad
    start=len(mesh.vertices)
    for i in range(6):
        t=tau*(i-.5)/6
        u,v=.5+radius*cos(t),.5+radius*sin(t)
        weights=((1-u)*(1-v),u*(1-v),u*v,(1-u)*v)
        mesh.vertices.append(tuple(sum(mesh.vertices[p][axis]*w for p,w in zip(quad,weights))
                                   for axis in range(3)))
    k,l,m,n,o,p=range(start,start+6)
    for patch in [(a,b,k,p),(b,c,l,k),(c,m,l),(c,d,n,m),(d,a,o,n),(a,p,o)]:
        mesh.face(patch,skin)
    mesh.face((k,l,m,n,o,p),mark)


def manta():
    m = Sculpture()
    back = paint('Manta midnight mantle', (.017,.051,.098), .03,.46)
    blue = paint('Manta blue shoulders', (.027,.159,.229), .04,.39)
    scales = paint('Manta opal flecks', (.23,.66,.68), .04,.32,.045)
    pearl = paint('Manta ivory chevrons', (.60,.82,.78), .03,.44,.10)
    eye = paint('Manta eyes', (.003,.005,.012), .10,.17)
    # One continuous airfoil across the back. Each station describes the
    # leading edge, trailing edge, camber and thickness of the pectoral fin.
    stations = [
        (0,1.05,-1.23,.03,.35),(.34,1.02,-1.14,.02,.31),
        (.52,.97,-.99,.01,.23),(.68,.82,-.77,0,.165),
        (.91,.70,-.58,-.045,.139),(1.18,.58,-.50,-.093,.126),
        (1.51,.43,-.45,-.133,.096),(1.91,.21,-.47,-.15,.077),
        (2.24,-.02,-.56,-.11,.056),(2.54,-.33,-.69,.013,.037),
        (2.75,-.64,-.77,.16,.021),(2.81,-.80,-.82,.24,.009)]
    profile = [(0,0),(.04,.44),(.12,.77),(.23,.94),(.36,1),(.48,.91),
               (.65,.64),(.84,.33),(.96,.14),(1,0),(.86,-.12),(.54,-.47),
               (.29,-.65),(.12,-.54),(.035,-.31)]
    for x,front,rear,h,r in [(-x,*rest) for x,*rest in stations[:0:-1]]+stations:
        for u,v in profile:
            sweep=.21*max(0,1-abs(x)/1.20)**2
            muscle=.063*sin(u*tau)*sin(min(1,abs(x)/2.81)*tau/2)
            keel=.047*max(0,1-abs(x)/.42)*max(0,v)*sin(u*tau/2)
            m.vertices.append((x,front+(rear-front)*(u+sweep*sin(u*tau/2)),h+v*r+muscle+keel))
    n = len(profile)
    shell=len(m.vertices)
    # Two discontinuous arcs of opal markings with small spots at both ends.
    markings={(0,3):.16,(0,6):.13,(1,4):.25,(1,7):.25,(2,5):.30,
              (3,6):.22,(3,3):.21,(4,4):.35,(4,6):.19,(5,4):.28,
              (5,7):.15,(6,5):.32,(6,3):.19,(7,5):.29,(8,6):.25,(9,4):.23}
    for row in range(len(stations)*2-2):
        i = min(abs(row-11),abs(row-10))
        for j in range(n):
            a,b = row*n+j,row*n+(j+1)%n
            mat = pearl if j>=9 else back
            if 2<=j<=6 and 2<=i<=8 and i+j<14:
                mat = blue
            if (j==2 and 1<=i<=5) or (j==1 and 6<=i<=8):
                mat = pearl
            quad=(a,b,b+n,a+n)
            if (i,j) in markings:
                ocellus(m,quad,mat,scales,markings[i,j])
            else:
                m.face(quad,mat)
    m.face(tuple(reversed(range(n))),back)
    m.face(tuple(range(shell-n,shell)),back)
    # Rolled feeding lobes, eyes and trailing pelvic fins.
    for s in (-1,1):
        m.cable([(s*.43,.79,.036,.16),(s*.51,1.03,.04,.144),
                 (s*.52,1.26,.105,.10),(s*.43,1.43,.166,.059),
                 (s*.36,1.47,.202,.019)],blue,10)
        m.cable([(s*.35,.96,.127,.046),(s*.42,1.14,.151,.034),
                 (s*.43,1.29,.182,.027),(s*.36,1.47,.208,.012)],pearl,6)
        m.lathe([(s*.49,.864,h,r,r) for h,r in [(.09,.091),(.17,.082),(.207,.04)]],eye,10)
        m.lathe([(s*.50,.88,h,r,r) for h,r in [(.199,.027),(.216,.014)]],pearl,6)
        m.blade([(s*.20,-.67,.02,.19,.09),(s*.27,-1.06,0,.158,.057),
                 (s*.33,-1.34,.04,.021,.022)],back,pearl)
    m.cable([(-.35,1.015,.026,.046),(0,1.053,.043,.058),(.35,1.015,.026,.046)],eye,8)
    m.blade([(0,-.66,.155,.095,.07),(0,-.98,.089,.056,.39),
             (0,-1.17,.029,.03,.095)],back,blue)
    m.cable([(.13*t*t,-1.-2.39*t,.035-.27*t+.12*sin(5*t),.013+.063*(1-t)**2)
             for t in (i/18 for i in range(19))],back,7)
    return m


def colony():
    m = Sculpture()
    limestone = paint('Reef limestone',(.066,.138,.169),.02,.92)
    crust = paint('Reef coralline algae',(.186,.079,.123),.01,.81)
    coral = paint('Reef vermilion fans',(.67,.084,.048),.01,.72,.10)
    lip = paint('Reef apricot margins',(.89,.198,.087),.02,.66,.11)
    tip = paint('Reef new growth',(.95,.497,.232),.02,.53,.16)
    stem = paint('Reef violet antlers',(.39,.115,.277),.02,.60,.09)
    # Two limestone toes keyed into the bank carry a fan of overlapping,
    # thin scalloped plates. The darker undercuts separate the tiers from above.
    for x,y,r,h in [(0,0,1.68,1.88),(-1.32,-.31,.88,1.25),(1.34,.27,.87,1.54)]:
        m.lathe([(x+.14*z,y-.09*z,z*h,r*w,r*w*.77) for z,w in
                 [(0,.79),(.47,1),(.83,.88),(1,.58)]],limestone,11,4,.13,[limestone,limestone,crust])
    for index,(cx,cy,h,r,a) in enumerate([
            (-1.24,-.6,1.36,.96,2.1),(1.21,.66,1.56,1.09,.3),
            (.69,-.87,1.64,.72,-1.1),(-.63,.67,1.85,.88,2.6),
            (.91,.08,2.03,1.01,1.2),(-.21,-.19,2.36,1.15,3.8)]):
        rings=[]
        for width,z in [(.18,-.79),(.28,-.18),(.94,.15),(1,.22),(.94,.25),(.82,.15),(.18,.05)]:
            ring=[]
            for i in range(22):
                u=tau*i/22
                w=width*r*(1+.12*cos(5*u+a)+.064*sin(9*u-a))
                wave=.114*sin(4*u+index)+.068*cos(7*u+a)+.14*sin(u+a)
                ring.append((cx+w*cos(u),cy+.83*w*sin(u),h+z*r+w*wave))
            rings.append(ring)
        m.loft(rings,crust,[crust,coral,lip,tip,lip,coral])
    # Branches grow from the shaded end of the shelf, clear of the crowns.
    for i in range(7):
        a=i*2.4
        x,y=-1.24+.32*cos(a),.22+.26*sin(a)
        h=2.95+.51*cos(a)
        dx,dy=.63*cos(a),.58*sin(a)
        m.cable([(x,y,.78,.141),(x+dx*.17,y+dy*.17,1.68,.125),
                 (x+dx,y+dy,h-.45,.079),(x+dx*1.1,y+dy*1.2,h,.043)],stem,6)
        for side in (-1,1):
            start=(x+dx,y+dy,h-.45,.076)
            end=(x+dx+side*.31,y+dy+.16*side,h-.10,.053)
            m.cable([start,(*end[:2],h-.26,.061),end],stem,5)
            m.cable([end,(end[0]+side*.035,end[1],h+.073,.029)],tip,5)
    return m


def eelgrass():
    m=Sculpture()
    jade=paint('Eelgrass jade',(.024,.27,.15),.015,.64)
    new=paint('Eelgrass tips',(.25,.57,.204),.015,.59,.058)
    shade=paint('Eelgrass base',(.012,.088,.079),.02,.78)
    # Triangular sections keep the narrow folds readable from either side.
    # All shoots share a buried rhizome, with longest blades in the centre.
    for i in range(23):
        a=i*2.39996
        radius=(i/23)**.58
        height=1.09+1.94*(1-radius)+.54*cos(3*a)
        rings=[]
        for j in range(9):
            t=j/8
            bend=a+.73*sin(t*4.3+a)
            reach=radius*(.54+1.1*t)
            x=reach*cos(a)+.98*t*t+.13*t*sin(a+7*t)
            y=reach*.78*sin(a)+.14*sin(a+6*t)
            z=.09*radius+height*t
            w=(.079+.074*sin(t*2.9))*(1-.89*t**6)
            rings.append([(x+w*(u*cos(bend)-v*sin(bend)),y+w*(u*sin(bend)+v*cos(bend)),z)
                          for u,v in [(-1,0),(0,.39),(1,0)]])
        m.loft(rings,shade,[shade,shade,jade,jade,jade,jade,new if i%3==0 else jade,new])
    return m


def build(name,sculpt,budget,direction):
    reset_scene()
    m=sculpt()
    floor=min(p[2] for p in m.vertices)
    m.vertices=[(x,y,z-floor) for x,y,z in m.vertices]
    obj=m.object(name)
    finish_surface(obj,reach=.16)
    if sculpt is manta:
        for face in obj.data.polygons:
            face.use_smooth=True
    folder=MODELS/'scenery'
    export_model(obj,budget,folder,preserve_shading=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    if '--preview' in sys.argv:
        render('scenery/'+name,direction=direction,model=obj)


if __name__=='__main__':
    build('abyss-manta',manta,1900,(.46,1,1.24))
    if '--manta-only' not in sys.argv:
        build('abyss-table-corals',colony,3000,(.52,-1,.88))
        build('abyss-eelgrass',eelgrass,1200,(.29,-1,.65))
