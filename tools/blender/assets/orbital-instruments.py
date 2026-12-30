"""Kepler optical bench. Direction zero points along Blender +Y."""
from pathlib import Path
from math import cos, sin, pi, tau
import sys
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT))
from tools.blender.style import Sculpture, make_material, plate, reset_scene, export_model, render, add_light
from tools.blender.orbital_finish import finish_surface

reset_scene()
folder=ROOT/"assets/models/optical-bench"
ultra="--" in sys.argv and "ultra" in sys.argv[sys.argv.index("--")+1:]
if ultra:
    folder=ROOT/"assets/models/precision"
    folder.mkdir(exist_ok=True)
ink=make_material("Carbon recess","obsidian",.44,.49,shade=-1)
body=make_material("Anodized cobalt","navy",.64,.36)
steel=make_material("Brushed titanium","steel",.79,.32)
alloy=make_material("Diamond cut edges","titanium",.80,.23)
porcelain=make_material("Satin porcelain","ceramic",.16,.38)
bronze=make_material("Copper ferrule","copper",.76,.29)
glass=make_material("Optical coating","cyan",.50,.14)
silver=make_material("Front silver","titanium",.83,.13,shade=2)
aperture=make_material("Silvered aperture","titanium",.91,.095,shade=2)
meniscus=make_material("Filter doublet","cyan",.18,.12)
filter_index=make_material("Filter index glass","cyan",.20,.23,.21)
signal=make_material("glow","cyan",.16,.19,1.10)
meter=make_material("Incident meter","cyan",.18,.27,.12)
gem=make_material("Resonance crystal","cyan",.12,.17,.27)
witness=make_material("Receiver lock","cyan",.18,.27,.28)
port_lens=make_material("Signal lens","cyan",.19,.105,.055,shade=-1)
violet=make_material("Dielectric violet","amethyst",.41,.22)
# The splitter shell is one front-face alpha pass; the internal film remains
# solid and picks up the actual ray at the point where it branches.
split_glass=make_material("Splitter crown glass","cyan",.23,.15,shade=-1)
split_glass.surface_render_method="BLENDED"
split_glass.use_backface_culling=True
split_bsdf=split_glass.node_tree.nodes.get("Principled BSDF")
split_bsdf.inputs["Alpha"].default_value=.74
split_bsdf.inputs["Coat Weight"].default_value=.65
split_bsdf.inputs["Coat Roughness"].default_value=.12
for mat in (porcelain,glass,gem,meniscus,aperture):
    bsdf=mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Coat Weight"].default_value=.46
    bsdf.inputs["Coat Roughness"].default_value=.18

def section(s,profile,depths,axis,base,bands):
    """Section in YZ for gimbals and XZ for emitters."""
    rings=[]
    for depth,scale in depths:
        if axis=="X":
            rings.append([(depth,u*scale,v*scale+base) for u,v in profile])
        else:
            rings.append([(u*scale,depth,v*scale+base) for u,v in profile])
    s.loft(rings,bands[0],bands)

def sleeve(s,axis,center,levels,bands,n=24):
    """Revolve a closed wall section, retaining an actual open bore."""
    if ultra:
        n*=2
    start=len(s.vertices)
    for depth,r in levels:
        for i in range(n):
            c,t=cos(i*tau/n)*r,sin(i*tau/n)*r
            vertex=(depth,c,t) if axis=="X" else (c,depth,t) if axis=="Y" else (c,t,depth)
            s.vertices.append(tuple(v+p for v,p in zip(vertex,center)))
    for layer,material in enumerate(bands):
        i=start+layer*n
        j=start+(layer+1)%len(levels)*n
        for k in range(n):
            q=(k+1)%n;s.face((i+k,i+q,j+q,j+k),material)

def mount(s,round_base=False):
    if round_base:
        s.lathe([(0,0,z,r,r) for z,r in [(0,.42),(.055,.51),(.125,.51),(.17,.467),(.19,.415)]],
                ink,16,bands=[ink,body,alloy,steel])
    else:
        plate(s,[(.41,.40,.13,0),(.49,.48,.14,.052),(.49,.48,.14,.117),
                 (.454,.448,.133,.151),(.425,.421,.129,.173)],ink,[ink,body,alloy,steel])
    # Recessed swivel with two opposed micrometer scales. The dark slot and
    # interrupted silver lip read even when the markings are subpixel.
    s.lathe([(0,0,z,r,r) for z,r in [(.161,.327),(.180,.396),(.208,.396),(.227,.332)]],
            ink,16,bands=[ink,steel,body])
    for angle in (.18,pi+.18):
        rings=[]
        for i in range(9):
            a=angle+i*.205
            rings.append([(r*cos(a),r*sin(a),z) for r,z in [
                (.358,.188),(.371,.219),(.412,.219),(.428,.194),(.424,.171),(.365,.171)]])
        s.loft(rings,bronze)
        for i in (1,3,5,7):
            a=angle+i*.205
            s.loft([[(r*cos(a+t),r*sin(a+t),z) for r,t in [
                (.374,-.020),(.404,-.020),(.404,.020),(.374,.020)]] for z in (.218,.224)],ink)
    for side in (-1,1):
        # Proud datum tabs on two sides of the mounting shoe.
        plate(s,[(.079,.036,.019,.136),(.066,.032,.018,.164)],bronze,[alloy],
              center=(side*.23,-.366))
    if ultra:
        # Four stepped, chamfered levelling pads with recessed socket screws.
        pitch=.323 if round_base else .355
        for i in range(4):
            angle=i*pi/2
            x,y=pitch*(cos(angle)-sin(angle)),pitch*(cos(angle)+sin(angle))
            plate(s,[(.094,.094,.035,.038),(.119,.119,.052,.065),
                     (.119,.119,.052,.142),(.103,.103,.043,.170),
                     (.086,.086,.038,.190)],ink,[body,steel,alloy,body],center=(x,y))
            sleeve(s,"Z",(x,y,0),[(.174,.065),(.195,.068),(.209,.052),
                   (.209,.034),(.194,.032),(.194,.019),(.209,.019)],
                   [ink,bronze,alloy,ink,ink,steel,ink],6)
            for h in (.077,.112):
                plate(s,[(.12,.12,.054,h),(.12,.12,.054,h+.012)],ink,[ink],center=(x,y))

def yoke(s,axis,height=.78):
    for side in (-1,1):
        wall=[(-.30,.18),(.265,.18),(.21,.30),(.135,height+.026),(.065,height+.12),
              (-.083,height+.11),(-.15,height+.025),(-.16,.44)]
        section(s,wall,[(side*.22,.96),(side*.252,1),(side*.316,.94)],axis,0,[steel,body])
        if axis=="X": center=(side*.319,0,height)
        else: center=(0,side*.319,height)
        sleeve(s,axis,center,[(-.012,.097),(.012,.107),(.035,.091),(.035,.047),(-.012,.047)],
               [ink,alloy,bronze,ink,body],12)

