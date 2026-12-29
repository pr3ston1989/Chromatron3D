"""Blender fittings attached to the working parts of the campaign landmarks.
Run from the root with blender -b --factory-startup --python-exit-code 1
-P tools/blender/assets/landmark-fittings.py -- heliostat (omit -- for all).
Each GLB is in the frame of a specific seat or moving shaft, in metres.
"""
from pathlib import Path
from math import sin, cos, pi, tau
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, export, plate, reset_scene
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint


class Casting(Sculpture):
    def tube(self, path, r, mat, n=6):
        self.cable([(*p, r) for p in path], mat, n)

    def drum(self, x, y, profile, bands, n=16):
        self.lathe([(x,y,z,r,r) for z,r in profile], bands[0], n, bands=bands)

    def cover(self,x,y,z,w,d,h,mat,cap,b=.065):
        b=min(b,h*.33,w*.36,d*.36)
        plate(self,[(w-b,d-b,b,z),(w,d,2*b,z+b),(w,d,2*b,z+h-b),(w-b,d-b,b,z+h)],
              mat,[mat,mat,cap],(x,y))

    def sector(self,x,y,a,b,profile,mat,n=6):
        self.loft([[(x+r*cos(t),y+r*sin(t),z) for r,z in profile]
                   for t in (a+(b-a)*i/n for i in range(n+1))], mat)


def palette(shell, metal, porcelain, light, strength=1.05):
    global ink, base, trim, pale, glass
    ink=paint('Deep seams',(.012,.024,.048),.27,.52)
    base=paint('Kiln enamel',shell,.34,.33)
    trim=paint('Turned alloy',metal,.59,.24)
    pale=paint('Vitreous edge',porcelain,.21,.31)
    glass=paint('Inlaid light',light,.13,.20,strength)
    return Casting()


def observatory():
    # The +Z axis of this casting is the optical axis of the moving dish.
    # Tangential coordinates match the 12 petals of Tracking_reflector.
    m=palette((.036,.095,.21),(.73,.302,.093),(.43,.64,.78),(.065,.71,1.))
    for k in range(12):
        a=k*tau/12
        m.sector(0,0,a+.013,a+.509,[(1.437,.534),(1.524,.598),(1.52,.663),
                 (1.493,.71),(1.405,.685),(1.394,.603)],base,4)
        m.sector(0,0,a+.023,a+.501,[(1.49,.703),(1.483,.72),(1.408,.696),(1.412,.678)],trim,4)
        if k%2==0:
            m.sector(0,0,a+.062,a+.462,[(1.447,.722),(1.45,.741),(1.417,.737),(1.419,.709)],glass,3)
        m.tube([(r*cos(a),r*sin(a),.302*r*r+.012) for r in (.19,.56,1.,1.42)],.018,pale,5)
        m.drum(1.46*cos(a),1.46*sin(a),[(.624,.074),(.734,.066),(.745,.044)],[ink,pale],6)
    # Three swept arms meet the existing receiver at its original focus.
    for i in range(3):
        a=i*tau/3
        def rail(r,h,shift=0):
            return (r*cos(a)-shift*sin(a),r*sin(a)+shift*cos(a),h)
        for side in (-1,1):
            m.tube([rail(1.458,.68,.038*side),rail(1.08,.853,.098*side),
                    rail(.31,1.345,.061*side),rail(.18,1.356)],.023,trim)
        m.tube([rail(1.46,.658),rail(1.08,.847),rail(.99,.88)],.062,pale,8)
    m.drum(0,0,[(.014,.29),(.046,.33),(.072,.326),(.119,.258),(.125,.211)],
           [ink,trim,base,glass],20)
    m.drum(0,0,[(1.105,.125),(1.19,.233),(1.31,.24),(1.36,.259),(1.405,.224),
               (1.45,.172),(1.485,.134)],[ink,base,trim,pale,base,ink])
    m.drum(0,0,[(1.45,.124),(1.51,.131),(1.566,.091),(1.59,.05)],[glass]*3)
    return m


