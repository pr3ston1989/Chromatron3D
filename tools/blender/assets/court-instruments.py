"""Regional optical benches. Blender +Y is the exit, Z=.78 the optical axis.
Dimensions are final except for the common 1.05 horizontal bench scale.
The metalwork is baked into one vertex-coloured primitive per device.
"""
from pathlib import Path
from math import sin, cos, pi, tau
from contextlib import contextmanager
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.blender.receiver_cuts import jewel
from tools.style import export
from blender_sculpt import paint

# Ground, main coat, crest, polished lip, tablet.
# Four further foundries use the same axle patterns with different dies.
AXLES={'cyber':'nordic','steam':'rome','springs':'greece','ink':'japan'}
PAINTS={
    'cyber':'080c24 273673 100f32 1af7fc ff60d1',
    'steam':'1f1716 105551 773720 ffad42 ffe8b7',
    'springs':'163768 0069d6 ef392c ffc718 fff4ca',
    'ink':'100e23 2344b9 0b0d1b ffe322 f83f43',
    'japan':'170e1b 9e1d17 262133 f7ad43 ffe6bc',
    'greece':'11203d 165894 e1bf90 f5bb47 fff7d9',
    'rome':'281522 9a1821 763d26 f9be60 ffe4ab',
    'nordic':'0b1c31 1b425e 723a27 69cbe7 d2efff'
}
# Cherry petal, double stepped octagon, cushion and elongated ice spear.
CUTS={
    'cyber':(6,.5,[(.89,.459,0), (1.19,.44,0),(1.34,.291,0),(1.40,.074,0)]),
    'steam':(12,.5,[(.92,.454,0),(1.01,.44,0),(1.26,.352,.22),(1.35,.20,.16)]),
    'springs':(10,.5,[(.92,.452,0),(1.17,.431,.11), (1.31,.309,0),(1.39,.142,.5)]),
    'ink':(8,.0,[(.93,.464,0,.79),(1.206,.39,.19,.79,.07),(1.44,.095,.15)]),
    'japan':(10,.25,[(.90,.461,0,.898), (1.067,.46,.03,.73,.106),
                     (1.256,.276,.11,.73,.042), (1.35,.105,.05)]),
    'greece':(8,.5,[(.917,.457,0),(1.142,.418,0),(1.19,.347,0),
                     (1.252,.322,-.1),(1.31,.243,-.13)]),
    'rome':(12,0,[(.887,.466,0),(.978,.471,.18),(1.169,.405,.38),
                  (1.27,.28,.13),(1.30,.191,.11)]),
    'nordic':(6,.25,[(.936,.445,0),(1.074,.44,0,1,.072),
                     (1.262,.315,.11,.74,.05),(1.493,.052,.09)])
}
# Separate pads for the actual feet, jaws, hinge pairs and optical ports.
# Axis zero is +X here. A trace always uses the stock active glass.
MOUNTS={
    'filter':(2,pi/2,.378,.99,.139),
    'splitter':(2,pi/2,.404,.667,.125),
    'prism':(3,-pi/2,.445,.507,.105),
    'bender':(2,pi/2,.44,.53,.106),
    'dualReflector':(2,pi/2,.426,.637,.124),
    'teleporter':(8,pi/8,.49,.40,.063),
    'mobileTeleporter':(4,pi/4,.46,.471,.122),
    'doppler':(2,.0,.436,.49,.148),
    'twister':(5,pi/4,.48,.443,.078),
    'complementor':(3,pi/2,.444,.512,.113),
    'logicGate':(3,pi/2,.474,.447,.1),
    'primaryLogicGate':(3,-pi/2,.459,.55,.123),
    'quadBender':(4,pi/4,.437,.46,.114),
    'tangler':(2,0,.46,.581,.13),
    'multiFilter':(4,pi/4,.462,.579,.117),
    'starburst':(8,pi/8,.477,.428,.079),
    'spectralSwitch':(4,pi/4,.463,.538,.101),
    'conduit':(2,0,.438,.656,.137),
    'occupiedSquare':(4,pi/4,.513,.29,.08)
}


def linear(value):
    return tuple((int(value[j:j+2],16)/255)**2.2 for j in (0,2,4))


