"""Paired deep-space feeds. Coordinates rotate with the habitat rotor, not the Sun tracker."""
from math import sin,cos,tau,pi
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site,paint

s=Site('observatory',(.484,.181,.036),(.051,.092,.173),(1.,.452,.064),False)
pale=paint('Dock | Ceramic enamel',(.499,.593,.684),.29,.34)
blue=paint('Satellite blue',(.059,.161,.31),.48,.29)
cell=paint('Array feed sapphire',(.046,.568,.925),.13,.19,1.53)
graphite=paint('Midnight hull',(.025,.045,.086),.53,.39)


def feed(angle,size):
    # The arm ends beyond the full circle swept by the solar panel tips.
    s.frame(0,0,0,1,angle)
    x=7.21
    for side in (-1,1):
        v=.46*side
        s.pipe([(4.24,v,3.54),(4.94,v,3.18),(6.09,v,3.18),(x,v,3.99)],.138,s.shell)
        s.pipe([(4.26,v,3.89),(x+.34,v,3.89)],.155,pale)
        for i in range(3):
            u=4.66+i*.63
            s.pipe([(u,v,3.84),(u+.32,v,3.22),(u+.64,v,3.84)],.068,s.trim)
    for i in range(5):
        s.pad(4.79+i*.43,0,3.83,.202,.456,.23,graphite,blue)
    s.pad(x,0,3.79,.79,.78,.41,s.shell,pale,.28)
    s.drum(x,0,[(4.11,.63),(4.24,.71),(4.32,.56),(4.5,.34),(4.68,.37)],
           [s.ink,s.trim,s.steel,blue])
    for side in (-1,1):
        s.pipe([(x,0,4.27),(x,side*.6,4.44),(x+.09,side*.66,4.94)],.116,s.steel)
        s.pipe([(x+.06,side*.48,4.86),(x+.06,side*.79,4.86)],.191,s.trim,10)
    # A segmented, genuinely concave reflector tipped off the vertical.
    def p(a,r,h):
        u,v=r*cos(a),r*sin(a)
        return (x+size*(.84*u+.542*h),size*v,4.8+size*(.84*h-.542*u))
    for j in range(12):
        a,b=j*tau/12,(j+1)*tau/12
        s.loft([[p(t,r,h) for r,h in [(.16,-.15),(.85,.024),(1.39,.33),
                  (1.42,.457),(1.34,.49),(.86,.194),(.46,.063),(.16,.047)]]
                for t in (a+.007,(a+b)*.5,b-.007)],blue if j%3==0 else pale)
        s.pipe([p(a,r,h) for r,h in [(.15,-.15),(.85,-.016),(1.39,.326)]],.043,blue,5)
    s.pipe([p(i*tau/36,1.4,.433) for i in range(37)],.064,s.trim)
    for j in range(3):
        a=j*tau/3
        s.pipe([p(a,1.36,.41),p(a,.86,.968),p(a,.12,1.35)],.043,graphite)
    s.cable([(*p(0,0,h),r*size) for h,r in [(-.16,.33),(.145,.271),(.235,.144)]],s.ink,10)
    s.cable([(*p(0,0,h),r*size) for h,r in [(1.15,.118),(1.32,.186),(1.53,.132)]],cell,10)


feed(.41,.89)
feed(pi+.41,1.11)
s.frame(0,0,0)
# Curved equipment cassettes underneath the rim. Each is braced back
# to a spoke. The outboard lamps turn with the base of each feed.
for j in range(8):
    a=j*tau/8
    s.loft([[(r*cos(t),r*sin(t),h) for r,h in
            [(3.68,3.71),(3.86,3.07),(4.24,2.77),(4.64,2.95),(4.79,3.32),
             (4.72,3.62),(4.26,3.78)]]
           for t in [a-.19,a-.13,a,a+.13,a+.19]],graphite,[s.shell,blue,pale,s.shell])
    for k in range(5):
        t=a-.132+k*.066
        s.pipe([(r*cos(t),r*sin(t),h) for r,h in [(4.64,2.96),(4.815,3.34),(4.74,3.58)]],
               .056,s.steel,5)
    s.pipe([(4.805*cos(t),4.805*sin(t),3.29) for t in (a-.076,a,a+.076)],.055,
           cell if j%2 else s.lamp)
s.save('observatory-downlink',11500)
