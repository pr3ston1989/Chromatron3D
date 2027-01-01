"""Precision collector heads. Invoke collector-kit.py with -- precision.

+Y points out across the quay. Leave 0.30 m next to the playable cells
and keep the mechanism lower than the beam even at full extension.
"""
from math import cos, sin, tau, pi
import bpy
from mathutils.bvhtree import BVHTree
from tools.blender.assets import collector_courts
from tools.blender.assets.collector_courts import leaf
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import export


def bezel(m,c,key):
    organic=key in ('heliostat','japan','springs','sanctuary','grotto','abyss')
    # The eaves overlap the old sloping light pipe. Frame the glazing with
    # shaped buttresses instead of an uninterrupted emissive strip.
    for s in (-1,1):
        m.loft([[(s*x,d+l,z+h) for l,h in
                 [(-.18,-.086),(.035,-.112),(.121,-.023),(.086,.045),(-.143,.069)]]
                for x,d,z in [(0,1.87 if organic else 1.81,1.346),
                              (.43,1.83,1.33),(.78,1.764,1.365),
                              (1.048,1.699,1.323),(1.25,1.612,1.252)]],
               c[0],[c[2],c[3],c[2],c[1]])
        # Straps carry the thrust of the overhanging section to the socket.
        m.loft([[(s*(x+w),d+v,z) for w,v in
                 [(-.062,-.08),(.092,-.069),(.115,.046),(.047,.105),(-.065,.079)]]
                for x,d,z in [(.67,1.431,.434),(.94,1.731,.887),
                              (1.09,1.71,1.207),(1.128,1.637,1.35),
                              (1.122,1.459,1.517)]],
               c[0],[c[1],c[3],c[1],c[2]])
        m.dial(s*1.117,1.454,[(1.457,.113,0),(1.516,.134,2),(1.563,.101,1),
                               (1.571,.061,0)],8)
        m.pipe([(s*1.1,.717,1.66),(s*1.223,.86,1.628),(s*1.241,1.185,1.594),
                (s*1.137,1.386,1.524)],.038,c[2])
    for j in range(-2,3):
        x=j*.201
        m.loft([[(x+dx,d+dy,z) for dx,dy in
                 [(-.026,-.036),(.026,-.036),(.021,.016),(-.021,.016)]]
                for d,z in [(1.52,.514),(1.72,.839),(1.796,1.034)]],c[1],[c[1],c[2]])


