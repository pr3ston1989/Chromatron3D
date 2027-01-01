"""Neon canal, boiler works, pinwheel archipelago and a city printed in ink.
Run in Blender. All instances are transformed into one mesh before baking.
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
kit=import_module('heritage-courts')
import court_gardens as garden
import court_islands as islands
place,box,post,pole,chip=kit.place,kit.box,kit.post,kit.pole,kit.chip
# Bedrock, cut stone, arris, paving, berm, timber, paint, tiles, foliage, tips, sea.
TOWNS={
 'cyber':'101623 263251 5488a2 243451 12192d 103451 c8327f 3c4780 102635 178c97 132443',
 'steam':'261e28 704334 d59552 613d2b 363036 43241a 03605d a45629 184644 547141 195450',
 'springs':'8f4856 f4aa55 fff1b6 d88851 79c44d a55334 ff4259 0775e1 129e65 a6ea39 249cee',
 'ink':'121131 235092 81d6e5 f39138 253261 171127 f02b3b 4166ce 114278 66cfc9 205294'
}


def pigment(name,hexed,metal=0,rough=.52,glow=0):
    if name in kit.colors:
        kit.colors[name].name='Unused '+name
    c=tuple((int(hexed[i:i+2],16)/255)**2.2 for i in (0,2,4))
    kit.colors[name]=kit.paint(name,c,metal,rough,glow)


def disk(x,y,z,r,depth,mat,n=24):
    pole([(x,y,z),(x,y-depth,z)],r,mat,n)


def ring(x,y,z,r,gauge,mat,n=32):
    pole([(x+r*cos(tau*j/n),y,z+r*sin(tau*j/n)) for j in range(n+1)],gauge,mat,6)


def plate(x,y,z,w,d,h,cut,material):
    def row(t,a,b,c):
        return [(x+u,y+v,z+t) for u,v in ((-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),
                                           (a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c))]
    w*=.5
    d*=.5
    cut=min(cut,w*.6,d*.6)
    bevel=min(.105,cut*.4,h*.3)
    kit.mesh.loft([row(0,w,d,cut),row(h-bevel,w,d,cut),row(h,w-bevel,d-bevel,cut)],
                  kit.colors[material])


def base():
    box(0,0,0,148,148,5.2,'Water')
    for w,h,t,m in ((23.8,3,3.8,'Basalt'),(23.95,6.8,.22,'Cornice'),(23.61,7.02,.58,'Masonry'),
                    (23.64,7.6,.15,'Moss' if style=='springs' else 'Terrace'),
                    (20.88,7.75,.39,'Masonry'),(20.64,8.14,.16,'Terrace')):
        plate(0,0,h,w,w,t,1,m)
    for k in range(4):
        with place(0,0,0,k*pi/2):
            for i in range(-10,11):
                box(i*1.01,10.96,7.74,.982,1.22,.066,'Moss' if style=='springs' else 'Terrace',.022)
                if i%3==0:
                    box(i*1.01,10.46,7.81,.53,.092,.032,'Light')
            # Crossings between the playing deck and the four local workshops.
            for x in (-5.85,5.85):
                plate(x,11.67,4.9,8.09,.81,2.96,.28,'Basalt')
                plate(x,11.67,7.85,8.13,.91,.26,.27,'Cornice')
                for i in (-3,-1,1,3):
                    box(x+i,11.74,8.11,.65,.31,.06,'Gold')
            box(0,13.07,6.89,3.85,3.9,.75,'Masonry')
            for i in range(8):
                box(0,11.8+.405*i,7.62,3.75,.39,.188,'Terrace',.04)
            for x in (-1.84,1.84):
                for i in (11.7,13.2,14.7):
                    post(x,i,[(6.76,.17),(8.44,.14),(8.61,.21)],'Cedar',8)
                    post(x,i,[(8.6,.19),(8.78,.17)],'Light',8)
                pole([(x,11.71,8.38),(x,14.68,8.38)],.088,'Gold')
            plate(0,17.92,3.5,13.21,7.32,3.75,1.4,'Basalt')
            plate(0,17.92,7.24,13.01,7.18,.27,1.35,'Cornice')
            plate(0,17.92,7.5,12.76,7,.28,1.33,'Moss' if style=='springs' else 'Terrace')


def skyscraper(floors,scale=1,far=False):
    ink=style=='ink'
    casing='Ink' if ink else 'Basalt'
    w=3.63*scale
    h=floors*.79
    plate(0,0,0,w,w,h,.44,casing)
    for i in range(floors):
        z=i*.79
        plate(0,0,z,w+.14,w+.14,.29,.45,'Masonry' if i%4 else 'Roof')
        if far and i%2:continue
        for j in range(4 if not far else 2):
            with place(0,0,z,j*pi/2):
                for p in range(-1,2):
                    if rand()<.36:continue
                    box(p*w*.253,-w*.5,.37,w*.193,.052,.25,'Light' if rand()>.27 else 'Sign')
    for x in (-1,1):
        for y in (-1,1):
            box(x*(w*.5-.24),y*(w*.5-.24),0,.19,.19,h+.48,'Cornice' if not ink else 'Ink')
    for i in range(3):
        plate(0,0,h+i*.41,w*(1.09-i*.22),w*(1.09-i*.22),.45,.49,
              ('Cornice',casing,'Roof')[i])
    post(0,0,[(h+1,.32),(h+1.6,.31),(h+1.71,.12),(h+3,.048)],'Gold')
    post(0,0,[(h+2.94,.11),(h+3.26,.078)],'Sign',6)


def transit():
    # The rail runs across the dock. Its pylons straddle the water.
    for s in (-1,1):
        # A portal over the line and a safety rail on the access stair.
        for side in (-1,1):
            box(s*12.28,16.9+side*1.76,4.5,.51,.44,7.69,'Masonry',.041)
            box(s*12.28,16.9+side*1.98,9,.25,.079,2.48,'Sign')
        plate(s*12.28,16.9,12.11,.89,4.46,.39,.2,'Cornice')
        box(s*12.28,16.9,12.5,.69,3.67,.092,'Light')
    for x in range(-32,33,8):
        plate(x,16.9,3,1.48,2.31,5.9,.38,'Masonry')
        box(x,16.9,8.72,2.13,3.01,.31,'Basalt')
    box(0,16.9,9,82,2.93,.34,'Basalt')
    for y in (15.68,18.12):
        box(0,y,9.21,82,.31,.26,'Cornice')
        box(0,y-.21,9.26,82,.14,.08,'Light')
    for x in range(-32,33,2):
        box(x,16.9,9.34,.23,2.14,.13,'Roof')
    for j in range(-1,2):
        x=j*4.04
        plate(x,16.9,9.57,3.96,2.01,.33,.32,'Train dark')
        plate(x,16.9,9.88,3.92,2.1,1.12,.31,'Train')
        plate(x,16.9,10.19,3.96,2.13,.58,.33,'Train dark')
        for side in (-1,1):
            for i in range(-2,3):
                box(x+i*.64,16.9+side*1.064,10.29,.49,.032,.34,'Train light')
            box(x,16.9+side*1.08,9.99,3.2,.036,.064,'Train light')
        plate(x,16.9,10.98,2.57,1.44,.15,.25,'Train dark')
    for side in (-1,1):
        for i in (0,1,2):
            plate(side*(6.36+i*.51),16.9,9.68,1.06,2.02-i*.31,1.25-i*.34,.29,
                  'Train dark' if i==1 else 'Train')
        box(side*7.91,16.9,9.81,.064,1.03,.22,'Train light')


def relay(sign):
    skyscraper(7,1.33)
    # An open phased array replaces the short aerial on the west relay.
    with place(0,0,6.83,pi*.36):
        post(0,0,[(-.78,1.21),(.28,1.013),(.52,.67),(1.02,.52)],'Roof',10)
        for s in (-1,1):
            pole([(s*.29,0,.42),(s*1.83,0,1.13),(s*2.81,0,2.741)],.236,'Masonry',6)
            pole([(s*1.74,-.16,1.161),(s*2.78,-.16,2.771)],.063,'Sign',5)
        for r,c in ((1.978,'Masonry'),(1.69,'Light')):
            pole([(r*cos(i*tau/24),0,2.956+r*sin(i*tau/24)) for i in range(25)],
                 .162 if c=='Masonry' else .067,c,8)
        for j in range(12):
            t=j*pi/6
            pole([(r*cos(t),0,2.956+r*sin(t)) for r in (1.66,2.32 if j%3==0 else 2.134)],
                 .092,'Light' if j%3==0 else 'Roof',6)
        for i in range(7):
            x=(i-3)*.338
            h=.37+cos((i-3)*.61)**2*1.49
            box(x,0,1.356,.126,.112,1.61,'Basalt')
            box(x,-.073,2.889-h*.5,.176,.198,h,'Sign' if i%3 else 'Light',.033)
    # Freestanding circular sign attached to the front of the radio mast.
    for side in (-1,1):
        box(side*1.7,-2.46,1.6,.21,.63,4.3,'Cedar')
    plate(0,-2.8,1.61,4.14,.42,4.13,.19,'Basalt')
    disk(0,-3.01,3.65,1.97,.11,'Cedar')
    for s in (-1,1):
        for i in range(2):
            x=s*(1.4+i*.44)
            post(x,1.71,[(6.71,.16),(7.36,.16),(7.57,.087),(9.53-i*.51,.064)],'Masonry')
            post(x,1.71,[(9.53-i*.51,.092),(9.86-i*.51,.076)],'Sign' if i else 'Light')
        for j in range(3):
            pole([(2.17*s,1.53,6.21+j*.27),(2.84*s,1.53,6+j*.27),
                  (3.4*s,1.53,4.42+j*.27),(4.38*s,1.53,3.55+j*.27)],.13,'Roof')
        box(2.48*s,0,6.28,.19,4.01,.083,'Sign')
    for i in range(7):
        x=i*.41-1.23
        box(x,-1.19,6.81,.18,1.26,.105,'Light' if i%2 else 'Roof')
    ring(0,-3.15,3.65,1.77,.091,'Sign')
    for i in range(3):
        x=-.82+i*.69
        pole([(x,-3.16,3.05),(x+.34*sign,-3.16,3.64),(x,-3.16,4.25)],.108,'Light')
    for side in (-1,1):
        for i in range(3):
            y=(i-1)*1.61
            post(4.16*side,y,[(0,.63),(3.8-i*.66,.63),(4.1-i*.66,.481)],'Masonry')
            post(4.16*side,y,[(3.7-i*.66,.652),(3.96-i*.66,.62)],'Sign')
        pole([(side*1.94,1.43,5.4),(side*3.96,1.43,4.8),(side*4.16,1.43,2.75)],.21,'Gold')


def cog(r,teeth,outer,spoke):
    # Local XZ wheel centred at the axle. Its whole material turns as one.
    disk(0,.1,0,r*.23,.43,spoke)
    ring(0,0,0,r*.86,r*.115,outer,teeth*2)
    for i in range(teeth):
        a=i*tau/teeth
        c,s=cos(a),sin(a)
        if i%3==0:
            pole([(0,0,0),(.86*r*c,0,.86*r*s)],r*.071,spoke,6)
        kit.mesh.loft([[(r*(u*c-v*s),y,r*(u*s+v*c)) for u,v in
                       ((.88,-.099),(1.073,-.077),(1.073,.077),(.88,.099))]
                       for y in (-.11,.11)],kit.colors[outer])


def wheelhouse(k):
    # An inspection hatch with concentric rings, crossed steam pipes and sockets.
    for h,r,m in ((5.76,1.59,'Cedar'),(5.96,1.45,'Gold'),(6.11,1.3,'Lacquer'),(6.29,.89,'Roof')):
        post(0,.22,[(h,r),(h+.24,r*.96)],m,24)
    for i in range(12):
        a=tau*i/12
        post(1.43*cos(a),.22+1.43*sin(a),[(5.96,.104),(6.13,.089)],'Masonry',6)
        pole([(.94*cos(a),.22+.94*sin(a),6.31),(.28*cos(a),.22+.28*sin(a),6.56)],.063,'Gold',5)
    for side in (-1,1):
        for j in range(3):
            y=-.9+.43*j
            pole([(1.46*side,y,5.78),(1.96*side,y,6.35),(2.55*side,y,6.35),
                  (2.84*side,y,5.81),(2.84*side,y,2.96),(3.48*side,y,2.45)],.118,'Gold' if j==1 else 'Masonry')
        for h in (1,3.8):
            box(side*2.39,.4,h,.29,3.24,.27,'Roof',.04)
    for x in (-1.71,-.56,.56,1.71):
        box(x,2.08,2.82,.81,.19,1.41,'Shadow',.03)
        for j in range(5):
            box(x,2.2,2.92+.26*j,.85,.21,.084,'Roof')
    if k%2==0:
        pole([(-1.88,1.53,5.57),(-1.88,1.53,6.75),(1.88,1.53,6.75),(1.88,1.53,5.57)],.123,'Lacquer')


def exchanger():
    # South quay. The inspection side faces the player. A horizontal
    # tube bundle bridges the two vertical drums through flanged elbows.
    # Two footings carry the vessel above the return lines.
    for s in (-1,1):
        plate(s*2.15,0,-.04,1.56,3.56,1.01,.26,'Roof')
        for h in (.18,.72):
            plate(s*2.15,0,h,1.72,3.62,.118,.26,'Gold')
        pole([(s*2.18,.17,.46),(s*.38,.17,.46),(s*.38,.17,1.26)],.175,'Lacquer')
    with place(0,0,.934):
        bundle()


def bundle():
    plate(0,.1,0,6.23,3.8,.29,.49,'Cedar')
    plate(0,.1,.25,6.06,3.62,.17,.42,'Roof')
    for x in (-2.21,0,2.21):
        plate(x,.12,.42,.49,2.06,1.04,.144,'Terrace')
        plate(x,.12,1.35,.61,2.29,.17,.16,'Gold')
    pole([(-2.87,.06,1.57),(2.87,.06,1.57)],.91,'Shadow',20)
    for j in range(16):
        a=tau*j/16
        y,z=.06+.918*cos(a),1.57+.918*sin(a)
        pole([(-2.59,y,z),(2.59,y,z)],.122,'Lacquer' if j%4 else 'Gold',8)
    for s in (-1,1):
        for a,b,r,c in ((.73,.91,1.06,'Gold'),(1.71,1.85,1.061,'Roof'),(2.26,2.57,1.12,'Gold'),
                        (2.57,2.8,.94,'Lacquer'),(2.8,2.92,.71,'Roof')):
            pole([(s*a,.06,1.57),(s*b,.06,1.57)],r,c,18)
        for j in range(10):
            a=tau*j/10
            pole([(s*u,.06+1.018*cos(a),1.57+1.018*sin(a)) for u in (2.49,2.65)],.073,'Masonry',6)
        pole([(s*2.83,.06,1.57),(s*3.23,.06,1.57),(s*3.23,.06,2.81),
              (s*3.48,.06,3.07),(s*4.2,.06,3.07)],.231,'Gold',10)
        for j in (-1,1):
            v=.06+j*.48
            pole([(s*1.41,v,2.26),(s*1.41,v,2.64),(s*1.67,v,2.89),
                  (s*2.51,v,2.89),(s*2.71,v,2.69),(s*2.71,v,2.04)],.094,'Masonry',8)
        # Service steps and a pair of brass retaining rails.
        for i in range(5):
            box(s*2.16,-1.23+.251*i,.39,1.45,.213,.082,'Cornice')
        for x in (1.29,2.88):
            pole([(s*x,1.68,.37),(s*x,1.68,1.25),(s*x,-1.47,1.25),(s*x,-1.47,.37)],.064,'Gold')
    disk(0,1.84,1.57,.28,1.24,'Roof',14)
    with place(0,1.52,1.57):
        cog(1.1,18,'Flywheel 2','Axle 2')
    disk(0,1.95,1.57,.187,.173,'Gold',10)


def boiler(k):
    if k==2:
        exchanger()
    else:
        wheelhouse(k)
    for x in (-4.2,4.2):
        post(x,.64,[(0,1.55),(.39,1.55),(.57,1.31),(3.5,1.31),(3.99,.85),(4.11,.75)],'Lacquer',16)
        for h in (.33,1.47,3.22):
            post(x,.64,[(h,1.39),(h+.165,1.39)],'Gold',16)
        if k!=2:
            for side in (-1,1):
                pole([(x+side*.77,.64,3.91),(x+side*.77,.64,4.67),(x*.64,.64,5.36),
                      (x*.47,.64,5.36)],.184,'Roof')
        for j in range(7):
            a=pi*(1+j/6)
            post(x+1.334*cos(a),.64+1.334*sin(a),[(1.68,.065),(3.04,.065)],'Light',6)
        if k==2:
            for j in range(-2,3):
                a=pi*.5+.32*j
                post(x+1.332*cos(a),.64+1.332*sin(a),[(1.73,.064),(2.93,.061)],'Light',6)
            for j in range(8):
                a=j*pi/4
                post(x+.552*cos(a),.64+.552*sin(a),[(5.19,.063),(5.87,.066)],'Gold',5)
            post(x,.64,[(6.38,.568),(6.56,.618)],'Lacquer',12)
        post(x,.64,[(4,.71),(4.47,.65),(4.71,.51),(6.4,.51),(6.72,.69),(6.86,.69)],'Masonry')
        post(x,.64,[(6.78,.74),(6.92,.74),(6.95,.49)],'Gold')
        post(x,.64,[(6.952,.53),(6.96,.53)],'Shadow')
    if k==2:
        return
    box(0,.22,.02,4.83,3.65,5.59,'Cedar',.13)
    for h in (.42,4.91,5.57):
        plate(0,.22,h,5.08,3.9,.21,.42,'Roof')
    for z in (.79,1.81,2.83,3.85):
        for x in (-2,-1,0,1,2):
            box(x,-1.62,z,.71,.13,.71,'Shadow')
            box(x,-1.73,z,.54,.11,.56,'Light')
    with place(0,-2.12,3.11):
        cog(2.42,24,'Flywheel '+str(k),'Axle '+str(k))
    disk(0,-2.51,3.11,1.03,.25,'Gold')
    disk(0,-2.76,3.11,.88,.04,'Dial')
    for i in range(12):
        a=tau*i/12
        pole([(.65*cos(a),-2.85,3.11+.65*sin(a)),(.8*cos(a),-2.85,3.11+.8*sin(a))],.038,'Shadow',5)
    pole([(.15,-2.86,3.22),(-.49,-2.86,2.75)],.055,'Lacquer')
    disk(0,-2.86,3.11,.12,.128,'Roof')

def pom(x,y,z,r,material):
    mesh=kit.mesh
    # A distant island cap needs a round silhouette, a berry does not.
    rings=((-1,.33),(-.43,.88),(.21,1),(.72,.74),(.95,.33)) if r>.32 else ((-.81,.46),(.06,1),(.83,.45))
    mesh.lathe([(x,y,z+r*h,r*w,r*w) for h,w in rings],kit.colors[material],10 if r>.32 else 6)


def candy_tree():
    kit.mesh.cable([(0,0,-.29,.35),(.21,0,.68,.26),(-.12,.14,1.57,.22),(.08,0,2.4,.15)],
                   kit.colors['Cedar'],8)
    for j in range(4):
        x,y=.63*cos(2.4*j),.51*sin(2.4*j)
        pole([(0,0,1.03),(x,y,2.09+j*.31)],.117,'Cedar',6)
        pom(x,y,2.09+j*.31,.98,'Foliage' if j<2 else 'Leaves')
    pom(.09,.1,3.54,.87,'Bud')
    for j in range(19):
        a=j*2.4
        h=1.99+.09*j
        r=.86-.019*j
        garden.leaf(kit.mesh,kit.colors['Bud' if j%3==0 else 'Frond'],r*cos(a),r*sin(a),
                    h,a,.804,.382,-.42,.34)
    for i in range(9):
        x,y=cos(i*2.4),sin(i*2.4)
        r=1.35-i*.054
        pom(r*x,r*y,1.86+i*.23,.204,'Lacquer' if i%2 else 'Gold')
        pole([(r*x,r*y,1.95+i*.23),(.61*x,.61*y,2.35+i*.21)],.048,'Frond',4)


def bell():
    # Coiled pedestal, scalloped flower bell and a pair of white stamens.
    pole([(.32*cos(j*.63),.32*sin(j*.63),.088*j) for j in range(20)],.089,'Gold',5)
    post(0,0,[(1.56,.31),(1.72,.87),(1.91,.94),(2.19,.67),(2.31,.33)],'Lacquer',12)
    for i in range(7):
        a=tau*i/7
        pom(.76*cos(a),.76*sin(a),2.067,.14,'Silk')
    pom(0,0,2.38,.29,'Light')


def mill(k):
    post(0,0,[(0,2),(.33,2.13),(.65,1.91),(4.15,1.52),(4.38,1.73)],'Silk',16)
    for h in (.33,3.98):
        post(0,0,[(h,2.03-h*.1),(h+.21,2.05-h*.1)],'Roof',16)
    for j in range(8):
        with place(0,0,0,j*tau/8):
            box(0,-1.84,.58,.67,.24,1.12,'Roof',.096)
            disk(0,-1.69,2.93,.36,.15,'Gold')
            disk(0,-1.85,2.93,.28,.066,'Cedar')
    post(0,0,[(4.31,1.94),(4.58,2.09),(5.27,1.81),(6.16,.85),(6.56,.21)],'Lacquer',16)
    pom(0,0,6.6,.39,'Gold')
    for j in range(10):
        a=j*tau/10
        pole([(2*cos(a),2*sin(a),4.56),(1.84*cos(a),1.84*sin(a),5.24),
              (.86*cos(a),.86*sin(a),6.16),(.23*cos(a),.23*sin(a),6.47)],.072,'Silk',5)
    for i in range(6):
        c,s=cos(tau*i/6),sin(tau*i/6)
        kit.mesh.loft([[(u*c-v*s,y,3.78+u*s+v*c) for u,v in
                       ((.25,-.11),(2.71,-.87),(2.93,-.33),(2.54,.21),(.79,.18))]
                       for y in (-2.32,-2.16)],kit.colors[('Wing ' if i%2 else 'Rib ')+str(k)])
    disk(0,-1.57,3.78,.53,.88,'Roof')
    disk(0,-2.46,3.78,.37,.11,'Light')
    for sign in (-1,1):
        with place(4.23*sign,.41,0):
            candy_tree()
        with place(3.21*sign,-1.83,.01,0,.81):
            bell()


def flash(x,y,z,r):
    # Ink border, offset shadow and bright star on a rooftop marquee.
    for depth,scale,mat in ((.09,1.08,'Ink'),(-.11,1,'Gold'),(-.21,.66,'Sign')):
        ring=[]
        for i in range(18):
            a=tau*i/18
            radius=r*scale*(.48 if i%2 else 1+.17*sin(5*a))
            ring.append((x+radius*cos(a),y+depth,z+radius*sin(a)))
        for i in range(18):
            p,q=ring[i],ring[(i+1)%18]
            kit.mesh.loft([[(x,y+depth+d,z),(p[0],p[1]+d,p[2]),(q[0],q[1]+d,q[2])]
                           for d in (0,-.089)],kit.colors[mat])
    disk(x,y-.33,z,.47*r,.115,'Ink')
    disk(x,y-.45,z,.38*r,.073,'Silk')
    pole([(x-.14,y-.58,z-.19),(x+.11,y-.58,z+.45)],.13,'Ink')
    disk(x-.23,y-.55,z-.46,.14,.12,'Ink')


def gazette():
    # A two-sided street edition rolling off the presses. The folded paper
    # passes under a cradle on the roof, with a low view across the canal.
    plate(0,0,0,7.36,3.54,.41,.42,'Ink')
    for s in (-1,1):
        x=3.12*s
        plate(x,0,.37,1.48,3.12,2.63,.32,'Masonry')
        for z,w in ((2.64,1.87),(2.99,1.56),(3.36,1.08)):
            plate(x,0,z,w,1.3+w,.39,.189,'Ink')
            plate(x,0,z+.19,w+.063,1.37+w,.096,.189,'Gold')
        for j in range(3):
            box(x+.33*(j-1),0,.64,.144,3.19,1.66,'Sign' if j==1 else 'Roof')
        post(x,0,[(3.7,.26),(4.13,.14),(4.54,.073)],'Gold',8)
    for v,z in ((-.79,1.23),(.25,1.72)):
        pole([(-3,v,z),(3,v,z)],.59,'Lacquer',16)
        for x in (-2.32,2.32):
            pole([(x-.11,v,z),(x+.11,v,z)],.67,'Gold',12)
    # Rollers, folded broadsheet, and three printed panels.
    for s in (-1,1):
        with place(0,0,0,pi if s<0 else 0):
            kit.mesh.loft([[(-2.01,y,h),(2.01,y,h),(2.01,y,h+.058),(-2.01,y,h+.058)]
                           for y,h in ((-1.92,.49),(-1.51,1.93),(-.49,2.34),(.04,2.54))],kit.colors['Silk'])
            for j in range(3):
                x=(j-1)*1.272
                for w,c,d in ((.568,'Ink',-.035),(.499,('Lacquer','Masonry','Roof')[j],-.061)):
                    kit.mesh.loft([[(x-w,y+d,h),(x+w,y+d,h),(x+w,y+d+.036,h),(x-w,y+d+.036,h)]
                                   for y,h in ((-1.85,.74),(-1.56,1.75))],kit.colors[c])
                for i in range(3):
                    box(x,-1.357+i*.218,2.058+.087*i,.94,.13,.04,'Ink')
                pole([(x-.26,-1.89,1.01),(x+.24,-1.72,1.51)],.078,'Gold',5)


def press():
    plate(0,0,0,5.46,4.14,3.98,.49,'Ink')
    for i in range(3):
        plate(0,0,.27+1.14*i,5.62,4.28,.97,.55,'Roof')
        for side in (-1,1):
            box(side*2.79,0,.49+i*1.14,.12,3,.43,'Gold')
            for j in range(3):
                box(side*2.83,j-1,.42+i*1.14,.096,.11,.62,'Ink')
    for side in (-1,1):
        with place(4.42*side,.49,0):
            skyscraper(6, .76)
        pole([(side*1.72,0,3.9),(side*1.72,0,4.67),(side*.83,0,5.34)],.18,'Ink')
    for h,w in ((3.83,6.23),(4.22,5.96)):
        plate(0,0,h,w,4.75,.28,.32,'Lacquer' if h<4 else 'Ink')
    flash(0,-.58,5.93,2.58)
    for sign in (-1,1):
        for j in range(3):
            pole([(sign*2.71,-.67,5.89+j*.41),(sign*3.86,-.67,5.67+j*.95)],.074,'Gold')
        box(sign*2.48,-2.69,.06,.58,.47,3.28,'Lacquer',.11)
    disk(0,-2.18,2,1.42,.24,'Ink')
    for i in range(4):
        a=tau*i/4
        pole([(0,-2.51,2),(.84*cos(a),-2.51,2+.84*sin(a))],.184,'Cornice')
    disk(0,-2.69,2,.34,.12,'Lacquer')


def causeway():
    # Keep traffic on an unbroken boulevard on the seaward side of the docks.
    box(0,22.94,4.72,49.34,3.23,1.28,'Ink')
    for j in range(-14,15):
        box(j*1.66,22.94,6,.86,.107,.041,'Gold')
    for y in (21.47,24.38):
        box(0,y,5.97,49.33,.16,.29,'Roof')
    for sign in (-1,1):
        for i in range(4):
            x=sign*(6.22+.37*i)
            box(x,22.94,6.04,.21,2.47,.044,'Silk')
        for x in (-3.82,3.82,10.4):
            y=22.94+sign*.71
            x*=sign
            plate(x,y,6.13,2.11,1.1,.38,.27,'Lacquer' if sign==1 else 'Gold')
            plate(x,y,6.51,1.22,1,.34,.19,'Cornice')
            plate(x,y,6.83,.91,.98,.08,.14,'Ink')
            for side in (-1,1):
                for w in (-1,1):
                    disk(x+side*.61,y+w*.51,6.27,.249,.15,'Ink',8)
                box(x+sign,y+side*.27,6.31,.15,.23,.17,'Light')


def spring_garden():
    for s in (-1,1):
        for i in range(5):
            x=s*(2.5+.81*i)
            y=15.45+rand()*.41
            r=.22+.13*rand()
            pom(x,y,7.94,r*1.37,'Foliage')
            for j in range(5):
                a=tau*j/5
                pom(x+r*.76*cos(a),y+r*.76*sin(a),8.28,r*.48,'Silk')
            pom(x,y,8.35,r*.51,'Gold')
    # A bent suspension cable with alternating pennants over each landing.
    for x in (-5.91,5.91):
        post(x,18.28,[(7.55,.17),(13.77,.127)],'Cedar')
        pom(x,18.28,13.71,.32,'Gold')
    def string(x):
        return 12.62+.029*x*x
    pole([(i,18.28,string(i)) for i in range(-6,7)],.041,'Cedar',5)
    for i in range(-6,7):
        if abs(i)<3:continue
        x=i*.81
        kit.mesh.loft([[(x-.31,y,string(x-.31)),(x,y,string(x)-.85),(x+.31,y,string(x+.31))]
                       for y in (18.21,18.34)],kit.colors[('Lacquer','Gold','Roof')[i%3]])


def mill_balcony():
    # A scalloped railing clear of the rotating sail tips.
    post(0,0,[(1.72,1.76),(1.86,2.1),(1.96,2.08)],'Cedar',20)
    post(0,0,[(1.94,2.11),(2.04,2.09)],'Gold',20)
    for i in range(20):
        a=tau*i/20
        post(2.03*cos(a),2.03*sin(a),[(2,.055),(2.56,.058)],'Silk',5)
        if i%2==0:
            pom(2.03*cos(a),2.03*sin(a),2.55,.105,'Gold')
    pole([(2.03*cos(tau*i/20),2.03*sin(tau*i/20),2.53) for i in range(21)],.061,'Roof',5)
    for sign in (-1,1):
        for j in range(8):
            x=sign*(2.5+.47*j)
            garden.bed(kit.mesh,kit.colors,x,-2.14+.27*sin(j),.02,.52+.21*cos(j)**2,j)
        for j in range(5):
            box(sign*(2.77+j*.62),2.22,0,.26,.23,1+.11*sin(j),'Silk',.074)
        box(sign*4,2.27,.41,2.68,.22,.21,'Cedar')


def condensers(k):
    # Recessed pressure gauges, copper ribs and relief valves on both drums.
    for sign in (-1,1):
        x=4.2*sign
        for a in range(8):
            angle=tau*(a+.5)/8
            px,py=x+1.32*cos(angle),.64+1.32*sin(angle)
            post(px,py,[(.51,.062),(1.47,.062)],'Gold',5)
            post(px,py,[(3.29,.061),(3.54,.063)],'Gold',5)
        pole([(x,-.65,.86),(x,-.94,.86)],.57,'Masonry',12)
        for y,r,t,m in ((-.95,.5,.13,'Gold'),(-1.09,.41,.068,'Dial'),(-1.17,.102,.069,'Shadow')):
            disk(x,y,.86,r,t,m,12)
        pole([(x,-1.18,.86),(x+sign*.2,-1.18,1.07)],.047,'Lacquer',5)
        for j in range(3):
            h=4.93+j*.51
            post(x,.64,[(h,.57),(h+.12,.58)],'Gold',12)
        for j in (-1,1):
            u=x+sign*1.52
            pole([(x+sign*.61,.64+j*.39,4.14),(u,.64+j*.39,4.14),(u,.64+j*.39,.86),
                  (u,-1.72-j*.21,.86),(sign*2.14,-1.72-j*.21,.86)],.119,'Roof',8)
        post(x,1.95,[(0,.18),(4.13,.14),(4.34,.26)],'Gold',8)
        ring(x,1.81,4.29,.49,.078,'Lacquer',12)
        for j in range(3):
            a=tau*j/3
            pole([(x,1.82,4.29),(x+.48*cos(a),1.82,4.29+.48*sin(a))],.049,'Gold',5)
    if k==2:
        return
    # A riveted louvre bank facing the canal behind the wheelhouse.
    for h in (.84,1.73):
        box(0,2.09,h,4.87,.15,.68,'Shadow')
        for j in range(3):
            box(0,2.23,h+.09+j*.21,4.68,.21,.067,'Gold')
        for x in (-2.17,-1,1,2.17):
            box(x,2.33,h,.15,.13,.68,'Roof')


def rooftop_tank():
    for s in (-1,1):
        for t in (-1,1):
            post(s*.73,t*.73,[(0,.13),(2.24,.105)],'Ink',6)
        pole([(-.73,s*.73,.31),(.73,s*.73,1.93)],.088,'Ink',5)
        pole([(.73,s*.73,.31),(-.73,s*.73,1.93)],.088,'Ink',5)
    post(0,0,[(2,1.39),(2.22,1.51),(4.67,1.51)],'Gold',16)
    for h in (2.26,3.21,4.53):
        post(0,0,[(h,1.548),(h+.13,1.548)],'Ink',16)
    post(0,0,[(4.66,1.71),(4.85,1.71),(5.82,.22)],'Lacquer',16)
    for i in range(14):
        a=tau*i/14
        pole([(1.53*cos(a),1.53*sin(a),2.34),(1.53*cos(a),1.53*sin(a),4.61)],.034,'Ink',4)
    for i in (-1,1):
        post(.37*i,-1.79,[(0,.062),(4.99,.062)],'Ink',5)
    for j in range(10):
        box(0,-1.79,.21+.51*j,.81,.079,.089,'Ink')


def neon_dock():
    # Small ferry landing below each turn in the overhead railway.
    plate(0,0,4.53,7.12,4.13,1.85,.85,'Masonry')
    plate(0,0,6.35,7.24,4.22,.19,.92,'Roof')
    plate(0,0,6.53,6.94,3.93,.11,.73,'Basalt')
    for s in (-1,1):
        box(s*2.87,0,6.61,.12,2.72,.071,'Light')
        for i in range(6):
            box(s*(.55+i*.33),-1.42,6.63,.19,.47,.035,'Cornice')
        x=s*2.21
        plate(x,.4,6.61,1.17,1.93,2.46,.21,'Masonry')
        for j in range(5):
            box(x,-.58,7.41+j*.21,.84,.092,.084,'Light' if j==3 else 'Basalt')
        box(x+s*.55,.32,7.91,.083,1.35,.15,'Sign')
        for j in range(3):
            pole([(x,.21,9.05),(x,.21,9.32+j*.29),(s*1.28,.21,9.32+j*.29),
                  (s*1.28,.21,9.21)],.094,'Roof',6)
    plate(0,.41,9.06,5.91,2.52,.23,.39,'Cornice')
    box(0,-.906,9.04,4.14,.13,.21,'Sign')
    for i in range(7):
        x=(i-3)*.65
        box(x,.34,9.29,.45,1.83,.083,'Basalt')
        box(x,.34,9.38,.094,1.44,.038,'Light')
    for j in range(4):
        box(0,.31,6.63+j*.14,2.89,1.78-j*.29,.16,'Masonry')


def district(k):
    if style=='springs':
        if k==0:
            with place(0,17.92,7.78):
                mill_balcony()
        for i in range(12):
            a=tau*i/12
            garden.bed(kit.mesh,kit.colors,14.98+2.55*cos(a),15.3+2.55*sin(a),7.79,
                       .77,i,i%2==0)
    elif style=='steam':
        if k!=3:
            with place(0,17.92,7.78):
                condensers(k)
        # Collector pipe branches at a manhole on the diagonal junction.
        with place(15.56,15.56,6.73):
            for i in range(8):
                a=tau*i/8
                pole([(1.11*cos(a),1.11*sin(a),1.19),(2.39*cos(a),2.39*sin(a),1.19),
                      (2.39*cos(a),2.39*sin(a),-.09)],.14,'Gold',7)
        for x in (-5.85,5.85):
            for j in (-1,1):
                u=x+j*1.61
                pole([(u,11.81,7.65),(u,12.41,7.39),(u,14.04,7.39),
                      (u,15.11,7.05)],.234,'Masonry',10)
                for v in (12.52,13.89):
                    disk(u,v,7.39,.298,.15,'Gold',10)
    elif style=='cyber':
        with place(13.13,17.33,0,-pi/2) if k%2 else place(17.33,13.13,0):
            neon_dock()
        if k%2==0:
            # Trussed elevated rail and lighted inspection balconies.
            for x in (-24,-16,-8,0,8,16,24):
                for s in (-1,1):
                    box(x,16.9+1.41*s,7.7,7.96,.14,.19,'Roof')
                    for j in range(4):
                        u=x+j*2-4
                        y=16.9+1.4*s
                        pole([(u,y,8.86),(u+1,y,7.79),(u+2,y,8.86)],.112,'Cornice',5)
        else:
            for s in (-1,1):
                for j in range(2):
                    box(s*(4.12+j*.91),15.16,7.79,.79,.87,.39,'Cornice',.07)
                    garden.bed(kit.mesh,kit.colors,s*(4.12+j*.91),15.16,8.14,.75,j,False)
    else:
        with place(16.03,16.9,5.58,0,.91):
            # External stairs and wire handrails join the office floors.
            for j in range(3):
                z=.26+j*1.63
                box(0,-2.23,z,3.36,.97,.15,'Ink')
                box(0,-2.67,z+.68,3.28,.081,.087,'Ink')
                for i in range(9):
                    u=-1.52+i*.38
                    box(u,-2.67,z,.066,.074,.69,'Ink')
                    box(u*(-1)**j,-2.25,z+.15+.18*i,.39,.69,.094,'Gold')
        with place(18.86,15.55,0):
            plate(0,0,4.78,4.11,4.23,1.23,.51,'Masonry')
            plate(0,0,6.01,4.21,4.39,.15,.54,'Ink')
        with place(18.86,15.55,6.15,0,.84):
            rooftop_tank()
        for i in range(3):
            box(10.98+1.47*i,16.93,5.61,1.37,1.11,.38,'Masonry')
            garden.bed(kit.mesh,kit.colors,10.98+1.47*i,16.93,5.93,1.14,k+i,False)


def stepped_tower(h,tier):
    # Offset penthouses, light wells and blind service facades.
    plate(0,0,0,4.86,5.29,h,.36,'Basalt')
    for j in range(5):
        box(0,-2.66,h-1-j,3.76,.08,.23,'Cornice')
    plate(0,0,h-.28,5.11,5.56,.38,.45,'Masonry')
    kit.coast.roof_garden(kit,garden,tier,h)
    if tier==0:
        for i in range(2):
            plate(0,0,h+2*i,4.11-i,4.65-i,2,.34,'Roof')
            plate(0,0,h+2*i+1.65,4.18-i,4.69-i,.22,.38,'Sign')
        post(0,0,[(h+4,.26),(h+7,.06)],'Cornice',6)
    if tier==1:
        for i in range(4):
            box(-1.6+i*1.04,-2.74,2,.34,.23,h-.37,'Roof')
            box(-1.6+i*1.04,-2.88,h-3,.092,.09,4.11,'Sign')
    if tier==2:
        for sign in (-1,1):
            box(2.46*sign,0,h-4,.18,4,3.25,'Roof')
            for j in range(4):
                box(2.61*sign,-1.47+j,h-3.68,.17,.48,2.77,'Light')
        plate(-.93,0,h,1.96,4.18,.79,.38,'Roof')


def factory_row(k):
    # The furnace line feeds low foundries as well as tall smokestacks.
    for y in (23.62,24.38):
        pole([(-24,y,7.41),(24,y,7.41)],.33,'Roof',8)
    for j in range(-4,5):
        x=j*5.82
        box(x,24,4.76,.62,1.92,2.42,'Masonry')
        box(x,24,7.11,.96,2.19,.47,'Gold')
        if (j+k)%2:
            pole([(x,24.38,7.41),(x,25,8.35),(x,29.3,8.35)],.28,'Roof',8)


def foundry(x,y,h):
    if x<0:
        kit.coast.condenser(kit,x,y-1.54,h+4.18)
    plate(x,y,3,6.37,7.36,h,.4,'Masonry')
    for j in range(5):
        u=x-2.36+1.18*j
        box(u,y-3.66,h-.63,.92,.16,2.86,'Shadow')
        box(u,y-3.76,h-.45,.61,.09,2.36,'Sign')
        box(u,y-3.82,h+.43,.71,.07,.17,'Masonry')
    for j in range(3):
        u=x-2.1+j*2.1
        kit.mesh.loft([[(u-1.11,v,h+2.94),(u+1.11,v,h+2.94),(u+.81,v,h+4.32)]
                       for v in (y+3.72,y-3.72)],kit.colors['Lacquer'])
        box(u+.82,y,h+4.26,.15,7.47,.16,'Gold')


def cascade(x,y,h):
    # The crests are grass ledges over a flared ochre cliff. Water runs from
    # the lip to a pool at sea level, with two offset ribbons of spray.
    post(x,y,[(3,6.47),(6,5.84),(h-1,4.24),(h,4.87)],'Masonry',11)
    post(x,y,[(h-.1,4.94),(h+.48,4.74),(h+.86,4.31)],'Foliage',11)
    post(x,y,[(h+.72,4.51),(h+1.21,3.79)],'Leaves',11)
    for j in range(3):
        u=x+1.05*(j-1)
        p=[(y-2.33,h+1.24),(y-3.91,h+1.19),(y-5.31,h+.71),
           (y-5.71,h-.46),(y-6.54,5.18)]
        kit.ribbon([(u-.535,v,z) for v,z in p],[(u+.535,v,z) for v,z in p],'Runoff')
        for i in range(3):
            pom(u+.44*(i-1),y-6.71+.28*sin(i+j),5.31,.45+.09*cos(j+i),'Silk')
    for u in (-2.53,2.53):
        with place(x+u,y+.57,h+1.18,0,.76):
            candy_tree()


def data_exchange():
    # South platform on the elevated train line. Two stacks of server
    # blades straddle the track. Only the inclined arms rise above it.
    for s in (-1,1):
        with place(4.79*s,1.77,0):
            plate(0,0,0,2.77,2.76,.46,.38,'Masonry')
            plate(0,0,.46,1.76,1.78,4.35,.35,'Basalt')
            for i in range(8):
                x=s*.175*sin(.69*i)
                z=.52+i*.493
                plate(x,0,z,2.64,2.56,.36,.41,'Roof')
                plate(x,0,z+.32,2.56,2.51,.062,.46,'Light' if i%3 else 'Sign')
                for j in (-1,1):
                    box(x+.68*j,1.3,z,.337,.11,.203,'Cedar')
            for d in (-.64,.64):
                path=[(s*1.03,d,2.87),(s*1.03,d,4.41),(s*.39,d,5.04),
                      (-s*.74,d,5.04),(-s*1.61,d,4.28),(-s*1.61,d,.31)]
                pole(path,.22,'Masonry',6)
                pole([(x,d+.197,z) for x,d,z in path],.058,'Sign',5)
            for i in range(2):
                post(s*(.29-i*.68),0,[(4.51,.114),(5.44,.17),(6.37+i*.72,.046)],'Sign' if i else 'Light',6)
    # Luminous chevrons point down to the centre of the platform.
    for s in (-1,1):
        for j in range(3):
            x=(2.76-j*.542)*s
            pole([(x,2.32,.37),(x-.39*s,2.32,1.08),(x,2.32,1.79)],.121,'Light',5)
        for h in (.28,1.87):
            box(s*2.39,2.32,h,2.68,.22,.21,'Roof')
        box(s*1.16,2.32,0,.197,.23,1.91,'Masonry')


def scene():
    base()
    kit.coast.watershed(kit)
    for k in range(4):
        with place(0,0,0,k*pi/2):
            # Two hero buildings flank the board and two smaller stations
            # close the near and far axes, always outside the play volume.
            with place(0,17.92,7.78):
                if k==3:
                    # The east apron takes the region's unique animated workshop.
                    pass
                elif style=='cyber':
                    if k%2:relay(1 if k==1 else -1)
                    elif k==2:data_exchange()
                    else:
                        for x in (-5,5):
                            with place(x,1.69,0):
                                skyscraper(5,.72)
                elif style=='steam':boiler(k)
                elif style=='springs':
                    if k==0:mill(k)
                    else:islands.landing(kit,k)
                elif style=='ink':
                    if k%2:press()
                    elif k==2:gazette()
                    else:skyscraper(5,1.44)
            if style=='ink':causeway()
            if style=='springs' and k==0:spring_garden()
            if style=='springs':kit.coast.park_ridge(kit,garden,k)
            if style=='steam':factory_row(k)
            for i in range(11):
                x=(i-5)*5.82+rand()
                y=27+rand()*5.77
                if style in ('cyber','ink'):
                    with place(x,y+2,3,rand()*.45):
                        if i%3==0:
                            skyscraper(9+int(rand()*7),1.23,True)
                        else:
                            stepped_tower(6+rand()*10,(i+2*k)%4)
                elif style=='steam':
                    h=2+rand()*7.8
                    if (i+k)%3:
                        foundry(x,y,4.72+.57*h)
                        continue
                    post(x,y,[(3,4),(h+3,3.68),(h+4.22,2.17)],'Cedar',10)
                    for j in range(6):
                        a=tau*j/6
                        post(x+3.64*cos(a),y+3.64*sin(a),[(4.82,.11),(h+3.05,.11)],'Roof',5)
                    for j in range(2):
                        v=h+1.78-j*1.43
                        post(x,y,[(v,3.78),(v+.16,3.78)],'Masonry',10)
                    post(x,y,[(h+3.78,2.86),(h+4.11,2.89)],'Roof',10)
                    post(x,y,[(h+4,1.22),(h+10,.71),(h+10.54,1.07)],'Basalt',8)
                    for j in range(2):
                        post(x,y,[(h+8.9-.94*j,.88),(h+9.32-.94*j,.91)],'Masonry',8)
                else:
                    h=6+rand()*8
                    if i==4+k%3:
                        cascade(x,y+1.04,h+1)
                    elif abs(i-4-k%3)>1:
                        kit.coast.orchard(kit,garden,x,y,h)
                        if i%3==0:
                            kit.coast.fan_tree(kit,garden,Random(str(x)),x+.36,y,h+.46,1.21)
            kit.coast.waterside(kit,garden,k)
            district(k)
            # Lower islands on either side give the connecting causeways a setting.
            if style=='springs':
                post(14.98,15.3,[(4,4.46),(6.48,4.02),(6.94,4.21),(7.22,3.89)],'Masonry',16)
                post(14.98,15.3,[(7.16,4.02),(7.59,3.88),(7.81,3.51)],'Leaves',16)
                islands.islet(kit,k)
                for j in range(10):
                    a=tau*j/10
                    pom(14.98+2.86*cos(a),15.3+2.86*sin(a),7.81,.59,'Foliage')
                for i in range(4):
                    post(8.43+i*1.41,15.3,[(4.61,.71),(7.43,.71),(7.54,.63)],'Terrace',8)
            elif style=='steam':
                for i in range(3):
                    r=14.9+i*.65
                    pole([(6,r,6.21),(11.81,r,6.21),(r,r,6.61),(r,11.81,6.21),(r,6,6.21)],
                         .281,'Roof',9)
                post(15.56,15.56,[(4.48,3.51),(6.31,3.51),(6.74,3.15)],'Cedar',16)
                for j in range(12):
                    a=tau*j/12
                    x,y=15.56+2.96*cos(a),15.56+2.96*sin(a)
                    post(x,y,[(6.63,.163),(7,.127)],'Gold',6)
                with place(15.56,15.56,6.76,0,.51):skyscraper(4)
            elif style=='ink':
                # Elevated road with a double line, printed shadow and crash barriers.
                box(14.14,14.14,3.76,8.85,8.85,1.85,'Ink')
                for j in range(6):
                    box(12.1,18.03+.6*j,4.97,3.56,.65,.64+.067*j,'Ink')
                for i in range(3):
                    box(11+i*3.18,11.82,5.59,2.71,.32,.052,'Gold')
                    box(11.82,11+i*3.18,5.59,.32,2.71,.052,'Gold')
                with place(16.03,16.9,5.58,0,.91):skyscraper(7,1)
    if style=='cyber':
        transit()
        with place(0,0,0,pi):transit()


def build(name):
    global style,rand
    style=kit.style=name
    kit.reset_scene()
    kit.mesh=kit.Sculpture()
    kit.colors={}
    rand=kit.rand=Random('court/'+name).random
    kit.COASTS.update(TOWNS)
    kit.materials()
    if name=='cyber':
        pigment('Light','19defa',.07,.2,1.32)
        pigment('Train','a7bce1',.36)
        pigment('Train dark','0c1421')
        pigment('Train light','ff6abd',0,.23,1.7)
        pigment('Sign','fe309b',0,.22,1.28)
    elif name=='steam':
        pigment('Dial','ffedc7')
        pigment('Sign','ffb468',0,.32,1)
        for i in range(4):
            pigment('Flywheel '+str(i),'df902e',.47,.31)
            pigment('Axle '+str(i),'744121',.36,.41)
    elif name=='springs':
        islands.palette(sys.modules[__name__])
        pigment('Runoff','4cc9ed',.13,.26)
        for i in range(4):
            pigment('Rib '+str(i),'ffcb24')
            pigment('Wing '+str(i),'fffae1')
    elif name=='ink':
        pigment('Ink','0c0820')
        pigment('Sign','ff4934',0,.49,.3)
        pigment('Gold','ffce04')
    scene()
    obj=kit.mesh.object('court-'+name)
    kit.finish_surface(obj,reach=1.26)
    if name=='springs':islands.dye(obj,kit)
    folder=kit.MODELS/'scenery'
    kit.export_model(obj,96000,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    for selection in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or TOWNS:
        build(selection)