def emitter(s):
    mount(s);yoke(s,"X",.71)
    z=.78
    if ultra:
        # Focus scale and fluted retaining ring, well outside the exit pupil.
        sleeve(s,"Y",(0,0,z),[(.531,.185),(.557,.188),(.576,.171),(.581,.153),
               (.575,.132),(.540,.129),(.521,.142)],[ink,steel,alloy,bronze,ink,signal,ink],24)
        for i in range(24):
            a=tau*i/24
            s.loft([[(r*cos(t),y,z+r*sin(t)) for r,y in
                   [(.177,.553),(.196,.551),(.198,.563),(.182,.574),(.169,.569)]]
                   for t in (a-.049,a+.049)],alloy if i%6==0 else body)
    wall=[(-.43,.148),(-.398,.241),(-.34,.273),(-.21,.272),(-.18,.223),(-.075,.217),
          (-.050,.243),(.19,.241),(.22,.21),(.27,.242),(.366,.242),(.414,.203),
          (.468,.201),(.50,.175),(.49,.133),(.37,.123),(-.40,.118)]
    sleeve(s,"Y",(0,0,z),wall,[ink,alloy,body,steel,ink,bronze,body,steel,bronze,porcelain,
                              alloy,ink,alloy,signal,steel,ink,ink],24)
    ring=[(.112*cos(i*tau/20),.112*sin(i*tau/20)) for i in range(20)]
    section(s,ring,[(.36,.97),(.395,1),(.427,.79)],"Y",z,[signal,signal])
    # A second focus collar with a luminous bore. Six relieved openings
    # show the wavelength even when the beam is eclipsed by the next optic.
    sleeve(s,"Y",(0,0,z),[(.395,.198),(.439,.239),(.511,.230),(.551,.202),
            (.558,.162),(.547,.140),(.525,.165),(.471,.178)],
           [ink,signal,ink,alloy,bronze,ink,ink,body],24)
    for i in range(6):
        a=(i+.5)*tau/6
        span=5 if ultra else 3
        s.loft([[(r*cos(t),y,z+r*sin(t)) for r,y in
                [(.206,.382),(.244,.409),(.255,.444),(.245,.498),
                 (.221,.548),(.198,.550),(.198,.483),(.187,.424)]]
                for t in (a+.24*(2*j/span-1) for j in range(span+1))],body,
               [steel]+[porcelain]*(span-2)+[alloy])
    # Bayonet vanes taper towards the beam, opposite the wider rear shroud.
    for sign in (-1,1):
        for y,r,tint in [(-.39,.242,steel),(-.405,.188,bronze)]:
            s.loft([[(sign*(r+x),y+dy,z+dz) for x,dy in
                    [(-.04,-.011),(-.016,-.036),(.026,-.036),
                     (.038,-.012),(.036,.054),(-.04,.053)]]
                    for dz in (-.105,.10)],tint)
        if ultra:
            for j in range(3):
                s.cable([(sign*.24,-.416,z-.063+.067*j,.016),
                         (sign*.24,-.442,z-.063+.067*j,.016)],ink,8)
    # The rear is visible from the orbit camera. Close the hollow barrel
    # with a recessed iris and route the wavelength into a pilot annulus.
    sleeve(s,"Y",(0,0,z),[(-.398,.194),(-.444,.195),(-.477,.159),(-.478,.129),
                          (-.456,.121),(-.451,.092),(-.395,.088)],
           [ink,steel,alloy,ink,signal,bronze,body],20)
    section(s,ring,[(-.411,.94),(-.462,.82),(-.469,.58)],"Y",z,[steel,ink])
    for y in (-.34,-.27,-.20):
        sleeve(s,"Y",(0,0,z),[(y,.248),(y+.009,.298),(y+.035,.298),(y+.046,.248)],
               [steel,body,alloy,ink],16)
    for side in (-1,1):
        # Split shroud over the exciter, with an exposed copper heat sink.
        cheek=[(-.37,-.095),(-.265,-.153),(.164,-.128),(.219,-.047),
               (.166,.079),(-.063,.157),(-.294,.148),(-.38,.078)]
        section(s,cheek,[(side*.184,.83),(side*.226,1),(side*.262,.87)],
                "X",z+.051,[steel,porcelain])
        for y in (-.215,-.115,-.015):
            section(s,[(y,-.035),(y+.038,-.044),(y+.086,.056),(y+.046,.069)],
                    [(side*.254,.99),(side*.267,1)],"X",z+.065,[ink])
        s.cable([(side*.19,-.27,.61,.029),(side*.235,-.18,.53,.035),
                 (side*.192,.11,.44,.029),(side*.15,.215,.29,.024)],bronze,7)
    # A tapered dorsal sight bridges the three cooling fins. Its inset
    # arrow uses the same glass as the exit pupil, visible from above.
    s.loft([[(x*w,y,h+dz) for x,dz in [(-1,-.078),(-1,-.022),(-.74,0),
            (.74,0),(1,-.022),(1,-.078)]] for y,w,h in
            [(-.369,.098,1.076),(-.279,.146,1.123),(.046,.146,1.123),
             (.25,.102,1.084),(.331,.064,1.048)]],body,[alloy,body,steel,alloy])
    # Recessed sight with a single, broad wavelength pointer. The two
    # chamfered wings taper toward +Y, so a packed bank of emitters is
    # legible from the back and from the overhead camera.
    def spine(rows,material,bands):
        section=[(-1,-.068),(-1,-.018),(-.78,0),(.78,0),(1,-.018),(1,-.068)]
        s.loft([[(x*w,y,h+dz) for x,dz in section] for y,w,h in rows],material,bands)
    spine([(-.332,.083,1.103),(-.235,.133,1.137),(-.061,.144,1.145),
           (.022,.179,1.143),(.288,.041,1.099)],ink,[steel,ink,ink,bronze])
    spine([(-.267,.034,1.138),(-.209,.067,1.166),(-.063,.068,1.171),
           (-.046,.151,1.172),(.024,.146,1.166),(.19,.047,1.143),
           (.241,.018,1.124)],ink,[alloy,signal,signal,signal,signal,signal])
    for k in (-1,1):
        wing=[]
        for x,y,z,w in [(.166,-.384,1.025,.036),(.216,-.299,1.093,.082),
                        (.244,-.137,1.116,.085),(.231,.039,1.102,.067),
                        (.174,.235,1.033,.048),(.126,.344,1.003,.022)]:
            wing.append([(k*(x+w*u),y,z+h) for u,h in
                         [(-1,-.108),(-1,-.022),(-.61,.013),(.62,0),
                          (1,-.038),(1,-.126),(.34,-.168)]])
        s.loft(wing,body,[bronze,body,body,porcelain,alloy])
        if ultra:
            # Raised ribs along the cooling slots on the rear shroud.
            for j in range(3):
                y=-.242+j*.069
                x=.229+.01*j
                h=1.109+j*.005
                s.loft([[(k*(x+w),y+t+.14*u,h+dz) for t,dz in
                        [(-.02,-.041),(-.02,-.006),(-.011,.012),
                         (.011,.012),(.021,.002),(.021,-.043)]]
                        for u,w in [(-.048,-.057),(.032,.042)]],ink,[steel])