# Outboard profiles follow the local architecture. All pieces join the
# return beam at d=1.70 and remain below the actual laser termination plane.
def apron(m,c,key):
    dark,metal,rim,trim,lamp=c

    def ribbon(s,path,paint,edges=None):
        m.loft([[(s*x,d+w*u,h+v*t) for u,v in
                 [(-1,-1),(.85,-1),(1,.19),(.73,.84),(-.32,1),(-1,.11)]]
                for x,d,h,w,t in path],paint,edges)

    for s in (-1,1):
        if key in ('rome','greece','sanctuary','japan'):
            if key=='japan':
                # Swept cap following the upturned eaves above the garden.
                rows=[(0,1.739,1.436,.154,.083),(.536,1.748,1.439,.15,.071),
                      (.925,1.703,1.491,.15,.073),(1.182,1.595,1.613,.126,.109),
                      (1.341,1.512,1.79,.069,.059)]
            elif key=='greece':
                # Pediment crest and a pair of fluted returns.
                rows=[(0,1.865,1.664,.097,.083),(.183,1.831,1.635,.13,.076),
                      (.716,1.807,1.456,.117,.081),(1.032,1.685,1.441,.127,.099),
                      (1.174,1.593,1.473,.094,.084)]
            elif key=='rome':
                rows=[(0,1.841,1.474,.126,.088),(.261,1.801,1.478,.12,.099),
                      (.846,1.716,1.439,.133,.067),(.964,1.623,1.514,.116,.13),
                      (1.137,1.566,1.526,.09,.12)]
            else:
                rows=[(0,1.872,1.452,.141,.082),(.312,1.828,1.417,.128,.057),
                      (.751,1.764,1.591,.12,.084),(.964,1.664,1.713,.087,.063),
                      (1.067,1.593,1.783,.052,.044)]
            ribbon(s,rows,dark,[trim,metal,trim,rim])
            ribbon(s,[(x,d+.72*w,h+t*.72,w*.44,.027) for x,d,h,w,t in rows],
                   rim,[rim,trim if key=='japan' else rim,rim,rim])
            if key=='rome':
                for i in range(3):
                    x=.378+.156*i
                    m.stack([(1.354,1.856,.058,.099,0),(1.511,1.842,.058,.072,2),
                             (1.544,1.821,.042,.041,1)],s*x)
            else:
                for i in range(3):
                    x=.327+.183*i
                    m.pipe([(s*x,1.866-.089*i,1.34),(s*x,1.851-.083*i,1.447)],
                           .046,rim if i!=1 else trim)
        elif key in ('heliostat','springs','abyss','grotto'):
            # Palm fronds, scallop shells, tentacles and crystal spurs.
            if key=='abyss':
                for k in range(2):
                    x=.238+k*.614
                    m.cable([(s*x,1.71,1.342,.094),(s*(x+.061),1.895,1.548,.076),
                             (s*(x+.228),1.894,1.641,.065),(s*(x+.351),1.792,1.574,.052),
                             (s*(x+.336),1.69,1.44,.076)],rim if k else trim,8)
            else:
                for j in range(3):
                    x=.183+.313*j
                    if key=='grotto':
                        m.lathe([(s*x,1.76,1.316,.15,.165),(s*x,1.831,1.465,.139,.163),
                                 (s*(x+.19),1.898,1.592+j*.063,.044,.036,.36)],
                                dark,5,bands=[metal,trim if j==1 else rim])
                    else:
                        m.blade([(s*(x-.122),1.64,1.369,.074,.053),
                                 (s*x,1.772,1.484,.162,.093),
                                 (s*(x+.148),1.898,1.512+j*.044,.119,.063),
                                 (s*(x+.342),1.816,1.654+j*.061,.012,.013)],
                                trim if key=='heliostat' or j==1 else metal,rim)
            ribbon(s,[(.838,1.69,1.392,.166,.12),(1.079,1.623,1.581,.117,.103),
                      (1.291,1.471,1.635,.048,.036)],metal,[metal,rim])
        elif key in ('nordic','ink'):
            # Carved dragon keel or the swept fins of the printed emblem.
            for j in range(3):
                x=.15+.237*j
                rise=.081*j
                ribbon(s,[(x,1.753,1.412,.134,.067),(x+.218,1.823,1.482+rise,.139,.074),
                          (x+.494,1.846-.04*j,1.539+rise,.091,.077),
                          (x+.641,1.694,1.605+rise,.024,.021)],dark,
                       [metal,trim if key=='nordic' else dark,rim])
            if key=='nordic':
                m.cable([(s*.153,1.743,1.417,.126),(s*.058,1.969,1.517,.109),
                         (s*.212,2.035,1.707,.072),(s*.335,1.973,1.729,.028)],trim,7)
            else:
                ribbon(s,[(0,1.85,1.414,.102,.056),(.295,1.911,1.44,.097,.041),
                          (1.165,1.833,1.594,.022,.021)],rim,[trim,rim])
        elif key=='steam':
            # Small steam drums with rolled rims and dark open throats.
            for i in range(2):
                x=.311+.554*i
                m.dial(s*x,1.736,[(1.224,.139,0),(1.447,.161,3),
                         (1.652-.082*i,.123,1),(1.698-.082*i,.172,2),
                         (1.748-.082*i,.154,3),(1.754-.082*i,.107,0)],10)
                m.pipe([(s*x,1.72,1.561-.081*i),(s*(x+.112),1.599,1.542),
                        (s*(x+.164),1.511,1.405)],.056,rim)
        elif key=='shipyard':
            ribbon(s,[(.061,1.842,1.326,.112,.095),(.217,1.873,1.411,.093,.069),
                      (.756,1.773,1.502,.092,.064),(.869,1.429,1.593,.107,.079)],
                   dark,[trim,rim,metal])
            m.pipe([(s*.232,1.932,1.385),(s*.714,1.85,1.486)],.032,dark)
        else:
            # Segmented ceramic lip, armour louvers, neon lead, or cooling fins.
            sizes={'observatory':(2,.225,.084),'cyber':(4,.109,.163),
                   'forge':(4,.102,.102),'frost':(3,.138,.091)}
            count,width,lift=sizes[key]
            for j in range(count):
                x=(j+.55)/count
                h=1.442+lift*(x if key in ('observatory','cyber') else 1-x)
                d=1.833-.101*x
                m.stack([(1.304,d-.099,width,.157,0),(h-.053,d,width,.119,1),
                         (h,d-.023,width*.866,.104,3 if j%2 else 2)],s*x)
                m.pipe([(s*(x-.62*width),d,h),(s*(x+.62*width),d,h)],.021,
                       lamp if j==1 and key=='cyber' else dark)