@contextmanager
def radial(a):
    start=len(s.vertices)
    yield
    c,t=cos(a),sin(a)
    for i in range(start,len(s.vertices)):
        x,y,z=s.vertices[i]
        s.vertices[i]=(c*x-t*y,t*x+c*y,z)


def turn(rows,sides=16,axis='Z',center=(0,0,0),phase=0,ribs=0):
    rings=[]
    for depth,r,_ in rows:
        ring=[]
        for i in range(sides):
            a=phase+i*tau/sides
            radius=r*(.92 if ribs and i%2 else 1)
            u,v=radius*cos(a),radius*sin(a)
            q={'X':(depth,u,v),'Y':(u,depth,v),'Z':(u,v,depth)}[axis]
            ring.append(tuple(b+k for b,k in zip(q,center)))
        rings.append(ring)
    s.loft(rings,rows[0][2],[m for _,_,m in rows[1:]])


def hoop(profile,sides=24,axis='Z',height=0):
    start=len(s.vertices)
    for depth,r,_ in profile:
        for i in range(sides):
            a=i*tau/sides
            u,v=r*cos(a),r*sin(a)
            s.vertices.append((u,depth,v+height) if axis=='Y' else (u,v,depth))
    for j,(_,_,m) in enumerate(profile):
        for i in range(sides):
            a=start+j*sides
            b=start+((j+1)%len(profile))*sides
            k=(i+1)%sides
            s.face((a+i,a+k,b+k,b+i),m)


def leaf(path):
    # A chamfered strap in a radial plane. Each row gives the local
    # distance, height, half-depth, half-width and band material.
    rings=[]
    for x,z,d,w,_ in path:
        rings.append([(x+d*u,w*v,z) for u,v in ((-1,-.72),(-.58,-1),(.62,-1),(1,-.64),
                      (1,.64),(.62,1),(-.58,1),(-1,.72))])
    s.loft(rings,path[0][-1],[p[-1] for p in path[1:]])


def strand(points,r,coat,n=6):
    s.cable([(*p,r) for p in points],coat,n)


def axis_plate(x,y,z,a,b,h,m,corner=.2):
    k=1-corner
    s.loft([[(x+a*f*u,y+b*f*v,z+t*h) for u,v in ((-k,-1),(k,-1),(1,-k),(1,k),
            (k,1),(-k,1),(-1,k),(-1,-k))] for f,t in ((.93,0),(1,.23),(1,.78),(.88,1))],m)


def pedestal(jacket=False):
    if jacket:
        # Footprint surrounds the common optical engine and preserves its bore.
        hoop([(0,.497,dark),(.047,.579,trim),(.09,.594,main),
              (.16,.591,lip),(.177,.571,shade),(.211,.519,main),(.192,.39,dark),(.04,.40,dark)],16)
    elif style=='japan':
        for t,a,z,m in [(0,.466,.085,dark),(.066,.491,.049,lip),(.114,.466,.081,main)]:
            axis_plate(0,0,t,a,a,z,m,.38)
        turn([(.185,.39,dark),(.231,.397,shade),(.251,.33,lip)],12)
    elif style=='greece':
        turn([(0,.51,dark),(.054,.578,trim),(.09,.572,pale),(.129,.47,pale),
              (.18,.45,main),(.207,.506,lip),(.246,.463,pale)],16,phase=pi/16)
    elif style=='rome':
        turn([(0,.495,dark),(.042,.58,shade),(.088,.58,lip),(.097,.535,dark),
              (.183,.539,main),(.202,.561,lip),(.231,.501,shade)],8,phase=pi/8)
    else:
        turn([(0,.484,dark),(.05,.574,main),(.114,.576,shade),(.159,.523,lip),
              (.212,.448,main),(.231,.41,trim)],12,phase=pi/12)
    if die in AXLES:
        # Tooth gaps, open chevrons, gumdrop feet or the two-tier ink line.
        n={'steam':12,'springs':6,'ink':8,'cyber':4}[die]
        for j in range(n):
            with radial(j*tau/n):
                if die=='steam':
                    axis_plate(.537,0,.104,.067,.066,.094,lip,.14)
                elif die=='springs':
                    turn([(.07,.091,shade),(.17,.115,shade),(.24,.09,lip),
                          (.267,.052,pale)],8,center=(.492,0,0))
                elif die=='ink':
                    leaf([(.517,.073,.049,.153,dark),(.544,.15,.051,.172,main),
                          (.537,.212,.048,.154,dark),(.51,.233,.038,.128,lip)])
                else:
                    for side in (-1,1):
                        strand([(.557,side*.12,.127),(.57,side*.08,.233),(.48,side*.04,.281)],.03,lip,4)
        return
    count={'japan':4,'greece':8,'rome':6,'nordic':4}[style]
    for i in range(count):
        with radial((i+.5)*tau/count):
            if style=='japan':
                leaf([(.481,.068,.07,.155,dark),(.526,.147,.068,.153,lip),
                      (.496,.201,.06,.147,main),(.423,.264,.098,.101,shade),
                      (.394,.289,.067,.067,lip)])
            elif style=='greece':
                turn([(.074,.073,pale),(.126,.082,pale),(.221,.076,pale),(.249,.082,lip)],
                     8,center=(.492,0,0))
            elif style=='rome':
                leaf([(.465,.063,.078,.115,main),(.516,.202,.078,.117,lip),
                      (.506,.249,.056,.084,main),(.444,.318,.053,.035,lip)])
            else:
                leaf([(.465,.047,.083,.161,dark),(.527,.118,.066,.136,trim),
                      (.50,.197,.082,.107,main),(.447,.317,.057,.032,lip)])
                strand([(.559,-.083,.165),(.531,0,.263),(.559,.083,.165)],.018,pale,4)


