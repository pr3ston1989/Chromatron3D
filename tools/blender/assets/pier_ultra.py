"""Second casting of each working bay, using the same fitted seats and joints.

Generate from abutments.py with -- --ultra. Height stays below the optics.
"""
from math import cos, sin, tau
from tools.blender.assets.pier_details import flowers, frond


def bloom_chain(m,side,depth,height,n):
    """Anchor a flowering vine over the lip and curl the tip back inwards."""
    pink=m.key in ('sanctuary','greece','japan')
    shape=[]
    first=len(m.vertices)
    for i in range(n):
        x=side*(.67+.21*sin(.82*i)+.055*i)
        d=depth+.27*sin(i*.54)+.06*i
        h=height-.17*i
        shape.append((x,d,h))
        for s in (-1,1):
            l=(.29+.09*sin(i*1.7+s))*(1-.42*i/n)
            path=[(x+s*u*l,-d-t*l,h+v*l,w*l,b*l) for u,t,v,w,b in
                  [(0,0,0,.03,.023),(.42,.42,.12,.43,.22),
                   (.83,.64,-.23,.31,.14),(1,.81,-.65,.014,.021)]]
            m.blade(path,m.coats[4 if (i+s)%3==0 else 5],m.coats[4])
    m.pipe(shape,.042,4,5)
    m.joint(first,2,height)
    for i in range(1,n,3):
        x,d,h=shape[i]
        start=len(m.vertices)
        flowers(m,x,d+.149,h,.22+.051*sin(i),6 if pink else 3,2 if not pink else 6)
        m.joint(start,2,height)


def colonnade(m):
    garden=m.key in ('heliostat','sanctuary')
    d=11.66 if garden else 12.32
    h=-3.71 if garden else -3.48
    for side in (-1,1):
        bloom_chain(m,side,d,h,6 if side==1 else 8)
    # A flowering spindle rises at the back, with three forks and a
    # secondary colour in the flowers facing out over the paving.
    x=-.76 if m.key=='japan' else 0
    z=h-.17
    for i in range(3):
        a=i*2.39
        y=d-.67
        b=x+.41*cos(a)
        k=y+.27*sin(a)
        top=z+1.14+.24*cos(a+.9)
        start=len(m.vertices)
        m.pipe([(x,y,z-.32),(b*.47+x*.53,y,z+.44),(b,k,top)],.065,4,6)
        for j in range(3):
            frond(m,b,k,top-.47,.53+.21*sin(j+a),a+j*2.23,5 if j%2 else 4)
        colour={'japan':6,'greece':6,'rome':3,'heliostat':2,'sanctuary':6}[m.key]
        flowers(m,b,k,top,.32,colour,2 if m.key!='japan' else 6)
        m.joint(start,1,z)


def crest(m):
    for side in (-1,1):
        x=side*.86
        # A spun boss and individual radial staves with iron nails.
        m.pipe([(x,12.39,-3.21),(x,12.475,-3.21)],.234,0,16)
        m.pipe([(x,12.46,-3.21),(x,12.565,-3.21)],.17,2,12)
        for j in range(12):
            a=tau*j/12
            def at(r,t,b):
                return (x+r*cos(a+b),-12.388-t,-3.21+r*sin(a+b))
            m.loft([[at(r,t,b) for r,b in [(.197,-.18),(.197,.18),(.49,.232),(.49,-.232)]]
                    for t in (0,.032)],m.coats[4 if j%2==0 else 1])
            m.loft([[at(r,t,b) for r,b in [(.505,-.26),(.505,.26),(.58,.26),(.58,-.26)]]
                    for t in (-.11,.037)],m.coats[3 if j%3 else 2])
            u,v=x+.432*cos(a),-3.21+.432*sin(a)
            m.pipe([(u,12.401,v),(u,12.454,v)],.041,2,6)
        # Twin carved posts with tiers of snow, not flat triangular cutouts.
        for j in range(4):
            h=-3.04+.39*j
            width=.67-.113*j
            for i in range(7):
                a=i*tau/7+j*2.4
                start=len(m.vertices)
                u,v=x+side*.17,11.06
                m.blade([(u+width*t*cos(a),-v-width*t*sin(a),h+width*z,width*w,width*b)
                         for t,z,w,b in [(0,.18,.1,.07),(.6,.11,.32,.24),(1,-.19,.18,.12),(1.14,-.27,.018,.02)]],
                        m.coats[6 if j>1 or i%3==0 else 5],m.coats[4])
                m.joint(start,1,-3.18)
        m.jar(x+side*.17,11.06,-3.24,[(0,.195,1),(1.54,.088,4),(1.86,.02,6)],8)


