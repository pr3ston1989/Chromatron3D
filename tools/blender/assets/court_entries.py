"""Four workshop entrances per court. Imported by court-foundations.py.
The origin is on the wall at 8.30 m, +Y points down the existing path.
Keep the stair nosings within the first two metres of the approach.
"""
from importlib import import_module
from math import cos, sin, pi, tau

lamps=import_module('court-beacons')
kit=lamps.kit
place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
plate=lamps.plate
illuminants={'Paper':.83,'Lamp':1.32,'Honey':1.17,'Teal':1.26,
             'Ice':1.44,'Rose':1.18,'Azure':1.21,'Ember':1.35}


def crest(x,z,y,r,m,n=10):
    pole([(x,y-.087,z),(x,y,z)],r,m,n)


def panel(xz,y,d,m):
    kit.mesh.loft([[(x,y-v,z) for x,z in xz] for v in (0,d)],kit.colors[m])


def stripe(path,y,r,m,n=5):
    pole([(x,y,z) for x,z in path],r,m,n)


def arch(r,outer,z,y,d,m,n=12,start=0,end=pi):
    kit.mesh.loft([[(q*cos(t),y-v,z+q*sin(t)) for q,v in
                    ((r,0),(outer,0),(outer,d),(r,d))]
                   for t in (start+(end-start)*i/n for i in range(n+1))],kit.colors[m])


def approach(name,step,edge):
    # The snow pier on the east side ends a step below the usual landing.
    # A deep first riser bears on it. The other three sit in the paving.
    antique=name in ('japan','greece','nordic','rome')
    floor=7.74 if antique else 7.806
    for i in range(4):
        h=.084-(8.384-floor)*(i/4)
        width=2.19+.222*i
        foot=floor-8.3-(.23 if name=='nordic' else .096)
        front=.732+.26*i
        plate(0,(front+.102)/2,foot,width,front-.102,h-foot,.117,step)
        box(0,front-.014,h-.097,width-.27,.043,.053,edge)
    # Continuous sill, terminating against the existing approach lights.
    for s in (-1,1):
        x=s*1.518
        plate(x,.647,floor-8.41,.331,1.08,8.63-floor,.083,edge)
        plate(x,.61,.173,.428,.97,.126,.094,step)


def doors(metal,core,light):
    for s in (-1,1):
        box(.431*s,.312,.061,.829,.271,1.781,core,.043)
        box(.038*s,.464,.111,.044,.052,1.652,metal)
        for k in (0,1):
            box(.435*s,.458,.27+.586*k,.55,.084,.093,metal)
        box(.429*s,.468,1.06,.544,.053,.51,light)
        for i in (-1,0,1):
            box((.43+.139*i)*s,.509,1.034,.036,.053,.58,metal)
        box(.431*s,.503,1.449,.582,.042,.034,metal)
        crest(.177*s,.779,.564,.071,'Gold',7)


def japan():
    # Upturned soffit over a pair of sliding screens and two paper chochin.
    approach('japan','Lead','Oak')
    doors('Cinnabar','Dark','Paper')
    for s in (-1,1):
        x=s*1.14
        post(x,.566,[(.216,.201),(.414,.164),(1.916,.132),(2.12,.236)],'Cinnabar',8)
        for z in (.353,1.732):
            post(x,.566,[(z,.188),(z+.091,.188)],'Brass',8)
        box(1.913*s,.367,.26,1.29,.243,1.59,'Cinnabar')
        box(1.97*s,.511,.465,.863,.12,1.19,'Paper')
        for i in (-1,0,1):
            box((1.98+.221*i)*s,.584,.44,.073,.065,1.256,'Dark')
        for z in (.546,1.141,1.623):
            box(1.98*s,.585,z,.99,.078,.073,'Dark')
        x=s*1.516
        post(x,1.004,[(.97,.116),(1.12,.215),(1.417,.209),(1.526,.116)],'Honey',9)
        for z in (.932,1.491):
            post(x,1.004,[(z,.153),(z+.086,.137)],'Dark',8)
        post(x,1.004,[(1.562,.036),(1.987,.036)],'Brass',6)
        pole([(x,1.004,.97),(x,1.004,.697)],.049,'Scarlet',5)
        for j in range(3):
            box(s*(1.105+j*.129),.766,1.642+j*.083,.419,.74,.116,'Oak')
    box(0,.582,1.87,5.63,.98,.17,'Cinnabar',.051)
    for i,(z,w,d,c) in enumerate(((1.983,3.041,1.26,'Brass'),(2.06,3.076,1.34,'Iron'))):
        kit.mesh.loft([[(x,y,z+h+.333*(x/w)**4) for y,h in
            ((.19,0),(d,0),(d,.093),(.19,.132+.312*i))]
            for x in (j*w/6 for j in range(-6,7))],kit.colors[c])
    for i in range(-10,11):
        x=i*.28
        pole([(x,.21,2.52+.333*(x/3.076)**4),(x,1.31,2.16+.333*(x/3.076)**4)],.028,'Lead',4)
    crest(0,1.91,1.21,.304,'Gold')
    crest(0,1.91,1.254,.202,'Scarlet')


