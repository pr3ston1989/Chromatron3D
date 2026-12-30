"""Interchangeable pavilion and eight lapidary patterns. All dimensions in metres.

The four existing jaws grip the clipped octagon at 0.69. Every optical
axis therefore strikes a flat girdle, regardless of the decorative crown.
"""
from math import cos, sin, tau, pi
from tools.blender.style import Sculpture
from tools.style import make_material


# Count, phase (fractions of a facet), profiles.
# Profile: height, radius, turn in facets, odd-point radius ratio, lift.
# Alternate the mains and star points instead of smoothing a turned solid.
CROWNS = {
    # Two opposed sets of triangular kites above the silver hoop.
    'kepler': (8, .5, [
        (.870,.449,0), (1.113,.404,-.5), (1.303,.237,0), (1.339,.194,0)]),
    # Sunflower rose, with a second tier of slender, raised petals.
    'garden': (16, 0, [
        (.890,.467,0,.92), (1.042,.413,.18,.81,.147),
        (1.228,.245,0,.82,.055), (1.315,.138,0)]),
    # The long hexagonal prism terminates in three pairs of rhombic faces.
    'grotto': (6, .25, [
        (.924,.448,0), (1.184,.407,0,1,.056), (1.258,.349,0),
        (1.505,.059,.03), (1.514,.039,.03)]),
    # Square step-cut, bevels clipped like the corners of a dock hatch.
    'drydock': (8, 0, [
        (.907,.461,0), (1.064,.430,0), (1.092,.391,0),
        (1.215,.326,0), (1.269,.262,0)]),
    # Six ice ridges separated by lower, tapered windows.
    'polar': (12, .5, [
        (.893,.462,0,.912), (1.127,.446,0,.72,.061),
        (1.314,.297,0,.64,.043), (1.432,.085,0)]),
    # A rotated square with broad, flat shoulders and a high pyramidal cap.
    'forge': (8, 0, [
        (.912,.488,0,.787), (1.035,.488,0,.787),
        (1.198,.309,0,.744,.023), (1.373,.082,0,.79)]),
    # A deep cushion with a band of opposed kite facets below the table.
    'abyss': (10, .25, [
        (.903,.467,0), (1.038,.458,.5), (1.179,.364,0),
        (1.264,.250,.5), (1.290,.196,.5)]),
    # Two interleaved tiers pick up the upturned eaves of the orrery.
    'sanctuary': (8, .5, [
        (.946,.468,0,.878,.085), (1.191,.316,-.5),
        (1.291,.264,0,.72,.041), (1.424,.099,-.5)])
}


def jewel(key,pattern=None):
    stone=Sculpture()
    glass=make_material('Crown glass','ice',.12,.16,.09)
    n,phase,rows=pattern or CROWNS[key]
    # The same pavilion feeds the shared internal reflection calculation.
    # A narrow, polished break above the ray plane separates pavilion and
    # crown. Give the broad cuts a second step under the table so the top
    # reflects a different band of sky even in the overhead camera.
    stone.lathe([(0,0,h,r,r) for h,r in [
        (.312,.051),(.492,.209),(.686,.363),(.755,.433),
        (.800,.433),(.824,.427),(.852,.451)]],glass,8,phase=pi/8)
    if key!='garden':
        z,r,twist,*_=rows[-1]
        height={'grotto':.014,'polar':.019,'drydock':.034}.get(key,.026)
        rows=[*rows,(z+height,r*.69,twist+.12)]
    stone.faces.pop()
    stone.finishes.pop()
    first=len(stone.vertices)-8
    sides=8
    bias=.5
    for h,r,turn,*relief in rows:
        ratio=relief[0] if relief else 1.
        lift=relief[1] if len(relief)>1 else 0.
        top=len(stone.vertices)
        next_bias=phase+turn
        for i in range(n):
            angle=tau*(i+phase+turn)/n
            if key=='drydock':
                angle=pi/4*(i+(.29 if i%2==0 else .71))
            radius=r*(ratio if i%2 else 1.)
            stone.vertices.append((radius*cos(angle),radius*sin(angle),h+lift*(i%2)))
        # Walk both contours, advancing the side with the nearer angular
        # successor. The joint stays watertight even on the 8-to-6 transition.
        i=j=0
        while i<sides or j<n:
            lower=first+i%sides
            upper=top+j%n
            if j==n or (i<sides and (i+.5+bias)/sides<=(j+.5+next_bias)/n):
                i+=1
                stone.face((lower,first+i%sides,upper),glass)
            else:
                j+=1
                stone.face((lower,top+j%n,upper),glass)
        first,sides,bias=top,n,next_bias
    stone.face(tuple(range(first,first+n)),glass)
    return stone
