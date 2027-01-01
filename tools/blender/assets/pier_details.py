"""Functional fittings on the quay. Metres in the outward facing bay.

Joints are baked by vertex index before the meshes are combined. The local
coordinates here are across the sill, outward, height (Blender X, -Y, Z).
"""
from math import cos, sin, tau, sqrt


def impeller(m,centres,h,d,up,r,n,turn):
    # A recessed fan and raked scimitar vanes. Only the vanes and hub turn.
    # Store the bearing in glTF so the shader uses this exact construction axis.
    m.spindle=[h,d,up,turn]
    front=sqrt(1-up*up)
    for x in centres:
        def point(a,w,t):
            v=sin(a)*w*r
            return (x+cos(a)*w*r,-d+v*up-t*r*front,h+v*front+t*r*up)

        def shell(rows,steps):
            m.loft([[point(tau*i/steps,w,t) for i in range(steps)] for w,t,k in rows],
                   m.coats[rows[0][2]],[m.coats[k] for w,t,k in rows[1:]])

        shell([(.68,-.94,0),(.97,-.53,1),(1,-.11,3),(.98,.09,1),
               (.89,.16,2),(.79,.16,3),(.78,-.04,0),(.69,-.12,0)],32 if m.ultra else 16)
        if m.ultra:
            # Individual retaining cleats cover the seam between the bronze
            # flange and the luminous throat. Negative spaces reveal the rotor.
            for j in range(12):
                a=tau*j/12
                width=.174 if j%3==0 else .094
                def cleat(t,w,span):
                    return [point(a+span*u,v,t) for u,v in
                            [(-1,w+.019),(-.78,w),(.78,w),(1,w+.019),
                             (1,.99),(.71,1.034),(-.71,1.034),(-1,.99)]]
                m.loft([cleat(-.12,.84,width),cleat(.177,.81,width),
                        cleat(.218,.848,width*.85)],m.coats[0],[m.coats[1],m.coats[2]])
                if j%3==0:
                    m.loft([[point(a+u,v,t) for u,v in [(-.09,.885),(.09,.885),(.09,.96),(-.09,.96)]]
                            for t in (.207,.231)],m.coats[7])
            # Continuous internal light race with a bevel and dark return.
            for j in range(16):
                a=tau*j/16
                m.loft([[point(a+s,b,c) for b,c in [(.763,-.02),(.795,-.02),(.795,.105),(.76,.11)]]
                        for s in (-.166,0,.166)],m.coats[7 if j%4 else 0])
        first=len(m.vertices)
        for i in range(n):
            a=tau*i/n
            rings=[]
            for w,j,b,t in [(.15,0,.24,.02),(.54,.18,.21,.03),(.74,.52,.13,.01)]:
                rings.append([point(a+j+u*b,w,t+v) for u,v in
                              [(-1,-.04),(.48,.07),(1,.07),(.93,-.016),(-1,-.08)]])
            m.loft(rings,m.coats[1],[m.coats[2 if i%2 else 3],m.coats[7 if i%3==0 else 2]])
        shell([(.295,-.09,0),(.26,.16,3),(.2,.21,2),(.144,.21,0),(.115,.24,7)],10)
        m.joint(first,7,x)


def flowers(m,x,d,h,r,k,tip):
    # Cupped flower with a faceted throat. The lifted outer tips catch skylight.
    start=len(m.vertices)
    for i in range(5):
        a=i*tau/5+x
        rings=[]
        for w,b,t in [(.06,.12,0),(.67,.42,.13),(1,.19,.53)]:
            rings.append([(x+r*(w*cos(a)-u*b*sin(a)),-d+r*(w*sin(a)+u*b*cos(a)),h+r*(t+v))
                          for u,v in [(-1,.11),(0,0),(1,.11),(0,-.17)]])
        m.loft(rings,m.coats[k],[m.coats[k],m.coats[tip]])
    m.jar(x,d,h,[(0,r*.29,4),(.38*r,r*.29,7),(.50*r,r*.125,7)],6)
    m.joint(start,1,h-.48)


def frond(m,x,d,h,length,angle,k,kind=1):
    # Spined leaf, tapered at both ends. Splay along the available faces.
    start=len(m.vertices)
    m.blade([(x+length*t*cos(angle),-d-length*t*sin(angle),h+length*z,
              length*w,length*w*.42) for t,z,w in
             [(0,0,.026),(.25,.57,.17),(.57,.74,.128),(.87,.64,.018)]],
            m.coats[k],m.coats[4])
    m.joint(start,kind,h)


