"""Habitat edges. Every outcrop, tank and root is surveyed against its own valley.
Run Blender -b --factory-startup -P tools/blender/assets/foreshore.py [-- biome ...].
"""
from pathlib import Path
from math import sin, cos, pi, tau
from random import Random
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.field_station import Site, paint


def bank(world):
    return Site(world,(.42,.156,.036),(.051,.102,.164),(.078,.68,.99),True)


def shoulder(s,x,y,h,w,d,rise,angle,mats,seed=0,n=9):
    # The seams in each layer follow the same fracture instead of concentric rings.
    def point(a,k,z):
        r=k*(1+.11*sin(a*3+seed)+.057*cos(5*a+seed))
        u,v=w*r*cos(a)+.11*w*z,d*r*sin(a)
        return (x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),
                h+rise*(z+.067*cos(a+seed)+.041*sin(a*3)))
    s.loft([[point(tau*i/n,k,z) for i in range(n)]
            for k,z in [(.79,-.56),(1,.19),(.95,.64),(.73,.88),(.30,1)]],mats[0],mats)


def heliostat():
    s=bank('heliostat')
    bark=paint('Orchard bark',(.128,.061,.023),.03,.86)
    deep=paint('Evergreen foliage',(.021,.071,.018),.02,.85)
    leaf=paint('Citron foliage',(.077,.204,.023),.02,.76)
    lime=paint('Citron sunlit tips',(.25,.36,.039),.01,.71)
    peel=paint('Ripe oranges',(.92,.211,.009),.05,.48)
    clay=paint('Orchard fired brick',(.293,.076,.022),.05,.65)
    slip=paint('Terrace ochre slip',(.655,.341,.13),.06,.53)
    flower=paint('Terrace lavender',(.449,.14,.53),.05,.52)
    wall=paint('Orchard dry stone',(.32,.204,.116),.04,.83)
    rng=Random(27)
    def citrus(px,py,h,t,spread):
        # Spring the fruit from inside a fork. Drooping glossy leaves
        # and a dark calyx break up the spherical silhouette.
        c,d=cos(t),sin(t)
        x,y=px+spread*c,py+spread*d
        size=.136+.035*sin(5*t+h)
        s.lathe([(x,y,h-size,.047,.05),(x,y,h,size,size*.94),
                 (x-.026*c,y-.026*d,h+size,.067,.071)],peel,5,phase=t)
        for k in (-1,1):
            start=len(s.vertices)
            for u,v,w in [(-.36,0,.165),(.013,-.113,.267),(.05,0,.325),
                          (.016,.116,.232),(.36,.03,.13+.14*sin(t))]:
                bend=v+k*(.14+u*.36)
                s.vertices.append((x+c*u-d*bend,y+d*u+c*bend,h+w))
            for a,b,e in [(0,1,2),(0,2,3),(1,4,2),(2,4,3)]:
                s.face((start+a,start+b,start+e),lime if e==3 else leaf)
        # One tapered sepal covers the join between leaves and peel.
        start=len(s.vertices)
        s.vertices.extend([(x,y,h+.074),(x-.23*c-.092*d,y-.23*d+.092*c,h+.193),
                           (x-.23*c+.092*d,y-.23*d-.092*c,h+.186),
                           (x+.055*c,y+.055*d,h+.281)])
        for tri in [(0,1,2),(0,3,1),(0,2,3),(1,3,2)]:
            s.face(tuple(start+j for j in tri),deep)

    # Espalier crowns above the rear retaining course, two fruit trees shade the mill.
    for i,(x,z,k) in enumerate([(8,34,1.42),(13.1,34,1.72),(18.6,34.4,1.53),(23.81,34.7,1.71),
                                (28.8,34,1.41),(33.5,33.2,1.24),(28.8,2.4,.74),(13.7,-6.4,.77)]):
        s.frame(x,0,z,k,i*2.4)
        h=s.floor(0,0)
        s.lathe([(0,0,h-.51,.48,.42),(0,0,h+.26,.25,.28),(-.12,0,h+1.12,.18,.18),
                 (.13,.07,h+2.03,.096,.092)],bark,7)
        for j in range(5):
            a=2.4*j+.21*sin(1.34*i+j*3.1)
            spread=1.13-.077*j+.16*sin(a*3+i)
            px,py=spread*cos(a),.87*spread*sin(a)
            ph=h+1.78+.26*j+.13*sin(i+2.17*j)
            s.cable([(-.06,0,h+.79+.16*j,.142),(.62*px,.61*py,ph-.47,.109),(px,py,ph,.079)],bark,5)
            # The crown is a fan of low hanging outer branches with
            # tighter and more upright leaders above the trunk.
            rings=[]
            for r,b,skew in [(.41,-.49,0),(1.05,-.13,.14),(1.,.31,.04),
                             (.78,.68,-.11),(.34,1.,.07)]:
                ring=[]
                for l in range(8):
                    t=l*tau/8+skew
                    w=r*(1.+.21*sin(3*t+a+i)+.1*cos(5*t+a))
                    u=w*cos(t)*1.12-.13*b
                    v=w*sin(t)*.84
                    ring.append((px+u*cos(a)-v*sin(a),py+v*cos(a)+u*sin(a),
                                 ph+b*(.86+.057*j)+.14*sin(2*t+i)-.19*u))
                rings.append(ring)
            s.loft(rings,deep,[deep,leaf,leaf,lime])
            count=2+(j+i)%3
            for fruit in range(count):
                t=a+2.64*((fruit+rng.uniform(.18,.82))/count-.5)
                b=ph+rng.uniform(-.24,.37)
                citrus(px,py,b,t,.88+.14*sin(3*(t-a)+a+i))
    s.frame(0,0,0)
    for i in range(21):
        x,z=5.5+1.1*i,-28.3-1.42*sin(i*.16)
        h=s.floor(x,z)
        s.pad(x,z,h-.53,1.077,.68,1.24,wall,slip,.09)
    # Lavender planted in glazed urns on the arcade side of the footpath.
    for i,(x,z,k) in enumerate([(10.96,-6.1,.79),(11.25,-7.42,.91),(12.18,-8.13,.61),
                                (26.8,1.17,.77),(27.8,1,.62),(-4.5,-11.23,.67),(-5.43,-11.46,.86)]):
        s.frame(x,0,z,k,i*.87)
        h=s.floor(0,0)
        s.drum(0,0,[(h+z,r) for z,r in [(-.56,.39),(.17,.43),(.52,.61),(.81,.59),
                  (.86,.57),(1.05,.48),(1.08,.56),(1.21,.56),(1.24,.44)]],
               [clay,clay,clay,slip,clay,slip,clay,deep])
        for j in range(13):
            a=j*2.4
            u,v=cos(a),sin(a)
            s.blade([(0,0,h+1.20,.06,.04),(.46*u,.46*v,h+1.61,.14,.065),
                     (.78*u,.78*v,h+1.23+.23*sin(j),.014,.016)],leaf,lime)
            r=rng.uniform(.19,.62)
            b=h+1.6+rng.random()*.54
            s.cable([(0,0,h+1.2,.03),(.9*r*u,.9*r*v,b-.14,.031)],deep,4)
            s.cable([(.86*r*u,.86*r*v,b-.22,.06),(r*u,r*v,b,.101),
                     (1.11*r*u,1.11*r*v,b+.23,.034)],flower,5)
    s.save('heliostat-citron',18000)


