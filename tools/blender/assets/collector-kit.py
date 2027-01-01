"""Paired perimeter collectors. Blender +Y faces outboard, Z=1.42 is deck level.
The kit uses the same five coatings as the field rail. Recolour at installation.
"""
import sys
from pathlib import Path
from math import cos, sin, pi, tau

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, make_material
from tools.blender.orbital_finish import finish_surface
from tools.style import clipped_rectangle, export
from tools.blender.assets import collector_courts

reset_scene()
coats = [make_material("Collector " + name, color, metal, rough, emit)
         for name, color, metal, rough, emit in [
             ("lining", "obsidian", .19, .62, 0), ("shell", "steel", .43, .39, 0),
             ("fillet", "titanium", .53, .28, 0), ("inlay", "copper", .29, .38, 0),
             ("window", "cyan", .09, .27, 1.1)]]
dark, shell, bright, trim, light = coats
parts = []


class Casting(Sculpture):
    def stack(self, rows, x=0):
        """Profile rows give elevation, distance outside edge, half extents and finish."""
        rings = [[(x+a,d+b,z) for a,b in clipped_rectangle(w,l,min(w,l)*.54)]
                 for z,d,w,l,_ in rows]
        self.loft(rings,coats[rows[0][-1]],[coats[row[-1]] for row in rows[1:]])

    def dial(self,x,d,rows,n=12):
        self.lathe([(x,d,z,r,r) for z,r,_ in rows],coats[rows[0][-1]],n,
                   bands=[coats[k] for z,r,k in rows[1:]],phase=pi/n)

    def ring(self,x,d,r,w,z,h,begin,end,steps,mat):
        self.loft([[(x+(r+u)*cos(a),d+(r+u)*sin(a),z+v)
                    for u,v in ((-w,0),(w,0),(w,h*.68),(w*.60,h),(-w,h))]
                   for a in [begin+(end-begin)*i/steps for i in range(steps+1)]],mat)

    def pipe(self,path,r,mat):
        self.cable([(x,d,z,r) for x,d,z in path],mat,6)

    def export_part(self,name,budget):
        obj=self.object(name)
        finish_surface(obj,reach=.24)
        if isinstance(self,Receiver):
            drive=obj.data.uv_layers.new(name='Bay coupling')
            for loop in obj.data.loops:
                mode,axis=self.couplings.get(loop.vertex_index,(0,0))
                drive.data[loop.index].uv=(mode,1-axis)
        obj.data.calc_loop_triangles()
        count=len(obj.data.loop_triangles)
        assert count<=budget and abs(min(v.co.z for v in obj.data.vertices))<1e-6,(name,count)
        assert min(v.co.y for v in obj.data.vertices)>=0
        assert min(f.area for f in obj.data.polygons)>1.e-8
        print("CAST",name,count)
        parts.append(obj)


