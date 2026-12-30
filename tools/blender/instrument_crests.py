"""Machined crowns for the optical bench. All coordinates in metres.

These are part of the production meshes, including their cavity bake and
inventory portraits. They do not change the apertures at z=.78. A window
may only sit above the physical channel whose light it samples.
"""
from math import cos, sin, pi, tau


def fit(s, kind, fine, pipe, finishes):
    dark, body, steel, silver, ceramic, copper, glass, violet, lens = finishes
    sides = (-1, 1)

    def channel(port, height, slope, span):
        """A sloping, faceted glass rail in a two-piece milled shoe.

        The live lens stays within its own angular sector at every
        station. Its seat steps down, leaving a continuous dark gasket.
        """
        a=port*pi/4
        def rail(profile, transverse, metal, coats):
            rings=[]
            for t,w,z in profile:
                r=.138+t*span
                h=height+slope*(r-.138)+z
                rings.append([(r*sin(a)+v*w*cos(a),r*cos(a)-v*w*sin(a),h+dz)
                              for v,dz in transverse])
            s.loft(rings,metal,coats)

        shoe=[(-.83,-.102),(-1,-.078),(-1,-.017),(-.74,0),
              (.74,0),(1,-.017),(1,-.078),(.83,-.102)]
        rail([(-.09,.043,-.021),(.06,.069,.009),(.56,.096,.014),
              (.93,.108,.008),(1,.084,-.014)],shoe,steel,[silver,body,body,copper])
        rail([(.02,.036,.014),(.34,.064,.021),(.88,.078,.018),(.965,.061,.009)],
             [(-1,-.026),(-1,0),(1,0),(1,-.026)],steel,[dark]*3)
        rail([(.05,.022,.021),(.19,.035,.038),(.57,.050,.041),
              (.81,.055,.039),(.94,.038,.016)],
             [(-1,-.04),(-1,-.013),(-.69,0),(.69,0),(1,-.013),(1,-.04)],
             silver,[lens]*4)
        if fine:
            for k in sides:
                rail([(.08,.069,.009),(.49,.089,.015),(.78,.099,.012),(.96,.091,-.003)],
                     [(k*v,d) for v,d in [(.72,-.028),(.76,.005),(.88,.01),
                                            (1,.003),(1,-.028)]],steel,[silver,copper,silver])
                for i in (.49,.65,.81):
                    r=.138+span*i
                    v=k*(.067+i*.026)
                    z=height+slope*(r-.138)+.025
                    s.lathe([(r*sin(a)+v*cos(a),r*cos(a)-v*sin(a),z+dz,w,w)
                             for dz,w in [(-.016,.013),(.001,.013),(.006,.009),(.004,.006)]],
                            dark,6,bands=[steel,silver,dark])

    def runner(knots, coat, bevel, depth=.076):
        """Swept inset strap. Each station describes centre, top and half width."""
        sections = []
        for i, (x, y, z, width) in enumerate(knots):
            a, b = knots[max(i-1, 0)], knots[min(i+1, len(knots)-1)]
            nx, ny = a[1]-b[1], b[0]-a[0]
            length = (nx*nx+ny*ny)**.5
            sections.append([(x+nx*u*width/length, y+ny*u*width/length, z+h*depth)
                             for u, h in [(-1,-1), (-1,-.28), (-.62,0),
                                          (.62,0), (1,-.28), (1,-1)]])
        s.loft(sections, bevel, [coat]*(len(sections)-1))
        # One bright rail either side of the enamel. Keep the end faces closed.
        for i in range(len(knots)-1):
            for j in (1, 3):
                s.finishes[-1-6*(i+1)+j] = s.palette.index(bevel)

    def scroll(angle, sweep, rows, coat, bevel, depth=.078):
        path = []
        for t, r, h, width in rows:
            a = angle+sweep*t
            path.append((r*cos(a), r*sin(a), h, width))
        runner(path, coat, bevel, depth)

    def boss(x, y, height, size, coat, n=8):
        s.lathe([(x,y,height+dz,r*size,r*size) for dz,r in
                 [(-.095,.91),(-.038,1),(-.013,.88),(0,.68),(-.014,.56)]],
                dark, n*2 if fine else n, bands=[body,copper,silver,coat], phase=pi/n)
        # Recessed insert in a separate metal surround.
        s.finishes[-1] = s.palette.index(coat)

    if kind == 'mirror':
        # A long straight dorsal rib on the opaque side. The three
        # direction windows and the reflected scene remain unobstructed.
        runner([(.09,y,z,w) for y,z,w in [
            (-.387,1.103,.026),(-.288,1.236,.069),(-.192,1.288,.081),
            (.192,1.288,.081),(.288,1.236,.069),(.387,1.103,.026)]], body,silver,.115)
        runner([(.087,y,z,w) for y,z,w in [
            (-.28,1.24,.018),(-.206,1.307,.043),(.206,1.307,.043),
            (.28,1.24,.018)]], ceramic,copper,.042)
        # A broad enamel arrowhead marks the silver (-X) face from above.
        # The stepped tails are keyed into the spine behind the port lenses.
        for k in sides:
            runner([(.153,.155*k,1.313,.018),(.081,.106*k,1.326,.034),
                    (-.019,.044*k,1.314,.034),(-.057,0,1.297,.021)],
                   copper,dark,.061)
            runner([(.089,k*.206,1.302,.039),(.12,k*.291,1.248,.053),
                    (.142,k*.349,1.143,.053),(.12,k*.397,.983,.024)],
                   steel,silver,.092)
        # Twin ceramic outriggers flank the central chevron. Undercut
        # heels leave a dark notch at both ends of the straight blade.
        for k in sides:
            runner([(.154,k*y,z,w) for y,z,w in [
                (.137,1.212,.032),(.194,1.277,.066),(.312,1.311,.068),
                (.435,1.268,.079),(.469,1.137,.061),(.431,.995,.038)]],
                body,silver,.138)
            runner([(.154,k*y,z,w) for y,z,w in [
                (.17,1.27,.018),(.222,1.314,.042),(.304,1.338,.047),
                (.418,1.298,.04),(.454,1.23,.019)]],ceramic,copper,.053)
            if fine:
                boss(.157,k*.321,1.349,.037,dark,6)
                runner([(.191,k*y,z,w) for y,z,w in [
                    (.159,1.242,.011),(.313,1.301,.014),
                    (.422,1.268,.015),(.473,1.122,.013)]],silver,body,.036)
    elif kind == 'bender':
        # Mantle follows the parabola with two high, widely spaced horns.
        for k in sides:
            runner([(.047,k*.015,1.008,.026),(.082,k*.175,1.065,.071),
                    (.084,k*.309,1.167,.077),(.104,k*.411,1.294,.043),
                    (.094,k*.468,1.344,.013)],copper,silver,.106)
            runner([(.083,k*.206,1.095,.028),(.076,k*.312,1.203,.045),
                    (.101,k*.424,1.307,.023)],ceramic,body,.054)
            # Scalloped cheeks tie both ends of the curved blade to the
            # swivel. Leave the concave side and the sight line open.
            runner([(.083,k*.324,1.155,.054),(.194,k*.323,1.089,.061),
                    (.253,k*.276,.986,.047),(.243,k*.198,.951,.021)],body,copper,.095)
            runner([(.122,k*.331,1.151,.019),(.196,k*.326,1.104,.032),
                    (.241,k*.287,1.017,.017)],glass,silver,.053)
        runner([(.118,y,z,w) for y,z,w in [
            (-.315,1.16,.031),(-.176,1.088,.053),(0,1.046,.061),
            (.176,1.088,.053),(.315,1.16,.031)]],steel,body,.086)
        boss(.119,0,1.104,.076,glass)
        # The two ends of the parabolic spring roll forward across the
        # width of the blade. Keep the notch in the centre deep and open.
        for k in sides:
            runner([(x,k*y,z,w) for x,y,z,w in [
                (.151,.241,1.069,.036),(.157,.33,1.204,.069),
                (.102,.419,1.316,.065),(.004,.541,1.365,.046),
                (-.146,.532,1.341,.049),(-.261,.489,1.253,.019)]],copper,body,.135)
            runner([(x,k*y,z,w) for x,y,z,w in [
                (.145,.307,1.217,.019),(.086,.435,1.351,.044),
                (.002,.541,1.393,.033),(-.14,.53,1.375,.031),
                (-.206,.509,1.321,.014)]],ceramic,silver,.048)
            if fine:
                runner([(x,k*y,z,w) for x,y,z,w in [
                    (.166,.251,1.058,.01),(.208,.326,1.198,.016),
                    (.157,.435,1.296,.014),(.056,.514,1.334,.011)]],dark,copper,.051)
                boss(.127,k*.366,1.299,.041,steel,6)
    elif kind == 'dualReflector':
        # Two long, parallel skates with a dark slot between them.
        for k in sides:
            runner([(k*x,y,z,w) for x,y,z,w in [
                (.08,-.34,.997,.025),(.138,-.25,1.108,.06),(.153,-.164,1.161,.076),
                (.153,.164,1.161,.076),(.138,.25,1.108,.06),(.08,.34,.997,.025)]],
                   ceramic,copper,.112)
            runner([(k*.153,y,1.17,w) for y,w in [(-.188,.009),(0,.03),(.188,.009)]],
                   glass,silver,.04)
        # Recessed central rack with opposing arrows above the two silver
        # leaves. Leave the working faces below it entirely clear.
        for k in sides:
            for d in sides:
                runner([(d*.015,k*.044,1.15,.016),(d*.067,k*.127,1.208,.028),
                        (d*.204,k*.148,1.175,.012)],steel,silver,.085)
            boss(0,k*.251,1.13,.061,body,6)
        runner([(0,y,1.164,w) for y,w in [(-.236,.015),(-.116,.047),(.116,.047),(.236,.015)]],
               body,copper,.116)
        # Equal polished wings on the two working faces. The intervening
        # blue saddle continues down into both of the hinge pins.
        for k in sides:
            for d in sides:
                runner([(k*x,d*y,z,w) for x,y,z,w in [
                    (.244,.011,1.187,.014),(.159,.068,1.215,.024),
                    (.074,.121,1.205,.029),(.037,.184,1.165,.013)]],
                    ceramic,steel,.091)
            runner([(0,k*y,z,w) for y,z,w in [
                (.184,1.134,.034),(.296,1.059,.063),(.367,.946,.059),
                (.414,.901,.035)]],body,copper,.102)
            boss(0,k*.359,.995,.047,steel,6)
    elif kind == 'splitter':
        # Forked hinge castings at the two stops. No bridge across the film.
        for k in sides:
            for d in sides:
                runner([(0,k*.46,.953,.064),(d*.049,k*.394,1.036,.068),
                        (d*.153,k*.328,1.114,.056),(d*.318,k*.235,1.205,.044),
                        (d*.411,k*.119,1.26,.016)],copper,body,.098)
            boss(0,k*.422,1.052,.079,steel,6)
            # Offset two-pronged yoke. The dark V-shaped cutouts face the
            # two splitter tips; the entrance facets stay fully exposed.
            for d in sides:
                runner([(d*x,k*y,z,w) for x,y,z,w in [
                    (.049,.408,1.026,.026),(.136,.35,1.117,.05),
                    (.227,.312,1.207,.046),(.293,.26,1.235,.015)]],ceramic,steel,.092)
            # Raised cap at each corner of the diamond. Two tapering
            # enameled fins straddle each outgoing sight, leaving the
            # central film and the horizontal beam plane uncovered.
            for d in sides:
                runner([(d*x,k*y,z,w) for x,y,z,w in [
                    (.135,.368,1.121,.027),(.279,.307,1.219,.056),
                    (.422,.192,1.297,.055),(.469,.082,1.329,.018)]],
                       body,copper,.142)
                runner([(d*x,k*y,z,w) for x,y,z,w in [
                    (.218,.349,1.195,.012),(.288,.299,1.236,.026),
                    (.393,.214,1.288,.018)]],glass,silver,.045)
            runner([(x,k*y,z,w) for x,y,z,w in [
                (-.168,.363,1.111,.029),(-.079,.423,1.141,.053),
                (0,.468,1.161,.04),(.079,.423,1.141,.053),(.168,.363,1.111,.029)]],
                   copper,steel,.108)
    elif kind == 'filter':
        # Insulated cartridge catches leave the replaceable coloured glass open.
        for k in sides:
            runner([(x,k*y,z,w) for x,y,z,w in [
                (-.127,.328,1.029,.026),(-.112,.293,1.224,.043),
                (-.076,.244,1.354,.056),(.076,.244,1.354,.056),
                (.112,.293,1.224,.043),(.127,.328,1.029,.026)]],body,silver,.074)
            runner([(-.063,k*.25,1.365,.028),(.063,k*.25,1.365,.028)],copper,ceramic,.03)
            # Thumb tabs and a dark finger recess each side of the colour
            # index. In profile the handles follow the circular glass cell.
            runner([(x,k*y,z,w) for x,y,z,w in [
                (-.113,.297,1.192,.024),(-.091,.331,1.209,.046),
                (0,.344,1.22,.056),(.091,.331,1.209,.046),
                (.113,.297,1.192,.024)]],ceramic,copper,.105)
            runner([(x,k*y,1.224,w) for x,y,w in [
                (-.076,.327,.012),(0,.345,.027),(.076,.327,.012)]],dark,steel,.046)
            boss(0,k*.408,.947,.065,copper,6)
    elif kind == 'prism':
        # Rear reference pins and tapered sight rails frame the flint.
        for k in sides:
            runner([(-.301,k*.335,1.018,.043),(-.226,k*.357,1.069,.048),
                    (-.126,k*.288,1.112,.032),(.108,k*.167,1.162,.014)],copper,silver,.089)
            boss(-.269,k*.361,1.076,.068,glass,6)
        # Polished brass nose shoe follows the clipped apex. The inner
        # hairline leads the eye to the point without covering the table.
        for k in sides:
            runner([(.122,k*.173,1.146,.016),(.238,k*.113,1.206,.037),
                    (.36,k*.064,1.237,.041),(.454,k*.033,1.204,.022)],body,silver,.078)
            runner([(.17,k*.147,1.18,.009),(.275,k*.099,1.227,.017),
                    (.41,k*.05,1.24,.014)],copper,ceramic,.05)
        for k in sides:
            runner([(-.286,k*.298,1.014,.016),(-.258,k*.185,1.052,.036),
                    (-.25,k*.07,1.075,.02)],steel,copper,.062)
    elif kind == 'conduit':
        # An open tunnel with two illuminated inspection windows.
        for k in sides:
            runner([(k*x,y,z,w) for x,y,z,w in [
                (.224,-.343,1.008,.029),(.161,-.192,1.112,.068),(.135,0,1.146,.069),
                (.161,.192,1.112,.068),(.224,.343,1.008,.029)]],body,silver,.09)
        for port in (0,4):
            pipe(s,port,.297,1.134,.084,.061,.092)
        # Three arched cooling ribs bridge the parallel rails. Each rib
        # turns down into a small saddle at the side of the tunnel.
        for i in (-1,0,1):
            runner([(x,i*(.127+.12*abs(x)),1.203-h,w) for x,h,w in [
                (-.257,.244,.034),(-.235,.133,.043),(-.134,.038,.045),
                (-.076,0,.033),(.076,0,.033),(.134,.038,.045),
                (.235,.133,.043),(.257,.244,.034)]],copper if i==0 else ceramic,silver,.082)
            for k in sides:
                runner([(k*.257,i*.154,.981,.023),(k*.304,i*.163,.85,.042),
                        (k*.299,i*.168,.705,.031)],body,steel,.086)
        for k in sides:
            runner([(k*.071,y,h,w) for y,h,w in [
                (-.32,1.069,.016),(-.208,1.128,.027),(.208,1.128,.027),(.32,1.069,.016)]],
                steel,copper,.062)
        # The axial light guide rises above the ribs, so the two ends of
        # a through beam remain visible on a tightly packed row of tubes.
        for k in sides:
            runner([(k*.068,y,z,w) for y,z,w in [
                (-.249,1.124,.016),(-.145,1.217,.026),(0,1.252,.032),
                (.145,1.217,.026),(.249,1.124,.016)]],body,copper,.093)
        for port in (0,4):
            pipe(s,port,.135,1.233,.102,.049,.097)
        for k in sides:
            for d in sides:
                runner([(x*k,d*y,z,w) for x,y,z,w in [
                    (.086,.269,1.091,.02),(.186,.277,1.043,.051),
                    (.278,.259,.917,.042),(.302,.252,.807,.012)]],
                    ceramic,steel,.087)
    elif kind == 'doppler':
        # A stepped tuning comb links two independent wavelength scales.
        # The narrow mouth sits lower. A wide copper rim identifies the bell.
        channel(6,1.187,-.54,.244)
        channel(2,1.243,.146,.271)
        runner([(-.223,0,1.067,.064),(-.107,0,1.171,.106),
                (.086,0,1.224,.141),(.224,0,1.206,.073)],body,copper,.116)
        for i in range(3):
            x=-.098+i*.10
            h=1.209+i*.058
            span=.189+i*.061
            w=.042
            runner([(x-.043,-span,h-.22,w*.66),(x-.025,-span*.78,h-.086,w),
                    (x,-.078,h-.012,w),(x,0,h,w),(x,.078,h-.012,w),
                    (x-.025,span*.78,h-.086,w),(x-.043,span,h-.22,w*.66)],
                   ceramic if i!=1 else copper,silver,.145)
            runner([(x-.009,-span*.52,h-.04,.019),(x,-.065,h+.004,.026),
                    (x,.065,h+.004,.026),(x-.009,span*.52,h-.04,.019)],
                   body,steel,.025)
            for k in sides:
                runner([(x,k*.102,h-.018,.023),(x-.024,k*span*.8,h-.085,.027),
                        (x+.052,k*(span+.034),h-.195,.03)],violet,copper,.070)
                if fine:
                    runner([(x-.016,k*.132,h-.003,.009),(x-.019,k*.139,h-.008,.015),
                            (x-.021,k*.15,h-.022,.011)],glass,steel,.034)
        for k in sides:
            runner([(.166,k*.079,1.235,.035),(.224,k*.209,1.176,.059),
                    (.295,k*.32,1.088,.063),(.319,k*.382,.937,.039),
                    (.296,k*.427,.816,.025)],copper,silver,.104)
            runner([(.197,k*.168,1.223,.012),(.25,k*.26,1.163,.031),
                    (.293,k*.326,1.095,.019)],steel,body,.034)
    elif kind == 'tangler':
        # A common socket, two rising shoulders, then two individually
        # lit arms. They remain legible looking straight down the stem.
        channel(6,1.238,-.284,.235)
        for k in sides:
            channel(0 if k>0 else 4,1.241,-.477,.293)
            runner([(-.236,k*.046,1.145,.052),(-.148,k*.087,1.224,.066),
                    (-.065,k*.151,1.223,.059),(-.092,k*.315,1.091,.055),
                    (-.064,k*.372,1.023,.024)],ceramic,copper,.113)
            runner([(.026,k*.037,1.194,.047),(.103,k*.111,1.245,.065),
                    (.13,k*.205,1.198,.063),(.104,k*.326,1.047,.055),
                    (.072,k*.385,1.023,.021)],body,silver,.134)
            runner([(.069,k*.064,1.239,.026),(.115,k*.108,1.258,.032),
                    (.132,k*.208,1.211,.035),(.108,k*.307,1.086,.026)],
                   violet,copper,.068)
            scroll(k*.83,k*1.52,[(i/8,.322+.066*sin(i*pi/8),
                   .956+.064*sin(i*pi/8),.032) for i in range(9)],steel,copper,.097)
            if fine:
                boss(.213,k*.196,1.068,.046,dark,6)
                runner([(-.134,k*.097,1.229,.011),(-.083,k*.151,1.235,.019),
                        (-.103,k*.251,1.156,.009)],steel,silver,.039)
        boss(-.036,0,1.279,.127,glass)
    elif kind in ('teleporter','mobileTeleporter'):
        # The traveller has three lifting hooks. The stationary portal has
        # a continuous visual horizon with notched, overlapping flywheel rims.
        mobile = kind == 'mobileTeleporter'
        for i in range(3):
            a = .39+i*tau/3
            if mobile:
                scroll(a-.14,.54,[(0,.443,.932,.052),(.21,.435,1.141,.061),
                       (.45,.394,1.236,.074),(.73,.323,1.261,.047),
                       (1,.278,1.187,.016)],ceramic,copper,.095)
            else:
                steps = 14 if fine else 8
                scroll(a-.892,1.774,[(j/steps,.36,.961+.052*sin(pi*j/steps),
                       .035+.024*sin(pi*j/steps)) for j in range(steps+1)],steel,silver,.109)
                boss(.355*cos(a),.355*sin(a),1.043,.061,violet,6)
            # Movable poles carry open curved bails. Fixed stators carry
            # recessed arcs of violet glass between three solid bearings.
            if mobile:
                for offset in (-.11,.11):
                    scroll(a+offset,.39,[(0,.423,.955,.028),(.31,.462,1.165,.036),
                           (.65,.396,1.28,.032),(1,.319,1.252,.023)],body,silver,.075)
                scroll(a+.18,.30,[(0,.426,1.248,.021),(.5,.388,1.295,.044),
                       (1,.329,1.263,.023)],violet,steel,.071)
            else:
                steps=16 if fine else 8
                scroll(a+.19,1.558,[(j/steps,.412,1.028+.048*sin(pi*j/steps),
                       .019+.035*sin(pi*j/steps)) for j in range(steps+1)],violet,copper,.132)
                scroll(a+.39,1.16,[(j/steps,.411,1.041+.045*sin(pi*j/steps),.016)
                       for j in range(steps+1)],glass,steel,.031)
            # The fixed gate has a low, continuous iris of overlapping
            # blades. For the traveller leave three large open cutouts
            # between the lifting claws, with a triangular grip on each.
            if mobile:
                for k in sides:
                    scroll(a+.27,k*.36,[(0,.33,1.299,.022),(.42,.407,1.317,.043),
                           (.75,.463,1.208,.037),(1,.482,1.09,.019)],ceramic,steel,.119)
                scroll(a-.08,.68,[(0,.464,1.092,.018),(.25,.462,1.139,.043),
                       (.55,.46,1.164,.041),(1,.47,1.097,.017)],copper,body,.074)
                scroll(a+.17,.20,[(0,.387,1.314,.012),(.52,.411,1.337,.039),
                       (1,.388,1.312,.012)],violet,copper,.054)
            else:
                steps=20 if fine else 9
                scroll(a-.17,2.074,[(j/steps,.317-.044*sin(pi*j/steps),
                       1.029+.077*sin(pi*j/steps),.021+.042*sin(pi*j/steps))
                       for j in range(steps+1)],body,silver,.142)
                scroll(a+.064,1.37,[(j/steps,.293-.017*sin(pi*j/steps),
                       1.068+.052*sin(pi*j/steps),.012+.019*sin(pi*j/steps))
                       for j in range(steps+1)],violet,copper,.064)
                scroll(a-.13,.26,[(0,.357,1.035,.037),(.51,.398,1.097,.065),
                       (1,.364,1.027,.024)],ceramic,steel,.117)
    elif kind == 'multiFilter':
        # Fine inter-sector septa prevent the four channel pairs from
        # reading as a solid disc. Leave all eight colour wedges visible.
        for i in range(8):
            a = (i+.5)*pi/4
            scroll(a,0,[(0,.156,1.19,.011),(.43,.285,1.16,.021),
                         (1,.448,1.069,.016)],body,silver,.121)
        boss(0,0,1.209,.151,dark)
        # Flush eight-sided cap with a recessed centre like a camera iris.
        s.lathe([(0,0,z,r,r) for z,r in [(1.181,.097),(1.228,.107),
                 (1.263,.084),(1.259,.052),(1.229,.045)]],glass,
                16 if fine else 8,bands=[body,copper,silver,steel],phase=pi/8)
    elif kind in ('logicGate','primaryLogicGate'):
        # The comb takes three insulated keys. The ordinary gate instead
        # has a single round balance dial with a split guard.
        primary = kind == 'primaryLogicGate'
        if primary:
            for k in (-1,0,1):
                runner([(k*.151,-.122,1.052,.034),(k*.151,-.102,1.192,.05),
                        (k*.151,-.061,1.264,.051)],body,silver,.057)
                runner([(k*.151,.061,1.264,.051),(k*.151,.102,1.192,.05),
                        (k*.151,.122,1.052,.034)],body,silver,.057)
        else:
            for k in sides:
                scroll(k*pi/2-1.22,2.44,[(i/8,.177,1.119+.028*sin(i*pi/8),.042)
                      for i in range(9)],copper,silver,.097)
            boss(0,.017,1.156,.098,glass)
            # A broad horseshoe bezel with a notch towards the single exit.
            for k in sides:
                scroll(-pi/2+k*.045,k*2.7,[(i/10,.246-.045*i/10,
                       1.095+.078*sin(i*pi/10),.038+.011*sin(i*pi/10))
                       for i in range(11)],ceramic,copper,.127)
        # Joined escutcheons carry the input ports. Keep the centre of
        # each round witness glass open from the top.
        for k in sides:
            runner([(k*x,y,h,w) for x,y,h,w in [
                (.322,-.236,.881,.019),(.354,-.164,.978,.057),
                (.266,-.064,1.105,.056),(.168,.129,1.092,.043),
                (.067,.235,.981,.023)]],body if primary else copper,silver,.114)
        if primary:
            for x,coat in zip((-.153,0,.153),(copper,glass,violet)):
                runner([(x,y,1.274-abs(y)*.46,.044) for y in (-.106,-.073,0,.073,.106)],
                       coat,silver,.053)
        # A porcelain fork pointing toward +Y. The input saddles end
        # before the diagonal witness lenses. From overhead this is a Y,
        # with three isolated keys or a single circular calibre at the hub.
        for k in sides:
            runner([(k*x,y,z,w) for x,y,z,w in [
                (.175,.097,1.096,.037),(.145,.195,1.146,.053),
                (.081,.273,1.154,.047),(.017,.345,1.082,.019)]],
                ceramic,steel,.129)
            runner([(k*x,y,z,w) for x,y,z,w in [
                (.153,.166,1.158,.013),(.093,.254,1.172,.023),
                (.019,.327,1.122,.016)]],copper,body,.054)
            runner([(k*x,y,z,w) for x,y,z,w in [
                (.082,-.095,1.066,.022),(.155,-.161,1.128,.054),
                (.246,-.233,1.048,.052),(.285,-.253,.969,.022)]],
                body if primary else ceramic,copper,.123)
        if primary:
            for k,coat in zip((-1,0,1),(copper,glass,violet)):
                boss(.153*k,0,1.298,.062,coat,6)
        else:
            for k in sides:
                scroll(k*pi/2-.87,1.74,[(i/8,.142,
                    1.194+.019*sin(i*pi/8),.017+.017*sin(i*pi/8))
                    for i in range(9)],body,silver,.092)
            s.lathe([(0,.017,z,r,r) for z,r in [
                (1.133,.054),(1.174,.084),(1.209,.057),(1.219,.031)]],
                glass,16 if fine else 8,bands=[body,copper,glass])
    elif kind in ('twister','quadBender'):
        # Opposite handedness, three curled impeller blades vs four bent fins.
        count = 3 if kind == 'twister' else 4
        for i in range(count):
            angle = tau*i/count
            sweep = .98 if count == 3 else -.62
            scroll(angle,sweep,[(0,.115,1.018,.048),(.24,.204,1.138,.056),
                   (.52,.313,1.214,.073),(.84,.403,1.223,.049),
                   (1,.457,1.169,.012)],ceramic if count==3 else copper,silver,.103)
            if count==3:
                # The raised spiral has three scalloped tips that wind
                # in the same direction as the swept ceramic vanes.
                scroll(angle+.19,.99,[(0,.111,1.11,.025),(.22,.216,1.227,.058),
                       (.42,.305,1.279,.061),(.77,.424,1.242,.046),
                       (1,.477,1.122,.01)],body,copper,.137)
                scroll(angle+.35,.62,[(0,.174,1.216,.018),(.42,.302,1.289,.033),
                       (.71,.385,1.278,.024),(1,.434,1.237,.009)],glass,silver,.052)
            if count==4:
                # A hollow elbow on each vane, highlighted at the turn.
                scroll(angle+.19,-.82,[(0,.163,1.058,.031),(.42,.255,1.198,.061),
                       (.65,.371,1.279,.055),(1,.472,1.204,.016)],body,copper,.097)
                scroll(angle+.05,-.59,[(0,.226,1.19,.015),(.55,.356,1.289,.046),
                       (1,.438,1.245,.02)],ceramic,silver,.046)
                # Bent elbows terminate in broad dark cut-outs, so the
                # rotor is identifiable even on an ice-coloured deck.
                scroll(angle-.32,-.54,[(0,.313,1.249,.026),(.38,.39,1.301,.056),
                       (.69,.467,1.281,.052),(1,.487,1.149,.021)],body,copper,.138)
                scroll(angle-.41,-.35,[(0,.339,1.279,.011),(.48,.412,1.316,.026),
                       (1,.466,1.283,.017)],glass,silver,.046)
                scroll(angle+.05,-.36,[(0,.092,1.155,.023),(.51,.189,1.212,.049),
                       (1,.267,1.239,.028)],ceramic,steel,.09)
        boss(0,0,1.19 if count==4 else 1.131,.115,body,count*2)
    elif kind == 'starburst':
        for i in range(8):
            scroll(i*pi/4,0,[(0,.071,1.09,.025),(.34,.162,1.134,.046),
                   (1,.364 if i%2==0 else .282,.949 if i%2==0 else 1.027,.013)],
                   ceramic if i%2==0 else copper,silver,.108)
            if i%2==0:
                # Four split lance tips around a faceted central lens.
                for k in sides:
                    scroll(i*pi/4,.17*k,[(0,.143,1.125,.023),(.69,.276,1.19,.047),
                           (.87,.392,1.11,.026),(1,.463,.993,.012)],ceramic,copper,.103)
                # Alternate four long fluted points with four short
                # copper shoulders. Each point keys into the lens bezel.
                scroll(i*pi/4,0,[(0,.121,1.204,.047),(.39,.227,1.251,.071),
                       (.71,.377,1.197,.038),(1,.512,1.021,.009)],body,silver,.106)
                scroll(i*pi/4,0,[(0,.16,1.236,.013),(.35,.235,1.265,.032),
                       (.68,.363,1.218,.016),(1,.426,1.154,.008)],glass,copper,.043)
        boss(0,0,1.205,.133,glass)
        s.lathe([(0,0,z,r,r) for z,r in [(1.168,.069),(1.222,.087),(1.27,.042)]],
                glass,8,bands=[silver,glass])
    elif kind == 'complementor':
        # Two opposing comma-shaped halves, one light and one dark.
        for i,coat in enumerate([body,ceramic]):
            scroll(i*pi-1.08,2.36,[(j/9,.145+.036*cos(j*pi/9),
                1.173,.019+.055*sin(pi*j/9)) for j in range(10)],coat,copper,.058)
            boss(.135*cos(i*pi+.36),.135*sin(i*pi+.36),1.185,.044,
                 ceramic if i==0 else body,6)
        # Counter-rotating shoulders. One porcelain, one blue enamel.
        for k,coat in enumerate((ceramic,body)):
            scroll(pi*k-.5,2.77,[(i/10,.301-.029*cos(i*pi/10),
                1.117+.103*sin(i*pi/10),.018+.046*sin(i*pi/10))
                for i in range(11)],coat,silver,.148)
            scroll(pi*k-.37,2.39,[(i/8,.302-.031*cos(i*pi/8),
                1.151+.083*sin(i*pi/8),.009+.009*sin(i*pi/8))
                for i in range(9)],copper,silver,.043)
        # Two opposed lobes, one light and one dark, echo the two
        # complementary halves even when the dial is seen in perspective.
        for k,coat in enumerate((body,ceramic)):
            scroll(k*pi-.89,2.4,[(i/12,.146+.042*cos(i*pi/12),
                1.20+.054*sin(i*pi/12),.018+.046*sin(i*pi/12))
                for i in range(13)],coat,copper,.093)
            a=k*pi+.14
            boss(.134*cos(a),.134*sin(a),1.252,.046,ceramic if k==0 else body,6)
    elif kind == 'occupiedSquare':
        # Four flush recessed bolts on a disabled socket. Keep the centre
        # below the optical path so beams still visibly pass over the plate.
        for i in range(4):
            scroll(i*pi/2-.34,.68,[(0,.414,.139,.028),(.28,.423,.204,.059),
                   (.72,.423,.204,.059),(1,.414,.139,.028)],steel,silver,.08)
            boss(.421*cos(i*pi/2),.421*sin(i*pi/2),.221,.042,dark,6)