def grotto():
    s=bank('grotto')
    foot=paint('Deep azurite',(.035,.026,.072),.09,.65)
    stone=paint('Sinter wall',(.088,.063,.151),.12,.48)
    rim=paint('Opaline sinter',(.28,.335,.47),.17,.31)
    pool=paint('Drip basin surface',(.013,.161,.23),.19,.18,.39)
    lip=paint('Water clear termination',(.096,.522,.551),.22,.19,.56)
    lilac=paint('Zoned iris quartz',(.391,.141,.628),.19,.24,.21)
    # Linked pools descend to the outcrop carrying the rotating crystal carousel.
    for i,(x,z,w,d,h) in enumerate([(-2.87,10.43,1.97,1.19,-8.02),(.12,10.85,1.61,1.21,-8.26),
                                    (-.96,12.25,1.66,1.04,-8.63),(10.01,18.55,1.87,1.09,-8.41),
                                    (9.27,19.86,1.38,1.01,-9.17),(11.71,19.78,1.45,.96,-9.28)]):
        s.frame(x,0,z,1,i*.21)
        rings=[]
        for r,b in [(.75,None),(.89,h-.43),(1,h-.14),(.99,h),(.88,h+.057),(.83,h-.034),(.69,h-.04)]:
            ring=[]
            for j in range(34):
                a=tau*j/34
                scale=r*(1+.101*sin(3*a+i)+.065*cos(7*a+.6*i)+.03*sin(11*a))
                u,v=w*scale*cos(a),d*scale*sin(a)
                ring.append((u,v,b if b is not None else s.floor(u,v)-.49))
            rings.append(ring)
        for j,ring in enumerate(rings):
            for l,(u,v,_) in enumerate(ring):
                s.surface_uv[len(s.vertices)+34*j+l]=(.5+.39*u/w,.5+.39*v/d)
        s.loft(rings,foot,[stone,foot,stone,rim,lip,pool])
        for j in range(7):
            a=2.36+.22*j
            u,v=w*cos(a),d*sin(a)
            shoulder(s,u,v,h-.43,.45,.36,.57,a,[foot,stone,stone,rim],a+i)
            for k in range(3):
                r=.11+.033*cos(j)
                t=a+2*k
                px,py=.32*cos(t),.32*sin(t)
                height=h+.55+.27*sin(i+j+k)
                s.lathe([(u,v,h-.18,r,r),(u+px,v+py,height,r,r),
                         (u+1.18*px,v+1.18*py,height+.17,.018,.018)],
                        stone,5,bands=[lilac,lip if (j+k)%3==0 else rim])
    s.save('grotto-rimstone',10000)