def shipyard():
    # Clamshell container with chamfered corner rails and recessed handles.
    # All parts travel in the crane frame, not in the frame of the dock.
    m=palette((.024,.088,.177),(.87,.285,.038),(.535,.665,.72),(.055,.81,1.))
    x=.12
    for z in (-.545,.025):
        m.cover(x,0,z,.948,.769,.131,ink,pale)
    for side in (-1,1):
        for end in (-1,1):
            m.cover(x+side*.919,end*.498,-.464,.071,.15,.604,base,trim)
            m.cover(x+side*.59,end*.762,-.466,.145,.05,.569,trim,pale)
        # Recessed compression door and double safety stripe, legible from above.
        for u in (-.46,0,.46):
            m.cover(x+u,side*.73,.111,.169,.069,.112,ink,trim)
        m.cover(x+side*.936,0,-.398,.064,.302,.394,base,trim)
        for k in (-1,0,1):
            m.tube([(x+side*1.003,k*.122,z) for z in (-.302,-.115)],.023,pale,4)
        m.cover(x,side*.502,.157,.706,.107,.105,ink,pale)
        m.tube([(-.35,side*.502,.261),(.604,side*.502,.261)],.031,glass)
        # Hooks, stropped around the case and seated in the lift saddle.
        for u in (-.50,.50):
            m.tube([(x+u,side*.57,.208),(x+u,side*.535,.33),
                    (x+u*.72,side*.32,.98)],.043,trim)
    # Exposed sheaves sit outside the travelling scan rail.
    for sign in (-1,1):
        for y in (-.81,.81):
            for r,d1,d2,mat in [(.219,.394,.477,ink),(.189,.461,.52,trim),
                                (.12,.51,.55,base),(.068,.543,.587,pale)]:
                m.tube([(.11+sign*d,y,1.535) for d in (d1,d2)],r,mat,10)
    return m


def heliostat():
    # Profile in the wheel plane. Runtime rotates its normal to +Y Blender.
    # A bronze crown, a pegged nave and braces on the ten mortises.
    m=palette((.092,.27,.25),(.66,.286,.054),(.91,.70,.346),(.12,.785,.614),.78)
    for i in range(10):
        a=i*tau/10
        m.sector(0,0,a+.006,a+tau/10-.006,
                 [(1.72,.578),(1.785,.55),(2.01,.54),(2.035,.60),(1.96,.666),(1.788,.67)],trim,3)
        m.sector(0,0,a+.041,a+.585,[(1.82,.666),(1.87,.69),(1.947,.678),(1.932,.647)],base,3)
        m.drum(1.88*cos(a),1.88*sin(a),[(.54,.136),(.70,.114),(.74,.067)],[ink,pale],6)
        if not i%2:
            def pos(r,w,h):
                return (r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),h)
            m.loft([[pos(r,side*w,z+h) for side,h in [(-1,0),(1,0),(.66,.084),(-.66,.084)]]
                    for r,w,z in [(.2,.161,.44),(.78,.117,.448),(1.41,.054,.51),(1.81,.153,.56)]],
                   base,[base,trim,base])
            m.tube([pos(.59,0,.50),pos(.87,0,.50),pos(1.54,.33,.559)],.034,pale)
    # Shaft emerges through the stone pier. The end of the shaft is at 1.59.
    m.drum(0,0,[(.45,.29),(.482,.43),(.53,.535),(.602,.538),(.685,.448),(.72,.23)],
           [ink,trim,base,pale,trim],20)
    m.drum(0,0,[(1.42,.156),(1.57,.196),(1.64,.52),(1.76,.592),(1.827,.56),
               (1.87,.456),(1.886,.345),(1.945,.29),(2.03,.236),(2.07,.08)],
           [base,ink,trim,pale,base,ink,trim,glass,pale],16)
    for i in range(12):
        a=i*tau/12
        m.sector(0,0,a-.104,a+.104,[(.49,1.67),(.682,1.705),(.677,1.791),(.54,1.81)],trim,1)
        if i%2==0:
            m.drum(.417*cos(a),.417*sin(a),[(1.82,.076),(1.89,.062),(1.903,.039)],[trim,pale],6)
    return m


