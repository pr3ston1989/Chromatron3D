"""Individual workplaces and festival landmarks for the main camera shore.
All geometry is batched in district coordinates. A moving part keeps one
material per finish per pivot. The pivot names also drive the game clock.
"""
from contextlib import contextmanager
from importlib import import_module
from math import sin,cos,tau,pi

town=import_module('fantasy-courts')
kit=town.kit
place,box,post,pole,chip=kit.place,kit.box,kit.post,kit.pole,kit.chip
plate,ring,disk=town.plate,town.ring,town.disk


@contextmanager
def motion(part,*names):
    originals={name:kit.colors[name] for name in names}
    for name in names:
        key='Moving '+part+' '+name
        if key not in kit.colors:
            mat=kit.colors[name].copy()
            mat.name=key
            kit.colors[key]=mat
        kit.colors[name]=kit.colors[key]
    yield
    kit.colors.update(originals)


def hoop(x,y,z,r,thick,mat,n=24):
    pole([(x+r*cos(a*tau/n),y+r*sin(a*tau/n),z) for a in range(n+1)],thick,mat,6)


def bead(x,y,z,r,mat):
    kit.mesh.lathe([(x,y,z+r*sin(i*.36),r*cos(i*.36),r*cos(i*.36))
                    for i in range(-4,5)],kit.colors[mat],10)


def spoke(x,y,z,r,a,mat):
    pole([(x+u*r*cos(a),y,z+u*r*sin(a)) for u in (.079,1)],.067,mat,5)


def japan():
    # A mill at the foot of the east bank. The trough feeds the top
    # paddles. Its posts and the arching moss island reach below the pond.
    with place(16.03,-10.51,0,-.46):
        for i in range(10):
            a=tau*i/10
            chip(3.21*cos(a),2.65+2.56*sin(a),5.03,1.36,1.1,1.85,'Basalt','Moss')
        post(0,2.7,[(3,4.21),(6.12,3.8),(6.68,3.5)],'Moss',12)
        for i in range(7):
            x=(i-3)*.84
            box(x,2.72,6.58,.81,3.19,.25,'Terrace',.037)
            post(x,1.22,[(5.17,.146),(7.81,.12)],'Lacquer',6)
        for s in (-1,1):
            box(0,2.7+s*1.52,7.75,5.51,.18,.16,'Lacquer')
            pole([(s*-2.67,1.16,6.59),(s*-2.67,1.16,9.35)],.15,'Cedar')
            pole([(s*-2.67,3.92,6.59),(s*-2.67,3.92,9.35)],.15,'Cedar')
            post(s*2.67,1.16,[(8.14,.21),(8.24,.36),(8.86,.36),(8.99,.23)],'Light',10)
            for i in range(3):
                post(s*2.67,1.16,[(8.27+i*.27,.373),(8.32+i*.27,.375)],'Lacquer',10)
        for dx in (-.39,.39):
            box(-2.01+dx,1.01,9.26,.092,3.3,.57,'Cedar')
        box(-2.01,1.01,9.25,.78,3.27,.14,'Cedar')
        box(-2.01,1.01,9.53,.71,3.27,.091,'Runoff')
        box(-2.01,2.71,7.1,1.22,1.22,2.41,'Masonry',.089)
        for s in (-1,1):
            for i in range(5):
                def rim(f):
                    return [(j*.415,2.64+s*2.02*(1-f),9.36+1.53*f*f+.62*(j/8)**4*(1-f))
                            for j in range(-8,9)]
                kit.ribbon(rim(i/5),rim((i+1)/5),'Roof')
            pole(rim(0),.097,'Gold',6)
            for j in range(0,17,2):
                pole([rim(i/5)[j] for i in range(6)],.052,'Basalt',5)
        for i in range(4):
            pole([(-2.01+(i-1.5)*.136,-.56-.076*j,9.61-.066*j*j)
                  for j in range(9)],.083,'Runoff' if i%2 else 'Surf',6)
        for v in (-.91,.91):
            for s in (-1,1):
                pole([(s*1.07,v,4.71),(0,v,7.22)],.18,'Cedar',6)
            disk(0,v+.23,7.23,.43,.46,'Lacquer',12)
        disk(0,1.41,7.23,.21,2.82,'Gold',10)
        with motion('Mill','Cedar','Gold','Terrace'):
            for s in (-1,1):
                ring(0,s*.48,7.23,1.97,.139,'Cedar',32)
                ring(0,s*.48,7.23,1.52,.083,'Gold',24)
                for j in range(12):
                    spoke(0,s*.48,7.23,1.98,j*tau/12,'Terrace')
            for j in range(20):
                a=tau*j/20
                kit.mesh.loft([[(r*cos(a)-u*sin(a),v,7.23+r*sin(a)+u*cos(a))
                                for r,u in ((1.73,0),(2.28,-.06),(2.28,.071),(1.73,.117))]
                               for v in (-.58,.58)],kit.colors['Terrace' if j%3 else 'Gold'])
        for i in range(3):
            hoop(0,0,5.26+i*.012,1.16+i*.43,.022,'Surf',20)