def frost():
    s=bank('frost')
    blue=paint('Serac deep blue ice',(.028,.141,.266),.11,.34)
    body=paint('Serac compressed blue ice',(.052,.302,.479),.14,.28)
    tip=paint('Serac clear fracture',(.264,.682,.84),.06,.26)
    snow=paint('Slumped cornice',(.721,.87,.94),.03,.83)
    bluegrey=paint('Rim windslab',(.403,.543,.633),.02,.79)
    rng=Random(17)
    # Sheared glacier face at the headwall and pressure ridges below the labs.
    for x,z,angle,k,count in [(14.2,25.9,-.22,2.11,9),(20.2,29.3,.68,2.63,6),
                              (3,-11.87,.104,.72,8),(-4.99,-10.65,-.23,.59,6),(13,-5,.92,.62,5)]:
        s.frame(x,0,z,k,angle)
        for j in range(count):
            u,v=(j-count*.5)*1.12,rng.uniform(-.45,.44)
            h=s.floor(u,v)
            start=len(s.vertices)
            height=(2.65+.98*cos(.86*j)+rng.random())*(.62 if k<1 else 1)
            lean=rng.uniform(-.37,.59)
            rings=[]
            for r,b in [(.94,-.52),(.98,.19),(.81,.61),(.72,.87),(.69,.955),(.57,1)]:
                ring=[]
                for l in range(7):
                    a=tau*l/7+j
                    q=r*(1+.137*sin(3*a+j))
                    ring.append((u+lean*b+.83*cos(a)*q,v+sin(a)*q+.23*b,
                                 h+height*(b+.099*sin(a+j)+.035*cos(3*a))))
                rings.append(ring)
            s.loft(rings,blue,[blue,body,body,tip,snow])
            for l in range(4):
                f=.7+l*.33
                shoulder(s,u+.53*sin(j+l),v-f,s.floor(u,v-f),1.25,.78,.85-l*.139,
                         l*.18,[body,tip,bluegrey,snow],j+.88*l,8)
            for index in range(start,len(s.vertices)):
                px,py,pz=s.vertices[index]
                density=.45+.21*cos(px*1.5+py*.61)+.14*sin(pz*.87+px)
                s.surface_uv[index]=(density,max(0,min(1,(pz-h)/height)))
    s.save('frost-pressure-ridge',13500)


