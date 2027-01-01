"""Spring Isles. A canal garden looked after by two lotus tortoises.
Local +Z is up. The platform and cloud routes are entirely beyond the quays.
"""
from math import cos, sin, tau, pi
from contextlib import contextmanager


def palette(town):
    town.pigment('Enamel green','00b562',.16,.25)
    town.pigment('Lime lip','85ed45',.14,.28)
    town.pigment('Malachite','006c52',.14,.31)
    town.pigment('Glaze','1065ac',.28,.27)
    town.pigment('Seafoam','28ceb7',.02,.52)
    town.pigment('Coral','ff543e',0,.47)
    town.pigment('Butter','ffe599',0,.56)
    town.pigment('Pollen','fff6db',0,.45,.17)
    town.pigment('Grape','8d45de',.08,.38)
    town.pigment('Azure ice','6eefff',.27,.19,.46)
    town.pigment('Sugar','fffdfa',0,.93,.4)
    town.pigment('Prism','ffffff',.08,.26,.45)


@contextmanager
def moving(kit,part,*names):
    saved=kit.colors.copy()
    for name in names:
        key='Moving '+part+' '+name
        if key not in kit.colors:
            mat=kit.colors[name].copy()
            mat.name=key
            kit.colors[key]=mat
        kit.colors[name]=kit.colors[key]
    yield
    kit.colors.update(saved)


def oval(kit,x,y,z,w,d,h,mat,n=9):
    kit.mesh.lathe([(x,y,z+h*sin(a),w*cos(a),d*cos(a))
                    for a in (-1.36,-.61,.14,.83,1.39)],kit.colors[mat],n)


def tube(kit,x,y,z,r,h):
    """Turned enamel mouth with a deep, open bore, glints and a bolted collar."""
    with kit.place(x,y,z,0,r):
        top=h/r
        kit.post(0,0,[(-.33,.96),(.14,1.04),(.38,.93),(.43,.88),
                      (top-.72,.88),(top-.64,.93)],'Enamel green',18)
        for t in (.23,top-.81):
            kit.post(0,0,[(t,.965),(t+.115,.964)],'Malachite',18)
        for i in range(8):
            with kit.place(0,0,0,i*tau/8):
                kit.box(0,-.974,.15,.13,.073,.13,'Gold',.025)
        # Revolve an annulus, including the dark internal return.
        rows=[(.69,-.88),(.7,-.11),(.73,0),(1.05,0),(1.12,-.073),
              (1.12,-.62),(1.06,-.7),(.72,-.7)]
        colors=['Malachite','Lime lip','Enamel green','Lime lip',
                'Enamel green','Malachite','Enamel green','Malachite']
        for i,(width,dz) in enumerate(rows):
            j=(i+1)%len(rows)
            b,t=rows[j]
            for a in range(18):
                p,q=tau*a/18,tau*(a+1)/18
                start=len(kit.mesh.vertices)
                for radius,z1,angle in ((width,dz,p),(b,t,p),(b,t,q),(width,dz,q)):
                    kit.mesh.vertices.append((radius*cos(angle),radius*sin(angle),top+z1))
                kit.mesh.face(tuple(range(start,start+4)),kit.colors[colors[i]])
        kit.post(0,0,[(top-1,.71),(top-.85,.714)],'Shadow',16)


def cap(kit,x,y,z,r,hue):
    """Fluted parasol with an apricot underside and raised irregular freckles."""
    with kit.place(x,y,z,0,r):
        kit.mesh.lathe([(0,0,-.14,.56,.58),(0,0,.33,.51,.5),(.1,.04,.94,.33,.32),
                        (.13,0,1.38,.56,.53)],kit.colors['Butter'],10)
        kit.post(.09,0,[(1.11,.48),(1.31,1.11),(1.42,1.21)],'Pollen',14)
        kit.post(.09,0,[(1.38,1.24),(1.56,1.28),(1.99,1.03),(2.28,.63),
                       (2.38,.31)],hue,14)
        for j in range(7):
            a=tau*j/7
            t=.2+.061*cos(a*3.1)
            oval(kit,.09+.873*cos(a),.873*sin(a),2.114,t,t,.116,'Pollen',6)
        oval(kit,.12,0,2.369,.24,.21,.069,'Pollen',7)


