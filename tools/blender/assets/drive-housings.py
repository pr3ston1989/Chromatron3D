"""Fitted lower bodies for the secondary optical heads. +Y north, +Z up."""
import sys
from math import cos, sin, tau, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.style import export
from blender_sculpt import paint

# Editable material slots in the .blend. The GLB uses a single draw per
# housing, with the finish index carried by the second UV set.
ENAMEL, STEEL, COPPER, IVORY, WINDOW = range(5)


class Housing(Sculpture):
    def sweep(self, path, coat=ENAMEL, rim=STEEL, insert=COPPER):
        """Follow (x, y, top, half width, depth) with a recessed centre strip."""
        rows=[]
        for i,(x,y,z,w,h) in enumerate(path):
            a,b=path[max(i-1,0)],path[min(i+1,len(path)-1)]
            dx,dy=b[0]-a[0],b[1]-a[1]
            k=w/(dx*dx+dy*dy)**.5
            rows.append([(x-dy*u*k,y+dx*u*k,z-v*h) for u,v in
                         [(-.72,1),(-1,.74),(-1,.23),(-.63,0),(-.38,.085),
                          (.38,.085),(.63,0),(1,.23),(1,.74),(.72,1)]])
        first=len(self.faces)
        self.loft(rows,metal[coat])
        for i in range(len(rows)-1):
            for j,slot in ((2,rim),(4,insert),(6,rim)):
                if metal[slot] not in self.palette:
                    self.palette.append(metal[slot])
                self.finishes[first+1+10*i+j]=self.palette.index(metal[slot])

    def turn(self,angle,run,*finish):
        self.sweep([(r*cos(angle+t),r*sin(angle+t),z,w,h) for t,r,z,w,h in run],*finish)

    def jaw(self,angle,out=.551,z=.48,coat=ENAMEL,rim=IVORY):
        # Break the shoulder at the inner lip, leaving the full .78 m axis clear.
        self.turn(angle,[(0,.19,.262,.064,.094),(0,.313,z-.072,.116,z-.153),
                         (0,out-.091,z,.105,z-.166),(0,out-.023,z-.013,.082,z-.184),
                         (0,out,z-.055,.051,z-.235)],coat,rim,WINDOW)

    def lock(self,a,r,z,tip=IVORY):
        self.lathe([(r*cos(a),r*sin(a),h,w,w) for h,w in
                    [(.171,.068),(z-.025,.074),(z,.054),(z-.012,.042)]],
                   metal[ENAMEL],8,bands=[metal[COPPER],metal[STEEL],metal[tip]],phase=a)