def arch(r,w,h):
    # The upper ends vary even in plan. Lacquered flares, Ionic scrolls,
    # gilded split tips or carved hooks sit clear of the active glass.
    leaf([(.398,.179,.124,w,dark),(.448,.27,.11,w,trim),
          (r+.034,h*.64,.075,w*.73,main),(r,h,.067,w*.63,shade),
          (r,h+.049,.055,w*.53,lip)])
    if style=='japan':
        leaf([(r+.055,h-.10,.043,.66*w,shade),(r+.093,h+.042,.043,w,main),
              (r+.131,h+.132,.015,w*.38,lip)])
    elif style=='greece':
        turn([(h-.109,w*.71,pale),(h+.006,w*.74,pale),(h+.049,w*.91,lip)],
             12,center=(r+.051,0,0),ribs=1)
    elif style=='rome':
        for k in (-1,1):
            strand([(r+.071,0,h-.172),(r+.08,k*w*.7,h-.04),(r+.057,k*w*.8,h+.083)],.026,lip,5)
    else:
        strand([(r+.073,0,h-.115),(r+.121,0,h+.016),(r+.126,0,h+.118),
                (r+.079,0,h+.16)],.035,trim,5)


def jacket(name):
    pedestal(True)
    count,offset,r,h,w=MOUNTS[name]
    for i in range(count):
        with radial(offset+tau*i/count):
            if name in ('filter','splitter','conduit','dualReflector','bender'):
                arch(r,w,h)
            else:
                swing=.085 if name in ('twister','quadBender','complementor') else 0
                start=len(s.vertices)
                leaf([(.414,.166,.126,w,dark),(.486,.238,.091,w,main),
                      (r+.02,h-.052,.066,.76*w,shade),(r,h,.041,.65*w,lip)])
                for idx in range(start,len(s.vertices)):
                    x,y,z=s.vertices[idx]
                    s.vertices[idx]=(x,y+swing*(z-.166)/(h-.166),z)
                if name in ('logicGate','primaryLogicGate','spectralSwitch','multiFilter','prism'):
                    turn([(h,.046,dark),(h+.035,.048,lip),(h+.065,.027,pale)],6,center=(r,0,0))


# Small facets, broad enamel and deep recesses have different specular lobes.
# In palette order (oxide, enamel, secondary, edging, porcelain), store the
# response directly in the existing UVs. There are no extra material groups.
SURFACES={
    'japan':[(.65,.18),(.248,.19),(.285,.14),(.222,.77),(.32,.08)],
    'greece':[(.61,.17),(.314,.12),(.42,.27),(.246,.73),(.456,.039)],
    'rome':[(.704,.19),(.314,.16),(.44,.55),(.244,.74),(.445,.08)],
    'nordic':[(.62,.39),(.318,.44),(.618,.023),(.265,.64),(.372,.097)],
    'cyber':[(.46,.32),(.274,.62),(.33,.51),(.193,.24),(.222,.27)],
    'steam':[(.686,.56),(.38,.435),(.39,.71),(.228,.76),(.312,.25)],
    'springs':[(.505,.1),(.266,.17),(.289,.138),(.211,.43),(.34,.04)],
    'ink':[(.61,.06),(.351,.24),(.494,.1),(.258,.49),(.321,.09)]
}