def icefall(m):
    ice=m.key=='frost'
    # Fracture planes run up the body of the frost, then outwards into
    # sparse, elongated hexagonal prisms along the top edge of the pier.
    for i in range(-4,5):
        h=1.42+.71*cos(i*1.49)
        x=i*.233
        for j in range(3):
            a=j*2.4+i*.93
            start=len(m.vertices)
            length=h*(1 if j==0 else .54+.19*sin(i+a))
            w=.21 if j==0 else .136
            rings=[]
            for t,r in [(0,.78),(.34,1),(.72,.93),(.84,.89),(.94,.48),(1,.038)]:
                rings.append([(x+.47*t*cos(a)+r*w*cos(a+b*tau/6),
                               -11.18-.54*t*sin(a)-r*w*sin(a+b*tau/6),
                               -4.11+t*length+r*w*.36*cos(b*tau/6)) for b in range(6)])
            m.loft(rings,m.coats[4],[m.coats[k] for k in (4,5,6 if ice else 5,6,7 if i%3==0 else 6)])
            m.joint(start,5,x)
    for i in range(-9,10):
        x=i*.116
        length=.85+.48*sin(i*2.64)+.22*cos(i*4.34)
        start=len(m.vertices)
        m.jar(x,11.89+.081*sin(i*4),-4.19,[(-length,.009,6),(-length*.56,.058,6),
              (-.14,.087,5),(.04,.11,6),(.14,.059,6 if ice else 5)],6)
        m.joint(start,5,x)


def sea_fans(m):
    for side in (-1,1):
        start=len(m.vertices)
        def branch(x,d,z,angle,length,level):
            u,v=x+length*sin(angle),z+length*cos(angle)
            y=d+.14*sin(x*4.9+level)
            r=.026+.014*level
            m.pipe([(x,d,z),(.51*(x+u),y,z+.56*(v-z)),(u,y,v)],r,6 if level else 2,5)
            if level:
                for s in (-1,1):
                    branch(u,y,v,angle*.76+s*.51,length*(.63+.08*sin(level+s+x)),level-1)
            else:
                m.jar(u,y,v,[(0,.039,6),(.072,.083,2),(.151,.046,7)],5)
        branch(side*.75,11.11,-4.12,side*.26,.849,3)
        m.joint(start,3,-4.12)
    # Pearled mouths of the tube sponges face the overhead camera.
    for i in range(6):
        x,d=(i-2.5)*.352,11.31+.138*sin(i)
        h=-4.16+.68+.28*cos(i)
        for j in range(10):
            a=tau*j/10
            m.pipe([(x+.168*cos(a),d+.168*sin(a),h),
                    (x+.222*cos(a),d+.222*sin(a),h+.136+.04*sin(j))],.029,2 if j%2 else 7,5)


def anemones(m):
    for i in (-1,0,1):
        x=i*1.12
        h=-2.21-.25*abs(i)
        for j in range(4):
            frond(m,x,11.54,-3.51+.16*j,.61,j*2.4,6 if j%2 else 5)
        start=len(m.vertices)
        for j in range(12):
            a=j*tau/12
            def petal(r,t,b):
                return (x+r*sin(a+b),-11.84-t,h+r*cos(a+b))
            m.loft([[petal(r,t+u,b) for b,u in [(-w,0),(0,.055),(w,0),(0,-.043)]]
                    for r,w,t in [(.15,.16,-.024),(.31,.28,0),(.46,.19,.085),(.49,.064,.08)]],
                   m.coats[3],[m.coats[k] for k in (3,2 if j%2 else 6,2)])
        m.pipe([(x,11.88,h),(x,11.93,h)],.16,7,12)
        m.joint(start,9,x)
    for s in (-1,1):
        bloom_chain(m,s,12.27,-3.65,5)


