"""Four playable landscape dioramas. +Y is the far shore, Z=12 the laser table.
Run from the root with blender -b -P tools/blender/assets/heritage-courts.py
Pass an optional selection after --. Coordinates below are metres above the bed.
"""
from contextlib import contextmanager
from math import sin, cos, pi, tau
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
sys.path.insert(0, str(Path(__file__).parent))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint
import court_gardens as garden
import court_coasts as coast

kit=sys.modules[__name__]

# Bedrock, cut stone, arris, paving, berm, timber, paint, tiles, foliage, tips, sea.
COASTS = {
    'japan':  '444254 746a6d b7aba0 978076 707641 472231 b82d19 214147 38512b 9eac49 19616a',
    'greece': '595964 d4b794 fff0cd c99769 819547 71513e 13559a d88856 1e4d44 778543 009bb2',
    'rome':   '633e40 b57255 e9b884 b48368 8e883e 54232c 921c24 a64025 293f33 737332 216265',
    'nordic': '202e46 425372 a1bacc 69504a 859ba9 3e2726 9c3527 2c3b48 123038 39615e 103655',
}
SEA = 5.2
SHORE = 7.65


def materials():
    def coat(name, value, metal=.01, rough=.78, glow=0):
        rgb = tuple((int(value[j:j+2],16)/255)**2.2 for j in (0,2,4))
        return paint(name, rgb, metal, rough, glow)

    names = 'Basalt Masonry Cornice Terrace Moss Cedar Lacquer Roof Foliage Leaves Water'
    for name, value in zip(names.split(), COASTS[style].split()):
        if name == 'Water':
            colors[name] = coat(name,value,.18,.27)
        elif name == 'Lacquer':
            colors[name] = coat(name,value,.18,.34)
        else:
            colors[name] = coat(name,value)
    rock={'greece':'ae927c','nordic':'455773','japan':'51465a','rome':'964e43',
          'springs':'c37946','steam':'513c38','ink':'293150','cyber':'253751'}
    colors['Strata']=coat('Strata',rock[style])
    if style=='greece':
        colors['Plaster']=coat('Plaster','fff6e2')
    colors['Gold'] = coat('Gold','f9b248',.63,.32)
    colors['Light'] = coat('Light','ffb950',0,.35,2.0)
    colors['Snow'] = coat('Snow','dfedff')
    colors['Flowers'] = coat('Flowers','ed7596')
    colors['Petals'] = coat('Petals','ffc5c2')
    colors['Silk'] = coat('Silk','f4daaf')
    if style=='rome':
        colors['Runoff']=coat('Runoff','328d9b',.18,.19)
        colors['Surf']=coat('Surf','b0ede9',.04,.22,.21)
    if style=='nordic':
        colors['Sail red']=coat('Sail red','aa2923')
        colors['Sail linen']=coat('Sail linen','ffddb2')
        colors['Sail trim']=coat('Sail trim','3d2127')
    colors['Shadow'] = coat('Shadow','1d1927')
    if style in garden.HUES:
        for mat, shade in zip(('Frond','Bud','Blossom'),garden.HUES[style]):
            colors[mat]=coat(mat,shade)


@contextmanager
def place(x, y, z, turn=0, size=1):
    """Author a reusable part in its own local frame."""
    start = len(mesh.vertices)
    yield
    c,s = size*cos(turn),size*sin(turn)
    for i in range(start,len(mesh.vertices)):
        u,v,w = mesh.vertices[i]
        mesh.vertices[i] = (x+c*u-s*v,y+s*u+c*v,z+size*w)