def shoulder():
    # The upper collet carries the local motif. Keep the 8 signal ports,
    # lock and entire .78 m optical plane free even on the metal points.
    if die=='japan':
        # Fluted cups with split tips, matching the shrine eaves.
        for sign in (-1,1):
            with radial(sign*.139):
                leaf([(.414,.394,.055,.063,shade),(.472,.469,.074,.078,main),
                      (.491,.581,.04,.067,main),(.482,.599,.043,.058,lip),
                      (.497,.675,.021,.011,lip)])
        turn([(.489,.046,shade),(.557,.032,pale)],7,center=(.492,0,0))
    elif die=='greece':
        # Flared Ionic capital with twin volutes and a lapis centre.
        turn([(.414,.070,pale),(.535,.060,pale),(.574,.085,lip),
              (.588,.082,main)],8,center=(.419,0,0))
        for sign in (-1,1):
            turn([(.429,.04,main),(.514,.049,lip),(.531,.026,pale)],7,
                 'X',(0,sign*.066,.591))
    elif die=='rome':
        leaf([(.425,.4,.047,.111,lip),(.455,.516,.046,.09,main),(.424,.635,.019,.016,lip)])
        for sign in (-1,1):
            strand([(.474,0,.427),(.493,.086*sign,.514),(.449,sign*.147,.56)],.027,lip,5)
    elif die=='nordic':
        # Two carved prongs form the prow of a small ship.
        for sign in (-1,1):
            strand([(.445,sign*.153,.436),(.497,sign*.09,.542),(.478,sign*.12,.629),
                    (.432,sign*.072,.699)],.037,lip,5)
        leaf([(.467,.435,.047,.093,shade),(.507,.534,.039,.113,main),
              (.498,.563,.043,.091,pale),(.446,.699,.021,.011,pale)])
    elif die=='cyber':
        for k in (-1,1):
            with radial(k*.183):
                leaf([(.469,.395,.035,.063,shade),(.505,.49,.038,.057,main),
                      (.493,.61,.039,.055,lip),(.45,.658,.014,.032,shade)])
        strand([(.49,-.103,.495),(.533,0,.45),(.49,.103,.495)],.023,pale,4)
    elif die=='steam':
        # Pistons, seal and the rivet at the head of the piston.
        turn([(.419,.078,shade),(.464,.083,lip),(.482,.064,dark),
              (.551,.051,pale),(.593,.077,main),(.623,.055,lip)],8,center=(.441,0,0))
        turn([(.488,.039,dark),(.532,.042,lip),(.546,.025,shade)],6,'X',(0,0,.47))
    elif die=='springs':
        # Two coloured windings of a miniature spring.
        points=[(.436+.065*cos(a),.068*sin(a),.409+j*.0132) for j in range(17)
                for a in (j*pi/4,)]
        strand(points,.021,lip,4)
        turn([(.39,.046,main),(.587,.041,dark),(.61,.089,shade),
              (.651,.066,shade),(.676,.039,pale)],8,center=(.437,0,0))
    else:
        # A red fin emerges from a black ink line.
        leaf([(.438,.4,.053,.11,dark),(.487,.527,.065,.126,dark),
              (.429,.698,.016,.028,dark)])
        leaf([(.481,.432,.034,.064,pale),(.522,.525,.046,.08,pale),
              (.461,.65,.025,.02,lip)])


