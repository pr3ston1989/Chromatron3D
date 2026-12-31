"""Architectural additions for the eight challenge harbours.
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-canopies.py
All parts share the datum and orientation of the Blender court, including
the off-centre workshop mounts. Pass -- region ... for a partial rebuild.
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
life=import_module('court-life')
kit=life.kit
place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
plate,ring,disk=life.towns.plate,life.towns.ring,life.towns.disk
paint={**life.palette,'Brass':'e39a38','Bronze':'8a4632','Obsidian':'151831',
       'Vermilion':'e94421','Rice':'ffedc4','Indigo':'172e72','Garnet':'9b1125',
       'Marine':'16769a','Maple':'8c4824','Tar':'301e29','Patina':'208482',
       'Ivory':'ffde9a','Lantern':'ffbc50','Arc':'28e1ff','Signal':'ff218d',
       'Spark':'fff191','Strip':'fffddd','Ultraviolet':'7541fc','Ocean':'006edb'}
lights={'Arc':1.51,'Signal':1.22,'Lantern':1.27,'Spark':1.29,'Strip':1.47}
motion={}


def tag(start,value):
    for i in range(start,len(kit.mesh.vertices)):
        motion[i]=value


def panel(outline,y,thick,c):
    kit.mesh.loft([[(x,y+d,h) for x,h in outline] for d in (0,thick)],kit.colors[c])


def drape(fn,columns,bands,hem=1.):
    # A continuous sewn grid. The pinned edge never moves. Use common
    # vertices so the piping follows the cloth without separating at rest.
    indices=[]
    for v,_ in bands:
        row=[]
        for i in range(columns+1):
            u=i/columns
            p,w=fn(u,v)
            index=len(kit.mesh.vertices)
            row.append(index)
            motion[index]=w*hem
            kit.mesh.vertices.append(p)
        indices.append(row)
    for (lo,hi),(_,colour) in zip(zip(indices,indices[1:]),bands):
        for i in range(columns):
            c=colour(i) if callable(colour) else colour
            kit.mesh.face((lo[i],lo[i+1],hi[i+1],hi[i]),kit.colors[c])


def jewel(x,y,h,r,mat):
    kit.mesh.lathe([(x,y,h+r*d,r*w,r*w) for d,w in
                    ((-.97,.12),(-.36,.91),(.37,1),(.98,.16))],kit.colors[mat],7)


def japan():
    # A shrine crest suspended from the lintel and two narrow nobori
    # outside each post. Their sleeves pick up the actual cant of the gate.
    for x,y,a,s in ((17,0,-.58,1.21),(0,16.75,0,.87),(0,-17,pi,.59)):
        with place(x,y,7.65,a,s):
            for sign in (-1,1):
                u=sign*2.74
                pole([(sign*1.86,0,3.41),(sign*2.1,-.38,3.41),(sign*3.26,-.38,3.41)],.072,'Bronze',7)
                for k in (-1,1):
                    box(u+k*.332,-.38,3.18,.073,.105,.29,'Gold')
                def silk(f,v):
                    fold=.114*sin(f*tau*1.5+v*1.72)*v
                    return ((u+(f-.5)*.873,-.38+fold-.18*v,3.4-v*(2.73-.32*abs(2*f-1))),v)
                border=lambda i:'Gold' if i in (0,11) else 'Garnet'
                drape(silk,12,[(0,'Ivory'),(.055,border),(.18,border),(.33,'Vermilion'),
                                 (.46,border),(.62,border),(.81,'Ivory'),(.84,border),
                                 (.91,'Gold'),(.94,'Vermilion'),(1,None)])
                for h in (.28,.63,2.52):
                    post(sign*(1.98-.14*h/4.14),0,[(h,.333),(h+.078,.331)],'Bronze',10)
            for k in range(8):
                b=k*tau/8
                pole([(.193*cos(b),-.311,3.97+.193*sin(b)),(.193*cos(b),-.363,3.97+.193*sin(b))],
                     .087,'Garnet',6)
            disk(0,-.3,3.97,.111,.111,'Lantern',10)
    # Brass bells beneath the three levels of the pagoda.
    with place(-17,0,7.65,1.03):
        for j in range(3):
            width=3.06-.29*j
            for i in range(4):
                with place(0,0,2.26+2.15*j,i*pi/2):
                    pole([(0,-width,0),(0,-width,-.29)],.042,'Bronze',5)
                    post(0,-width,[(-.74,.34),(-.61,.26),(-.4,.221),(-.27,.101)],'Brass',7)
                    post(0,-width,[(-.794,.36),(-.72,.361)],'Gold',7)
                    post(0,-width,[(-.96,.041),(-.82,.129),(-.77,.061)],'Lantern',6)


def greece():
    # Scalloped blue sunshades follow the chords of the ten-column rotunda.
    for x,y,a,s in ((17,0,-1.1,1),(0,-17,pi,.48)):
        with place(x,y,7.65,a,s):
            for j in range(10):
                with place(0,0,0,(j+.5)*tau/10):
                    pole([(-.84,2.61,4.78),(-.96,3.43,4.19)],.043,'Brass',6)
                    post(-.96,3.43,[(4.09,.072),(4.19,.115),(4.29,.061)],'Gold',5)
                    def shade(u,v):
                        dip=sin(pi*u)
                        return (((u-.5)*(1.648+.31*v),2.61+.82*min(1,v/.72),
                                 4.78-.589*min(1,v/.72)-.97*max(0,v-.72)
                                 -.18*dip*v-.08*sin(pi*v)),.53*dip*v)
                    drape(shade,6 if s==1 else 4,[(0,'Indigo'),(.29,'Cobalt'),(.52,'Ocean'),(.65,'Gold'),
                                    (.72,'Indigo'),(.87,'Ivory'),(.93,'Indigo'),(1,None)])
    # Blue and ivory valances are secured between the temple capitals.
    for x,y,a,s in ((-17,0,.08,.92),(0,17,0,.8)):
        with place(x,y,7.65,a,s):
            for side in (-1,1):
                for i in range(5):
                    def shade(u,v):
                        d=sin(pi*u)
                        return (((i-2.5+u)*1.28,side*(2.37+.24*v+.14*sin(2*pi*u)*v),
                                 4.81-.12*d-(.38+d*.65)*v),d*v)
                    drape(shade,6,[(0,'Indigo'),(.38,'Cobalt'),(.69,'Indigo'),(.8,'Gold'),
                                   (.91,'Cobalt'),(1,None)])
                    post((i-2.5)*1.28,side*2.408,[(4.23,.093),(4.5,.089),(4.83,.14)],'Brass',7)


def rome():
    # Tensioned vela over the pedestrian arcades. Cords start on the
    # stone parapet. The free ends hang from the slim interior supports.
    for sign in (-1,1):
        with place(18.54*sign,0,7.65,pi/2):
            for side in (-1,1):
                with place(side*9.39,0,0):
                    for i in (-1,1):
                        x=i*2.74
                        post(x,sign*.721,[(6.16,.11),(7.22,.096),(7.53,.036)],'Brass',7)
                        jewel(x,sign*.721,7.39,.18,'Gold')
                        pole([(x,sign*.721,7.1),(x,sign*2.83,6.1)],.067,'Gold',6)
                        pole([(x,sign*.74,5.63),(x,sign*2.83,6.11)],.103,'Bronze',6)
                    pole([(-2.77,sign*2.83,6.1),(2.77,sign*2.83,6.1)],.072,'Gold',7)
                    def canopy(u,v):
                        sag=sin(pi*u)
                        reach=min(1.,v/.75)
                        h=7.1-reach-.531*sag*sin(pi*reach)-max(0.,v-.75)*(1.83-.48*cos(u*tau*9))
                        return (((u-.5)*5.48,sign*(.721+2.11*reach),h),
                                .6*sag*sin(pi*reach)+max(0,v-.75)*1.76)
                    stripe=lambda i:'Rice' if (i//4)%2 else 'Garnet'
                    drape(canopy,36,[(0,stripe),(.13,stripe),(.29,stripe),(.49,stripe),
                                     (.65,stripe),(.75,stripe),(.91,'Brass'),(1,None)])
    # A crest of gilt acanthus petals on the rotunda's roof.
    with place(0,17,7.65):
        for i in range(16):
            with place(0,0,0,tau*i/16):
                panel([(-.27,5.17),(-.39,5.61),(0,6.12),(.39,5.61),(.27,5.17)],3.12,.113,'Gold')
                jewel(0,3.27,5.59,.131,'Garnet')

def nordic():
    # Carved dragon prow, pointed horns, layered cheek scales and a forked
    # streamer on the existing mast. The profile follows the curling stem.
    with place(17.16,-.81,5.2,-.98,1.07):
        kit.mesh.lathe([(6.32,0,2.44,.26,.23),(6.34,0,3.18,.35,.32),
                        (6.06,0,3.89,.38,.38),(6.13,0,4.29,.49,.42),
                        (6.34,0,4.69,.55,.31)],kit.colors['Maple'],9)
        life.profile([(5.92,4.39,.31,.29),(6.36,4.53,.46,.39),
                      (6.78,4.42,.29,.26),(7.35,4.28,.25,.19),
                      (7.52,4.41,.2,.17)],'Brass',9)
        life.profile([(6.16,4.16,.33,.23),(6.83,3.98,.24,.14),
                      (7.37,3.87,.17,.109)],'Maple',8)
        for side in (-1,1):
            kit.mesh.cable([(6.28,side*.26,4.61,.192),(6.04,side*.38,5.02,.15),
                            (5.46,side*.43,5.32,.031)],kit.colors['Ivory'],6)
            pole([(5.99,side*.291,4.71),(6.35,side*.467,4.73),(6.66,side*.352,4.55)],.085,'Tar',5)
            jewel(6.39,side*.443,4.53,.125,'Lantern')
            jewel(7.31,side*.235,4.35,.062,'Tar')
            for j in range(4):
                x=6.77+j*.17
                post(x,side*.145,[(4.02-.034*j,.013),(4.24-.043*j,.076)],'Ivory',5)
            for i in range(6):
                z=2.57+i*.256
                x=6.31-.33*sin((i-1)*.551)
                panel([(x-.31,z+.19),(x+.12,z+.14),(x+.16,z-.11),
                       (x-.52,z+.05)],side*(.29+.022*i),.069*side,'Brass' if i%2 else 'Bronze')
        for s in (-1,1):
            for i in range(-4,5):
                x=i*1.12
                y=s*1.44*(1-.98*(x/6.36)**2)
                pole([(x,y,1.14+1.57*(x/6.36)**4),(x-.96,y+s*2.61,.26)],.044,'Maple',5)
                kit.mesh.loft([[(x-.92+u+q,y+s*v,h) for q,h in
                                ((-r,z),(r,z),(r,z+.069),(-r,z+.069))]
                               for u,v,r,z in ((.09,2.31,.071,.32),(-.08,2.68,.176,.173),
                                               (-.3,3.18,.139,-.04))],kit.colors['Brass' if i==0 else 'Maple'])
        post(0,0,[(7.76,.103),(9.46,.089),(9.73,.021)],'Brass',7)
        jewel(0,0,9.43,.166,'Gold')
        def streamer(u,v):
            cut=.91*max(0.,1-abs(2*v-1))
            return ((-(3.69-cut)*u,.19*sin(7.8*u),9.33-1.28*v-.55*u+.163*sin(6.8*u)),u)
        drape(streamer,17,[(0,'Ivory'),(.088,'Garnet'),(.29,'Vermilion'),(.44,'Ivory'),
                          (.50,'Ivory'),(.56,'Vermilion'),(.71,'Garnet'),(.912,'Ivory'),(1,None)],1.48)


def cyber():
    # Projector arches rise from two armour fins. Cyan chase segments
    # run around the open sight line to the animated holographic fish.
    with place(17.92,0,7.78,-.22):
        def arc(r,start,end,y,n):
            return [(r*cos(a),y,3.51+r*sin(a)) for a in
                    (start+(end-start)*j/n for j in range(n+1))]
        for s in (-1,1):
            pole([(4.21*s,0,5.51),(3.97*s,1.17,5.32),(3.55*s,1.37,4.62)],.211,'Obsidian',6)
            plate(4.21*s,0,5.43,.91,1.78,.41,.13,'Lead')
            for j in range(3):
                box(4.21*s,-.942,5.01+j*.28,.42,.071,.103,'Signal')
        pole(arc(3.83,.078,pi-.078,1.36,34),.291,'Iron',7)
        pole(arc(3.97,.089,pi-.089,1.159,34),.069,'Ultraviolet',5)
        for i in range(17):
            a=.104+i*(pi-.208)/17
            pole(arc(3.67,a,a+.133,1.104,2),.098,'Signal' if i%4==0 else 'Arc',5)
            if i%4==0:
                pole([(r*cos(a+.065),1.03,3.51+r*sin(a+.065)) for r in (3.53,4.23)],.12,'Lead',5)
        for i in range(3):
            disk((i-1)*.48,1.02,7.41,.166,.291,'Strip',8)
    # Twin induction coils frame the western relay's arrow sign.
    with place(-17.92,0,7.78,pi/2):
        for s in (-1,1):
            for j in range(3):
                y=(j-1)*1.61
                z=3.97-j*.66
                post(s*4.16,y,[(z,.462),(z+.21,.441),(z+.58,.23),(z+.76,.17)],'Iron',9)
                post(s*4.16,y,[(z+.14,.512),(z+.23,.493)],'Arc',9)
            pole([(s*4.16,-1.61,4.62),(s*4.16,-1.3,5.11),
                  (s*4.16,1.64,4.03),(s*4.16,1.61,3.34)],.104,'Signal',6)


def steam():
    # Offset, guarded flywheel. The crank is geared one turn per stroke.
    with place(17.92,0,7.78,-pi/2):
        for s in (-1,1):
            pole([(s*1.82,-.97,6.43),(s*1.82,-1.57,6.86),
                  (s*.59,-1.67,7.22),(0,-1.68,6.6)],.177,'Iron',7)
            for j in range(2):
                x=s*(2.34+.36*j)
                pole([(x,0,5.44),(x,0,6.27+.38*j),(x,-.71,6.84+.38*j),
                      (s*3.57,-.41,6.84+.38*j),(s*4.21,.56,6.49)],.123,'Copper' if j else 'Gold',6)
        disk(0,-.58,6.6,.38,1.91,'Iron',12)
        with place(0,-1.994,6.6):
            start=len(kit.mesh.vertices)
            ring(0,0,0,1.92,.164,'Bronze',40)
            ring(0,-.05,0,1.77,.091,'Gold',36)
            disk(0,.15,0,.54,.39,'Patina',14)
            disk(0,-.251,0,.336,.16,'Brass',10)
            for i in range(8):
                a=tau*i/8
                pole([(r*cos(b),0,r*sin(b)) for r,b in ((.34,a),(1.2,a+.24),(1.85,a+.33))],
                     .125,'Brass',6)
                jewel(1.91*cos(a),-.154,1.91*sin(a),.105,'Lantern')
            for i in range(20):
                a=tau*i/20
                kit.mesh.loft([[(r*cos(a)-u*sin(a),y,r*sin(a)+u*cos(a)) for u,y in
                                ((-d,-.113),(d,-.113),(d,.113),(-d,.113))]
                               for r,d in ((1.96,.167),(2.21,.119))],kit.colors['Bronze'])
            kit.mesh.loft([[(r*cos(a),y,r*sin(a)) for r,y in
                            ((.57,-.114),(1.61,-.114),(1.61,-.222),(.57,-.222))]
                           for a in (i*.144-2.147 for i in range(9))],kit.colors['Patina'])
            disk(0,-.15,-1.24,.235,.293,'Brass',10)
            tag(start,-1)
    for k in range(4):
        with place(0,0,0,k*pi/2):
            for x in (-4.2,4.2):
                with place(x,18.56,14.68):
                    for i in range(5):
                        a=tau*i/5
                        pole([(.59*cos(a),.59*sin(a),-.24),(.64*cos(a),.64*sin(a),.51)],.069,'Bronze',5)
                    post(0,0,[(.44,.86),(.59,.87),(.82,.67),(.91,.601)],'Patina',10)
                    post(0,0,[(.91,.488),(.929,.483)],'Soot',10)
                    post(0,0,[(.51,.886),(.607,.883)],'Gold',10)

def springs():
    # A fairground entrance on the ends of the wheel's existing platform.
    # Bunting is stretched between the poles, clear of the moving gondolas.
    with place(17.92,0,7.78,-.46):
        for s in (-1,1):
            x=s*4.29
            post(x,-.97,[(.18,.38),(.59,.36),(.71,.102),(6.34,.073)],'Rice',8)
            for i in range(10):
                post(x,-.97,[(.78+i*.53,.124),(1.01+i*.53,.124)],'Vermilion',7)
            for r,z in ((.33,5.81),(.27,6.17)):
                jewel(x,-.97,z,r,'Gold')
            def star(r):
                return [(x+cos(a)*(r if i%2==0 else .49*r),6.82+sin(a)*(r if i%2==0 else .49*r))
                        for i in range(10) for a in [tau*i/10+pi/2]]
            panel(star(.83),-1.11,.27,'Vermilion')
            panel(star(.69),-1.16,.4,'Gold')
            jewel(x,-1.23,6.82,.217,'Spark')
            # A half-arch over each entrance, fastened to a front truss.
            def cable(f):
                return (s*(4.29-f*3.47),-.97-f*.91,5.72-1.396*f-.77*sin(pi*f))
            pole([cable(j/18) for j in range(19)],.047,'Gold',5)
            for k in range(6):
                def pennon(u,v):
                    x,y,z=cable((k+.49+(u-.5)*.906*(1-.921*v))/6)
                    return ((x,y-.132*v,z-v*(.719+.098*cos(2.1*k))),v)
                tone=('Vermilion','Gold','Sage','Ocean','Ultraviolet','Pink')[k]
                drape(pennon,3,[(0,'Ivory'),(.129,tone),(.54,tone),(1,None)],.67)
        for i in range(10):
            a=tau*i/10
            jewel(.64*cos(a),-1.434,4.36+.64*sin(a),.101,'Spark')
        for s in (-1,1):
            pole([(s*.81,-1.89,4.34),(s*.81,-1.1,4.36),(0,-1.11,4.36)],.079,'Gold',5)


def ink():
    # Tilted orbital track around the newspaper globe. The satellite is
    # a tiny two-colour fountain pen with a large gold nib and enamel fins.
    with place(17.92,0,14.23):
        def orbit(a,r=2.899):
            return (r*cos(a),r*sin(a)*cos(.379),r*sin(a)*sin(.379))
        for r,c in ((2.93,'Obsidian'),(2.867,'Gold')):
            pole([orbit(i*tau/56,r) for i in range(57)],.067,c,5)
        for i in range(7):
            a=i*tau/7
            pole([orbit(a,2.895),orbit(a+.21,2.895)],.088,'Spark',5)
        for side in (-1,1):
            pole([(1.45*side,0,-3.18),(2.65*side,0,-2.36),
                  (2.91*side,0,-.32),(2.91*side,0,-.053)],.122,'Obsidian',6)
            post(2.91*side,0,[(-.61,.192),(-.39,.18),(-.09,.111)],'Gold',8)
        # Inverse tilt in the game shader keeps the nib exactly on the rail.
        start=len(kit.mesh.vertices)
        life.profile([(-1.27,0,.074,.074),(-1.039,0,.24,.24),(.321,0,.24,.24),
                      (.533,0,.139,.139)],'Garnet',9)
        for x in (-1.077,.29,.43):
            life.profile([(x,0,.264,.264),(x+.11,0,.264,.264)],'Gold',9)
        for s in (-1,1):
            panel([(-1.15,.12*s),(-1.41,.626*s),(-1.11,.677*s),(-.41,.19*s)],-.047,.094,'Indigo')
        panel([(.49,-.107),(.78,-.37),(1.542,0),(.78,.37),(.49,.107)],-.088,.176,'Gold')
        disk(.83,.096,0,.104,.213,'Soot',7)
        pole([(.83,-.093,0),(1.512,-.093,0)],.034,'Soot',5)
        jewel(-1.42,0,0,.165,'Arc')
        # Centre the pen on the track with its local X tangent to the ring.
        for j in range(start,len(kit.mesh.vertices)):
            x,y,z=kit.mesh.vertices[j]
            y-=2.91
            kit.mesh.vertices[j]=(x,y*cos(.379)-z*sin(.379),y*sin(.379)+z*cos(.379))
        tag(start,-2)
    # Winged lightning rods at the foot of the globe.
    with place(17.92,0,7.78,-.38):
        for side in (-1,1):
            for i in range(3):
                x=side*(3.52+i*.71)
                h=3.28-.86*i
                post(x,0,[(h-.1,.21),(h+.12,.23),(h+.97,.052)],'Gold',7)
                jewel(x,0,h+.985,.154,'Signal')


def build(model):
    kit.reset_scene()
    kit.mesh=kit.Sculpture()
    kit.colors={}
    for name,color in paint.items():
        life.towns.pigment(name,color)
    motion.clear()
    model()
    name='canopy-'+model.__name__
    obj=kit.mesh.object(name)
    kit.finish_surface(obj,reach=.44)
    data=obj.data
    tint=data.color_attributes['Baked cavity']
    finish=data.uv_layers.active
    finish.name='Roughness and metalness'
    control=data.uv_layers.new(name='Glow and motion')
    surface=kit.paint('Canopy',(1,1,1),.124,.58)
    data.materials.append(surface)
    for poly in data.polygons:
        if poly.area<1e-8:raise ValueError(f'{name}: collapsed face {poly.index}')
        src=data.materials[poly.material_index]
        glow=lights.get(src.name,0)
        rough,metal=life.finish(model,src.name)
        if src.name in ('Brass','Bronze','Patina'):rough,metal=.35,.52
        if src.name in ('Maple','Tar'):rough,metal=.72,.03
        for j in poly.loop_indices:
            value=motion.get(data.loops[j].vertex_index,0)
            shade=1 if glow else tint.data[j].color[0]
            tint.data[j].color=(*(shade*c for c in src.diffuse_color[:3]),1)
            finish.data[j].uv=(.76,1) if value>0 else (rough,1-metal)
            control.data[j].uv=(glow,1-value)
        poly.material_index=data.materials.find(surface.name)
    data.calc_loop_triangles()
    total=len(data.loop_triangles)
    if total>4800:raise ValueError(f'{name} has {total} triangles')
    print(f'CANOPY {name} {total} triangles',flush=True)
    folder=kit.MODELS/'scenery'
    life.export(name,[obj],folder)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)


if __name__=='__main__':
    regions={f.__name__:f for f in (japan,greece,rome,nordic,cyber,steam,springs,ink)}
    for region in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or regions:
        build(regions[region])
