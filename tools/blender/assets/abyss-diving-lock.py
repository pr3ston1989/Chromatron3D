"""Pressure lock at the end of the bathyal lab and fan gardens on the vent bank."""
from math import cos,sin,pi,tau
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site,paint

s=Site('abyss',(.58,.186,.021),(.039,.145,.165),(.89,.46,.085))
glass=paint('Bathyal sonar dome',(.018,.126,.184),.36,.18,.14)
trim=paint('Ivory dive enamel',(.413,.568,.541),.38,.35)
red=paint('Gorgonian cinnabar',(.525,.045,.014),.02,.68,.038)
apricot=paint('Sea fan apricot tips',(.898,.28,.04),.01,.57,.27)
gold=paint('Reef new polyps',(.94,.651,.214),.01,.48,.41)
limestone=paint('Undercut reef limestone',(.076,.124,.12),.06,.8)
teal=paint('Vase sponge jade',(.032,.31,.215),.05,.48)

s.frame(-9.7,-7.85,-13.4,1.27,-.36)
x,y=-6.66,.08
for j in range(5):
    a=j*tau/5
    u,v=x+1.94*cos(a),y+1.94*sin(a)
    h=min(s.floor(u,v)-.49,-.71)
    s.drum(u,v,[(h,.38),(h+.32,.42),(h+.45,.24),(.64,.162),(.93,.34)],
           [s.ink,s.trim,s.steel,s.shell],8)
    s.pipe([(u,v,.47),(x+1.53*cos(a),y+1.53*sin(a),1.31)],.148,trim)
s.drum(x,y,[(.62,2.13),(.81,2.39),(1.,2.4),(1.06,2.32),(1.17,2.27),(1.23,1.41),
           (1.42,1.53),(1.66,1.84),(1.91,1.81),(1.95,1.76),(2.09,1.65),
           (3.53,1.68),(3.68,1.83),(3.84,1.8),(3.93,1.62)],
       [s.ink,s.shell,trim,s.trim,s.ink,s.steel,s.shell,s.trim,s.lamp,trim,s.shell,
        s.steel,s.trim,s.ink],20)
# A horizontal pressure neck intersects the end bulkhead. Raised flange
# collars are distinct from the orange deck rail in the player's view.
s.cable([(u,y,2.84,r) for u,r in [(-5.4,.84),(-5.07,.91),(-4.81,.79),(-4.24,.82)]],s.ink,14)
for u in (-5.06,-4.76,-4.46):
    s.pipe([(u-.063,y,2.84),(u+.063,y,2.84)],.91,s.trim,12)
profile=[(3.88,1.62),(4.33,1.51),(4.77,1.23),(5.09,.77),(5.21,.34)]
s.drum(x,y,profile,[glass]*4,20)
for j in range(10):
    a=j*tau/10
    s.pipe([(x+r*cos(a),y+r*sin(a),h) for h,r in profile],.065,trim)
    s.cable([(x+r*cos(a),y+r*sin(a),h,w) for h,r,w in
             [(1.74,1.81,.139),(2.26,1.72,.1),(3.55,1.74,.092),(3.79,1.83,.129)]],trim,6)
    if j in (0,1,5,9):
        continue
    a+=pi/10
    centre=(x+1.62*cos(a),y+1.62*sin(a))
    for k,r,mat in [(.09,.514,s.ink),(.18,.443,s.trim),(.24,.339,s.lamp)]:
        s.cable([(centre[0]+p*cos(a),centre[1]+p*sin(a),2.85,r*f)
                 for p,f in [(k-.16,1.),(k,.93)]],mat,12)
s.drum(x,y,[(5.16,.47),(5.26,.45),(5.33,.3),(5.41,.21)],[s.shell,s.trim,s.lamp])
for side in (-1,1):
    s.cable([(x+1.37,side*1.12,2.05,.151),(-5.04,side*1.17,1.73,.14),
             (-3.82,side*1.17,1.65,.14),(-3.28,side*.88,2.09,.14)],s.trim,7)
# Handrails follow the arc, interrupted at the docking passage.
for i in range(13):
    a=.75+i*(tau-1.50)/12
    s.pipe([(x+2.2*cos(a),y+2.2*sin(a),z) for z in (1.10,1.71)],.044,s.steel)
s.pipe([(x+2.2*cos(a),y+2.2*sin(a),1.71) for a in
        (.75+i*(tau-1.50)/24 for i in range(25))],.049,trim)


def reef(x,z,turn,k):
    s.frame(x,0,z,1,turn)
    height=s.floor(0,0)
    # Layered holdfast embedded in the seabed. Fan planes turn toward
    # the current and branch without identical parallel fork angles.
    s.lathe([(0,0,height-.92,2.25*k,1.43*k),(0,0,height+.33*k,2.33*k,1.42*k),
             (.13,0,height+.57*k,1.86*k,1.04*k),(.23,0,height+.78*k,1.51*k,.86*k)],
            limestone,11,ribs=4,relief=.14)
    def pt(x,y,h,r):
        return (x*k,y*k,height+h*k,r*k)
    for n in range(-4,5):
        a=n*.337
        h=3.64+.41*sin(4*n)+.18*n
        def at(t,dx=0,dz=0,w=.07):
            return pt(.24*sin(4*t)+.92*h*sin(a)*t+dx,.27*sin(a*4+t*5)+t*.19,
                      .51+h*t*(.52+.59*cos(a))+dz,w)
        s.cable([at(t,w=.172-.14*t) for t in (0,.23,.4,.57,.81,1)],red,5)
        for j in range(5):
            sign=1 if (n+j)%2 else -1
            t=.38+j*.137
            length=.48+.16*cos(j*3+n*5)
            s.cable([at(t,w=.061),at(t+.021,sign*length*.7,.19,.066),
                     at(t+.095,sign*length,.41,.031)],apricot,5)
            if (j+n)%3:
                s.cable([at(t+.021,sign*length*.7,.19,.054),
                         at(t+.087,sign*length*.58,.40,.023)],apricot,4)
        s.cable([at(.92,w=.055),at(1.05,.08,.23,.042),at(1.068,.15,.25,.081)],gold,5)
    for j in range(8):
        a=tau*j/8
        u,v=1.38*cos(a),.83*sin(a)
        h=.84+.55*cos(2.4*j)**2
        s.lathe([((u+t*.24*cos(a))*k,(v+t*.25*sin(a))*k,height+k*(.41+t*h),w*k,w*.88*k)
                 for t,w in [(0,.154),(.54,.26),(.94,.26),(1,.31),(1,.23),(.72,.166)]],
                teal,7,bands=[teal,teal,apricot,gold,s.ink])

reef(11.37,15.68,-.61,1.04)
reef(6.23,19.14,-.95,.79)
reef(-17.68,-9.41,-.49,.72)
s.save('abyss-diving-lock',16600)
