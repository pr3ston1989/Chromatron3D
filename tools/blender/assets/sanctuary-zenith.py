"""Covered walks and transit circles for the hilltop observatories."""
from math import cos, sin, tau, pi, hypot
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

reset_scene()
m = Sculpture()
ink = paint('Zenith blue enamel',(.028,.035,.086),.31,.48)
tile = paint('Zenith turquoise patina',(.031,.158,.176),.42,.42)
rib = paint('Zenith blue copper',(.042,.095,.138),.44,.45)
gold = paint('Zenith pale gold',(.663,.321,.091),.64,.32,.067)
ivory = paint('Zenith travertine',(.439,.31,.248),.02,.71)
stone = paint('Zenith violet ashlar',(.189,.119,.162),.06,.78)
lamp = paint('Sanctuary lantern glass',(1.,.55,.208),.09,.24,1.21)
opal = paint('Clepsydra moonstone',(.115,.64,.65),.23,.19,1.04)
deck = -8.78


def turned(x,y,profile,mats,n=8):
    m.lathe([(x,y,z,r,r) for z,r in profile],mats[0],n,bands=mats)


def pendant(x,y,z,s):
    turned(x,y,[(z+h*s,r*s) for h,r in
                [(-.98,.023),(-.74,.092),(-.65,.245),(-.24,.32),
                 (-.15,.36),(-.05,.14),(.115,.069)]],[gold,ink,lamp,gold,ink,gold],6)


def gallery(a,b,count,covered):
    """Match the original pier spacing. Leave landings open at the domes."""
    dx,dz = b[0]-a[0],b[1]-a[1]
    length = hypot(dx,dz)
    step = length/count
    dx,dz = dx/length,dz/length
    def point(u,v,h):
        return (a[0]+u*dx-v*dz,-a[1]-u*dz-v*dx,deck+h)
    def rod(points,mat,size,n=5):
        m.cable([(*point(u,v,h),size) for u,v,h in points],mat,n)
    for i in range(count):
        u = (i+.5)*step
        l = step/2
        # The upper meridian walkway is continuous but only roof the
        # stations halfway along the ascent. Columns sit on the piers.
        lo = u-l+(.25 if i or a[0] not in (27,-21) else 2.98)
        hi = u+l-(.25 if i<count-1 or b[0] not in (27,-21) else 2.98)
        for side in (-1,1):
            v = side*1.08
            rod([(lo,v,.72),(hi,v,.72)],gold,.055)
            for t in (.21,.5,.79):
                p = lo+(hi-lo)*t
                rod([(p,v,.25),(p,v,.73)],ink,.065)
            if i not in covered:
                continue
            # Swept brackets, attached at the columns and the eave.
            p = [(u+t*l,1.56+1.07*(1-abs(t))**.45) for t in (-1,-.93,-.7,-.36,0,.36,.7,.93,1)]
            m.loft([[point(x,v+d,y+h) for d,h in [(-.105,0),(.105,0),(.105,.18),(-.105,.18)]]
                    for x,y in p],ink)
            rod([(x,v+side*.11,y+.08) for x,y in p],gold,.034,4)
        if i not in covered:
            continue
        # Raised corners and a central ridge, with two-tone standing seams.
        # Each half is a folded shell with a narrow turned-under eave.
        for side in (-1,1):
            def crown(t,v,h):
                # Adjoining roofs meet on the column instead of overlapping.
                joint = (i-1 if t<0 else i+1) in covered
                overhang = -.009 if joint else .31
                return point(u+t*(l+overhang),side*v,h+t**4*(.15+.19*v))
            curve = [(0,3.98),(.46,3.37),(.98,3.02),(1.54,2.85),(1.94,2.89)]
            for j in range(8):
                t = j/4-1
                m.loft([[crown(f,v,h) for v,h in curve]+
                        [crown(f,v,h-.118) for v,h in reversed(curve)] for f in (t,t+.25)],
                       tile if j%3 else rib)
                m.cable([(*crown(t,v,h+.016),.042) for v,h in curve],gold if j==0 else ink,4)
            m.cable([(*crown(i/4,1.94,2.86),.089) for i in range(-4,5)],gold,6)
            m.cable([(*crown(1,v,h+.016),.051) for v,h in curve],gold,4)
            pendant(*crown(0,1.84,2.83),.84)
        m.cable([(*crown(j/4,0,4),.098) for j in range(-4,5)],gold,6)
    for i in sorted({i+d for i in covered for d in (0,1)}):
        for side in (-1,1):
            x,y,z = point(i*step,side*1.07,0)
            turned(x,y,[(z+h,r) for h,r in [(.37,.32),(.59,.34),(.68,.27),
                   (1.24,.249),(1.37,.19),(2.39,.161),(2.57,.28),(2.73,.34),(3.36,.27)]],
                   [stone,gold,ink,gold,ivory,gold,ink,stone])
        rod([(i*step,-1.34,2.76),(i*step,1.34,2.76)],ink,.164,6)
        pendant(*point(i*step,0,2.67),.62)