def greece():
    # A pediment with a solar rosette, dentils and four fluted columns.
    approach('greece','Cream','Brass')
    doors('Bronze','Delft','Azure')
    for s in (-1,1):
        box(1.94*s,.28,.218,1.63,.31,1.54,'Delft')
        for i in range(3):
            x=s*(1.53+.342*i)
            panel([(x-.118,.54),(x,.36),(x+.118,.54),(x+.118,1.483),(x-.118,1.483)],.463,.069,'Gold')
            box(x,.49,.647,.157,.041,.753,'Cobalt')
        for x in (s*1.131,s*2.554):
            post(x,.72,[(.19,.278),(.39,.256),(.46,.19),(1.491,.149),
                         (1.632,.244),(1.719,.237)],'Cream',12)
            for i in range(7):
                a=i*pi/6
                pole([(x+.184*cos(a),.72+.184*sin(a),.435),
                      (x+.148*cos(a),.72+.148*sin(a),1.519)],.021,'Ivory',4)
            post(x,.72,[(1.529,.219),(1.584,.233)],'Brass',8)
            box(x,.717,1.701,.572,.645,.136,'Ivory',.032)
    box(0,.655,1.809,5.838,.874,.197,'Cream',.045)
    for i in range(-9,10):
        box(i*.294,1.103,1.841,.126,.111,.093,'Bronze')
    panel([(-3.02,1.987),(0,2.802),(3.02,1.987)],1.147,1.091,'Ivory')
    panel([(-2.31,2.061),(0,2.679),(2.31,2.061)],1.179,.092,'Delft')
    stripe([(-2.98,2.02),(0,2.828),(2.98,2.02)],1.183,.063,'Gold')
    for s in (-1,1):
        for j in range(3):
            x=.38+.284*j
            panel([(x*s,2.32-j*.034),((1.04+x)*s,2.114),((x+.056)*s,2.15)],1.233,.074,'Gold')
    crest(0,2.291,1.25,.285,'Gold',12)
    crest(0,2.291,1.311,.181,'Azure',10)


def rome():
    # Keyed stone entrance into the castellum. Fanlight behind the grille.
    approach('rome','Ivory','Bronze')
    doors('Copper','Wood','Honey')
    for s in (-1,1):
        box(s*1.575,.298,.205,1.121,.295,1.868,'Cinnabar')
        box(s*1.119,.643,.088,.381,.762,1.085,'Ivory',.057)
        box(s*1.102,.634,1.021,.535,.829,.173,'Gold',.044)
        x=1.77*s
        post(x,.491,[(.171,.281),(.391,.247),(.482,.159),(1.803,.181),(1.959,.251)],'Cream',10)
        box(x,.706,1.857,.575,.919,.152,'Ivory')
        post(x,.972,[(.63,.084),(.946,.134),(1.156,.267)],'Bronze',8)
        post(x,.972,[(1.152,.18),(1.282,.154),(1.53,.022)],'Ember',8)
    box(0,.481,1.93,4.291,.887,.244,'Ivory',.03)
    crest(0,1.038,.611,.947,'Dark',18)
    arch(.01,.91,1.049,.704,.105,'Honey',14)
    for j in range(-4,5):
        a,b=(j-.23)*.189,(j+.23)*.189
        box(j*.191,.74,.113,.054,.107,.952,'Brass')
        stripe([(0,1.049),(.951*sin(a+b),1.049+.951*cos(a+b))],.803,.042,'Bronze',5)
    box(0,.772,1.033,1.91,.121,.133,'Gold')
    for i in range(11):
        arch(.864 if i!=5 else .769,1.284 if i!=5 else 1.409,1.0,1.088 if i==5 else 1.022,
             .861,'Gold' if i==5 else ('Cream' if i%2 else 'Ivory'),1,pi*(i+.017)/11,pi*(i+.983)/11)
    for side in (-1,1):
        stripe([(1.207*side,2.176),(1.837*side,2.176)],.874,.095,'Brass')