def receiver():
    pedestal()
    # Read the ray in eight lower ports, keep the match signal above it.
    turn([(.211,.346,dark),(.266,.436,shade),(.331,.397,lip),(.384,.322,dark)],16)
    hoop([(.265,.448,trim),(.304,.507,lock),(.384,.513,lock),
          (.414,.48,lip),(.425,.426,dark),(.342,.34,dark)],32)
    n={'japan':5,'greece':8,'rome':6,'nordic':4}[style]
    for i in range(n):
        with radial((i+.5)*tau/n):
            leaf([(.376,.354,.085,.115,main),(.423,.429,.073,.129,lip),
                  (.345,.536,.053,.103,shade),(.321,.658,.044,.061,trim),
                  (.344,.713,.026,.026,lip)])
            shoulder()
    for i in range(8):
        with radial(i*pi/4):
            leaf([(.483,.143,.044,.079,dark),(.533,.188,.047,.086,dark),
                  (.539,.241,.043,.084,shade),(.506,.29,.046,.068,trim)])
            leaf([(.538,.177,.024,.059,meter),(.564,.221,.024,.061,meter),
                  (.551,.267,.015,.05,meter)])
    stone=jewel(die,CUTS[die])
    start=len(s.vertices)
    s.vertices.extend(stone.vertices)
    for face in stone.faces:
        s.face(tuple(i+start for i in face),gem)


def badge():
    # A raised maker's mark on the back of the mirror.
    if style=='japan':
        for i in range(5):
            a=tau*i/5
            turn([(.17,.072,main),(.212,.078,lip),(.237,.045,lip)],8,'X',
                 center=(0,.104*cos(a),.104*sin(a)))
    elif style=='greece':
        for i in range(12):
            a=tau*i/12
            strand([(.197,.077*cos(a),.077*sin(a)),(.188,.186*cos(a),.186*sin(a))],.018,lip,4)
        turn([(.17,.109,lip),(.231,.057,pale)],12,'X')
    else:
        for k in (-1,1):
            if style=='rome':
                for i in range(3):
                    y=k*(.095+i*.077)
                    strand([(.194,y,-.089),(.185,y+k*.042,.003),(.174,y+k*.044,.103-.02*i)],.029,lip)
            else:
                strand([(.19,0,-.17),(.19,.168*k,.0),(.19,0,.174)],.028,lip,5)
        turn([(.168,.065,dark),(.218,.068,trim),(.242,.041,pale)],8,'X')


def dial():
    # A recessed scale around the foot of the mirror. Keep the centre
    # completely clear at beam height, including when its bearing is turned.
    turn([(.224,.348,dark),(.253,.362,dark),(.272,.348,shade),(.279,.307,dark)],24)
    hoop([(.276,.292,dark),(.291,.304,lip),(.299,.298,lip),(.299,.276,main),(.285,.271,dark)])
    for i in range(16):
        with radial(i*pi/8):
            axis_plate(.231,0,.276,.041 if not i%4 else .022,.011,.013,pale if i%4 else lip)
    turn([(.278,.158,dark),(.301,.166,main),(.327,.142,main),(.339,.108,trim)],12)
    # The long polished point tracks the bright face of the glass.
    s.loft([[(-.171,-.047,z),(-.281,0,z),(-.171,.047,z)] for z in (.288,.305)],lip)
    for k in (-1,1):
        turn([(.333,.033,dark),(.348,.03,shade)],8,center=(.057,k*.047,0))
    turn([(.335,.064,shade),(.358,.052,lip)],10)


