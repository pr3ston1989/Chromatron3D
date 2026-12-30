"""Animated local actors. Pivots are in model space, navigation in court-life.js.
Run blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-life.py
"""
from importlib import import_module
from math import sin, cos, pi, tau
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
kit=import_module('heritage-courts')
towns=import_module('fantasy-courts')
from tools.style import export

place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
plate,ring=towns.plate,towns.ring
palette={
    'Gold':'ffb641','Iron':'28354b','Scarlet':'bf2326','Copper':'b4642a',
    'Soot':'191126','Pearl':'fff1c8','Wood':'7c4029','Aqua':'229a93',
    'Plum':'762e54','Cobalt':'225ec7','Dawn':'ef7b43','Glass':'239ac6',
    'Pink':'ff4785','Wing':'42404d','Sky':'7be4ff','Sage':'488146',
    'Leather':'bb713c','Lead':'526680','Cloud':'fffaff'
}


def panel(points,mat,thickness=.031):
    kit.mesh.loft([[(x,y,z+h) for x,y,z in points] for h in (0,thickness)],kit.colors[mat])


def profile(rows,mat,n=12,bands=None):
    """Successive cross sections along the local X axis."""
    kit.mesh.loft([[(x,ry*cos(i*tau/n),z+rz*sin(i*tau/n)) for i in range(n)]
                   for x,z,ry,rz in rows],kit.colors[mat],
                  [kit.colors[c] for c in bands] if bands else None)


def egg(x,y,z,a,b,h,mat):
    kit.mesh.lathe([(x,y,z+h*sin(i*.36),a*cos(i*.36),b*cos(i*.36))
                    for i in range(-4,5)],kit.colors[mat],12)


def pennant():
    # Ridge pole. Two ropes converge at the axis of the fish's open mouth.
    post(0,0,[(-.13,.14),(.37,.14),(.48,.08),(5.23,.049)],'Wood')
    post(0,0,[(4.94,.118),(5.18,.24),(5.37,.151),(5.49,.051)],'Gold')
    for h in (2.47,4.62):
        post(0,0,[(h-.1,.104),(h+.12,.104)],'Copper',8)


def carp():
    for side in (-1,1):
        pole([(0,0,0),(.46,0,.37*side)],.018,'Pearl',5)
    profile([(.42,0,.33,.41),(.49,0,.35,.44),(.82,0,.37,.45),(1.2,0,.35,.46),
             (1.39,0,.31,.42),(1.67,0,.273,.382),(2.28,0,.19,.28),(2.44,0,.141,.201)],
            'Soot',16,['Gold','Scarlet','Scarlet','Pearl','Scarlet','Dawn','Scarlet'])
    for side in (-1,1):
        for y,r,m in ((.33,.16,'Soot'),(.364,.128,'Cloud'),(.391,.071,'Soot')):
            pole([(.82,y*side,.06),(.82,(y+.04)*side,.06)],r,m,12)
        for i in range(4):
            x=1.42+.221*i
            for z in (-.127,.084):
                dx=(.306-.039*i)*side
                pole([(x,dx,z-.074),(x+.09,dx,z),(x,dx,z+.074)],.026,'Pearl',5)
        kit.mesh.loft([[(2.29,y,.05*side),(2.41,y,.21*side),(3.25,y,.55*side),
                        (3.03,y,.09*side),(2.88,y,0)] for y in (-.069,.069)],kit.colors['Scarlet'])
    profile([(2.31,0,.21,.261),(2.46,0,.201,.24)],'Gold')


