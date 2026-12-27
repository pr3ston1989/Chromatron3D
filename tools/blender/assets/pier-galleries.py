"""Architectural bays between each optical deck and its bearing piers.

One Blender model per side. Local +X follows the sill, -Y faces out and
heights are surveyed relative to the playing surface until export.
"""
from math import cos, sin, pi, tau
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

# sRGB colours for recesses, cladding, edge, trim, glass and signal.
FINISHES = {
    'observatory': ('071425','284568','8aa8c2','c57938','295a70','80eaff'),
    'shipyard':    ('0c1421','37516d','cadde7','eb6a21','26608a','ffaf45'),
    'heliostat':   ('412820','b78054','e8c285','307971','355b2c','ffb451'),
    'grotto':      ('160f2f','453362','967bb6','416896','49afcf','b4edff'),
    'frost':       ('0e223b','476681','d5e7ee','c95620','335575','ffd178'),
    'forge':       ('231826','503540','987361','c45d25','ab260a','ff8c26'),
    'abyss':       ('071d31','145268','699599','ca7130','166882','80ffde'),
    'sanctuary':   ('241f37','574660','d5af88','b5713e','115665','ffcb77'),
}
ORBIT = ('shipyard','observatory')
# Sockets below the nominal -8.88 m plinth at the slag cut and temple terrace.
SOCKET_DEPTH = {'forge':1.26,'sanctuary':.55}
PIERS = (-7.24,0,7.24)
BAYS = (-3.62,3.62)


def linear(hexcode):
    return tuple((int(hexcode[k:k+2],16)/255)**2.2 for k in (0,2,4))


