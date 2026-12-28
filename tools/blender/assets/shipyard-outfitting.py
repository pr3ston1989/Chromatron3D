"""Orbital port. Inspection tools, pressure vessel feed and rail control desks."""
from math import sin,cos,tau
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site,paint

s=Site('shipyard',(.79,.194,.028),(.057,.098,.185),(1.,.47,.038),False)
pale=paint('Dock ceramic body',(.49,.59,.65),.37,.34)
seam=paint('Dock structural bevel',(.117,.187,.241),.54,.42)
ice=paint('Cold inspection beam',(.049,.54,.91),.22,.24,1.35)
glass=paint('Control booth glazing',(.024,.096,.17),.54,.17,.22)


def hinge(x,y,h,r):
    s.cable([(x+p*r,y,h,q*r) for p,q in
             [(-1,.74),(-.8,1),(.8,1),(1,.74)]],s.ink,12)
    for sign in (-1,1):
        for t,k,mat in [(1,.95,pale),(1.16,.71,seam),(1.31,.43,s.trim)]:
            s.pipe([(x+p*sign*r,y,h) for p in (t-.2,t)],k*r,mat,10)


def arm(x,y,h,sign):
    # Both tool wrists fold longitudinally, outside the inspection carriage.
    s.drum(x,y,[(h,.73),(h+.15,.81),(h+.32,.77),(h+.41,.62),(h+.69,.57),(h+.74,.65)],
           [s.shell,seam,pale,s.ink,s.trim])
    a=(x,y,h+.96)
    b=(x,y+sign*.85,h+2.65)
    c=(x,y+sign*2.39,h+2.09)
    d=(x,y+sign*2.72,h+1.57)
    for start,end,r in [(a,b,.37),(b,c,.32),(c,d,.19)]:
        path=[]
        for t,k in [(0,.69),(.2,1.00),(.79,.87),(1,.67)]:
            path.append((*[p+(q-p)*t for p,q in zip(start,end)],k*r))
        s.cable(path,s.trim,8)
        for side in (-1,1):
            s.pipe([(x+side*r*.93,u[1],u[2]) for u in (start,end)],.083,s.shell,6)
    for p,r in [(a,.46),(b,.38),(c,.32),(d,.22)]:
        hinge(*p,r)
    for side in (-1,1):
        u=x+.19*side
        s.pipe([(u,y-.34*sign,h+.52),(u,y-.35*sign,h+1.42),
                (u,y+.39*sign,h+2.8),(u,y+1.05*sign,h+2.98),
                (u,y+2.26*sign,h+2.39)],.064,s.ink)
        s.pipe([(u,y+2.72*sign,h+1.54),(u,y+2.83*sign,h+1.25),
                (x+side*.12,y+2.91*sign,h+1.14)],.072,pale)
    s.pipe([(x,y+2.72*sign,h+1.51),(x,y+2.83*sign,h+1.24)],.097,ice,8)


def booth(x,y,h,w):
    s.pad(x,y,h,w,.81,.39,seam,pale)
    s.pad(x,y,h+.38,w-.17,.66,.69,glass)
    s.pad(x,y,h+1.04,w+.03,.88,.17,s.shell,pale)
    for side in (-1,1):
        for i in range(-2,3):
            u=x+i*(w-.24)*.5
            s.pipe([(u,y+side*.67,h+.37),(u,y+side*.69,h+1.07)],.052,seam)
        s.pipe([(x-w+.24,y+side*.70,h+.46),(x+w-.24,y+side*.70,h+.46)],.042,ice)
    s.pad(x,y,h+1.2,w*.56,.52,.13,seam)
    for j in range(5):
        u=x+w*(j-2)*.19
        s.pad(u,y,h+1.33,.051,.43,.06,s.steel)


# Bolt the workbench to the outboard side of the slipway. Leave the
# scanner's full stroke and the two walkways to the board unobstructed.
s.frame(-14.9,-3.27,0,.8)
s.pad(-4.33,0,.31,1.13,3.98,.61,s.shell,seam,.53)
s.pad(-4.38,0,.88,.97,3.81,.16,s.ink,seam,.4)
for y in (-2.86,0,2.86):
    s.pipe([(-2.87,y,.33),(-3.85,y,.16),(-5.11,y,.46)],.171,s.shell,8)
    s.pipe([(-5.49,y-.44,.72),(-5.49,y+.44,.72)],.067,s.lamp)
arm(-4.41,2.87,1.02,-1)
for x in (-4.78,-4.01):
    s.drum(x,-2.36,[(1.03,.34),(1.17,.368),(1.32,.34),(2.42,.34),(2.57,.246),(2.67,.154)],
           [seam,s.trim,pale,s.trim,s.steel])
    s.pipe([(x,-2.36,2.58),(x,-2.36,2.84),(x,-2.79,2.84),
            (x,-3.12,2.06),(x,-3.12,1)],.067,s.shell)
    s.ring(x,-2.36,1.83,.354,.056,s.shell,12)
for side in (-1,1):
    for j in range(4):
        u=side*(.4+j*.44)
        s.pipe([(u,-4.95,1.09),(u+side*.26,-4.77,1.14)],.053,s.trim,4)

# Control room and umbilical bridge on the elevated terminal roof.
s.frame(-5.8,-7.55,-19.5,1.22)
booth(-4.86,.71,4.76,1.52)
for y in (-1.71,1.72):
    for j in range(3):
        a,b=-4.84+3.2*j,-1.64+3.2*j
        s.pipe([(a,y,3.66),(b,y,3.66)],.082,s.trim)
        for k in range(4):
            u=a+.8*k
            s.pipe([(u,y,3.65),(u+.4,y,3.19),(u+.8,y,3.65)],.052,s.steel,5)
    for x in (-1.56,1.72,4.8):
        s.pad(x,y,3.32,.42,.49,.48,s.shell,s.trim)
        s.pad(x,y,3.78,.26,.23,.097,ice)
for u in (-1.56,1.72,4.8):
    s.pad(u,0,3.84,.32,1.76,.18,seam,pale)
    for j in range(4):
        s.pad(u,.73-.49*j,4.01,.213,.057,.066,s.ink)

# Fit the dispatch side of the cargo pier. The crane sweeps across the
# centre, so the intake cabinets are outside the rails at |y| > 2.45.
s.frame(3.45,-4.95,18.45,1.04)
for side in (-1,1):
    y=side*3.
    for j in range(3):
        x=-3.68+j*2.49
        s.pad(x,y,1.54,.86,.37,.22,s.ink,seam)
        s.pad(x,y,1.73,.79,.34,.54,s.shell,s.steel)
        for k in range(5):
            s.pad(x-.5+.246*k,y,2.25,.076,.29,.12,s.trim if k in (0,4) else seam)
        s.pipe([(x-.55,y-side*.353,2.02),(x+.55,y-side*.353,2.02)],.043,ice,4)
        if j<2:
            for d in (-.11,.11):
                s.pipe([(x+.66,y+d,2),(x+1.84,y+d,2)],.085,s.trim)
    s.pipe([(3.12,y,1.54),(3.12,y,2.81),(3.56,y,2.97)],.085,seam)
    s.pipe([(3.56,y,2.96),(3.86,y,2.96)],.094,s.lamp)
for side in (-1,1):
    s.cable([(-5.51,side*1.79,1.65,.177),(-5.67,side*2.21,2.06,.171),
             (-4.62,side*2.72,1.96,.144),(-4.39,side*3.,1.97,.145)],s.trim,7)
s.save('shipyard-outfitting',14000)
