"""Corner fittings for the eight decks. The radial axis points along -Y.
The heel sits at z=0 (-3.50 in the game) inside the deck bearing.
"""
from math import cos, sin, tau, pi, exp
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.style import clipped_rectangle
from blender_sculpt import paint

# Ground, casing, relief, lens or foliage, signal.
PAINT = {
    'observatory': ('101d32','36577a','a8bdd2','296596','7ce3ff'),
    'shipyard':    ('101c30','4b6584','d8e2eb','d16120','ffc46a'),
    'frost':       ('14273d','35627e','e6f4ff','81cce7','ffc578'),
    'abyss':       ('0e2230','27767b','ef9868','ab4472','89ffe9'),
    'grotto':      ('241637','644c80','dabef2','8755d3','81e4fc'),
    'forge':       ('231824','624035','c47743','8a3820','ff9226'),
    'heliostat':   ('434022','a26b41','edd19a','639637','ffd356'),
    'sanctuary':   ('30233e','93634f','e3b279','246061','ffd695')
}


class Corbel(Sculpture):
    def __init__(self,world):
        super().__init__()
        self.rng=Random(183)
        patina=world in ('heliostat','grotto','abyss','frost')
        finishes=[(.23,.66),(.37,.45),(.12 if patina else .62,.33),
                  (.03 if patina else .41,.52 if world=='heliostat' else .23),(.04,.31)]
        ink=[]
        for i,hexcode in enumerate(PAINT[world]):
            tint=tuple((int(hexcode[k:k+2],16)/255)**2.2 for k in (0,2,4))
            emission={'heliostat':.37,'shipyard':.68}.get(world,1.65) if i==4 else 0
            ink.append(paint('Corbel '+world+' '+str(i),tint,*finishes[i],emission))
        self.ink=ink

    def bell(self,x,d,profile,sides=12):
        rings=[(x,-d,h,r,r) for h,r,_ in profile]
        colors=[self.ink[m] for _,_,m in profile]
        self.lathe(rings,colors[0],sides,bands=colors[1:],phase=pi/sides)

    def wire(self,path,size,mat,n=6):
        self.cable([(x,-d,h,size) for x,d,h in path],self.ink[mat],n)

    def shelf(self,sections):
        rings=[]
        for h,x,d,span,reach,mat in sections:
            rings.append([(x+a,b-d,h) for a,b in clipped_rectangle(span,reach,min(span,reach)*.54)])
        self.loft(rings,self.ink[0],[self.ink[s[-1]] for s in sections[1:]])

    def saddle(self):
        # The heel and two grooved ribs carry the load into the chamfer.
        self.shelf([(0,0,-1.34,.47,.54,0),(.21,0,-1.29,.62,.65,1),
                    (1.10,0,-.55,.76,1.04,0),(1.39,0,.03,.87,1.41,1)])
        self.shelf([(1.26,0,.08,1.0,1.39,0),(1.40,0,.09,1.14,1.58,2),
                    (1.64,0,.09,1.14,1.58,1),(1.69,0,.09,1.03,1.49,2)])
        for k in (-1,1):
            self.wire([(k*.41,-1.47,.19),(k*.55,-.42,.51),
                       (k*.83,.83,1.18),(k*.83,1.,1.43)],.15,1,8)
            self.wire([(k*.53,-.90,.14),(k*.68,.03,.56),(k*.90,1.10,1.35)],.057,2)
            self.bell(k*.96,.14,[(1.62,.12,0),(1.78,.125,1),(1.82,.081,2)],6)

    def barrel(self,x,d,h,profile,n=16):
        # Hollow, stepped objective or drum, looking outward.
        self.loft([[(x+r*cos(a*tau/n),-d-u,h+r*sin(a*tau/n)) for a in range(n)]
                   for u,r,_ in profile],self.ink[0],[self.ink[m] for _,_,m in profile[1:]])

    def vane(self,stations,body,lip):
        # Fold a sheet from a line of left/right pairs. A narrow rolled
        # edge catches the light along the seam, even viewed from above.
        rings=[]
        for left,right,thickness in stations:
            x,d,h=left
            u,v,w=right
            rings.append([(x,-d,h-thickness),(x,-d,h),
                          (x*.89+u*.11,-d*.89-v*.11,h*.89+w*.11+thickness*.46),
                          (u,-v,w),(u,-v,w-thickness)])
        self.loft(rings,self.ink[lip],[self.ink[body]]*(len(rings)-1))
        for i in range(len(rings)-1):
            self.finishes[-1-5*(i+1)+1]=self.palette.index(self.ink[lip])

    def observatory(self):
        self.bell(0,.66,[(1.55,1,0),(1.81,.94,1),(1.86,.79,2),(2.24,.64,0)])
        self.barrel(0,.35,2.38,[(-.63,.67,0),(-.49,.76,2),(.5,.76,1),(.67,.68,2),
                                  (.73,.72,0),(1.15,.72,1),(1.26,.66,2),(1.27,.55,2),
                                  (1.14,.51,0),(1.25,.42,3),(1.30,.27,3),(1.32,.19,4)],20)
        for k in (-1,1):
            self.barrel(.91*k,.32,2.18,[(-.53,.215,0),(.29,.29,1),(.84,.24,2),
                                            (.93,.25,0),(.97,.14,4)],10)
            self.wire([(k*.37,-.7,2.21),(k*.91,-.33,2.27),(k*.91,.15,2.2)],.104,1)
        for k in range(9):
            a=pi*(.07+k*.108)
            self.wire([(.733*cos(a),t,2.38+.733*sin(a)) for t in (0,.74)],.048,2,5)
        # Slotted solar hood. The centre is cut back over the glass so
        # all three objectives are visible through the gaps between blades.
        for i in range(7):
            a=(i-3)*.417
            def point(b,d,r):
                return (r*sin(b),d,2.38+r*cos(b))
            self.vane([(point(a-.18,d,r),point(a+.18,d,r),.058)
                       for d,r in [(.84,.72),(1.05,.795),(1.49,.794),
                                   (1.99-.20*cos(a),.733)]],1 if i%2 else 3,2)
        self.barrel(0,1.67,2.38,[(-.048,.36,0),(.008,.296,2),
                                  (.021,.238,3),(.013,.18,4)],20)

    def shipyard(self):
        # A cable passes through the return guide and winds around a grooved drum.
        self.bell(0,.72,[(1.58,1,0),(1.84,.93,3),(1.92,.76,0),(2.83,.77,1),
                        (2.91,.99,3),(3.02,.99,3),(3.09,.86,2),(3.10,.59,0),
                        (3.15,.51,1),(3.16,.39,4),(3.18,.34,0),(3.20,.24,1)])
        self.bell(0,.72,[(3.17,.17,0),(3.24,.15,2),(3.25,.094,0)],6)
        self.wire([(.79*cos(i*pi/10),.72+.79*sin(i*pi/10),1.96+i*.0127)
                   for i in range(65)],.115,0,7)
        for k in (-1,1):
            self.wire([(k*.8,.79,2.14),(k*.95,.02,2.1),(k*.74,-.8,1.84)],.095,0)
            self.barrel(k*.98,.2,2.15,[(-.54,.18,0),(.09,.225,3),(.55,.21,1),
                                         (.63,.16,2),(.65,.097,4)],8)
        for i in range(8):
            a=tau*i/8
            self.bell(.73*cos(a),.72+.73*sin(a),[(3.01,.066,0),(3.12,.071,1)],6)
            # Pressed radial gussets tie the spool hub into its toothed rim.
            self.vane([((r*cos(a-.17),.72+r*sin(a-.17),h),
                        (r*cos(a+.17),.72+r*sin(a+.17),h-.025),.067)
                       for r,h in [(.46,3.151),(.64,3.137),(.92,3.082)]],3,2)
        for k in (-1,1):
            self.wire([(k*.9,-.15,1.72),(k*1.12,.46,1.89),(k*1.11,1.42,1.82),
                       (k*.83,1.69,1.65),(k*.78,1.71,1.03)],.097,3,7)

    def forge(self):
        # Tall refractory cowls with a nested hot throat and cooled cheek pipes.
        for x,d,h,r in [(-.60,.35,3.10,.47),(.60,.35,3.10,.47),(0,1.13,2.73,.54)]:
            self.bell(x,d,[(1.63,r,0),(1.86,r*1.12,2),(2,r,3),(h-.41,r*.79,1),
                            (h-.36,r,2),(h-.13,r,0),(h,r*.91,2),(h,r*.71,3),
                            (h-.22,r*.65,0),(h-.39,r*.42,4)],12)
            for i in range(5):
                a=.28+i*.65
                self.wire([(x+r*s*cos(a),d+r*s*sin(a),y)
                           for s,y in [(1.05,1.83),(.97,2.05),(.86,h-.39)]],.044,2,5)
        for k in (-1,1):
            self.wire([(k*.65,-.44,2.5),(k*1.13,.14,2.33),(k*1.16,.96,2.3),
                       (k*.86,1.45,1.76),(k*.47,1.46,1.33)],.123,3,8)
        # Chamotte petals direct the exhaust up out of the three cowls.
        for x,d,h,r in [(-.60,.35,3.10,.47),(.60,.35,3.10,.47),(0,1.13,2.73,.54)]:
            for i in range(7):
                a=tau*i/7
                def lip(t,s,z):
                    return (x+s*r*cos(t),d+s*r*sin(t),h+z)
                self.vane([(lip(a-.38,s,z),lip(a+.38,s,z-.042),.047)
                           for s,z in [(1.02,-.08),(.93,.101),(.67,.142)]],1,2)

    def sanctuary(self):
        self.bell(0,.71,[(1.52,.88,0),(1.78,.89,2),(1.91,.61,1),(2.06,.50,2),
                         (2.23,.56,4),(2.60,.49,4),(2.66,.56,2)],8)
        for i in range(8):
            a=tau*(i+.5)/8
            self.wire([(r*cos(a),.71+r*sin(a),z) for r,z in [(.6,1.79),(.62,2.18),
                       (.55,2.6),(.98,2.82)]],.049,1)
        for level,r in [(2.64,.98),(2.91,.63)]:
            self.loft([[(s*r*cos(a*pi/8),-.71+s*r*sin(a*pi/8),
                         level+z+s*.11*cos(pi*a)) for a in range(16)]
                       for s,z in [(.39,-.06),(1,.006),(1,.092),(.69,.12),(.25,.24)]],
                      self.ink[1],[self.ink[i] for i in [1,2,3,3]])
        self.bell(0,.71,[(3.08,.24,1),(3.19,.18,2),(3.26,.037,2)],8)
        for s in (-1,1):
            self.wire([(s*.81,1.41,1.38),(s*.81,1.41,.84)],.037,2)
            self.bell(s*.81,1.41,[(.51,.06,0),(.73,.18,2),(.86,.08,4)],6)
        # A pierced copper canopy with a scalloped edge over the lantern.
        for i in range(8):
            a=tau*i/8
            self.vane([((r*cos(a-w),.71+r*sin(a-w),h),
                        (r*cos(a+w),.71+r*sin(a+w),h),.045)
                       for r,w,h in [(.155,.33,3.164),(.51,.32,3.061),
                                     (.81,.31,2.933),(1.09,.24,2.87),(1.18,.023,2.94)]],3,2)
            self.wire([(r*cos(a),.71+r*sin(a),h) for r,h in
                       [(.56,2.12),(.72,2.42),(.76,2.71),(.92,2.84)]],.039,2,5)

    def crystal(self,x,d,h,sx,sd,sz,w,cap,body,tip):
        # Uneven hexagonal barrel. The six planes meet a tilted termination.
        angle=self.rng.random()
        contour=[(w*cos(angle+i*pi/3),w*sin(angle+i*pi/3)) for i in range(6)]
        self.loft([[(x+sx*t+u*r,-d-sd*t+v*r,h+sz*t+v*lean) for u,v in contour]
                   for t,r,lean in [(0,.69,0),(.28,1,.04),(.78,.93,.35),(.96,.43,.14),(1,.09,0)]],
                  self.ink[body],[self.ink[m] for m in (cap,body,cap,tip)])

    def frost(self):
        self.shelf([(1.65,0,.58,.96,.78,1),(2.28,0,.58,1,.78,1),(2.51,0,.58,1.05,.76,2)])
        for k in (-1,1):
            self.wire([(k*.61,-.58,2.56),(k*.89,.21,2.7),(k*.91,1.18,2.61),
                       (k*.84,1.53,2.16),(k*.84,1.51,1.45)],.16,1,8)
            self.barrel(k*.83,1.51,2.18,[(-.29,.21,1),(.09,.219,0),(.14,.155,4)],8)
        for i in range(9):
            self.wire([((i-4)*.166,u,h) for u,h in [(-.08,2.44),(.3,2.67),
                       (1.19,2.58),(1.39,2.24),(1.39,1.93)]],.071,2,5)
        for i in range(12):
            x=self.rng.uniform(-1.07,1.07)
            self.crystal(x,1.58,1.62,x*.14,.16,-self.rng.uniform(.31,1.34),.133,2,3,2)
        for x in (-.81,.67,.91):
            self.crystal(x,.32,2.33,x*.26,.48,self.rng.uniform(.48,.83),.23,2,3,2)
        # The front of each fin curls into a hanging ice lip.
        for j in range(8):
            x=(j-3.5)*.167
            self.vane([((x-w,d,h),(x+w,d,h-.024),.08) for w,d,h in
                       [(.069,.2,2.54),(.065,.95,2.66),(.06,1.38,2.49),
                        (.049,1.49,2.27),(.016,1.59,1.71+.21*sin(j*4))]],3,2)

    def grotto(self):
        self.bell(0,.71,[(1.61,.80,0),(1.87,1,1),(2.0,.95,3),(2.04,.79,2),(1.90,.69,4)],10)
        for i in range(13):
            a=i*2.39996
            r=(i/14)**.5
            l=1.27-.77*r+self.rng.uniform(-.17,.13)
            self.crystal(.81*r*cos(a),.71+.81*r*sin(a),1.81,.68*r*cos(a),.60*r*sin(a),
                         l,.31-.12*r,2,3,4 if i%4==0 else 2)
        for k in range(7):
            a=k*.41+.30
            self.crystal(.89*cos(a),.71+.89*sin(a),1.8,.34*cos(a),.34*sin(a),
                         -.48-.34*(k%2),.12,3,1,2)
        # Smaller daughter crystals share the base of each major facet.
        for i in range(14):
            a=tau*i/14+.075
            self.crystal(.75*cos(a),.71+.75*sin(a),1.91,.54*cos(a),.54*sin(a),
                         .18+.42*self.rng.random(),.157,3,1,4 if i%4==1 else 2)

    def heliostat(self):
        self.bell(0,.78,[(1.48,.61,0),(1.65,.67,2),(1.93,.90,1),(2.,.98,2),(2.12,.93,1),
                         (2.12,.83,2),(2.05,.81,0)])
        for i in range(28):
            a=2.39996*i
            r=.34+.023*i
            h=self.rng.uniform(.52,1.06)-.031*i
            def leaf(t,z,w):
                return (cos(a)*r*t,-.78+sin(a)*r*t,2.04+z,w,w*.48)
            self.blade([leaf(.4,-.08,.04),leaf(.94,h*.65+.26,.235),leaf(1.43,h+.23,.175),
                        leaf(1.67,h-.72*r**2,.012)],self.ink[3],self.ink[0])
        for i in range(5):
            a=2.4*i
            x,d,h=.56*cos(a),.78+.59*sin(a),2.85+.22*cos(a)
            self.wire([(0,.8,2.04),(x,d,h)],.036,3,5)
            self.bell(x,d,[(h-.1,.055,3),(h,.28,4),(h+.07,.206,4),(h+.105,.086,1)],8)
        for k in range(3):
            x=(k-1)*.52
            path=[(x+.11*sin(j*1.67+k),1.48+min(1,j)*.36,2.05-j*.295) for j in range(6-k)]
            self.wire(path,.038,0,5)
            for j,(u,v,h) in enumerate(path[1:]):
                s=(-1)**j
                self.blade([(u,-v,h,.025,.02),(u+s*.17,-v-.11,h-.10,.147,.066),
                            (u+s*.22,-v-.21,h-.35,.012,.012)],self.ink[3],self.ink[0])
        for i in range(5):
            a=2.4*i
            x,d,h=.56*cos(a),.78+.59*sin(a),2.85+.22*cos(a)
            # Open petals around the five gold centres.
            for j in range(5):
                t=tau*j/5+i
                self.loft([[(x+r*cos(t+u),-d-r*sin(t+u),h+z+lift)
                            for u,lift in [(-w,0),(w,0),(0,.049)]]
                           for r,w,z in [(.18,.42,-.01),(.385,.21,.091)]],self.ink[2])

    def abyss(self):
        self.bell(0,.71,[(1.45,.81,0),(1.76,.97,1),(1.84,.86,2),(1.91,.73,0)],12)
        # A tilted logarithmic whorl in the cradle. The last chamber
        # doubles back inside the lip to form a recessed aperture.
        chambers=[]
        for i in [*range(21),19.93]:
            a=i*.485-3.85
            r=.055*exp(i*.102)
            wall=r*(.36 if i==19.93 else .55)
            ring=[]
            for j in range(8):
                b=tau*j/8
                q=r+wall*cos(b)
                ring.append((q*cos(a),-.92+q*sin(a)*.56-wall*sin(b)*.83,
                             2.32+q*sin(a)*.83+wall*sin(b)*.56))
            chambers.append(ring)
        self.loft(chambers,self.ink[1],[self.ink[3 if j%3==0 else 2]
                  for j in range(20)]+[self.ink[0]])
        # Forking sea fans spread from an old collector, staggered in depth.
        def twig(x,d,h,a,r,l,depth):
            b=a+self.rng.uniform(-.32,.32)
            x1,y1,h1=x+l*sin(b),d+self.rng.uniform(-.14,.14),h+l*cos(b)
            self.cable([(x,-d,h,r),(x1,-y1,h1,r*.69)],self.ink[3 if depth>1 else 2],5)
            if depth:
                for s in (-1,1):
                    twig(x1,y1,h1,b+s*.53,r*.69,l*.75,depth-1)
            else:
                self.bell(x1,y1,[(h1-.047,.039,2),(h1,.069,4),(h1+.083,.021,4)],5)
        for x in (-.41,.41):
            twig(x,.61,1.78,x*.81,.142,.51,3)
        for i in range(13):
            a=.21+i*.223
            h=2.09+.27*sin(i*1.81)
            self.bell(.88*cos(a),.72+.82*sin(a),[(1.68,.112,0),(h-.15,.118,1),
                      (h,.176,3),(h+.036,.132,2),(h-.08,.09,4)],5)
        # Fluted fins growing from the outside of the nautilus spiral.
        for j in range(8):
            a=(13+j)*.485-3.85
            r=.055*exp((13+j)*.102)
            def fin(t,s,offset):
                q=r*s
                return (q*cos(t),.92-q*sin(t)*.56+offset,2.32+q*sin(t)*.83)
            self.vane([(fin(a-.14,s,u),fin(a+.14,s,u),.035) for s,u in
                       [(1.03,.076),(1.34,.138),(1.61,.083)]],2,3)

    def build(self,world):
        self.saddle()
        getattr(self,world)()
        model=self.object(world+'-corbel')
        finish_surface(model,reach=.47)
        target=MODELS/'scenery'
        export_model(model,2600,target)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(target/(model.name+'.blend')),compress=True)


if __name__=='__main__':
    chosen=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else PAINT
    for name in chosen:
        reset_scene()
        Corbel(name).build(name)
