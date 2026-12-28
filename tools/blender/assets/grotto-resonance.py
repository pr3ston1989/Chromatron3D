"""Eroded geode above the intake, with a damp basalt footing at the spectrometer."""
import sys
from pathlib import Path
from math import sin, cos, tau, pi
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site, paint

s = Site('grotto',(.395,.195,.079),(.102,.081,.172),(.21,.72,.92))
slate = paint('Cleaved basalt',(.056,.041,.108),.13,.69)
shale = paint('Fissured slate',(.079,.067,.154),.14,.55)
vein = paint('Chalcedony bands',(.152,.128,.239),.21,.41)
base = paint('Smoky quartz',(.085,.044,.214),.34,.31)
gem = paint('Zoned iris geode',(.267,.112,.467),.29,.19,.12)
end = paint('Clear lilac tips',(.477,.298,.782),.18,.19,.25)
aqua = paint('Water clear calcite',(.096,.42,.55),.18,.22,.24)


def point(x,y,h,r,size,dx,dy,pale=False):
    sections = [(0,r,0),(.29,1.12*r,.08),(.73,r,.10),(.81,.88*r,.13),(1,.031*r,.16)]
    s.lathe([(x+dx*t,y+dy*t,h+t*size,w,w*.87,x*.73+a) for t,w,a in sections],base,6,
            bands=[base,gem if not pale else aqua,aqua if pale else gem,end])


def ledge(x,y,w,d,h,turn):
    low = min(s.floor(x+w*cos(i),y+d*sin(i)) for i in range(7))-.68
    rings = []
    for z,scale,slip in [(low,1.29,-.16),(h-1.6,1.01,0),(h-.83,1.10,.08),
                         (h-.71,1.05,.10),(h-.47,1.09,.12),(h,.9,.13)]:
        row = []
        for j in range(9):
            a = turn+tau*j/9
            r = scale*(1+.12*cos(5.2*j+x))
            row.append((x+w*r*cos(a)+slip,y+d*r*sin(a),z+.23*sin(j*1.63+y)))
        rings.append(row)
    s.loft(rings,slate,[slate,shale,vein,slate,shale])


# A fractured lintel rather than a regular arch. Three strata share the
# underside, with staggered horizontal joints and breaks in the outer shell.
s.frame(-19.42,0,-3.3,1,-.53)
for x,y,h,w in [(-4.68,.22,-7.3,2.1),(4.18,-.34,-8.6,1.9),(-3.9,-1.1,-10.,1.93)]:
    ledge(x,y,w,1.87,h,x)
path = [(-4.71,-9.41,1.68),(-4.69,-6.59,1.60),(-4.01,-4.43,1.56),
        (-2.32,-3.58,1.21),(-.78,-3.54,.99),(1.05,-3.82,1.09),
        (2.43,-4.69,1.48),(3.72,-6.48,1.36),(4.11,-9.53,1.42)]
for layer,(v,d,scale) in enumerate([(1.,.96,1.16),(.05,.73,1),(-.77,.62,.755)]):
    rings = []
    for i,(x,h,r) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,8)]
        dx,dz = b[0]-a[0],b[1]-a[1]
        l = (dx**2+dz**2)**.5
        row = []
        for j,(u,w) in enumerate([(-1,-.54),(-.57,-1),(.51,-1),(1,-.62),
                                  (.94,.65),(.47,1),(-.71,.96),(-1.04,.52)]):
            k = r*scale*u*(1+.16*sin(i*8+j*4+v))
            row.append((x-dz*k/l,v+d*w+.19*sin(i+v*7),h+dx*k/l+.09*cos(j+i)))
        rings.append(row)
    s.loft(rings,shale,[slate,shale,slate,shale,slate,shale,slate,shale])
    if layer:
        s.pipe([(x,y-.025,z) for x,y,z in (r[2] for r in rings)],.076,vein)
# Intergrown spires at the spring line, tapering down to the drusy crust.
for x,h,count,sign in [(-4.07,-6.57,19,1),(3.78,-7.65,14,-1)]:
    for j in range(count):
        a = j*2.4
        reach = .26+.77*j/count
        r = .41-.24*j/count
        point(x+reach*cos(a),-1.05+reach*sin(a),h-.54*j/count,r,
              1.15+1.66*(1-j/count),sign*.61+.92*cos(a),.83*sin(a),j%6==1)
for i in range(22):
    u=-3.9+.34*i
    r=.18+.115*sin(i*1.9)
    point(u,-1.08+.31*cos(i*2.35),-3.13-.097*u*u,r,.54+.75*cos(i*.86)**2,
          .29*sin(i*2.05),-.48,i%5==1)
for i in range(15):
    u = -2.97+i*.397
    point(u,-.91,-3.54-.105*u*u,.204+.068*sin(i*1.6),-.93-.88*cos(1.63*i)**2,
          -.23*u,-.24-.22*sin(i),i%4==0)
# Neck of the shelf, continued down to the actual edge of the pool.
s.frame(12.8,-8.62,10.5,1.47,-.54)
for x,y,w,d,h in [(-.59,-3.15,1.43,1.19,.25),(1.87,-3.12,1.45,1.24,.41),
                  (-1.23,-3.98,.92,.79,.43),(.05,-4.17,1.08,.88,-.36),
                  (3.12,-2.36,1.03,1.08,-.03),(2.62,-3.95,.94,.87,-.57)]:
    ledge(x,y,w,d,h,x)
for i in range(9):
    point(-1.61+.22*i,-4.38+.25*cos(i),-.13,.14+.05*sin(i),.84+.48*sin(.68*i),
          -.29*cos(i),-.48,i%4==0)
for j in range(12):
    a=j*2.4
    point(3.12+.43*cos(a),-3.63+.59*sin(a),-.56,.17+.11*cos(.7*j)**2,
          1.84-.068*j,.69*cos(a),.63*sin(a),True)
# Curved cradle behind the objective with a calibrated bronze outer scale.
for side in (-1,1):
    x=.31+side*1.22
    s.pad(x,-2.73,1.76,.27,.39,.27,s.shell,s.trim)
    s.pipe([(x,-2.71,1.98),(x,-2.71,3.47)],.112,s.steel)
    s.cable([(x+side*u,-2.71,3.26,w) for u,w in
             [(-.47,.16),(-.32,.19),(-.23,.31),(.06,.32),(.19,.18)]],s.trim,10)
for rad,width,material in [(1.21,.11,s.shell),(1.34,.048,s.trim)]:
    s.pipe([(.31+rad*cos(i*pi/20),-2.71,3.35+rad*sin(i*pi/20))
            for i in range(21)],width,material)
for i in range(1,16):
    t = i*pi/16
    s.pipe([(.31+r*cos(t),-2.81,3.35+r*sin(t)) for r in (1.13,1.29)],.025,
           s.lamp if i%4==0 else s.steel,4)
s.save('grotto-resonance',13500)
