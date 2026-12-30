"""Small architecture and planting tied to the landings in the coastal sculptures."""
from math import cos, sin, tau, pi
from random import Random

HUES={
    'japan':('416733','bdd854','fff0dd'),
    'greece':('436960','a7bd71','d95088'),
    'rome':('546828','bac75d','ff925b'),
    'nordic':('255354','639c99','b3d8fb'),
    'springs':('1daa75','cbf749','ff81b7'),
    'cyber':('074052','14aaa2','f96dcb'),
    'ink':('164474','14b798','ff8050')
}


def leaf(mesh,mat,x,y,z,a,length,width,lift,curl):
    """Folded, tapered leaf with an off-centre vein and a bent tip."""
    u,v=cos(a),sin(a)
    k=len(mesh.vertices)
    for t,b,h in ((0,0,0),(.46,-1,.29),(.39,0,1),(.48,.86,.12),(1,0,0)):
        mesh.vertices.append((x+t*length*u-b*width*v,y+t*length*v+b*width*u,z+t*lift+h*curl))
    for tri in ((0,1,2),(0,2,3),(1,4,2),(2,4,3)):
        mesh.face(tuple(k+i for i in tri),mat)


def bed(mesh,colors,x,y,z,size,angle,bloom=True):
    for i in range(10):
        a=i*2.4+angle
        reach=size*(.87+.28*cos(i+angle))
        h=size*(.29+.062*i)
        leaf(mesh,colors['Bud' if i>6 else 'Frond'],x,y,z,a,reach,.16*size,h,size*.34)
    if bloom:
        for i in range(5):
            leaf(mesh,colors['Blossom'],x,y,z+.84*size,i*tau/5+angle,
                 size*.51,size*.23,size*.16,size*.20)


def fir(mesh,colors,post):
    post(0,0,[(-.33,.24),(3.92,.057)],'Cedar',7)
    for j in range(5):
        h=.82+.73*j
        r=1.09-.172*j
        post(0,0,[(h-.1,.69*r),(h+.93,.046)],'Foliage',7)
        for i in range(8):
            a=tau*i/8+1.81*j
            extent=r*(1.09+.18*cos(a*3+.73*j))
            dz=-.9+.155*sin(i*1.7-j)
            leaf(mesh,colors['Frond' if i%2 else 'Leaves'],0,0,h+.64,a,extent,.37*r,dz,.23)
            if (i+j)%5:
                leaf(mesh,colors['Snow'],0,0,h+.79,a,extent*.94,.355*r,dz,.29)


def hillside(style,k,place,box,post,mesh,colors):
    """A chain of low headlands with open sea between them, above the 5.2 m water."""
    rng=Random('headland/'+style+str(k))
    # Vary shore setbacks and leave one open channel on every approach.
    for index,x in enumerate((-18,-6,9,20)):
        if index==(k+2)%4:
            continue
        y=rng.uniform(26.2,31.7)+(2.45 if style=='greece' else 0)
        h=rng.uniform(6.78,10.15)
        cap='Snow' if style=='nordic' else 'Moss'
        with place(x+rng.uniform(-1.6,1.6),y,0,rng.uniform(-.51,.51)):
            # An asymmetric spur runs back into the hillside. Break up the
            # waterline with flatter ledges and an eroded talus apron.
            shore=[]
            for j in range(10):
                a=tau*j/10
                r=rng.uniform(.91,1.16)
                shore.append((cos(a)*r,sin(a)*r))
            rings=[[(u*w+shift,v*d+back,z) for u,v in shore]
                   for z,w,d,shift,back in ((3,8.35,8.18,-.9,2.1),(5.63,7.77,6.81,0,1.94),
                                              (h-.48,6.12,6.04,.26,1.64),(h,5.51,5.3,.27,1.53))]
            mesh.loft(rings,colors['Basalt'],[colors['Basalt'],colors['Basalt'],colors[cap]])
            for i in range(5):
                a=pi*(1.17+.162*i)
                u,v=6*cos(a),1.25+5.73*sin(a)
                z=rng.uniform(5.5,h-.24)
                mesh.lathe([(u,v,4.8,2.41,1.81),(u+.38,v,z,1.46,1.11),
                            (u,v+.25,z+.37,1.08,.89)],colors['Basalt'],5,
                           bands=[colors['Basalt'],colors[cap if i%2 else 'Terrace']])
            if style=='nordic':
                for i in range(17):
                    u,v=rng.uniform(-3.3,3.3),rng.uniform(-1.9,3.8)
                    r=rng.uniform(.52,1.29)
                    mesh.lathe([(u,v,h-.12,.21,.21),(u,v,h+.5,r,r),
                                (u,v,h+1.7*r,.63*r,.66*r),(u,v,h+4.2*r,.035,.035)],
                               colors['Foliage'],7,bands=[colors['Foliage'],colors['Frond'],colors['Snow']])
                continue
            japan=style=='japan'
            village=(index+2*k)%3
            for j in range(village+2):
                u=3.12*(-.5 if j%2 else .5)
                v=(2.65 if j>1 else -.56)+rng.uniform(-.39,.31)
                with place(u,v,h-.14,rng.uniform(-.13,.13),rng.uniform(.74,.97)):
                    t=rng.uniform(1.46,2.68)+(.97 if j>1 else 0)
                    box(0,0,0,2.52,2.7,t,'Silk' if style!='rome' else 'Terrace')
                    for dx in (-.62,.62):
                        box(dx,-1.36,t-.97,.43,.09,.63,'Light' if japan else 'Shadow')
                    if style=='greece' and j==village and index%2:
                        post(0,0,[(t-.06,1.26),(t+.42,1.14),(t+1.1,.42)],'Lacquer',8)
                    else:
                        mesh.loft([[(-w,-d,t+z),(w,-d,t+z),(w,d,t+z),(-w,d,t+z)]
                                   for z,w,d in ((-.06,1.56,1.61),(.81,1.02,.12))],colors['Roof'])
            for j in range(4):
                u,v=(-1 if j%2 else 1)*rng.uniform(3.2,4.09),rng.uniform(.25,3.08)
                r=rng.uniform(.69,1.35)
                if japan:
                    post(u,v,[(h-.1,.18),(h+1,.15),(h+1.32,1.17*r),
                              (h+2.03*r,.42)],'Foliage',6)
                else:
                    post(u,v,[(h-.16,.4),(h+1,.61),(h+3.46*r,.14)],'Frond',6)