def nordic():
    # Crossed dragon beams and a studded twin door cut into the hall.
    approach('nordic','Lead','Oak')
    doors('Brass','Oak','Honey')
    for s in (-1,1):
        box(s*2.036,.281,.26,1.51,.223,1.58,'Pine')
        for j in range(5):
            box(s*(1.429+j*.284),.413,.371,.211,.152,1.342,'Wood' if j%2 else 'Oak',.029)
        post(1.072*s,.672,[(.036,.271),(.56,.19),(1.414,.182),(1.87,.251)],'Oak',8)
        for z in (.441,1.057,1.534):
            post(1.072*s,.672,[(z,.201),(z+.138,.213)],'Bronze',8)
        stripe([(1.07*s,.497),(1.796*s,1.532),(2.338*s,1.619)],.617,.119,'Pine')
        panel([(s*1.613,1.030),(s*1.991,1.477),(s*2.344,1.030),(s*1.991,.529)],.66,.215,'Brass')
        panel([(s*1.716,1.03),(s*1.991,1.375),(s*2.217,1.03),(s*1.991,.683)],.718,.134,'Delft')
        stripe([(2.142*s,1.033),(1.996*s,1.241),(1.891*s,.991),(2.004*s,.833)],.781,.052,'Ice')
    panel([(-2.788,1.526),(0,2.642),(2.788,1.526)],.796,.723,'Pine')
    for i in range(-4,5):
        box(i*.322,.832,1.575,.184,.131,.774-.105*abs(i),'Oak')
    for s in (-1,1):
        panel([(-.633*s,2.694),(-.352*s,2.749),(2.876*s,1.68),(2.806*s,1.434)],1.066,.963,'Wood')
        stripe([(2.826*s,1.69),(.149*s,2.596)],1.039,.093,'Cloud',6)
        stripe([(2.825*s,1.53),(-.573*s,2.681),(-.698*s,2.946),(-.949*s,2.916)],1.139,.092,'Gold')
        stripe([(-.861*s,2.842),(-1.061*s,2.923)],1.139,.086,'Ice')
    crest(0,1.914,1.16,.283,'Iron')
    crest(0,1.914,1.206,.184,'Honey')


def cyber():
    # Rapid transit airlock, offset blast shutters and sequential running lamps.
    approach('cyber','Iron','Ice')
    for s in (-1,1):
        for j in range(3):
            x=s*(1.71+j*.408)
            top=1.697+.24*j
            panel([(x-.176,.089),(x+.176,.089),(x+.176,top),(x-.176,top-.187)],.726,.639,'Indigo')
            box(x,.751,.432,.098,.124,top-.618,'Rose' if j==1 else 'Ice')
            box(x,.769,.228,.292,.122,.103,'Lead')
        panel([(s*.038,.069),(s*1.104,.069),(s*1.104,1.421),(s*.576,1.992),(s*.038,1.992)],
              .477,.341,'Lead')
        panel([(s*.081,.523),(s*.957,.523),(s*.957,1.293),(s*.58,1.796),(s*.081,1.796)],
              .523,.094,'Onyx')
        for j in range(3):
            x=s*(.218+j*.234)
            stripe([(x,1.27),(x-.137*s,.966),(x,.692)],.582,.054,'Ice')
        stripe([(s*1.27,.152),(s*1.27,1.471),(s*.684,2.117),(s*.008,2.117)],.699,.227,'Iron',7)
        stripe([(s*1.284,.229),(s*1.284,1.488),(s*.73,2.129)],.935,.066,'Ice')
        for j in (-1,1):
            box(s*1.292,.918,.902+j*.289,.361,.132,.105,'Indigo')
        box(s*2.293,.711,2.089,1.51,.821,.192,'Iron',.069)
    plate(0,.633,2.22,3.682,1.11,.345,.33,'Onyx')
    box(0,1.189,2.306,2.691,.081,.099,'Rose')
    for i in range(-2,3):
        box(i*.359,1.261,2.29,.19,.092,.146,'Iron')
    box(0,.534,.107,.041,.093,1.783,'Azure')