def profile(kind):
    s=Housing()
    if kind in ('logicGate','primaryLogicGate'):
        # The Y-shaped casting carries two diagonal sockets and the north exit.
        primary=kind=='primaryLogicGate'
        for side in (-1,1):
            s.jaw(-pi/2+side*pi/4,.554,.543,IVORY if primary else ENAMEL,COPPER)
        s.jaw(pi/2,.545,.52,COPPER if primary else STEEL,IVORY)
        if primary:
            for a in (0,pi):s.lock(a,.439,.34)
    elif kind in ('conduit','doppler'):
        horn=kind=='doppler'
        for side in (-1,1):
            # The Doppler has a rising, flared pair of runners rather than
            # the parallel cylinder shoes of the two-way conduit.
            s.sweep([(x,side*(r if horn else .312),z if horn else .41-abs(x)*.27,w,.135)
                     for x,r,z,w in [(-.415,.173,.305,.041),(-.291,.253,.34,.074),
                         (-.08,.29,.389,.087),(.109,.362,.49,.082),(.264,.41,.552,.068),
                         (.342,.381,.472,.038)]],ENAMEL,IVORY,COPPER if horn else STEEL)
        for a in (0,pi):s.jaw(a,.555,.389 if horn else .438)
    elif kind=='tangler':
        s.jaw(pi,.562,.475,COPPER,IVORY)
        for sign in (-1,1):
            s.sweep([(.11,sign*.134,.312,.061,.152),(.25,sign*.23,.392,.097,.192),
                     (.24,sign*.316,.464,.092,.225),(.135,sign*.419,.514,.074,.261),
                     (.047,sign*.432,.495,.046,.208)],STEEL,COPPER,IVORY)
            s.lock(sign*pi/2,.48,.455,WINDOW)
    elif kind in ('bender','dualReflector'):
        twin=kind=='dualReflector'
        for side in (-1,1):
            s.sweep([(side*x if twin else x,(-1 if twin else side)*y,z,w,h) for x,y,z,w,h in
                     ([(.137,-.483,.315,.051,.157),(.228,-.363,.43,.089,.224),
                       (.288,-.162,.367,.088,.173),(.331,0,.298,.065,.114),
                       (.288,.162,.367,.088,.173),(.228,.363,.43,.089,.224),
                       (.137,.483,.315,.051,.157)] if twin else
                      [(.493,.018,.272,.048,.102),(.416,.151,.323,.078,.152),
                       (.31,.326,.438,.098,.26),(.148,.433,.565,.078,.32),
                       (.017,.49,.576,.052,.271),(-.072,.491,.508,.032,.141)])],
                    ENAMEL,IVORY if twin else STEEL,COPPER)
            s.lock(0 if twin and side>0 else pi if twin else side*pi/2,.482,.343)
    elif kind=='prism':
        # Support the three corners, never the polished central faces.
        for a in (0,tau/3,-tau/3):
            s.turn(a,[(-.61,.46,.246,.035,.088),(-.33,.483,.314,.065,.152),
                      (0,.534,.43,.062,.243),(.33,.483,.314,.065,.152),
                      (.61,.46,.246,.035,.088)],ENAMEL,COPPER,IVORY)
    elif kind in ('teleporter','mobileTeleporter'):
        mobile=kind=='mobileTeleporter'
        count=3 if mobile else 4
        for i in range(count):
            s.turn(i*tau/count,[(a/count,r,z if mobile else .326+.044*sin(a),w,.155)
                  for a,r,z,w in [(-2.78,.41,.32,.035),(-1.59,.48,.329,.073),
                     (0,.509,.385,.079),(1.4,.468,.48,.074),(2.55,.371,.523,.036)]],
                   STEEL if mobile else ENAMEL,IVORY,COPPER)
    elif kind in ('multiFilter','starburst'):
        for i in range(8):
            # Each needle sits directly beneath one optical port.
            r=.565 if kind=='multiFilter' or i%2 else .484
            s.turn(i*pi/4,[(0,.254,.266,.029,.084),(0,.362,.361,.105,.174),
                  (0,r-.036,.455 if i%2 else .397,.071,.212),(0,r,.349,.032,.121)],
                  ENAMEL,IVORY if i%2 else STEEL,WINDOW)
    elif kind in ('quadBender','twister','complementor'):
        count=5 if kind=='complementor' else 4
        for i in range(count):
            spiral=kind=='twister'
            direction=-1 if not spiral and i%2 else 1
            s.turn(tau*i/count,[(direction*a,r,z,w,h) for a,r,z,w,h in [
                (-.38,.277,.251,.038,.105),(-.28,.397,.314,.096,.131),
                (-.04,.486,.396,.094,.17),(.261,.509,.45,.065,.224),
                (.526,.51 if spiral else .433,.519 if spiral else .366,.021,.132)]],
                COPPER if spiral else ENAMEL,STEEL if spiral else COPPER,IVORY)
    else:
        raise ValueError(kind)
    return s


if __name__=='__main__':
    reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    metal=[paint(name,color,m,r) for name,color,m,r in [
        ('Enamel',(.018,.064,.143),.34,.34),('Brushed',(.28,.47,.68),.62,.29),
        ('Copper',(.98,.28,.044),.57,.31),('Ivory',(.81,.914,1.),.24,.32),
        ('Signal port',(.026,.12,.19),.31,.16)]]
    tools=[]
    for kind in ('logicGate','primaryLogicGate','conduit','doppler','tangler','bender',
                 'dualReflector','prism','mobileTeleporter','teleporter','starburst',
                 'multiFilter','twister','quadBender','complementor'):
        obj=profile(kind).object('Drive_'+kind)
        finish_surface(obj,reach=.081)
        mesh=obj.data
        mesh.calc_loop_triangles()
        print(kind,len(mesh.loop_triangles))
        if len(mesh.loop_triangles)>620 or any(v.co.xy.length*1.05>=.645 for v in mesh.vertices):
            raise ValueError(kind)
        tools.append(obj)
    folder=MODELS/'workshops'
    # Spread the parts for inspection in Blender. Export using local origins.
    for i,obj in enumerate(tools):obj.location=(1.5*(i%5),-1.5*(i//5),0)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'drive-housings.blend'),compress=True)
    white=paint('Drive casting',(1,1,1),.43,.31)
    for obj in tools:
        obj.location=(0,0,0)
        mesh=obj.data
        slots=mesh.uv_layers.new(name='Surface slot')
        for poly in mesh.polygons:
            slot=metal.index(mesh.materials[poly.material_index])
            for i in poly.loop_indices:slots.data[i].uv=(slot,0.)
        mesh.materials.clear()
        mesh.materials.append(white)
    bpy.context.view_layer.update()
    export('drive-housings',tools,folder)