def greece():
    # A bronze solar astrolabe turns on a vertical pin above the blue dome.
    with place(17,0,14.01):
        post(0,0,[(-.13,1.17),(.21,.98),(.32,.68),(.62,.54),(.71,.81)],'Cornice',16)
        for i in range(8):
            with place(0,0,0,tau*i/8):
                pole([(.46,0,.49),(1.68,0,.13),(2.61,0,-.55)],.093,'Gold',6)
        post(0,0,[(.55,.18),(3.36,.117),(3.92,.025)],'Gold',10)
        with motion('Sun','Gold','Lacquer','Light'):
            ring(0,0,2.11,1.54,.104,'Gold',32)
            ring(0,0,2.11,1.34,.067,'Lacquer')
            bead(0,0,2.11,.58,'Light')
            for j in range(16):
                a=tau*j/16
                kit.mesh.loft([[(r*cos(a)-u*sin(a),v,2.11+r*sin(a)+u*cos(a))
                                for r,u in ((.49,-.13),(1.22 if j%2 else 1.53,0),(.49,.13))]
                               for v in (-.036,.036)],kit.colors['Gold'])
            for j in range(2):
                a=.56+j*.46
                pole([(1.48*cos(i*tau/32),1.48*sin(i*tau/32)*cos(a),
                       2.11+1.48*sin(i*tau/32)*sin(a)) for i in range(33)],.042,'Gold',5)
            bead(1.54,0,2.11,.24,'Lacquer')
            bead(-1.54,0,2.11,.156,'Light')


def rome():
    # A gilded eagle above the centre pier. Its two pennants hinge at
    # their top bar. The fountain below shares the aqueduct's water level.
    with place(18.54,0,13.61,-pi/2):
        box(0,0,0,3.61,1.71,.32,'Masonry',.07)
        box(0,0,.32,3.12,1.52,.24,'Cornice',.04)
        post(0,0,[(.55,.68),(.84,.59),(1.41,.4),(1.56,.64)],'Lacquer',10)
        kit.mesh.lathe([(0,0,1.41,.27,.25),(0,0,2.11,.66,.54),
                        (0,-.18,2.73,.54,.39),(.19,-.31,3.01,.26,.23)],kit.colors['Gold'],9)
        bead(.22,-.39,3.12,.361,'Cornice')
        pole([(.31,-.58,3.2),(.64,-.91,3.16),(.73,-.89,3.01)],.12,'Gold',5)
        for side in (-1,1):
            for i in range(9):
                a=i*.141-.32
                u=side*(.46+.165*i)
                h=1.94+i*.09
                end=u+side*(1.64+.16*sin(a))
                tip=h+.18+i*.105
                kit.mesh.loft([[(x,y,z) for x,z in ((u*.48,2.26),(u,h-.23),(end,tip),
                                                    (end-side*.48,tip+.19),(u,h+.13))]
                               for y in (.16-.036*i,-.041-.036*i)],kit.colors['Gold' if i%3 else 'Cornice'])
            x=side*4.04
            post(x,0,[(-.19,.13),(2.67,.12),(3.14,.02)],'Gold',8)
            pole([(x-.91,0,2.21),(x+.91,0,2.21)],.092,'Gold',5)
            with motion('Flag','Lacquer','Gold'):
                for j in range(9):
                    u=x+(j-4)*.166
                    length=2.19-abs(j-4)*.103
                    box(u,-.19+.078*sin(j*1.3),2.2-length,.174,.091,length,'Lacquer')
                    box(u,-.19+.078*sin(j*1.3),2.2-length,.174,.112,.12,'Gold')
                disk(x,-.33,1.33,.32,.067,'Gold',10)
        for u in (-1,1):
            pole([(u*.18,-.21,.88),(u*.21,-1.06,.51),(u*.21,-1.29,-4.76)],.11,'Runoff')
        post(0,-1.39,[(-6.07,1.18),(-5.71,1.12),(-5.2,.46),(-4.81,1.29),(-4.65,1.34)],'Cornice',16)
        post(0,-1.39,[(-4.66,1.16),(-4.62,1.13)],'Runoff',16)