def frost():
    # Open fabric tube with a rolled lip. Weight is measured along +X
    # from the stationary suspension hoop, so there is no hinged seam.
    m=palette((.038,.106,.227),(.84,.152,.013),(.81,.914,.99),(.103,.78,1.))
    m.drum(0,0,[(-.16,.41),(.035,.445),(.12,.396),(.185,.24),(.48,.20),
               (.584,.122),(2.18,.082),(2.28,.154),(2.44,.128),(2.48,.065)],
           [base,pale,ink,trim,base,pale,ink,trim,glass],10)
    for i in range(3):
        a=tau*i/3
        m.tube([(.405*cos(a),.405*sin(a),.027),(.36*cos(a),.36*sin(a),.20),
                (.066*cos(a),.066*sin(a),.97)],.047,base)
    for h in (.99,1.48,1.97):
        m.drum(0,0,[(h,.119),(h+.217,.112)],[trim],10)
    m.tube([(0,0,2.25),(.28,0,2.27),(.51,0,2.31)],.056,ink)
    def hoop(a,x,r,z):
        return (x,r*cos(a),2.29+z+r*sin(a))
    for j in range(4):
        m.tube([(.31,0,2.276),hoop(tau*j/4,.98,.423,0)],.017,base,5)
    m.tube([hoop(tau*k/16,.98,.43,0) for k in range(17)],.034,trim,6)
    # Hem, two-sided cloth, perforation clear down the centre.
    profile=[(.988,.424,0),(1.14,.443,.008),(1.55,.381,.012),(1.98,.356,-.036),
             (2.441,.278,-.083),(2.886,.24,-.182),(3.16,.172,-.243),(3.21,.19,-.25)]
    for j in range(12):
        rows=[]
        for x,r,z in profile:
            wr=.010*cos(x*3.1)
            rows.append([hoop(a,x,r+wr+t,z) for a,t in
                         [(j*tau/12,0),((j+1)*tau/12,0),((j+1)*tau/12,-.024),(j*tau/12,-.024)]])
        m.loft(rows,trim,[trim,trim,pale,trim,pale,trim,ink])
    return m


def grotto():
    # The arch is a fault, not a row of upright prisms. A branching
    # chalcedony seam diverges into rosettes at the two spring lines.
    m=palette((.141,.053,.291),(.38,.132,.556),(.545,.399,.825),(.083,.565,.918),.65)
    rng=Random(35311)
    def crown(u,v,h,angle,reach,count):
        for k in range(count):
            a=angle+k*2.39996
            r=reach*(.32 if k else .09)*rng.uniform(.8,1.25)
            long=reach*rng.uniform(.78,1.35)*(1.36 if not k else 1)
            lean=(.26+.54*k/count) if k else .12
            x,y=u+r*cos(a),v+r*sin(a)
            scale=reach*(.29-.14*k/count)
            rows=[]
            for j,(t,w) in enumerate([(0,.64),(.32,1.),(.74,.81),(.86,.64),(1,.043)]):
                rows.append([(x+t*long*lean*cos(a)+scale*w*cos(b),y+t*long*(lean*sin(a)-.17)+scale*w*sin(b),
                              h+long*t+(.074*sin(a+b) if j==2 else 0))
                             for b in [a+n*tau/6 for n in range(6)]])
            m.loft(rows,ink,[base,trim if k%3 else glass,pale,glass if k%5==1 else pale])
            if not k%3:
                m.tube([rows[j][4] for j in (1,2,3)],.018,glass,4)
    for x,v,h,r,count in [(-3.33,-.60,-3.93,1.29,11),(-2.51,-.89,-3.42,.77,7),
                          (-.92,-.42,-3.14,.66,6),(.29,-.68,-3.17,.54,5),
                          (1.72,-.63,-3.74,1.01,8),(2.65,-.66,-4.65,.83,6),
                          (3.54,-1.23,-6.14,1.32,10)]:
        crown(x,v,h,x*1.657,r,count)
    for i in range(3):
        path=[]
        for j in range(21):
            x=-3.48+.339*j
            z=-3.385-.103*x*x+.154*sin(x*3.1+i)+.153*i
            path.append((x,-1.16-.156*cos(j*.781+i)-.067*i,z))
        m.tube(path,.075-i*.018,[base,trim,glass][i],5)
    return m


