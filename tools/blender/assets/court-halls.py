"""Modular waterfront landmarks. Build with Blender -b -P tools/blender/assets/court-halls.py.
All placements fit the existing spans, stairs and roofs in court-districts.py.
Z=12 is the optical deck, +Y faces the far bank. One batch per landscape.
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
canopies=import_module('court-canopies')
kit=canopies.kit
from scenic_joints import Bearings
rig=Bearings(kit)
place,drive=rig.place,rig.drive
box,post,pole=kit.box,kit.post,kit.pole
plate,ring,disk=canopies.plate,canopies.ring,canopies.disk
palette={**canopies.paint,'Pewter':'40516c','Porcelain':'eee1bd','Oxide':'3d292b',
         'Glacier':'d1eaf2','Brick':'ac5532','Vine':'5bd664','Sea':'1662a5',
         'Citrus':'fff54e','Brace':'192546','Flame':'ff7632','Verde':'0a948d'}
lamps={**canopies.lights,'Flame':1.39}
gilt={'Gold','Bronze','Brass','Copper','Patina','Pewter','Iron'}


def path(x,y,h,r,a,b,count):
    return [(x+r*cos(a+(b-a)*i/count),y,h+r*sin(a+(b-a)*i/count)) for i in range(count+1)]


def arc(x,y,h,r,width,start,end,depth,c,n=16):
    inner=path(x,y,h,r,start,end,n)
    outer=path(x,y,h,r+width,start,end,n)
    kit.mesh.loft([[(xx,y+off,z) for (xx,_,z),off in
                    ((p,0),(q,0),(q,depth),(p,depth))] for p,q in zip(inner,outer)],kit.colors[c])


def cap(rows,mat,trim):
    # A folded hipped roof, with raised corners and a continuous chased drip.
    def course(w,d,z,lift):
        return [(w*x,d*y,z+lift*abs(x*y)) for x,y in
                ((1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1),(1,0))]
    rings=[course(*row) for row in rows]
    kit.mesh.loft(rings,kit.colors[mat],[kit.colors[trim]]+[kit.colors[mat]]*(len(rows)-2))
    for j in range(0,8,2):
        pole([r[j] for r in rings[1:]],.088,trim,5)


def cutout(outline, y, depth, metal):
    """Cut sheet, facing down the local negative Y axis."""
    kit.mesh.loft([[(x,v,z) for x,z in outline] for v in (y,y+depth)],kit.colors[metal])


def japan():
    # Fish-shaped roof finials. Anchor each tail to the turned-up corner
    # of the highest pagoda eave. Twin scalloped fins flank the scales.
    with place(-17,0,7.65,1.03):
        for i in range(4):
            with place(0,0,0,pi/4+i*pi/2):
                with place(0,-3.39,7.019):
                    kit.mesh.lathe([(0,y,z,w,d) for z,y,w,d in
                                    [(-.14,0,.24,.31),(.152,.065,.33,.458),(.398,.28,.31,.355),
                                     (.618,.57,.235,.284),(.928,.62,.139,.174),(1.2,.43,.09,.08)]],
                                   kit.colors['Brass'],8)
                    for s in (-1,1):
                        pole([(0,-.041,.191),(s*.342,-.041,.191)],.096,'Tar',7)
                        pole([(s*.333,-.041,.191),(s*.363,-.041,.191)],.043,'Spark',6)
                        kit.mesh.loft([[(s*x,y+d,z) for x,y,z in
                                        ((.016,.556,1),(.12,.31,1.11),(.496,.071,1.57),(.096,.119,1.45))]
                                       for d in (-.032,.053)],kit.colors['Gold'])
                        pole([(s*.16,.23,.313),(s*.37,.56,.47),(s*.496,.81,.39)],.069,'Gold',5)
        # A warm lantern gallery outside the upper windows.
        for i in range(4):
            with place(0,0,4.76,pi/2*i):
                box(0,-1.85,0,3.98,.49,.17,'Vermilion')
                for j in range(-3,4):
                    box(j*.627,-2,.14,.088,.116,.531,'Gold')
                box(0,-2,.631,4.037,.137,.111,'Vermilion')
                for x in (-1.53,1.53):
                    pole([(x,-1.97,.64),(x,-1.97,1.54)],.048,'Tar',5)
                    post(x,-1.97,[(.79,.179),(.92,.256),(1.23,.245),(1.33,.16)],'Lantern',8)
    # A covered crossing over each existing vermilion footbridge. Raised
    # centreline follows the crown of the bridge, with a clear walk below.
    for k in (0,2):
        with place(0,0,0,k*pi/2):
            with place(16.72,10.36,8.42,pi/2):
                for s in (-1,1):
                    for i in (-1,0,1):
                        x=i*2.63
                        post(x,s*1.04,[(-.39,.182),(.26,.182),(.41,.146),(2.71,.14)],'Vermilion',8)
                        box(x,s*1.04,2.38,.71,.65,.26,'Tar')
                        box(x,s*1.04,2.61,.91,.75,.19,'Gold')
                        # Wind bells hang clear of the vermilion uprights.
                        pole([(x,s*1.17,2.61),(x,s*1.83,2.61)],.089,'Tar',6)
                        with place(x,s*1.811,2.61):
                            with drive((0,0,0),(0,1,0),1.52+.16*i+.02*k+.033*s,.278):
                                post(0,0,[(-1.11,.11),(-.98,.31),(-.51,.287),(-.37,.104)],'Lantern',8)
                                post(0,0,[(-.454,.328),(-.381,.351),(-.281,.109),(0,.047)],'Tar',8)
                                for z in (-1.023,-.54):
                                    post(0,0,[(z,.311),(z+.086,.314)],'Gold',8)
                                pole([(0,0,-1.04),(0,0,-1.47)],.046,'Gold',5)
                                cutout([(-.107,-1.38),(.108,-1.38),(.143,-2.14),(-.09,-2.04)],-.03,.061,
                                       'Rice' if i else 'Vermilion')
                    box(0,s*1.08,2.73,6.91,.46,.34,'Garnet',.073)
                    for i in range(-4,5):
                        box(i*.68,s*1.334,2.836,.292,.112,.132,'Rice')
                cap([(3.81,1.94,2.91,.42),(3.86,1.97,3.072,.42),
                     (2.99,1.28,3.51,.18),(2.28,.116,4.76,.0)],'Obsidian','Gold')
                pole([(-2.87,0,5.08),(-2.23,0,4.8),(2.23,0,4.8),(2.87,0,5.08)],.171,'Iron',7)
            # Five-bay gate spanning the arched stone crossing on the far bank.
            with place(-.8,25.44,8.34):
                for s in (-1,1):
                    for y in (-.81,.81):
                        post(s*2.26,y,[(-.51,.219),(.27,.238),(.41,.171),(3.56,.171)],'Garnet',8)
                        box(s*2.26,y,3.03,1.094,.85,.39,'Vermilion')
                box(0,0,3.328,5.6,2.16,.33,'Tar')
                box(0,0,3.59,4.85,1.96,2.14,'Vermilion')
                for i in range(-2,3):
                    box(i*.89,-.992,3.84,.706,.146,1.61,'Lantern')
                    for z in (4.38,4.91):
                        box(i*.89,-1.082,z,.754,.06,.076,'Tar')
                for z in (3.54,5.68):
                    cap([(3.69,1.91,z,.44),(3.69,1.91,z+.132,.44),
                         (2.32,1.02,z+.77,.17),(1.64,.13,z+1.54,0)],'Iron','Brass')
                pole([(-2.04,0,7.23),(2.04,0,7.23)],.12,'Gold',7)
                # The outer gallery looks over the canal. Its split
                # curtains hang from the soffit, above the footpath.
                for s in (-1,1):
                    pole([(s*2.23,-.81,3.22),(s*2.23,-1.47,3.22)],.098,'Gold',6)
                    for j in range(3):
                        x=s*(.38+j*.712)
                        with drive((x,-1.188,3.18),(1,0,0),1.12+.071*j+.064*k,.136):
                            cutout([(x-.32,3.225),(x+.32,3.225),(x+.304,2.51),
                                    (x,2.341),(x-.309,2.51)],-1.216,.061,'Indigo' if k else 'Garnet')
                            disk(x,-1.206,2.801,.163,.052,'Rice',8)
                            disk(x,-1.252,2.801,.082,.026,'Gold',6)
                pole([(-2.29,-1.188,3.18),(2.29,-1.188,3.18)],.073,'Brass',6)
                for s in (-1,1):
                    post(s*1.53,0,[(7.2,.181),(7.54,.166),(7.63,.068),(7.98,.044)],'Brass',8)
                    post(s*1.53,0,[(7.59,.138),(7.81,.247),(7.94,.09)],'Lantern',8)


def greece():
    # A tholos around the original beacon. Its flame and the stair remain
    # in the open centre. The roof ribs terminate in a bronze finial.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            with place(16.52,16.3,6.827):
                for i in range(8):
                    with place(0,0,0,(i+.5)*tau/8):
                        post(0,1.376,[(-.061,.288),(.198,.28),(.314,.191),
                                     (4.162,.154),(4.352,.282)],'Porcelain',8)
                        post(0,1.376,[(3.93,.19),(4.052,.199)],'Gold',8)
                        box(0,1.376,4.34,.514,.571,.214,'Ivory')
                post(0,0,[(4.51,1.89),(4.63,2.06),(5,2.054),(5.14,2.161)],'Sea',16)
                for z in (4.59,5.075):
                    post(0,0,[(z,2.108),(z+.091,2.17)],'Gold',16)
                dome=[(5.14,2.053),(5.89,1.77),(6.433,1.17),(6.809,.586),(6.88,.182)]
                post(0,0,dome,'Indigo',16)
                for i in range(8):
                    with place(0,0,0,tau*i/8):
                        pole([(0,r,z+.041) for z,r in dome],.065,'Gold',5)
                        box(0,2.048,4.747,.37,.127,.158,'Lantern')
                # The recessed annular aperture lights the capital heads.
                post(0,0,[(4.378,1.016),(4.517,1.176)],'Lantern',16)
                post(0,0,[(6.71,.33),(6.97,.41),(7.13,.197),(7.76,.044)],'Brass',8)
                if k%2:
                    # Wind roses identify the eastern and western towers.
                    post(0,0,[(7.47,.15),(8.44,.093)],'Gold',7)
                    with drive((0,0,8.36),(0,0,1),.381+.097*k,1.08):
                        ring(0,0,8.36,1.01,.092,'Brass',18)
                        for i in range(8):
                            a=i*pi/4
                            def ray(u,v):
                                return (cos(a)*u-sin(a)*v,8.36+sin(a)*u+cos(a)*v)
                            cutout([ray(.09,.18),ray(.984 if i%2 else 1.361,0),ray(.09,-.18)],
                                   -.075,.15,'Sea' if i%2 else 'Gold')
                        disk(0,.141,8.36,.355,.282,'Lantern',12)
                else:
                    # Wind indicator cast as a trireme with a gilded ram.
                    post(0,0,[(7.49,.18),(7.76,.21),(7.97,.111)],'Ivory',10)
                    with drive((0,0,7.86),(0,0,1),.474+.092*k,1.14):
                        cutout([(-1.83,8.48),(-1.31,8.123),(1.46,8.123),(1.89,8.491),
                                (1.72,7.924),(.87,7.736),(-1.22,7.736)],-.133,.266,'Brass')
                        pole([(-1.6,0,8.21),(1.53,0,8.21),(1.92,0,8.48)],.082,'Gold',6)
                        pole([(-.16,0,8.13),(-.16,0,10.049)],.085,'Gold',7)
                        cutout([(-1.19,8.353),(-.361,9.744),(-.34,8.353)],-.082,.144,'Sea')
                        cutout([(.02,8.353),(.02,9.981),(.776,9.162),(1.253,8.353)],-.091,.18,'Ivory')
                        for j in range(7):
                            disk((j-3)*.361,-.11,7.976,.105,.142,'Ivory',7)
    # Triangular relief over the axial bay of the two outer galleries.
    for k in (0,2):
        with place(0,0,0,k*pi/2):
            with place(0,26.8,10.88,.08*(k-2)):
                for w,z,c,y in ((4.66,0,'Porcelain',-1.409),(4.1,.168,'Sea',-1.472)):
                    kit.mesh.loft([[(-w,v,z),(w,v,z),(0,v,z+w*.461)] for v in (y,y+.461)],kit.colors[c])
                for s in (-1,1):
                    pole([(s*4.74,-1.47,.011),(0,-1.47,2.184)],.134,'Gold',6)
                disk(0,-1.49,.798,.44,.121,'Gold',12)
                for i in range(7):
                    a=i*pi/6
                    pole([(r*cos(a),-1.52,.798+r*sin(a)) for r in (.52,.879)],.065,'Ivory',5)


def rome():
    # An aquila on the arch of the western water main. Face the long
    # approach, with layered primaries and a pair of flanking standards.
    with place(-18.54,0,7.65+6.25+6.14,.28):
        box(0,0,-.15,1.83,1.68,.481,'Oxide',.072)
        post(0,0,[(.29,.784),(.51,.68),(.62,.421)],'Gold',10)
        kit.mesh.lathe([(0,y,z,w,d) for y,z,w,d in
                        [(0,.46,.18,.221),(0,.91,.46,.42),(-.082,1.61,.585,.418),
                         (-.241,1.991,.268,.261),(-.241,2.24,.146,.114)]],kit.colors['Brass'],9)
        pole([(0,-.301,2.01),(0,-.741,1.985),(0,-.862,1.831)],.119,'Gold',6)
        for s in (-1,1):
            for i in range(9):
                x=.38+.186*i
                z=1.13+.141*i
                tip=2.61+.139*i
                kit.mesh.loft([[(s*u,y-.061*i,h) for u,h in
                                ((.31,1.361),(x,z-.32),(x+.65,z-.26),(tip,z+.65),
                                 (tip-.29,z+.73),(x+.11,z+.06),(.43,1.71))]
                               for y in (.16,.275)],kit.colors['Brass' if i%2 else 'Gold'])
            pole([(s*.31,0,1.623),(s*1.52,-.274,2.12),(s*2.661,-.366,2.91)],.132,'Gold',6)
            post(s*.59,2*s,[(-.181,.163),(.237,.164),(.31,.091),(2.14,.061)],'Brass',8)
            box(s*.59,2*s,.603,.734,.107,1.19,'Garnet')
            box(s*.59,2*s,1.73,.914,.21,.17,'Gold')
            disk(s*.59,2*s-.038,1.31,.203,.082,'Gold',9)
    # A castellum aquae straddles the conduit. Both galleries have a
    # different water level. The vaulted distributor follows their coping.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            with place(0,26.1,14.48 if k%2==0 else 10.15,.07*(k-1)):
                for s in (-1,1):
                    x=s*2.52
                    box(x,0,.131,1.79,1.851,3.82,'Brick',.097)
                    for h in (.18,2.53,3.82):
                        box(x,0,h,2.13,2.09,.339,'Ivory',.083)
                    for u in (-.613,.613):
                        post(x+u,-.937,[(.514,.212),(.68,.206),(.794,.142),(2.302,.131),(2.56,.231)],'Porcelain',7)
                    box(x,-.949,.827,.682,.17,1.46,'Garnet')
                    disk(x,-1.032,1.784,.242,.134,'Gold',8)
                    disk(x,-1.156,1.784,.149,.112,'Lantern',8)
                for i in range(13):
                    arc(0,-.967,2.159,1.544,.575 if i==6 else .431,i*pi/13+.004,(i+1)*pi/13-.004,
                        1.934,'Porcelain' if i%2 else 'Ivory',1)
                box(0,0,4.017,7.35,2.23,.385,'Porcelain',.08)
                box(0,0,4.38,6.839,2.072,.82,'Brick')
                box(0,-1.062,4.49,4.12,.129,.591,'Garnet')
                for j in range(-3,4):
                    box(j*.484,-1.153,4.601,.267,.098,.354,'Gold')
                box(0,0,5.169,7.29,2.326,.207,'Ivory',.041)
                cap([(3.82,1.38,5.36,0),(3.82,1.38,5.491,0),(2.52,.154,6.424,0)],'Garnet','Brass')
                if k%2==0:
                    # High cisterns bear a stepped crest and two braziers.
                    box(0,0,6.37,5.36,.48,.175,'Brick')
                    for s in (-1,1):
                        x=2.327*s
                        post(x,0,[(6.29,.34),(6.613,.38),(6.83,.21),(7.21,.68)],'Bronze',9)
                        post(x,0,[(7.17,.73),(7.33,.719)],'Gold',9)
                        for j in (-1,0,1):
                            u=x+j*.317
                            kit.mesh.lathe([(u,0,7.28,.215,.265),(u-.047,0,7.673,.168,.17),
                                            (u+.181,0,8.417-.41*abs(j),.021,.021)],
                                           kit.colors['Flame' if j else 'Lantern'],6)
                        for j in (0,1,2):
                            x=s*(.35+.59*j)
                            box(x,0,6.52,.52,.33,.93-.24*j,'Ivory')
                            disk(x,-.163,6.747,.124,.08,'Brass',7)
                if k%2==1:
                    # Scoop wheels take their lower paddles into the channel.
                    # The bearing runs into the two stone cheeks of the arch.
                    with place(0,0,1.51,pi/2):
                        pole([(0,-2.82,0),(0,2.82,0)],.189,'Oxide',8)
                        for side in (-1,1):
                            disk(0,side*1.47+.241,0,.39,.516,'Brass',10)
                        with drive((0,0,0),(0,1,0),.63 if k==1 else -.53):
                            for side in (-1,1):
                                ring(0,side*.664,0,1.172,.108,'Bronze',18)
                            for j in range(10):
                                a=j*pi/5
                                x,z=cos(a),sin(a)
                                pole([(0,0,0),(1.42*x,0,1.42*z)],.096,'Maple',5)
                                kit.mesh.loft([[(r*x-t*z,y,r*z+t*x) for r,t in
                                    ((1.09,-.09),(1.572,-.17),(1.58,.086),(1.14,.122))]
                                    for y in (-.762,.762)],kit.colors['Patina' if j%2 else 'Copper'])
    # The water channel stays uncovered between the service walkways.
    for x in (-18.54,18.54):
        with place(x,0,13.858,pi/2):
            for s in (-1,1):
                for y in (-.71,.71):
                    for i in range(6):
                        box(s*(3.76+i*1.23),y,-.028,.24,.286,.756,'Ivory',.04)
                    box(s*6.831,y,.669,6.454,.244,.173,'Brick',.035)


def nordic():
    # Stave bell towers straddle the ridges of the existing longhouses.
    # Gable boards hide the lower cut, twin snow skirts follow the roof.
    for x,y,a,s in ((0,17,0,.81),(0,-17,pi,.52)):
        with place(x,y,7.65,a,s):
            box(0,0,4.67,3.12,2.81,3.642,'Oxide')
            for i in range(4):
                with place(0,0,0,i*pi/2):
                    for j in range(-2,3):
                        box(j*.567,-1.482,5.71,.164,.297,2.51,'Maple')
                    box(0,-1.51,7.199,2.74,.318,.554,'Tar')
                    for j in (-1,0,1):
                        box(j*.68,-1.694,7.251,.311,.117,.423,'Lantern')
            for z,w,h in ((7.97,2.37,2.1),(10.126,1.66,1.695),(11.978,1.08,2.556)):
                cap([(w,w,z,.251),(w,w,z+.18,.251),(w*.63,w*.63,z+.733,.116),
                     (w*.197,w*.197,z+h,0)],'Pewter','Maple')
                for j in range(4):
                    with place(0,0,0,j*pi/2):
                        for side in (-1,1):
                            pole([(side*w*.91,-w,z+.426),(side*w*.612,-w*.632,z+.894),
                                  (side*w*.137,-w*.199,z+h+.032)],.122,'Glacier',5)
                if z<11:
                    box(0,0,z+1.208,w*1.03,w*1.03,1.069,'Maple')
                    for j in range(4):
                        with place(0,0,0,j*pi/2):
                            for u in (-1,0,1):
                                box(.26*u*w,-.52*w,z+1.537,w*.14,.131,.461,'Lantern')
            post(0,0,[(14.433,.312),(14.658,.435),(15.682,.063)],'Brass',7)
            # A raven vane above the snow cap. The forged plume and the
            # clapper rotate together on a spindle through the ridge pole.
            with place(0,0,15.46,.57):
                with drive((0,0,0),(0,0,1),.531+s*.27,1.017):
                    pole([(-2.31,0,0),(2.31,0,0)],.098,'Brass',7)
                    post(0,0,[(-.24,.233),(.28,.225),(.39,.114)],'Gold',8)
                    cutout([(-1.89,.861),(-1.26,.139),(-.83,.24),(.48,.08),(.92,.44),
                            (1.01,1.07),(1.43,1.13),(.965,1.491),(.49,1.42),(.14,.842),
                            (-.51,.917),(-1.08,.67)],-.15,.3,'Tar')
                    cutout([(.943,1.087),(1.49,1.12),(1.01,1.342)],-.17,.35,'Gold')
                    for j in range(4):
                        h=j*.222
                        cutout([(.36,.443),(-.80,.34),(-1.768+h,1.21+h),
                                (-1.51+h,1.314+h)],-.214-h*.061,.435+h*.114,'Pewter' if j%2 else 'Bronze')
                    pole([(.79,-.193,1.246),(.79,.193,1.246)],.093,'Lantern',6)
                    cutout([(1.74,-.34),(2.52,0),(1.74,.34),(1.937,0)],-.071,.142,'Gold')
                    for j in range(3):
                        x=-1.613-.284*j
                        pole([(x,0,-.071),(x-.12,0,-.44)],.087,'Copper',5)
    for k in range(4):
        with place(0,0,0,k*pi/2):
            with place(-1.64,25.55,0,.065*k):
                # The doors of the outer two sheds face the water. Frame
                # their round windows and carry the snow over the eaves.
                for side in (-1,1):
                    with place(side*2.39,0,6.08):
                        for s in (-1,1):
                            pole([(s*2.54,-3.22,2.52),(0,-3.22,6.18)],.101,'Glacier',5)
                            box(s*1.72,-2.61,-.23,.23,.33,2.99,'Maple')
                            pole([(s*1.35,-2.91,.54),(s*.14,-2.91,2.24)],.092,'Maple',5)
                        box(0,-2.96,2.54,4.73,.42,.27,'Maple')
                        arc(0,-3.262,3.76,.49,.114,0,tau,.21,'Brass',10)
                        for j in (-1,1):
                            pole([(-.35,-3.286,3.76+.35*j),(.35,-3.286,3.76-.35*j)],.048,'Tar',4)
                        pole([(0,-3.14,6.21),(0,3.13,6.21)],.189,'Glacier',6)
                        # A timber-framed row of lit windows in the end wall.
                        with place(2.07*side,0,0,side*pi/2):
                            box(0,-.038,.78,3.87,.154,1.26,'Tar')
                            for j in range(-2,3):
                                box(j*.726,-.122,.916,.47,.12,.934,'Lantern')
                            for h in (.641,2.07):
                                box(0,-.07,h,5.08,.29,.176,'Maple')
                if k%2:
                    continue
                # Timber footway along the twin boat sheds.
                for s in (-1,1):
                    post(s*4.71,-3.77,[(5.96,.171),(8.716,.152),(9.32,.08)],'Maple',7)
                    pole([(s*4.71,-3.77,8.827),(s*3.35,-3.77,9.672)],.13,'Glacier',5)
                    box(s*3.357,-3.773,8.831,.154,.165,.93,'Wood')
                box(0,-3.69,8.641,9.57,.25,.24,'Maple')
                for u in range(-4,5):
                    post(u,-3.69,[(7.906,.034),(8.562,.133),(8.77,.093)],'Glacier',5)


def cyber():
    # A tubular interchange over each elevated line. Open clerestory down
    # the axis, staggered outriggers clamping the underside of the viaduct.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            h=13+1.08*(k%2)
            with place(0,25.31,h,pi/2):
                for i in range(-2,3):
                    a=i*2.64
                    arc(0,a-.15,1.14,2.24,.35,-.18,pi+.18,.3,'Pewter',12)
                    for s in (-1,1):
                        pole([(2.38*s,a,.75),(1.17*s,a,-.25),(.48*s,a,-.25)],.215,'Obsidian',5)
                        box(s*2.59,a,.94,.18,.27,1.04,'Signal' if i%2 else 'Arc')
                for i in range(2):
                    angle=.46+1.57*i
                    arc(0,-5.27,1.14,2.29,.125,angle,angle+.66,10.54,'Obsidian',5)
                    arc(0,-5.45,1.14,2.5,.105,angle,angle+.082,10.9,'Arc',2)
                for s in (-1,1):
                    box(2.07*s,0,1.04,.42,11.86,.37,'Indigo')
                    box(2.32*s,0,1.2,.12,11.96,.135,'Signal')
                box(0,0,3.54,.81,12.58,.26,'Pewter')
                # Inspection trolley riding the outside of the barrel vault.
                for s in (-1,1):
                    box(s*.4,0,3.709,.112,12.64,.132,'Arc')
                # Swept arrival gates point along each high line.
                if k%2==0:
                    for s in (-1,1):
                        for i in range(3):
                            a=s*(6.18+i*.938)
                            arc(0,a-.14,1.14,2.37+i*.143,.241,.15,pi-.15,.28,'Indigo',10)
                            arc(0,a-.16,1.14,2.359+i*.143,.096,.16,pi-.16,.32,
                                'Signal' if i==1 else 'Arc',10)
                            for side in (-1,1):
                                pole([(side*1.03,a,.55),(side*(2.44+i*.143),a,1.61)],.17,'Pewter',5)
                with drive((0,0,0),(0,1,0),.52+.052*k,-4.73):
                    plate(0,0,3.782,1.51,2.84,.311,.319,'Obsidian')
                    plate(0,0,4.047,1.296,2.646,.609,.344,'Indigo')
                    plate(0,0,4.61,1.068,2.22,.136,.178,'Pewter')
                    for s in (-1,1):
                        box(0,s*1.317,4.248,.638,.108,.216,'Signal' if s<0 else 'Strip')
                        for i in range(-1,2):
                            box(s*.64,i*.637,4.216,.099,.441,.277,'Arc' if i else 'Ultraviolet')
            for side in (-1,1):
                with place(14.77*side,25.31,0):
                    for i in (-1,1):
                        x=i*1.35
                        z=17.86+(side*i+1)*1.58
                        plate(x,0,15.92,1.07,3.12,z-15.92,.23,'Obsidian')
                        box(x,-1.59,16.25,.42,.13,z-16.5,'Arc')
                        box(x,-1.6,z-.25,1.07,.18,.17,'Strip')
                    for j in range(3):
                        box(0,-2.36,10.03+j*1.72,3.62,.39,.45,'Pewter')
                        box(.51*side,-2.58,10.11+j*1.72,1.95,.11,.21,'Ultraviolet' if j==1 else 'Signal')


def steam():
    # Each pipe runs behind a gauge. A cast cradle, two rolled stacks,
    # an enamelled dial and copper elbows tied into the actual main.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            with place(0,25.31,11+1.08*(k%2)):
                plate(0,0,.32,5.1,2.66,1.77,.35,'Oxide')
                box(0,0,1.95,5.52,2.93,.31,'Brass')
                for s in (-1,1):
                    x=3.36*s
                    t=6.9+1.39*s*(-1 if k%2 else 1)
                    post(x,0,[(.41,.94),(2.14,.86),(2.6,.57),(t,.46),(t+.57,.71)],'Bronze',10)
                    post(x,0,[(t+.54,.73),(t+.76,.73),(t+.76,.51)],'Brass',10)
                    post(x,0,[(t+.69,.55),(t+.77,.52)],'Tar',10)
                    for i in (2.21,3.24,t-.58):
                        post(x,0,[(i,.69),(i+.23,.68)],'Patina',8)
                    pole([(x+s*1.65,-.57,.85),(x+s*1.65,-.57,2.34),
                          (x+s*1.04,-.57,3.1),(x,-.21,3.1)],.283,'Brass',7)
                    box(s*1.57,0,2.17,.53,1.41,1.19,'Patina')
                disk(0,.82,4.2,2.32,1.66,'Bronze',20)
                disk(0,-.8,4.2,1.96,.11,'Ivory',20)
                arc(0,-1.,4.2,1.96,.29,0,tau,.26,'Brass',24)
                arc(0,-1.,4.2,1.62,.19,.28,.97,.06,'Garnet',6)
                for j in range(12):
                    a=j*tau/12
                    pole([(cos(a)*r,-1.02,4.2+sin(a)*r) for r in (1.43,1.85)],.082,'Oxide',4)
                with drive((0,-1.13,4.2),(0,1,0),.76+.18*k,.741):
                    d=-1 if k%2 else 1
                    cutout([(-.477*d,3.76),(-.192*d,4.19),(.984*d,5.392),(.144*d,4.008)],
                           -1.243,.141,'Tar')
                    disk(-.312*d,-1.192,3.843,.195,.093,'Garnet',9)
                disk(0,-1.14,4.2,.32,.16,'Vermilion',8)
                # Fluted bezel, case screws and the pressure feed.
                for j in range(8):
                    a=(j+.5)*pi/4
                    disk(2.086*cos(a),-.92,4.2+2.086*sin(a),.101,.175,'Lantern',6)
                if not k%2:
                    arc(0,-1.018,4.2,1.89,.072,0,tau,.088,'Lantern',24)
                for s in (-1,1):
                    pole([(s*1.69,0,5.23),(s*2.35,0,5.23),(s*2.59,0,4.98),(s*2.59,0,4.281),
                          (s*3.34,0,4.281)],.164,'Copper',7)
                # A sight glass on the boiler face. The enamel index moves
                # in front of the glass, within its two copper end stops.
                box(0,-1.37,.54,4.36,.16,1.22,'Tar')
                for h in (.68,1.52):
                    box(0,-1.494,h,4.19,.162,.148,'Copper')
                for j in range(-4,5):
                    box(j*.44,-1.48,.897,.309,.087,.545,'Flame' if abs(j)>2 else 'Lantern')
                with drive((0,0,0),(1,0,0),.76+.18*k,-1.62):
                    box(0,-1.662,.62,.209,.191,1.091,'Patina',.041)
                    disk(0,-1.731,1.16,.241,.15,'Brass',10)
                    disk(0,-1.87,1.16,.145,.044,'Tar',8)
                # Alternate an expansion loop and a pair of fluted
                # exhaust cowls. Both connect to the pressure feeds.
                if k%2:
                    pole([(-3.36,.27,4.64),(-2.39,.27,4.64),(-2.39,.27,6.67),
                          (-1.71,.27,7.35),(1.71,.27,7.35),(2.39,.27,6.67),
                          (2.39,.27,4.64),(3.36,.27,4.64)],.242,'Copper',8)
                    for j in (-1,0,1):
                        pole([(1.37*j-.11,.27,7.35),(1.37*j+.11,.27,7.35)],.333,'Brass',8)
                else:
                    for s in (-1,1):
                        x=s*3.36
                        h=6.9+1.39*s
                        post(x,0,[(h-1.82,.54),(h-1.57,.79),(h-.88,.79),(h-.62,.54)],'Patina',10)
                        for j in range(8):
                            a=j*pi/4
                            box(x+.766*cos(a),.766*sin(a),h-1.58,.15,.15,.711,'Brass')


def springs():
    # The orchard carries a high rainbow in a second plane behind the
    # fruit trees. Miniature tent spires and gilt rosettes mark the ends.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            with place(0,25.15,0,.052*(k-2)):
                for s in (-1,1):
                    x=s*6.98
                    post(x,1.18,[(9.93,.99),(10.43,1.08),(10.52,.84),(13.86,.8)],'Rice',10)
                    post(x,1.18,[(13.74,.81),(14.26,1.17),(14.51,1.17)],'Ocean',10)
                    post(x,1.18,[(14.41,1.46),(14.73,1.46),(15.6,.69),(17.16,.114)],'Garnet' if k%2 else 'Vermilion',10)
                    post(x,1.18,[(16.86,.094),(17.42,.293),(17.78,.042)],'Citrus',8)
                    disk(x,.19,14.07,.52,.18,'Lantern',10)
                    # Each pennant turns around the turret's own finial.
                    post(x,1.18,[(17.68,.083),(18.93,.069),(19.031,.126)],'Brass',6)
                    with drive((x,1.18,17.74),(0,0,1),1.193+.105*s,.373):
                        cutout([(x,18.825),(x+s*1.16,18.939),(x+s*2.121,18.54),
                                (x+s*1.752,18.251),(x+s*1.98,17.848),(x+s*.91,18.152),
                                (x,17.983)],1.13,.098,'Signal' if k%2 else 'Sea')
                        disk(x+s*.637,1.221,18.483,.247,.139,'Citrus',8)
                    for i in (-1,0,1):
                        box(x+i*.46,.43,12.41,.25,.25,.95,'Indigo')
                for j,c in enumerate(('Sea','Verde','Vine','Citrus','Flame','Signal')):
                    arc(0,.94,13.28,5.99+j*.34,.351,.08,pi-.08,.68,c,19)
                for i in (-1,0,1):
                    a=pi*.5+i*.63
                    x=6.97*cos(a)
                    z=13.28+6.97*sin(a)
                    disk(x,1.192,z,.242,.679,'Brass',9)
                    with drive((x,.61,z),(0,1,0),(.68+.14*k)*(-1 if i else 1)):
                        for j in range(5):
                            t=j*tau/5
                            def blade(r,w,b,d):
                                return [(x+u*cos(t)-v*sin(t),y,z+v*cos(t)+u*sin(t)) for u,v,y in
                                    ((r,b-w,d),(r,b,d-.121),(r,b+w,d),(r,b,d+.143))]
                            kit.mesh.loft([blade(.358,.099,0,.647),blade(.94,.421,.16,.555),
                                           blade(1.34,.264,.51,.671),blade(1.391,.074,.612,.755)],
                                          kit.colors[('Rice','Flame','Spark','Rice','Signal')[j]])
                        disk(x,.672,z,.512,.293,'Citrus',10)
                        disk(x,.418,z,.326,.163,'Spark',10)


def ink():
    # The twin broadcast pylons rise out of the bridge piers. Each crown
    # terminates in an open, lightning-shaped fan and an enamel roundel.
    for k in range(4):
        with place(0,0,0,k*pi/2):
            for s in (-1,1):
                with place(s*13,25.07,0):
                    plate(0,0,17.42,1.69,1.66,3.17,.32,'Brace')
                    post(0,0,[(20.43,.39),(21.22,.21),(23.73,.095)],'Pewter',6)
                    post(0,0,[(23.52,.16),(23.9,.26),(24.17,.073)],'Signal',6)
                    # Outriggers and a stack of enamel lightning fins
                    # make the relay readable in profile as well as head on.
                    for sign in (-1,1):
                        with place(0,0,0,sign*pi/2):
                            for j in range(3):
                                z=16.48+j*1.12
                                w=1.92-.31*j
                                cutout([(-w,z+.61),(w,z+.61),(w-.39,z),(-w+.39,z)],-.96,.31,'Indigo')
                                box(0,-.979,z+.286,w*1.37,.113,.197,'Strip' if j==1 else 'Ocean')
                            pole([(0,-.87,19.65),(0,-.87,20.23),(0,0,20.23)],.145,'Gold',6)
                    # Opposing satellite dishes sweep the print district.
                    with drive((0,0,22.58),(0,0,1),.38+.079*k,.951):
                        pole([(0,-.58,22.58),(0,.58,22.58)],.152,'Obsidian',6)
                        for yaw in (0,pi):
                            with place(0,0,22.58,yaw):
                                def dish(r,y):
                                    return [(r*cos(j*pi/7),y,r*sin(j*pi/7)) for j in range(14)]
                                kit.mesh.loft([dish(.215,-.42),dish(.791,-.677),dish(1.237,-1.116),
                                               dish(1.16,-1.183),dish(.338,-.63)],kit.colors['Ocean'])
                                ring(0,-1.134,0,1.206,.087,'Gold',14)
                                pole([(0,-.479,0),(0,-1.4,0)],.08,'Gold',6)
                                disk(0,-1.35,0,.196,.275,'Strip',8)
                    for i in range(-2,3):
                        x=i*1.23
                        top=21.53-abs(i)*.83
                        pole([(i*.51,-.72,16.14),(x,-.72,top)],.415,'Obsidian',5)
                        pole([(i*.56,-1.04,16.66),(x,-1.04,top-.24)],.216,'Gold' if i%2 else 'Ocean',5)
                    disk(0,-1.08,17.52,1.63,.69,'Obsidian',14)
                    disk(0,-1.74,17.52,1.412,.18,'Garnet',14)
                    bolt=[(.35,-2,18.79),(-.49,-2,17.45),(.37,-2,17.56),(-.38,-2,16.33)]
                    pole(bolt,.237,'Citrus',5)
                    for i in (-1,1):
                        x=i*1.29
                        box(x,-2.,5.42,.43,.42,9.25,'Obsidian')
                        box(x,-2.25,8.48,.21,.17,5.68,'Ocean')
                    for i in (0,1,2):
                        box(0,-2.08,12.63+i*.51,2.21-.48*i,.18,.24,'Strip' if i==0 else 'Gold')


def build(model):
    kit.reset_scene()
    kit.mesh=kit.Sculpture()
    kit.colors={}
    for name,color in palette.items():
        canopies.life.towns.pigment(name,color)
    model()
    name='hall-'+model.__name__
    obj=kit.mesh.object(name)
    kit.finish_surface(obj,reach=.713)
    data=obj.data
    tint=data.color_attributes['Baked cavity']
    finish=data.uv_layers.active
    finish.name='Roughness and metalness'
    control=data.uv_layers.new(name='Emission and sky exposure')
    surface=kit.paint('Landmark',(1,1,1),.124,.58)
    data.materials.append(surface)
    for poly in data.polygons:
        if poly.area<1e-8:raise ValueError(f'{name}: collapsed face {poly.index}')
        src=data.materials[poly.material_index]
        glow=lamps.get(src.name,0)
        rough,metal=canopies.life.finish(model,src.name)
        if src.name in gilt:rough,metal=.317,.553
        if src.name in ('Porcelain','Maple','Oxide','Brick','Tar'):rough,metal=.727,.012
        for j in poly.loop_indices:
            value=tint.data[j].color[0]
            shade=1 if glow else value
            tint.data[j].color=(*(shade*c for c in src.diffuse_color[:3]),1)
            finish.data[j].uv=(rough,1-metal)
            control.data[j].uv=(glow,1-value)
        poly.material_index=data.materials.find(surface.name)
    data.calc_loop_triangles()
    total=len(data.loop_triangles)
    print(f'HALL {name} {total} triangles',flush=True)
    folder=kit.MODELS/'scenery'
    rig.export(obj,folder)


if __name__=='__main__':
    regions={f.__name__:f for f in (japan,greece,rome,nordic,cyber,steam,springs,ink)}
    for region in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or regions:
        build(regions[region])