def landings(style,mesh,colors,place,box,post,pole):
    for k in range(4):
        with place(0,0,0,k*pi/2):
            if style=='nordic' and k==3:
                continue  # Keep the ship's berth clear.
            for s in (-1,1):
                for i in range(5):
                    bed(mesh,colors,s*(2.27+.54*i),13.11+.18*i+.22*sin(k+i),7.58,
                        .39+.24*cos(i*1.94+k)**2,k+.7*i,style!='nordic' and i%2==0)
            if style=='rome':
                for s in (-1,1):
                    for j in range(5):
                        bed(mesh,colors,s*(6.47+1.97*j),13.86,7.88,.58,j+k)
    if style=='japan':
        with place(-17,0,7.65,1.03):
            for level in range(3):
                w=2.02-.29*level
                for side in range(4):
                    with place(0,-0,.45+level*2.15,side*pi/2):
                        for i in range(-4,5):
                            box(i*(w+.32)/4,-w-.375,.18,.072,.077,.45,'Lacquer')
                        box(0,-w-.375,.61,2*w+.8,.094,.069,'Gold')
                        for sign in (-1,1):
                            # Stepped bracket arms supporting the swept eaves.
                            for j in range(3):
                                box(sign*(w-.12),-w-.15-.089*j,1.33+.13*j,.27+.13*j,
                                    .57+.18*j,.142,'Lacquer' if j%2==0 else 'Gold')
    if style=='greece':
        for x,y,a,s in ((17,0,-1.1,1),(0,-17,pi,.48)):
            with place(x,y,7.65,a,s):
                for i in range(10):
                    with place(0,0,0,i*tau/10):
                        box(0,2.7,4.66,1.64,.81,.16,'Lacquer')
                        for j in (-1,0,1):
                            box(j*.49,3.18,4.62,.23,.27,.25,'Gold')
                        # Pairs of gilt tendrils around the blue tiled dome.
                        for sign in (-1,1):
                            pole([(0,3.39,5.51),(.36*sign,2.9,5.71),
                                  (.24*sign,2.47,5.91),(0,2.29,6)],.049,'Gold',5)
    if style=='rome':
        for side in (-1,1):
            with place(side*18.54,0,7.65,pi/2):
                for i in range(8):
                    x=(i-3.5)*3.76
                    box(x,0,4.48,.46,1.71,.69,'Cornice',.061)
                    box(x,0,5.26,3.61,1.49,.121,'Roof')
                    box(x,0,5.76,3.61,1.49,.12,'Roof')
                    for j in range(4):
                        box(x+(j-1.5)*.81,0,5.49,.14,1.5,.19,'Cornice')
    if style=='nordic':
        for x,y,a,s in ((-17,0,.06,.94),(0,17,0,.81),(0,-17,pi,.52)):
            with place(x,y,7.65,a,s):
                for sign in (-1,1):
                    with place(0,0,0,pi if sign<0 else 0):
                        for i in range(6):
                            t=i*1.2-3
                            box(2.84,t,1.54,.12,.87,.94,'Terrace')
                            for v in (-.217,.217):
                                box(2.92,t+v,1.64,.095,.34,.69,'Light')
                            pole([(3.55,t-.47,.44),(2.77,t+.47,2.68)],.091,'Gold',5)
                        pole([(3.54,-3.67,2.29),(3.54,3.67,2.29)],.15,'Terrace')
                        for i in range(13):
                            t=3.56-i*.59
                            post(3.47,t,[(1.36+.45*sin(i)**2,.014),(2.3,.12)],'Snow',6)
                post(.83,.96,[(5.33,.41),(7.5,.38),(7.69,.55),(7.91,.54)],'Masonry',8)
                post(.83,.96,[(7.9,.37),(7.93,.35)],'Shadow',8)