def steam():
    # A full circular pressure door with a bolted flange, handwheel,
    # return pipes, inspection glasses and twin steam relief valves.
    approach('steam','Wood','Copper')
    for s in (-1,1):
        for j in (-1,1):
            y=.573+.049*j
            z=1.161+.562*j
            stripe([(s*3.11,z),(s*2.648,z),(s*2.337,z+.251*j),(s*1.218,z+.251*j)],y,.143,'Copper',7)
            stripe([(s*2.263,z+.251*j),(s*2.114,z+.251*j)],y,.209,'Gold',8)
        x=s*1.783
        post(x,.754,[(.17,.302),(.54,.304),(.633,.216),(1.602,.216),
                     (1.72,.304),(1.984,.304),(2.14,.122)],'Bronze',9)
        post(x,.754,[(.728,.242),(1.512,.242)],'Honey',9)
        for t in (-1,1):
            box(x+.16*t,.928,.561,.084,.085,1.05,'Brass')
        for z in (.61,1.566,1.863):
            post(x,.754,[(z,.337),(z+.091,.337)],'Brass',9)
        pole([(x,.754,2.036),(x,.754,2.379)],.078,'Lead',6)
        post(x,.754,[(2.297,.214),(2.399,.228)],'Scarlet',8)
    crest(0,1.212,.484,1.173,'Iron',20)
    arch(.946,1.207,1.212,.866,.724,'Bronze',22,0,tau)
    arch(.888,.983,1.212,.896,.194,'Brass',22,0,tau)
    arch(.732,.811,1.212,.559,.141,'Teal',18,0,tau)
    for i in range(14):
        a=tau*i/14
        crest(1.075*cos(a),1.212+1.075*sin(a),.927,.091,'Gold',6)
    arch(.426,.539,1.212,.949,.141,'Cherry',16,0,tau)
    for i in range(3):
        a=pi*i/3
        stripe([(s*.478*cos(a),1.212+s*.478*sin(a)) for s in (-1,1)],.879,.068,'Copper')
    crest(0,1.212,.985,.171,'Gold',8)


def springs():
    # Enamel arch and paired flower pinwheels over a toy-size stable door.
    approach('springs','Aqua','Cream')
    for s in (-1,1):
        for i in range(3):
            box(s*(.154+i*.294),.342,.065,.296,.384,1.54,'Cherry' if i%2 else 'Scarlet',.061)
        for z in (.322,1.243):
            box(.459*s,.564,z,.843,.089,.177,'Cream',.031)
        crest(.193*s,.863,.673,.118,'Honey')
        x=s*1.123
        post(x,.693,[(.044,.269),(.269,.278),(.414,.198),(1.248,.196)],'Sage',9)
        post(x,.693,[(1.116,.295),(1.312,.295)],'Aqua',9)
        x=s*2.037
        stripe([(x,.266),(x,.624),(x+.033*s,1.264)],.553,.134,'Sage')
        for d in (-1,1):
            panel([(x,.476),(x+.519*d,.583),(x+.706*d,.981),(x+.338*d,.907)],.649,.183,'Aqua')
        for i in range(6):
            a=i*tau/6
            crest(x+.387*cos(a),1.364+.387*sin(a),.711,.231,'Cream' if s==1 else 'Cherry',8)
        crest(x,1.364,.841,.364,'Gold')
        crest(x,1.364,.912,.209,'Honey')
    arch(.012,.922,1.278,.526,.412,'Delft')
    for i,c in enumerate(('Ice','Gold','Cherry')):
        arch(.899+i*.155,1.06+i*.155,1.266,.947-i*.06,.797,c)
    # Faceted star, with each ray cut to a common centre.
    for i in range(10):
        def tip(j):
            a=tau*j/10
            r=.534 if j%2==0 else .282
            return r*sin(a),1.887+r*cos(a)
        panel([(0,1.887),tip(i),tip(i+1)],1.009,.522,'Honey' if i%2 else 'Lamp')


