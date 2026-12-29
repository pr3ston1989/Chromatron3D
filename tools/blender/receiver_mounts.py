"""Indexed crystal carriers. All dimensions in metres, Blender Z up.

Each machined sector is an open channel with an overhanging rail.
The smoked glass in the channel runs onto the side so the confirmation
is visible from a grazing angle as well as straight down.
"""
from math import cos, sin, tau, pi
from tools.blender.style import Sculpture


# Number of shoes, angular offset, curvature of the shoulder, then claw
# stations (height, distance from axis, half-width, half-depth, sweep).
CARRIERS = {
    # Twin rails, cut off flush at the top of a ceramic sleeve.
    'kepler': (4, .5, .012, [
        (.182,.478,.104,.062,0),(.322,.524,.116,.067,0),
        (.473,.512,.106,.064,0),(.593,.457,.087,.054,0),(.625,.382,.063,.042,0)]),
    # A spiral of six gold sepals, each curving into the rose cut.
    'garden': (6, 0, .057, [
        (.194,.446,.060,.065,-.14),(.331,.508,.095,.082,-.09),
        (.499,.518,.119,.060,0),(.605,.469,.074,.052,.09),(.704,.382,.016,.026,.18)]),
    # Prism bundle in a hexagonal ferrule.
    'grotto': (6, .25, .033, [
        (.182,.480,.058,.075,0),(.332,.516,.094,.077,0),
        (.438,.498,.102,.069,0),(.611,.443,.066,.059,0),(.683,.387,.019,.042,0)]),
    # Broad shoulders of a dock clamp and chamfered orange stops.
    'drydock': (4, .5, .003, [
        (.157,.448,.135,.071,0),(.264,.51,.137,.070,0),
        (.427,.517,.122,.069,0),(.542,.467,.114,.057,0),(.577,.391,.099,.057,0)]),
    # Narrow ascending ice picks folded across the inner seat.
    'polar': (4, 0, .044, [
        (.145,.461,.113,.084,0),(.376,.517,.124,.071,0),
        (.464,.522,.113,.06,0),(.647,.436,.058,.059,0),(.701,.385,.027,.039,0)]),
    # Square tongs curl back over the throat of the crucible.
    'forge': (4, 0, -.024, [
        (.198,.464,.141,.085,0),(.272,.509,.139,.071,0),
        (.425,.514,.116,.076,0),(.558,.485,.098,.061,0),(.61,.391,.086,.051,0)]),
    # Five split ribs follow the seams of the diving bell.
    'abyss': (5, .25, .039, [
        (.152,.441,.08,.063,0),(.317,.49,.103,.071,0),
        (.402,.524,.078,.073,0),(.556,.495,.069,.061,0),(.646,.408,.092,.053,0)]),
    # Upswept roof ends of the three bronze arches.
    'sanctuary': (3, .5, .066, [
        (.146,.436,.097,.065,0),(.319,.501,.133,.079,0),
        (.455,.498,.123,.082,0),(.598,.447,.072,.062,0),(.681,.399,.144,.048,0)])
}


def carrier(key, shell, edge, porcelain, lock):
    seat = Sculpture()
    count, phase, rise, claw = CARRIERS[key]
    span = pi/count
    intervals = {3:7, 4:5, 5:4, 6:3}[count]

    def turn(a,r,t,h):
        return r*cos(a)-t*sin(a), r*sin(a)+t*cos(a), h

    def cove(angle,section,cover,steps,base,metal=None):
        rings=[]
        for i in range(steps+1):
            t=2*i/steps-1
            h=rise*(t*cover)**2
            rings.append([turn(angle+t*cover*span,r,0,z+h) for r,z in section])
        start=len(seat.faces)
        seat.loft(rings,base)
        if metal:
            if metal not in seat.palette:
                seat.palette.append(metal)
            for i in range(steps):
                for band in (2,4):
                    seat.finishes[start+1+i*len(section)+band]=seat.palette.index(metal)

    for i in range(count):
        a=(i+phase)*2*span
        cove(a+span,[(.369,.232),(.545,.246),(.583,.304),(.583,.359),
                     (.547,.407),(.418,.436),(.367,.382)],.94,intervals,shell,edge)
        # One continuous, lipped glass strip with a chamfer along the outside.
        cove(a+span,[(.443,.385),(.585,.329),(.59,.388),(.548,.433),(.46,.448)],
             .69,intervals-1,lock)
        cross=[(-1,-1),(.48,-1),(1,-.55),(1,.55),(.48,1),(-1,1)]
        seat.loft([[turn(a+sweep,r+x*d,y*w,z) for x,y in cross]
                   for z,r,w,d,sweep in claw],shell,[edge,shell,porcelain,edge])
        # Tapered vitreous stripe above the gap between adjacent windows.
        seat.loft([[turn(a+sweep,r+d*.98+x*.012,y*w*.31,z)
                    for x,y in [(-1,-1),(1,-.7),(1,.7),(-1,1)]]
                   for z,r,w,d,sweep in claw[1:4]],lock)
    return seat