def receiver(s):
    if ultra:
        # Floating arcs are seated in the two lips of the existing light pipe.
        # Leave four gaps between the jaws to expose the lock indicator.
        for i in range(4):
            angle=i*pi/2+pi/4
            s.loft([[(r*cos(t),r*sin(t),z) for r,z in
                     [(.476,.356),(.510,.394),(.531,.410),(.529,.443),
                      (.503,.457),(.461,.437),(.439,.388)]]
                   for t in [angle+(j-10)*.049 for j in range(21)]],steel,
                   [steel]*20)
            for j in range(-4,5):
                a=angle+j*.095
                inset=.457 if j%2==0 else .481
                s.loft([[(r*cos(t),r*sin(t),z) for r,z in
                        [(inset,.427),(.512,.439),(.513,.461),(inset,.457)]]
                       for t in (a-.022,a+.022)],bronze if j==0 else alloy)
    # An Asscher cut. Each terrace has a different slope, alternating long
    # side facets with the corner facets. The laser enters through the girdle.
    sections=[]
    for z,r,clip in [(.309,.035,.43),(.499,.212,.48),(.665,.304,.43),
                     (.756,.391,.42),(.794,.402,.42),(.825,.398,.42),
                     (.855,.397,.42)]:
        v=r*clip
        sections.append([(x,y,z) for x,y in [
            (r,v),(v,r),(-v,r),(-r,v),(-r,-v),(-v,-r),(v,-r),(r,-v)]])
    s.loft(sections,gem)
    # Alternating brilliant-cut kite and star facets. The table remains
    # centred over the same optical waist, including in the overhead view.
    s.faces.pop()
    s.finishes.pop()
    base=len(s.vertices)-8
    for z,r,offset in [(.999,.378,0),(1.138,.284,1),(1.212,.199,0)]:
        top=len(s.vertices)
        for i in range(8):
            a=(i+.5*offset)*pi/4
            s.vertices.append((r*cos(a),r*sin(a),z))
        for i in range(8):
            j=(i+1)%8
            s.face((base+i,base+j,top+(i if offset else j)),gem)
            s.face((top+j,top+i,base+(j if offset else i)),gem)
        base=top
    s.face(tuple(range(base,base+8)),gem)

    # A pair of smoked windows on each diagonal foot reports the
    # incident spectrum. The lock above them confirms an exact match.
    # Footprints fit within a tile even after the 1.05x workshop scale.
    for i in range(4):
        a=(i+.5)*pi/2
        def rail_point(r, t, z):
            return (r*cos(a)-t*sin(a), r*sin(a)+t*cos(a), z)
        def panel(profile, edge, finish, bands=None):
            s.loft([[rail_point(r+dr, t, z+dz) for r,z in profile]
                    for t,dr,dz in edge],finish,bands)
        panel([(.362,.028),(.642,.028),(.708,.062),(.707,.163),
               (.664,.213),(.505,.278),(.366,.177)],
              [(-.175,-.057,-.02),(-.132,0,0),(.132,0,0),(.175,-.057,-.02)],
              ink,[steel,body,steel])
        panel([(.566,.074),(.717,.091),(.711,.187),(.667,.242),
               (.564,.308),(.47,.215),(.472,.134)],
              [(-.148,-.032,0),(-.117,0,0),(.117,0,0),(.148,-.032,0)],
              ink,[alloy,ink,alloy])
        for k in (-1,1):
            panel([(.666,.1),(.728,.103),(.724,.179),(.677,.253),
                   (.563,.334),(.548,.253),(.612,.167)],
                  [(k*.017,0,0),(k*.090,0,0),(k*.119,-.011,-.01)],meter)
            if ultra:
                s.cable([rail_point(.63,k*.145,.175)+(.021,),
                         rail_point(.652,k*.145,.195)+(.021,)],bronze,8)
    # Four open galleries expose the underside and keep metal below beam height.
    s.lathe([(0,0,z,r,r) for z,r in [(0,.47),(.044,.543),(.096,.548),
             (.118,.493),(.155,.487),(.178,.518),(.202,.48)]],
            ink,8,bands=[steel,body,alloy,ink,bronze,steel],phase=pi/8)
    sleeve(s,"Z",(0,0,0),[(.197,.316),(.235,.323),(.267,.294),
            (.269,.206),(.205,.199)],[ink,alloy,bronze,ink,steel],16)
    # A continuous light pipe above the biome-specific sockets. It is
    # recessed into dark anodised trim to contrast against pale floors.
    sleeve(s,"Z",(0,0,0),[(.138,.483),(.19,.533),(.264,.564),(.305,.586),
            (.356,.586),(.389,.553),(.389,.505),(.366,.481),(.309,.456),(.218,.457)],
           [body,steel,ink,witness,witness,witness,ink,body,ink,ink],32)
    for i in range(4):
        a=(i+.5)*pi/2
        def jaw(r,t,z):
            return (r*cos(a)-t*sin(a),r*sin(a)+t*cos(a),z)
        rail=[]
        for radius,z,w,d in [(.388,.172,.099,.074),(.432,.238,.097,.065),
                             (.430,.320,.073,.046),(.357,.502,.044,.036),
                             (.342,.610,.048,.037),(.361,.682,.066,.033),
                             (.342,.700,.055,.020)]:
            rail.append([jaw(radius+x,y,z) for x,y in [
                (-d,-w*.76),(-d*.57,-w),(d*.63,-w),(d,-w*.65),
                (d,w*.65),(d*.63,w),(-d*.57,w),(-d,w*.76)]])
        s.loft(rail,ink,[body,steel,alloy,bronze,bronze,alloy])
        # A recessed status window on each shoe stays visible between the claws.
        theta=i*pi/2
        def port(x,y,z):
            return (x*cos(theta)-y*sin(theta),x*sin(theta)+y*cos(theta),z)
        for r,z,w,mat in [(.475,.140,.106,ink),(.480,.149,.083,witness)]:
            s.loft([[port(r+dx,y,z+h) for dx,y in
                    [(-.038,-w),(.003,-w),(.017,-w+.022),(.017,w-.022),(.003,w),(-.038,w)]]
                    for h in (0,.021)],mat)

