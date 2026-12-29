"""Direction sights and temperature jackets for the eight optical benches.

The barrel fires along Blender +Y, 780 mm above the deck. Keep the existing
mount and quartz aperture. The removable hood straddles both barrel sizes.
"""
from math import cos, sin, pi
from tools.style import Sculpture, make_material


def jacket(deck, enamel, metal, ceramic):
    m = Sculpture()
    glass = make_material('Emitter sight', 'ice', .08, .17, .15)
    # Shoulder width, height of the roof, length of the tail and nose.
    width, roof, rear, nose = {
        'kepler':   (.323, 1.158, -.392, .296),
        'garden':   (.298, 1.172, -.393, .274),
        'grotto':   (.365, 1.195, -.447, .329),
        'drydock':  (.383, 1.165, -.378, .272),
        'polar':    (.318, 1.185, -.412, .331),
        'forge':    (.353, 1.162, -.401, .235),
        'abyss':    (.309, 1.175, -.385, .255),
        'sanctuary':(.313, 1.194, -.434, .311)
    }[deck]
    # The low skirt seats around the barrel. Side facets slope down from
    # a flat dark top so the coloured sight reads even in foreshortening.
    def arch(y, w, h):
        return [(x,y,z) for x,z in [
            (-w,.805),(-w,h-.146),(-w*.86,h-.055),(-.203,h),
            (.203,h),(w*.86,h-.055),(w,h-.146),(w,.805)]]
    m.loft([arch(rear,.257,roof-.045),arch(rear+.069,width,roof),
            arch(-.224,width,roof),arch(.096,width*.973,roof),
            arch(nose-.058,.275,roof-.023),arch(nose,.253,roof-.077)],
           enamel,[metal,ceramic,enamel,enamel,metal])
    # Dark bezel and a single chevron of fused silica in a milled groove.
    for sign in (-1,1):
        for size, height, finish in [(.084,.013,enamel),(.051,.031,glass)]:
            m.loft([[(sign*x,d+y,roof+z) for d,z in [
                (-size,-.072),(-size,height-.009),(-size+.014,height),
                (size-.014,height),(size,height-.009),(size,-.072)]]
                    for x,y in [(0,.106),(.133,-.047),(.195,-.128)]],finish)
        # Angled stirrup ties the inset lens to the bench. The cladding
        # and the feet share a physical attachment on both flanks.
        m.loft([[(sign*(x+dx),y+dy,z) for dx,dy in [
            (-.086,-d),(.031,-d),(.069,-d*.58),(.069,d*.61),(.024,d),(-.086,d)]]
            for x,y,z,d in [(.298,.028,.154,.179),(.327,.005,.24,.188),
                            (.31,-.069,.464,.133),(.302,-.088,.725,.174),
                            (width-.038,-.045,.902,.135)]],enamel,[metal,enamel,enamel,metal])
        # Tapered runners, ribbed heat sinks and interrupted relief bands.
        def ridge(path, mat, trim):
            m.blade([(sign*x,y,h,w,t) for x,y,h,w,t in path],mat,trim)

        def rib(y, base, span, mat):
            m.loft([[(sign*x,y+v,z) for v,z in [
                (-.034,h-.065),(-.027,h),(.031,h),(.037,h-.065)]]
                for x,h in [(.209,base),(.306,base-.034),(span,base-.148),
                            (span-.008,.75)]],enamel,[mat,metal,enamel])

        if deck=='kepler':
            # Split orbital radiator with a porcelain leading edge.
            for j in range(3):
                rib(-.241+j*.122,1.187,.374-j*.009,ceramic if j==0 else metal)
            ridge([(.303,-.359,.865,.017,.024),(.404,-.27,.854,.047,.061),
                   (.402,.028,.822,.048,.045),(.302,.243,.814,.013,.024)],enamel,metal)
        elif deck=='drydock':
            # Paired rescue-orange roll bars, scalloped bogie and towing lug.
            for y in (-.258,.097):
                rib(y,1.181,.415,metal)
            for i in range(3):
                rib(-.17+i*.087,1.119,.411,ceramic)
            m.cable([(sign*x,y,z,.044) for x,y,z in
                     [(.333,-.29,.841),(.427,-.25,.618),(.392,.129,.332),(.314,.21,.217)]],metal,6)
        elif deck=='garden':
            # Veined bracts of a solar flower folding around the lens.
            for i in range(3):
                y=-.094+i*.118
                ridge([(.264,y-.302,.96,.012,.02),(.407,y-.15,.975,.077,.113),
                       (.333,y,.964,.096,.117),(.248,y+.135,.827,.012,.023)],ceramic,metal)
            m.cable([(sign*x,y,z,.04) for x,y,z in
                     [(.246,-.332,1.026),(.408,-.138,.985),(.409,.094,.743),(.31,.18,.27)]],metal,6)
        elif deck=='grotto':
            # Three stepped kite-shaped shields cut from one geode.
            for j in range(3):
                y=-.22+.153*j
                m.lathe([(sign*.326,y,.736,.094,.095),
                         (sign*.371,y,.913,.106,.114),
                         (sign*.332,y,1.074,.095,.102),
                         (sign*.251,y,1.178+.05*(j==1),.027,.023)],
                        enamel,4,bands=[metal,ceramic,metal])
        elif deck=='polar':
            # White split insulated fairing, with an orange de-icing line.
            for j in range(2):
                ridge([(.264,-.395,.921-.16*j,.022,.028),(.361,-.26,.94-.16*j,.081,.132),
                       (.354,.109,.951-.153*j,.086,.117),(.256,.326,.842-.094*j,.013,.021)],ceramic,enamel)
            m.cable([(sign*x,y,z,.029) for x,y,z in
                     [(.244,-.385,1.004),(.324,-.239,1.103),(.306,.14,1.091),(.208,.316,.93)]],metal,6)
        elif deck=='forge':
            for j in range(6):
                rib(-.289+j*.091,1.165-.019*abs(j-2),.398+.015*(j%2),metal)
        elif deck=='abyss':
            # Pressure vessel with two full copper feed loops.
            for y in (-.298,.062):
                m.cable([(sign*x,y+dy,z,.046) for x,dy,z in [
                    (.218,0,1.12),(.341,0,1.058),(.398,0,.907),(.417,0,.664),
                    (.379,.059,.465),(.278,.069,.319)]],metal,5)
            m.cable([(sign*x,y,z,.048) for x,y,z in [
                (.324,-.303,.93),(.443,-.202,.804),(.443,.035,.832),(.216,.242,.94)]],ceramic,7)
        else:
            # Sickle-shaped vanes like the sanctuary orrery.
            for j in range(2):
                ridge([(.224,-.414,1.23-.13*j,.009,.014),(.374,-.27,1.109-.15*j,.057,.091),
                       (.408,-.02,1.061-.145*j,.073,.093),(.329,.231,.947-.117*j,.062,.047),
                       (.202,.395,.793,.012,.02)],metal,ceramic)
    # One interrupted focusing collar leaves both sight lines open.
    for a in (0,pi):
        m.loft([[(r*cos(v),y,.78+r*sin(v)) for y,r in [
            (.314,.216),(.314,.265),(.332,.29),(.389,.29),(.4,.258),(.4,.216)]]
            for v in [a+.066+i*(pi-.132)/8 for i in range(9)]],metal)
    return m