def keeper(kit,baby=False):
    """A four-footed pond animal with a glazed petal shell and a luminous lotus."""
    # The long axis is Y. The animal faces the water at -Y.
    for s in (-1,1):
        for j in (-1,1):
            x=s*1.12
            y=j*1.18
            kit.mesh.lathe([(x,y,-.04,.47,.49),(x,y,.27,.54,.56),
                            (x*.89,y*.92,1.11,.39,.45)],kit.colors['Seafoam'],9)
            for toe in (-1,0,1):
                oval(kit,x+toe*.24,y-.39+.08*abs(toe),.137,.128,.19,.142,'Butter',6)
    oval(kit,0,.06,.96,1.72,2.03,.56,'Butter')
    kit.mesh.lathe([(0,0,1,1.64,1.94),(0,0,1.27,1.99,2.23),
                    (0,0,1.48,1.94,2.16),(0,0,2.39,1.51,1.59),
                    (0,0,2.88,.75,.81)],kit.colors['Glaze'],14,
                    bands=[kit.colors[n] for n in ('Glaze','Gold','Glaze','Glaze')])
    for i in range(10):
        a=i*tau/10
        with kit.place(0,0,0,a):
            # Overlapping scales are tapered towards the crown.
            rings=[[(u,v+d,z) for u,v in ((-w,0),(0,-.22),(w,0),(0,.31))]
                   for z,d,w in ((1.43,1.84,.46),(1.76,1.88,.55),(2.36,1.49,.41),(2.77,.84,.098))]
            kit.mesh.loft(rings,kit.colors['Seafoam' if i%2 else 'Grape'])
            oval(kit,0,2.05,1.85,.14,.115,.15,'Butter',6)
    for i in range(7):
        with kit.place(0,0,0,i*tau/7):
            kit.mesh.lathe([(0,.18,2.68,.17,.26),(0,.49,2.99,.29,.45),
                            (0,.87,3.54,.034,.074)],kit.colors['Coral' if baby else 'Grape'],6)
    kit.post(0,0,[(2.82,.31),(3.36,.53),(3.98,.039)],'Azure ice',7)
    oval(kit,0,-1.89,1.29,.75,.89,.73,'Seafoam')
    with moving(kit,'Bud' if baby else 'Keeper','Seafoam','Butter','Shadow','Pollen','Coral'):
        oval(kit,0,-2.62,1.79,1.09,1.04,1.054,'Seafoam',13)
        oval(kit,0,-3.15,1.49,.87,.71,.56,'Butter',11)
        for s in (-1,1):
            oval(kit,s*.511,-3.38,2.02,.231,.17,.327,'Shadow',9)
            oval(kit,s*.511+.04,-3.519,2.144,.093,.079,.112,'Pollen',7)
            oval(kit,s*.826,-3.16,1.66,.196,.153,.108,'Coral',7)
            oval(kit,s*.132,-3.815,1.64,.045,.047,.061,'Shadow',6)
        kit.pole([(-.32,-3.787,1.42),(-.17,-3.835,1.344),(0,-3.85,1.327),
                  (.17,-3.835,1.344),(.32,-3.787,1.42)],.025,'Shadow',5)


def landing(kit,k):
    if k==1:
        # A scalloped entrance to the garden. The keeper stands on the
        # inner side. The arch is carried by two glazed candy columns.
        with kit.place(0,2.43,0,.11):
            for s in (-1,1):
                kit.post(s*3.13,0,[(0,.728),(.32,.731),(.47,.531),(3.89,.434),(4.24,.57)],'Glaze',10)
                for i in range(6):
                    h=.64+.54*i
                    kit.post(s*3.13,0,[(h,.553-i*.013),(h+.191,.532-i*.013)],'Butter' if i%2 else 'Coral',10)
            for j in range(13):
                def course(a):
                    return [(r*cos(a),d,4.16+r*sin(a)) for r,d in
                            ((2.59,-.41),(3.47,-.41),(3.61,0),(3.47,.41),(2.59,.41))]
                kit.mesh.loft([course(pi*j/13),course(pi*(j+1)/13)],
                              kit.colors[('Coral','Butter','Seafoam','Azure ice','Grape')[j%5]])
                if j%2==0:
                    a=(j+.5)*pi/13
                    oval(kit,3.09*cos(a),-.436,4.16+3.09*sin(a),.24,.175,.24,'Pollen',7)
            cloud(kit,0,0,6.94,.701)
            star(kit,0,-.52,7.97,1.34)
        with kit.place(0,.15,0,.38-pi/2,1.27):
            keeper(kit)
        tube(kit,-4.73,.27,0,1.12,3.54)
        cap(kit,4.42,.51,0,1.16,'Coral')
        cap(kit,3.07,-.98,0,.62,'Grape')
    else:
        with kit.place(.16,-.68,0,2.79,.81):
            keeper(kit,True)
        tube(kit,-3.93,-.62,0,1.38,3.16)
        cap(kit,4.14,.89,0,1.28,'Grape')
        cap(kit,3.42,-.93,0,.78,'Coral')