class Bay(Sculpture):
    def __init__(self, world):
        super().__init__()
        self.world = world
        stone = world in ('heliostat','grotto','sanctuary')
        specs = [('Reveal',.16,.62,0),('Limestone pier' if world=='heliostat' else 'Pier',
                  .05 if stone else .42,.66 if stone else .4,0),
                 ('Arris',.12 if stone else .54,.35,0),('Collar',.49,.33,0),
                 ('Inlay',.12,.52,0),('Light',.08,.32,1.42 if world!='forge' else 2.45)]
        self.dark,self.body,self.edge,self.trim,self.glass,self.light = [
            paint(world+' '+name,linear(tone),metal,rough,glow)
            for tone,(name,metal,rough,glow) in zip(FINISHES[world],specs)]

    def panel(self,x,d,h,w,r,thick,mat,lip=None,cut=.18):
        # Cut corners stay parallel as the section is inset at the front.
        c=min(w*.7,r*.7,cut)
        def contour(y,inset):
            a,b=w-inset,r-inset
            return [(x+u,-y,h+v) for u,v in
                    [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]]
        rings=[contour(d-thick,0),contour(d,0)]
        bands=[mat]
        if lip:
            rings.append(contour(d+min(.09,c*.56),c*.36))
            bands.append(lip)
            rings.append(contour(d+min(.09,c*.56)+.012,c*.55))
            bands.append(mat)
        self.loft(rings,mat,bands)

    def pin(self,x,d,h,profile,mat,n=12,bands=None,phase=0):
        self.loft([[(x+r*cos(tau*i/n+phase),-d-y,h+r*sin(tau*i/n+phase))
                    for i in range(n)] for y,r in profile],mat,bands)

    def pipe(self,path,r,mat,n=7):
        self.cable([(x,-d,h,r) for x,d,h in path],mat,n)

    def fillet(self,path,d,width,rise,mat):
        # Folded metal strip on the wall. Mitre each turn and leave the
        # back open against the masonry, with a narrow polished ridge.
        rails=[]
        for i,(x,h) in enumerate(path):
            left=path[max(0,i-1)]
            right=path[min(len(path)-1,i+1)]
            dx,dh=right[0]-left[0],right[1]-left[1]
            k=width/(dx*dx+dh*dh)**.5
            rails.append(len(self.vertices))
            self.vertices.extend((x-s*k*dh,-d-(1-abs(s))*rise,h+s*k*dx) for s in (-1,0,1))
        for start,end in zip(rails,rails[1:]):
            for j in range(2):
                self.face((start+j,end+j,end+j+1,start+j+1),mat if j==0 else self.edge)

    def stonework(self):
        # Individual voussoirs follow the 7.24 m bay centres of the arcade.
        for x in BAYS:
            for i in range(13):
                a=pi*i/13+.008
                b=pi*(i+1)/13-.008
                outer=3.48 if i==6 else 3.27
                depth=9.76 if i==6 else 9.56
                def wedge(d,t):
                    return [(x+r*cos(k),-d,-7.49+r*sin(k)) for r,k in
                            [(2.56+t,a),(outer-t,a),(outer-t,b),(2.56+t,b)]]
                self.loft([wedge(8.42,0),wedge(depth,0),wedge(depth+.066,.065)],
                          self.body,[self.body,self.edge if i==6 else self.body])
            self.pipe([(x+2.56*cos(pi*i/20),9.62,-7.49+2.56*sin(pi*i/20))
                       for i in range(21)],.076,self.trim)
        for x in PIERS:
            self.panel(x,9.52,-7.83,.71,1.05,1.27,self.body,self.edge)
            self.panel(x,9.68,-7.42,.84,.15,.86,self.trim)
            self.panel(x,9.62,-8.58,.95,.25,1.3,self.dark,self.body)
            self.panel(x,9.63,-6.18,.54,1.14,1.34,self.body,self.edge)
            self.panel(x,9.79,-5.07,.75,.22,1.05,self.edge)
        self.panel(0,9.86,-4.04,8.98,.24,1.7,self.body,self.edge)
        self.panel(0,9.93,-3.86,8.94,.075,.53,self.trim)

    def petal(self,x,d,h,angle,root,peak,width,mat):
        """A raised, folded leaf with a swept point on the radial boss."""
        def point(r,t,relief):
            return (x+r*cos(angle)-t*sin(angle),-d-relief,h+r*sin(angle)+t*cos(angle))
        i=len(self.vertices)
        self.vertices.extend([point(root,0,0),point(.58*peak+.42*root,width,.02),
                              point(peak,0,0),point(.45*peak+.55*root,-width,.02),
                              point(.6*peak+.4*root,0,width*.88)])
        for j in range(4):
            self.face((i+j,i+(j+1)%4,i+4),mat if j in (0,1) else self.edge)
        self.face((i+3,i+2,i+1,i),self.trim)

    def garden(self):
        self.stonework()
        rng=Random(27)
        leaf=paint('Olive tips',linear('90ae48'),.02,.68)
        for x in BAYS:
            # Tapered tile-lined aqueduct with a bronze drip coping.
            self.panel(x,9.79,-2.62,2.94,1.13,1.48,self.dark,self.body,.42)
            self.panel(x,9.89,-2.62,2.78,.91,.32,self.trim,self.edge,.34)
            for i in range(-4,5):
                # Sunburst tesserae over the recessed verdigris channel.
                u=x+i*.55
                size=.30 if i%2==0 else .18
                self.pin(u,10,-2.56,[(-.07,size),(.036,size),(.052,size*.68)],
                         self.trim,4,[self.dark,self.edge])
            self.panel(x,10.14,-3.53,3.02,.16,1.48,self.edge)
            # A continuous chevron inlay links the nine sun disks.
            for sign in (-1,1):
                self.fillet([(x+.55*k,-2.56+sign*(.39 if k%2 else .79))
                             for k in range(-4,5)],9.984,.073,.082,self.trim)
            self.panel(x,10.08,-1.57,2.88,.095,.79,self.edge)
            for i in range(-6,7):
                off=x+i*.46+rng.uniform(-.09,.09)
                count=rng.choice([2,2,3,4,6])
                drift=rng.uniform(-.14,.14)
                for k in range(count):
                    u=off+drift*sin(.83*k)
                    y=10.11+.13*sin(i+k*.47)
                    z=-3.29-.28*k
                    r=.35-.17*k/count
                    self.lathe([(u,-y,z-.4,.03,.03),(u,-y,z,r,r*.75),
                                (u,-y,z+.18,r*.56,r*.38)],self.glass,4,phase=.6*i)
                    # Leaves alternate about the stem and fold to a pointed tip.
                    s=(-1)**(i+k)
                    self.lathe([(u+s*r,-y-.29,z-.31,.012,.014),
                                (u+s*r*.47,-y-.19,z+.02,r*.74,r*.43),
                                (u,-y-.06,z+.15,.07,.07)],leaf,3,phase=.72*k)
        for x in PIERS:
            self.panel(x,10.02,-2.35,.67,1.31,1.64,self.body,self.edge)
            self.pin(x,10.04,-2.39,[(0,.64),(.18,.72),(.33,.56),(.36,.43)],
                     self.trim,16,[self.dark,self.edge,self.trim])
            self.pin(x,10.41,-2.39,[(0,.31),(.13,.21)],self.light,10)
            for i in range(12):
                self.petal(x,10.414,-2.39,tau*i/12,.23,.70 if i%2 else .54,.108,self.body)
            # The central drain is continued below the sun medallion. The
            # flared stone spout sits above the joint between the two arches.
            self.pipe([(x,10.08,-2.88),(x,10.23,-3.39),(x,10.04,-3.84),
                       (x,10.08,-4.25)],.154,self.trim,6)
            self.pin(x,10.02,-4.18,[(-.33,.23),(.18,.32),(.34,.24),(.29,.16)],
                     self.body,8,[self.body,self.edge,self.dark])

    def cavern(self):
        self.stonework()
        violet=paint('Violet crystal rind',linear('a158cf'),.15,.22,.46)
        for x in BAYS:
            self.panel(x,9.58,-2.42,3.52,1.42,2.05,self.dark,self.edge,.57)
            for i in range(-5,6):
                u=x+.544*i
                z=-3.03+.032*i*i
                self.panel(u,9.73,z,.22,.74,.34,self.trim,self.body)
                self.panel(u,9.83,z,.07,.45,.18,self.glass)
            self.pipe([(x+i*.54,9.92,-3.71+.032*i*i) for i in range(-5,6)],.084,self.edge)
            # A fan of cut glass hangs from the spring line over the organ.
            for i in range(-4,5):
                u=x+.53*i
                tip=-2.56+.055*i*i
                self.lathe([(u,-9.98,tip,.01,.01),(u,-9.98,tip+.39,.25,.24),
                            (u,-9.98,-1.18,.16,.13)],self.glass,5,
                           bands=[self.light if i%2==0 else self.trim,self.glass])
            self.panel(x,10.25,-1.23,2.61,.14,.8,self.trim,self.edge)
            # Braided light guide joins the long and short pendants at their roots.
            for side in (-1,1):
                self.fillet([(x+i*.53,-1.58-.22*(.5+.5*side*(-1)**i))
                             for i in range(-4,5)],10.17,.053,.092,self.trim)
            for i in (-3,-1,1,3):
                self.pin(x+.53*i,10.24,-1.68,[(-.24,.11),(.02,.18),(.10,.066)],
                         self.dark,5,[self.trim,self.light],pi/2)
        for x in PIERS:
            self.panel(x,9.85,-2.70,.96,1.66,2.34,self.body,self.edge,.61)
            self.panel(x,10.18,-1.89,1.06,.22,1.21,self.trim,self.edge)
            for i in range(-2,3):
                u=x+.415*i
                h=-5.99+.88*abs(i)
                self.lathe([(u,-10.16,h,.023,.023),(u,-10.16,h+.75,.26,.29),
                            (u,-10.16,-2.2,.23,.26),(u,-10.16,-1.95,.11,.14)],
                           violet,6,bands=[self.light if i==0 else self.glass,
                           self.glass if i==0 else violet,self.edge],phase=.34)
            self.panel(x,10.53,-2.36,1.11,.15,1.27,self.trim,self.edge)
            self.pin(x,10.56,-2.34,[(-.13,.37),(.1,.42),(.18,.22),(.26,.045)],
                     self.edge,4,[self.trim,self.edge,self.light])

    def temple(self):
        self.stonework()
        for x in PIERS:
            # A pierced rosette at each junction, with gold ribs running
            # into the voussoirs rather than hanging from the tiled eaves.
            self.panel(x,10.16,-2.31,.68,1.08,1.3,self.dark,self.trim,.48)
            self.pin(x,10.25,-2.31,[(-.18,.69),(.04,.75),(.16,.60),(.18,.55)],
                     self.dark,12,[self.trim,self.edge,self.glass])
            for j in range(8):
                self.petal(x,10.43,-2.31,tau*j/8,.115,.59,.128,self.trim)
            self.pin(x,10.48,-2.31,[(-.17,.21),(.13,.14)],self.light,8)
            for side in (-1,1):
                self.fillet([(x+side*u,h) for u,h in [(.42,-3.),(.30,-3.67),
                              (.19,-4.09),(.51,-4.74)]],9.98,.094,.1,self.trim)
        # Two curved copper roofs. Ribs run down the individual glazed pans.
        for x in BAYS:
            self.panel(x,10.12,-1.98,2.73,.78,1.26,self.dark,self.trim)
            # Backlit clerestory behind an interlocked brass lattice.
            self.panel(x,10.24,-2.03,2.49,.42,.21,self.light)
            for sign in (-1,1):
                self.fillet([(x+i*.41,-2.03+sign*(.47 if i%2 else 0))
                             for i in range(-6,7)],10.253,.086,.084,self.trim)
            for i in range(-3,4):
                self.panel(x+i*.82,10.32,-1.99,.052,.56,.27,self.trim)
            self.panel(x,10.39,-1.38,2.86,.13,1.26,self.glass,self.trim)
            for i in range(-7,8):
                dx=i*.414
                lift=.42*(abs(i)/7)**3
                self.loft([[(x+dx+u,-d,h+lift+v) for u,v in
                            [(-.20,-.11),(.20,-.11),(.20,.03),(.13,.09),(-.20,.04)]]
                           for d,h in [(9.62,-2.73),(10.36,-3.19),(10.86,-3.3),(11.09,-3.26)]],
                          self.glass,[self.glass,self.glass,self.trim])
                self.pipe([(x+dx-.2,d,h+lift) for d,h in
                         [(9.62,-2.61),(10.34,-3.07),(10.87,-3.19),(11.1,-3.14)]],.048,self.trim,5)
            for i in (-1,1):
                u=x+i*1.93
                self.pipe([(u,10.68,-3.0),(u,10.68,-3.98)],.054,self.trim)
                self.lathe([(u,-10.68,z,r,r) for z,r in [(-5.3,.09),(-5.04,.26),
                            (-4.94,.36),(-4.11,.36),(-3.9,.51),(-3.7,.11)]],
                           self.trim,8,bands=[self.trim,self.dark,self.light,self.trim,self.glass])
                for j in range(4):
                    a=pi*j/2
                    self.pipe([(u+.35*cos(a),10.68+.35*sin(a),h) for h in (-4.97,-4.06)],.043,self.dark,5)

    def industrial(self):
        for x in PIERS:
            self.panel(x,9.52,-8.32,.91,.56,1.31,self.dark,self.body)
            self.panel(x,9.77,-7.82,.84,.17,.93,self.trim,self.edge)
            self.panel(x,9.64,-6.27,.53,1.51,1.13,self.body,self.edge)
            self.panel(x,9.78,-6.27,.31,1.26,.32,self.dark)
            self.panel(x,9.84,-5.65,.105,.52,.19,self.light)
            self.panel(x,9.78,-4.75,.92,.35,1.21,self.body,self.edge)
            self.panel(x,9.94,-4.43,1.02,.16,1.21,self.trim)
        for h in (-4.2,-3.88):
            self.pipe([(-8.24,9.76,h),(8.24,9.76,h)],.138,self.edge)
            for x in (-7.24,-3.62,0,3.62,7.24):
                self.pipe([(x-.14,9.76,h),(x+.14,9.76,h)],.195,self.dark,8)

    def polar(self):
        self.industrial()
        rng=Random(76)
        snow=paint('Wind packed snow',linear('deefff'),.02,.74)
        for x in BAYS:
            # A double-glazed monitoring corridor above the braced legs.
            self.panel(x,10.18,-2.61,3.2,1.02,1.37,self.dark,self.edge,.52)
            for i in range(-2,3):
                u=x+1.12*i
                self.panel(u,10.34,-2.59,.49,.59,.22,self.body,self.edge)
                self.panel(u,10.49,-2.59,.42,.49,.23,self.glass)
                self.panel(u,10.53,-2.44,.37,.28,.13,self.light)
                self.panel(u,10.57,-2.47,.038,.39,.11,self.dark)
            self.panel(x,10.62,-3.47,3.15,.16,.73,self.trim,self.edge)
            self.panel(x,10.67,-1.69,3.19,.126,1.19,snow)
            for i in range(13):
                u=x+rng.uniform(-2.87,2.87)
                radius=rng.uniform(.064,.154)
                self.lathe([(u,-10.65,-1.81-rng.uniform(.2,.81),.014,.014),
                            (u,-10.65,-1.72,radius,radius)],snow,5)
        for x in PIERS:
            self.panel(x,10.29,-2.64,.52,1.31,1.24,self.body,self.edge)
            for i in range(3):
                self.panel(x,10.4,-2.31-.27*i,.37,.072,.15,self.trim)
            # Exterior de-icing loop, insulated return and heated head.
            for s in (-1,1):
                u=x+s*.48
                self.pipe([(u,9.73,-1.48),(u,10.48,-1.48),(u,10.76,-1.76),
                           (u,10.76,-3.58),(u,10.34,-3.99),(u,9.73,-3.99)],.137,self.trim,8)
                for h in (-2.21,-3.22):
                    self.pipe([(u,10.76,h-.1),(u,10.76,h+.1)],.186,self.edge,8)
            self.panel(x,10.81,-1.74,.61,.29,.97,snow,self.edge)
            self.panel(x,10.92,-1.79,.36,.078,.18,self.light)
            # An insulated pressure gauge bridging the two de-icing lines.
            self.pin(x,10.58,-2.98,[(-.31,.34),(.18,.39),(.25,.36),(.27,.29),(.26,.26)],
                     self.body,12,[self.dark,self.edge,self.trim,self.glass])
            for j in range(7):
                a=.32+j*.42
                self.pipe([(x+r*cos(a),10.86,-2.98+r*sin(a)) for r in (.17,.268)],
                          .026,self.light if j<2 else self.edge,4)
            self.pipe([(x-.05,10.9,-3.03),(x+.14,10.9,-2.80)],.034,self.trim,4)
            for q in (-1,1):
                self.pipe([(x+q*.17,10.6,-3.21),(x+q*.16,10.63,-3.62),
                           (x+q*.41,10.48,-3.82)],.06,self.edge,5)

    def smelter(self):
        self.industrial()
        for x in BAYS:
            # Refractory vents, tapered glowing refractory lining and vertical
            # grates. A pair of cast elbows returns into the deck above.
            self.panel(x,9.94,-2.67,3.11,1.27,2.06,self.dark,self.edge,.52)
            self.panel(x,10.08,-2.72,2.63,.88,.4,self.glass,self.trim,.38)
            self.panel(x,10.39,-2.76,2.48,.61,.35,self.light,None,.32)
            for j in range(-5,6):
                u=x+j*.467
                self.panel(u,10.43,-2.73,.106,.97,.45,self.body,self.edge)
            self.panel(x,10.39,-1.74,2.85,.19,.68,self.dark,self.trim)
            self.panel(x,10.54,-3.63,2.98,.14,.83,self.body,self.edge)
            # Sloping heat shields with rolled lips above the furnace doors.
            for i in range(-2,3):
                u=x+i*1.04
                self.loft([[(u+du,-d,z+dz) for du,dz in
                           [(-.5,-.09),(.5,-.09),(.5,.04),(.37,.13),(-.37,.13),(-.5,.04)]]
                           for d,z in [(9.81,-1.31),(10.46,-1.31),(10.91,-1.79),(10.96,-2.)]],
                          self.body,[self.body,self.trim,self.edge])
                self.panel(u,11.,-1.91,.31,.043,.19,self.dark)
            for s in (-1,1):
                self.pipe([(x+s*2.56,10.55,-3.54),(x+s*2.56,10.93,-2.09),
                           (x+s*2.56,10.91,-1.77)],.09,self.edge)
        for x in PIERS:
            for j in (-1,1):
                u=x+.34*j
                self.pipe([(u,9.32,-1.62),(u,10.14,-1.62),(u,10.48,-1.98),
                           (u,10.48,-3.82),(u,10.07,-4.29),(u,9.41,-4.29)],.255,self.trim,10)
                for h in (-2.32,-3.58):
                    self.pipe([(u,10.48,h-.17),(u,10.48,h+.17)],.315,self.edge,10)
            # One cast hand wheel drives both isolation valves.
            self.pin(x,10.66,-2.95,[(-.48,.29),(.07,.31),(.12,.22),(.27,.16)],
                     self.body,10,[self.dark,self.edge,self.trim])
            def at(a,r):
                return (x+r*cos(a),10.96,-2.95+r*sin(a))
            self.pipe([at(tau*i/14,.48) for i in range(15)],.075,self.trim,6)
            for j in range(5):
                a=tau*j/5
                self.pipe([at(a,.10),at(a+.24,.47)],.055,self.body,5)
            self.pin(x,10.95,-2.95,[(-.04,.13),(.088,.09)],self.light,8)

    def submersible(self):
        self.industrial()
        for x in BAYS:
            self.panel(x,9.93,-2.64,3.48,1.35,2.43,self.body,self.edge,.56)
            for i in (-1,0,1):
                u=x+i*2.08
                self.pin(u,9.97,-2.64,[(-.29,.87),(.17,.95),(.28,.83),(.4,.71),(.46,.61),
                         (.50,.55),(.61,.39),(.67,.14)],self.dark,16,
                         [self.dark,self.edge,self.trim,self.dark,self.light,self.glass,self.glass])
                for j in range(6):
                    a=tau*j/6
                    self.pin(u+.80*cos(a),10.27,-2.64+.80*sin(a),[(0,.068),(.09,.052)],self.edge,6)
                # An anti-impact cage follows the viewport's convex glass.
                for tilt in (-.58,.58):
                    self.pipe([(u+r*cos(tilt),d,-2.64+r*sin(tilt)) for r,d in
                               [(-.89,10.16),(-.54,10.59),(0,10.76),(.54,10.59),(.89,10.16)]],
                              .046,self.edge,5)
                self.panel(u,10.34,-1.52,.62,.102,.58,self.dark)
                self.panel(u,10.37,-1.51,.39,.046,.09,self.light)
            self.pipe([(x-2.85,10.12,-3.72),(x+2.85,10.12,-3.72)],.105,self.trim)
        for x in PIERS:
            self.panel(x,10.15,-2.95,.49,1.75,2.04,self.dark,self.edge,.33)
            for i in range(6):
                self.panel(x,10.31,-2.1-.29*i,.34,.075,.29,self.edge)
            self.pin(x,10.18,-4.13,[(0,.38),(.21,.41),(.31,.28),(.42,.18)],
                     self.trim,10,[self.trim,self.edge,self.light])
            # Paired nitrogen bottles with convex ends and copper bands.
            for s in (-1,1):
                u=x+s*.51
                self.lathe([(u,-10.51,h,r,r) for h,r in [
                    (-3.81,.10),(-3.70,.22),(-3.52,.23),(-3.41,.24),(-2.31,.23),
                    (-2.2,.24),(-2.04,.21),(-1.91,.094),(-1.76,.08)]],
                    self.dark,8,bands=[self.edge,self.glass,self.trim,self.body,
                                       self.trim,self.glass,self.edge,self.light])
                self.pipe([(u,10.51,-1.78),(u,10.47,-1.61),(x,10.1,-1.5)],.054,self.trim,5)
                self.pipe([(u,10.51,-3.75),(u,10.38,-4.07),(x,10.36,-4.13)],.09,self.body,5)

    def airlocks(self):
        yard=self.world=='shipyard'
        depth=10.12 if yard else 9.79
        # The central keel remains open for service arms. Docking couplers
        # flank it with concentric bayonets and recessed, shielded coils.
        for sign in (-1,1):
            x=sign*5.96
            self.panel(x,depth,-2.39,2.40,1.11,1.36,self.dark,self.body,.55)
            if yard:
                # The gantry rides on two projecting toothed rack sections.
                for h in (-1.48,-3.22):
                    self.panel(x,depth+.57,h,2.22,.15,.86,self.body,self.edge)
                    for j in range(-4,5):
                        self.panel(x+j*.455,depth+.66,h,.138,.101,.21,
                                   self.trim if j%2 else self.dark)
                for j in (-1,0,1):
                    self.pin(x+j*.59,depth+.24,-2.33,[(0,.28),(.13,.28),(.18,.19),(.20,.11)],
                             self.dark,8,[self.body,self.edge,self.trim])
                for i in range(-3,4):
                    self.panel(x+i*.58,depth+.13,-2.32,.24,.71,.39,self.body,self.edge)
                    self.panel(x+i*.58,depth+.21,-2.28,.116,.48,.19,self.dark)
                for h in (-1.68,-3.03):
                    self.pipe([(x-1.94,depth+.29,h),(x+1.94,depth+.29,h)],.104,self.trim)
                for u in (-1.61,1.61):
                    self.panel(x+u,depth+.38,-2.4,.31,.52,.59,self.trim,self.edge)
                    self.panel(x+u,depth+.49,-2.4,.18,.092,.16,self.light)
                # Interlocked roller carriages and twin hydraulic traction lines.
                for j in (-1,1):
                    u=x+j*.62
                    self.pin(u,10.42,-2.37,[(-.23,.54),(.09,.55),(.19,.48),(.26,.43),
                             (.24,.35),(.26,.21),(.31,.15)],self.dark,12,
                             [self.body,self.edge,self.trim,self.light,self.dark,self.edge])
                    for k in range(6):
                        self.petal(u,10.68,-2.37,tau*k/6,.14,.35,.064,self.body)
                for h in (-1.73,-3.01):
                    self.pipe([(x+u,10.6+lift,h) for u,lift in [(-1.74,-.21),(-1.13,.14),
                               (1.13,.14),(1.74,-.21)]],.076,self.edge,6)
                    for u in (-.88,0,.88):
                        self.pipe([(x+u+t,10.74,h) for t in (-.07,.07)],.117,self.trim,7)
            else:
                # Segmented locking dogs and offset hydraulic feed around
                # the circular coupler. Do not cover the cyan sealing ring.
                for i in range(8):
                    a=tau*(i+.5)/8
                    self.pipe([(x+r*cos(a),depth+d,-2.37+r*sin(a)) for r,d in
                               [(1.08,-.03),(1.08,.29),(.88,.52),(.75,.52)]],
                              .106,self.trim if i%2 else self.edge,6)
                for s in (-1,1):
                    self.pipe([(x+s*r,depth+d,z) for r,d,z in
                               [(1.87,0,-1.64),(1.87,.42,-1.64),(1.33,.42,-1.64),
                                (1.13,.42,-1.84),(.89,.42,-2.22)]],.094,self.edge,8)
                    self.panel(x+s*1.57,depth+.32,-3.06,.41,.13,.52,self.dark,self.edge)
                    self.panel(x+s*1.57,depth+.4,-3.06,.26,.05,.18,self.light)
                self.pin(x,depth,-2.37,[(-.34,.87),(.17,.93),(.39,.8),(.42,.66),
                         (.48,.60),(.50,.48),(.56,.39),(.58,.27)],self.body,16,
                         [self.body,self.edge,self.dark,self.light,self.glass,self.edge,self.dark])
                for j in range(6):
                    a=tau*j/6
                    self.pin(x+.71*cos(a),depth+.4,-2.37+.71*sin(a),
                             [(-.08,.12),(.14,.08)],self.trim,6)
                for side in (-1,1):
                    for j in range(4):
                        self.panel(x+1.55*side,depth+.13,-1.92-.28*j,.44,.085,.38,self.edge)
                # Radiator cassettes lead to the coupler on either side.
                # The open end of each cable duct is recessed in the fascia.
                for s in (-1,1):
                    for h in (-1.69,-3.09):
                        self.pipe([(x+s*u,d,h) for u,d in [(1.24,10.04),(1.44,10.39),
                                   (1.92,10.39),(2.14,9.77)]],.08,self.trim,6)
                    for j in range(5):
                        u=x+s*(1.34+.16*j)
                        self.panel(u,10.27,-2.37,.063,.52,.52,self.body,self.edge,.045)
                    self.panel(x+s*1.67,10.34,-2.37,.44,.088,.24,self.dark)
                    self.panel(x+s*1.67,10.39,-2.37,.31,.043,.09,self.light)
                for j in range(8):
                    self.petal(x,10.36,-2.37,tau*j/8,.12,.43,.09,self.trim)
                self.pin(x,10.37,-2.37,[(-.12,.18),(.10,.14),(.12,.078)],
                         self.dark,10,[self.edge,self.light])
            u=sign*8.46
            self.panel(u,depth+.16,-2.22,.47,1.27,1.52,self.body,self.edge,.27)
            self.panel(u,depth+.29,-2.32,.26,.81,.19,self.dark)
            self.panel(u,depth+.34,-2.08,.083,.46,.13,self.light)

    def build(self):
        if self.world in ORBIT:
            self.airlocks()
        else:
            {'heliostat':self.garden,'grotto':self.cavern,'sanctuary':self.temple,
             'forge':self.smelter,'frost':self.polar,'abyss':self.submersible}[self.world]()
        depth=SOCKET_DEPTH.get(self.world,0)
        if depth:
            for x in PIERS:
                self.panel(x,9.52,-8.76-depth/2,.83,.12+depth/2,1.19,self.dark,self.body)
        base=-3.50 if self.world in ORBIT else -8.88-depth
        self.vertices=[(x,y,h-base) for x,y,h in self.vertices]
        model=self.object(self.world+'-gallery')
        finish_surface(model,reach=.68)
        folder=MODELS/'scenery'
        export_model(model,6800,folder)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(model.name+'.blend')),compress=True)


if __name__=='__main__':
    chosen=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else FINISHES
    for name in chosen:
        reset_scene()
        Bay(name).build()