def garland(m):
    key=m.key
    garden=key in ('heliostat','sanctuary')
    if garden:
        x,d,h,r=.37,11.38,-3.94,.37
    elif key=='japan':
        x,d,h,r=-.86,11.27,-3.24,.28
    else:
        x,d,h,r=.04,11.77,-3.37,.38
    for j in range(7):
        frond(m,x,d,h-.13,.65+.21*cos(j*2.7),2.4*j,5 if j%3 else 4)
    # Pearl pink in the grove, poppies in the gardens and the Roman court.
    for j in range(3):
        a=j*2.4+.84
        u,v,w=x+.34*cos(a),d+.29*sin(a),h+.46+.15*cos(a)
        start=len(m.vertices)
        m.pipe([(x,d,h-.22),(u,v,w)],.043,5,5)
        m.joint(start,1,w-.48)
        colour={'japan':3,'rome':3,'heliostat':2}.get(key,6)
        flowers(m,u,v,w,r*(1-.13*j),colour,2 if key!='sanctuary' else 6)
    if key=='japan':
        for j in range(7):
            frond(m,.82,10.79,-2.61,.71+.14*cos(j),j*2.4,6 if j%2 else 5)
    if key=='rome':
        # Spilling grapevines over the amphorae.
        for side in (-1,1):
            for j in range(5):
                frond(m,side*1.07,11.42,-2.54,.56+.17*sin(j),j*2.4,5 if j%2 else 6)


def pennant(m):
    # Woven wool on two brass clasps, tucked between the shields.
    for side in (-1,1):
        m.pipe([(side*.29,12.16,-3.29),(side*.29,12.67,-3.29)],.071,3)
    m.pipe([(-.52,12.63,-3.29),(.52,12.63,-3.29)],.075,2)
    first=len(m.vertices)
    rows=[(0,.41,3),(.16,.42,3),(.24,.42,2),(.62,.42,4),
          (.88,.41,4),(1.05,.42,3),(1.48,.036,4)]
    m.loft([[(x*w,-12.63-.052*cos(t*5+x)-v,-3.29-t) for x,v in
             [(-1,0),(0,.055),(1,.04),(1,-.008),(0,.007),(-1,-.048)]]
            for t,w,k in rows],m.coats[3],[m.coats[k] for t,w,k in rows[1:]])
    for s in (-1,1):
        m.pipe([(0,12.77,-3.56),(s*.238,12.78,-3.98),(0,12.76,-4.27)],.039,2,5)
        m.pipe([(s*.327,12.71,-3.54),(s*.31,12.74,-4.35)],.036,3,5)
    m.joint(first,4,-3.29)


def reef(m):
    # Ribbon kelp rooted behind the sponges. Each tapers and curls in the surge.
    for i in range(13):
        x=.141*(i-6)
        h=1.17+.54*sin(3.83*i)+.45*abs(x)
        first=len(m.vertices)
        rings=[]
        for j in range(6):
            u=j/5
            w=.122*(.19+sin(u*2.91))
            y=-11.76-.27*sin(u*3.2+i*.55)*u
            rings.append([(x+.46*x*u+.13*sin(i+6*u)+a*w,y+b*w,-4.13+h*u)
                          for a,b in [(-1,0),(.3,.5),(1,.21),(.25,-.41)]])
        m.loft(rings,m.coats[4],[m.coats[k] for k in [4,5,5,2,7 if i%3==0 else 2]])
        m.joint(first,3,-4.13)


def ice(m):
    # Clear secondary blades along the outer ledge, each with a sloping crown.
    for i in range(9):
        x=.232*(i-4)
        first=len(m.vertices)
        h=.73+.64*cos(i*1.87)**2
        for s in (-1,1):
            length=h*(.68+.21*s) if m.key=='frost' else h*(.75+.29*s)
            rings=[]
            for t,w in [(0,.106),(.74,.132),(.92,.094),(1,.012)]:
                rings.append([(x+.33*t*x+w*cos(j*tau/5),-11.51-s*.13-.21*t+w*sin(j*tau/5),
                               -4.18+length*t+.28*w*cos(j*tau/5)) for j in range(5)])
            m.loft(rings,m.coats[4],[m.coats[k] for k in [5,6,7 if i%3==0 else 6]])
        m.joint(first,5,x)


def outfit(m):
    k=m.key
    if k in ('japan','heliostat','sanctuary','rome','greece'):
        garland(m)
    elif k=='nordic':
        pennant(m)
    elif k=='abyss':
        reef(m)
    elif k in ('grotto','frost'):
        ice(m)
    elif k=='observatory':
        impeller(m,[0],-2.24,12.07,.91,.84,9,.88)
    elif k=='shipyard':
        impeller(m,[-.692,0,.692],-2.8,12.75,0,.31,5,1.53)
    elif k=='cyber':
        impeller(m,[-.6,.6],-2.96,12.14,.86,.54,7,1.32)
    elif k=='ink':
        impeller(m,[0],-2.98,12.23,.7,.9,5,-.83)
    elif k=='steam':
        impeller(m,[0],-3.13,12.68,.22,.71,8,-.52)
    elif k=='forge':
        # Refractory brick jaws and copper collars around the hot runnels.
        for i in (-2,0,2):
            for j in range(3):
                m.mould(.407*i,11.11+.291*j,[(-4.14,.19,.16,0,0),
                        (-3.82,.198,.16,0,1),(-3.74,.146,.11,0,2)],.06)
        for s in (-1,1):
            for j in range(5):
                first=len(m.vertices)
                m.jar(s*.407+.091*sin(2.4*j),11.74+.117*cos(j),-3.8+j*.253,
                      [(0,.04,5),(.114,.077,7),(.24,.016,7)],5)
                m.joint(first,6,j+.31*s)
