"""External coils, latching shoes and insulated supply on the transit arch."""
from math import sin,cos,pi
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site,paint

s=Site('observatory',(.54,.188,.041),(.043,.089,.147),(1.,.389,.031),False)
pale=paint('Dock | Cut titanium',(.302,.411,.561),.49,.38)
blue=paint('Gate register lamps',(.035,.514,.911),.17,.23,1.23)


def p(a,r,v):
    return r*cos(a),v,2.06+r*sin(a)


def segment(a,b,profile,mat,n=6):
    s.loft([[p(a+(b-a)*i/n,r,v) for r,v in profile] for i in range(n+1)],mat)


# The rotating carriage runs inside r=3.62. Its full path stays clear.
for v,mat in [(-.47,s.trim),(-.13,s.steel),(.32,s.trim)]:
    s.pipe([p(i*pi/40,4.24,v) for i in range(41)],.094,mat,7)
for j in range(9):
    a=pi*(j+.5)/9
    segment(a-.112,a+.112,[(3.93,-.62),(4.22,-.88),(4.53,-.71),
                            (4.56,.54),(4.33,.79),(4.03,.69)],s.shell)
    for side in (-1,1):
        k=a+side*.086
        segment(k-.018,k+.018,[(4.05,-.73),(4.29,-.89),(4.59,-.76),
                               (4.607,.56),(4.39,.81),(4.09,.7)],pale,2)
    for k in (-1,0,1):
        t=a+.04*k
        segment(t-.012,t+.012,[(4.28,-.866),(4.38,-.834),(4.39,-.79),(4.24,-.81)],
                blue if j%2==0 else s.lamp,2)
    if j%2:
        segment(a-.063,a+.063,[(4.53,-.52),(4.7,-.41),(4.71,.31),(4.53,.46)],s.trim,4)
for side in (-1,1):
    x=side*4.14
    s.pad(x,.0,.12,.43,.98,.69,s.shell,pale)
    for v in (-.48,0,.48):
        s.cable([(x,v,.77,.166),(x+side*.19,v,1.21,.161),
                 (x+side*.19,v,1.81,.101),(x+side*.097,v,2.22,.082)],s.trim,8)
    for i in range(5):
        s.pad(x,-.61,1.02+.136*i,.21,.17,.065,s.steel)
s.save('observatory-interlock',8500)