def islet(kit,k):
    if k in (0,1):
        tube(kit,14.55,15.59,7.76,1.69,3.98 if k==1 else 3.37)
        cap(kit,16.31,14.09,7.72,.76,'Grape')
    else:
        cap(kit,14.49,15.62,7.73,1.54,'Coral')
        cap(kit,16.25,14.02,7.73,.78,'Grape')


def star(kit,x,y,z,r):
    """Six-pointed, pitched jewel. Each ridge carries one spectral colour."""
    with kit.place(x,y,z,.27,r):
        rings=[]
        for scale,depth in ((.73,.29),(1,.08),(1,-.08),(.81,-.22),(.26,-.45)):
            ring=[]
            for j in range(12):
                a=tau*j/12
                u=scale*(1 if j%2==0 else .53)
                ring.append((u*sin(a),depth+.38*u*cos(a),u*cos(a)))
            rings.append(ring)
        kit.mesh.loft(rings,kit.colors['Prism'])


def cloud(kit,x,y,z,size):
    with kit.place(x,y,z,0,size):
        for u,v,t,w,d,h in [(-1.68,0,.54,1.15,1.11,.86),(-.34,.24,.97,1.39,1.31,1.49),
                           (1.12,.02,.69,1.19,1.22,1.11),(2.09,0,.35,.92,.89,.66),
                           (.26,-.61,.49,1.64,1.03,.88)]:
            oval(kit,u,v,t,w,d,h,'Sugar',8)


def sky_route(kit,town):
    # All lifts lie outboard of the puzzle even at the crest of their arc.
    for i,(x,y,z,yaw) in enumerate([(-10.14,18.75,11.3,.24),(-5.84,20.78,13.69,-.11),
                                   (8.81,18.45,12.41,-.26),(20.52,7.93,11.1,-.38),
                                   (18.35,-8.77,10.48,.21),(-19.42,-8.21,10.61,.41)]):
        with moving(kit,'Lift'+str(i),'Cedar','Gold','Leaves','Moss','Prism'):
            with kit.place(x,y,z,yaw):
                town.plate(0,0,0,3.68,2.42,.71,.42,'Cedar')
                for j in range(5):
                    kit.box(j*.61-1.22,-1.204,.17,.42,.09,.38,'Gold',.051)
                town.plate(0,0,.63,3.91,2.59,.34,.52,'Moss')
                town.plate(0,0,.94,3.78,2.49,.11,.41,'Leaves')
                if i!=1:
                    star(kit,0,0,2.64,1.21)
    for i,p in enumerate([(-17,23,13.81,1.43),(12.47,23.93,14.13,1.32),
                  (-23.11,5.77,12.29,1.18),(23.16,-5.71,13.21,1.02),
                  (5.66,28.82,15.87,1.35),(-7,29.3,17.39,1.18)]):
        with moving(kit,'Cloud'+str(i),'Sugar'):
            cloud(kit,*p)


def dye(obj,kit):
    """Bake the enamel and the spectrum into corner colour, sharing one draw per moving part."""
    from colorsys import hsv_to_rgb
    from math import atan2
    mesh=obj.data
    colors=mesh.color_attributes['Baked cavity'].data
    groups={}
    for i,mat in enumerate(list(mesh.materials)):
        if not mat.name.startswith(('Moving Lift','Moving Keeper ','Moving Bud ')):
            continue
        label=mat.name.rsplit(' ',1)[0]
        if mat.name.endswith(' Prism'):
            ids=[v for poly in mesh.polygons if poly.material_index==i for v in poly.loop_indices]
            points=[mesh.vertices[mesh.loops[j].vertex_index].co for j in ids]
            mid=(min(p.z for p in points)+max(p.z for p in points))*.5
            cx=(min(p.x for p in points)+max(p.x for p in points))*.5
            for j,p in zip(ids,points):
                hue=(.13+atan2(p.x-cx,p.z-mid)/tau)%1
                sat=.58 if (p.x-cx)**2+(p.z-mid)**2<.24 else .996
                colors[j].color=(*(c**1.8 for c in hsv_to_rgb(hue,sat,.94)),1)
            continue
        if label not in groups:
            groups[label]=len(mesh.materials)
            mesh.materials.append(kit.paint(label+' Glaze',(1,1,1),.01,.5))
        rgb=mat.diffuse_color
        for poly in mesh.polygons:
            if poly.material_index!=i:
                continue
            for j in poly.loop_indices:
                light=colors[j].color[0]
                colors[j].color=(light*rgb[0],light*rgb[1],light*rgb[2],1)
            poly.material_index=groups[label]