def nordic():
    with place(-15.78,-9.67,0,pi+.18):
        # A timber crane hauls a slatted crate out of the bay.
        for j in range(13):
            box(0,-5.27+j*.46,6.38,4.59,.441,.31,'Terrace',.051)
        for side in (-1,1):
            for j in range(4):
                post(side*1.98,-4.82+j*1.73,[(3,.26),(7.11,.21),(7.27,.29)],'Cedar',7)
            box(1.94*side,-2.46,6.06,.38,6.19,.37,'Cedar')
            pole([(1.82*side,-1.97,6.68),(.32*side,0,12.41)],.209,'Terrace',6)
            pole([(.3*side,-.11,9.32),(.32*side,3.24,12.17)],.187,'Cedar',6)
            box(side*.34,1.17,12.13,.37,5.45,.42,'Terrace',.067)
            pole([(side*.34,-1.53,12.61),(side*.34,3.79,12.61)],.106,'Snow')
        post(0,0,[(3,.75),(7.13,.69),(7.54,.51),(12.62,.39),(13.28,.14)],'Cedar',9)
        for z in (7.5,9.21,11.86,12.67):
            post(0,0,[(z,.58),(z+.21,.58)],'Gold',9)
        with place(0,0,0,-pi/2):
            for x in (-.94,.94):
                ring(x,-.61,8.52,.81,.11,'Gold',16)
                disk(x,.48,8.52,.68,1.02,'Cedar',12)
                for j in range(6):
                    spoke(x,-.61,8.52,.8,j*tau/6,'Terrace')
        for s in (-1,1):
            pole([(s*.24,0,8.51),(s*.24,3.47,12.38)],.059,'Silk')
        with motion('Tackle','Silk'):
            pole([(0,3.46,12.32),(0,3.46,8.69)],.077,'Silk')
        with motion('Cargo','Terrace','Gold','Cedar','Silk'):
            for s in (-1,1):
                pole([(0,3.46,8.81),(.76*s,3.46,8.03)],.071,'Silk')
            box(0,3.46,6.66,1.82,1.73,1.38,'Cedar',.081)
            for j in range(5):
                box(0,3.46,6.71+j*.251,1.85,1.78,.198,'Terrace')
            for s in (-1,1):
                box(s*.73,3.46,6.6,.129,1.87,1.51,'Gold')
                box(0,s*.71+3.46,6.6,1.97,.13,1.51,'Gold')


def springs():
    # Round stepped foundation under both ends of the wheel and a pair
    # of scalloped ticket booths at the entrance. The approach stays open.
    with place(17.92,0,0):
        post(0,0,[(3,5.61),(6.67,5.32),(7.02,5.48),(7.61,5.34),(7.77,5.18)],'Masonry',24)
        post(0,0,[(7.32,5.4),(7.58,5.42),(7.79,5.18)],'Moss',24)
        for i in range(34):
            with place(0,0,0,tau*i/34):
                box(0,5.26,7.19,.53,.27,.39,'Silk',.086)
        for j in range(5):
            post(-4.81+.67*j,.29*cos(j*2.7),[(7.72,.47),(7.84,.427)],'Silk',8)
        for s in (-1,1):
            with place(-3.04,2.1*s,7.77):
                post(0,0,[(0,.89),(.94,.77),(1.05,.94)],'Roof',10)
                post(0,0,[(1.04,.96),(1.19,.92)],'Gold',10)
                for i in range(10):
                    with place(0,0,0,tau*i/10):
                        if i%2==0:
                            post(0,.71,[(1.1,.059),(2.14,.074)],'Cedar',6)
                        kit.mesh.loft([[(x,y,h+d) for x,y,h in
                                        ((-.36,1.05,2),(.36,1.05,2),(.07,.09,2.73),(-.07,.09,2.73))]
                                       for d in (0,.091)],kit.colors['Lacquer' if i%2 else 'Silk'])
                        bead(0,.98,1.97,.241,'Lacquer' if i%2 else 'Silk')
                bead(0,0,2.81,.182,'Gold')
            for j in range(5):
                x=-3.74+.68*j
                y=s*(3.74-.096*x*x)
                town.pom(x,y,7.93,.48,'Foliage')
                bead(x,y,8.29,.168,'Lacquer' if j%2 else 'Gold')
    with place(17.92,0,7.78,-.46):
        plate(0,0,0,9.83,2.77,.25,.5,'Roof')
        for s in (-1,1):
            for k in (-1,1):
                pole([(k*2.26,s*1.03,.22),(0,s*.85,4.36)],.202,'Lacquer',7)
                pole([(k*2.26,s*1.03,.29),(0,s*.85,4.39)],.086,'Gold',6)
        disk(0,1.31,4.36,.39,2.62,'Gold')
        disk(0,-1.32,4.36,.73,.11,'Roof')
        disk(0,-1.45,4.36,.43,.076,'Light')
        with motion('Fair','Gold','Silk','Lacquer'):
            for s in (-1,1):
                ring(0,s*.48,4.36,3.23,.115,'Lacquer',32)
                ring(0,s*.48,4.36,2.88,.076,'Silk',32)
            for i in range(10):
                a=i*tau/10
                x,z=3.23*cos(a),4.36+3.23*sin(a)
                spoke(0,0,4.36,3.23,a,'Gold')
                pole([(x,-.66,z),(x,.66,z)],.091,'Gold',6)
                bead(x,-.68,z,.16,'Silk')
        for i in range(10):
            with place(3.23*cos(i*tau/10),0,4.36+3.23*sin(i*tau/10)):
                with motion('Pod'+str(i),'Roof' if i%2 else 'Lacquer'):
                    m='Roof' if i%2 else 'Lacquer'
                    post(0,0,[(-.92,.34),(-.74,.51),(-.47,.56),(-.42,.49)],m,9)
                    for s in (-1,1):
                        pole([(s*.43,0,-.56),(s*.04,0,0)],.068,m,5)
                    post(0,0,[(-.21,.56),(-.11,.59),(.04,.18)],m,9)


