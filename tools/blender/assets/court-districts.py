"""Court districts: thresholds, ground courses and a second coastline.
Coordinates are in the same 12 m foundation frame as heritage-courts.py.
Run in Blender with -- [region ...] to rebuild a subset.
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
town=import_module('fantasy-courts')
import court_workshops
kit=town.kit
place,box,post,pole,chip=kit.place,kit.box,kit.post,kit.pole,kit.chip
plate,ring,disk=town.plate,town.ring,town.disk


def vault(x,y,z,r,thick,depth,mat,count=10):
    # Wedge-shaped blocks meet on radial joints. Open centres show the channel.
    for i in range(count):
        a,b=pi*(i+.008)/count,pi*(i+.992)/count
        outside=r+thick*(1.34 if i*2==count-1 else 1)
        kit.mesh.loft([[(x+q*cos(t),v,z+q*sin(t)) for t,q in
                        ((a,r),(a,outside),(b,outside),(b,r))]
                       for v in (y+depth/2,y-depth/2)],kit.colors[mat])


def span(x,y,z,rise,material,trim):
    # Single-span pedestrian bridge with a curved deck and two guardrails.
    path=[(j*.74,z+rise*(1-(j/7)**2)) for j in range(-7,8)]
    kit.mesh.loft([[(x+u,y+v,h+d) for v,d in
                    ((-1,-.52),(1,-.52),(1,0),(-1,0))] for u,h in path],kit.colors[material])
    for s in (-1,1):
        for u,h in path[::2]:
            post(x+u,y+s*.91,[(h-.1,.098),(h+.93,.091)],trim,5)
        pole([(x+u,y+s*.91,h+.81) for u,h in path],.093,trim,5)
        post(x+s*4.76,y,[(2,1.08),(z+.21,.74)],material,7)


def approach(style,k):
    # Inlaid routes begin below the platform lip and stop at the doorstep.
    if style=='nordic' and k==3:
        return
    antique=style in ('japan','greece','rome','nordic')
    up=7.76 if antique else 7.818
    for s in (-1,1):
        u=1.36*s
        if style in ('greece','rome'):
            box(u,13,up, .175,3.55,.028,'Lacquer')
            for j in range(9):
                with place(u,11.44+j*.39,up+.026,pi/4):
                    box(0,0,0,.129,.129,.026,'Cornice')
        elif style in ('cyber','steam','ink'):
            box(u,12.99,up,.24,3.41,.039,'Basalt')
            for i in range(5):
                box(u,11.65+i*.67,up+.041,.132,.38,.021,'Light' if style=='cyber' else 'Gold')
        else:
            for j in range(7):
                box(u,11.72+.465*j,up,.158,.402,.032,'Cornice' if style!='springs' else 'Silk',.01)
    if style in ('greece','rome'):
        for i in range(12):
            with place(0,12.73,up,tau*i/12):
                kit.mesh.loft([[(x,y,h) for x,y in ((.095,-.025),(.62,-.146),(.99,0),(.62,.146),(.095,.025))]
                               for h in (0,.031)],kit.colors['Lacquer' if i%2 else 'Gold'])
        post(0,12.73,[(up,.18),(up+.061,.164)],'Cornice',12)
    elif style in ('japan','nordic'):
        for j in range(6):
            post(.23*cos(j*2.7),11.61+j*.49,[(up-.048,.4),(up+.035,.345)],'Masonry',7)
    else:
        for i in range(3):
            y=12.02+i*.88
            if style=='springs':
                post(.28*cos(i*pi),y,[(up-.02,.34),(up+.055,.32)],'Silk',8)
            else:
                pole([(-.63,y+.25,up+.038),(0,y,up+.038),(.63,y+.25,up+.038)],.071,
                     'Gold' if style!='cyber' else 'Cornice',5)


def inn(x,y,z,width,distant=False):
    # Two bays of back-lit paper screens, fan rafters, hipped tiled canopy.
    box(x,y,z,width,2.4,.51,'Masonry',.078)
    box(x,y,z+.48,width-.18,2.03,1.95,'Cedar')
    for s in (-1,1):
        u=x+s*(width*.24)
        box(u,y-1.026,z+.74,width*.42,.056,1.45,'Silk')
        for i in range(1 if distant else 3):
            box(u+(i-1)*width*.094,y-1.08,z+.72,.049,.074,1.53,'Lacquer')
        for j in (1.13,1.72):
            box(u,y-1.08,z+j,width*.45,.072,.054,'Cedar')
        post(x+s*width*.47,y-1.21,[(z+.06,.164),(z+2.35,.107)],'Lacquer',8)
    for s in (-1,1):
        a=width*.5+.51
        def row(f):
            return [(x+u*(a-f*.69),y+s*1.73*(1-f),z+2.22+1.23*f*f+.35*u**4*(1-f))
                    for u in [j/7 for j in range(-7,8)]]
        for j in range(3):
            kit.ribbon(row(j/3),row((j+1)/3),'Roof')
        pole(row(0),.089,'Lacquer',6)
        for j in ((0,14) if distant else range(0,15,2)):
            pole([row(i/3)[j] for i in range(4)],.068 if j in (0,14) else .032,'Gold' if j in (0,14) else 'Basalt',5)
    pole([(x-width/2,y,z+3.46),(x+width/2,y,z+3.46)],.146,'Roof')
    box(x,y-1.31,z+1.85,width*.36,.18,.55,'Lacquer',.05)
    disk(x,y-1.39,z+2.11,.18,.049,'Gold',8)


def japan(k):
    if k%2==0:
        # A tea house looks back down each red bridge. The cherry tree stays behind.
        with place(17.02,18.16,7.61,-.19):
            inn(0,-.96,0,3.03)
            for s in (-1,1):
                box(1.82*s,-1.69,0,.53,.58,.32,'Masonry',.06)
                post(s*1.82,-1.69,[(.29,.15),(1.72,.1)],'Cedar',6)
                post(s*1.82,-1.69,[(1.36,.21),(1.97,.23),(2.09,.12)],'Light',8)
    # Stepped stone banks and low bamboo rails follow the small islands.
    for s in (-1,1):
        with place(s*3.86,14.62,7.47,-s*.31):
            for i in range(7):
                post((i-3)*.48,0,[(-.29,.11),(.85+.22*cos(i*2),.107)],'Cedar',6)
            for h in (.33,.7):
                pole([(-1.51,-.1,h),(1.51,-.1,h)],.074,'Gold',5)
    span(-.8,25.44,6.81,1.53,'Masonry','Lacquer')
    for s in (-1,1):
        post(-.8+6*s,25.51,[(0,2.71),(6.21,2.47),(6.94,1.95)],'Moss',9)
    with place(5.2,25.72,6.89,0,.78):
        inn(0,0,0,4,True)
    # A distant watch keep, offset between the village and the ridge.
    with place(15 if k%2 else -12,34,0,.14*k):
        post(0,0,[(0,5.7),(9,4.52),(10,4.31)],'Basalt',8)
        for j in range(3):
            with place(0,0,9.87+j*2.76,0,1.24-.135*j):
                inn(0,0,0,4.9,True)


def stoa(bays,h):
    width=1.6*bays
    box(0,0,-.15,width+1,2.43,.34,'Cornice',.061)
    for i in range(bays+1):
        u=i*1.6-width*.5
        for y in (-.77,.77):
            post(u,y,[(.18,.27),(.51,.25),(.54,.18),(h-.35,.154),(h-.18,.29),(h,.28)],'Cornice',8)
    box(0,0,h-.05,width+.66,2,.34,'Lacquer',.049)
    for i in range(bays*2+1):
        box(i*.8-width*.5,-1.013,h,.19,.09,.24,'Gold')
    kit.mesh.loft([[(x,y,h+z) for y,z in ((-1.38,.29),(1.38,.29),(0,1.18))]
                   for x in (-width/2-.57,width/2+.57)],kit.colors['Roof'])
    pole([(-width/2-.58,0,h+1.17),(width/2+.58,0,h+1.17)],.096,'Cornice',5)


def greece(k):
    kit.coast.aegean(kit,town.garden,k)
    # The lighthouse gains a stepped base and a pair of curving stairs.
    with place(16.52,16.3,0):
        post(0,0,[(5.13,1.94),(6.66,1.81),(6.84,1.65)],'Masonry',12)
        for j in range(13):
            with place(0,0,0,.42*j):
                box(1.24,0,6.71+j*.152,.7,.54,.174,'Cornice',.044)
        for s in (-1,1):
            post(0,s*1.086,[(6.81,.062),(8.58,.068)],'Gold',6)
    with place(0,26.8,0,.08*(k-2)):
        box(0,0,0,16.31,5.41,6.38,'Masonry',.18)
        for i in range(3):
            box(0,0,6.34+.23*i,16-.41*i,5.28-.44*i,.26,'Cornice',.081)
        stoa_h=3.88+(k%2)*.74
        with place(0,0,7):
            stoa(8,stoa_h)
        for i in (-1,1):
            post(i*7.5,0,[(6,.41),(10.88,.41),(11.09,.62),(11.44,.63)],'Cornice',10)
            post(i*7.5,0,[(11.44,.46),(11.88,.32),(12.47,.05)],'Light',8)
    with place(-19.1,38.2,0,.36):
        post(0,0,[(0,6.71),(11.6,4.52),(12,4.53)],'Strata',9)
        for i in range(6):
            a=i*.53-2.94
            kit.coast.ledge(kit,Random(27*k+i),5.31*cos(a),5.24*sin(a),
                            3,2.53,2.67,6.97+1.32*cos(i*2.39),'Moss',.28,6)
        with place(0,0,12):
            stoa(4,4.21)
    # Blue edge bands and ceramic ridge tiles fitted to the actual temple roof.
    if k>=2:
        return
    x,y,a,s=((-17,0,.08,.92),(0,17,0,.8))[k]
    with place(0,0,0,-k*pi/2):
        with place(x,y,7.65,a,s):
            for side in (-1,1):
                for i in range(6):
                    u=side*(.42+.59*i)
                    pole([(u,-2.74,7.47-abs(u)*.403),(u,2.74,7.47-abs(u)*.403)],.059,'Terrace',5)
                for j in range(7):
                    box(side*3.76,-2.49+.827*j,5.57,.32,.28,.41,'Cornice',.039)
                for j in (-1,1):
                    post(side*3.8,2.55*j,[(5.82,.19),(6.27,.13),(6.5,.018)],'Gold',7)


def arcade(bays,width,base,r):
    for j in range(bays+1):
        x=(j-bays/2)*width
        box(x,0,base,width-2*r,1.26,2.52,'Masonry')
        box(x,0,base+2.19,width-1.68*r,1.49,.33,'Cornice')
        if j<bays:
            vault(x+width/2,0,base+2.49,r,(width-2*r)*.5,1.28,'Masonry',9)
    box(0,0,base+2.44+width*.5,width*bays+.78,1.54,.35,'Cornice',.08)


def rome(k):
    # The portico frames a recessed red and black marble floor.
    for s in (-1,1):
        with place(s*9.39,17.74,7.534):
            for j in range(7):
                u=(j-3)*.79
                for l in (-1,1):
                    box(u,l*.94,0,.75,.22,.025,'Lacquer' if j%2==0 else 'Cornice')
                with place(u,0,.01,pi/4):
                    box(0,0,0,.48,.48,.032,'Lacquer' if j%2 else 'Silk')
            if k%2==0:
                for j in (-1,1):
                    box(j*2.91,1.69,3.98,.52,.78,1.13,'Masonry',.065)
                for j in range(4):
                    box(-2.87+j*1.93,1.75,4.45,1.85,.99,.31,'Roof',.048)
    with place(0,26.1,0,.07*(k-1)):
        box(0,0,0,23,2.11,5.92,'Basalt')
        arcade(7,3.12,5.86,1.16)
        if k%2==0:
            arcade(7,3.12,10.19,1.16)
        box(0,0,14.48 if k%2==0 else 10.15,22.58,1.21,.19,'Roof')
    # A watchtower on the supply side, facing the aqueduct.
    with place(13.45,27,0,.26):
        box(0,0,0,5.42,5.26,13.4,'Masonry',.23)
        for z in (7.14,10.52,13.26):
            box(0,0,z,5.81,5.51,.51,'Cornice',.09)
        for x in (-1.52,0,1.52):
            box(x,-2.64,11.21,.86,.14,1.46,'Shadow')
        kit.mesh.loft([[(-w,-w,h),(w,-w,h),(w,w,h),(-w,w,h)]
                       for w,h in ((3.23,13.62),(.52,15.87))],kit.colors['Roof'])


def nordic(k):
    kit.coast.fjord(kit,k)
    if k==3:
        # A low rope rail flanks the six descending steps to the longship.
        # Leave the centre and the berthing area beyond the last step open.
        for s in (-1,1):
            x=1.77*s
            for j in (0,2,5):
                y=11.72+.41*j
                h=7.64-.19*j
                post(x,y,[(4.87,.154),(h+.84,.139),(h+.96,.2),(h+1.06,.18)],'Cedar',8)
                post(x,y,[(h+.65,.16),(h+.79,.16)],'Gold',8)
                post(x,y,[(h+1.04,.2),(h+1.16,.114)],'Snow',7)
            for a,b in ((0,2),(2,5)):
                pole([(x,11.72+.41*j,8.35-.19*j-.15*sin(i*pi/6))
                      for i in range(7) for j in [a+(b-a)*i/6]],.057,'Silk',5)
    else:
        for side in (-1,1):
            # Timber revetments with painted shields and conical iron bosses.
            for j in range(5):
                x=side*(2.43+j*.73)
                post(x,11.56,[(7.94,.104),(8.64,.113),(8.91,.042)],'Cedar',6)
                disk(x,11.79,8.42,.321,.17,'Sail red' if j%2 else 'Terrace',10)
                disk(x,11.86,8.42,.116,.14,'Gold',8)
            box(3.88*side,11.56,8.45,3.01,.16,.17,'Snow')
    # A pair of pitched boathouse roofs on the far bank above a landing.
    with place(-1.64,25.55,0,.065*k):
        box(0,0,0,10.44,6,6.11,'Basalt',.28)
        for j in range(12):
            box(j*.86-4.73,-3.04,5.46,.83,2,.61,'Cedar',.048)
        for i in (-1,1):
            with place(i*2.39,0,6.08):
                box(0,0,0,4.15,5.08,3.11,'Terrace')
                for s in (-1,1):
                    box(s*.73,-2.62,0,1.4,.21,2.95,'Cedar')
                    for h in (.48,2.27):
                        box(s*.73,-2.79,h,1.52,.17,.19,'Gold')
                    pole([(s*2.64,-3.17,2.21),(0,-3.17,5.91),(-s*.56,-3.17,6.74)],.154,'Terrace')
                kit.mesh.loft([[(u,y,z) for u,z in ((-2.51,2.57),(2.51,2.57),(0,6.17))]
                               for y in (3.08,-3.08)],kit.colors['Roof'])
                for s in (-1,1):
                    for j in range(5):
                        y=j*1.22-3.04
                        w=s*(1.71+.38*cos(j*2.51))
                        kit.ribbon([(0,y,6.22),(w,y,6.22-1.42*abs(w))],
                                   [(0,y+1.23,6.22),(.92*w,y+1.23,6.22-1.31*abs(w))],'Snow')
                disk(0,-3.09,3.76,.49,.15,'Light',10)
        for s in (-1,1):
            post(s*4.85,-3.92,[(4.71,.19),(7.13,.162),(7.31,.24)],'Terrace',7)
    kit.coast.spine(kit,k)


def crossing(style,k):
    # The piers carry both a horizontal deck and the diagonal web members.
    neon=style=='cyber'
    y=25.31
    span_h=(13 if neon else 11)+1.08*(k%2)
    for i in (-1,0,1):
        x=i*12
        plate(x,y,0,2.81,3.25,6.4,.32,'Masonry')
        for s in (-1,1):
            u=x+s*.67
            pole([(u,y,6.4),(u,y,span_h-2.05),(u+s*1.41,y,span_h)],.38,'Cornice',6)
            if neon:
                box(u,y-.39,7,.13,.11,span_h-9,'Light')
        box(x,y,span_h-.31,5.25,2.41,.4,'Masonry')
    box(0,y,span_h,28,2.05,.44,'Basalt',.09)
    if neon:
        for s in (-1,1):
            for i in range(6):
                box(s*(1.16+i*2.33),y,span_h+.38,2.22,1.78,1.78,'Roof',.09)
                box(s*(1.16+i*2.33),y-.91,span_h+.83,1.97,.14,.67,'Light' if i%3==0 else 'Cornice')
        box(0,y,span_h+2.18,28,2.16,.22,'Masonry')
        box(0,y-1.11,span_h+2.15,28,.12,.19,'Sign')
    else:
        for u in (-.57,.57):
            pole([(-16,y+u,span_h+.85),(16,y+u,span_h+.85)],.425,'Roof',9)
            for i in range(-5,6):
                pole([(i*2.58,y+u,span_h+.85),(i*2.58+.17,y+u,span_h+.85)],.514,'Gold',9)
        for j in (-1,1):
            pole([(i*1.72,y+j,span_h+.37+1.36*(i%2)) for i in range(-8,9)],.083,'Cornice',5)
            box(0,y+j,span_h+1.71,27.7,.148,.154,'Masonry')
        for s in (-1,1):
            pole([(s*16,y+.57,span_h+.85),(s*16,y+.57,span_h+2),(s*16,y+5,span_h+2)],.42,'Roof',8)


def cyber(k):
    # Arched ticket canopies beside the tramway, clear of the rolling stock.
    if not k%2:
        for s in (-1,1):
            with place(s*5.91,14.18,7.74):
                plate(0,0,-1.13,3.61,1.76,1.33,.35,'Masonry')
                for u in (-1.36,1.36):
                    pole([(u,0,0),(u,.29,2.56),(u,-.42,3.37)],.132,'Cornice',6)
                    pole([(u,-.128,1),(u,.11,2.51)],.053,'Light',5)
                for i in range(6):
                    plate(i*.61-1.525,-.29,3.26,.59,1.83,.21,.08,'Roof')
                box(0,-1.18,3.28,3.76,.112,.112,'Sign')
                box(0,-.52,2.61,1.97,.17,.69,'Basalt')
                for i in range(4):
                    box(i*.39-.57,-.62,2.78,.26,.079,.32,'Light' if i==3 else 'Sign')
    else:
        for side in (-1,1):
            with place(side*4.65,14.77,7.77):
                plate(0,0,0,1.62,1.62,.21,.26,'Cedar')
                for i in range(5):
                    box(0,-.53+i*.26,.22,1.27,.13,.13,'Cornice')
                for x in (-.72,.72):
                    box(x,0,.22,.07,1.23,.14,'Sign')
    crossing('cyber',k)
    for s in (-1,1):
        with place(s*14.77,25.31,0):
            plate(0,0,0,4.49,4.41,16.21,.66,'Basalt')
            for j in range(5):
                plate(0,0,7.23+j*1.69,4.67,4.61,.39,.61,'Roof')
            plate(0,0,16.17,4.68,4.46,.37,.73,'Sign')
            for i in (-1,1):
                post(i*1.29,0,[(16.53,.152),(19+i,.07)],'Cornice',6)
                post(i*1.29,0,[(18.87+i,.134),(19.36+i,.064)],'Light',6)


def steam(k):
    for side in (-1,1):
        # Brass valve chests connected to the corner boiler intakes.
        with place(side*4.31,15.46,7.72):
            plate(0,0,0,2.39,1.36,.27,.25,'Masonry')
            box(0,0,.26,1.92,.94,1.39,'Lacquer',.105)
            for j in (-1,1):
                post(j*.87,0,[(.24,.148),(1.72,.151),(1.89,.081)],'Gold',7)
                pole([(j*.87,0,1.61),(j*.87,.85,1.61),(j*.51,1.43,2.47),(j*.51,2.11,2.47)],.146,'Roof',7)
            plate(0,0,1.59,2.26,1.26,.21,.24,'Gold')
            disk(0,-.38,1.02,.16,.61,'Gold',8)
            ring(0,-.92,1.02,.56,.072,'Roof',14)
            for i in range(3):
                a=tau*i/6
                pole([(.56*s*cos(a),-.92,1.02+.56*s*sin(a)) for s in (-1,1)],.049,'Gold',5)
            for j in range(-2,3):
                box(j*.27,0,1.78,.13,.88,.082,'Cedar')
    crossing('steam',k)


def springs(k):
    # A scalloped fence wraps the two sides of each garden.
    for s in (-1,1):
        with place(s*4.08,14.68,7.73):
            for j in range(-4,5):
                h=.76+.13*cos(j*1.52)
                x=j*.43
                box(x,0,0,.31,.14,h,'Silk',.051)
                post(x,0,[(h-.025,.153),(h+.12,.091)],'Lacquer',6)
            box(0,.12,.29,3.89,.14,.19,'Roof')
            box(0,.12,.62,3.89,.14,.14,'Roof')
    # A second archipelago with a candy aqueduct, small waterfalls beneath it.
    with place(0,25.15,0,.052*(k-2)):
        for i in (-1,0,1):
            u=i*6.98
            post(u,0,[(0,2.9),(8.76,2.11),(9.41,2.32)],'Masonry',10)
            post(u,0,[(9.28,2.35),(9.89,2.39),(10.18,2.14)],'Moss',10)
            post(u,-.28,[(10,.51),(11.41,.38)],'Cedar',7)
            for s in (-1,1):
                town.pom(u+s*.78,-.26,11.41,1.16,'Leaves')
            town.pom(u,-.28,12.12,1.31,'Foliage')
        for s in (-1,1):
            for i,color in enumerate(('Roof','Silk','Lacquer')):
                vault(3.49*s,0,6.58,2.73+.26*i,.25,1.28,color,12)
            kit.mesh.loft([[(u-.6,v,z),(u+.6,v,z),(u+.6,v+.24,z),(u-.6,v+.24,z)]
                           for u,v,z in ((3.49*s,-1,5.16),(3.49*s,-.79,6.47),(3.49*s,-.27,8.71))],
                          kit.colors['Runoff'])


def ink(k):
    # Newsstands, striped awnings and paper stacks on the empty corner kerbs.
    for s in (-1,1):
        with place(s*4.13,15.12,7.76):
            plate(0,0,0,2.19,1.23,.18,.19,'Ink')
            box(0,0,.14,1.96,1.11,.94,'Lacquer')
            box(0,0,.97,2.19,1.34,.12,'Ink')
            for u in (-.91,.91):
                post(u,0,[(1.06,.091),(2.17,.094)],'Ink',6)
            for j in range(6):
                u=(j-2.5)*.381
                box(u,0,2.08,.379,1.72,.31,'Gold' if j%2 else 'Lacquer',.057)
                box(u,-.84,1.91,.379,.11,.21,'Gold' if j%2 else 'Lacquer')
            box(0,0,2.37,2.41,1.76,.14,'Ink')
            for i in (-1,0,1):
                box(i*.51,-.08,1.09,.45,.79,.19,'Silk')
                box(i*.51,-.08,1.29,.078,.79,.046,'Ink')
    # The two trusses follow the lower kerbs of the traffic deck.
    for s in (-1,1):
        x=s*13
        plate(x,25.07,0,3.55,3.77,15.42,.43,'Masonry')
        for j in range(4):
            plate(x,25.07,14.87+j*.75,3.91-.69*j,4.16-.64*j,.85,.39,'Roof')
            box(x,23.09+.31*j,15.12+j*.75,2.67-.62*j,.27,.28,'Gold')
        for z in (8,11,14):
            box(x,23.1,z,3.34,.38,.43,'Cornice')
    for s in (-1,1):
        path=[(i*1.3,25.04+s*.62,8.64+6.32*(i/10)**2) for i in range(-10,11)]
        pole(path,.164,'Gold',6)
        for x,y,z in path[1:-1:2]:
            pole([(x,y,7.36),(x,y,z)],.084,'Masonry',5)
        box(0,25+s*.62,7.13,25.31,.24,.34,'Lacquer')
    box(0,25,6.86,26,1.89,.34,'Ink')


def build(name):
    kit.style=town.style=name
    kit.reset_scene()
    kit.mesh=kit.Sculpture()
    kit.colors={}
    kit.COASTS.update(town.TOWNS)
    kit.materials()
    if name=='cyber':
        town.pigment('Light','19defa',.07,.2,1.32)
        town.pigment('Sign','fe309b',0,.22,1.15)
    if name=='springs':
        town.islands.palette(town)
        town.pigment('Runoff','4cc9ed',.13,.26)
    if name=='ink':
        town.pigment('Ink','0c0820')
        town.pigment('Gold','ffce04')
    for k in range(4):
        with place(0,0,0,k*pi/2):
            approach(name,k)
            builders[name](k)
    court_workshops.build(name)
    if name=='springs':
        town.islands.sky_route(kit,town)
    obj=kit.mesh.object('district-'+name)
    kit.finish_surface(obj,reach=.78)
    if name=='springs':town.islands.dye(obj,kit)
    folder=kit.MODELS/'scenery'
    kit.export_model(obj,32000,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)


builders={fn.__name__:fn for fn in (japan,greece,rome,nordic,cyber,steam,springs,ink)}
if __name__=='__main__':
    for selection in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or builders:
        build(selection)