def box(x,y,z,w,d,h,mat,lip=0):
    a,b=w/2,d/2
    def corners(t,k):
        return [(x+sx*(a-k),y+sy*(b-k),t) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    l=min(lip,a*.44,b*.44,h*.48)
    rings=[corners(z,0),corners(z+h-l,0)]
    if l:
        rings.append(corners(z+h,l))
    mesh.loft(rings,colors[mat])


def post(x,y,rows,mat,n=10):
    mesh.lathe([(x,y,z,r,r) for z,r in rows],colors[mat],n,phase=pi/n)


def pole(path,r,mat,n=7):
    mesh.cable([(*p,r) for p in path],colors[mat],n)


def ribbon(a,b,mat):
    # A run of paired points, e.g. an embroidered edge or a curved sail.
    i=len(mesh.vertices)
    mesh.vertices.extend(a+b)
    for j in range(len(a)-1):
        k=i+j
        mesh.face((k,k+1,k+1+len(a),k+len(a)),colors[mat])


def chip(x,y,z,w,d,h,mat,cap=None,n=7):
    # Individual radial cuts keep clusters from sharing a repeated silhouette.
    phase=rand()*tau
    rings=[]
    for j,(f,t) in enumerate(((.70,-.34),(1,.19),(.65,.8),(.28,1))):
        ring=[]
        for i in range(n):
            angle=phase+tau*i/n+.16*j
            r=f*(.79+.36*rand())
            ring.append((x+w*r*cos(angle),y+d*r*sin(angle),z+h*(t+.14*rand())))
        rings.append(ring)
    mesh.loft(rings,colors[mat],[colors[mat],colors[cap or mat],colors[cap or mat]])


def crown(x,y,z,r,rose):
    """Overlapping sprays with a darker underside and a sunlit outer edge."""
    shade,tip=('Flowers','Petals') if rose else ('Foliage','Leaves')
    coast.spray(kit,x,y,z,r,.9*r,.92*r,rand()*tau,shade,tip)
    for i in range(9 if style!='greece' else 16):
        a=i*2.4+.68*x+.96*y
        b=r*(.5+.56*rand())
        t=z+r*(.14+rand()*.36)-.36*(b-.73*r)
        u,v=x+b*cos(a),y+b*sin(a)
        # Tufts of overlapping leaves catch the rim light along the silhouette.
        l=r*(.17+.19*rand())
        dx,dy=l*cos(a),l*sin(a)
        garden.leaf(mesh,colors[('Blossom' if rose else 'Bud') if i%3==0 else tip],
                    u-dx,v-dy,t+.19*l,a,2.1*l,.76*l,-.74*l,.36*l)


def amphora():
    post(0,0,[(0,.26),(.14,.28),(.28,.19),(.72,.44),(1,.42),
              (1.13,.21),(1.42,.19),(1.44,.27),(1.54,.26)],'Roof',12)
    post(0,0,[(.72,.451),(.96,.436)],'Lacquer',12)
    post(0,0,[(1.535,.178),(1.544,.183)],'Shadow',12)
    for side in (-1,1):
        pole([(side*.17,0,1.34),(side*.36,0,1.39),(side*.52,0,1.27),
              (side*.51,0,1.11),(side*.36,0,1)],.057,'Roof',6)


def lantern():
    post(0,0,[(-1.16,.024),(-.99,.052),(-.95,.11),(-.37,.092),(0,.032)],'Gold',6)
    post(0,0,[(-.93,.11),(-.82,.22),(-.55,.22),(-.43,.13)],'Light',8)
    for h in (-.98,-.49):
        post(0,0,[(h,.14),(h+.083,.15)],'Cedar',8)


def tree(x,y,z,s):
    with place(x,y,z,rand()*tau,s):
        if style=='nordic':
            coast.needles(kit,trees,0,0,0,1,True)
        elif style in ('greece','rome') and rand()>(.28 if style=='greece' else .43):
            post(0,0,[(-.2,.18),(1,.11)],'Cedar',6)
            layers=[]
            for h,r in ((.42,.24),(.64,.52),(1.6,.66),(2.1,.5),(2.3,.57),(3.8,.31),(4.57,.046)):
                ring=[]
                for i in range(10):
                    a=i*tau/10+.28*h
                    width=r*(1+.19*sin(4*a+x)+.11*sin(3*a+y+h))
                    ring.append((width*cos(a)+.008*h*h,width*sin(a),h+r*.21*cos(3*a)))
                layers.append(ring)
            mesh.loft(layers,colors['Foliage'],[colors['Foliage']]*4+[colors['Leaves']]*2)
            for i in range(26):
                a=i*2.4
                r=.49-.013*i
                garden.leaf(mesh,colors['Leaves' if i%3 else 'Frond'],r*cos(a),r*sin(a),
                            .67+i*.13,a,r*.63,.16,.56,.14)
        else:
            cherry=style=='japan'
            mesh.cable([(0,0,-.35,.35),(-.21,0,1.14,.28),(.15,.16,2.10,.17),
                        (.29,0,2.85,.075)],colors['Cedar'],7)
            for i in range(9):
                a=i*2.4
                dx,dy=cos(a),sin(a)
                reach=.59+(.15 if cherry else .14)*(8-i)
                t=1.86+i*.193+.31*rand()
                pole([(-.10,0,1.29),(.61*reach*dx,.61*reach*dy,t-.46),
                      (reach*dx,reach*dy,t)],.088,'Cedar',5)
                crown(reach*dx,reach*dy,t,.63+rand()*.29,cherry)
            crown(.04,0,3.8,.89,cherry)


def lit_post(x,y,z):
    with place(x,y,z):
        box(0,0,0,.68,.68,.21,'Masonry',.06)
        post(0,0,[(.20,.23),(.33,.17),(1.08,.12),(1.16,.33)],'Cedar',8)
        if style=='japan':
            box(0,0,1.15,.42,.42,.49,'Light')
            for i in (-1,1):
                for j in (-1,1):
                    box(.22*i,.22*j,1.13,.052,.052,.54,'Cedar')
            post(0,0,[(1.64,.55),(1.72,.57),(1.98,.11)],'Roof',4)
            post(0,0,[(1.98,.09),(2.12,.025)],'Gold')
        else:
            post(0,0,[(1.13,.23),(1.38,.49),(1.43,.49)],'Gold')
            mesh.lathe([(0,0,1.4,.33,.32),(0,0,1.62,.24,.25),
                        (.12,0,1.95,.019,.016)],colors['Light'],7)


def quays():
    # Bed and islands, with long lines of stonework following the sightlines.
    box(0,0,0,154,154,SEA,'Water')
    nord=style=='nordic'
    top='Snow' if nord else 'Moss'
    coast.watershed(kit)
    # Terraced base using four continuous, inset landings beneath the deck.
    for i,(w,h,t,col) in enumerate(((23.8,4,2.98,'Basalt'),(23.4,6.98,.45,'Masonry'),
                                   (23,7.43,.22,'Cornice'),(20.8,7.65,.42,'Masonry'),
                                   (20.36,8.07,.23,'Cornice'))):
        box(0,0,h,w,w,t,'Terrace' if i==4 and style in ('greece','rome') else col,.11)
    if style in ('greece','rome'):
        for k in range(4):
            with place(0,0,0,k*pi/2):
                box(0,9.97,8.295,19.96,.28,.014,'Lacquer')
                for i in range(-19,20):
                    x=i*.498
                    ribbon([(x-.121,9.97,8.316),(x,9.849,8.316)],
                           [(x,10.091,8.316),(x+.121,9.97,8.316)],'Gold')
    for k in range(4):
        with place(0,0,0,k*pi/2):
            for i in range(-9,10):
                box(i*1.14,10.94,7.64,1.11,1.07,.10,'Terrace',.036)
                if i%2==0:
                    box(i*1.14,11.22,7.735,.41,.105,.018,'Gold')
            for i in (-1,1):
                lit_post(6.6*i,11,7.73)
                for j in range(4):
                    x=i*(3.74+j*2.12)
                    box(x,11.45,7.68,2.05,.34,.31,'Masonry',.04)
                    box(x,11.45,7.99,2.09,.4,.092,'Cornice',.028)
                for j in range(11):
                    chip((2.61+j*.81)*i,11.96+rand()*.32,5.25,.84,.83,.63+rand()*.88,'Basalt',top,5)
            if style=='nordic' and k==3:
                # The launch pier ends at the hull.
                for i in range(6):
                    box(0,11.72+i*.41,6.43,3.8,.41,1.21-.19*i,'Terrace',.036)
                continue
            with place(0,17,0):
                mesh.lathe([(0,0,z,w,d) for z,w,d in ((3,8.2,6.2),(6.78,7.48,5.83),
                            (7.48,7.1,5.6),(7.65,6.76,5.44))],colors['Basalt'],16,
                           bands=[colors['Basalt'],colors['Masonry'],colors[top]])
                for i in range(20):
                    a=i*2.4
                    chip(7.23*cos(a),5.87*sin(a),5.51,.91+rand()*.55,1.11,1.55+rand()*.94,
                         'Basalt',top if i%3 else 'Masonry',5)
                for side in (-1,1):
                    for j in range(3):
                        # The two arched bridges have hanging lamps just
                        # beyond the east and west groves. Keep their swing clear.
                        bridge=style=='japan' and k in (1,3)
                        reach=4.96+.48*rand()-(.62 if bridge else 0)
                        size=(.61+rand()*.49)*(.86 if bridge else 1)
                        tree(side*reach,-2.85+2.55*j,7.53,size)
                for j in range(6):
                    box(0,-5.58+.52*j,7.51,3.18,.5,.24,'Terrace',.036)
            for i in (-1,1):
                for j in range(7):
                    t=rand()*5
                    chip(i*(2.5+t*.34+rand()),12.82+t,7.64,.42,.43,.27+rand()*.32,
                         'Foliage',top if j%3 else 'Leaves',5)


def torii():
    for side in (-1,1):
        x=side*1.98
        post(x,0,[(-.16,.41),(.31,.41),(.52,.32)],'Basalt')
        post(x,0,[(.52,.32),(.64,.32)],'Gold')
        mesh.cable([(x,0,.52,.267),(.93*x,0,4.14,.20)],colors['Lacquer'],12)
        box(.93*x,0,4.12,.71,.64,.19,'Gold',.06)
        with place(2.61*side,0,4.46,0,1.21):
            lantern()
    box(0,0,3.35,5.86,.28,.32,'Lacquer',.05)
    box(0,0,3.48,.69,.48,.96,'Cedar',.035)
    box(0,-.25,3.56,.54,.028,.79,'Gold')
    for h,w,d,m in ((4.31,6.52,.28,'Lacquer'),(4.59,6.96,.14,'Gold'),(4.73,7.15,.27,'Roof')):
        rings=[]
        for i in range(-5,6):
            x=i*w/10
            z=h+.41*(i/5)**4
            rings.append([(x,-.38,z),(x,.38,z),(x,.38,z+d),(x,-.38,z+d)])
        mesh.loft(rings,colors[m])
    pole([(-1.9,0,3.27),(-1,0,2.88),(0,0,2.76),(1,0,2.88),(1.9,0,3.27)],.047,'Gold')
    for x in range(-2,3):
        h=2.76+.04*x*x
        post(.52*x,0,[(h-.4,.11),(h-.35,.14),(h,.044)],'Silk',5)


def pagoda():
    box(0,0,-.15,5.6,5.6,.6,'Masonry',.19)
    # A stone engawa wraps the central block. The four entrance stairs
    # meet the paths and the rail continues around each outside corner.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            box(0,-2.59,.23,5.96,.97,.22,'Terrace',.037)
            for j in range(3):
                box(0,-3.69+j*.255,0,1.63,.32,.14*(j+1),'Masonry',.035)
            for s in (-1,1):
                for j in range(4):
                    u=s*(.92+j*.512)
                    box(u,-2.928,.42,.119,.124,.74,'Lacquer')
                    box(u,-2.928,1.14,.167,.168,.117,'Gold')
                for h in (.61,1.04):
                    box(s*1.93,-2.93,h,2.24,.105,.094,'Lacquer')
    for storey in range(3):
        h=.45+storey*2.15
        w=2.02-.29*storey
        box(0,0,h,w*2,w*2,1.9,'Cedar')
        for side in range(4):
            with place(0,0,h,side*pi/2):
                box(0,-w,.04,2*w+.8,.82,.16,'Lacquer')
                for i in range(-3,4):
                    box(w*i/3,-w,.12,.128,.31,1.67,'Lacquer',.017)
                    if i<3:
                        box(w*(i+.5)/3,-w-.023,.54,w*.22,.05,.79,'Light' if i in (0,-1) else 'Silk')
                for t in (.76,1.05,1.51):
                    box(0,-w-.06,t,2*w,.09,.062,'Cedar')
                box(0,-w,1.62,w*2+.31,.52,.24,'Lacquer')
                # A shallow concave tiled apron curls up under its corner caps.
                def row(u):
                    a=w+1.04-u*1.98
                    return [(j*a/8,-a,1.83+1.06*u*u+.48*(j/8)**4*(1-u)) for j in range(-8,9)]
                for layer in range(4):
                    ribbon(row(layer/4),row((layer+1)/4),'Roof')
                pole(row(0),.089,'Gold',6)
                for j in range(0,16,2):
                    pole([row(i/4)[j] for i in range(5)],.071 if not j else .032,
                         'Gold' if not j else 'Basalt',5)
                with place(w+.94,-w-1,2.21):
                    lantern()
    post(0,0,[(7.58,.87),(7.81,.69),(8.56,.21),(9.73,.038)],'Roof')
    for i in range(5):
        h=8.12+i*.26
        post(0,0,[(h,.45-.064*i),(h+.12,.33-.065*i)],'Gold')


def column(x,y):
    box(x,y,.58,.87,.87,.21,'Cornice',.044)
    post(x,y,[(.78,.44),(.91,.42),(1.04,.34)],'Cornice',12)
    mesh.lathe([(x,y,1.03,.31,.31),(x,y,2.12,.319,.319),(x,y,4.36,.266,.266)],
               colors['Masonry'],24,12,.060)
    post(x,y,[(4.31,.32),(4.40,.33),(4.54,.46),(4.63,.43)],'Cornice',12)
    box(x,y,4.61,.92,.92,.19,'Cornice',.043)


def temple(solar=False):
    for i in range(3):
        box(0,0,-.15+i*.25,8.35-i*.47,5.83-i*.45,.265,'Cornice',.044)
    box(0,0,.6,4.77,2.25,4.23,'Masonry')
    box(0,-1.15,.6,1.62,.17,3.5,'Shadow')
    box(0,-1.26,.62,1.42,.09,3.2,'Lacquer')
    for side in (-1,1):
        for j in range(6):
            column((j-2.5)*1.28,side*2.02)
        for j in range(2):
            column(side*3.2,j*1.32-.66)
    for i,(z,w,d,h,mat) in enumerate(((4.78,7.39,5,.31,'Cornice'),(5.09,7.27,4.94,.43,'Lacquer'),
                                    (5.52,7.78,5.55,.18,'Cornice'))):
        box(0,0,z,w,d,h,mat,.045)
    for side in (-1,1):
        with place(0,0,0,pi if side<0 else 0):
            for i in range(-8,9):
                box(i*.43,-2.49,5.10,.19,.09,.41,'Cornice')
            mesh.loft([[(-3.82,y,5.7),(0,y,7.23),(3.82,y,5.7)] for y in (-2.61,-2.39)],colors['Masonry'])
            pole([(-3.89,-2.74,5.70),(0,-2.74,7.31),(3.89,-2.74,5.70)],.115,'Cornice')
            with place(0,-2.69,6.24,0,.49):
                pole([(0,-.07,0),(0,.12,0)],.79,'Gold',16)
                for j in range(12):
                    a=tau*j/12
                    pole([(.82*cos(a),0,.82*sin(a)),(1.13*cos(a),0,1.13*sin(a))],.049,'Gold',5)
            mesh.loft([[(x,y,h) for x,h in ((0,7.22),(3.91,5.65),(3.91,5.81),(0,7.38))]
                       for y in (-2.73,2.73)],colors['Roof'])
            for j in range(-9,10):
                pole([(0,j*.29,7.38),(3.93,j*.29,5.8)],.068,'Roof',6)
    pole([(0,-2.88,7.43),(0,2.88,7.43)],.13,'Cornice')
    if solar:
        # A west-facing instrument on the saddle of the pediment. The
        # two stone cheeks follow both slopes, leaving the cornice intact.
        with place(0,0,7.36,-.31):
            for s in (-1,1):
                pole([(s*1.98,0,-.87),(s*1.18,0,.24),(s*.36,0,.33)],.241,'Plaster',8)
                post(s*1.72,0,[(-.74,.321),(.16,.27),(.29,.386),(.44,.33)],'Masonry',9)
            post(0,0,[(-.79,1.21),(.13,1.15),(.32,1.38),(.63,.77),(.81,.51)],'Lacquer',16)
            post(0,0,[(.32,1.39),(.43,1.34)],'Gold',16)
            for r,th,c in ((1.85,.137,'Gold'),(1.59,.114,'Lacquer')):
                pole([(r*cos(i*tau/32),0,2.26+r*sin(i*tau/32)) for i in range(33)],th,c,8)
            for j in range(16):
                a=j*tau/16
                pole([(r*cos(a),0,2.26+r*sin(a)) for r in (1.43,2.07 if j%4 else 2.27)],.068,'Gold',5)
            with place(0,0,2.26,.94):
                pole([(1.61*cos(i*tau/28),0,1.61*sin(i*tau/28)) for i in range(29)],.101,'Gold',7)
            pole([(-1.57,0,1.57),(1.57,0,2.95)],.072,'Gold',7)
            mesh.lathe([(0,0,2.26+.54*sin(t),.54*cos(t),.54*cos(t))
                        for t in (-1.49,-1.02,-.5,0,.5,1.02,1.49)],colors['Light'],12)


def rotunda():
    post(0,0,[(-.22,3.65),(.25,3.65),(.29,3.31),(.6,3.31)],'Cornice',24)
    for i in range(10):
        with place(0,0,0,i*tau/10):
            column(0,2.66)
    post(0,0,[(4.79,3.25),(5.09,3.25),(5.21,3.36)],'Cornice',24)
    if style=='greece':
        post(0,0,[(4.87,3.27),(5.07,3.27)],'Lacquer',32)
        post(0,0,[(5.26,3.52),(5.38,3.54)],'Gold',32)
        for i in range(20):
            with place(0,0,0,i*tau/20):
                box(0,3.27,4.884,.25,.068,.181,'Gold')
    post(0,0,[(5.21,3.49),(5.41,3.52),(6.37,1.21),(6.55,.19)],
         'Lacquer' if style=='greece' else 'Roof',32)
    for i in range(20):
        with place(0,0,0,i*tau/20):
            pole([(0,3.51,5.36),(0,1.22,6.39),(0,.17,6.56)],.063,'Gold',5)
    post(0,0,[(6.54,.24),(6.8,.29),(7.44,.04)],'Gold')


def fountain():
    # A branch of the upper channel descends into a drinking basin.
    box(0,.01,3.12,.62,1.58,2.2,'Masonry',.041)
    box(0,-.8,4.87,.88,.36,.48,'Cornice',.07)
    pole([(0,-.91,5.08),(0,-1.23,5.08)],.19,'Gold',10)
    post(0,-2.14,[(-.29,1.28),(.09,1.28),(.16,1.11),(.63,1.24),
                  (.69,1.29),(.78,1.29)],'Cornice',20)
    post(0,-2.14,[(.19,1.15),(.55,1.25)],'Lacquer',20)
    post(0,-2.14,[(.78,1.11),(.79,1.11)],'Runoff',20)
    for r in (.31,.71):
        pole([(cos(a*tau/20)*r,-2.14+sin(a*tau/20)*r,.81) for a in range(21)],.025,'Surf',4)
    for j in (-1,0,1):
        mesh.cable([(j*.08*(1+t*.081),-1.21-.11*t,5.08-.061*t*t,.064+.007*t)
                    for t in range(10)],colors['Runoff' if j else 'Surf'],6)
    for i in range(9):
        a=i*tau/9
        pole([(0,-2.14,.79),(.32*cos(a),-2.14+.32*sin(a),1.03+.16*sin(a*7)),
              (.49*cos(a),-2.14+.49*sin(a),.8)],.049,'Surf',5)


def arcade(n):
    # Alternating voussoirs enclose genuine openings. Piers continue into the lake.
    for j in range(n+1):
        x=(j-n/2)*3.76
        box(x,0,-3.18,1.24,1.65,3.44,'Basalt',.074)
        box(x,0,.23,.91,1.16,2.71,'Masonry',.063)
        box(x,0,2.87,1.16,1.42,.29,'Cornice',.047)
        if j==n:
            continue
        x+=1.88
        for i in range(13):
            def wedge(a):
                depth=.79 if i==6 else .69
                def point(r,y):
                    return (x+cos(a)*r,y,3.13+r*sin(a))
                return [point(r,y) for r,y in ((1.38,-depth),(1.87,-depth),(1.87,depth),(1.38,depth))]
            mesh.loft([wedge(pi*i/13),wedge(pi*(i+1)/13)],colors['Cornice' if i%2==0 else 'Terrace'])
        # Masonry between the curved intrados and the channel.
        for side in (-1,1):
            mesh.loft([[(x+1.84*side*cos(pi*k/12),y,3.14+1.84*sin(pi*k/12)) for k in range(7)]
                       +[(x+side*1.84,y,4.98)] for y in (-.58,.58)],colors['Masonry'])
    length=n*3.76+1.34
    box(0,0,4.96,length,1.66,.25,'Cornice',.051)
    box(0,0,5.21,length,1.45,.86,'Masonry',.078)
    for side in (-1,1):
        box(0,.66*side,6.05,length+.13,.39,.2,'Cornice',.032)
    box(0,0,6.05,length,.92,.044,'Runoff')


def standard(x,y):
    pole([(x,y,0),(x,y,4.3)],.062,'Gold')
    pole([(x-.82,y,3.97),(x+.82,y,3.97)],.077,'Gold')
    box(x,y,1.94,1.42,.07,2.04,'Lacquer')
    for side in (-1,1):
        box(x+.62*side,y,1.94,.068,.084,2,'Gold')
        pole([(x,y-.071,2.45),(x+side*.37,y-.071,2.81),(x+side*.31,y-.071,3.34)],.059,'Gold')
    pole([(x,y-.067,2.84),(x,y-.12,2.84)],.18,'Gold',8)


def longhouse():
    box(0,0,-.17,6.21,6.87,.53,'Masonry',.11)
    for i in range(10):
        box(0,0,.36+i*.26,5.63,6.24,.249,'Cedar',.027)
    for sign in (-1,1):
        with place(0,0,0,pi if sign<0 else 0):
            mesh.loft([[(-2.87,y,2.88),(0,y,6.87),(2.87,y,2.88)] for y in (-3.13,-2.99)],colors['Cedar'])
            box(0,-3.18,.34,1.71,.19,2.69,'Shadow')
            for k in (-1,1):
                box(k*.42,-3.29,.34,.77,.13,2.54,'Terrace')
                for i in (.74,2.29):
                    box(k*.44,-3.38,i,.76,.10,.11,'Gold')
                for i in range(4):
                    pole([(k*(1.34+.31*i),-3.17,.39),(k*(1.34+.31*i),-3.17,2.87)],
                         .075,'Light' if i in (0,2) else 'Cedar')
                pole([(k*2.78,-3.26,.24),(k*2.78,-3.26,3.11)],.18,'Terrace')
                pole([(k*3.71,-3.75,2),(0,-3.75,6.93),(-k*.83,-3.75,7.99),
                      (-k*1.35,-3.75,7.94),(-k*1.41,-3.75,7.64)],.146,'Terrace')
                pole([(k*3.39,-3.77,2.09),(k*.12,-3.77,6.46)],.042,'Gold')
            pole([(0,-3.23,4.49),(0,-3.39,4.49)],.91,'Lacquer',12)
            pole([(0,-3.41,4.49),(0,-3.5,4.49)],.291,'Gold',12)
            for i in range(12):
                a=tau*i/12
                pole([(.34*cos(a),-3.39,4.49+.34*sin(a)),(.8*cos(a+.37),-3.39,4.49+.8*sin(a+.37))],
                     .044,'Gold',5)
            for side in (-1,1):
                for i in range(6):
                    x=side*(.4+i*.44)
                    z=6.76-abs(x)*1.34
                    post(x,-3.64,[(z-.50-.26*sin(i),.01),(z,.105)],'Snow',5)
            for i in range(8):
                x=i*.46
                h=7-x*1.34
                mesh.loft([[(x,y,h-.21),(x+.52,y,h-.91),(x+.52,y,h-.66),(x,y,h+.09)]
                          for y in (-3.69,3.69)],colors['Roof'])
                for j in range(3):
                    y=-3.65+j*2.44
                    if (i+j)%3 or rand()<.44:
                        for q in range(3):
                            u=y+q*.79
                            run=.14+.31*rand()
                            ribbon([(x,u,h+.101),(x+run,u,h+.101-run*1.35)],
                                   [(x,u+.79,h+.101),(x+run*.85,u+.79,h+.101-run*1.15)],'Snow')
            for i in range(6):
                y=i*1.23-3.08
                pole([(3.66,y,.01),(2.71,y,2.97)],.15,'Terrace')
    pole([(0,-3.91,7.11),(0,3.91,7.11)],.161,'Cedar')


def longship():
    # Clinker-built hull, high curling stems, striped square sail and shields.
    def plank(i,w,h):
        return [(i*1.06,side*w*(1-.98*(i/6)**2),h+1.57*(i/6)**4) for side in (-1,1)]
    for k in range(5):
        h=.24*k-.16
        b=.45+.21*k
        mesh.loft([plank(i,b,h)+plank(i,b+.23,h+.26)[::-1] for i in range(-6,7)],colors['Cedar' if k%2 else 'Terrace'])
    for side in (-1,1):
        pole([(side*5,0,1.31),(side*6.37,0,2.56),(side*6.31,0,3.43),
              (side*5.87,0,3.96),(side*6.13,0,4.24),(side*6.74,0,4.02)],.193,'Gold')
        pole([(i*1.06,side*1.49*(1-.98*(i/6)**2),1.08+1.57*(i/6)**4)
              for i in range(-6,7)],.073,'Gold')
        for i in range(-5,6):
            y=side*1.5*(1-(i/8)**2)
            pole([(i*.81,y,.93),(i*.81,y+.15*side,.93)],.39,'Lacquer' if i%2 else 'Masonry',10)
            pole([(i*.81,y+.15*side,.93),(i*.81,y+.24*side,.93)],.122,'Gold')
        pole([(side*5.39,0,1.6),(0,0,7.61)],.039,'Silk')
    pole([(0,0,0),(0,0,8.06)],.16,'Cedar')
    pole([(-3.71,0,7.56),(3.71,0,7.56)],.105,'Terrace')
    # Curved yard-tensioned panels. The reverse side has its own embroidered crest.
    def cloth(x,t,depth=0):
        return (x*(1+.04*sin(pi*t)),-1.61*sin(pi*t*8/9)+depth,7.53-4.88*t+.31*(x/3)**2*t)
    def edge(x):
        return [cloth(x,j/16) for j in range(17)]
    for j in range(11):
        ribbon(edge(-3.3+j*.6),edge(-2.7+j*.6),'Sail red' if j%2==0 else 'Sail linen')
    for s in (-1,1):
        pole([cloth(3.3*s,1),(4.38*s,-1.05,1.83),(5.16*s,-.62,1.71)],.034,'Silk')
        pole([(s*3.59,0,7.56),(s*4.76,.51,1.77)],.029,'Silk')
        for i in range(1,7):
            x=s*i*.66
            y=-1.52*(1-(x/6.36)**2)
            pole([(x,y,1.13),(x-s*.6,y-.81,.58),(x-s*1.11,y-1.48,.13)],.071,'Terrace',5)
        for t in (0,1):
            u=.054+.86*t
            ribbon([cloth(s*i*.33,u,s*.038) for i in range(-10,11)],
                   [cloth(s*i*.33,u+.031,s*.038) for i in range(-10,11)],'Sail trim')
        # A dark woven medallion with two swept wings.
        for side in (-1,1):
            ribbon([cloth(side*.99*sin(i*pi/14),.21+i*.039,s*.047) for i in range(15)],
                   [cloth(side*.86*sin(i*pi/14),.21+i*.039,s*.047) for i in range(15)],'Sail trim')
            for j in range(3):
                x=2.81-.4*j
                ribbon([cloth(side*(1.16+i*(x-1.16)/6),.40+j*.092-.02*i,s*.048) for i in range(7)],
                       [cloth(side*(1.16+i*(x-1.16)/6),.46+j*.092-.03*i,s*.048) for i in range(7)],'Sail trim')


def water_gate():
    # A stepped triumphal arch over the west conduit. All four foundations
    # spring from the dry coping, leaving the actual stream open.
    for s in (-1,1):
        x=s*2.52
        for side in (-1,1):
            y=side*.706
            box(x,y,0,1.24,.61,.41,'Cornice',.07)
            box(x,y,.37,1.04,.59,2.06,'Terrace',.058)
            for u in (-.38,.38):
                post(x+u,y+.274*side,[(.38,.181),(.59,.192),(.68,.13),
                     (2.18,.107),(2.27,.184),(2.49,.222)],'Cornice',9)
            box(x,y,2.45,1.36,.71,.32,'Masonry',.04)
            box(x,y+.31*side,.78,.472,.11,1.21,'Lacquer')
            pole([(x,y+.37*side,1.44),(x,y+.43*side,1.44)],.182,'Gold',10)
        box(x,0,2.72,1.59,2.29,.306,'Cornice',.075)
        box(x,0,3.02,1.39,2.12,.88,'Masonry')
    for i in range(17):
        def edge(t):
            return [(r*cos(t),y,2.89+r*sin(t)) for r,y in
                    [(1.78,-1.12),(2.36,-1.12),(2.36,1.12),(1.78,1.12)]]
        mesh.loft([edge(i*pi/17),edge((i+1)*pi/17)],colors['Terrace' if i%2 else 'Cornice'])
    for s in (-1,1):
        for j in range(5):
            x=.85+j*.492
            z=2.88+(max(1.0,2.26**2-x*x))**.5
            box(s*x,0,z,.502,1.91,5.39-z,'Masonry')
    box(0,0,5.18,6.93,2.42,.24,'Cornice',.039)
    box(0,0,5.406,6.22,2.19,.47,'Lacquer',.06)
    for i in range(-5,6):
        box(i*.54,0,5.49,.217,2.29,.27,'Gold')
    box(0,0,5.87,6.61,2.433,.27,'Cornice',.05)


def slipway():
    """West quay. A faering on trestles, midway through planking."""
    for i in range(-9,10):
        x=i*.456
        edge=.24*(abs(i)/9)**3
        box(x,.09,0,.446,5.04-edge,.21,'Terrace' if i%3 else 'Cedar',.028)
    for x in (-2.28,0,2.28):
        box(x,.48,.21,.32,3.54,.35,'Cedar',.052)
        for s in (-1,1):
            pole([(x,.48+1.54*s,.43),(x,.48+.68*s,1.26)],.125,'Terrace',6)
            post(x,.48+1.49*s,[(.52,.146),(.61,.143)],'Gold',6)
    # The curved lapstrakes overlap along the length of the hull. The ribs
    # stop just inside the gunwales. Keep the centre of the slip low.
    def point(t,s,h):
        u=abs(t)
        w=(1.03-.96*u**2)*(.105+1.01*sin(1.34*h))
        return (t*(3.46+.47*h),.48+s*w,.51+1.12*h+.85*u**4)
    spans=[i/10 for i in range(-10,11)]
    pole([point(t,0,0) for t in spans],.14,'Shadow',6)
    for j in range(3):
        x=(j-1)*1.36
        box(x,.48,1.46,.32,1.99,.13,'Cornice',.02)
        # Round shields slung from the outer rail.
        y=point(x/3.83,1,.81)[1]
        for d,r,m in ((.09,.444,'Gold'),(.16,.388,'Lacquer' if j!=1 else 'Roof'),(.239,.133,'Gold')):
            pole([(x,y+d-.12,1.36),(x,y+d,1.36)],r,m,12)
    for s in (-1,1):
        for i,col in enumerate(('Cedar','Terrace','Cedar','Lacquer','Terrace')):
            rows=[]
            for t in spans:
                a,b,c=point(t,s,i*.2)
                u,v,w=point(t,s,(i+1)*.2)
                rows.append([(a,b,c-.036),(a,b+.075*s,c-.03),
                             (u,v+.106*s,w),(u,v,w)])
            mesh.loft(rows,colors[col])
        pole([point(t,s,1) for t in spans],.082,'Gold',7)
        for j in range(-4,5):
            pole([point(.2*j,s,h) for h in (0,.28,.59,1.03)],.078,'Terrace',5)
        x=s*3.93
        pole([(s*3.46,.48,1.31),(x,.48,2.43),(x+.27*s,.48,2.92),
              (x+.13*s,.48,3.17),(x-.22*s,.48,3.13)],.132,'Cedar',7)
        pole([(x-.22*s,.48,3.13),(x-.31*s,.48,2.94)],.129,'Gold')
        # Snow on the ribs, stave lanterns and mooring rope.
        post(s*3.64,-1.67,[(.18,.19),(2.44,.14),(2.56,.23)],'Cedar',7)
        post(s*3.64,-1.67,[(2.53,.29),(2.67,.24),(3.13,.205)],'Light',7)
        post(s*3.64,-1.67,[(3.12,.41),(3.21,.38),(3.54,.079)],'Roof',7)
        post(s*3.64,-1.67,[(3.22,.39),(3.56,.087)],'Snow',7)
        pole([(s*3.64,-1.67,2.36),(s*3.84,-.64,1.96),(x,.48,2.53)],.044,'Silk',5)
        for j in range(3):
            box(s*2.85,2.33,.21+.16*j,2.15,.42,.158,'Cedar' if j<2 else 'Snow',.046)


def landmarks():
    if style=='japan':
        with place(-17,0,SHORE,1.03):
            pagoda()
        with place(17,0,SHORE,-.58,1.21):
            torii()
        with place(0,16.75,SHORE,0,.87):
            torii()
        with place(0,-17,SHORE,pi,.59):
            torii()
    elif style=='greece':
        with place(-17,0,SHORE,.08,.92):
            temple(solar=True)
        with place(17,0,SHORE,-1.1):
            rotunda()
        with place(0,17,SHORE,0,.8):
            temple()
        with place(0,-17,SHORE,pi,.48):
            rotunda()
    elif style=='rome':
        for side in (-1,1):
            with place(side*18.54,0,SHORE,pi/2):
                arcade(8)
                if side<0:
                    with place(0,0,6.25):
                        water_gate()
                for j in (-3,-2,2,3):
                    with place(j*3.76,0,0,pi if side>0 else 0):
                        fountain()
            with place(side*15.3,0,SHORE,side*-pi/2):
                standard(-1.88,0)
                standard(1.88,0)
        with place(0,17,SHORE):
            rotunda()
        with place(0,-17,SHORE,pi,.53):
            temple()
    else:
        with place(-17,0,SHORE,pi/2):
            slipway()
        with place(17.16,-.81,SEA,-.98,1.07):
            longship()
        for side in (-1,1):
            with place(0,17*side,SHORE,0 if side>0 else pi,.81 if side>0 else .52):
                longhouse()


def outskirts():
    """Lower midground than the peaks so that channels remain open in depth."""
    cold=style=='nordic'
    top='Snow' if cold else 'Moss'
    for k in range(4):
        with place(0,0,0,k*pi/2):
            if cold or style=='greece':
                for side in (-1,1):
                    coast.hamlet(kit,k,side)
            else:
                for j in range(5):
                    x=-21+j*10+rand()*4
                    y=31+rand()*4
                    coast.ledge(kit,trees,x,y,4.7,4.91,4.18,3+6*rand(),top,.23)
                garden.hillside(kit,k)
                coast.garden_walk(kit,garden,k)
            if style=='japan':
                # Curved vermilion footbridges on the east and west banks.
                if k%2==0:
                    with place(16.72,10.36,0):
                        for i in range(-10,11):
                            t=i*.62
                            h=8.42-.022*t*t
                            box(0,t,h-.31,2.4,.599,.29,'Terrace',.037)
                            if i%2==0:
                                for side in (-1,1):
                                    post(1.05*side,t,[(h-.4,.087),(h+1,.087)],'Lacquer',6)
                                    post(1.05*side,t,[(h+.98,.117),(h+1.15,.06)],'Gold',6)
                        for side in (-1,1):
                            for dz in (-.37,.39,.91):
                                pole([(side*1.05,i*.62,8.42+dz-.022*(i*.62)**2) for i in range(-10,11)],
                                     .104 if dz!=.39 else .049,'Lacquer')
                        for i in (-4.2,0,4.2):
                            for side in (-1,1):
                                post(.92*side,i,[(4.5,.25),(8.2-.022*i*i,.21)],'Cedar',8)
                    post(16.7,18.3,[(4.3,4.85),(7.22,4.45),(7.65,4.28)],'Moss',9)
                    tree(17.5,19,7.56,1.05)
                    lit_post(15.31,17.33,7.65)
                for j in range(14):
                    x=9.34+rand()*4.6
                    y=15.23+rand()*4
                    post(x,y,[(5.19,.28),(5.24,.31)],'Leaves',7)
                    if j%3==0:
                        chip(x,y,5.25,.17,.17,.19,'Flowers','Petals',5)
            if style=='greece':
                with place(16.52,16.3,0):
                    coast.ledge(kit,trees,0,0,4.95,3.7,3.1,1.82,'Cornice')
                    for j in range(5):
                        coast.ledge(kit,trees,2.77*cos(j*2.4),2.33*sin(j*2.4),5.04,1.38,1.15,
                                   .77+.66*rand(),'Masonry',-.32,6)
                    # Seaward Ionic beacon and its blue bowl.
                    post(0,0,[(5.59,1.05),(6.9,1.01),(7.04,.81),(9.42,.63),(9.57,.82)],'Cornice',12)
                    post(0,0,[(9.53,.81),(9.87,1.08),(9.96,1.06)],'Lacquer',12)
                    post(0,0,[(9.94,.76),(10.36,.51),(10.9,.05)],'Light',10)
                    for i in range(8):
                        a=tau*i/8
                        post(.78*cos(a),.78*sin(a),[(9.87,.084),(10.39,.025)],'Gold',6)
                for j in range(7):
                    coast.ledge(kit,trees,13.4-.82*j,16.3+.38*j+.61*rand(),5.02,1.59,1.14,
                               .41+rand()*.91,'Cornice' if j%3 else 'Moss',-.35,6)
            if cold:
                for j in range(19):
                    x=7+rand()*6.65
                    y=13.7+rand()*7.8
                    r=.31+rand()**2*1.56
                    mesh.lathe([(x,y,4.96,r,r*.79),(x,y,5.26,r*.99,r*.76),
                                (x,y,5.28+.22*r,r*.81,r*.57)],colors['Cornice'],6,
                               bands=[colors['Masonry'],colors['Snow']],phase=j*1.7)
                for i in range(5):
                    x=-10.4-2*rand()
                    y=15.6+rand()*5.4
                    coast.ledge(kit,trees,x,y,5.09,2.42,2.09,1.95,'Snow',.23,7)
                    tree(x,y,6.58,.51+rand()*.56)
            if style=='rome':
                # A continuous promenade laid beside the two channels.
                box(0,18,3.9,39.12,8.48,3.39,'Masonry',.19)
                box(0,18,7.28,39.25,8.55,.16,'Cornice',.061)
                for side in (-1,1):
                    for j in range(7):
                        x=(6.47+j*1.97)*side
                        for i in range(4):
                            box(x,14.83+i*2.06,7.42,1.91,2,.12,'Terrace',.032)
                        if j<5:
                            box(x,14.1,7.51,1.81,.68,.39,'Cornice',.066)
                            chip(x,14.1,7.95,.96,.46,.74,'Foliage','Leaves')
                        if k%2==0 and j%2==0 and j<6:
                            with place(x,19.5,6.98,0,.81):
                                column(0,0)
                                box(0,0,4.79,1.06,1.11,.22,'Gold')
                            if j<4:
                                box(x+side*1.97,19.5,11,4.04,.73,.46,'Masonry',.06)
                                box(x+side*1.97,19.5,11.46,4.04,.82,.16,'Cornice',.042)
            # Each crossing arrives at a doorstep or passes beneath the gate.
            if not (style=='nordic' and k==3):
                for i in range(5):
                    box(0,14.57+i*.495,7.6,3.18,.47,.128,'Terrace',.036)
                for side in (-1,1):
                    lit_post(side*1.87,12.76,SHORE)
                    if style=='greece':
                        for j in range(2):
                            with place(side*(2.49-.27*j),13.1+.71*j,SHORE,side*.44,1 if j else .74):
                                amphora()
                    if style=='nordic':
                        for j in range(4):
                            post(side*1.74,13.4+j*.48,[(7.35,.082),(8.68,.076)],'Cedar',6)
                        pole([(side*1.74,13.31,8.55),(side*1.74,15.08,8.55)],.075,'Terrace')


def build(name):
    global style,mesh,colors,rand,trees
    trees=Random('trees/'+name)
    style=name
    reset_scene()
    mesh=Sculpture()
    colors={}
    rand=Random('court/'+name).random
    materials()
    quays()
    landmarks()
    outskirts()
    garden.landings(style,mesh,colors,place,box,post,pole)
    # Trim the submerged skirt of distant peaks to the bed.
    mesh.vertices=[(x,y,max(0,z)) for x,y,z in mesh.vertices]
    obj=mesh.object('court-'+name)
    finish_surface(obj,reach=1.1)
    folder=MODELS/'scenery'
    export_model(obj,96000,folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    for selection in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or COASTS:
        build(selection)
