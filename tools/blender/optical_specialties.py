"""Heads for the complete instrument bench. +Y is forward; Z=.78 is the optical axis."""
from functools import partial
from math import cos, pi, sin, tau
from tools.blender.style import plate


def add_specialties(builders, mount, sleeve, section, materials):
    ink, body, steel, alloy, porcelain, copper, glass, violet = materials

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
                # A second, tilted traveller coil gives the mobile portal
                # an unmistakable silhouette above its three landing shoes.
                iris(s,"X",(0,0,.81),.30,.042,copper,glass,10)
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

    def radial(s,kind):
        mount(s,True)
        count,curve={"starburst":(8,0),"twister":(3,1.03),"quadBender":(4,-.56),
                     "multiFilter":(4,.09),"complementor":(4,0)}[kind]
        s.lathe([(0,0,z,r,r) for z,r in [(.20,.19),(.27,.272),(.33,.22),(.66,.14),(.77,.24),(.87,.19)]],
                ink,8,bands=[steel,alloy,body,steel,violet if kind=="complementor" else glass])
        for i in range(count):
            a=i*tau/count
            if kind in ("starburst","complementor"):
                def nozzle(distance, radius):
                    return [(distance*cos(a)-radius*sin(t*tau/8)*sin(a),
                             distance*sin(a)+radius*sin(t*tau/8)*cos(a),
                             .78+radius*cos(t*tau/8)) for t in range(8)]
                s.loft([nozzle(r,w) for r,w in [(.13,.083),(.25,.090),(.32,.115),(.45,.083),(.46,.063)]],
                       steel,[body,copper,violet if kind=="complementor" else steel,glass])
                # Individual lens hoods, open at both ends.
                profile=[(.341,.084),(.358,.128),(.408,.134),(.485,.098),
                         (.492,.069),(.456,.057),(.341,.075)]
                rings=[nozzle(r,w) for r,w in profile]
                start=len(s.vertices)
                s.vertices.extend(p for ring in rings for p in ring)
                for n,mat in enumerate([body,alloy,porcelain,copper,ink,steel,body]):
                    u=start+8*n
                    v=start+8*((n+1)%len(rings))
                    for j in range(8):
                        k=(j+1)%8
                        s.face((u+j,u+k,v+k,v+j),mat)
            else:
                path=[(.16,.0,.32,.074,.040),(.32,.22,.46,.089,.069),
                      (.39,.66,.67,.092,.070),(.39,1,.89,.067,.049),(.32,1.2,.97,.033,.028)]
                coat=(violet,glass,porcelain,copper)[i%4] if kind=="multiFilter" else (steel if kind=="twister" else glass)
                s.blade([(r*cos(a+curve*t),r*sin(a+curve*t),z,w,h) for r,t,z,w,h in path],coat,copper)
                if kind=="multiFilter":
                    # Broad, separate glass shutters with bright leading edges.
                    sector(s,a+.08,.89,[(.34,.54),(.405,.523),(.467,.596),
                           (.464,.932),(.408,1.028),(.358,.98)],coat,alloy)
                    sector(s,a+.08,.83,[(.342,.948),(.402,1.055),(.465,.954),(.439,.926)],
                           steel,copper)
                else:
                    # Continuous swept vanes and an inset spine. The three
                    # blades of a twister curl opposite the four of a bender.
                    vanes=[]
                    for j in range(10):
                        t=j/9
                        theta=a+curve*t*1.33
                        r=.223+.236*sin(t*2.42)
                        z=.31+.802*t
                        w=.064+.04*sin(t*pi)
                        vanes.append([((r+d)*cos(theta)-q*w*sin(theta),
                                       (r+d)*sin(theta)+q*w*cos(theta),z+h)
                                      for d,q,h in [(-.08,-1,0),(.013,-1,-.021),
                                       (.047,-.56,.006),(.042,.78,.024),(-.011,1,.031),(-.093,.61,.006)]])
                    s.loft(vanes,body,[steel,body,body,copper,coat,coat,coat,alloy,porcelain])
                    s.cable([(*ring[2],.021) for ring in vanes],copper,6)
            sector(s,a,tau/count*.79,[(.16,.258),(.261,.237),(.305,.288),
                   (.253,.393),(.212,.409)],body,copper,4)
        if kind=="complementor":
            iris(s,"Z",(0,0,.92),.178,.04,violet,alloy,8)
            for i in (0,1):
                sector(s,i*pi,2.88,[(.119,.94),(.203,.903),(.23,.983),
                       (.182,1.091),(.124,1.105)],violet if i else porcelain,copper,9)
        else:
            # Each free-standing head shows its own section from overhead.
            sides={"starburst":8,"twister":3,"quadBender":4,"multiFilter":4}[kind]
            s.lathe([(0,0,z,r,r) for z,r in [(.852,.154),(.889,.17),(.918,.131),(.926,.091)]],
                    ink,sides,bands=[steel,porcelain,violet if kind=="multiFilter" else alloy],phase=pi/sides)
            s.lathe([(0,0,z,r,r) for z,r in [(.91,.093),(.952,.147),(1.034,.137),(1.09,.064)]],
                    ink,sides,bands=[copper,glass,alloy],phase=pi/sides)

    def gate(s,primary):
        mount(s)
        for sign in (-1,1):
            path=[(sign*.30,-.32,.78,.104),(sign*.23,-.22,.78,.13),
                  (sign*.136,-.09,.77,.12),(0,.06,.78,.123)]
            s.cable(path,steel if sign>0 else copper,10)
            s.cable([(sign*.25,-.18,.22,.08),(sign*.23,-.21,.63,.064)],body,7)
        iris(s,"Y",(0,.28,.78),.188,.144,porcelain,glass,12)
        for sign in (-1,1):
            iris(s,"Y",(sign*.285,-.291,.78),.139,.038,copper,alloy,10)
            # Forked insulated bus bars converge on the output throat.
            rail(s,"Y",[(y,sign*x,z,w,h) for y,x,z,w,h in [
                (-.346,.284,.902,.074,.044),(-.288,.265,.951,.096,.073),
                (-.161,.195,.976,.083,.074),(.051,.078,.953,.064,.045),
                (.264,.054,.966,.043,.039)]],porcelain if primary else body,copper)
            sleeve(s,"Y",(sign*.285,-.334,.78),[(-.065,.071),(-.072,.117),
                   (-.043,.141),(.015,.139),(.02,.076)], [ink,alloy,steel,body,glass],12)
        sleeve(s,"Y",(0,.419,.78),[(-.07,.154),(-.015,.207),(.041,.185),(.056,.136),
               (.023,.112),(-.063,.105)],[steel,body,alloy,copper,ink,glass],16)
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
            iris(s,"Z",(0,.017,1.008),.186,.066,copper,glass,6)

    def dual(s):
        mount(s)
        face=[(-.39,-.11),(-.26,-.23),(.27,-.23),(.40,-.09),(.40,.12),(.26,.23),(-.26,.23),(-.39,.11)]
        for sign in (-1,1):
            section(s,face,[(sign*.043,.81),(sign*.096,1),(sign*.13,.92),(sign*.135,.85)],
                    "X",.78,[body,copper,glass])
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
            # Capped radiation baffle catches even a horizontal beam at .78.
            plate(s,[(.38,.38,.11,.104),(.465,.465,.14,.26),(.444,.444,.14,.77),
                     (.41,.41,.12,.88),(.32,.32,.10,.94)],ink,[body,steel,body,alloy])
            # Ceramic corner guards frame a bank of recessed cooling fins.
            plate(s,[(.297,.263,.083,.933),(.266,.237,.071,.963),(.241,.21,.062,.964)],
                  ink,[steel,body])
            for i in range(4):
                rail(s,"X",[(x,(i-1.5)*.094,z,.035,.031) for x,z in
                     [(-.221,.957),(-.178,.991),(.178,.991),(.221,.957)]],steel,alloy)
            for i in range(4):
                a=pi*.25+i*pi/2
                sector(s,a,.42,[(.483,.219),(.574,.236),(.564,.745),(.509,.891),
                       (.412,.961),(.371,.951),(.448,.773)],body,alloy,4)
                sector(s,a,.39,[(.514,.835),(.526,.899),(.422,.989),(.379,.973),
                       (.415,.929)],copper,steel,4)
                # The intake slot wraps across each of the four blast faces.
                a=i*pi/2
                face=[(r*cos(a)-u*sin(a),r*sin(a)+u*cos(a),z) for u in (-.257,.257)
                      for r,z in [(.424,.667),(.46,.717),(.465,.812),(.437,.856),(.408,.854)]]
                s.loft([face[:5],face[5:]],steel,[ink])
            for side in (-1,1):
                section(s,[(-.28,.31),(.26,.31),(.306,.383),(.21,.706),(-.208,.706),(-.304,.61)],
                        [(side*.442,1),(side*.46,.94)],"X",0,[body])
                for y in (-.17,.12):
                    section(s,[(y,.34),(y+.085,.34),(y+.13,.58),(y+.049,.58)],
                            [(side*.458,1),(side*.466,1)],"X",0,[copper])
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
    for kind in ("complementor","multiFilter","twister","quadBender","starburst"):
        builders[kind]=partial(radial,kind=kind)
    builders.update(logicGate=partial(gate,primary=False),primaryLogicGate=partial(gate,primary=True),
                    dualReflector=dual,wall=partial(tile,wall=True),occupiedSquare=partial(tile,wall=False))
