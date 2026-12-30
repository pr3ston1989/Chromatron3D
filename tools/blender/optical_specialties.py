"""Heads for the complete instrument bench. +Y is forward; Z=.78 is the optical axis."""
from functools import partial
from math import cos, pi, sin, tau
from tools.blender.style import make_material, plate
from tools.style import make_material as swatch


def add_specialties(builders, mount, sleeve, section, materials, *, precision=False):
    ink, body, steel, alloy, porcelain, copper, glass, violet, lens = materials
    phase = make_material("Phase well", "plum", .35, .14, .16)
    filament = make_material("Quartz filament", "lilac", .24, .20, .58, shade=1)
    trap = make_material("Absorber cells", "obsidian", .23, .36)
    silver = make_material("Twin silver", "titanium", .88, .10, shade=2)

    def iris(s, axis, xyz, radius, depth, outer, inner, sides=16):
        sleeve(s,axis,xyz,[(-depth,.79*radius),(-depth,radius*.91),(-depth*.65,radius),
              (depth*.63,radius),(depth,radius*.90),(depth,radius*.67),
              (depth*.62,radius*.61),(-depth*.60,radius*.61)],
              [steel,alloy,outer,outer,alloy,inner,inner,ink],sides)

    def sector(s, angle, sweep, profile, coat, trim, steps=6):
        """A turned and parted shoe. The section includes the edge chamfers."""
        rings=[]
        for i in range(steps+1):
            a=angle+sweep*(i/steps-.5)
            rings.append([(r*cos(a),r*sin(a),z) for r,z in profile])
        s.loft(rings,trim,[trim]+[coat]*(steps-2)+[trim])

    def rail(s, axis, path, coat, edge):
        # Mill an octagonal rail through (station, lateral offset, Z, width, depth).
        rings=[]
        for t,offset,z,w,h in path:
            profile=[(offset+x*w,z+y*h) for x,y in
                     [(-1,-.54),(-.67,-1),(.67,-1),(1,-.54),(1,.54),(.67,1),(-.67,1),(-1,.54)]]
            rings.append([(t,x,y) if axis=="X" else (x,t,y) for x,y in profile])
        s.loft(rings,steel,[edge]+[coat]*(len(path)-3)+[edge])

    def conduit(s):
        mount(s)
        for y in (-.31,.31):
            iris(s,"Y",(0,y,.78),.327,.09,porcelain,steel,8)
            for side in (-1,1):
                s.cable([(side*.21,y,.21,.067),(side*.27,y,.36,.078),(side*.23,y,.59,.053)],body,7)
        for i in range(4):
            a=pi*.25+i*pi/2
            s.cable([(.27*cos(a),y,.78+.27*sin(a),w) for y,w in
                     [(-.29,.042),(-.18,.034),(.18,.034),(.29,.042)]],copper,7)
        # A split ceramic spine ties the square entrance collars together.
        for sign in (-1,1):
            s.blade([(sign*x,y,z,w,h) for x,y,z,w,h in [
                (.21,-.29,.986,.055,.023),(.14,-.17,1.072,.071,.037),
                (.14,.16,1.072,.071,.037),(.21,.29,.986,.055,.023)]],porcelain,steel)
        # A fluted compression sleeve with an uninterrupted sight line.
        sleeve(s,"Y",(0,0,.78),[(-.243,.194),(-.23,.242),(-.17,.257),
               (-.13,.221),(.13,.221),(.17,.257),(.23,.242),(.243,.194)],
               [ink,steel,copper,body,copper,steel,ink,glass],16)
        for sign in (-1,1):
            rail(s,"Y",[(y,x*sign,z,.044,.058) for y,x,z in
                [(-.32,.28,.81),(-.19,.309,.82),(0,.311,.85),(.19,.309,.82),(.32,.28,.81)]],
                porcelain,copper)
        for y in (-.12,0,.12):
            sleeve(s,"Y",(0,y,.78),[(-.027,.212),(-.019,.235),(.014,.24),(.028,.216)],
                   [steel,alloy,steel,body],16)

    def bell(s):
        # Swept shoulder plates bracket a dark saddle. Its slope points from
        # the small throat to the expanding (+X) bell of the Doppler horn.
        for side in (-1,1):
            rings=[]
            for x,r,opening in [(-.334,.201,.55),(-.28,.224,.65),(-.15,.269,.84),
                                (.052,.329,.91),(.211,.377,.85),(.29,.397,.72)]:
                rings.append([(x,side*(r+d)*sin(a*opening),.78+(r+d)*cos(a*opening))
                              for a,d in [(.41,-.022),(.42,.002),(.52,.018),(.92,.018),
                                          (1,.004),(.96,-.019)]])
            s.loft(rings,steel,[copper,porcelain,porcelain,porcelain,alloy])
        rail(s,"X",[(x,0,h,w,.026) for x,h,w in [
            (-.34,.984,.067),(-.293,1.006,.082),(-.16,1.052,.114),
            (.087,1.134,.148),(.259,1.191,.125),(.298,1.201,.094)]],body,steel)
        # The arrow sits above the axis, leaving the full bore clear.
        arrow=[(-.257,-.042),(.049,-.042),(.049,-.106),(.239,0),
               (.049,.106),(.049,.042),(-.257,.042)]
        s.loft([[(x*f,y*f,1.133+.324*x*f+z) for x,y in arrow]
                for f,z in [(1,-.027),(1,0),(.88,.012)]],ink,[copper,porcelain])
        sleeve(s,"X",(0,0,.78),[(.343,.362),(.37,.374),(.393,.358),(.398,.289),
               (.388,.257),(.352,.244)], [copper,alloy,body,filament,steel,ink],20)
        # The fillets on the inside of the horn catch the exit colour.
        if precision:
            for i in range(12):
                a=tau*i/12
                s.cable([(x,r*cos(a),.78+r*sin(a),width)
                         for x,r,width in [(.356,.361,.010),(.39,.343,.014),(.394,.304,.008)]],alloy,6)

    def fork(s):
        # Raised fork above the mixing chamber, with two polished channels.
        # The common inlet is on -X, the paired output pupils face +/-Y.
        for side in (-1,1):
            trace=[(-.238,.016,1.087),(-.15,.041,1.123),(-.055,.084,1.14),
                   (.038,.153,1.127),(.092,.235,1.089),(.11,.324,1.024)]
            rail(s,"Y",[(side*y,x,z,w,.049) for (x,y,z),w in
                         zip(trace,[.062,.085,.087,.102,.107,.081])],body,copper)
            s.cable([(x,side*y,z+.05,.028) for x,y,z in trace],filament,8 if precision else 6)
            sleeve(s,"Y",(.11,side*.341,.78),[(side*d,r) for d,r in
                   [(-.034,.215),(.014,.238),(.043,.211),(.043,.175),(.031,.153),(-.03,.15)]],
                   [steel,porcelain,alloy,glass,body,ink],14)
            # A clevis under the output holds it clear of the base.
            rail(s,"Y",[(y*side,x,z,w,h) for x,y,z,w,h in [
                (.036,.136,.233,.145,.04),(.078,.239,.293,.123,.066),
                (.105,.305,.436,.079,.084),(.11,.311,.593,.064,.053)]],steel,alloy)
        sleeve(s,"X",(-.274,0,.78),[(-.052,.28),(-.042,.335),(-.015,.35),(.022,.31),
               (.015,.22),(-.031,.205)], [alloy,copper,steel,body,glass,ink],16)

    def vortex(s,mobile):
        # Concave optical well inside the annular stator. These three scrolls
        # are physically swept through the funnel, including the return lip.
        s.lathe([(0,0,z,r,r) for z,r in [(.509,.123),(.694,.211),(.824,.226),
                 (.858,.195),(.819,.154),(.741,.109),(.693,.053),(.68,.021)]],
                ink,36 if precision else 20,bands=[body,steel,phase,phase,phase,phase,phase])
        for i in range(3):
            rings=[]
            steps=21 if precision else 10
            for j in range(steps+1):
                t=j/steps
                a=tau*i/3+1.86*t
                r=.028+.172*t
                depth=.695+.169*t*t*(2.5-1.5*t)
                w=.055+.19*sin(pi*t)
                rings.append([(r*cos(a+b*w),r*sin(a+b*w),depth+h) for b,h in
                              [(-1,-.031),(-1,.003),(-.49,.018),(.93,.007),(.99,-.036)]])
            s.loft(rings,glass,[violet]+[filament]*(steps-2)+[alloy])
            a=tau*i/3+.39
            # A porcelain grip and a sunken handle distinguish a portable
            # relay even at board scale, while a fixed one has a flat iris.
            if mobile:
                sector(s,a,.45,[(.326,1.061),(.363,1.168),(.411,1.187),
                       (.445,1.106),(.421,1.056)],porcelain,copper,7)
                sector(s,a,.26,[(.351,1.135),(.37,1.183),(.395,1.191),
                       (.389,1.169)],ink,steel,5)
            else:
                sector(s,a,.94,[(.291,.874),(.309,.94),(.339,.954),(.376,.934),
                       (.373,.903),(.322,.89)],body,alloy,10 if precision else 8)
                sector(s,a,.73,[(.309,.939),(.314,.959),(.33,.965),(.338,.948)],
                       filament,copper,8)

        # A stepped metal register carries eight independent light pipes.
        # They face the eight half-rays on the board. Leave the bore open
        # so the spiral remains visible through the centre of the register.
        base=1.069 if mobile else 1.042
        levels=[(base-.104,.165),(base-.073,.332),(base,.277),(base,.161)]
        coats=[body,copper if mobile else steel,ink,alloy]
        if precision:
            levels=[(base-.139,.194),(base-.121,.272),(base-.075,.32),
                    (base-.041,.306),(base-.009,.275),(base,.269),
                    (base,.17),(base-.012,.16),(base-.088,.16)]
            coats=[ink,steel,copper if mobile else body,steel,alloy,ink,alloy,body,steel]
        sleeve(s,"Z",(0,0,0),levels,coats,16 if precision else 12)
        for i in range(8):
            a=i*tau/8
            rows=[(.169,-.018),(.175,.021),(.233,.064),(.27,.037),(.285,-.029)]
            if precision:
                rows=[(.172,-.021),(.169,.012),(.185,.034),(.224,.067),
                      (.245,.061),(.267,.043),(.282,.016),(.28,-.028)]
            sections=[]
            steps=6 if precision else 2
            for j in range(steps+1):
                u=2*j/steps-1
                sections.append([(r*cos(a+.267*u),r*sin(a+.267*u),
                                  base+h-.008*u*u) for r,h in rows])
            s.loft(sections,alloy,[lens]*steps)
            if precision:
                # A cut radial rib separates each adjacent pair of lenses.
                sector(s,a+tau/16,.111,[(.172,base-.009),(.194,base+.048),
                       (.248,base+.078),(.285,base+.054),(.308,base-.062)],
                       copper if mobile else steel,alloy,4)

    def waveguide(s,kind):
        mount(s)
        if kind=="doppler":
            for x,r,material in [(-.31,.18,alloy),(-.09,.25,copper),(.15,.32,violet),(.32,.39,body)]:
                iris(s,"X",(x,0,.78),r,.046,material,glass,12)
                s.cable([(x,0,.22,.06),(x,0,.80-r,.052)],steel,8)
            for side in (-1,1):
                s.cable([(-.34,side*.10,.68,.027),(-.17,side*.19,.60,.030),
                         (.12,side*.23,.53,.032),(.30,side*.218,.47,.024)],porcelain,7)
            # A tapered, open horn. Three helical conductors widen towards
            # the large collar and identify the wavelength shift direction.
            for i in range(3):
                points=[]
                for j in range(18):
                    u=j/17
                    a=i*tau/3+u*2.85
                    r=.176+.204*u
                    points.append((-.31+.63*u,r*cos(a),.78+r*sin(a),.023+.008*u))
                s.cable(points,copper if i else porcelain,7)
            for x,r in [(-.19,.136),(.026,.178),(.238,.227)]:
                sleeve(s,"X",(x,0,.78),[(-.08,r*.69),(-.08,r),(.07,r*1.16),(.07,r*.86)],
                       [alloy,glass,steel,body],12)
            bell(s)
        elif kind=="tangler":
            iris(s,"X",(-.19,0,.78),.32,.073,violet,glass,10)
            for y in (-.26,.26):
                iris(s,"Y",(.11,y,.78),.226,.072,copper,glass,10)
                s.cable([(.08,y*.80,.21,.074),(.11,y,.57,.052)],body,8)
            s.cable([(-.19,0,.22,.064),(-.19,0,.50,.060)],alloy,8)
            for side in (-1,1):
                s.blade([(-.17,side*.15,1.04,.040,.024),(-.04,side*.21,.987,.057,.037),
                         (.11,side*.26,.956,.038,.027)],porcelain,copper)
                rail(s,"Y",[(side*y,x,z,w,.043) for x,y,z,w in
                     [(-.15,.082,1.071,.053),(-.105,.18,1.123,.067),
                      (.066,.26,1.073,.052),(.145,.318,.966,.047)]],copper,alloy)
            # The input and paired outlets share one faceted mixing chamber.
            s.lathe([(0,0,z,r,r) for z,r in [(.21,.149),(.311,.214),(.416,.161),
                     (.569,.12),(.63,.196),(.79,.231),(.934,.176),(1.016,.083)]],
                    body,10,bands=[steel,alloy,body,copper,glass,glass,violet])
            iris(s,"Z",(0,0,.946),.172,.046,steel,copper,12)
            fork(s)
        else:
            mobile=kind=="mobileTeleporter"
            iris(s,"Z",(0,0,.79),.42,.073,copper if mobile else alloy,violet,12)
            for i in range(3):
                a=i*tau/3
                s.blade([(r*cos(a+tw),r*sin(a+tw),z,w,h) for r,tw,z,w,h in [
                    (.38,.0,.21,.062,.04),(.42,.14,.39,.079,.055),
                    (.34,.34,.65,.050,.047),(.35,.39,.80,.039,.032)]],body,alloy)
                if mobile:
                    s.cable([(.32*cos(a),.32*sin(a),.13,.057),(.48*cos(a),.48*sin(a),.09,.058)],copper,6)
                # Raised pole shoes straddle the horizontal field coil.
                s.blade([(r*cos(a+t),r*sin(a+t),z,w,h) for r,t,z,w,h in [
                    (.404,0,.742,.048,.029),(.438,.135,.813,.056,.038),
                    (.411,.28,.874,.04,.024)]],porcelain,steel)
            if not mobile:
                iris(s,"Z",(0,0,.37),.26,.045,body,violet,10)
            else:
                # The moving coil sits below the well, away from the aperture.
                iris(s,"Z",(0,0,.51),.31,.042,copper,glass,12)
            # Stators around a deep conical well. The traveller has three
            # rising counterweights, the fixed model a horizontal flywheel.
            s.lathe([(0,0,z,r,r) for z,r in [(.20,.20),(.29,.284),(.355,.283),
                     (.411,.218),(.442,.187),(.455,.128),(.398,.061)]],
                    ink,18,bands=[body,steel,copper,alloy,violet,glass])
            for i in range(3):
                a=i*tau/3+.39
                sector(s,a,1.64,[(.321,.711),(.395,.696),(.45,.754),(.462,.819),
                    (.436,.905),(.361,.922),(.331,.865)],copper if mobile else body,alloy,8)
                sector(s,a,1.04,[(.368,.913),(.398,.94),(.426,.928),(.436,.89)],
                       porcelain if mobile else alloy,steel)
                if mobile:
                    sector(s,a,.37,[(.317,.852),(.462,.822),(.468,1.02),
                           (.399,1.169),(.348,1.12)],body,copper,4)
                else:
                    sector(s,a,1.12,[(.255,.737),(.282,.855),(.267,.884),
                           (.231,.854),(.227,.782)],glass,violet)
            vortex(s,mobile)

    def objective(s,a,reach,radius,hood,*,indicator=False):
        """A radial lens and an open, turned bezel. Distance is to the
        centre of the exposed glass, measured along the actual ray."""
        n=16 if precision else 8
        def ring(d,r):
            return [((reach+d*radius)*cos(a)-radius*r*sin(u*tau/n)*sin(a),
                     (reach+d*radius)*sin(a)+radius*r*sin(u*tau/n)*cos(a),
                     .78+radius*r*cos(u*tau/n)) for u in range(n)]
        profile=[(-1.35,.67),(-1.13,1),(-.85,1),(-.73,.90),(-.37,.90),
                 (-.31,1.04),(-.13,1.04),(.08,.86),(.08,.73),(-.19,.67),(-1.35,.59)]
        bands=[steel,hood,alloy,body,copper,hood,alloy,ink,steel,ink,body]
        start=len(s.vertices)
        for d,r in profile:
            s.vertices.extend(ring(d,r))
        for j,mat in enumerate(bands):
            lo=start+n*j
            hi=start+n*((j+1)%len(profile))
            for u in range(n):
                v=(u+1)%n
                s.face((lo+u,lo+v,hi+v,hi+u),mat)
        s.loft([ring(-1.04,.62),ring(-.19,.72),ring(-.043,.49),ring(0,.29)],
               ink,[body,lens,lens])
        if indicator:
            x,y=(reach-.34*radius)*cos(a),(reach-.34*radius)*sin(a)
            s.lathe([(x,y,.78+radius*h,r,r) for h,r in [
                (.75,.065),(.98,.088),(1.24,.086),(1.43,.08),(1.51,.068),(1.58,.051)]],
                body,12 if precision else 8,bands=[body,steel,copper,alloy,lens])

    def selector(s):
        # Eight labelled sockets in four opposed pairs. From +Y clockwise
        # the axes transmit B, G, R and all channels, exactly as in trace().
        mount(s,True)
        tints=[swatch("Pass "+channel,channel,.16,.17,.42,tones={channel:{0:colour}})
               for channel,colour in zip("BGRW",["306AFF","29FA23","FF252F","FFFFFF"])]
        s.lathe([(0,0,z,r,r) for z,r in [(.21,.158),(.323,.254),(.438,.192),(.499,.307),
            (.561,.39),(.612,.368),(.711,.302),(.868,.296),(.924,.22)]],
            body,16,bands=[alloy,steel,copper,steel,alloy,body,body,ink])
        for i in range(8):
            a=pi*.5-i*pi/4
            objective(s,a,.503,.133,steel)
            sector(s,a,.703,[(.154,.859),(.388,.852),(.438,.913),(.442,.973),
                   (.392,1.015),(.192,1.052)],body,copper,6)
            # Raised dichroic wedges. Each radial section folds over the
            # perimeter so the pass band is also legible at grazing angles.
            sector(s,a,.60,[(.165,1.028),(.424,.941),(.461,.996),(.459,1.077),
                   (.392,1.128),(.225,1.166),(.174,1.147)],
                   tints[i%4],ink,12 if precision else 7)
            sector(s,a,.46,[(.408,1.103),(.432,1.085),(.433,1.106),(.417,1.119)],
                   alloy,steel,6 if precision else 3)
        sleeve(s,"Z",(0,0,1.014),[(-.186,.16),(-.036,.203),(.047,.177),(.07,.139),
               (.064,.079),(-.095,.079)],[ink,steel,alloy,copper,body,ink],12)
        s.lathe([(0,0,z,r,r) for z,r in [(.956,.094),(1.095,.072),(1.122,.048)]],
                steel,8,bands=[body,alloy])

    def radial(s,kind):
        mount(s,True)
        count,curve={"starburst":(8,0),"twister":(3,1.03),"quadBender":(4,-.56),
                     "complementor":(4,0)}[kind]
        s.lathe([(0,0,z,r,r) for z,r in [(.20,.19),(.27,.272),(.33,.22),(.66,.14),(.77,.24),(.87,.19)]],
                ink,8,bands=[steel,alloy,body,steel,violet if kind=="complementor" else glass])
        for i in range(count):
            a=i*tau/count
            if kind in ("starburst","complementor"):
                star=kind=="starburst"
                reach=.528 if star and i%2==0 else .466
                objective(s,a,reach,.114 if star else .148,
                          porcelain if star else (violet if i%2 else copper),indicator=not star)
                # Individual feed pipes meet the central barrel. The raised
                # keels make the four long spokes obvious in the overhead view.
                s.cable([(r*cos(a),r*sin(a),.78,w) for r,w in [
                    (.128,.104),(.237,.098),(.291,.078),(reach-.088,.078)]],steel,8)
                if star:
                    s.blade([(r*cos(a),r*sin(a),h,w,.028) for r,h,w in [
                        (.119,1.04,.025),(.237,.961,.068),(.317,.905,.053),
                        (reach-.048,.875,.016)]],copper if i%2 else porcelain,alloy)
                else:
                    for side in (-1,1):
                        s.cable([(r*cos(a)-side*w*sin(a),r*sin(a)+side*w*cos(a),h,.025)
                                 for r,w,h in [(.128,.067,.972),(.264,.085,.936),(.374,.102,.858)]],
                                copper,6)
            else:
                path=[(.16,.0,.32,.074,.040),(.32,.22,.46,.089,.069),
                      (.39,.66,.67,.092,.070),(.39,1,.89,.067,.049),(.32,1.2,.97,.033,.028)]
                coat=steel if kind=="twister" else glass
                s.blade([(r*cos(a+curve*t),r*sin(a+curve*t),z,w,h) for r,t,z,w,h in path],coat,copper)
                # Continuous swept vanes and an inset spine. The three
                # blades of a twister curl opposite the four of a bender.
                vanes=[]
                steps=20 if precision else 10
                for j in range(steps):
                    t=j/(steps-1)
                    theta=a+curve*t*1.33
                    r=.223+.236*sin(t*2.42)
                    z=.31+.802*t
                    w=.064+.04*sin(t*pi)
                    vanes.append([((r+d)*cos(theta)-q*w*sin(theta),
                                   (r+d)*sin(theta)+q*w*cos(theta),z+h)
                                  for d,q,h in [(-.08,-1,0),(.013,-1,-.021),
                                   (.047,-.56,.006),(.042,.78,.024),(-.011,1,.031),(-.093,.61,.006)]])
                s.loft(vanes,body,[[steel,body,body,copper,coat,coat,coat,alloy,porcelain][j*9//(steps-1)]
                                   for j in range(steps-1)])
                s.cable([(*ring[2],.021) for ring in vanes],copper,6)
                # Inset blades follow the original scroll. The triangular
                # tips point along the turn, clear of the horizontal beam.
                s.blade([(r*cos(a+curve*k),r*sin(a+curve*k),z,w,.047) for r,k,z,w in [
                    (.437,1.03,.916,.055),(.414,1.22,1.069,.093),(.361,1.42,1.142,.092),
                    (.297,1.71,1.165,.063),(.284,1.91,1.137,.012)]],
                    porcelain if kind=="twister" else silver,body)
                if precision:
                    s.cable([(*ring[4],.011) for ring in vanes],alloy,6)
            sector(s,a,tau/count*.79,[(.16,.258),(.261,.237),(.305,.288),
                   (.253,.393),(.212,.409)],body,copper,4)
        if kind=="complementor":
            iris(s,"Z",(0,0,.92),.178,.04,violet,alloy,8)
            for i in (0,1):
                sector(s,i*pi,2.88,[(.119,.94),(.203,.903),(.23,.983),
                       (.182,1.091),(.124,1.105)],violet if i else porcelain,copper,9)
            # Opposed enamel halves distinguish the complementor from
            # the eight-port distributor without imitating an active RGB cue.
            for i,coat in enumerate([porcelain,body]):
                sector(s,i*pi,pi-.09,[(.069,1.06),(.212,1.025),(.236,1.083),
                       (.215,1.132),(.078,1.132)],coat,alloy,12 if precision else 7)
            s.lathe([(0,0,z,r,r) for z,r in [(1.04,.058),(1.133,.075),(1.151,.048)]],
                    ink,12,bands=[copper,glass])
        else:
            # Each free-standing head shows its own section from overhead.
            sides={"starburst":8,"twister":3,"quadBender":4}[kind]
            s.lathe([(0,0,z,r,r) for z,r in [(.852,.154),(.889,.17),(.918,.131),(.926,.091)]],
                    ink,sides,bands=[steel,porcelain,alloy],phase=pi/sides)
            s.lathe([(0,0,z,r,r) for z,r in [(.91,.093),(.952,.147),(1.034,.137),(1.09,.064)]],
                    ink,sides,bands=[copper,glass,alloy],phase=pi/sides)

    def gate(s,primary):
        mount(s)
        for sign in (-1,1):
            path=[(sign*.30,-.32,.78,.104),(sign*.23,-.22,.78,.13),
                  (sign*.136,-.09,.77,.12),(0,.06,.78,.123)]
            s.cable(path,steel if sign>0 else copper,10)
            s.cable([(sign*.25,-.18,.22,.08),(sign*.23,-.21,.63,.064)],body,7)
        objective(s,pi/2,.511,.184,porcelain,indicator=True)
        for sign in (-1,1):
            objective(s,-pi/2+sign*pi/4,.528,.147,copper,indicator=True)
            # Forked insulated bus bars converge on the output throat.
            rail(s,"Y",[(y,sign*x,z,w,h) for y,x,z,w,h in [
                (-.346,.284,.902,.074,.044),(-.288,.265,.951,.096,.073),
                (-.161,.195,.976,.083,.074),(.051,.078,.953,.064,.045),
                (.264,.054,.966,.043,.039)]],porcelain if primary else body,copper)
            # A matching pair of rails meets at the top of the output barrel.
            rail(s,"Y",[(y,sign*x,z,w,h) for x,y,z,w,h in [
                (.317,-.326,.899,.027,.018),(.254,-.241,1.014,.042,.022),
                (.193,-.127,1.043,.045,.027),(.063,.114,1.015,.041,.025),
                (.035,.312,.964,.022,.018)]],copper,alloy)
        s.cable([(0,.028,.78,.139),(0,.184,.78,.153),(0,.32,.78,.133)],steel,12)
        s.lathe([(0,.017,z,r,r) for z,r in [(.31,.114),(.57,.17),(.76,.217),(.94,.190),(1.07,.084)]],
                body,3 if primary else 6,bands=[steel,body,violet if primary else glass,alloy],phase=pi/6)
        if primary:
            plate(s,[(.18,.128,.057,.889),(.257,.125,.061,.987),(.239,.114,.044,1.018)],
                  body,[steel,copper])
            for i,coat in enumerate((copper,glass,violet)):
                x=(i-1)*.153
                plate(s,[(.065,.087,.024,.992),(.064,.102,.018,1.067),
                         (.056,.092,.026,1.196),(.049,.073,.018,1.237)],
                      body,[alloy,coat,coat],center=(x,0))
        else:
            iris(s,"Z",(0,.017,1.008),.186,.066,copper,glass,8)
            s.lathe([(0,.017,z,r,r) for z,r in [(1.025,.105),(1.089,.101),(1.118,.062)]],
                    body,8,bands=[glass,glass])

    def dual(s):
        mount(s)
        face=[(-.39,-.11),(-.26,-.23),(.27,-.23),(.40,-.09),(.40,.12),(.26,.23),(-.26,.23),(-.39,.11)]
        for sign in (-1,1):
            section(s,face,[(sign*.043,.81),(sign*.096,1),(sign*.13,.92),(sign*.135,.85)],
                    "X",.78,[body,copper,silver])
            # Opposed silver faces share a central spine. The two exposed
            # strips are also visible through the top-down camera.
            rail(s,"Y",[(t,sign*x,z,w,h) for t,x,z,w,h in [
                (-.305,.118,.886,.043,.039),(-.231,.154,.987,.049,.044),
                (-.169,.151,1.032,.063,.029),(.169,.151,1.032,.063,.029),
                (.231,.154,.987,.049,.044),(.305,.118,.886,.043,.039)]],silver,alloy)
        rail(s,"Y",[(t,0,z,w,h) for t,z,w,h in [
            (-.341,.86,.036,.058),(-.24,1.047,.042,.068),(-.151,1.071,.041,.067),
            (.151,1.071,.041,.067),(.24,1.047,.042,.068),(.341,.86,.036,.058)]],body,copper)
        for y in (-.30,.30):
            s.cable([(0,y*.60,.22,.065),(0,y,.43,.080),(0,y,.74,.049)],steel,8)
        for sign in (-1,1):
            s.cable([(sign*.136,-.26,.968,.021),(sign*.144,.18,.983,.025),
                     (sign*.13,.33,.918,.019)],porcelain,7)
            rail(s,"Y",[(t,sign*x,z,w,h) for t,x,z,w,h in [
                (-.34,.061,.9,.047,.049),(-.25,.094,1.015,.064,.052),
                (.25,.094,1.015,.064,.052),(.34,.061,.9,.047,.049)]],porcelain,copper)
            sleeve(s,"Y",(0,sign*.358,.78),[(sign*d,r) for d,r in
                   [(-.054,.129),(.025,.132),(.059,.094),(.061,.053),(-.02,.049)]],
                   [body,alloy,copper,ink,steel],14)
            rail(s,"X",[(sign*x,0,z,w,h) for x,z,w,h in [
                 (.056,.238,.276,.049),(.108,.29,.244,.064),(.139,.49,.222,.056),
                 (.128,.586,.26,.042)]],body,steel)

    def tile(s,wall):
        plate(s,[(.43,.43,.13,0),(.52,.52,.135,.055),(.50,.50,.14,.105)],ink,[body,steel])
        if wall:
            # Low ceramic light trap. The sides of neighbouring tiles
            # read as one run of armour, with a reveal between cartridges.
            # The glass stays on the measured r=.392, z=.78 beam circle.
            plate(s,[(.45,.45,.16,.098),(.531,.531,.146,.142),
                     (.541,.541,.134,.198),(.52,.52,.148,.234),
                     (.515,.515,.156,.453),(.535,.535,.14,.504),
                     (.535,.535,.14,.535),(.497,.497,.151,.588)],
                  ink,[body,steel,ink,body,body,steel,body])
            plate(s,[(.48,.48,.15,.565),(.482,.482,.15,.586),
                     (.443,.443,.169,.619)],ink,[ink,steel])
            for i in range(4):
                a=i*pi/2
                c,d=cos(a),sin(a)
                # Recessed, louvred heat vents, interrupted at the corners
                # by wrap-around cleats. No bright seams on adjacent faces.
                def panel(path,profile,coat,bands):
                    s.loft([[(c*(r+v)-d*w*t,d*(r+v)+c*w*t,z+h)
                             for v,t,h in profile] for r,w,z in path],coat,bands)
                channel=[(-.025,-1,0),(.01,-.92,0),(.023,-.81,0),
                         (.023,.81,0),(.01,.92,0),(-.025,1,0)]
                panel([(.516,.343,.212),(.526,.351,.257),
                       (.526,.351,.431),(.512,.324,.485)],channel,body,[steel,ink,body])
                for h in (.287,.366):
                    panel([(.538,.291,h),(.552,.305,h+.024),(.549,.286,h+.043)],
                          channel,body,[body,steel])
                corner=a+pi/4
                sector(s,corner,.244,[(.513,.121),(.594,.156),(.651,.241),
                       (.655,.46),(.643,.54),(.567,.612),(.504,.618),(.479,.557)],
                       body,ink,3)
                sector(s,corner,.154,[(.635,.495),(.665,.51),(.658,.541),
                       (.58,.617),(.545,.615)],alloy,body,3)
            # Quiet graphite crown. Separate the eight receiving facets
            # with opaque blades. The lit facet folds onto the upper lip
            # so impacts stay legible in the orthogonal camera.
            s.lathe([(0,0,z,r,r) for z,r in [(.586,.399),(.625,.448),
                     (.677,.419),(.748,.378),(.824,.372),(.867,.325)]],
                    ink,8,bands=[body,ink,ink,ink,ink],phase=pi/8)
            for i in range(8):
                a=i*pi/4
                sector(s,a,.694,[(.338,.63),(.457,.664),(.447,.715),
                       (.392,.78),(.42,.823),(.367,.879),(.257,.879),
                       (.241,.833),(.34,.785)],trap,ink,4)
                sector(s,a+pi/8,.153,[(.38,.599),(.471,.641),
                       (.446,.837),(.371,.892),(.24,.892),(.233,.851),
                       (.365,.791)],body,ink,3)
            # A broad recessed X made from four opposing milled keys.
            # Unlike a crystal or a portal there is no luminous centre.
            s.lathe([(0,0,z,r,r) for z,r in [(.833,.321),(.876,.292),
                     (.886,.275),(.89,.253)]],ink,8,bands=[body,steel,ink],phase=pi/8)
            for i in range(4):
                c,d=cos(i*pi/2),sin(i*pi/2)
                key=[]
                for z,tip,edge,gap in [(.887,.043,.221,.038),
                                      (.915,.05,.22,.043),(.939,.079,.197,.058)]:
                    points=[(tip,-.009),(.145,gap-.145),(edge,gap-.145),
                            (edge,.145-gap),(.145,.145-gap),(tip,.009)]
                    key.append([(c*x-d*y,d*x+c*y,z) for x,y in points])
                s.loft(key,steel,[ink,body])
        else:
            for x in (-.235,.235):
                for y in (-.235,.235):
                    plate(s,[(.16,.13,.056,.106),(.144,.112,.048,.147)],steel,[body],center=(x,y))
            s.lathe([(0,0,z,r,r) for z,r in [(.106,.177),(.122,.192),(.146,.157),(.152,.116)]],
                    ink,8,bands=[steel,copper,ink])
            plate(s,[(.066,.028,.014,.151),(.057,.022,.011,.16)],steel,[alloy])
            for i in range(4):
                a=i*pi/2+.785398
                sector(s,a,1.14,[(.186,.152),(.209,.187),(.308,.187),
                       (.33,.163),(.344,.117),(.196,.114)],copper,alloy,5)
                sector(s,a,.83,[(.373,.131),(.392,.162),(.442,.163),
                       (.471,.127),(.462,.097)],body,steel,4)

    builders["conduit"]=conduit
    for kind in ("teleporter","mobileTeleporter","doppler","tangler"):
        builders[kind]=partial(waveguide,kind=kind)
    builders["multiFilter"]=selector
    for kind in ("complementor","twister","quadBender","starburst"):
        builders[kind]=partial(radial,kind=kind)
    builders.update(logicGate=partial(gate,primary=False),primaryLogicGate=partial(gate,primary=True),
                    dualReflector=dual,wall=partial(tile,wall=True),occupiedSquare=partial(tile,wall=False))