def perimeter(key):
    # The collector follows one 1.30 m tile. The inner lip seats the
    # barrier at y=0, leaving the full landing area free on the tile.
    m=Casting()
    section=[(0,.01),(0,.061),(.035,.118),(.108,.118),(.137,.079),
             (.219,.079),(.249,.126),(.344,.126),(.412,.054),(.412,0)]
    m.loft([[(x,y,h) for y,h in section] for x in (-.65,.65)],shell)

    def ribbon(profile,colour,lip):
        # x, lateral centre, half width, height. A ridge between two
        # differently polished sides catches the key along each casting.
        m.loft([[(x,y-w,.083),(x,y-w,h-.015),(x,y,h),
                 (x,y+w,h-.015),(x,y+w,.083)] for x,y,w,h in profile],colour)
        if lip not in m.palette:
            m.palette.append(lip)
        for i in range(len(profile)-1):
            m.finishes[-1-5*(i+1)+2]=m.palette.index(lip)

    m.stack([(.076,.179,.603,.041,0),(.086,.179,.586,.038,0)])
    if key=='observatory':
        # Silver guides, paired clips and one interrupted strip.
        ribbon([(-.63,.304,.044,.16),(-.39,.306,.06,.19),
                (.26,.306,.06,.19),(.43,.304,.044,.16)],bright,trim)
        ribbon([(-.518,.177,.012,.123),(-.46,.177,.037,.134),
                (.307,.177,.037,.134),(.418,.177,.014,.123)],light,light)
        for x in (.46,.548):
            m.stack([(.072,.19,.037,.18,0),(.189,.19,.029,.153,2)],x)
    elif key in ('heliostat','sanctuary','abyss'):
        # The millrace has a feather edge, the temple an upswept eave,
        # the diving bell a copper pipe above a wave of luminous glass.
        if key=='heliostat':
            ribbon([(-.61,.28,.009,.15),(-.33,.266,.072,.191),
                    (-.13,.284,.085,.206),(.18,.323,.071,.18),
                    (.63,.295,.009,.154)],trim,bright)
            ribbon([(-.59,.188,.009,.125),(-.27,.166,.043,.144),
                    (.16,.178,.035,.133),(.53,.163,.006,.136)],light,light)
        elif key=='sanctuary':
            ribbon([(-.635,.294,.034,.215),(-.36,.282,.076,.184),
                    (0,.285,.073,.165),(.36,.282,.076,.184),
                    (.635,.294,.034,.215)],bright,trim)
            ribbon([(-.47,.173,.006,.118),(0,.151,.062,.157),
                    (.47,.173,.006,.118)],light,light)
        else:
            m.pipe([(-.65,.297,.148),(.65,.297,.148)],.052,bright)
            ribbon([(-.58,.176,.015,.137),(-.32,.204,.041,.14),
                    (0,.174,.059,.161),(.34,.141,.04,.14),(.57,.177,.015,.137)],light,light)
        m.dial(.543,.19,[(.076,.103,0),(.156,.1,2),(.197,.065,3)],6)
    elif key in ('frost','grotto'):
        # A low cluster of opposed crystal faces in a dark retaining channel.
        for side in (-1,1):
            ribbon([(side*x,y,w,h) for x,y,w,h in [
                (.015,.274,.032,.17),(.184,.267,.105,.224),
                (.49,.308,.064,.186),(.63,.311,.015,.145)]],
                trim,bright if key=='frost' else trim)
        if key=='grotto':
            ribbon([(-.55,.147,.011,.132),(0,.137,.064,.188),
                    (.55,.147,.011,.132)],bright,light)
        else:
            for x in (-.32,.32):
                m.stack([(.088,.143,.21,.057,0),(.133,.143,.172,.037,4)],x)
    else:
        # Vent blades over a furnace slot or a striped deck cleat.
        hot=key=='forge'
        ribbon([(-.566,.176,.04,.133),(.566,.176,.04,.133)],light,light)
        for i in range(-2,3):
            x=.244*i
            v=.108 if hot else -.067
            ribbon([(x-v,.25,.061,.167),(x,.263,.093,.194),
                    (x+.066,.307,.052,.164)],trim,bright if hot or i%2 else shell)
    m.export_part('ruler_'+key,220)

    corner_shoe(key)


def corner_shoe(key):
    # Paired load paths from the gallery corbel to the two sills. Positions
    # follow the outside bisector. Even the widest cross section stays clear
    # of the last playable square. Deck height above the foot is 1.40 m.
    # (outward reach, distance from centreline, height, section radius)
    sides,shape={
        'observatory':(8,[(.72,.23,0,.178),(1.05,.34,.34,.188),(1.19,.32,.94,.124),
                          (1.01,.26,1.31,.153),(.74,.169,1.47,.169),(.42,.149,1.56,.096)]),
        'shipyard':(8,[(.68,.22,0,.177),(.88,.43,.251,.22),(1.148,.518,.99,.187),
                       (1.113,.439,1.25,.181),(.815,.212,1.532,.196),(.38,.132,1.609,.132)]),
        'heliostat':(8,[(.64,.18,0,.126),(.97,.302,.35,.157),(1.295,.52,.78,.185),
                        (1.285,.44,1.253,.134),(.923,.184,1.589,.118),(.405,.124,1.497,.105)]),
        'frost':(6,[(.727,.236,0,.191),(.832,.308,.342,.174),(1.314,.375,.63,.183),
                    (1.188,.388,1.061,.177),(.772,.168,1.602,.119),(.399,.126,1.471,.116)]),
        'forge':(4,[(.773,.24,0,.208),(1.04,.321,.23,.233),(1.24,.354,.443,.17),
                    (1.24,.354,1.284,.17),(.945,.282,1.554,.223),(.415,.162,1.554,.131)]),
        'grotto':(6,[(.678,.14,0,.105),(.941,.289,.292,.133),(1.282,.533,.84,.209),
                     (1.082,.362,1.336,.14),(.825,.212,1.646,.066),(.417,.132,1.486,.115)]),
        'abyss':(8,[(.783,.239,0,.148),(1.038,.311,.303,.15),(1.086,.558,.82,.169),
                    (1.001,.509,1.342,.174),(.811,.294,1.538,.132),(.412,.156,1.525,.123)]),
        'sanctuary':(8,[(.686,.22,0,.137),(.888,.233,.586,.116),(1.245,.32,.97,.135),
                        (1.32,.391,1.342,.142),(.979,.23,1.63,.081),(.411,.111,1.503,.127)])
    }[key]
    cap=Casting()
    cap.stack([(1.28,.302,.287,.287,0),(1.476,.302,.302,.302,1),
               (1.556,.302,.25,.25,2)],x=.302)
    cap.dial(.302,.302,[(1.541,.227,0),(1.589,.238,3),(1.643,.209,2),
                         (1.657,.159,0),(1.728,.134,4),(1.786,.073,4)],sides)
    for sign in (-1,1):
        sections=[]
        for i,(r,l,z,w) in enumerate(shape):
            # Turn the section through the elbow so the polished outside
            # edge continues over the top of the sill.
            a=(0,0,.17,.62,1.19,pi/2)[i]
            row=[]
            for u,v in [(-.93,-.7),(-.93,.48),(-.46,1),(.46,1),(.93,.48),(.93,-.7)]:
                rail=r+v*w*cos(a)
                lateral=sign*(l+u*w)
                row.append(((rail+lateral)/2**.5,(rail-lateral)/2**.5,z+v*w*sin(a)))
            sections.append(row)
        cap.loft(sections,dark,[shell,trim,shell,trim,shell])
        for i in range(5):
            cover=-1-6*(i+1)
            cap.finishes[cover+2]=cap.palette.index(light if i==2 else bright)
    cap.export_part('mitre_'+key,280)