def filter_wheel(s):
    mount(s)
    # A removable cell slides into two forked guides. The heel and the
    # relieved shoulders are narrower than the front and back optical openings.
    for side in (-1,1):
        sections=[]
        for z,y,w,d in [(.197,.213,.121,.200),(.238,.254,.126,.190),
                        (.302,.294,.098,.138),(.414,.338,.068,.108),
                        (.625,.376,.047,.100),(.879,.377,.049,.102),
                        (.992,.365,.057,.104),(1.025,.350,.046,.090)]:
            sections.append([(u*d,side*(y+v*w),z) for u,v in [
                (-1,-.65),(-.70,-1),(.66,-1),(1,-.65),(1,.64),(.63,1),(-.67,1),(-1,.63)]])
        s.loft(sections,steel,[body,alloy,body,steel,body,bronze,alloy])
        # Thumb screws are milled around a recessed central socket.
        sleeve(s,"Y",(0,side*.41,.571),[(side*x,r) for x,r in [
            (-.023,.066),(.011,.077),(.031,.071),(.035,.037),(.012,.032),(-.023,.034)]],
            [ink,bronze,alloy,steel,ink,body],12)
    # A wide, stepped glass doublet on the beam axis. Short retaining arcs
    # interrupt the silver rim, leaving both optical faces readable.
    axis=(0,0,.78)
    sleeve(s,"X",axis,[(-.067,.323),(-.087,.350),(-.075,.375),(-.043,.390),
                        (.043,.390),(.075,.375),(.087,.350),(.067,.323)],
           [ink,alloy,bronze,body,bronze,alloy,ink,steel],32)
    rings=[[(x,r*cos(i*tau/32),axis[2]+r*sin(i*tau/32)) for i in range(32)] for x,r in [
        (-.104,.048),(-.100,.134),(-.083,.234),(-.050,.311),(-.031,.335),
        (.031,.335),(.050,.311),(.083,.234),(.100,.134),(.104,.048)]]
    s.loft(rings,meniscus,[meniscus]*4+[steel]+[meniscus]*4)
    for side in (-1,1):
        for quadrant in range(4):
            arc=[]
            for i in range(6):
                a=quadrant*pi/2+.23+i*.164
                arc.append([(side*x,r*cos(a),axis[2]+r*sin(a)) for x,r in [
                    (.070,.325),(.085,.324),(.096,.330),(.092,.342),(.075,.346)]])
            s.loft(arc,steel,[alloy]*5)
    # Open bridge above the round cell. Inclined enamel edges carry the
    # spectral ID around to the face and side views; even edge-on it has area.
    for side in (-1,1):
        sections=[]
        for z,y,w,d in [(.945,.330,.052,.068),(1.041,.338,.045,.078),
                        (1.146,.308,.045,.090),(1.239,.260,.051,.101),(1.282,.225,.057,.103)]:
            sections.append([(u*d,side*(y+v*w),z) for u,v in [
                (-1,-.65),(-.64,-1),(.64,-1),(1,-.65),(1,.65),(.64,1),(-.64,1),(-1,.65)]])
        s.loft(sections,steel,[body,bronze,steel,alloy])
    plate(s,[(.096,.239,.040,1.239),(.150,.270,.054,1.261),
             (.150,.270,.054,1.286),(.095,.248,.048,1.326)],ink,[steel,body,alloy])
    plate(s,[(.148,.211,.038,1.283),(.151,.205,.039,1.295),
             (.087,.186,.036,1.343)],filter_index)
    # Captive end caps guard the index glass without covering its top face.
    for side in (-1,1):
        plate(s,[(.140,.034,.020,1.282),(.142,.034,.020,1.293),
                 (.090,.028,.015,1.339)],steel,[bronze,body],center=(0,side*.232))
        # Detachable cartridge handles frame the coloured index. Leave
        # both clear apertures open along X, including the centre of the lens.
        for face in (-1,1):
            rail=[]
            for z,y,x,w in [(.372,.31,.11,.038),(.465,.356,.104,.049),
                            (.596,.375,.104,.034),(.921,.375,.103,.034),
                            (1.014,.351,.098,.045),(1.115,.314,.092,.032)]:
                rail.append([(face*(x+dx),side*(y+dy*w),z) for dx,dy in
                             [(-.022,-1),(.009,-1),(.026,-.53),(.026,.53),(.009,1),(-.022,1)]])
            s.loft(rail,steel,[alloy,bronze,porcelain,bronze,alloy])
        sleeve(s,"Y",(0,side*.407,.88),[(side*d,r) for d,r in
               [(-.024,.071),(.024,.081),(.046,.060),(.047,.036),(-.02,.035)]],
               [steel,alloy,bronze,ink,body],12)
        # Segment the colored glass around both faces. Leave slots at
        # the trunnions and an uninterrupted clear aperture along X.
        for i in range(4):
            rings=[]
            steps=14 if ultra else 6
            for j in range(steps+1):
                a=i*pi/2+.24+1.09*j/steps
                rings.append([(side*x,r*cos(a),axis[2]+r*sin(a)) for x,r in
                   [(.076,.319),(.112,.319),(.14,.343),(.135,.373),(.078,.39)]])
            s.loft(rings,filter_index,[bronze]+[filter_index]*(steps-2)+[alloy])

def light_pipe(s,port,distance,z,span,wide,foot):
    """Recessed cut-glass window centred over one real half-ray.

    The long axis is radial, including on the two inclined splitter halves.
    Keep the angular width of the glass below half a 45-degree detent.
    """
    a=port*pi/4
    def contour(h,k):
        steps=5 if ultra else 2
        ring=[]
        for side in (-1,1):
            for j in range(steps+1):
                theta=pi*(j/steps-.5)
                u=distance+side*k*(span-wide+wide*cos(theta))
                v=side*k*wide*sin(theta)
                ring.append((u*sin(a)+v*cos(a),u*cos(a)-v*sin(a),h))
        return ring
    s.loft([contour(z+dz,k) for dz,k in [
        (-foot,.83),(-.035,1),(-.008,1),(.009,.88),(.009,.72),(.002,.63),
        (.017,.59),(.026,.43)]],ink,[body,bronze,alloy,ink,steel,port_lens,port_lens])

