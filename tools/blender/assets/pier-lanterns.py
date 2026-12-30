"""One cantilever per bearing face. Origin at the keel, outboard is -Y.
The common stepped shoe is bolted into the centre of the sill at 10.65 m.
"""
from math import atan2, cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from tools.style import clipped_rectangle
from blender_sculpt import paint

# Casing, polished edge, secondary material, illuminated interior.
PALETTES = {
    'observatory': ('375885','a7cadc','287faa','70edff'),
    'shipyard': ('364968','cae6ec','e06a25','ffb25a'),
    'frost': ('33557b','e9f9ff','75d1f6','ffc472'),
    'forge': ('603f38','cb8853','ae3714','ff7617'),
    'heliostat': ('9a6636','f4c778','318574','ffdb65'),
    'grotto': ('413566','ccadfc','8e58da','71ecff'),
    'abyss': ('24525c','ffa67f','bd457b','70ffe9'),
    'sanctuary': ('734544','edb179','237a79','ffd58a')
}


class Lantern(Sculpture):
    def __init__(self, world):
        super().__init__()
        self.world=world
        self.drives={}
        self.coats=[]
        for i,swatch in enumerate(('172132',*PALETTES[world])):
            rgb=tuple((int(swatch[j:j+2],16)/255)**2.2 for j in (0,2,4))
            metal,rough=((.18,.68),(.44,.44),(.57,.27),(.14,.28),(.06,.32))[i]
            self.coats.append(paint(f'Lantern {world} {i}',rgb,metal,rough,
                                    (2.4 if world=='forge' else 1.38) if i==4 else 0))

    def revolved(self,x,d,rows,n=12):
        self.lathe([(x,-d,h,r,r) for h,r,_ in rows],self.coats[rows[0][2]],n,
                   bands=[self.coats[k] for h,r,k in rows[1:]],phase=pi/n)

    def cable_run(self,path,r,k,n=6):
        self.cable([(x,-d,z,r) for x,d,z in path],self.coats[k],n)

    def plate(self,rows):
        rings=[[(x,y-d,h) for x,y in clipped_rectangle(w,l,min(w,l)*.48)]
               for h,d,w,l,_ in rows]
        self.loft(rings,self.coats[0],[self.coats[k] for h,d,w,l,k in rows[1:]])

    def leaf(self,angle,rows,k,edge):
        self.blade([(r*cos(angle),-.82-r*sin(angle),z,w,h) for r,z,w,h in rows],
                   self.coats[k],self.coats[edge])

    def drive(self,start,weight=1,phase=0):
        # A separate UV pair keeps all moving parts on the original five
        # materials. The first UV set retains physical machining scale.
        for i in range(start,len(self.vertices)):
            self.drives[i]=(weight,phase)

    def arc(self,x,d,r,z,start,end,w,h,k,steps):
        # Curved strap with a bevel catching the key light.
        rings=[]
        for i in range(steps+1):
            a=start+(end-start)*i/steps
            rings.append([(x+(r+u*w)*cos(a),-d-(r+u*w)*sin(a),z+v*h)
                         for u,v in ((-1,-1),(1,-1),(1,.32),(.45,1),(-1,1))])
        self.loft(rings,self.coats[k])

    def bracket(self):
        # The sloping cheek follows the loading line into the heel.
        self.plate([(0,-.84,.5,.5,0),(.21,-.78,.65,.56,1),
                    (.83,-.31,.91,1.07,0),(.93,-.24,1.01,1.18,2),
                    (.992,-.21,1.01,1.2,1),(1.04,-.20,.95,1.18,0),(1.24,.04,1.17,1.42,1),
                    (1.34,.04,1.22,1.46,2),(1.49,.04,1.13,1.38,1)])
        for k in (-1,1):
            self.cable_run([(k*.38,-.97,.16),(k*.68,.48,.76),(k*.82,1.28,1.24)],.117,2)
            self.saddle(k)

        # A floating seam between the head and the heel. The recessed
        # centre catches contact shadow from the wider ledge above.
        self.plate([(1.475,.06,1.06,1.29,0),(1.515,.06,1.02,1.23,1)])

    # Each saddle seats the optical head on two cantilevers, tied to the
    # gallery at d=-.9. Stations are (outboard, transverse, height, radius).
    # The ledge is flat on top so the light pipes sit in their own rebates.
    SADDLES={
        'observatory':[(-1.11,1.79,2.52,.194),(-.49,1.77,2.49,.21),(.25,1.61,2.09,.16),
                       (1.14,1.44,1.88,.18),(1.54,1.1,1.6,.12),(1.52,.71,1.31,.11)],
        'shipyard':[(-1.08,1.65,2.21,.244),(-.28,1.65,2.16,.244),(.12,1.49,1.96,.21),
                    (1.14,1.49,1.96,.21),(1.48,1.28,1.79,.215),(1.35,.87,1.31,.17)],
        'frost':[(-1.,1.76,2.41,.2),(-.12,1.84,2.34,.174),(.68,1.68,2.21,.13),
                 (1.59,1.38,1.95,.095),(1.43,1.21,1.74,.11),(1.23,.84,1.32,.18)],
        'forge':[(-1.23,1.77,2.24,.232),(-.34,1.77,2.24,.202),(.04,1.62,1.93,.178),
                 (1.02,1.63,1.93,.174),(1.27,1.25,1.74,.191),(1.27,.83,1.27,.116)],
        'heliostat':[(-1.,1.6,2.11,.22),(-.28,1.84,2.3,.19),(.44,1.93,2.24,.154),
                     (1.16,1.72,1.99,.153),(1.55,1.25,1.65,.18),(1.23,.91,1.37,.108)],
        'grotto':[(-1.,1.81,2.12,.217),(-.12,1.83,2.52,.146),(.21,1.79,2.66,.08),
                  (.77,1.61,2.11,.13),(1.12,1.44,1.69,.184),(1.04,.81,1.31,.122)],
        'abyss':[(-1.08,1.54,2.12,.172),(-.32,1.82,2.29,.19),(.55,1.91,2.05,.153),
                 (1.18,1.81,1.88,.126),(1.62,1.43,1.78,.137),(1.32,.83,1.28,.148)],
        'sanctuary':[(-1.12,1.61,2.11,.186),(-.44,1.63,2.05,.193),(.38,1.78,1.96,.14),
                      (1.43,1.84,2.19,.084),(1.29,1.46,1.83,.133),(1.16,.9,1.24,.15)]
    }

    def saddle(self,k):
        rows=self.SADDLES[self.world]
        # Turn the section as the arm returns to the base of the lantern.
        def rail(i,u,v):
            d,x,h,w=rows[i]
            a,b=rows[max(0,i-1)],rows[min(i+1,len(rows)-1)]
            angle=atan2(b[1]-a[1],b[0]-a[0])
            return k*(x+u*w*cos(angle)),-d+u*w*sin(angle),h+v*w
        cross=[(-.65,-1.24),(.64,-1.24),(1,-.28),(1,.54),(.65,.92),(-.65,.92),(-1,.54)]
        start=len(self.faces)+1
        self.loft([[rail(i,u,v) for u,v in cross] for i in range(6)],self.coats[1])
        for i in range(5):
            for j,mat in [(0,0),(2,3),(3,2),(4,0),(5,2)]:
                self.face_finish(start+7*i+j,mat)
        # A non-moving vertex with a positive phase encodes arc length for
        # the glass and reflector. No sixth material or moving pivot needed.
        start=len(self.vertices)
        face=len(self.faces)+1
        profile=[(-.47,.84),(.47,.84),(.47,.99),(.31,1.14),(-.31,1.14),(-.47,.99)]
        self.loft([[rail(i,u,v) for u,v in profile] for i in range(5)],self.coats[2])
        for i,t in enumerate((.015,.29,.55,.81,1.)):
            if i<4:
                self.face_finish(face+6*i+3,4)
            for j in range(6):
                self.drives[start+i*6+j]=(0,t)
        # One mechanical keeper at the shoulder and a recessed pin.
        d,x,z,w=rows[1]
        self.revolved(k*x,d,[(z+.43*w,1.06*w,1),(z+1.23*w,1.04*w,2),
                            (z+1.41*w,.77*w,3),(z+1.45*w,.36*w,0)],5 if self.world=='abyss' else 7)

    def face_finish(self,index,coat):
        mat=self.coats[coat]
        if mat not in self.palette:
            self.palette.append(mat)
        self.finishes[index]=self.palette.index(mat)

    def observatory(self):
        # Gimballed star tracker with a concave segmented mirror and feed.
        self.revolved(0,.82,[(1.4,.65,0),(1.6,.69,1),(1.7,.58,2),(1.83,.41,0),
                            (1.94,.39,4),(2.14,.42,1)],16)
        rotor=len(self.vertices)
        for i in range(12):
            a=tau*(i+.025)/12
            b=tau*(i+.975)/12
            rings=[]
            for r,h in ((.22,1.98),(.6,2.1),(1.01,2.39),(1.11,2.58)):
                rings.append([(r*cos(t),-.82-r*sin(t),h+v)
                             for t,v in ((a,0),(b,0),(b,.091),(a,.091))])
            self.loft(rings,self.coats[1],[self.coats[1],self.coats[3],self.coats[2]])
        for i in range(3):
            a=tau*i/3
            self.cable_run([(cos(a),.82+sin(a),2.43),(0,.82,2.94)],.045,2)
        # A flared feed horn, a dark throat and a three-lobed secondary
        # reflector. All of these parts ride on the same tilting gimbal.
        self.revolved(0,.82,[(2.71,.23,0),(2.79,.235,2),(2.87,.13,0),
                            (2.976,.15,1),(3.02,.205,2),(3.066,.165,0),
                            (3.09,.088,4)],10)
        for i in range(3):
            a=tau*i/3
            self.leaf(a,[(.13,2.942,.044,.02),(.26,2.883,.084,.057),
                         (.49,2.716,.029,.019)],1,2)
        # Azimuth race and three illuminated notches over the feed struts.
        self.arc(0,.82,1.083,2.597,0,tau,.056,.073,1,30)
        self.arc(0,.82,.427,2.118,0,tau,.023,.023,2,14)
        for i in range(3):
            a=i*tau/3
            self.arc(0,.82,1.087,2.667,a-.31,a+.31,.039,.028,4 if i==0 else 2,5)
            self.cable_run([(.27*cos(a),.82+.27*sin(a),2.02),
                            (.93*cos(a),.82+.93*sin(a),2.39),
                            (1.09*cos(a),.82+1.09*sin(a),2.66)],.045,1,6)
        self.drive(rotor)

    def shipyard(self):
        # Two capstans share the same drive housing and a striped cable guide.
        self.plate([(1.43,.57,1.03,.82,0),(1.64,.57,1.1,.89,3),(1.86,.57,1,.81,1)])
        for k in (-1,1):
            rotor=len(self.vertices)
            self.revolved(k*.6,.71,[(1.78,.48,0),(1.94,.56,2),(2.15,.42,0),(2.39,.42,3),
                         (2.47,.54,4),(2.72,.57,1),(2.82,.46,2),(2.84,.29,0),(2.88,.18,4)],12)
            # Six recessed dogs grip the cable. The brass dog marks a turn.
            for j in range(6):
                a=j*tau/6
                self.arc(k*.6,.71,.39,2.84,a-.33,a+.33,.09,.05,3 if j==0 else 1,3)
            # Driving spindle and a pair of opposed ratchet pawls. Leave
            # narrow radial recesses between the pawls and the six dogs.
            self.revolved(k*.6,.71,[(2.815,.214,0),(2.891,.237,1),
                          (2.934,.21,2),(2.97,.12,0),(3.006,.09,3)],8)
            for a in (0,pi):
                self.arc(k*.6,.71,.251,2.927,a-.74,a+.74,.069,.056,3,3)
            self.drive(rotor,k)
            for i in range(2):
                z=2.11+i*.18
                self.cable_run([(k*1.6,-.51,z),(k*1.12,.46,z),(k*.98,1.02,z),
                                (k*.6,1.19,z),(k*.28,1.06,z),(0,.73,z)],.075,2,6)
            self.cable_run([(k*.31,.07,1.74),(k*.31,-.42,2.13),(k*.31,-1.27,2.13)],.13,3,7)

    def frost(self):
        # An insulated beacon with a slatted snow hood and rime below the lip.
        self.revolved(0,.8,[(1.4,.72,0),(1.59,.78,1),(1.7,.7,2),(1.83,.55,0),
                           (2.57,.55,4),(2.62,.73,1),(2.76,.81,2),(3.07,.42,2),
                           (3.15,.13,1)],12)
        for i in range(6):
            a=tau*i/6
            self.cable_run([(.64*cos(a),.8+.64*sin(a),h) for h in (1.62,2.72)],.086,1,6)
        for z in (2.,2.28,2.48):
            self.revolved(0,.8,[(z,.56,1),(z+.046,.6,3)],12)
        for i in range(11):
            a=.21+i*.271
            x,d=.75*cos(a),.8+.75*sin(a)
            self.revolved(x,d,[(2.3-.22*sin(4*i),.014,3),(2.58,.089,3),(2.72,.11,2)],5)
        # Raised radome, sweep lamp and fixed snow guards.
        self.revolved(0,.8,[(3.01,.36,0),(3.12,.31,1),(3.21,.23,3),(3.25,.126,4)],12)
        # Alternating flutes in the snow cowl. Each narrows into a
        # rolled drip edge, with the rim hanging over the ice fingers.
        for i in range(6):
            a=(i+.5)*tau/6
            rings=[]
            for r,z,w,drop in [(.33,3.126,.31,.05),(.52,3.037,.42,.071),
                               (.84,2.816,.45,.082),(.89,2.682,.33,.06)]:
                rings.append([(r*cos(a+b*w),-.8-r*sin(a+b*w),z+dz*drop)
                              for b,dz in [(-1,-1),(-1,-.28),(-.35,.12),
                                           (.35,.12),(1,-.28),(1,-1)]])
            self.loft(rings,self.coats[1],[self.coats[3],self.coats[2],self.coats[1]])
        for i in range(6):
            a=tau*i/6
            self.cable_run([(r*cos(a),.8+r*sin(a),z) for r,z in
                           ((.26,3.126),(.45,3.07),(.81,2.78),(.80,2.68))],.041,1,5)
        rotor=len(self.vertices)
        self.arc(0,.8,.588,2.147,-.74,.74,.032,.091,4,8)
        self.arc(0,.8,.617,2.147,2.1,4.2,.032,.095,1,10)
        self.drive(rotor)

    def forge(self):
        # A crucible suspended by a copper yoke. The molten meniscus sits
        # inside the rim, with the refractory ribs rising above the handles.
        self.revolved(0,.82,[(1.35,.51,0),(1.75,.73,1),(1.88,.83,2),(2.44,.95,3),
                            (2.57,1.04,0),(2.73,1.04,2),(2.73,.85,1),(2.45,.81,0),
                            (2.47,.72,4),(2.51,.49,4)],16)
        for i in range(10):
            a=tau*i/10
            self.cable_run([(r*cos(a),.82+r*sin(a),z) for r,z in
                            [(.63,1.62),(.87,1.97),(.99,2.58)]],.093,1)
        for k in (-1,1):
            self.cable_run([(k*.7,.82,2.14),(k*1.21,.82,2.14),(k*1.53,.39,2.14),
                            (k*1.53,-.42,2.14),(k*1.22,-.91,1.61)],.155,2,8)
            self.cable_run([(k*1.53,.18,2.14),(k*1.53,-.18,2.14)],.17,4,8)
            # Forged trunnion on the turning axis with a bronze bearing,
            # a recessed end cap and the grip of the tipping lever.
            self.cable([(k*x,-.82,2.14,r) for x,r in
                        [(.8,.19),(.99,.253),(1.14,.258),(1.24,.19),
                         (1.31,.195),(1.34,.12)]],self.coats[0],7)
            self.cable_run([(k*1.16,.82,2.18),(k*1.23,.7,2.52),
                            (k*1.31,.31,2.679)],.082,2,6)
        for i in range(6):
            a=i*tau/6
            self.arc(0,.82,.955,2.737,a-.36,a+.36,.079,.053,1,4)
        # Slag islands follow the convection current inside the lip.
        for j in range(3):
            start=len(self.vertices)
            self.arc(0,.82,.26+.143*j,2.53-j*.009,j*2.7,j*2.7+1.27,.063,.023,3,7)
            self.drive(start,1,j*.27)

    def heliostat(self):
        # Two offset rings of faceted mirrors redirect light into the receiver.
        self.revolved(0,.82,[(1.43,.72,0),(1.63,.88,2),(1.78,.43,3),(2.06,.31,1),
                            (2.19,.41,2),(2.31,.33,4),(2.45,.14,4)],14)
        for i in range(9):
            a=tau*i/9
            self.leaf(a,[(.19,1.74,.06,.02),(.67,1.77,.23,.095),
                         (1.04,1.87,.29,.12),(1.44,2.15,.04,.027)],3,1)
            iris=len(self.vertices)
            self.leaf(a+.31,[(.23,1.89,.06,.03),(.53,2.11,.16,.07),
                             (.78,2.53,.188,.07),(.97,2.86,.024,.021)],2,1)
            self.leaf(a+.31,[(.46,2.148,.014,.026),(.72,2.525,.067,.028),
                             (.91,2.809,.014,.014)],3,1)
            self.drive(iris,1,i/9)
            self.cable_run([(.38*cos(a),.82+.38*sin(a),1.85),
                            (1.17*cos(a),.82+1.17*sin(a),2.04)],.035,2,5)
        self.arc(0,.82,.86,1.846,0,tau,.033,.036,2,14)
        # Fluted gilt calyx framing a small faceted glass crown.
        self.revolved(0,.82,[(2.37,.19,4),(2.49,.29,2),(2.539,.276,3),
                            (2.68,.188,4),(2.79,.05,4)],10)
        for j in range(5):
            self.leaf(tau*j/5,[(.18,2.2,.044,.039),(.366,2.427,.16,.087),
                              (.29,2.633,.04,.019)],1,2)

    def grotto(self):
        # Tuned crystal reeds in individual brass shoes, highest towards the back.
        self.revolved(0,.82,[(1.4,.84,0),(1.62,1.,1),(1.75,.95,2),(1.77,.75,0)],12)
        for i in range(9):
            a=tau*i/9
            x,y=.75*cos(a),.82+.75*sin(a)
            self.revolved(x,y,[(1.53,.22,0),(1.83,.24,1),(1.94,.202,2)],8)
            h=2.63-.43*sin(a)+.11*sin(i*7)
            rings=[]
            for r,b,z in ((.18,0,1.86),(.163,.19,h-.23),(.017,.30,h)):
                rings.append([((.75+b)*cos(a)+r*cos(tau*j/6),-.82-(.75+b)*sin(a)+r*sin(tau*j/6),
                               z+.059*cos(j*2.7)) for j in range(6)])
            reed=len(self.vertices)
            self.loft(rings,self.coats[3],[self.coats[3],self.coats[2]])
            self.leaf(a,[(.831,1.92,.036,.027),(1.,h-.24,.095,.102),(1.14,h-.102,.018,.01)],3,4)
            self.drive(reed,1,i/9)
            self.arc(0,.82,.974,1.718,a-.226,a+.226,.056,.069,1,4)
        # The quartz centre has an offset apex surrounded by separate
        # socketed points, with the bright faces turned toward the core.
        self.revolved(0,.82,[(1.66,.35,0),(2.02,.42,3),(2.14,.355,2)],8)
        for i in range(4):
            a=tau*i/3
            r,h=(0,3.21) if i==3 else (.293,2.53+.185*cos(a))
            self.lathe([(r*cos(a),-.82-r*sin(a),2.02,.183,.183),
                       (1.2*r*cos(a),-.82-1.2*r*sin(a),h-.207,.146,.155),
                       (1.4*r*cos(a)+.045,-.82-1.4*r*sin(a),h,.018,.02)],
                       self.coats[3],5,bands=[self.coats[3],self.coats[4]],phase=a)

    def abyss(self):
        # A bioluminescent colony growing out of a pressure collar.
        self.revolved(0,.82,[(1.41,.63,0),(1.69,.87,1),(1.8,.8,2),(1.82,.73,0)],12)
        for i in range(15):
            a=2.39996*i
            r=.22+.84*(i/15)**.63
            h=3.11-.88*r+.16*sin(a*4)
            polyp=len(self.vertices)
            # Soft coral twists into its own current. Each flared
            # trumpet curves out from a thicker stalk and has a hollow rim.
            curl=.36*sin(3.71*i)
            self.blade([(u*r*cos(a+t*curl),-.82-u*r*sin(a+t*curl),z,w,v)
                       for u,t,z,w,v in [(.31,0,1.65,.073,.03),(.79,.18,1.95,.16,.083),
                         (1.16,.72,h-.132,.125,.05),(1.28,1,h,.053,.021)]],
                       self.coats[3],self.coats[2])
            x,d=1.28*r*cos(a+curl),.82+1.28*r*sin(a+curl)
            self.revolved(x,d,[(h-.1,.059,3),(h,.076,4),(h+.127,.152,2),
                                (h+.104,.082,4)],5)
            if i>=9:
                self.leaf(a+curl*.46,[(.63*r,1.81,.056,.018),(1.11*r,1.979,.148,.055),
                             (1.45*r,h-.168,.019,.016)],3,4)
            self.drive(polyp,1,i/15)
        self.revolved(0,.82,[(1.68,.22,0),(2.34,.28,1),(2.6,.25,4),(2.77,.087,4)],9)
        self.arc(0,.82,.851,1.674,0,tau,.045,.045,2,12)

    def sanctuary(self):
        # A miniature of the copper observatory roofs beyond the court.
        self.revolved(0,.82,[(1.44,.76,0),(1.64,.88,2),(1.86,.62,1),(1.91,.54,2),
                            (2.42,.54,4),(2.47,.72,1),(2.52,.98,2),(2.61,.78,3),
                            (2.84,.58,3),(3.01,.26,3),(3.1,.093,2),(3.22,.037,2)],12)
        for i in range(8):
            a=tau*i/8
            self.cable_run([(r*cos(a),.82+r*sin(a),h) for r,h in
                            ((.7,1.75),(.57,2.26),(.93,2.51))],.059,1)
            self.cable_run([(r*cos(a),.82+r*sin(a),h) for r,h in
                            ((.89,2.56),(.61,2.86),(.24,3.05))],.036,2,4)
            # Rolled copper roof tiles turn up into eight swept corners.
            self.leaf(a,[(.62,2.766,.063,.029),(.9,2.573,.098,.064),
                         (1.142,2.689,.03,.017)],3,2)
            # Pendants suspended from the copper eaves.
            drop=len(self.vertices)
            x,d=.92*cos(a),.82+.92*sin(a)
            self.revolved(x,d,[(1.89,.027,2),(1.95,.106,4),(2.149,.117,1),
                               (2.21,.028,2),(2.536,.028,2)],5)
            self.drive(drop,1,i/8)
        self.arc(0,.82,.777,2.625,0,tau,.028,.03,2,16)
        self.arc(0,.82,.328,2.99,0,tau,.023,.023,2,10)

    def build(self):
        self.bracket()
        getattr(self,self.world)()
        model=self.object(self.world+'-lantern')
        finish_surface(model,reach=.38)
        drive=model.data.uv_layers.new(name='Motion')
        for loop in model.data.loops:
            weight,phase=self.drives.get(loop.vertex_index,(0,0))
            drive.data[loop.index].uv=(weight,1-phase)
        folder=MODELS/'scenery'
        export_model(model,2200,folder)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(model.name+'.blend')),compress=True)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for world in args or PALETTES:
        reset_scene()
        Lantern(world).build()