def scale(m,c,x,d,h,r,n,mode=0):
    # Chiselled index marks. The long cardinal ticks remain readable at distance.
    start=len(m.vertices)
    for i in range(n):
        a=i*tau/n
        major=i%(n//4)==0
        leaf(m,x,d,a,[(r-(.117 if major else .057),h,.022,.012),
                       (r,h,.031 if major else .02,.021)],c[4 if major else 2])
    if mode:
        m.couple(start,mode)


def observatory(m,c):
    # Two opposed ceramic shoes enclosing a segmented relay iris.
    scale(m,c,0,1.082,1.614,.473,16)
    for i in range(6):
        a=(i+.5)*tau/6
        start=len(m.vertices)
        leaf(m,0,1.082,a,[(.117,1.709,.051,.011),(.215,1.687,.092,.032),
                          (.313,1.648,.047,.03),(.35,1.632,.023,.021)],c[0],[c[2],c[1],c[4]])
        m.couple(start,1)
    for s in (-1,1):
        m.stack([(1.51,1.03,.115,.427,0),(1.617,1.03,.116,.374,1),
                 (1.659,1.03,.067,.267,2)],s*.804)
        m.pipe([(s*.804,.819,1.656),(s*.804,1.247,1.656)],.033,c[4])


def shipyard(m,c):
    # A helically wound induction lead on the split drum. The ends roll
    # behind the cheek plates with the windings of the original reel.
    start=len(m.vertices)
    for s in (-1,1):
        m.pipe([(s*(.047+.69*t),1.09+.44*cos(a),1.25+.44*sin(a))
                for t,a in [(i/20,.25+2.67*i/20) for i in range(21)]],.041,c[2])
        for r in (.19,.566):
            m.loft([[(s*(r+w),1.09+q*cos(a),1.25+q*sin(a))
                     for w,q in [(-.036,.397),(.044,.396),(.033,.466),(-.02,.475)]]
                    for a in [.19+.274*i for i in range(11)]],c[1])
    m.couple(start,2)


def frost(m,c):
    # Frosted exchanger covers, each with a recessed amber thermostat.
    for i in range(-4,5):
        h=1.74-.022*abs(i)
        x=i*.212
        start=len(m.vertices)
        m.loft([[(x+u,d,z+v) for u,v in
                 [(-.067,-.028),(.067,-.028),(.076,.01),(.043,.029),(-.061,.026)]]
                for d,z in [(.638,h-.061),(.797,h),(1.204,h),(1.451,h-.127)]],
               c[3],[c[1],c[2],c[3]])
        m.pipe([(x,.796,h+.017),(x,1.084,h+.017)],.021,c[4 if i%2==0 else 0])
        m.couple(start,3,i/4)


def forge(m,c):
    # Hot edges on the articulated vanes sit over a firebrick lining.
    for i in range(4):
        d=.67+i*.204
        start=len(m.vertices)
        for s in (-1,1):
            m.loft([[(s*x,d+v,z) for v,z in
                     [(-.04,1.552),(.095,1.625),(.084,1.677),(.035,1.69),(-.044,1.612)]]
                    for x in [.026,.185,.411,.557]],c[1],[c[3],c[0],c[2]])
            m.pipe([(s*.21,d+.073,1.668),(s*.388,d+.073,1.668)],.023,c[4])
        m.couple(start,4,d)
    for s in (-1,1):
        for i in range(3):
            m.dial(s*.921,.695+.33*i,[(1.531,.069,0),(1.706,.076,1),(1.761,.056,3)],6)


def heliostat(m,c):
    # Raised midribs and small secondary mirrors open with the solar leaves.
    for i in range(-4,5):
        a=pi*.5+i*.334
        start=len(m.vertices)
        leaf(m,0,.58,a,[(.233,1.558,.016,.009),(.658,1.627,.041,.026),
                         (.81,1.59,.069,.023),(.98,1.549,.017,.021)],c[0],[c[2],c[1],c[4]])
        m.couple(start,5,a)
    for i in range(8):
        leaf(m,0,.74,i*tau/8,[(.071,1.742,.028,.026),(.157,1.719,.037,.021),
                             (.232,1.664,.019,.016)],c[2])


def grotto(m,c):
    # Faceted lower crystal bed with a pair of fluted silver claws.
    for i in range(-3,4):
        x=i*.244
        start=len(m.vertices)
        m.lathe([(x,1.543,1.364,.164,.174),(x,1.589,1.518,.127,.121,.24),
                 (x*.969,1.663,1.625+.074*cos(2*i),.063,.06,.47),
                 (x*.948,1.679,1.743+.054*cos(2*i),.012,.013,.59)],c[0],6,
                bands=[c[1],c[3],c[2] if i%2 else c[4]])
        m.couple(start,6,i/3)
    for s in (-1,1):
        for i in range(3):
            x=.26*i+.161
            m.blade([(s*x,d,z,w,h) for d,z,w,h in
                     [(1.828,1.343,.071,.047),(1.716,1.539,.105,.061),
                      (1.502,1.568,.037,.049)]],c[2],c[1])


def abyss(m,c):
    # Two graduated manometers with independently pivoting counterweights.
    for s in (-1,1):
        x=s*.51
        scale(m,c,x,1.09,1.614,.426,12)
        start=len(m.vertices)
        m.dial(x-s*.164,1.042,[(1.662,.074,0),(1.735,.081,2),(1.754,.043,0)],8)
        m.pipe([(x,1.09,1.727),(x+s*.274,1.177,1.732)],.029,c[0])
        m.couple(start,7,x)
    m.stack([(1.359,1.699,.306,.093,0),(1.464,1.702,.214,.076,2),
             (1.485,1.708,.166,.054,3)])


def sanctuary(m,c):
    scale(m,c,0,1.073,1.596,.448,16)
    start=len(m.vertices)
    for i in range(4):
        leaf(m,0,1.073,i*pi/2,[(.055,1.684,.069,.041),(.172,1.679,.086,.041),
                              (.354 if i%2 else .273,1.663,.011,.021)],c[3],[c[2],c[3] if i%2 else c[1]])
    m.couple(start,8)
    m.dial(0,1.073,[(1.661,.133,0),(1.741,.115,2),(1.794,.067,4)],10)

def japan(m,c):
    # Gilt bamboo spines and a red lacquer band along the folded fan.
    for i in range(-4,5):
        a=pi*.5+i*.291
        r=1.07-.032*abs(i)
        start=len(m.vertices)
        leaf(m,0,.50,a,[(.143,1.581,.019,.018),(.662,1.683,.026,.014),
                         (r-.064,1.738,.029,.019),(r+.039,1.752,.021,.014)],
             c[2],[c[2],c[3],c[2]])
        m.couple(start,3,i*.43)
    # The paper and the corresponding rib rotate together around the pin.
    # Keep the underside fixed and leave a small stagger between folds.
    m.couplings={i:(9,phase) for i,(_,phase) in m.couplings.items()}
    for s in (-1,1):
        m.pipe([(s*x,d,z) for x,d,z in [(.015,1.677,1.372),(.433,1.688,1.46),
               (.779,1.595,1.511),(.908,1.361,1.553)]],.057,c[3])


def greece(m,c):
    # A rotating sunburst inside a fixed rim of blue enamel.
    for s in (-1,1):
        a=(s+1)*pi/2
        m.ring(0,1.082,.588,.043,1.523,.083,a+.076,a+pi-.076,11,c[3])
    start=len(m.vertices)
    for i in range(6):
        a=tau*i/6
        leaf(m,0,1.082,a,[(.132,1.699,.046,.023),(.25,1.708,.071,.028),
                          (.463,1.679,.016,.018)],c[2],[c[3],c[2]])
    m.couple(start,1)
    for s in (-1,1):
        for j in range(3):
            m.dial(.806*s,.724+.309*j,[(1.526,.116,0),(1.603,.116,2),(1.636,.079,1)],6)


def rome(m,c):
    # Laurel fruit and the fluted gold rays of the central shield.
    for s in (-1,1):
        for x,d,z in [(.389,.861,1.596),(.506,1.017,1.632),(.536,1.221,1.651)]:
            m.dial(s*x,d,[(z-.124,.062,0),(z,.083,3),(z+.066,.039,4)],7)
    start=len(m.vertices)
    for i in range(8):
        a=tau*i/8
        leaf(m,0,1.073,a,[(.119,1.748,.018,.021),(.218,1.727,.045,.02),
                           (.314,1.653,.019,.021)],c[2],[c[2],c[1]])
    m.couple(start,8)


def nordic(m,c):
    # Sunstone shield. Contrasting bent arms make a turn easy to read.
    for s in (-1,1):
        m.pipe([(s*x,d,z) for x,d,z in [(.342,.84,1.472),(.661,.919,1.554),
               (.843,.974,1.659),(.973,1.057,1.732)]],.052,c[3])
    for i in range(8):
        a=i*pi/4
        m.dial(.484*cos(a),1.073+.484*sin(a),[(1.522,.046,0),(1.583,.059,3),
                                             (1.616,.029,2)],6)
    start=len(m.vertices)
    for i in range(2):
        a=i*pi
        m.ring(0,1.073,.307,.041,1.677,.039,a+.045,a+1.314,5,c[4])
        leaf(m,0,1.073,a,[(.102,1.699,.057,.024),(.293,1.709,.071,.03),
                            (.422,1.652,.012,.02)],c[3])
    m.couple(start,8)


def steam(m,c):
    # Brass teeth on the flywheel and a raised eccentric.
    start=len(m.vertices)
    for i in range(18):
        a=i*tau/18
        leaf(m,0,1.082,a,[(.457,1.686,.067,.028),(.571,1.688,.052,.016)],c[3 if i%3 else 2])
    m.pipe([(.08,1.082,1.697),(.297,1.082,1.707),(.383,1.082,1.675)],.046,c[1])
    m.couple(start,1)
    for s in (-1,1):
        m.pipe([(s*x,d,z) for x,d,z in [(.731,.548,1.481),(.824,.729,1.637),
                (.842,1.296,1.637),(.753,1.566,1.492)]],.062,c[3])


def cyber(m,c):
    # A layered set of inset, chevron-shaped armatures.
    for i in range(4):
        d=.5+i*.256
        z=1.698+i*.022
        start=len(m.vertices)
        for s in (-1,1):
            m.loft([[(s*x,d+v+y,z+h) for v,h in
                     [(-.039,-.062),(.041,-.044),(.041,.009),(-.019,.021),(-.042,0)]]
                    for x,y in [(.049,.193),(.232,.111),(.487,-.041),(.561,-.052)]],
                   c[0],[c[3],c[2],c[0]])
        m.couple(start,3,i*.61)


def springs(m,c):
    # Curled petals and a two-tone, scalloped heart.
    start=len(m.vertices)
    for i in range(8):
        a=tau*(i+.5)/8
        leaf(m,0,1.082,a,[(.165,1.599,.054,.03),(.384,1.609,.118,.043),
                          (.536,1.641,.071,.029),(.608,1.663,.011,.021)],
             c[0],[c[1],c[2],c[4]])
    m.couple(start,1)
    for s in (-1,1):
        for j in (-1,1):
            leaf(m,0,1.08,(pi if s<0 else 0)+j*.387,
                 [(.51,1.623,.027,.014),(.73,1.653,.036,.023),(.948,1.639,.016,.017)],c[1])


def ink(m,c):
    # Offset screen-print dots and bold rim strokes against the lightning bolt.
    for s in (-1,1):
        for i in range(5):
            a=(0 if s==1 else pi)+(i-2)*.318
            m.dial(.426*cos(a),1.02+.426*sin(a),[(1.569,.041,0),(1.619,.057,0),
                                                 (1.633,.04,2 if i%2 else 4)],6)
        start=len(m.vertices)
        for j in (-1,1):
            leaf(m,0,1.038,(pi if s<0 else 0)+j*.228,
                 [(.49,1.613,.018,.016),(.719,1.648,.058,.022),(.997,1.659,.013,.012)],c[0],[c[0],c[2]])
        m.couple(start,3)


def pack(m,key,coats,carrier):
    # Store fixed glazing bounce on the same mechanical assembly only.
    # This keeps a rotating highlight from being painted on the stationary foot.
    from mathutils.kdtree import KDTree
    master=m.object('Master '+key)
    obj=master.copy()
    obj.data=master.data.copy()
    bpy.context.collection.objects.link(obj)
    obj.name='intake_'+key
    finish_surface(obj,reach=.24)
    mesh=obj.data
    mesh.calc_loop_triangles()
    count=len(mesh.loop_triangles)
    assert 2000<count<=3200 and min(f.area for f in mesh.polygons)>1.e-8,(key,count)
    assert min(v.co.y for v in mesh.vertices)>=0,key
    motion=mesh.uv_layers.new(name='Bay coupling')
    finish=mesh.uv_layers[0]
    finish.name='Finish and cavity'
    cavity=mesh.color_attributes['Baked cavity']
    vertices=[v.co.copy() for v in mesh.vertices]
    tree=BVHTree.FromPolygons(vertices,[list(f.vertices) for f in mesh.polygons])
    roles=[coats.index(mesh.materials[f.material_index]) for f in mesh.polygons]
    lamps=[f for f in mesh.polygons if roles[f.index]==4 and not m.couplings.get(f.vertices[0])]
    lights=KDTree(len(lamps))
    for f in lamps:
        lights.insert(f.center,f.index)
    lights.balance()
    lit=0
    # Store a per-corner patina. Exposed metal takes a narrow polished
    # highlight. Deep tool marks and the back of the louvers stay satin.
    from mathutils import Vector
    direction=Vector((.21,-.47,.86)).normalized()
    for f in mesh.polygons:
        role=roles[f.index]
        joint,anchor=m.couplings.get(f.vertices[0],(0,0))
        spill=0.
        if not joint and role!=4:
            origin=f.center+f.normal*.003
            for point,index,dist in lights.find_n(origin,6):
                if dist<.003 or dist>.57:
                    continue
                ray=(point-origin)/dist
                facing=f.normal.dot(ray)
                if facing<.03 or mesh.polygons[index].normal.dot(ray)>0:
                    continue
                if tree.ray_cast(origin,ray,dist-.004)[0] is None:
                    spill+=facing*min(.73,mesh.polygons[index].area/(.016+dist*dist))*(1-dist/.57)
        lit+=spill>.01
        for i in f.loop_indices:
            motion.data[i].uv=(joint,1-anchor)
            # UV0.x integer is the finish, fraction stores a half-range light.
            # Keep the sun term on the fixed frame. Moving parts must not
            # leave a permanent shadow on their surroundings.
            occlusion=cavity.data[i].color[0]
            if not joint and role!=4 and direction.dot(f.normal)>0:
                v=vertices[mesh.loops[i].vertex_index]
                origin=v.lerp(f.center,.06)+f.normal*.003
                _,_,index,dist=tree.ray_cast(origin,direction,.44)
                if index is not None and not m.couplings.get(mesh.polygons[index].vertices[0]):
                    occlusion*=.7+.3*dist/.44
            finish.data[i].uv=(role+.5*min(1,spill),1-occlusion)
    assert lit>0,key
    print('HEAD',key,count,'lit faces',lit)
    mesh.color_attributes.remove(cavity)
    mesh.materials.clear()
    mesh.materials.append(carrier)
    return master,obj


def build(receiver,c,worlds,folder):
    masters,packed=[],[]
    for detail in (observatory,shipyard,frost,forge,abyss,heliostat,grotto,sanctuary,
                   japan,greece,rome,nordic,cyber,steam,springs,ink):
        key=detail.__name__
        m=receiver()
        m.cradle()
        m.exchange()
        if key in worlds:
            getattr(m,key)()
        else:
            getattr(collector_courts,key)(m,c)
        bezel(m,c,key)
        apron(m,c,key)
        detail(m,c)
        master,obj=pack(m,key,c,c[0])
        masters.append(master)
        packed.append(obj)
    export('collector-heads',packed,folder)
    for obj in packed:
        bpy.data.objects.remove(obj,do_unlink=True)
    return masters