def trireme():
    for j in range(4):
        path=[]
        for i in range(-9,10):
            t=i/9
            y=(.6+j*.11)*(1-.96*t*t)
            z=.18*j+.71*t**4
            path.append([(3.2*t,-y,z-.11),(3.2*t,-y-.11,z+.13),
                         (3.2*t,y+.11,z+.13),(3.2*t,y,z-.11)])
        kit.mesh.loft(path,kit.colors[('Iron','Wood','Cobalt','Copper')[j]])
    pole([(-3.16,0,1.31),(-3.43,0,1.98),(-3.24,0,2.38),(-2.87,0,2.51),
          (-2.77,0,2.19),(-3.03,0,2.09)],.093,'Gold')
    pole([(2.47,0,.71),(3.44,0,1.09),(3.86,0,1.05)],.127,'Gold')
    for side in (-1,1):
        for i in range(-4,5):
            x=i*.49
            y=(1-.96*(x/3.2)**2)*side
            pole([(x,y,.61),(x-.48,y*1.3,-.03)],.042,'Pearl',5)
            pole([(x,y,.66),(x,y+.07*side,.66)],.23,'Gold',9)
            pole([(x,y+.07*side,.66),(x,y+.1*side,.66)],.161,'Cobalt',8)
        pole([(side*2.88,0,1.18),(0,0,4.93)],.029,'Wood',5)
    post(0,0,[(.5,.116),(5.29,.072)],'Wood')
    pole([(-2.41,0,4.81),(2.4,0,4.81)],.085,'Gold')
    def edge(t):
        return [(t*(1+.051*sin(pi*i/9)),-.77*sin(pi*i/10),4.77-.352*i+.042*t*t*i/9)
                for i in range(10)]
    for i in range(11):
        kit.ribbon(edge((i-5.5)*.394),edge((i-4.5)*.394),
                   'Cobalt' if i in (0,2,8,10) else 'Pearl')
    for side in (-1,1):
        ring(0,side*.065-.66,3.16,.65,.089,'Gold',16)
    for i in range(12):
        a=tau*i/12
        pole([(.71*cos(a),-.81,3.16+.71*sin(a)),(.96*cos(a),-.81,3.16+.96*sin(a))],.034,'Gold',5)


def market():
    # Ceramic workshop built around a fluted timber stall.
    plate(0,0,0,3.34,2.27,.17,.12,'Wood')
    for s in (-1,1):
        for t in (-1,1):
            post(s*1.44,t*.93,[(.13,.092),(2.61,.086),(2.76,.134),(2.95,.052)],'Gold',8)
        pole([(s*1.44,-.93,2.62),(s*1.44,0,3.26),(s*1.44,.93,2.62)],.077,'Wood')
    for i in range(9):
        x=(i-4)*.37
        m='Scarlet' if i%2==0 else 'Pearl'
        for side in (-1,1):
            kit.mesh.loft([[(x-.186,y*side,h),(x+.186,y*side,h),
                            (x+.186,y*side,h+.08),(x-.186,y*side,h+.08)]
                           for y,h in ((0,3.25),(.54,2.84),(1.21,2.57))],kit.colors[m])
            kit.mesh.loft([[(x-.186,y,2.64),(x+.186,y,2.64),(x+.186,y,2.36),
                            (x,y,2.251),(x-.186,y,2.36)] for y in (1.2*side,1.24*side)],kit.colors[m])
    box(0,-.22,.14,2.67,1.4,.74,'Copper',.07)
    for i in range(5):
        with place(.48*(i-2),-.53,.88,i*.51,.43+.14*(i%2)):
            kit.post(0,0,[(0,.22),(.2,.26),(.64,.42),(.91,.42),(1.24,.18),(1.46,.221)],'Pearl',10)
            kit.post(0,0,[(.61,.431),(.94,.429)],'Aqua' if i%2 else 'Scarlet',10)


def banner():
    pole([(0,0,0),(0,0,1.04)],.041,'Gold')
    kit.mesh.loft([[(0,y,.31),(1.44,y,.69),(0,y,1.03)] for y in (-.033,.033)],kit.colors['Scarlet'])
    pole([(0,0,1.03),(1.44,0,.69)],.019,'Gold',5)


def eagle():
    profile([(-1.06,0,.096,.041),(-.52,0,.162,.179),(.12,0,.286,.274),(.58,.04,.16,.19),
             (.73,.12,.19,.2),(.96,.126,.159,.124),(1.21,.06,.025,.048)],'Wing',12,
             ['Soot','Wing','Wing','Pearl','Cloud','Gold'])
    for s in (-1,1):
        pole([(.85,s*.101,.179),(.85,s*.187,.177)],.043,'Soot',7)
    for i in range(-3,4):
        panel([(-.6,.039*i,0),(-1.32,.161*i-.11,.14),(-1.37,.161*i+.107,.14)],'Pearl')