def steam():
    with place(17.92,0,7.78,-pi/2):
        # The firebox feeds the steam press. The upper head follows a
        # vertical cam between two greased slide bars and strikes the anvil.
        plate(0,0,0,5.47,4.04,.47,.47,'Cedar')
        for s in (-1,1):
            post(s*4.2,.64,[(0,1.38),(3.27,1.26),(4.31,.53),(6.68,.54),(6.81,.71),(6.96,.68)],'Masonry',12)
            for h in (.56,3.17,4.47,6.34):
                post(s*4.2,.64,[(h,1.42 if h<4 else .61),(h+.16,1.41 if h<4 else .63)],'Gold',12)
            post(s*4.2,.64,[(6.93,.51),(6.98,.49)],'Shadow',10)
            for i in range(7):
                a=pi*(1+i/6)
                post(s*4.2+1.269*cos(a),.64+1.269*sin(a),[(.94,.083),(2.79,.084)],'Fire',6)
            pole([(s*4.2,0,4.14),(s*3.54,0,5.12),(s*1.76,0,5.12)],.21,'Roof',8)
            post(s*1.82,0,[(.41,.52),(1.15,.42),(1.29,.34),(6.2,.34),(6.38,.49)],'Cornice',12)
            for z in (1,1.34,4.93,5.36):
                post(s*1.82,0,[(z,.54),(z+.23,.55)],'Roof',10)
        plate(0,0,.41,3,2.23,1,.28,'Masonry')
        box(0,0,1.36,2.87,1.98,.32,'Gold',.071)
        box(0,0,1.67,2.69,1.87,.31,'Fire',.112)
        plate(0,0,5.33,5.23,2.65,1.21,.47,'Lacquer')
        for x in range(-3,4):
            box(.59*x,-1.31,5.47,.26,.12,.87,'Gold')
        post(0,0,[(6.51,1.14),(6.93,1.14),(7.3,.73),(7.51,.69)],'Masonry',12)
        with motion('Press','Cedar','Gold','Roof'):
            plate(0,0,2.07,4.38,2.44,.68,.39,'Cedar')
            plate(0,0,2.66,4.17,2.34,.21,.29,'Gold')
            post(0,0,[(2.82,1.28),(3.32,1.08),(3.53,.59),(5.48,.57)],'Roof',12)