def forge():
    s=bank('forge')
    ash=paint('Worn basalt edges',(.157,.071,.044),.16,.63)
    deep=paint('Quenched basalt',(.026,.019,.027),.12,.76)
    crust=paint('Basalt ventilated crust',(.088,.046,.048),.17,.54)
    seam=paint('Slag seam embers',(.91,.102,.008),.11,.41,1.35)
    melt=paint('Cooling lava seams',(1,.283,.021),.09,.34,1.81)
    rng=Random(620)
    # A flow from the hot taps in the undercroft cuts through plates of cooled slag.
    for x,z,k,angle,count in [(-4.77,10.27,1,.05,13),(-1.6,-30.7,1.91,.54,10),(20.2,21,1.32,-.61,8)]:
        s.frame(x,0,z,k,angle)
        for side in (-1,1):
            rings=[]
            for j in range(count):
                u=(j-count/2)*.69
                v=.58*sin(.84*u)+.14*sin(j*2.35)
                r=.14+.36*sin(pi*j/count)
                h=s.floor(u,v)+.29*sin(pi*j/(count-1))
                rings.append([(u,v-side*.045,h+.19),(u,v+side*r*.22,h+.25),
                              (u,v+side*r,h+.18),(u,v+side*r*1.41,h-.26),(u,v-side*.07,h-.29)])
                for l in range(2):
                    py=v+side*(.645+.77*r+.86*l)
                    b=s.floor(u,py)
                    rise=(.51+.91*rng.random())*(.56+.64*l)
                    shoulder(s,u,py,b,.59,.63,rise,.36*j,[deep,crust,ash,crust],u,6)
            s.loft(rings,deep,[seam if side==1 else melt]*(count-1))
        for j in range(count//2):
            u,v=j*1.21-count*.29,2.4+.84*sin(j*1.9)
            h=s.floor(u,v)
            height=.91+.88*rng.random()
            s.lathe([(u,v,h+height*b,.61*r,.73*r) for b,r in
                    [(-.46,.86),(.08,1),(.41,.89),(.46,.93),(.9,.84),(1,.73)]],
                    deep,6,bands=[deep,crust,seam,crust,ash],phase=.29*j)
    s.save('forge-runoff',12000)


def abyss():
    s=bank('abyss')
    rock=paint('Reef wall coral rubble',(.036,.104,.121),.04,.89)
    moss=paint('Reef encrusting lavender',(.15,.077,.139),.05,.72)
    shell=paint('Fluted reef ivory',(.54,.363,.24),.03,.54)
    lip=paint('Fluted shell nacre',(.87,.675,.37),.14,.33)
    deep=paint('Abyss clam mantle',(.064,.021,.197),.11,.27)
    teal=paint('Mantle ocelli',(.027,.421,.714),.18,.24,.31)
    jade=paint('Kelp mantle blade',(.034,.256,.127),.03,.57)
    gold=paint('Sea pen pinnules',(.972,.239,.062),.06,.53,.12)
    rng=Random(35)
    for x,z,k,angle in [(-24,-11,1.45,.54),(-25.8,-9.6,.83,-.4),(-21.7,-12,.74,.96),
                        (.73,15.08,1.16,.26),(-.96,15.9,.94,.71),(1.24,17.1,.63,.36),
                        (23.3,4.2,1.31,-.92),(22,5.86,.75,-1.31)]:
        s.frame(x,0,z,k,angle)
        h=s.floor(0,0)
        shoulder(s,0,0,h,1.69,1.17,.89,-.28,[rock,rock,moss,moss],angle,11)
        # Tridacna. Interlocking flutes, rounded lip and a blue photosensitive mantle.
        rings=[]
        for r,b,flute in [(.42,.52,.06),(.81,1,.12),(1,1.38,.21),(.96,1.46,.22),
                          (.82,1.38,.18),(.66,1.34,.14),(.42,1.37,.05),(.18,1.42,.01)]:
            ring=[]
            for j in range(48):
                a=tau*j/48
                wave=cos(8*a+.22*sin(2*a))
                ring.append((1.28*r*cos(a),r*(.73+.53*flute*wave)*sin(a),
                             h+b+flute*wave+.08*sin(2*a)))
            rings.append(ring)
        start=len(s.vertices)
        s.loft(rings,shell,[shell,shell,lip,shell,teal,deep,deep])
        for j in range(len(rings)*48):
            s.surface_uv[start+j]=(float(j//48==6),0.)
        for j in range(11):
            a=2.4*j
            px,py=1.53*cos(a),1.02*sin(a)
            b=min(h+.31,s.floor(px,py)+.19)
            length=.81+rng.random()
            root=len(s.vertices)
            s.blade([(px,py,b-.42,.043,.051),(px*1.13,py*1.12,b+.46*length,.176,.052),
                     (px*1.1+.33,py*1.18,b+length,.016,.018)],jade,jade)
            for l in range(15):
                s.surface_uv[root+l]=(.5*(l//5),0.)
        # Paired orange pinnules fan out towards the current.
        for j in range(3):
            u,v=-1.24+.32*j,.53+.26*j
            b=s.floor(u,v)
            root=len(s.vertices)
            def frond(t):
                return u+.29*t+.31*t*t,v+.18*t,b+(.28+2.01*t)*(.81+.27*sin(j*2.3))
            s.cable([(*frond(t),r) for t,r in [(-.25,.085),(.3,.067),(.71,.049),(1,.021)]],gold,5)
            for m in range(6):
                t=.23+m*.118
                a,c,d=frond(t)
                r=.14+.25*sin(t*pi)
                for side in (-1,1):
                    s.cable([(a,c,d,.041),(a+.07,c+side*r,d+.21,.022)],gold,4)
            for index in range(root,len(s.vertices)):
                flex=(s.vertices[index][2]-b)/(frond(1)[2]-b)
                s.surface_uv[index]=(max(0,min(1,flex)),0.)
    s.save('abyss-mantle',15000)


def sanctuary():
    s=bank('sanctuary')
    stone=paint('Basin rose stone',(.243,.132,.124),.08,.61)
    pale=paint('Polished travertine',(.561,.374,.266),.11,.48)
    green=paint('Lotus foliage',(.041,.185,.106),.05,.51)
    gold=paint('Lotus brass',(.664,.313,.056),.61,.28)
    water=paint('Lotus pool',(.031,.181,.206),.23,.19)
    petals=paint('Lotus flower heads',(.91,.268,.319),.09,.45)
    light=paint('Sanctuary lantern glass',(.98,.554,.14),.12,.29,.45)
    roof=paint('Parasol patina',(.048,.116,.111),.46,.45)
    # Pollinator ponds follow the processional court. Their sandstone lips
    # sit above the slope, each lamp rooted in its own projecting plinth.
    for x,z,k,angle in [(11.9,-8.6,.79,-.32),(-3.33,-10.71,.89,.12),(3.38,-10.68,.74,-.08),
                        (34.55,-6.32,1.52,-.65),(30,14.06,1.49,.4)]:
        s.frame(x,0,z,k,angle)
        h=s.floor(0,0)
        s.drum(0,0,[(h+b,r) for b,r in [(-1.85,1.67),(.52,1.68),(.68,1.87),
               (.84,1.87),(.89,1.78),(.88,1.63),(.76,1.56),(.75,1.51)]],
               [stone,stone,pale,gold,pale,stone,water],24)
        for j in range(10):
            a=2.40*j
            px,py=(.59+.42*(j%2))*cos(a),(.48+.64*(j%2))*sin(a)
            s.lathe([(px,py,h+.73,.31,.26),(px,py,h+.78,.36,.28),
                     (px,py,h+.8,.21,.17)],green,8)
            if j%3==0:
                for l in range(7):
                    u,v=cos(l*tau/7),sin(l*tau/7)
                    s.blade([(px,py,h+.79,.023,.02),(px+.2*u,py+.2*v,h+.89,.125,.061),
                             (px+.32*u,py+.32*v,h+1.07,.011,.018)],petals,pale)
                s.drum(px,py,[(h+.84,.081),(h+1,.091)], [gold],6)
        for a in [0,pi]:
            u=1.84*cos(a)
            s.drum(u,0,[(h+b,r) for b,r in [(-1.61,.46),(.32,.44),(.49,.58),(.61,.55),
                (.72,.33),(1.54,.18),(1.73,.46),(1.85,.46),(1.87,.32),(2.42,.34),
                (2.51,.49),(2.69,.75),(2.77,.67),(2.93,.32),(3.25,.13),(3.32,.19),(3.57,.026)]],
                [stone,stone,pale,stone,stone,pale,gold,roof,light,roof,roof,gold,roof,roof,gold,gold],8)
            for i in range(4):
                a=tau*i/4+.37
                s.pipe([(u+.33*cos(a),.33*sin(a),h+b) for b in (1.80,2.54)],.044,roof,4)
    s.save('sanctuary-lotus',14000)


def lower_deck(yard):
    # One quarter, instanced four times in the game. The two straps run up
    # to the lower face of the existing transfer rail / service dock.
    name='shipyard' if yard else 'observatory'
    s=Site(name,(.51,.157,.028),(.046,.089,.147),
           (1.,.303,.042) if yard else (.041,.52,.848),False)
    pale=paint('Nickel hatch edges',(.287,.369,.463),.49,.31)
    dark=paint('Radiator fluting',(.016,.039,.079),.29,.49)
    def radial(a,r,h):
        if not yard:
            # The optical bench hangs further inboard than the cargo rail.
            # Keep the outer mounting bolts at the same height and radius.
            inward=max(0,min(1,(13.4-r)/2.8))
            r-=2.42*inward
            h+=.17*(h+9.94)*inward
        return r*cos(a),r*sin(a),h

    def arc(a,b,profile,m,n=3):
        s.loft([[radial(a+(b-a)*i/n,r,h) for r,h in profile] for i in range(n+1)],m)

    def bus(r,z,radius,mat):
        s.pipe([radial(t*pi/48,r,z) for t in range(25)],radius,mat,7)

    outer,ceiling=(15.04,-5.51) if yard else (14.15,-6.10)
    for a in (pi/8,3*pi/8):
        arc(a-.047,a+.047,[(9.4,-9.6),(10.1,-9.6),(outer+.29,ceiling-.84),
                 (outer+.29,ceiling),(outer-.26,ceiling),(outer-.97,ceiling-1.11),
                 (11.4,-7.95),(9.4,-8.07)],s.shell)
        for t in (a-.049,a+.049):
            arc(t-.008,t+.008,[(10,-8.86),(outer-.14,ceiling-.95),
                 (outer-.05,ceiling-.65),(10,-8.55)],pale,1)
        arc(a-.053,a+.053,[(outer-.51,ceiling-.53),(outer+.43,ceiling-.53),
                              (outer+.43,ceiling),(outer-.31,ceiling)],s.trim,2)

    arc(0,pi/2,[(8.22,-9.94),(9.23,-9.94),(10.49,-9.29),(10.49,-8.24),
                 (10.13,-8.02),(8.44,-8.02),(8.14,-8.39)],dark,24)
    bus(10.49,-8.74,.116,s.trim)
    bus(10.49,-9.05,.081,s.steel)
    if yard:
        # Freight cradle, rubber isolators and gripped packing cases.
        bus(8.39,-7.85,.21,pale)
        bus(10.09,-7.85,.21,pale)
        for j in range(8):
            a=pi*(j+.5)/16
            arc(a-.083,a+.083,[(8.39,-7.94),(10.05,-7.94),(10.15,-7.58),
                              (9.94,-7.47),(8.49,-7.47),(8.33,-7.68)],s.shell)
            arc(a-.066,a+.066,[(10.12,-7.78),(10.19,-7.78),(10.19,-7.64),(10.13,-7.64)],s.lamp)
            if j in (2,5,6):
                continue
            arc(a-.072,a+.072,[(8.52,-7.51),(9.96,-7.51),(9.96,-6.83),
                      (9.75,-6.6),(8.74,-6.6),(8.52,-6.83)],s.trim if j in (0,4) else pale)
            for t in (-.049,.049):
                arc(a+t-.007,a+t+.007,[(8.48,-7.52),(10,-7.52),(10,-6.81),
                     (9.77,-6.56),(8.72,-6.56),(8.48,-6.81)],dark,1)
            arc(a-.036,a+.036,[(9,-6.63),(9.68,-6.63),(9.62,-6.571),(9,-6.571)],s.shell,2)
            # Recessed chevrons, a sliding latch and two running lights.
            for t in (-.023,0,.023):
                arc(a+t-.004,a+t+.004,[(9.14,-6.60),(9.52,-6.60),
                                       (9.52,-6.544),(9.14,-6.544)],pale,1)
            arc(a-.03,a+.03,[(9.93,-7.4),(10.022,-7.4),(10.022,-6.86),(9.93,-6.86)],dark,2)
            for t in (-.016,.016):
                arc(a+t-.006,a+t+.006,[(10,-7.20),(10.04,-7.20),(10.04,-6.99),(10,-6.99)],s.lamp,1)
    else:
        # A stepped secondary mirror ring behind a row of canted radiator leaves.
        bus(8.71,-7.89,.18,s.steel)
        bus(8.89,-7.70,.107,s.lamp)
        for j in range(12):
            a=pi*(j+.5)/24
            arc(a-.059,a+.059,[(9.32,-8.13),(10.46,-8.13),(10.29,-7.52),
                       (9.61,-7.21),(9.23,-7.37)],s.shell)
            arc(a-.046,a+.046,[(9.60,-7.22),(10.32,-7.59),(10.30,-7.53),
                                (9.65,-7.19)],pale)
            for l in (-.03,0,.03):
                arc(a+l-.007,a+l+.007,[(9.73,-7.31),(10.18,-7.52),
                         (10.18,-7.44),(9.73,-7.215)],dark,1)
            arc(a-.044,a+.044,[(9.22,-7.62),(9.16,-7.55),
                              (9.17,-7.43),(9.25,-7.42)],s.trim if j%3==1 else s.lamp,2)
            if j%3!=1:
                arc(a-.044,a+.044,[(10.44,-8.13),(10.53,-8.19),
                           (10.53,-8.32),(10.44,-8.32)],s.lamp)
    s.save(name+'-keel',4200)


def observatory():
    lower_deck(False)


def shipyard():
    lower_deck(True)


if __name__=='__main__':
    selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for model in (heliostat,grotto,frost,forge,abyss,sanctuary,observatory,shipyard):
        if not selected or model.__name__ in selected:
            model()