def ink():
    # Theatre doors under a stepped city marquee. Bulbs terminate the
    # hand-inked rays before they touch the printed frieze next door.
    approach('ink','Indigo','Gold')
    doors('Onyx','Delft','Azure')
    for s in (-1,1):
        for i in range(3):
            x=s*(1.093+.34*i)
            h=2.148-.29*i
            box(x,.632,.149,.401,.911,h,'Onyx')
            box(x,1.096,.263,.173,.066,h-.196,'Cherry' if i%2 else 'Gold')
            box(x,1.132,h-.117,.342,.102,.164,'Onyx')
        for i in range(3):
            z=.585+i*.467
            stripe([(s*1.846,z),(s*2.684,z+.338)],.538,.151,'Onyx',5)
            stripe([(s*1.871,z),(s*2.659,z+.319)],.671,.08,'Gold',4)
        box(s*2.782,.488,.47,.231,.642,1.27,'Onyx')
        for i in range(5):
            crest(s*2.782,.638+i*.23,.858,.083,'Honey',6)
    plate(0,.698,1.679,3.861,1.074,.527,.247,'Onyx')
    box(0,1.245,1.859,3.254,.096,.226,'Cherry')
    for i in range(-6,7):
        crest(i*.237,1.971,1.329,.065,'Lamp',6)
    crest(0,2.141,1.367,.567,'Onyx',12)
    crest(0,2.141,1.411,.461,'Delft',12)
    panel([(.143,2.619),(-.302,2.041),(-.073,2.041),(-.191,1.691),(.316,2.228),(.076,2.228)],1.477,.125,'Honey')


def build(model,surface):
    kit.mesh=kit.Sculpture()
    model()
    name='Entry_'+model.__name__
    obj=kit.mesh.object(name)
    kit.finish_surface(obj,reach=.265)
    data=obj.data
    data.materials.append(surface)
    cavity=data.color_attributes['Baked cavity']
    uv=data.uv_layers.active
    uv.name='Roughness and metalness'
    control=data.uv_layers.new(name='Emission and lantern falloff')
    for face in data.polygons:
        if face.area<1e-8:raise ValueError(f'{name}: collapsed face {face.index}')
        src=data.materials[face.material_index].name
        rough,metal=lamps.life.finish(model,src)
        if src in lamps.alloy:rough,metal=.324,.596
        if src in ('Ivory','Cream','Oak','Wood','Cloud'):rough,metal=.697,.014
        lit=illuminants.get(src,0)
        for j in face.loop_indices:
            tint=cavity.data[j]
            shade=1 if lit else tint.color[0]
            tint.color=(*(shade*c for c in kit.colors[src].diffuse_color[:3]),1)
            uv.data[j].uv=(rough,1-metal)
            x,y,z=data.vertices[data.loops[j].vertex_index].co
            light=1/(1+.58*x*x+1.18*(z-1.11)**2+.81*(y-.88)**2)
            control.data[j].uv=(lit,1-light*shade)
        face.material_index=data.materials.find(surface.name)
    data.calc_loop_triangles()
    total=len(data.loop_triangles)
    print(f'ENTRY {name} {total}',flush=True)
    if total>2500:raise ValueError(f'{name} has {total} triangles')
    return obj


def entries(surface):
    return [build(fn,surface) for fn in (japan,greece,rome,nordic,cyber,steam,springs,ink)]