def reflector(s,curved=False):
    mount(s);yoke(s,"Y",.65)
    if curved:
        # A scooped toroidal reflector. A low waist and swept horns distinguish
        # it from the flat mirror in both the side and overhead cameras.
        # Keep the silver face on the incident (-X) side of the logical
        # pivot even at the centre, where the trace makes its tightest turn.
        def arc(t):
            return -.064-.143*t*t
        n=40 if ultra else 16
        start=len(s.vertices)
        for j in range(n+1):
            t=2*j/n-1
            y=.476*t
            center=arc(t)
            low=.527+.118*t*t
            high=.935+.248*t*t
            for depth,height in [(.085,low-.027),(.145,low+.015),(.148,high-.061),
                    (.096,high+.009),(.030,high+.019),(-.022,high-.017),
                    (-.044,high-.075),(0,(low+high)*.5),(-.054,low+.059),(-.021,low+.008)]:
                s.vertices.append((center+depth+.25*(height-.78),y,height))
        bands=[ink,body,steel,bronze,alloy,steel,silver,silver,alloy,bronze]
        for j in range(n):
            for k,material in enumerate(bands):
                a=start+j*10+k;b=start+j*10+(k+1)%10
                s.face((a,b,b+10,a+10),material)
        for j in (0,n):
            s.face(tuple(start+j*10+k for k in range(10)),bronze)
        for y in (-.39,.39):
            s.cable([(.16,y*.54,.22,.052),(.085,y*.92,.43,.04),
                     (-.064,y,.644,.042)],bronze,7)
        for side in (-1,1):
            s.cable([(.079,side*.24,.37,.054),(.098,side*.29,.49,.060),
                     (-.061,side*.362,.655,.046)],porcelain,8)
        # A continuous curved copper spine ties the two porcelain tips.
        # All three sections follow the toroidal shell, not its bounding box.
        for side in (-1,1):
            spar=[]
            for j in range(10):
                t=side*(.004+.108*j)
                h=.935+.248*t*t
                x=arc(t)+.25*(h-.78)
                spar.append([(x+u,.476*t,h+dz) for u,dz in [
                    (.006,-.03),(.023,.037),(.048,.057),(.110,.053),(.144,.011),(.12,-.045)]])
            s.loft(spar,body,[bronze]*6+[alloy,porcelain,porcelain])
            sleeve(s,"Y",(arc(1)+.135,side*.469,.943),[(side*d,r) for d,r in
                   [(-.015,.104),(.035,.106),(.055,.078),(.055,.041),(-.015,.04)]],
                   [body,alloy,bronze,ink,steel],14)
            # A continuous split spring behind the scooped silver surface.
            # The two curled ends silhouette the curve even from the back.
            rings=[]
            for x,y,h,r in [(.135,.012,.932,.048),(.167,.161,.966,.061),
                            (.135,.302,1.051,.071),(.044,.412,1.165,.068),
                            (-.096,.487,1.214,.062),(-.212,.503,1.249,.039)]:
                rings.append([(x+r*u,side*(y+.43*r*u),h+r*v) for u,v in
                    [(-1,-1.23),(-1,.37),(-.56,1),(.48,1),(1,.51),(1,-1.15)]])
            s.loft(rings,steel,[body,bronze,bronze,alloy,porcelain])
            s.cable([(.124,side*.16,.23,.053),(.218,side*.139,.44,.049),
                     (.237,side*.124,.849,.039),(.167,side*.161,.965,.048)],steel,8)
        # A scalloped front rim follows the scoop. Its far horn also takes
        # the fourth, axial port, unlike a three-way flat reflector.
        lip=[]
        steps=36 if ultra else 18
        for i in range(steps+1):
            t=i*2/steps-1
            z=.935+.248*t*t
            x=arc(t)+.25*(z-.78)
            lip.append([(x+u,.47*t,z+v) for u,v in [
                (-.012,-.037),(-.099,-.003),(-.131,.024),(-.124,.05),
                (-.109,.064),(.008,.064),(.031,.041),(.025,-.014)]])
        s.loft(lip,steel)
        for side in (-1,1):
            light_pipe(s,6+side,.235,1.055,.084,.057,.105)
        light_pipe(s,6,.124,1.013,.071,.042,.084)
        light_pipe(s,4,.439,1.283,.078,.059,.117)
    else:
        outline=[(-.405,-.22),(-.316,-.304),(.326,-.304),(.405,-.20),
                 (.405,.203),(.317,.302),(-.315,.302),(-.405,.205)]
        # Incline the complete bezel and coating together. The glTF aperture
        # itself defines the plane used for real-time reflections in Three.
        first=len(s.vertices)
        section(s,outline,[(.115,.80),(.078,1),(-.026,1),(-.059,.917),
                           (-.067,.875),(-.067,.866)],
                "X",.87,[body,steel,alloy,ink,aperture])
        tilt=.29
        for i in range(first,len(s.vertices)):
            x,y,z=s.vertices[i];h=z-.87
            s.vertices[i]=(cos(tilt)*x+sin(tilt)*h,y,.87-sin(tilt)*x+cos(tilt)*h)
        # Solid, diamond-cut back plate with a floating adjuster and two
        # diagonal ribs. Work in the tilted frame to keep the back attached.
        def back(depth,y,h):
            return (cos(tilt)*depth+sin(tilt)*h,y,.87-sin(tilt)*depth+cos(tilt)*h)
        s.loft([[back(d,y*k,z*k) for y,z in outline] for d,k in
               [(.086,.89),(.133,.805),(.146,.72),(.156,.66)]],body,[body,alloy,body])
        for side in (-1,1):
            s.loft([[back(d,side*y,z) for d,z in
                    [(.118,h-.058),(.159,h-.043),(.187,h),(.157,h+.05),(.115,h+.066)]]
                    for y,h in [(.041,-.028),(.158,.033),(.267,.139),(.301,.149)]],
                   steel,[bronze,bronze,alloy])
        # A straight light-catching top rail contrasts with the curved bender.
        s.loft([[back(x,y,h) for x,h in [(-.026,.279),(-.023,.318),(.006,.341),
                (.074,.341),(.101,.316),(.093,.268)]] for y in
                [-.310,-.258,-.217,.217,.258,.310]],steel,[alloy,bronze,porcelain,bronze,alloy])
        for y in (-.31,.31):
            s.cable([(.10,y*.4,.23,.044),(.13,y,.45,.040),(.10,y,.61,.034)],bronze,7)
        # Cantilevered adjuster at the back of the optical flat.
        sleeve(s,"X",(.127,0,.856),[(0,.134),(.05,.128),(.067,.085),(.095,.081),
               (.104,.052),(0,.052)],[steel,alloy,bronze,porcelain,ink,steel],10)
        for sign in (-1,1):
            sleeve(s,"Y",(0,sign*.354,.721),[(sign*d,r) for d,r in
                   [(-.054,.105),(.041,.122),(.073,.092),(.076,.056),(.022,.048),(-.048,.047)]],
                   [body,alloy,bronze,ink,steel,body],16)
            # Squared ceramic end shoes follow the clipped glass corners.
            # The dark rear and single bright lip identify the silver side.
            s.loft([[back(d,sign*(y+u),h+v) for d,u,v in
                    [(-.052,-.038,.017),(-.079,.009,.025),(-.046,.044,.008),
                     (.067,.048,-.008),(.109,.015,-.029),(.086,-.043,-.021)]]
                    for y,h in [(.227,.304),(.329,.301),(.403,.218),(.407,.092)]],
                   body,[bronze,porcelain,steel])
        s.loft([[back(d,y,h) for d,h in [(-.06,.273),(-.115,.302),(-.101,.345),
                (-.073,.362),(-.009,.343),(.011,.289)]] for y in
                [-.292,-.233,.233,.292]],alloy,[bronze,porcelain,bronze])
        # The brow overhangs the silver side only. A row of three flush
        # windows exposes its orientation even at a vertical camera angle.
        s.loft([[(x,y,h) for x,h in [
            (.037,1.197),(-.163,1.172),(-.211,1.206),(-.211,1.231),
            (-.185,1.252),(-.042,1.252),(.009,1.237)]]
            for y in (-.26,-.223,.223,.26)],body,[bronze,body,bronze])
        for i in (5,6,7):
            light_pipe(s,i,.212 if i!=6 else .14,1.261,.072,.048,.077)
        # Slotted focus wheel seated into the dark rear plate.
        sleeve(s,"X",(.212,0,.853),[(0,.069),(.011,.084),(.049,.084),
               (.06,.073),(.06,.046),(.048,.038),(0,.038)],
               [ink,bronze,alloy,steel,ink,body,ink],14)
        for k in range(8 if ultra else 4):
            a=k*tau/(8 if ultra else 4)
            s.loft([[(x,r*cos(t),.853+r*sin(t)) for x,r in [
                (.232,.079),(.235,.092),(.253,.092),(.257,.078)]]
                for t in (a-.09,a+.09)],steel)