def blast(m):
    for s in (-1,1):
        x=s*.86
        # Tapered chimney mouths, heat collars, and the ribbed heat shield.
        m.jar(x,10.72,-4.17,[(0,.35,0),(.41,.36,1),(.52,.33,2),(.56,.29,3),
              (1.42,.23,1),(1.61,.29,3),(1.72,.35,0),(1.85,.35,2),
              (1.89,.32,3),(1.9,.26,0),(1.62,.21,0),(1.59,.204,7)],12)
        for j in range(9):
            a=tau*j/9
            m.pipe([(x+.28*cos(a),10.72+.28*sin(a),-3.63),
                    (x+.245*cos(a),10.72+.245*sin(a),-2.63)],.046,3,6)
        for j in range(3):
            m.jar(x,10.72,-3.47+.31*j,[(0,.315-j*.018,0),(.037,.327-j*.018,2),
                      (.10,.315-j*.018,3),(.126,.28-j*.018,7)],9)
        m.pipe([(s*.81,10.81,-3.16),(s*.66,11.55,-3.18),(s*.52,11.71,-3.37),
                (s*.52,11.72,-3.76)],.124,1)
    for i in range(11):
        x=(i-5)*.184
        m.mould(x,11.68,[(-5.65,.082,.14,0,0),(-5.46,.079,.26,.06,2),(-4.67,.074,.21,.03,1),
                         (-4.59,.067,.16,.03,3)],.031)


def hydraulics(m):
    station=m.key in ('observatory','shipyard')
    base=-3.27 if station else -3.93
    for s in (-1,1):
        # Collars follow the sloping return pipes. Two independent hard lines
        # feed the fan saddle and are retained by a cleat at each bend.
        for j in range(6):
            y=10.72+.27*j
            h=base+.566-.14*max(0,y-11.71)
            m.pipe([(s*1.28,y,h),(s*1.28,y+.086,h)],.193,3 if j%3 else 2,9)
        for j in range(2):
            x=s*(1.53-.11*j)
            m.pipe([(x,10.31,base+.24),(x,10.58,base+.43),(x,12.27,base+.43),
                    (x,12.59,base+.24),(x,12.67,base-.12)],.048,3 if j else 2)
        for j in range(5):
            x=s*(.26+.236*j)
            m.mould(x,12.48,[(base-.66,.11,.1,-.28,0),(base-.32,.108,.26,0,1),
                             (base-.11,.084,.21,.07,2)],.047)
        # Kiln-like vent, teal vapor pipe, or the winglet of a comic skyline.
        if m.key in ('cyber','ink'):
            h=base+1.34
            for j in range(3):
                x=s*(.75+j*.193)
                m.mould(x,10.82,[(base+.18,.09,.36,0,0),(h+.17*j,.084,.38,0,1),
                                  (h+.22*j+.12,.07,.29,-.06,3),(h+.22*j+.17,.041,.19,-.09,7)],.041)
        elif m.key=='steam':
            for j in range(3):
                t=base+.64+j*.3
                m.pipe([(s*.77,11.84,t),(s*.92,12.33,t),(s*1.28,12.35,t),
                        (s*1.28,12.22,base+.43)],.062,2 if j%2 else 3)


def embellish(m):
    if m.key in ('japan','heliostat','sanctuary','greece','rome'):
        colonnade(m)
    elif m.key=='nordic':
        crest(m)
    elif m.key in ('frost','grotto'):
        icefall(m)
    elif m.key=='abyss':
        sea_fans(m)
    elif m.key=='springs':
        anemones(m)
    elif m.key=='forge':
        blast(m)
    else:
        hydraulics(m)