def forge():
    # Hand wheels and their counterweights on the two valve heads.
    # Both hubs drive in opposite directions in the vertex shader.
    m=palette((.09,.046,.054),(.556,.144,.028),(.39,.335,.268),(1.,.181,.016),1.69)
    for side in (-1,1):
        x=side*1.78
        m.drum(x,0,[(-.20,.365),(-.08,.56),(.048,.61),(.16,.54),(.24,.283),(.66,.219),
                    (.718,.294),(.85,.289),(.946,.22),(1.01,.152)],
               [base,trim,ink,pale,base,trim,base,trim,glass],14)
        for k in range(8):
            a=k*tau/8
            def arm(r,h,b=0):
                return (x+r*cos(a+b),r*sin(a+b),h)
            m.sector(x,0,a+.006,a+tau/8-.006,
                     [(.70,.685),(.802,.68),(.862,.768),(.834,.886),(.72,.925),(.674,.807)],trim,3)
            m.tube([arm(.175,.74),arm(.50,.73,.11),arm(.743,.816,.26)],.074,pale,5)
            m.drum(*arm(.79,0)[:2],[(.747,.082),(.916,.078),(.962,.049)],[ink,pale],6)
            if k%2==0:
                m.sector(x,0,a+.11,a+.69,[(.72,.92),(.796,.892),(.787,.927),(.719,.949)],glass,3)
        m.cable([(x,.76,.873,.118),(x,.76,1.034,.095),(x,.76,1.25,.148),
                 (x,.76,1.331,.087)],ink,8)
    return m


def abyss():
    # Diving lock. The old handrail still runs underneath the armoured
    # portholes. The five-sided diving light stands above the dome.
    m=palette((.021,.18,.254),(.61,.264,.063),(.501,.706,.669),(.996,.694,.184),1.35)
    for j in range(10):
        a=j*tau/10
        def p(r,h,b=0):
            return (r*cos(a+b),r*sin(a+b),h)
        m.sector(0,0,a+.01,a+tau/10-.01,[(1.71,3.575),(1.876,3.592),(1.90,3.712),
                 (1.81,3.789),(1.67,3.717)],trim,4)
        m.sector(0,0,a+.031,a+tau/10-.031,[(1.50,4.274),(1.605,4.26),(1.626,4.313),
                 (1.535,4.355)],pale,4)
        m.tube([p(1.82,3.72),p(1.68,3.91),p(1.57,4.34),p(1.256,4.798),p(.83,5.095),p(.32,5.277)],.058,trim)
        if j in (0,1,5,9):
            continue
        a+=pi/10
        def ring(t,r,d):
            return (d*cos(a)-r*sin(a)*cos(t),d*sin(a)+r*cos(a)*cos(t),2.85+r*sin(t))
        for k in range(4):
            t=k*pi/2
            m.loft([[ring(b,r,d) for r,d in [(.292,1.837),(.365,1.945),(.453,1.928),
                                                     (.526,1.788),(.487,1.711)]]
                    for b in (t+.018,t+.52,t+1.04,t+1.55)],base if k%2 else trim)
            m.tube([ring(t,.402,1.84),ring(t,.402,1.992)],.061,pale,6)
    m.drum(0,0,[(5.15,.42),(5.23,.56),(5.355,.561),(5.4,.40),(5.47,.375),(5.522,.45),
                (5.996,.45),(6.035,.575),(6.12,.555),(6.29,.257),(6.409,.158),(6.48,.062)],
           [ink,trim,pale,ink,trim,glass,trim,ink,base,trim,glass],10)
    for j in range(5):
        a=j*tau/5
        m.tube([(.46*cos(a),.46*sin(a),h) for h in (5.45,6.11)],.042,base,5)
    return m