def feather():
    panel([(.36,0,0),(.49,.81,.21),(.31,1.29,.28),(-.22,1.62,.21),
           (-.54,.95,.14),(-.51,.44,.071),(-.34,0,0)],'Wing',.081)
    for i in range(8):
        x=.39-i*.127
        y=1.19-.043*i
        panel([(x,y,.26),(x-.085-.036*i,1.81+.16*sin(.62*i),.071),
               (x-.163-.041*i,1.87+.164*sin(.62*i),.078),(x-.19,y,.21)],'Soot')
    for i in range(6):
        x=.31-.109*i
        panel([(x,.14,.096),(x+.05,.74,.302),(x-.091,1.21,.36),(x-.137,.63,.24)],
              'Copper' if i%3==0 else 'Leather')


def taxi():
    profile([(-2.2,.09,.43,.14),(-1.6,.11,.73,.38),(.65,0,.71,.42),
             (1.72,.035,.61,.279),(2.19,.1,.33,.18)],'Iron',10,['Cobalt','Iron','Plum','Pink'])
    profile([(-1.19,.36,.51,.069),(-.73,.54,.572,.367),(.21,.57,.53,.31),
             (.91,.35,.476,.095)],'Glass',10,['Iron','Glass','Sky'])
    for s in (-1,1):
        for x in (-1.47,1.22):
            y=.776*s
            post(x,y,[(-.3,.28),(-.218,.391),(.11,.391),(.27,.341)],'Iron',12)
            post(x,y,[(-.16,.41),(-.076,.41)],'Sky',12)
            post(x,y,[(.27,.293),(.31,.259)],'Pink',12)
            post(x,y,[(.31,.176),(.33,.145)],'Iron',12)
        pole([(-2.343,s*.37,.56),(-1.42,s*.641,.23),(.86,s*.727,.18),(1.83,s*.51,.21)],.058,'Sky')
        pole([(-2.02,.37*s,.11),(-2.37,.37*s,.11)],.18,'Pink',8)
    box(0,0,.874,.46,.54,.143,'Pink',.04)


def gondola():
    profile([(-1.53,.1,.27,.15),(-1.04,.17,.51,.41),(.95,.18,.51,.41),(1.3,.28,.34,.23)],
            'Wood',10,['Copper','Aqua','Gold'])
    plate(0,0,.52,2.57,.96,.46,.18,'Iron')
    plate(0,0,.98,2.66,1.16,.111,.16,'Gold')
    for s in (-1,1):
        for j in range(5):
            box(j*.48-.96,.48*s,.623,.29,.047,.259,'Pearl',.028)
        for x in (-1.02,1.02):
            pole([(x,.426*s,1.03),(x*1.68,.74*s,2.38)],.046,'Copper')
    rows=[(-3.41,2.98,.12,.12),(-2.86,2.98,.8,.831),(-1.33,2.98,1.28,1.33),
          (1.23,2.98,1.31,1.38),(2.59,2.98,1,1.047),(3.33,2.98,.55,.57),(3.51,2.98,.092,.092)]
    profile(rows,'Pearl',24,['Copper','Leather','Pearl','Leather','Pearl','Gold'])
    for i in range(12):
        a=tau*i/12
        pole([(x,y*cos(a),z+h*sin(a)) for x,z,y,h in rows],.046,'Gold',5)
    for x,z,y,h in rows[1:-1]:
        pole([(x,y*cos(tau*j/24),z+h*sin(tau*j/24)) for j in range(25)],.065,'Aqua',6)
    for s in (-1,1):
        panel([(-3.28,0,2.89),(-3.57,2.03*s,2.89),(-2.55,1.86*s,2.89),(-1.91,0,2.89)],'Aqua',.126)
    pole([(-3.28,0,2.98),(-3.91,0,2.98)],.17,'Wood')
    pole([(-1.33,0,.18),(-2.01,0,.18)],.17,'Gold')


def fan():
    for i in range(4):
        a=tau*i/4
        points=[(.06,-.071),(.62,-.159),(.786,.011),(.62,.094),(.06,.076)]
        kit.mesh.loft([[(x,u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)) for u,v in points]
                       for x in (-.042,.042)],kit.colors['Copper'])
    pole([(-.17,0,0),(.087,0,0)],.124,'Gold',10)