def splitter(s):
    mount(s,True)
    # Opposed right-angle prisms share a splitter plane along Blender Y.
    # Clip the three corners and polish the sloping crown of each half.
    footprint=[(.049,-.375),(.089,-.403),(.462,-.067),(.462,.067),
               (.089,.403),(.049,.375)]
    for side in (-1,1):
        rings=[]
        for scale,z,slope in [(.86,.518,0),(1,.553,.04),(1,.893,.58),(.89,.936,.58)]:
            rings.append([(side*(.17+(x-.17)*scale),y*scale,z+x*slope) for x,y in footprint])
        # A polished bevel follows each rising shoulder. Only the narrow
        # chamfer is opaque; both sloping tables remain optical glass.
        s.loft(rings,split_glass,[split_glass,split_glass,steel])
        s.finishes[-1]=s.palette.index(split_glass)
        # Diverging enamel wings sit on the sloping crown above the
        # entrance windows. Two tips, with daylight between them.
        for sign in (-1,1):
            ridge=[]
            for x,y,w,h in [(.098,.246,.05,1.00),(.207,.177,.052,1.082),
                            (.327,.097,.06,1.185),(.443,.036,.047,1.242),
                            (.503,.028,.027,1.231)]:
                ridge.append([(side*x,sign*(y+u*w),h+v) for u,v in
                    [(-1,-.077),(-1,.01),(-.52,.038),(.64,.038),(1,.012),(1,-.078)]])
            s.loft(ridge,body,[bronze,porcelain,porcelain,bronze])
        sleeve(s,"Z",(side*.451,0,0),[(1.151,.097),(1.205,.108),(1.259,.088),
               (1.273,.055),(1.239,.042),(1.157,.041)],[body,bronze,alloy,ink,ink,steel],10)
        # The two rising Vs carry separate sets of three indicators. Keep
        # the space above the film open so the split remains legible.
        light_pipe(s,4-2*side,.447,1.282,.069,.056,.064)
        for direction in (-1,1):
            light_pipe(s,4-2*side+direction,.297,1.128,.088,.061,.123)
        # Two raised silver chevrons follow the inclined V. The central
        # splitter film remains visible through the window between them.
        for end in (-1,1):
            web=[]
            for x,y,w in [(.067,.332,.022),(.104,.346,.041),(.382,.098,.038),
                          (.422,.062,.032),(.441,.014,.024)]:
                web.append([(side*(x+u*w),end*(y+u*w),.925+.58*x+h+.58*u*w)
                            for u,h in [(-1,-.027),(-1,.014),(-.5,.034),(.47,.034),(1,.008),(1,-.051)]])
            s.loft(web,steel,[bronze,alloy,bronze,body])
        # Each prism beds on a separate gasket. The open gap continues
        # through the two crowns so the split is also readable from above.
        s.loft([[(side*(.17+(x-.17)*scale),y*scale,z) for x,y in footprint]
                for scale,z in [(.78,.447),(.93,.480),(.91,.509),(.84,.522)]],
               body,[steel,bronze,ink])
        # Forked shoes cradle the outer tips below the optical centreline.
        # Their capped nibs stay outside the polished entrance faces.
        for end in (-1,1):
            shoe=[]
            for x,y,z,w,d in [(.220,.131,.424,.066,.030),(.320,.139,.458,.060,.033),
                              (.425,.089,.518,.047,.031),(.452,.060,.557,.042,.022),
                              (.453,.060,.630,.036,.018)]:
                shoe.append([(side*(x+u*d),end*(y+v*w),z) for u,v in
                    [(-1,-.66),(-.6,-1),(.7,-1),(1,-.62),(1,.62),(.7,1),(-.6,1),(-1,.66)]])
            s.loft(shoe,body,[body,steel,bronze,alloy])
    film=[(-.407,-.214),(-.351,-.263),(.351,-.263),(.407,-.214),
          (.407,.110),(.349,.161),(-.349,.161),(-.407,.110)]
    section(s,film,[(-.013,.97),(-.008,1),(.008,1),(.013,.97)],"X",.78,
            [glass,violet,glass])
    # A rigid saddle rises below the glass. Only the axial stops extend to
    # beam height, where the puzzles absorb rays travelling along the film.
    plate(s,[(.189,.278,.070,.214),(.209,.318,.074,.251),(.152,.364,.069,.374),
             (.194,.381,.066,.453),(.188,.370,.066,.479)],body,[steel,body,steel,alloy])
    for end in (-1,1):
        jaws=[]
        for z,y,w,d in [(.195,.242,.151,.083),(.262,.322,.155,.086),(.427,.386,.102,.069),
                        (.535,.417,.085,.060),(.853,.443,.062,.055),
                        (.942,.413,.081,.064),(.974,.392,.064,.050)]:
            jaws.append([(w*u,end*(y+d*v),z) for u,v in
                [(-.70,-1),(.70,-1),(1,-.65),(1,.60),(.67,1),(-.67,1),(-1,.60),(-1,-.65)]])
        s.loft(jaws,body,[steel,body,alloy,bronze,alloy,bronze])
        sleeve(s,"Y",(0,end*.465,.779),[(end*depth,r) for depth,r in
               [(0,.069),(.020,.081),(.039,.068),(.039,.033),(0,.033)]],
               [ink,steel,bronze,ink,body],12)