def sanctuary():
    # A passable bell gate crowns the twenty-step flight. Its low catenary
    # eaves leave the floor open, with bells suspended from the end trusses.
    m=palette((.016,.138,.152),(.603,.269,.079),(.744,.536,.334),(1.,.542,.147),1.24)
    for side in (-1,1):
        x=1.38*side
        for y in (-.39,.39):
            m.drum(x,y,[(-.32,.314),(.12,.33),(.21,.272),(.29,.259),(.433,.165),
                        (1.998,.137),(2.09,.213),(2.31,.27),(2.42,.299)],
                   [ink,pale,trim,ink,base,trim,pale,trim],8)
            m.tube([(x,y,1.65),(x*.936,y,1.902),(x*.635,y,2.24),(x*.36,y,2.34)],.079,trim,6)
        for sign in (-1,1):
            m.tube([(x,0,1.95),(x,sign*.55,2.21),(x,sign*1.11,2.433)],.091,base,6)
        # Gilded clappers, hollow skirts with turned lips and a luminous throat.
        bx=side*1.966
        m.tube([(bx,0,2.52),(bx,0,1.854)],.044,trim)
        m.drum(bx,0,[(1.214,.073),(1.32,.126),(1.46,.092),(1.536,.284),(1.621,.294),
                     (1.699,.221),(1.958,.188),(2.062,.129),(2.091,.066)],
               [trim,glass,base,trim,base,trim,base,trim],10)
    m.cover(0,0,2.284,2.24,.694,.226,ink,trim)
    m.cover(0,0,2.457,2.111,.95,.129,base,pale)
    # Swept roof courses with an upswing at each corner.
    def tile(x,t,dy=0):
        return (x*(.865+.135*abs(t)),t*1.26,
                2.45+.911*(1.-abs(t))**1.91+.472*(abs(x)/2.531)**3*(.36+.64*abs(t))+dy)
    for side in (-1,1):
        for i in range(16):
            l=-2.56+.32*i
            m.loft([[tile(u,side*k/6,h) for u,h in ((l,0),(l+.153,.054),(l+.316,0),
                     (l+.316,-.111),(l,-.111))] for k in range(7)],base,[base]*5+[trim])
            if not i%4:
                m.tube([tile(l,side*k/6,.066) for k in range(7)],.037,trim,5)
        m.tube([tile(x,side,-.065) for x in (-2.64,-2.14,-1.54,-.74,0,.74,1.54,2.14,2.64)],.058,trim)
        m.tube([(side*1.944,0,3.401),(side*2.286,0,3.548),(side*2.464,0,3.907)],.084,trim)
    m.tube([(x,0,3.37+.166*(x/2.21)**2) for x in (-2.296,-1.541,0,1.541,2.296)],.114,trim,8)
    # Lantern on the ridge, linked to the meridian domes by a bronze finial.
    m.drum(0,0,[(3.267,.212),(3.511,.344),(3.574,.297),(3.79,.265),
                (3.868,.325),(4.113,.069),(4.317,.031)],[base,trim,glass,trim,base,trim],8)
    return m


budgets={'observatory':4000,'shipyard':3400,'heliostat':4000,'frost':2200,
         'grotto':5200,'forge':3400,'abyss':4600,'sanctuary':5100}


def build(name):
    reset_scene()
    mesh=globals()[name]()
    obj=mesh.object(name+'-fitting')
    finish_surface(obj,reach=.175)
    obj.data.calc_loop_triangles()
    faces=len(obj.data.loop_triangles)
    if any(f.area<1e-8 for f in obj.data.polygons):
        raise ValueError(f'{name} has a degenerate polygon')
    print(f'FITTING {name} {faces}/{budgets[name]} tri',flush=True)
    if faces>budgets[name]:
        raise ValueError(name)
    target=MODELS/'scenery'
    export(obj.name,[obj],target)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target/(obj.name+'.blend')),compress=True)


for key in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else budgets):
    build(key)