def ascent():
    # Terminate the handrail at the open side of the upper gallery.
    for sign in (-1,1):
        def step(i):
            return (34.05-.021*i+sign*.77,-6.83-.239*i,-13.69+4.91*i/19)
        rail = []
        for i in [0,5,10,15,19]:
            x,y,z = step(i)
            turned(x,y,[(z-.09,.147),(z+.18,.135),(z+.84,.081),(z+.97,.14)],
                   [stone,ink,gold],6)
            rail.append((x,y,z+.92,.071))
            if i in (0,10,19):
                turned(x,y,[(z+.9,.155),(z+1.07,.215),(z+1.45,.181),(z+1.62,.033)],
                       [gold,lamp,ink],6)
        m.cable(rail,gold,5)


def transit(x,z,s,tilt):
    """Oblique graduated circles carried on opposite meridian bearings."""
    # The telescope exits the dome toward the centre of the board.
    a,b = -x/hypot(x,z),z/hypot(x,z)
    def position(u,v,h):
        return (x+s*(a*u-b*v),-z+s*(a*v+b*u),deck+s*h)
    def arc(t,r,h):
        return position(r*cos(t)*cos(tilt),r*sin(t),3.49+r*cos(t)*sin(tilt)+h)
    # Continuous beveled strip with an inset between the two brass rims.
    m.loft([[arc(i*tau/48,r,h) for r,h in [(3.12,-.11),(3.45,-.11),(3.54,0),
            (3.45,.105),(3.20,.105),(3.12,.055)]] for i in range(49)],ink)
    for r in (3.16,3.48):
        m.cable([(*arc(j*tau/40,r,.103),.054*s) for j in range(41)],gold,5)
    for j in range(24):
        t = j*tau/24
        m.cable([(*arc(t,r,.12),.046*s) for r in (3.17,3.49 if j%3==0 else 3.34)],
                lamp if j%3==0 else gold,4)
    for side in (-1,1):
        m.cable([(*position(0,side*r,h),s*w) for r,h,w in
                 [(2.43,.34,.26),(3.07,.59,.22),(3.28,1.57,.127),(3.28,3.51,.113)]],gold,6)
        m.cable([(*position(0,side*r,3.49),w*s) for r,w in
                 [(2.28,.19),(3.41,.2),(3.47,.38),(3.74,.34),(3.8,.22)]],rib,10)
        m.cable([(*position(0,side*r,3.49),w*s) for r,w in [(3.78,.23),(3.92,.17)]],opal,8)


def dial():
    # The clock pointer sweeps out to 2.65. Plant the meridian frame
    # outside this envelope, between the hour marks on the two banks.
    cx,cy = 20.52,-2.46
    def arc(t,r,d):
        return (cx+r*cos(t),cy+d,-11.18+r*sin(t))
    for side in (-1,1):
        x = cx+side*3.23
        turned(x,cy,[(-12.04,.45),(-11.89,.49),(-11.78,.33),(-11.23,.27),
                     (-11.09,.33),(-10.93,.19)], [stone,gold,tile,gold,ink])
        for yy,r in [(-.26,.23),(.26,.23)]:
            m.cable([(x,cy,-11.16,r),(x,cy+yy,-11.16,r*.79)],gold,8)
    m.loft([[arc(j*pi/32,r,y) for r,y in [(3.10,-.103),(3.39,-.103),(3.4,.103),(3.1,.103)]]
            for j in range(33)],tile)
    for r in (3.08,3.39):
        m.cable([(*arc(j*pi/32,r,.097),.073) for j in range(33)],gold,6)
    for j in range(1,12):
        t = j*pi/12
        m.cable([(*arc(t,r,.105),.048) for r in (2.84 if j%3==0 else 3.,3.34)],lamp,5)
    turned(cx,cy,[(-7.87,.17),(-7.74,.25),(-7.4,.32),(-6.94,.027)],[gold,opal,opal],8)


ascent()
gallery((27,15),(12,34),4,{1,2})
gallery((12,34),(-9,33),4,set())
gallery((-9,33),(-21,22),3,{1})
gallery((-21,22),(-38,6),4,{2})
transit(27,15,.99,-.67)
transit(-21,22,.86,-.38)
dial()
base = min(p[2] for p in m.vertices)
m.vertices = [(x,y,z-base) for x,y,z in m.vertices]
obj = m.object('sanctuary-zenith')
finish_surface(obj,reach=.47)
folder = MODELS/'scenery'
export_model(obj,19500,folder)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)
print('World anchor',base)
