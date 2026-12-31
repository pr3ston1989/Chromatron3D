"""Interchangeable mechanisms for the eight challenge districts.

Build from collector-kit.py. Each crest sits on the same pair of bearings.
The first five materials and UV1 motion IDs belong to collector-trim.js.
"""
from math import cos, sin, tau, pi


def leaf(m, x, y, angle, rows, finish, bands=None):
    """Taper a creased blade along its spine. Rows give r, z, width and rise."""
    u, v = cos(angle), sin(angle)
    m.loft([[(x+r*u-side*v, y+r*v+side*u, z+height)
             for side,height in [(-w,-.018),(0,-.045),(w,-.018),(w*.81,.003),
                                 (0,rise),(-w*.81,.003)]]
            for r,z,w,rise in rows], finish, bands)


def seat(m, size, sides=14, y=1.082):
    m.dial(0,y,[(1.43,size*.94,0),(1.503,size,1),(1.56,size*.88,2),
                (1.568,size*.71,0)],sides)


def vents(m, c, slant=.0):
    for sign in (-1,1):
        for i in range(3):
            y=.73+i*.305
            m.loft([[(sign*r,y+v+slant*(r-.48),h+z) for v,z in
                     [(-w,-.042),(w,-.042),(w,.014),(.63*w,.052),(-w,.019)]]
                    for r,w,h in [(.42,.095,1.51),(.77,.11,1.56),(.98,.072,1.5)]],
                   c[0],[c[1],c[3] if i!=1 else c[2]])


def japan(m,c):
    # Vermilion fan. The folded paper rides up the spines of nine gilt ribs.
    dark,shell,gilt,red,lamp=c
    for i in range(-4,5):
        a=pi*.5+i*.291
        r=1.07-.032*abs(i)
        start=len(m.vertices)
        leaf(m,0,.50,a,[(.115,1.53,.014,.025),(.66,1.61,.096,.056),
                        (.84,1.64,.134,.063),(r,1.691,.158,.068),
                        (r+.035,1.69,.16,.07)],red,[gilt,red,lamp if i%2==0 else shell,gilt])
        m.couple(start,3,i*.43)
    m.dial(0,.52,[(1.45,.22,0),(1.56,.215,2),(1.62,.145,3),
                  (1.683,.079,4)],10)


def greece(m,c):
    # A solar compass casts alternating long and short golden rays.
    seat(m,.56,16)
    for k in (-1,1):
        for i in range(2):
            x=k*(.686+.17*i)
            m.stack([(1.45,1.03,.089,.51,0),(1.548,1.03,.078,.49,2),
                     (1.593,1.03,.055,.398,1)],x)
    start=len(m.vertices)
    for i in range(12):
        leaf(m,0,1.082,i*tau/12,[(.119,1.641,.029,.041),(.256,1.651,.062,.048),
                                  (.406 if i%2 else .527,1.644,.011,.014)],
             c[2],[c[2],c[3] if i%2 else c[2]])
    m.couple(start,1)
    m.dial(0,1.082,[(1.551,.145,0),(1.68,.175,2),(1.741,.121,4),(1.77,.066,4)],12)


def rome(m,c):
    # Repoussé laurel leaves flank the central rotating bronze boss.
    seat(m,.397,12,1.073)
    for s in (-1,1):
        m.pipe([(s*x,y,z) for x,y,z in
                [(.16,.53,1.48),(.47,.68,1.528),(.70,1.06,1.56),(.83,1.48,1.6)]],.038,c[2])
        for i,(x,y) in enumerate([(.32,.61),(.51,.778),(.639,.99),(.718,1.23)]):
            for side in (-1,1):
                a=pi*.5-s*(.75-i*.135+side*.68)
                leaf(m,x*s,y,a,[(0,1.54+i*.026,.016,.018),
                                (.16,1.585+i*.026,.089,.057),(.328,1.65+i*.026,.008,.01)],c[2])
    start=len(m.vertices)
    m.dial(0,1.073,[(1.559,.286,0),(1.633,.3,2),(1.72,.236,3),(1.746,.164,2)],10)
    m.stack([(1.724,1.073,.052,.203,2),(1.781,1.073,.034,.169,4)])
    m.couple(start,8)