def balloon():
    post(0,0,[(0,.32),(.64,.49),(.7,.54)],'Leather',12)
    for h in (.18,.44,.69):
        post(0,0,[(h,.391+h*.211),(h+.051,.419+h*.208)],'Wood',12)
    post(0,0,[(1.36,.41),(1.68,.6)],'Gold')
    for i in range(12):
        a=tau*i/12
        if i%2==0:
            pole([(.46*cos(a),.46*sin(a),.58),(.51*cos(a),.51*sin(a),1.75)],.032,'Wood',5)
        rows=[(1.61,.53),(2.23,1.12),(2.95,1.52),(3.68,1.63),(4.34,1.4),(4.93,.89),(5.19,.129)]
        kit.mesh.loft([[(r*cos(a+t),r*sin(a+t),z) for r,t in
                       ((.85*r,-.238),(r,-.262),(r*1.052,0),(r,.262),(.85*r,.238))]
                       for z,r in rows],kit.colors['Pearl' if i%2 else 'Dawn' if i%4==0 else 'Pink'])
        if i%2==0:
            egg(1.61*cos(a),1.61*sin(a),3.49,.139,.139,.14,'Gold')
    post(0,0,[(5.16,.24),(5.27,.207)],'Cobalt')


def helicopter():
    profile([(-3.07,.54,.064,.073),(-.71,.16,.28,.34),(-.41,.03,.81,.79),(.62,0,.846,.852),
             (1.29,-.019,.65,.669),(1.72,-.13,.259,.26)],'Scarlet',12,
             ['Cobalt','Pearl','Scarlet','Iron','Glass'])
    pole([(-3.04,0,.42),(-3.27,0,1.37)],.18,'Gold')
    pole([(-3.08,-.28,.61),(-3.08,.24,.61)],.097,'Soot')
    for s in (-1,1):
        for x in (-.56,.74):
            pole([(x,.32*s,-.41),(x,.57*s,-1.03)],.065,'Soot')
        pole([(-1.19,.57*s,-.99),(1.18,.57*s,-.99),(1.49,.57*s,-.81)],.076,'Gold')
        pole([(1.45,.49*s,.21),(.66,.65*s,.54),(-.16,.85*s,.53)],.05,'Pearl')
        pole([(.098,.66*s,.08),(.098,.87*s,.08)],.319,'Soot',10)
        pole([(.098,.87*s,.08),(.098,.91*s,.08)],.25,'Gold',10)
    plate(-.19,0,.66,1.37,.92,.29,.18,'Soot')
    post(0,0,[(.92,.1),(1.33,.092)],'Gold',8)


def rotor():
    for s in (-1,1):
        panel([(.08*s,.08*s,0),(2.91*s,.07*s,0),(2.83*s,-.19*s,0),(.08*s,-.108*s,0)],'Soot',.074)
        box(s*2.61,-.04,0,.27,.23,.087,'Pearl')
    post(0,0,[(-.13,.23),(.083,.267),(.22,.094)],'Scarlet',10)


def actors():
    kit.reset_scene()
    kit.colors={}
    for name,color in palette.items():
        towns.pigment(name,color)
    surface=kit.paint('Enamel',(1,1,1),.115,.49)
    bulb=kit.paint('Guidance',(1,1,1),.004,.34,.83)
    parts=[]
    total=0
    for model in (pennant,carp,trireme,market,banner,eagle,feather,taxi,
                  gondola,fan,balloon,helicopter,rotor):
        kit.mesh=kit.Sculpture()
        model()
        obj=kit.mesh.object(model.__name__)
        kit.finish_surface(obj,reach=.38)
        data=obj.data
        channel=data.color_attributes['Baked cavity']
        data.materials.append(surface)
        data.materials.append(bulb)
        for poly in data.polygons:
            if poly.area<1e-8:
                raise ValueError(f'{obj.name}: collapsed face {poly.index}')
            src=data.materials[poly.material_index]
            lit=model==taxi and src.name in ('Sky','Pink')
            for j in poly.loop_indices:
                scale=channel.data[j].color[0]
                channel.data[j].color=(*(scale*c for c in src.diffuse_color[:3]),1)
            poly.material_index=data.materials.find((bulb if lit else surface).name)
        data.calc_loop_triangles()
        total+=len(data.loop_triangles)
        parts.append(obj)
        print(f'ANCHOR {obj.name} {len(data.loop_triangles)}')
    if total>25000:
        raise ValueError(f'actor collection too large: {total}')
    folder=kit.MODELS/'scenery'
    export('court-life',parts,folder)
    for i,part in enumerate(parts):
        part.location.x=9*(i%4)
        part.location.y=7*(i//4)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'court-life.blend'),compress=True)
    print(f'ASSET court-life: {total} triangles')


if __name__=='__main__':
    actors()