class Receiver(Casting):
    def couple(self,first,mode,axis=0):
        # UV1 keeps each movable assembly together after glTF splits
        # the mesh into finishes. The mounting sockets always stay fixed.
        for i in range(first,len(self.vertices)):
            self.couplings[i]=(mode,axis)

    def exchange(self):
        self.couplings={}
        # A light pipe in a stepped recess follows the rake of the hull.
        # The two return ribs bridge the pipe to the polished upper sill.
        def strip(rows,mat):
            self.loft([[(x*u,1.115+.59*z+depth,z+dz) for u,depth,dz in [
                (-1,-.068,0),(-1,.018,0),(-.86,.066,0),(.86,.066,0),
                (1,.018,0),(1,-.068,0)]] for z,x in rows],mat)
        strip([(.44,.49),(.61,.71),(.969,.78),(1.028,.77)],dark)
        for side in (-1,1):
            self.loft([[(side*(x+u),d+v,z) for u,v in [
                (-.1,-.12),(-.1,.046),(-.055,.091),(.07,.091),(.116,.032),(.116,-.12)]]
                for x,d,z in [(.42,1.285,.296),(.66,1.548,.61),(.781,1.776,1.01),
                              (.796,1.73,1.19),(.807,1.632,1.286)]],dark,[shell,trim,bright,shell])
        self.loft([[(x,1.115+.59*z+depth,z) for z,depth in [
            (.68,.041),(.68,.083),(.712,.105),(.838,.105),(.875,.083),(.875,.041)]]
            for x in (-.68,-.52,.52,.68)],trim,[trim,light,trim])

    def cradle(self):
        # The heel penetrates the hull. A return lip crimps over the deck's bevel.
        self.stack([(0,.68,.67,.26,0),(.23,.82,.79,.43,1),
                    (1.01,1.05,1.24,.66,0),(1.19,1.07,1.39,.67,1),
                    (1.28,1.07,1.37,.66,2),(1.38,1.07,1.28,.6,1)])
        self.stack([(1.36,1.02,1.18,.61,0),(1.47,1.02,1.15,.59,0)])
        for k in (-1,1):
            self.stack([(.25,1.02,.08,.19,0),(.86,1.42,.156,.23,3),
                        (1.17,1.42,.163,.22,1),(1.46,1.03,.15,.61,2),
                        (1.51,1.0,.102,.54,1)],k*1.1)
            # A socket straddles the deck lip. Its bent, insulated lead lands
            # on the matching cheek of the cradle, outside the optical field.
            self.stack([(1.32,.366,.154,.117,0),(1.552,.366,.154,.117,1),
                        (1.593,.366,.119,.099,2)],k*1.095)
            self.pipe([(k*1.095,.395,1.51),(k*1.095,.55,1.655),
                       (k*1.145,.695,1.678),(k*1.145,1.335,1.587),
                       (k*1.143,1.496,1.459),(k*1.08,1.542,1.303)],.063,trim)
            self.stack([(1.587,.346,.081,.05,0),(1.611,.346,.076,.044,4)],k*1.095)

    def observatory(self):
        # Interrupted graduated rings register the phase of a relay link.
        self.dial(0,1.082,[(1.43,.57,1),(1.50,.58,2),(1.53,.47,0),
                            (1.54,.34,4),(1.61,.29,1),(1.67,.17,2)],16)
        for k in (-1,1):
            for i in range(3):
                self.stack([(1.46,1.02,.061,.49-.07*i,1),
                            (1.54,1.02,.054,.46-.07*i,2)],k*(.66+i*.157))
            self.ring(0,1.082,.463,.049,1.52,.083,k*pi/2-1.11,k*pi/2+1.11,9,trim)
        # A segmented aperture around a slightly convex relay lens.
        self.dial(0,1.082,[(1.66,.152,0),(1.717,.132,3),(1.75,.081,4)],12)
        for i in range(6):
            a=tau*i/6
            start=len(self.vertices)
            self.ring(0,1.082,.235,.034,1.603,.078,a+.09,a+.82,3,bright)
            self.couple(start,1)

    def shipyard(self):
        # Inductive cable reel between split bearing blocks.
        self.loft([[(x,1.09+.38*cos(i*tau/12),1.25+.38*sin(i*tau/12))
                    for i in range(12)] for x in (-.91,.91)],dark)
        for i in range(-4,5):
            x=i*.187
            start=len(self.vertices)
            self.loft([[(x+v,1.09+r*cos(a),1.25+r*sin(a))
                        for v,r in [(-.066,.363),(.066,.363),(.066,.39),(.03,.419),(-.066,.419)]]
                       for a in [pi*(.15+.7*j/6) for j in range(7)]],light if abs(i)==3 else trim)
            self.couple(start,2)
        for k in (-1,1):
            self.stack([(1.36,1.09,.135,.48,1),(1.56,1.09,.134,.411,2),
                        (1.68,1.09,.105,.25,1)],.925*k)
            self.stack([(1.669,1.09,.082,.201,0),(1.711,1.09,.072,.178,3)],.925*k)

    def frost(self):
        # Canted white heat exchangers with amber defrost elements.
        for i in range(-4,5):
            x=.212*i
            h=1.74-.022*abs(i)
            start=len(self.vertices)
            self.loft([[(x+u,d,z) for d,z in ((.48,1.45),(.55,h-.08),
                       (.76,h),(1.24,h),(1.68,1.39),(1.56,1.3))]
                       for u in (-.069,.069)],bright,[trim if abs(i)%2 else bright])
            self.couple(start,3,i/4)
        self.stack([(1.28,1.699,.8,.046,4),(1.36,1.66,.768,.047,4)])
        for k in (-1,1):
            self.pipe([(k*.906,.616,1.458),(k*.987,.703,1.646),(k*.98,1.205,1.64),
                       (k*.957,1.514,1.547),(k*.79,1.686,1.319)],.073,trim)
            for i in range(2):
                self.dial(k*.979,.785+i*.317,[(1.564,.092,0),(1.711,.093,1),(1.751,.064,2)],8)

    def forge(self):
        # Shielded furnace vent, glowing mouth behind swept graphite shutters.
        self.stack([(1.42,1.04,.98,.46,4),(1.501,1.04,.97,.45,4)])
        for i in range(4):
            d=.67+i*.204
            start=len(self.vertices)
            self.loft([[(x,d+dy,h) for dy,h in ((-.09,1.51),(-.076,1.571),
                       (.043,1.653),(.094,1.65),(.04,1.564))]
                       for x in (-.92,.92)],shell,[dark])
            self.couple(start,4,d)
        for k in (-1,1):
            self.pipe([(k*.82,.51,1.44),(k*.82,.71,1.69),(k*.82,1.47,1.69),
                       (k*.82,1.8,1.23),(k*.66,1.72,.92)],.067,trim)
        for side in (-1,1):
            for i in range(3):
                self.loft([[(side*(.67-.065*i)+x,d+u,z) for x,u in
                    [(-.059,-.048),(.049,-.048),(.057,.044),(-.061,.044)]]
                    for d,z in [(.599+.262*i,1.46),(.718+.262*i,1.675),(.811+.262*i,1.705)]],
                    dark,[trim,bright])

    def heliostat(self):
        # Fan of leaf-shaped mirrors converging on a sunstone.
        for i in range(-4,5):
            a=pi*.5+i*.334
            start=len(self.vertices)
            self.blade([(r*cos(a),.58+r*sin(a),h,w,v) for r,h,w,v in
                       [(.12,1.51,.053,.045),(.686,1.56,.133,.079),
                        (.914,1.541,.087,.052),(1.068,1.51,.013,.024)]],trim if i%2 else bright,bright)
            self.couple(start,5,a)
        self.dial(0,.74,[(1.48,.29,1),(1.62,.277,2),(1.68,.211,4),(1.74,.098,4)])
        for a in (.27,.81,2.33,2.87):
            self.ring(0,.74,.27,.034,1.58,.108,a-.24,a+.24,4,trim)

    def grotto(self):
        # Faceted geode set between platinum claws.
        for i in range(-3,4):
            x=i*.278
            dy=.124*cos(i*pi)
            z=1.826-.075*abs(i)
            start=len(self.vertices)
            self.lathe([(x,1.01,1.426,.162,.371),(x,1.01,1.55,.155,.31),
                       (x*1.033,1.01+dy,z,.046,.078,.40)],trim,5,
                       bands=[shell,trim if i else light])
            self.couple(start,6,i/3)
        for k in (-1,1):
            self.pipe([(k*1.01,.54,1.46),(k*.65,.675,1.591),(0,.597,1.612),
                       (k*.497,1.56,1.54),(k*1.03,1.44,1.48)],.039,bright)
            for i in range(3):
                x=k*(.31+.237*i)
                self.lathe([(x,1.407,1.41,.138,.185),(x,1.405,1.529,.111,.125),
                            (x*1.17,1.42,1.692-.053*i,.027,.049,.4)],dark,6,bands=[bright,light])

    def abyss(self):
        # Twin pressure gauges sunk into the housing, linked by a copper return.
        for k in (-1,1):
            x=k*.51
            self.dial(x,1.09,[(1.45,.49,0),(1.514,.489,1),(1.58,.413,2),
                              (1.59,.334,0),(1.675,.287,4),(1.72,.134,3)])
            for i in range(4):
                a=pi*(i+.5)/2
                self.dial(x+.409*cos(a),1.09+.409*sin(a),
                          [(1.533,.064,0),(1.615,.054,2)],6)
            # Separate pressure needles and central retaining pins.
            start=len(self.vertices)
            self.loft([[(x+k*r,1.09+.32*r+u,z) for u,z in
                       [(-w,1.69),(0,1.735),(w,1.69),(0,1.656)]]
                       for r,w in [(-.133,.06),(.099,.047),(.304,.008)]],shell,[dark,bright])
            self.couple(start,7,x)
            self.dial(x,1.09,[(1.694,.091,0),(1.752,.081,2),(1.765,.042,0)],8)
        self.pipe([(-.95,1.42,1.48),(-.72,1.73,1.38),(0,1.82,1.29),
                   (.72,1.73,1.38),(.95,1.42,1.48)],.056,bright)

    def sanctuary(self):
        # A graduated meridian and its brass pointer.
        for k in (-1,1):
            for i in range(3):
                x=k*(.573+i*.192)
                self.stack([(1.464,1.02,.103,.461,1),(1.584-i*.031,1.02,.047,.4-i*.063,3)],x)
        self.dial(0,1.073,[(1.469,.537,2),(1.509,.521,1),(1.53,.442,3),
                            (1.56,.163,2),(1.678,.096,4)],16)
        for a in (0,pi):
            self.ring(0,1.073,.404,.031,1.532,.076,a+.19,a+pi-.19,10,bright)
        self.pipe([(-.714,1.073,1.494),(-.463,1.073,1.62),(.398,1.073,1.62),
                   (.72,1.073,1.484)],.036,bright)
        start=len(self.vertices)
        for k in (-1,1):
            self.loft([[(x,1.073+k*u,z+v) for x,v in [(-w,0),(0,.04),(w,0),(0,-.045)]]
                       for u,z,w in [(.046,1.647,.079),(.163,1.604,.058),(.446,1.598,.009)]],
                      dark,[bright,light if k>0 else trim])
        self.couple(start,8)


worlds=('observatory','shipyard','frost','forge','abyss','heliostat','grotto','sanctuary')
folder=MODELS/'scenery'
if 'precision' in sys.argv:
    from tools.blender.assets import collector_heads
    parts=collector_heads.build(Receiver,coats,worlds,folder)
    name="collector-heads"
else:
    for key in worlds:
        perimeter(key)
        model=Receiver()
        model.cradle()
        model.exchange()
        getattr(model,key)()
        model.export_part("intake_"+key,1600)
    collector_courts.build(Receiver,coats)
    name="collector-kit"
    export(name,parts,folder)
# In the editable file spread variants out, keeping their object origins at the heel.
for i,part in enumerate(parts):
    part.location=((i%4)*3.6,(i//4)*2.5,0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