def prism(s):
    flint=make_material("Dispersive flint","cyan",.09,.095,.07,shade=-1)
    edge=make_material("Ground flint bevel","cyan",.32,.12,.17,shade=1)
    flint.surface_render_method="BLENDED"
    flint.use_backface_culling=True
    bsdf=flint.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Alpha"].default_value=.79
    bsdf.inputs["Coat Weight"].default_value=.72
    bsdf.inputs["Coat Roughness"].default_value=.12
    # Three large polished windows around the horizontal beam plane. The
    # clipped apex points along +X and remains visible in the overhead camera.
    outline=[(-.329,-.374),(-.269,-.437),(.474,-.052),
             (.474,.052),(-.269,.437),(-.329,.374)]
    def rim(scale,z,pitch=0):
        return [(x*scale,y*scale,z+pitch*x*scale) for x,y in outline]
    # A pavilion, a thin frosted girdle and two different angles of crown
    # return distinct reflections. The top table stays clear of the clamps.
    s.loft([rim(scale,z,pitch) for scale,z,pitch in [
        (.76,.429,0),(.948,.483,0),(1,.541,0),(1,.957,.27),(.987,.982,.27),
        (.918,1.026,.27),(.810,1.067,.27),(.742,1.111,.27),(.560,1.153,.27),
        (.534,1.158,.27)]],flint,[flint,edge,flint,edge,flint,edge,flint,flint,flint])
    # Paired retaining jaws leave the centre of each side uncovered.
    # The ink channel between two polished lips reads at board scale.
    def crown(i,j,t,r,h):
        x,y=[(a*(1-t)+b*t)*r for a,b in zip(outline[i],outline[j])]
        return (x,y,1.067+.27*x+h)
    for i,j in [(1,2),(3,4),(5,0)]:
        for start,end in ((0,.324),(.676,1)):
            jaws=[]
            for t,drop in [(start,.017),(start+.036,0),(end-.036,0),(end,.017)]:
                jaws.append([crown(i,j,t,r,h-drop) for r,h in [
                    (.768,-.018),(.768,.044),(.795,.054),(.830,.039),
                    (.895,.015),(.919,.001),(.919,-.064),(.812,-.063)]])
            s.loft(jaws,steel,[body,alloy,bronze,ink,alloy,body,steel])
        if ultra:
            for t in (.093,.225,.775,.907):
                x,y,z=crown(i,j,t,.856,.030)
                s.lathe([(x,y,z+h,r,r) for h,r in [
                    (-.019,.016),(.003,.016),(.009,.012),(.009,.007),(.004,.006)]],
                    body,8,bands=[steel,alloy,bronze,ink])
    # Three floating seating pads sit on a levelling stage. Recess the
    # dark backing under the glass so the cut edges stand out over pale decks.
    mount(s,True)
    s.loft([rim(.75,.226),rim(.92,.268),rim(.92,.310),rim(.78,.334)],
           steel,[body,steel,alloy])
    s.loft([rim(.83,.373),rim(1.04,.404),rim(1.04,.431),rim(.91,.445)],
           body,[steel,bronze,ink])
    # Two sprung rear corner clips. They follow the short ground corners,
    # between compass rays, and leave the pointed end completely exposed.
    for side in (-1,1):
        strap=[]
        for z,x,y,w,d in [(.404,-.256,.401,.063,.031),(.489,-.295,.424,.060,.033),
                          (.642,-.300,.426,.039,.025),(.882,-.301,.423,.032,.022),
                          (.933,-.307,.415,.041,.028),(.972,-.297,.405,.048,.029),
                          (.989,-.282,.391,.039,.025)]:
            strap.append([(x+(u*d+v*w)*.7071,side*(y+(v*w-u*d)*.7071),z)
                          for u,v in [(-1,-.7),(-.6,-1),(.65,-1),(1,-.65),
                                      (1,.65),(.65,1),(-.6,1),(-1,.7)]])
        s.loft(strap,body,[steel,bronze,body,bronze,alloy,steel])
    for angle in (0,2.15,-2.15):
        c,t=cos(angle),sin(angle)
        def radial(r,w,z):return (c*r-t*w,t*r+c*w,z)
        foot=[]
        for r,z,w,d in [(.332,.168,.117,.075),(.409,.221,.121,.077),
                        (.447,.290,.094,.055),(.430,.390,.078,.047),
                        (.446,.458,.065,.040),(.461,.522,.067,.033),
                        (.452,.549,.053,.025)]:
            foot.append([radial(r+u*d,v*w,z) for u,v in [
                (-1,-.64),(-.63,-1),(.65,-1),(1,-.66),(1,.66),(.65,1),(-.63,1),(-1,.64)]])
        s.loft(foot,ink,[body,steel,body,bronze,bronze,alloy])
        # Knurled levelling head in each shoe.
        cx,cy,_=radial(.337,0,0)
        s.lathe([(cx,cy,z,r,r) for z,r in [(.319,.056),(.339,.068),(.371,.068),(.388,.051)]],
                bronze,12,bands=[ink,bronze,steel])
    # A tangent screw projects from the entrance side of the turntable.
    sleeve(s,"X",(-.401,0,.299),[
        (.040,.069),(-.019,.069),(-.027,.099),(-.093,.099),(-.108,.078),
        (-.108,.036),(.036,.036)],[body,alloy,bronze,steel,alloy,ink,body],18)
    for i in range(10):
        a=tau*i/10
        s.cable([(-.434,.099*cos(a),.299+.099*sin(a),.008),
                 (-.482,.099*cos(a+.10),.299+.099*sin(a+.10),.008)],ink,5)
    # Chiselled corner caps tie the jaws together above the windows.
    for i,j in [(0,1),(2,3),(4,5)]:
        cap=[]
        for r,h,t in [(.721,.043,.19),(.757,.069,.04),(.866,.047,-.10),
                      (.996,-.046,-.06),(1.025,-.087,.06),(1.018,-.141,.12)]:
            cap.append([crown(i,j,u,r,h+d) for u,d in [
                (t,-.040),(t,0),(1-t,0),(1-t,-.040)]])
        s.loft(cap,body,[alloy,bronze,bronze,alloy,body])
    # A collet below the apex carries the very tip of the glass.
    s.loft([[(x,y,z) for x,y in [(.37,-w),(.469,-w),(.51,-w*.49),
                                  (.51,w*.49),(.469,w),(.37,w)]]
            for z,w in [(.48,.081),(.527,.079),(.568,.051),(.578,.039)]],
           body,[ink,bronze,alloy])

def filter_portraits(model,view):
    # Only tint the two pieces of optical glass. Rendering the original mesh
    # preserves the copper, neutral reflections and the transparent silhouette.
    sockets=[material.node_tree.nodes["Principled BSDF"].inputs[name]
             for material in (meniscus,filter_index) for name in ("Base Color","Emission Color")]
    original=[tuple(socket.default_value) for socket in sockets]
    lens_emission=meniscus.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    previous_emission=lens_emission.default_value
    try:
        lens_emission.default_value=.28
        for mask in range(8):
            rgb=tuple(.82 if mask & bit else .009 for bit in (1,2,4))
            for socket in sockets:
                socket.default_value=(*rgb,1)
            render(f"filter-{mask}",view,model=model,resolution=(160,160),
                   transparent=True,folder=folder/"portraits")
    finally:
        lens_emission.default_value=previous_emission
        for socket,color in zip(sockets,original):
            socket.default_value=color