def nordic(m,c):
    # Carved prows at the ends of a riveted iron shield.
    for s in (-1,1):
        m.loft([[(s*x,y+v*w,z+h*r) for v,h in
                 [(-1,-.95),(1,-.95),(.96,.5),(.03,1),(-.96,.5)]]
                for x,y,z,w,r in [(.28,1.06,1.53,.3,.11),(.65,1.07,1.58,.22,.14),
                    (.817,1.07,1.715,.154,.114),(.857,1.06,1.784,.092,.073),
                    (.992,1.06,1.745,.064,.043)]],c[0],[c[1],c[2],c[3],c[2]])
        for i in (-1,1):
            m.pipe([(s*.888,1+i*.074,1.765),(s*.917,1.133+i*.064,1.762)],.036,c[4])
    seat(m,.541,12,1.073)
    start=len(m.vertices)
    for i in range(4):
        a=i*pi/2
        m.ring(0,1.073,.381,.066,1.562,.052,a+.038,a+1.538,4,c[1 if i%2 else 3])
        leaf(m,0,1.073,a,[(.122,1.662,.046,.039),(.306,1.619,.077,.064),
                            (.46,1.62,.017,.021)],c[2])
    m.couple(start,8)
    m.dial(0,1.073,[(1.54,.19,0),(1.682,.165,2),(1.758,.123,4),(1.79,.062,4)],10)


def cyber(m,c):
    # A segmented accelerator, with two rail bars per side.
    for sign in (-1,1):
        for i in range(2):
            x=sign*(.758+i*.175)
            m.stack([(1.45,1.04,.106,.53,0),(1.6,1.04,.084,.49,1),
                     (1.666,1.15,.058,.356,3 if i else 4)],x)
    for i in range(4):
        y=.5+i*.256
        start=len(m.vertices)
        m.loft([[(x,y+w+v,1.46+z+i*.022)
                 for v,z in [(-.08,0),(.13,0),(.13,.14),(.095,.21),(.03,.224),(-.08,.14)]]
                for x,w in [(-.611,0),(-.405,.023),(-.041,.229),(.041,.229),
                            (.405,.023),(.611,0)]],c[1],[c[2],c[1],c[4],c[1],c[2]])
        # Luminous chevron in a channel on the forward face.
        m.pipe([(x,y+v,1.67+i*.022) for x,v in [(-.484,.044),(0,.313),(.484,.044)]],.027,c[4])
        m.couple(start,3,i*.61)


def steam(m,c):
    # Cast flywheel with cut-outs, crank hub and stepped radiator fins.
    vents(m,c,.35)
    seat(m,.50)
    start=len(m.vertices)
    m.ring(0,1.082,.418,.076,1.585,.128,0,tau,18,c[2])
    for i in range(6):
        leaf(m,0,1.082,i*tau/6,[(.083,1.666,.078,.054),(.37,1.647,.05,.058)],c[3])
    m.dial(.231,1.082,[(1.654,.092,0),(1.744,.083,2),(1.78,.057,4)],8)
    m.couple(start,1)
    m.dial(0,1.082,[(1.56,.166,0),(1.7,.156,2),(1.768,.115,1),(1.799,.081,4)],10)


def springs(m,c):
    # Enamel petals with raised edges and a sprung centre.
    for s in (-1,1):
        for k in (-1,1):
            leaf(m,0,1.08,(pi if s<0 else 0)+k*.387,
                [(.208,1.509,.031,.019),(.725,1.566,.202,.081),
                 (.985,1.63,.036,.014)],c[1],[c[1],c[2]])
    seat(m,.41)
    start=len(m.vertices)
    for i in range(8):
        leaf(m,0,1.082,tau*i/8,
             [(.145,1.622,.048,.045),(.382,1.665,.15,.083),(.507,1.715,.091,.052),
              (.546,1.724,.013,.022)],c[3],[c[3],c[3] if i%2 else c[2],c[2]])
    m.couple(start,1)
    m.dial(0,1.082,[(1.56,.205,0),(1.674,.235,2),(1.771,.176,4),(1.808,.087,4)],12)


def ink(m,c):
    # Embossed flash and radiating speed lines with a dark keyline.
    for sign in (-1,1):
        for i in (-1,0,1):
            leaf(m,0,1.038,(pi if sign<0 else 0)+.46*i,
                 [(.32,1.489,.083,.05),(.55,1.578,.094,.058),
                  (.986,1.589,.012,.014)],c[3],[c[3],c[4] if not i else c[2]])
    m.dial(0,1.02,[(1.445,.59,0),(1.538,.581,2),(1.573,.502,0),
                   (1.592,.444,3)],10)
    path=[(.233,-.477),(-.068,-.477),(-.308,.054),(-.071,.054),
          (-.232,.52),(.317,-.114),(.073,-.114)]
    start=len(m.vertices)
    for w,h,z,mat in [(1.19,1.058,1.592,0),(1,1,1.653,4)]:
        m.loft([[(x*w*r,1.033+y*h*r,z+dz) for x,y in path]
                for dz,r in [(0,1),(.043,1),(.067,.955)]],c[mat])
    m.couple(start,3)


def build(receiver, coats):
    for design in (japan,greece,rome,nordic,cyber,steam,springs,ink):
        m=receiver()
        m.cradle()
        m.exchange()
        design(m,coats)
        m.export_part('intake_'+design.__name__,2000)
