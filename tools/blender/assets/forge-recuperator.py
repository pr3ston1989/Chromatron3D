"""Furnace heat exchangers and a local extraction hood at the cooling pans."""
from pathlib import Path
from math import sin,cos,tau,pi
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site,paint

s=Site('forge',(.48,.111,.023),(.083,.074,.079),(1.,.392,.026),False)
brass=paint('Annealed copper trim',(.367,.151,.043),.64,.34)
hot=paint('Coil incandescence',(.83,.095,.006),.26,.39,.79)
tiles=paint('Kiln enamel refractory',(.25,.069,.043),.11,.79)
char=paint('Blackened cast iron',(.037,.029,.041),.43,.67)


def duct(x,y,z,r,h):
    # Capped at the bottom, recessed black interior with a rolled upper lip.
    p=[(0,1.05),(.085,1.19),(.17,1.02),(.22,.91),(.64,.86),(.73,1.04),
       (.79,1.04),(.8,.96),(.95,.97),(1,1.09),(1,.78),(.88,.77)]
    s.drum(x,y,[(z+t*h,w*r) for t,w in p],
           [s.ink,brass,s.shell,char,s.shell,brass,s.ink,s.shell,brass,s.steel,char],16)
    for i in range(10):
        a=tau*i/10
        s.pipe([(x+k*r*cos(a),y+k*r*sin(a),z+t*h)
                for k,t in [(1,.18),(.91,.27),(.9,.64),(1.04,.74)]],.045,brass,5)
    for j in range(3):
        s.ring(x,y,z+h*(.31+.118*j),r*.915,.036,hot,16)


# Both furnaces feed the closed return run, coupled at the back for clearance.
s.frame(-10.9,-8.8,-13.6,1.31,-.41)
for sign in (-1,1):
    x=sign*3.64
    duct(x,.67,4.46,.69,1.49)
    s.drum(x,.67,[(1.68,.78),(1.98,.88),(2.17,.92),(2.65,.85),(2.71,.76)],
           [char,brass,tiles,s.steel])
    for h in (2.8,3.15,3.48,3.81,4.14):
        s.ring(x,.67,h,.659,.084,brass,14)
    s.cable([(x,1.12,3.52,.23),(x,1.78,3.52,.24),(x,2.52,3.05,.256),
             (x*.91,2.64,2.29,.29),(x*.7,2.64,2.18,.29),(0,2.64,2.18,.29)],s.shell,10)
    for u in (x*.48,x*.22):
        s.pipe([(u-.087,2.64,2.18),(u+.087,2.64,2.18)],.364,brass,10)
    s.pipe([(x,-.01,2.18),(x,-1.44,2.18),(x*.86,-2.49,1.31),
            (x*.46,-2.48,1.3),(x*.34,-1.96,2.04)],.145,s.trim,8)
    for u in (.68,.79):
        s.pipe([(x*u-.081,-2.49,1.30),(x*u+.081,-2.49,1.30)],.201,brass,8)
for i in range(7):
    a=(i-3)*.286
    # Heat tiles on the upper return of the furnace throat.
    s.loft([[(r*sin(t),y,3.01+r*cos(t)) for r,y in
             [(1.57,-1.84),(1.53,-2.14),(1.78,-2.17),(1.93,-1.88)]]
            for t in (a-.132,a+.132)],tiles,[brass if i==3 else tiles])
s.pad(0,2.64,.37,.45,.39,1.76,s.shell,s.trim)
# Radiant shield on the side of the tipping pot. The flue sits behind the
# fourth pan and only overhangs its rear edge, leaving the pour visible.
s.frame(9.8,-9.29,15.1,1.23,-.51)
for x in (.46,3.18):
    s.pad(x,1.83,2.37,.31,.38,.28,s.shell,brass)
    s.pad(x,1.83,2.64,.207,.19,2.14,s.ink,s.trim)
    s.pipe([(x,1.69,3.55),(x,1.15,4.39),(x,.77,4.6)],.106,brass)
    s.pipe([(x,1.62,2.85),(x,1.62,3.52)],.052,s.lamp)
s.pad(1.82,1.48,4.4,1.63,.88,.26,char,brass)
s.pad(1.82,.58,4.41,1.37,.053,.133,hot)
s.loft([[(1.82+dx*w,y+dy*d,z) for dx,dy in
        [(-1,-.71),(-.86,-1),(.86,-1),(1,-.71),(1,.71),(.86,1),(-.86,1),(-1,.71)]]
        for z,y,w,d in [(4.58,1.47,1.62,.84),(4.85,1.45,1.5,.76),(5.24,1.57,.96,.58),
                        (5.46,1.64,.81,.56)]],s.ink,[s.shell,tiles,s.shell])
for i in range(7):
    x=i-3
    s.pipe([(1.82+x*.44,.65,4.61),(1.82+x*.43,.69,4.85),(1.82+x*.26,1.,5.28),
            (1.82+x*.21,1.12,5.48)],.058,brass)
duct(1.82,1.64,5.19,.67,1.81)
for y in (-1.84,1.87):
    s.pipe([(-3.87,y,2.51),(-2.87,y,2.76),(2.44,y,2.78),(3.48,y,2.51)],.098,brass)
    for x in (-2.43,-1.72,.45,1.15,1.84):
        s.pipe([(x-.073,y,2.78),(x+.073,y,2.78)],.137,s.steel)
# Sleeved cooling pipe crossing from the extraction column to the two
# bearing blocks. The forward run hugs the existing lower beam.
for y in (-1.93,1.93):
    s.cable([(-4.18,y,4.26,.144),(-4.91,y,3.86,.142),(-5.01,y,2.52,.16),
             (-4.65,y,1.91,.158),(-2.62,y,1.89,.155),(-1.74,y,2.28,.135)],s.trim,8)
    for i in range(8):
        x=-4.5+.24*i
        s.pipe([(x,y,1.9),(x+.083,y,1.9)],.203,brass,8)
s.save('forge-recuperator',13500)