def spectral_switch(s):
    """Four-port sorter. Gold key on +X and white fins on both exits."""
    mount(s,True)
    gold=make_material("Control amber","amber",.39,.24,.68,shade=1)
    profile=[(.215,.273),(.266,.335),(.315,.331),(.348,.282),
             (.472,.214),(.517,.263),(.56,.292),(.624,.302),(.79,.277)]
    s.lathe([(0,0,z,r,r) for z,r in profile],ink,12,
            bands=[body,bronze,steel,ink,alloy,body,steel,body])
    for d in (0,2,4,6):
        key=d==2
        out=d in (0,6)
        axis="Y" if d%4==0 else "X"
        sign=1 if d<4 else -1
        finish=gold if key else porcelain if out else steel
        radius=.124 if key else .157 if out else .178
        depths=[(.12,.81),(.25,1.08),(.30,1.08),(.32,.94),(.364,.94),(.378,1.10),
                (.431,1.10),(.455,.94),(.455,.79),(.428,.73),(.392,.73),(.15,.55)]
        wall=[(sign*t,r*radius) for t,r in depths]
        mats=[body,steel,alloy,ink,finish,finish,finish,alloy,ink,steel,body,ink]
        sleeve(s,axis,(0,0,.78),wall,mats,10)
        sleeve(s,axis,(0,0,.78),[(.394*sign,.0),(.403*sign,.072),
               (.395*sign,radius*.76),(.372*sign,radius*.69)],[port_lens,port_lens,glass,ink],10)
        light_pipe(s,d,.305,.974 if d==4 else .95,.132,.068,.09)
        if key or out:
            # Raised inlaid arrow points towards the key or away from the core.
            a=d*pi/4
            def vane(k,z):
                pivot=.442 if key else .366
                pts=[(-.103,-.042),(0,.047),(.103,-.042),(.095,.024),(0,.11),(-.095,.024)]
                return [((pivot+k*v)*sin(a)+u*k*cos(a),(pivot+k*v)*cos(a)-u*k*sin(a),z)
                        for u,v in [(x,-y if key else y) for x,y in pts]]
            s.loft([vane(1.31,.951),vane(1.31,.994),vane(1.18,1.016)],finish,[ink,finish])
        if ultra:
            for t in (.248,.336):
                sleeve(s,axis,(0,0,.78),[(t*sign,radius*.89),(t*sign,radius*1.115),
                       ((t+.014)*sign,radius*1.115),((t+.019)*sign,radius*.89)],
                       [body,finish,alloy,ink],12)
    # A suspended kite-cut crystal sits inside the divided iris.
    sleeve(s,"Z",(0,0,0),[(.852,.193),(.924,.213),(.975,.203),(.994,.18),
           (.994,.147),(.961,.138),(.92,.138)],[body,steel,alloy,bronze,ink,steel,body],12)
    s.lathe([(0,0,z,r,r) for z,r in [(.897,.065),(1.003,.166),(1.036,.15),(1.113,.063)]],
            glass,4,bands=[violet,glass,glass])
    for a in [pi/4+i*pi/2 for i in range(4)]:
        def shoe(z,t,w,b):
            return [((t+u)*cos(a)-v*sin(a),(t+u)*sin(a)+v*cos(a),z)
                    for u,v in [(-w,-b),(w,-b*.7),(w,b*.7),(-w,b)]]
        s.loft([shoe(*p) for p in [(.275,.27,.078,.082),(.364,.282,.076,.084),
                (.489,.271,.05,.058),(.607,.262,.064,.071),(.666,.235,.073,.065),
                (.815,.20,.052,.054),(.906,.173,.042,.032)]],steel,
                [body,alloy,steel,bronze,steel,alloy])
        if ultra:
            sleeve(s,"Z",(.234*cos(a),.234*sin(a),0),[(.816,.034),(.84,.034),(.85,.022),
                   (.85,.012),(.839,.012)],[ink,alloy,steel,ink,ink],6)

builders={"spectralSwitch":spectral_switch,"laser":emitter,"target":receiver,
          "filter":filter_wheel,"mirror":reflector,"bender":lambda s:reflector(s,True),
          "splitter":splitter,"prism":prism}
from tools.blender.optical_specialties import add_specialties
from tools.blender.instrument_crests import fit
add_specialties(builders, mount, sleeve, section,
                (ink,body,steel,alloy,porcelain,bronze,glass,violet,port_lens), precision=ultra)
models=[]

def portrait(name,model):
    view=(-1.18,-1.45,1.23)
    if name=="spectralSwitch":view=(.72,-1.34,2.95)
    if name=="laser":view=(-1.3,1.48,1.0)
    if name=="logicGate":view=(-.43,-1.69,1.74)
    if name=="splitter":view=(-.28,-1.85,1.10)
    if name=="prism":view=(-.71,-1.53,1.73)
    if name=="filter":view=(-1.85,-.76,1.08)
    if name=="primaryLogicGate":view=(-.47,-1.81,1.47)
    if name=="multiFilter":view=(-.64,-1.25,2.1)
    if name=="twister":view=(-1.36,-.72,1.88)
    if name=="starburst":view=(-.35,-1.07,1.97)
    if name=="mirror":view=(-1.76,-.94,1.08)
    if name=="tangler":view=(-1.23,-.83,1.70)
    if name in ("teleporter","mobileTeleporter"):view=(-1.03,-1.23,1.85)
    # Strip lights for polished glass and metal at small icon sizes. Keep
    # the receiver and source on the original lighting setup.
    lights=[]
    if name not in ("laser","target"):
        aim=Vector((0,0,.74))
        for offset,power,tint,width,height in [
                ((-2.65,1.59,.48),126,(.58,.81,1),1.01,3.8),
                ((1.24,-1.74,2.52),104,(1,.86,.61),2.65,.53)]:
            # Keep the cartridge centre readable through the curved lens.
            # AgX rolls high white reflections into the other RGB channels.
            if name=="filter":power*=.12
            light=add_light("Strip","AREA",aim+Vector(offset),aim,power,tint)
            light.data.shape="RECTANGLE"
            light.data.size=width
            light.data.size_y=height
            lights.append(light)
    try:
        render(name,view,model=model,resolution=(160,160),transparent=True,folder=folder/"portraits")
        if name=="filter":filter_portraits(model,view)
    finally:
        for light in lights:
            bpy.data.objects.remove(light,do_unlink=True)

# Always save a complete editable bench. A named export only rewrites the
# GLBs and portraits requested after Blender's '--'.
requested=set(sys.argv[sys.argv.index("--")+1:]) if "--" in sys.argv else set()
requested.discard("ultra")
if requested-builders.keys():raise ValueError(f"Unknown bench models: {requested-builders.keys()}")
for name,build in builders.items():
    if ultra and (name=="wall" or (requested and name not in requested)):
        continue
    sculpture=Sculpture();build(sculpture)
    if name not in ("laser","target"):
        fit(sculpture,name,ultra,light_pipe,(ink,body,steel,alloy,porcelain,bronze,glass,violet,port_lens))
    if ultra and name=="occupiedSquare":
        # Countersunk fasteners at the ends of the four locking petals.
        for i in range(4):
            a=i*pi/2+pi/4
            sleeve(sculpture,"Z",(.412*cos(a),.412*sin(a),0),
                   [(.145,.044),(.166,.042),(.172,.033),(.172,.021),(.165,.017)],
                   [ink,steel,alloy,ink,ink],6)
    model=sculpture.object(name)
    # Chamfers are part of each profiled section. A second mesh-wide bevel
    # would collapse the fine engravings on the adjustment scales.
    finish_surface(model,reach=.18)
    if name=="target":
        # Pavilion facets return very different amounts of the internal
        # spectrum. Bake that contrast in linear light, independently of the
        # required RGB mask that the game sets on this same material.
        values=model.data.color_attributes["Baked cavity"].data
        light=Vector((-.71,-.34,.62)).normalized()
        for face in model.data.polygons:
            if model.data.materials[face.material_index]!=gem:continue
            depth=.13+.86*(.5+.5*face.normal.dot(light))**1.7
            for index in face.loop_indices:
                values[index].color=(depth,depth,depth,1)
    if not requested or name in requested:
        export_model(model,16000 if ultra else 5500,folder)
        if not ultra:
            portrait(name,model)
    model.hide_render=True
    models.append(model)
for i,model in enumerate(models):
    model.hide_render=False
    model.location.x=(i%6)*1.65;model.location.y=(i//6)*2
bpy.context.preferences.filepaths.save_version=0
if not ultra:
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/"optical-bench.blend"),compress=True)
