"""Snow survey annex, triangulated radome and a fractured blue-ice ridge."""
from math import sin,cos,tau,pi
from pathlib import Path
import sys
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site,paint

s = Site('frost',(.75,.134,.024),(.071,.109,.166),(.97,.41,.042))
snow = paint('Radome wind-packed firn',(.51,.664,.79),.05,.72)
shell = paint('Radome pearl laminate',(.539,.69,.76),.22,.39)
blue = paint('Radome slate laminate',(.209,.324,.429),.24,.39)
glass = paint('Polar annex glazing',(.062,.214,.296),.51,.19,.16)
ice = paint('Deep blue ice ribbons',(.081,.277,.426),.17,.23)
crust = paint('Calved ice shelves',(.219,.491,.62),.13,.37)

# Work at deck level in the original optical lab's local frame.
s.frame(-10.5,-10.62,-13.9,1.20,-.41)
x,y = -1.49,5.25
for i in range(6):
    a = i*tau/6
    u,v = x+1.53*cos(a),y+1.53*sin(a)
    h = min(s.floor(u,v)-.49,2.65)
    s.drum(u,v,[(h,.36),(h+.41,.39),(h+.55,.22),(3.92,.17),(4.31,.33)],
           [s.ink,s.trim,s.steel,s.shell],8)
    s.pipe([(u,v,3.05),(x+1.19*cos(a+.95),y+1.19*sin(a+.95),4.3)],.095,s.shell)
s.drum(x,y,[(4.12,1.95),(4.26,2.16),(4.44,2.2),(4.57,2.09),(4.64,1.88),
            (4.76,1.57),(5.16,1.49),(5.25,1.61),(5.55,1.61),(5.64,1.73),(5.79,1.66)],
       [s.ink,s.shell,s.trim,snow,s.steel,s.shell,s.trim,glass,s.ink,s.steel],16)
for i in range(12):
    a=i*tau/12
    s.cable([(x+r*cos(a),y+r*sin(a),h,w) for r,h,w in
             [(1.74,4.52,.144),(1.57,5.08,.12),(1.61,5.59,.082)]],s.trim if i%3==0 else s.steel,5)
# Faces are separately inset into the gasket below. Offsetting each row
# by half a pitch avoids uninterrupted vertical seams on the dome.
centre = Vector((x,y,5.71))
def panel(a,b,c,finish):
    mid=(a+b+c)/3
    s.loft([[tuple(centre+k*mid.lerp(p,t)) for p in (a,b,c)]
            for k,t in [(.94,1),(.988,1),(1,.945)]],s.ink,[s.ink,finish])

rows=[]
for j in range(5):
    tilt = pi*j/10
    rows.append([Vector((1.68*cos(tilt)*cos(a),1.68*cos(tilt)*sin(a),1.63*sin(tilt)))
                 for a in ((i+(j%2)*.5)*tau/12 for i in range(12))])
for j in range(4):
    row,above = rows[j],rows[j+1]
    for i in range(12):
        k=(i+1)%12
        q=(i+j%2)%12
        panel(row[i],row[k],above[q],blue if j==0 and i%3 else shell)
        panel(above[i],above[k],row[(i+1-j%2)%12],shell if (i+j)%4 else snow)
for i in range(12):
    panel(rows[-1][i],rows[-1][(i+1)%12],Vector((0,0,1.63)),snow)
s.drum(x,y,[(7.24,.215),(7.38,.208),(7.47,.112),(7.63,.081)],
       [s.ink,s.trim,s.lamp],8)
# Insulated link and two cable drums. The front service ramp wraps
# around the existing orange window mullions, below the observation slit.
link=-1.59
s.pad(link,2.79,4.86,.63,1.35,1.02,s.shell,s.steel)
for u in (1.96,2.27,2.58,2.89,3.2):
    s.pad(link,u+.33,4.85,.69,.069,1.09,s.trim)
s.pad(.04,2.34,4.78,4.01,.57,.21,s.shell,s.steel)
for i in range(9):
    if i==2 or i==3:
        continue
    u=-3.78+i*.94
    s.pipe([(u,2.81,4.92),(u,2.81,5.72)],.046,s.trim)
    if i%2==0:
        s.pipe([(u-.25,2.915,4.91),(u+.25,2.915,4.91)],.048,s.lamp)
for h in (5.33,5.72):
    for a,b in [(-3.89,-2.27),(-.91,3.90)]:
        s.pipe([(a,2.81,h),(b,2.81,h)],.036 if h<5.4 else .06,s.steel)
for i in range(4):
    u=-3.64+i*2.35
    s.pipe([(u,1.88,4.28),(u,2.72,4.88)],.081,s.shell)
for h in (5.12,5.44):
    s.pipe([(-2.51,4.36,h),(-2.6,3.85,h),(-2.45,3.22,h),(-2.16,2.92,h)],.094,s.trim)
for i,(u,r) in enumerate([(-3.14,.86),(-2.31,.53),(-1.59,.66),(-.19,1.12),(.63,.65),(2.93,1.17)]):
    s.blade([(u-r,1.42,7.41,.054,.04),(u-.34*r,1.37,7.64,.42,.18),
             (u+.48*r,1.46,7.55,.39,.19+.091*cos(i)),
             (u+r,1.61,7.41,.086,.055)],snow,snow)
    for j in range(3):
        v=u+.13*j
        s.lathe([(v,1.72,7.47,.079,.092),(v,1.75,7.31,.052,.049),
                 (v+.029,1.76,7.09-.15*cos(i*j+i),.012,.013)],crust,5)

# The ridge exposes three bands under a scalloped lip. Chisel each column
# separately so the light catches both the face and the deep side fissures.
s.frame(18.9,0,8.48,1,-.41)
for i,(u,v,w,d,h) in enumerate([(-2.87,.27,1.37,1.13,-6.8),(-1.51,.13,1.14,1.31,-5.34),
             (-.42,.84,.72,1.32,-5.02),(.6,.81,1.18,1.69,-3.3),(1.92,.0,1.31,1.64,-3.89),
             (3.64,.52,1.48,1.67,-6.27),(4.83,1.2,1.06,1.54,-7.53),(2.14,-1.,1.16,.83,-7.42),
             (-1.6,-1.03,1.25,1.26,-7.97)]):
    z0=min(s.floor(u+w*cos(j),v+d*sin(j)) for j in range(7))-.68
    rings=[]
    for f,r in [(0,1.31),(.49,1.06),(.56,1.12),(.59,1.06),(.81,.98),(.94,.89),(.96,1.01),(1,.86),(1.025,.6)]:
        row=[]
        for j in range(8):
            a=j*tau/8+i*.35
            bend=.16*cos(i*3+j*2)
            row.append((u+w*r*cos(a)+f*(.67+.88*cos(i)),v+d*(r+bend)*sin(a)+.37*f,
                        z0+(h-z0)*f+(.44+.43*sin(i))*sin(a)+bend))
        rings.append(row)
    s.loft(rings,ice,[ice,crust,snow,ice,crust,ice,snow,snow])
    for j in range(3):
        a=-1.05-.44*j
        s.pipe([(u+w*r*cos(a)+f*(.67+.88*cos(i)),v+d*(r+.09)*sin(a)+.37*f,
                 z0+(h-z0)*f+(.44+.43*sin(i))*sin(a)) for f,r in [(.94,.85),(.86,.95),(.71,1.01),(.65,1.09)]],
               .049,crust,4)
s.save('frost-radome',14000)