def mirror():
    pedestal()
    dial()
    for k in (-1,1):
        with radial(k*pi/2):
            arch(.418,.125,.724)
        turn([(k*.358,.128,main),(k*.479,.144,shade),(k*.532,.126,lip),
              (k*.546,.084,dark),(k*.561,.055,pale)],12,'Y',(0,0,.802))
        # Recessed axle collars. The index line meets the actual pivot.
        turn([(k*.535,.109,main),(k*.562,.124,lip),(k*.576,.107,shade),
              (k*.582,.071,dark),(k*.587,.057,trim)],8,'Y',(0,0,.802))
        strand([(-.031,k*.588,.804),(.032,k*.588,.804)],.013,dark,5)
    first=len(s.vertices)
    if die=='cyber':
        outline=[(-.424,-.27),(-.21,-.375),(.423,-.308),(.427,.149),(.22,.37),(-.425,.37)]
    elif die=='ink':
        outline=[(-.43,-.344),(.43,-.344),(.423,.349),(-.423,.349)]
    elif die=='steam':
        outline=[(.424*cos(i*tau/12),.396*sin(i*tau/12)) for i in range(12)]
    elif style=='greece':
        outline=[(.416*cos(i*tau/20),.371*sin(i*tau/20)) for i in range(20)]
    elif style=='japan':
        outline=[(-.429,-.25),(-.32,-.337),(.32,-.337),(.429,-.25),
                 (.438,.37),(.272,.348),(0,.327),(-.272,.348),(-.438,.37)]
    elif style=='rome':
        outline=[(-.398,-.253),(-.314,-.33),(.314,-.33),(.398,-.253)]
        outline.extend([(.398*cos(i*pi/12),.096+.309*sin(i*pi/12)) for i in range(13)])
    else:
        outline=[(-.415,-.16),(-.16,-.334),(.16,-.334),(.415,-.16),
                 (.415,.146),(0,.438),(-.415,.146)]
    layers=[(.185,.51),(.155,.79),(.096,.96),(.038,1),(-.061,1),
            (-.079,.94),(-.083,.877),(-.075,.839)]
    s.loft([[(x,y*k,z*k) for y,z in outline] for x,k in layers],main,
           [shade,main,lip,main,lip,trim,dark])
    # A single plane with a -X normal. The real-time reflection uses
    # the exact plane of this insert after the bezel has been inclined.
    s.faces.pop()
    s.finishes.pop()
    i=len(s.vertices)-len(outline)
    s.face(tuple(reversed(range(i,len(s.vertices)))),silver)
    badge()
    if die=='steam':
        for j in range(12):
            a=tau*j/12
            turn([(-.099,.028,lip),(-.055,.03,dark)],6,'X',(0,.393*cos(a),.366*sin(a)))
    if style=='japan' and die=='japan':
        for k in (-1,1):
            strand([(0,0,.34),(0,k*.291,.365),(0,k*.46,.43)],.039,lip)
    if die=='nordic':
        for k in (-1,1):
            strand([(.015,k*.217,.264),(.032,k*.407,.291),(.026,k*.443,.407)],.044,trim)
    angle=.29
    for i in range(first,len(s.vertices)):
        x,y,z=s.vertices[i]
        s.vertices[i]=(cos(angle)*x+sin(angle)*z,y,.864-sin(angle)*x+cos(angle)*z)