def cyber():
    # Open optical projector with a swimming holographic koi.
    with place(17.92,0,7.78,-.22):
        post(0,0,[(0,3.04),(.58,2.91),(.79,2.57),(1.48,2.36)],'Masonry',24)
        for r,z,m in ((2.76,.66,'Sign'),(2.42,1.19,'Light'),(2.27,1.51,'Roof'),
                      (1.87,1.57,'Light'),(1.09,1.57,'Light')):
            hoop(0,0,z,r,.082,m,24)
        for i in range(12):
            with place(0,0,0,tau*i/12):
                box(0,2.89,.12,.41,.69,.66,'Basalt',.074)
                box(0,2.89,.71,.22,.33,.13,'Light')
        for s in (-1,1):
            for j in range(3):
                x=s*(4.22+j*.48)
                h=6.47-j*1.45
                plate(x,0,0,.53,1.75,h,.16,'Basalt')
                box(x,-.89,.41,.142,.08,h-.84,'Sign')
                box(x,0,h,.28,1.53,.14,'Light')
        with motion('Koi','Holo','Sign','Shadow','Light'):
            def body(x,z,w,h):
                return [(x,w*cos(i*tau/12),z+h*sin(i*tau/12)) for i in range(12)]
            rows=[(-2.13,4.66,.15,.13),(-1.76,4.63,.65,.76),(-.91,4.61,.91,1.09),
                  (.09,4.51,.86,.97),(1.24,4.32,.42,.49),(1.88,4.23,.23,.26)]
            kit.mesh.loft([body(*row) for row in rows],kit.colors['Holo'])
            for r in rows[1:-1]:
                path=body(r[0],r[1],r[2]+.057,r[3]+.057)
                pole(path+path[:1],.043,'Light',5)
            for s in (-1,1):
                bead(-1.58,s*.766,4.85,.221,'Shadow')
                bead(-1.59,s*.954,4.88,.098,'Sign')
                kit.mesh.loft([[(x,s*y,z+d) for x,y,z in
                                ((-.81,.69,4.61),(.27,2.16,4.04),(.03,.61,4.19))]
                               for d in (0,.12)],kit.colors['Sign'])
                pole([(-2.02,s*.33,4.57),(-2.37,s*.68,4.24),(-2.56,s*.88,4.48)],.049,'Light',5)
            for s in (-1,1):
                kit.mesh.loft([[(x,y,4.23+s*z) for x,z in ((1.61,.04),(2.41,.87),(3.17,1.39),(2.74,.25))]
                               for y in (-.107,.107)],kit.colors['Sign'])
            kit.mesh.loft([[(x,y,z) for x,z in ((-1,5.48),(.34,6.17),(.98,4.74))]
                           for y in (-.15,.15)],kit.colors['Holo'])


def ink():
    with place(17.92,0,7.78,-.38):
        # An enamel world globe on the roof of a stepped press building.
        for i in range(4):
            w=5.56-.43*i
            plate(0,0,i*.87,w,3.71,.93,.36,'Roof')
            plate(0,0,i*.87+.66,w+.28,3.84,.26,.39,'Ink')
            for j in range(-3,4):
                box(j*.48,-1.86,i*.87+.19,.36,.069,.29,'Gold' if (i+j)%3 else 'Light')
        for s in (-1,1):
            for j in range(3):
                x=s*(3.52+.71*j)
                h=3.28-j*.86
                plate(x,0,0,.61,1.88,h,.19,'Masonry')
                box(x,-.94,.24,.31,.093,h-.58,'Lacquer')
        post(0,0,[(3.42,1.21),(3.78,1.09),(4.17,.68)],'Ink',12)
        post(0,0,[(4.12,.71),(4.33,.68)],'Gold',12)
        with motion('World','Roof','Gold','Cornice'):
            bead(0,0,6.45,2.13,'Roof')
            for i in range(5):
                with place(0,0,6.45,i*pi/5):
                    ring(0,0,0,2.19,.071,'Cornice',24)
            for i in (-1,0,1):
                hoop(0,0,6.45+i*1.12,2.21 if not i else 1.91,.091,'Gold')
        for s in (-1,1):
            pole([(s*2.17*cos(j*pi/16),0,6.45-2.27*sin(j*pi/16)) for j in range(9)],.125,'Ink',6)
        for j in range(6):
            a=.68*j+.2
            pole([(2.83*cos(a),0,6.45+2.83*sin(a)),(3.48*cos(a),0,6.45+3.48*sin(a))],.124,'Gold',5)


def build(style):
    from random import Random
    kit.rand=Random('workshop/'+style).random
    if style=='japan':
        town.pigment('Runoff','53b2c8',.22,.21)
        town.pigment('Surf','c1f9ff',.05,.26,.21)
    if style=='steam':
        town.pigment('Fire','ff8428',.08,.24,2.8)
    if style=='cyber':
        town.pigment('Holo','13bdf5',.25,.27,.51)
    {'japan':japan,'greece':greece,'rome':rome,'nordic':nordic,
     'steam':steam,'springs':springs,'ink':ink,'cyber':cyber}[style]()
