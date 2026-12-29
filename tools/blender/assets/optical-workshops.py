"""One side of each table and its interchangeable optical fittings, in metres."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.blender.receiver_cuts import jewel
from tools.style import export, make_material

# Enamel, edge metal, ceramic or stone, illuminated inlay.
paints = {
    'kepler': ('162a46','87a6cd','d7edff','79dcff'),
    'garden': ('155353','e19440','ffe3a2','ffc35e'),
    'grotto': ('352356','ad84d4','dbbaff','ce74ff'),
    'polar': ('183467','de5619','e9faff','8aefff'),
    'forge': ('2c2433','b4552c','ffb565','ff610e'),
    'abyss': ('06364b','be7841','73ded0','38ffe1'),
    'sanctuary': ('18364c','dd8e4a','fff0cd','ffcf99'),
}


def cap(m,x,y,h,w,d,t,body,face):
    b=min(w*.38,d*.38,t*.42)
    c=min(w,d)*.58
    plate(m,[(w,d,c,h),(w,d,c,h+t-b),(w-b,d-b,c*.78,h+t)],body,[body,face],(x,y))


def arc(m,cx,cy,r,w,z,t,a,b,n,body,edge):
    # Closed, bevelled segment. One open gap between successive segments.
    e=min(t*.45,w*.6)
    rings=[[(cx+u*cos(v),cy+u*sin(v),h) for u,h in
            [(r-w,z),(r+w,z),(r+w,z+t-e),(r+w-e,z+t),(r-w+e,z+t),(r-w,z+t-e)]]
           for v in (a+(b-a)*i/n for i in range(n+1))]
    m.loft(rings,body)
    if edge not in m.palette:
        m.palette.append(edge)
    for i in range(n):
        m.finishes[-1-6*(i+1)+3]=m.palette.index(edge)


def socket(m,a,profile,body,bands):
    # Radial tapered sections, with chamfered shoulders.
    m.loft([[((r+x)*cos(a)-y*sin(a),(r+x)*sin(a)+y*cos(a),z)
             for x,y in [(-d,-w),(d*.42,-w),(d,-w*.52),(d,w*.52),(d*.42,w),(-d,w)]]
            for z,r,w,d in profile],body,bands)


def bench(key):
    m=Sculpture()
    # The field rail sits at 9.75. Everything here mounts outside its glass.
    station=key=='kepler'
    y=9.977 if station else 10.245
    w=.106 if station else .244
    corner=9.55 if station else 9.35
    cap(m,0,y,-.132,corner+.055,w,.17,body,metal)
    cap(m,0,y,.031,corner,w*.69,.031,body,body)
    # Each side carries its clockwise elbow. Match both adjacent rails
    # without extending into the corner cell or crossing the glass.
    radius=y-corner
    steps=3 if key in ('grotto','forge','kepler') else 6
    arc(m,corner,corner,radius,w+.016,-.24,.325,-.042,pi/2+.042,steps,body,metal)
    arc(m,corner,corner,radius,w*.58,.078,.043,.074,pi/2-.074,steps,metal,body)
    stud=corner+radius*cos(pi/4)
    m.lathe([(stud,stud,.08,w*.59,w*.59),(stud,stud,.135,w*.52,w*.52),
             (stud,stud,.154,w*.32,w*.32)],metal,6,bands=[metal,ceramic])
    for s in (-1,1):
        cap(m,4.72*s,y,.056,4.22,w*.18,.023,metal,ceramic)
    if station:
        # Keep the original open truss and amber running lights visible.
        for x in (-7.8,-3.9,0,3.9,7.8):
            cap(m,x,y,.048,.52,.139,.067,body,ceramic)
            cap(m,x,y,.109,.33,.063,.029,metal,lamp)
        return m
    # Folded skirt and recessed reveal, anchored into the existing casting.
    cap(m,0,10.48,-.48,9.08,.089,.37,body,body)
    cap(m,0,10.54,-.46,8.94,.054,.064,metal,metal)
    for x in (-6.5,0,6.5):
        if key in ('garden','sanctuary'):
            # Sun fans on the waterworks. The observatory uses a finely
            # graduated brass quadrant instead of leaves.
            cap(m,x,y,-.07,1.14,.281,.16,body,metal)
            cap(m,x,y,.08,.97,.233,.035,body,body)
            for s in (-1,1):
                if key=='garden':
                    for sign in (-1,1):
                        m.blade([(x+s*.21,y,.129,.026,.008),
                                 (x+s*.50,y+.093*sign,.14,.088,.055),
                                 (x+s*.89,y+.123*sign,.132,.011,.007)],metal,ceramic)
                else:
                    for j in range(5):
                        cap(m,x+s*(.36+j*.13),y,.11,.027,.154 if j%2==0 else .084,.028,metal,ceramic)
            m.lathe([(x,y,.11,.258,.258),(x,y,.165,.21,.21),(x,y,.187,.134,.134)],
                    metal,12,bands=[ceramic,lamp])
            for s in (-1,1):
                m.blade([(x,10.18,-1.05,.02,.02),(x+s*.19,10.49,-.62,.11,.05),
                         (x+s*.78,10.49,-.19,.028,.03)],metal,body)
        elif key=='grotto':
            # Rose-cut amethysts set flush in a stepped silver bezel.
            for j in range(-2,3):
                u=x+j*.466
                r=.33-.053*abs(j)
                m.lathe([(u,y,-.11,r,.225),(u,y,.092,r,.23),(u,y,.132,r*.82,.188),
                         (u,y,.194,r*.43,.089)],body,4,bands=[metal,ceramic,lamp if j==0 else metal])
                m.loft([[(u+dx,v,z) for dx,z in [(-r,-.22),(0,-.96+.19*abs(j)),(r,-.22),(0,-.086)]]
                        for v in (10.35,10.61)],body,[metal])
        elif key=='abyss':
            # Pressure hatches with double retaining rings and light ports.
            for s in (-1,1):
                m.cable([(x+s*.28,10.36,.018,.058),(x+s*.61,10.46,.048,.062),
                         (x+s*.83,10.62,-.21,.062),(x+s*.93,10.58,-.58,.058),
                         (x+s*.93,10.22,-.81,.062)],metal,7)
            m.lathe([(x,y,-.13,.37,.31),(x,y,.083,.32,.3),(x,y,.127,.252,.237),
                     (x,y,.131,.192,.192),(x,y,.165,.132,.132)],body,12,bands=[body,metal,body,lamp])
            for j in (-1,0,1):
                cap(m,x+j*.186,10.58,-.354,.051,.041,.19,metal,lamp)
        else:
            # Warm ceramic heater blocks in the ice, slotted furnace
            # hoods with orange light behind the louvres in the forge.
            hot=key=='forge'
            cap(m,x,10.416,-.766,1.14,.248,.835,body,metal if hot else ceramic)
            cap(m,x,10.65,-.588,.92,.061,.356,body,lamp)
            cap(m,x,10.376,.051,.944,.176,.057,body,body)
            for j in range(-3,4):
                if hot:
                    m.cable([(x+j*.25-.08,10.71,-.654,.072),(x+j*.25+.084,10.71,-.157,.072),
                             (x+j*.25+.084,10.51,.121,.073),(x+j*.25+.084,10.168,.121,.069)],body,5)
                else:
                    cap(m,x+j*.246,10.37,.099,.085,.136,.032,metal,metal if abs(j)>1 else lamp)
            if not hot:
                for s in (-1,1):
                    cap(m,x+s*.84,10.692,-.658,.091,.052,.48,body,metal)
    return m


def receiver(key):
    m=Sculpture()
    lock=make_material('Receiver lock','seat',.3,.28,tones={'seat':{0:'#25354d'}})
    # No hardware reaches the optical plane at 0.78 m.
    count={'garden':8,'sanctuary':3,'abyss':6,'grotto':6}.get(key,4)
    for j in range(count):
        a=(j+.5)*tau/count
        span=pi/count
        # A scalloped, two-tone lip above the common light pipe, with
        # inset windows that remain visible from a steep viewing angle.
        arc(m,0,0,.503,.072,.296,.107,a-.93*span,a+.93*span,3,body,metal)
        arc(m,0,0,.510,.038,.398,.033,a-.65*span,a+.65*span,3,lock,lock)
        if key in ('garden','grotto'):
            socket(m,a+span,[(.22,.442,.089,.058),(.379,.491,.109,.077),
                             (.512,.460,.099,.065),(.7 if j%2 else .61,.374,.018,.027)],
                   body,[metal,ceramic if key=='grotto' else body,metal])
        elif key=='abyss':
            socket(m,a+span,[(.19,.45,.08,.067),(.37,.491,.103,.071),
                             (.49,.472,.075,.051),(.567,.447,.044,.036),
                             (.608,.407,.084,.031)],body,[metal,body,ceramic,metal])
        else:
            tall=key in ('sanctuary','polar')
            socket(m,a+span,[(.108,.447,.116,.065),(.251,.493,.122,.069),
                             (.385,.491,.112,.069),(.565 if tall else .485,.461,.072,.062),
                             (.687 if tall else .571,.389,.044,.045)],
                   body,[body,metal,ceramic,metal])
    return m


def emitter(key):
    m=Sculpture()
    # Open saddles over the barrel. No end cap across the optical axis.
    for s in (-1,1):
        m.loft([[(s*x,y,h) for x,h in [(.199,.58),(w-.053,.58),(w,.65),
                 (w,.88),(w-.067,.979),(.19,.984)]]
                for y,w in [(-.385,.261),(-.32,.332),(-.251,.344),(.092,.324),(.183,.257)]],
               body,[metal,ceramic,body,metal])
        if key in ('garden','sanctuary','abyss'):
            m.cable([(s*.314,-.242,.837,.039),(s*.36,-.209,.719,.04),
                     (s*.393,-.135,.51,.04),(s*.392,.013,.373,.04),
                     (s*.288,.193,.191,.043)],metal,7)
        else:
            for j in range(3):
                cap(m,s*.297,-.21+.116*j,.712,.066,.029,.22,body,metal)
    spacing={'forge':5,'polar':2,'grotto':3,'kepler':2}.get(key,3)
    for i in range(spacing):
        y=-.295+.403*i/(spacing-1)
        w=.024 if spacing>3 else .042
        r=.322 if key!='grotto' or i==1 else .28
        m.loft([[(sin(a)*d,v,.78+cos(a)*d) for d,v in
                 [(.232,y-w),(r-.018,y-w),(r,y-w*.63),(r,y+w*.63),(r-.018,y+w),(.232,y+w)]]
                for a in (pi*(j/8-.5) for j in range(9))],
               ceramic if key=='polar' else metal)
    return m


def mirror(key):
    m=Sculpture()
    # Tilt pivots sit on the back of the silver face. The aperture and the
    # straight vertical sight line down its centre remain completely clear.
    for s in (-1,1):
        m.loft([[(x,s*(r+y),z) for x,y in [(-.081,-w),(.073,-w),(.121,0),
                 (.074,w),(-.065,w),(-.112,0)]]
                for r,z,w in [(.348,.148,.098),(.411,.28,.087),(.416,.465,.064),
                              (.43,.609,.056),(.411,.683,.04)]],body,[body,metal,body,ceramic])
        m.cable([(.022,s*.372,.597,.086),(.022,s*.493,.597,.09),
                 (.022,s*.524,.597,.065)],metal,8)
    cap(m,.044,0,1.124,.068,.418,.078,body,metal)
    cap(m,.044,0,1.195,.044,.278,.023,metal,ceramic)
    return m


def yoke(key,split):
    m=Sculpture()
    # The filter wheel has an open sight along X. The splitter has
    # a raised, forked saddle outside its four diagonal apertures.
    for sign in (-1,1):
        a=sign*pi/2
        socket(m,a,[(.118,.414,.153,.083),(.293,.453,.141,.081),
                    (.41,.491,.096,.063),(.64,.474,.069,.056)],
               body,[metal,body,metal])
        if split:
            socket(m,a,[(.565,.482,.063,.052),(.877,.473,.079,.053),
                        (.986,.433,.11,.077),(1.047,.426,.074,.047)],
                   body,[body,metal,ceramic])
            for side in (-1,1):
                m.cable([(0,sign*.453,1.008,.032),
                         (side*.226,sign*.253,1.103,.03),
                         (side*.445,sign*.029,1.194,.024)],ceramic,6)
        else:
            m.cable([(0,sign*.408,.636,.089),(0,sign*.524,.636,.099),
                     (0,sign*.549,.636,.071)],metal,8)
            for side in (-1,1):
                m.cable([(side*.062,sign*.48,.724,.025),
                         (side*.068,sign*.414,1.002,.026),
                         (side*.087,sign*.239,1.167,.023)],ceramic,6)
    return m


def foot(key):
    # Other optical heads retain their original windows and sit in keyed
    # shoes. The number and spacing of lugs recall the edge fittings.
    m=Sculpture()
    count=6 if key in ('abyss','grotto') else 4
    for i in range(count):
        a=i*tau/count
        socket(m,a,[(.008,.492,.159,.079),(.066,.492,.159,.079),
                    (.135,.479,.125,.061),(.168,.461,.096,.043)],body,[body,metal,body])
    return m


def build(key):
    global body,metal,ceramic,lamp
    reset_scene()
    tones={str(i):{0:'#'+c} for i,c in enumerate(paints[key])}
    body,metal,ceramic,lamp=[make_material(name,str(i),m,r,e,tones=tones)
        for i,(name,m,r,e) in enumerate([('Enamel',.34,.4,0),('Gilding',.64,.30,0),
                                        ('Edging',.26,.32,0),('Marker',.14,.28,1.58)])]
    parts=[]
    for name,builder,budget in [('Verge',bench,2500),('Lamp',emitter,900),('Collet',receiver,1100),
                                ('Jewel',jewel,240),
                                ('Wheel',lambda k:yoke(k,False),420),('Fork',lambda k:yoke(k,True),420),
                                ('Pivot',mirror,500),('Shoe',foot,300)]:
        obj=builder(key).object(name)
        finish_surface(obj,reach=.16 if name=='Verge' else .073)
        obj.data.calc_loop_triangles()
        count=len(obj.data.loop_triangles)
        print(key,name,count)
        if count>budget:
            raise ValueError(f'{key}/{name}: {count} exceeds {budget}')
        parts.append(obj)
    folder=MODELS/'workshops'
    export(key,parts,folder)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(key+'.blend')),compress=True)


if __name__=='__main__':
    bpy.context.preferences.filepaths.save_version=0
    for name in paints:
        build(name)