def lamp():
    pedestal()
    for side in (-1,1):
        with radial(pi if side<0 else 0):
            arch(.332,.173,.677)
        turn([(side*.274,.142,main),(side*.37,.161,lip),(side*.418,.123,main),
              (side*.436,.084,trim),(side*.458,.066,glow)],12,'X',(0,-.073,.768))
    n={'japan':12,'greece':20,'rome':16,'nordic':8}[style]
    turn([(-.483,.117,dark),(-.447,.263,lip),(-.382,.311,main),
          (-.299,.32,lip),(-.269,.302,shade),(.068,.291,main),(.13,.239,lip),
          (.237,.223,dark),(.256,.213,glow),(.326,.211,glow),(.401,.239,pale)],n,'Y',(0,0,.78))
    hoop([(.359,.223,trim),(.412,.247,shade),(.454,.242,lip),(.491,.213,main),
          (.539,.214,lip),(.562,.176,dark),(.558,.139,glow),(.504,.114,glow),(.395,.11,dark)],n,'Y',.78)
    turn([(.38,.149,glow),(.491,.126,glow),(.529,.089,glow)],16,'Y',(0,0,.78))
    for k in range(n//2):
        a=k*tau/(n//2)
        def point(r,d):
            return (r*sin(a),d,.78+r*cos(a))
        strand([point(.285,-.391),point(.313,-.287),point(.304,-.193),point(.288,.038)],
               .027 if n>14 else .038,trim if k%2 else lip,5)
    # A hood shaped after the local landmark, and an illuminated sight
    # pointing down the barrel so direction reads even in the plan view.
    if die=='cyber':
        for k in (-1,1):
            s.loft([[(k*x,y,z) for x,z in ((u-.036,h-.17),(u+.044,h-.11),
                     (u+.044,h-.022),(u+.028,h),(u-.045,h-.011))]
                    for y,h,u in ((-.36,1.069,.212),(-.234,1.265,.27),
                                  (.071,1.133,.239),(.183,1.011,.193))],main,[shade,main,lip])
            strand([(k*.319,-.24,1.209),(k*.289,.039,1.096)],.024,pale,4)
    elif die=='steam':
        for k in (-1,1):
            strand([(k*.251,.022,.885),(k*.247,.022,1.128),(k*.154,-.054,1.169),
                    (k*.154,-.281,1.169),(k*.201,-.343,1.08),(k*.203,-.289,.914)],.051,lip,7)
            turn([(1.039,.091,main),(1.144,.083,shade),(1.174,.074,lip),
                  (1.19,.042,dark)],8,center=(k*.167,-.134,0))
    elif die=='ink':
        for k in (-1,1):
            for j in range(3):
                x=k*(.141+.097*j)
                top=1.289-.069*j
                s.loft([[(x+d,y,z) for y,z in ((-.292,.871),(.061,.938),
                        (-.103,top-.097),(-.423,top))] for d in (-.033,.033)],pale,[dark,lip,dark])
    elif die=='springs':
        for k in (-1,1):
            turn([(1.008,.078,main),(1.148,.104,lip),(1.195,.089,shade),
                  (1.239,.044,pale)],10,center=(k*.164,-.217,0))
            strand([(k*.155,-.309,.896),(k*.247,-.216,1.062),(k*.182,-.071,1.114),
                    (k*.147,.115,.961)],.036,main,6)
    elif style=='japan':
        for z,dx in ((1.046,.46),(1.132,.311)):
            s.loft([[(t*dx,y,z+.089*t**4+h) for y,h in ((-.398,0),(.049,0),(.024,.077),(-.36,.077))]
                    for t in (-1,-.66,-.28,0,.28,.66,1)],main)
            strand([(t*dx,.044,z+.089*t**4+.025) for t in (-1,-.62,0,.62,1)],.029,lip)
    elif style=='rome':
        for i in range(-4,5):
            y=.056*i-.147
            turn([(1.028,.051,lip),(1.193-.006*i*i,.048,main),
                  (1.239-.006*i*i,.041,main)],7,center=(0,y,0))
    elif style=='greece':
        for k in (-1,1):
            strand([(k*.24,.094,.938),(k*.321,-.084,1.039),(k*.239,-.36,1.114),
                    (k*.104,-.372,1.118),(k*.154,-.231,1.09)],.047,pale)
    elif style=='nordic':
        for k in (-1,1):
            strand([(k*.247,.132,.878),(k*.322,-.136,1.011),
                    (k*.249,-.327,1.184),(k*.119,-.405,1.184)],.066,trim,6)
    s.loft([[(-w,y,z-t),(w,y,z-t),(w,y,z),( -w,y,z)] for y,z,w,t in
           ((.076,1.082,.054,.096),(.282,1.059,.078,.073),(.453,1.032,.012,.048))],glow)


def crest():
    # A raised maker's seal on the blocker. Every seal keeps the four
    # diagonal braces, with no coloured glass or illuminated surfaces.
    hoop([(1.119,.389,dark),(1.159,.405,lip),(1.192,.373,lip),
          (1.187,.334,shade),(1.116,.319,dark)],24)
    if die=='steam':
        hoop([(1.149,.215,shade),(1.204,.242,lip),(1.221,.199,lip),
              (1.213,.157,main),(1.15,.137,shade)],16)
        for j in range(10):
            with radial(j*pi/5):
                axis_plate(.256,0,1.159,.054,.047,.058,lip)
    elif die=='springs':
        s.loft([[(r*cos(a)*f,r*sin(a)*f,z) for j in range(10)
                 for a,r in [(pi/2+j*pi/5,.15 if j%2 else .324)]]
                for z,f in [(1.149,.88),(1.201,1),(1.232,.79)]],lip)
    elif die=='ink':
        outline=[(-.06,.29),(.166,.29),(.004,.069),(.186,.069),
                 (-.126,-.292),(-.035,-.028),(-.192,-.028)]
        s.loft([[(x,y,h) for x,y in outline] for h in (1.146,1.212)],lip)
    elif die=='cyber':
        for k in range(3):
            with radial(k*tau/3):
                strand([(.111,-.107,1.192),(.192,-.149,1.199),(.244,0,1.207),
                        (.129,.166,1.203)],.041,lip,4)
    elif die=='nordic':
        for k in range(4):
            with radial(k*pi/2):
                strand([(0,0,1.198),(.173,-.084,1.189),(.31,0,1.213),(.17,.088,1.206),
                        (0,0,1.198)],.031,lip,4)
    else:
        n={'japan':5,'greece':12,'rome':8}[die]
        for j in range(n):
            with radial(j*tau/n):
                if die=='japan':
                    turn([(1.139,.093,shade),(1.193,.118,main),(1.208,.09,pale)],8,center=(.185,0,0))
                else:
                    strand([(.101,0,1.192),(.222,.043 if die=='rome' else 0,1.205),
                            (.308,0,1.19)],.026 if die=='greece' else .043,lip,4)
    if die not in ('ink','springs'):
        turn([(1.145,.093,dark),(1.21,.102,lip),(1.239,.066,shade)],10)


def wall():
    if style=='greece':
        turn([(0,.49,dark),(.121,.59,pale),(.159,.523,lip),(.883,.494,pale),
              (.974,.579,trim),(1.04,.547,pale)],24,ribs=1)
    else:
        for i in range(4):
            axis_plate(0,0,i*.243,.551,.551,.252,shade if i%2 else main,.16)
        axis_plate(0,0,.954,.564,.564,.102,trim)
    for i in range(4):
        with radial(i*pi/2):
            leaf([(.498,.11,.08,.113,dark),(.51,.21,.084,.144,trim),
                  (.51,.872,.076,.114,main),(.51,1.032,.074,.137,lip)])
            if style=='rome':
                axis_plate(.416,0,1.021,.138,.167,.177,main)
    turn([(1.033,.481,lip),(1.096,.44,dark),(1.134,.383,dark)],8)
    for i in range(4):
        with radial(i*pi/2+pi/4):
            strand([(.08,0,1.139),(.261,0,1.142)],.052,trim,5)
    crest()


def bake(name):
    obj=s.object('Court_'+name)
    finish_surface(obj,reach=.08)
    data=obj.data
    tint=data.color_attributes['Baked cavity']
    # Combine ornamental lacquer, relief and gilding to keep one draw per
    # casing. Optical materials remain separate for the live signal shaders.
    if casing.name not in data.materials:
        data.materials.append(casing)
    slot=data.materials.find(casing.name)
    response=data.uv_layers.active
    response.name='Roughness and metalness'
    for face in data.polygons:
        if face.area<1e-8:
            raise ValueError(f'{name}: collapsed face {face.index}')
        finish=data.materials[face.material_index]
        if finish not in paints:
            continue
        rough,metal=SURFACES[die][paints.index(finish)]
        for i in face.loop_indices:
            response.data[i].uv=(rough,1-metal)
            value=tint.data[i].color[0]
            tint.data[i].color=(*(value*c for c in finish.diffuse_color[:3]),1)
        face.material_index=slot
    data.calc_loop_triangles()
    triangles=len(data.loop_triangles)
    budget=4600 if name in ('laser','target','mirror') else 2400
    if triangles>budget or abs(min(v.co.z for v in data.vertices))>1.e-6:
        raise ValueError(f'{style} {name} has {triangles} triangles or invalid origin')
    return obj,triangles


def build(region):
    global style,die,s,casing,paints,dark,main,shade,trim,lip,pale,glow,gem,lock,meter,silver
    die=region
    style=AXLES.get(region,region)
    reset_scene()
    casing=paint('Court metal',(1,1,1),.36,.34)
    paints=[paint('Patina '+str(i),linear(value)) for i,value in enumerate(PAINTS[region].split())]
    dark,main,shade,lip,pale=paints
    trim=pale if region in ('japan','nordic','ink','cyber') else lip
    glow=paint('glow',(.17,.95,1),.16,.19,1.10)
    gem=paint('Resonance crystal',(.65,.94,1),.12,.16,.09)
    lock=paint('Receiver lock',(.22,.62,.9),.19,.25,.61)
    meter=paint('Incident meter',(.1,.45,.95),.12,.27,.15)
    silver=paint('Silvered aperture',(.79,.94,1),.77,.13)
    items={'laser':lamp,'target':receiver,'mirror':mirror,'wall':wall}
    parts=[]
    total=0
    for name in [*items,*MOUNTS]:
        s=Sculpture()
        if name in items:
            items[name]()
        else:
            jacket(name)
        part,count=bake(name)
        parts.append(part)
        total+=count
    folder=MODELS/'workshops'
    export('court-'+region,parts,folder)
    for i,part in enumerate(parts):
        part.location.x=1.6*(i%6)
        part.location.y=1.6*(i//6)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/('court-'+region+'.blend')),compress=True)
    print(f'ASSET {region} · {len(parts)} instruments · {total} triangles')


if __name__=='__main__':
    for selection in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or PAINTS:
        build(selection)
