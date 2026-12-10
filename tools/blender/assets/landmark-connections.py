"""Fit the mill outlet, drill supply, foundry launder, subsea line and prism walk to their sites."""
from math import atan2, ceil, cos, hypot, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.blender.orbital_finish import finish_surface
from tools.blender.style import MODELS, Sculpture, export_model, reset_scene
from tools.style import clipped_rectangle
from blender_sculpt import paint


def xyz(x, z, h):
    """Game plan coordinates and elevation to Blender XYZ."""
    return (x, -z, h)


def socket(anchor, scale, yaw, x, z, h):
    ax, ah, az = anchor
    return (ax + scale*(x*cos(yaw)+z*sin(yaw)), az + scale*(z*cos(yaw)-x*sin(yaw)), ah+scale*h)


class Site:
    def __init__(self, theme):
        self.mesh = Sculpture()
        folder = MODELS/'scenery'
        with bpy.data.libraries.load(str(folder/(theme+'-terrain.blend'))) as (_, data):
            data.meshes = [theme+'-terrain']
        terrain = data.meshes[0]
        self.bed = BVHTree.FromPolygons([v.co.copy() for v in terrain.vertices],
                                       [tuple(f.vertices) for f in terrain.polygons])
        bpy.data.meshes.remove(terrain)

    def ground(self, x, z):
        return self.bed.ray_cast((x,-z,100),(0,0,-1))[0].z-40

    def slab(self, x,z, w,d, lo,hi, body,cap, angle=0):
        lip=min(.09,(hi-lo)*.22,w*.18,d*.18)
        rings=[]
        for width,depth,h in [(w-lip,d-lip,lo),(w,d,lo+lip),(w,d,hi-lip),(w-lip,d-lip,hi)]:
            rings.append([xyz(x+a*cos(angle)-b*sin(angle),z+a*sin(angle)+b*cos(angle),h)
                          for a,b in clipped_rectangle(width,depth,min(width,depth)*.24)])
        self.mesh.loft(rings,body,[body,body,cap])

    def pipe(self, points, radius, mat, sides=10):
        self.mesh.cable([(*xyz(*p),radius) for p in points],mat,sides)

    def sleeve(self, start, end, t, radius, mat):
        a,b=Vector(xyz(*start)),Vector(xyz(*end))
        p=a.lerp(b,t)
        direction=(b-a).normalized()
        self.mesh.cable([(*(p+direction*d),radius*r) for d,r in
                         [(-.115,.88),(-.082,1.10),(.082,1.10),(.115,.88)]],mat,12)

    def trough(self, stations, width, body, lip, liquid):
        # A continuous liquid surface inside a U-section with two raised lips.
        walls=[]; surface=[]
        for i,(x,z,h) in enumerate(stations):
            a,b=stations[max(0,i-1)],stations[min(len(stations)-1,i+1)]
            dx,dz=b[0]-a[0],b[1]-a[1]
            length=hypot(dx,dz)
            def at(w,y):
                return xyz(x-dz/length*w,z+dx/length*w,h+y)
            walls.append([at(w*width,y) for w,y in
                          [(-1,-.38),(-1,.11),(-.83,.17),(-.68,.09),(-.67,-.10),
                           (.67,-.10),(.68,.09),(.83,.17),(1,.11),(1,-.38)]])
            surface.append([at(w*width,y) for w,y in [(-.68,-.08),(-.68,0),(.68,0),(.68,-.08)]])
        self.mesh.loft(walls,body)
        self.mesh.loft(surface,liquid)
        for k in (1,7):
            self.mesh.cable([(*row[k],.057) for row in walls],lip,7)


def mill(site):
    stone=paint('Mill overflow limestone',(.32,.23,.145),.06,.71)
    bronze=paint('Sluice gate bronze',(.23,.135,.064),.58,.43)
    timber=paint('Sluice gate oak',(.14,.077,.037),.09,.77)
    water=paint('Garden running water',(.022,.176,.133),.21,.24)
    # Discharge over the basin coping and below its waterline. The fall
    # is directly downstream of the sluice, clear of the wheel bearing.
    basin=socket((22.55,-8.98,6.65),1.17,-.51,-3.85,-.70,.85)
    x,z,h=basin
    crest=site.ground(20,-1)+1.29
    way=[(20,-.13,crest),(20,.72,crest-.06),(19.83,1.40,crest-.10),
         (x+.18,z-.46,crest-.15),(x,z,crest-.19)]
    site.trough(way,.51,stone,bronze,water)
    site.mesh.loft([[xyz(x+dx,z+dz,h0) for dx,dz in [(-w,-.08),(w,-.08),(w,.08),(-w,.08)]]
                    for w,h0 in [(.33,crest-.18),(.30,crest-.33),(.37,h-.03)]],water)
    for xx in (19.41,20.59):
        bottom=site.ground(xx,.57)-.18
        site.slab(xx,.57,.17,.25,bottom,crest+1.06,stone,bronze)
    site.slab(20,.57,.75,.19,crest+.92,crest+1.12,timber,bronze)
    for j in range(3):
        site.slab(20,.57,.42,.083,crest+.19+.14*j,crest+.32+.14*j,timber,timber)
    site.pipe([(20,.57,crest+.57),(20,.57,crest+1.36)],.065,bronze)
    site.pipe([(19.72,.57,crest+1.36),(20.28,.57,crest+1.36)],.060,bronze)
    for px,pz,top in way[2:4]:
        site.slab(px,pz,.47,.23,site.ground(px,pz)-.25,top-.24,stone,stone)


def drill(site):
    rubber=paint('Polar insulated hose',(.055,.078,.099),.12,.64)
    orange=paint('Polar supply sleeve',(.47,.205,.065),.30,.53)
    metal=paint('Polar manifold alloy',(.22,.31,.36),.56,.42)
    foot=site.ground(19.38,2.52)
    for lane,mat in [(-.14,rubber),(.14,orange)]:
        route=[(20+lane,-1.47,site.ground(20,-2.5)+.78),
               (20+lane,-.77,site.ground(20,-.77)+.31)]
        for x,z in [(20.1,-.15),(20.7,.58),(20.79,1.25),(20.59,1.73),(19.95,1.89)]:
            route.append((x+lane,z,site.ground(x+lane,z)+.17))
        route.extend([(19.50+lane,2.00,foot+.42),(19.50+lane,2.21,foot+.46)])
        site.pipe(route,.115,mat)
        for i in [0,2,4,7]:
            site.sleeve(route[i],route[i+1],.58,.148,metal)
    # Plug block on the north wall of the existing insulated controller.
    site.slab(19.50,2.16,.35,.17,foot+.22,foot+.65,rubber,metal)
    for x,z in [(20.09,-.18),(20.77,1.21)]:
        base=site.ground(x,z)
        site.slab(x,z,.47,.14,base-.12,base+.09,metal,metal)
        site.pipe([(x-.32,z,base+.07),(x-.25,z,base+.32),(x+.25,z,base+.32),
                   (x+.32,z,base+.07)],.052,metal)


def foundry(site):
    iron=paint('Launder black iron',(.075,.067,.067),.51,.60)
    brick=paint('Launder refractory',(.245,.131,.079),.06,.80)
    band=paint('Heat shield oxidised steel',(.282,.168,.093),.48,.54)
    melt=paint('Runout iron',(.38,.112,.021),.38,.36,.25)
    pool=socket((31.8,-17.13,5.5),1,-.51,0,4.14,.28)
    lip=site.ground(19,7)+1.18
    way=[(19.90,7,lip),(21.72,7,lip-.38),(23.15,7.36,lip-1.10),
         (25.10,8.52,lip-2.28),(27.08,9.23,lip-3.13),
         (pool[0]-.48,pool[1],-16.24),(pool[0],pool[1],-16.56)]
    site.trough(way,.65,brick,iron,melt)
    for i,(a,b) in enumerate(zip(way,way[1:])):
        x,z,h=[(p+q)*.5 for p,q in zip(a,b)]
        angle=atan2(b[1]-a[1],b[0]-a[0])
        site.slab(x,z,.25,.84,min(site.ground(x,z)-.23,h-.63),h-.27,iron,band,angle)
        # Open-sided hoods guard the hot run. The gaps reveal the flowing iron.
        if i in (1,3):
            for dx in (-.41,.41):
                section=[]
                for off,up in [(-.75,-.21),(-.75,.45),(-.43,.78),(.48,.78),(.76,.44),(.76,-.21)]:
                    section.append((x+dx*cos(angle)-off*sin(angle),z+dx*sin(angle)+off*cos(angle),h+up))
                site.pipe(section,.08,band)
            site.slab(x,z,.45,.46,h+.74,h+.84,iron,band,angle)


def subsea(site):
    jacket=paint('Pressure line jacket',(.08,.171,.171),.29,.50)
    steel=paint('Bathyal wet coupling',(.246,.293,.277),.61,.39)
    ballast=paint('Umbilical ballast',(.127,.151,.152),.12,.81)
    brass=paint('Bathyal coupling collars',(.419,.246,.074),.51,.42)
    # Meet the west bulkhead along the longitudinal axis of the hull.
    def hull(u):
        return socket((-9.7,-7.85,-13.4),1.27,-.36,u,0,2.82)
    flange=hull(-4.75)
    x,z,h=hull(-6.48)
    route=[(-20,-3.57,site.ground(-20,-2.6)+.76)]
    for px,pz in [(-20,-4.58),(-20.65,-6.10),(-20.58,-7.68),(-19.55,-9.41),
                  (-18.91,-11.08),(-18.82,-13.19),(x,z+1.18)]:
        route.append((px,pz,site.ground(px,pz)+.26))
    site.slab(x,z,.76,.76,site.ground(x,z)-.38,site.ground(x,z)+.5,ballast,steel)
    route.extend([(x,z,site.ground(x,z)+.73),(x,z,h-.54),hull(-6.18),flange])
    site.pipe(route,.235,jacket,12)
    for i in [0,2,4,6,8,10]:
        site.sleeve(route[i],route[i+1],.52,.29,brass)
    site.sleeve(route[-2],flange,.92,.44,steel)
    for i in [2,4,6]:
        px,pz,ph=route[i]
        site.slab(px,pz,.61,.28,ph-.60,ph-.14,ballast,steel)
        site.pipe([(px-.41,pz,ph-.19),(px-.32,pz,ph+.19),(px,pz,ph+.29),
                   (px+.32,pz,ph+.19),(px+.41,pz,ph-.19)],.065,steel)


def procession(site):
    stone=paint('Processional limestone',(.267,.226,.226),.06,.82)
    worn=paint('Worn processional paving',(.398,.336,.289),.09,.67)
    dark=paint('Meridian mortar bed',(.132,.126,.142),.10,.85)
    bronze=paint('Meridian sighting brass',(.379,.231,.111),.46,.46)
    def stairs(v):
        return socket((36.4,-14.83,2.8),1.24,-.62,0,v,1.15)
    # The final flight follows the stair axis to the first exposed tread.
    pts=[(21.12,-5.2),(23.60,-5.2),(25.2,-4.35),(26.75,-2.5),(27.8,.4),
         (28.8,3.45),(30.0,6.04),stairs(5.3)[:2],stairs(1.40)[:2]]
    travelled=0
    podium=site.ground(19.8,-5.2)+1.04
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        dx,dz=b[0]-a[0],b[1]-a[1]
        length=hypot(dx,dz)
        angle=atan2(dz,dx)
        n=ceil(length/(.40 if travelled<6.2 else .85))
        for j in range(n):
            t=(j+.5)/n
            x,z=a[0]+t*dx,a[1]+t*dz
            h=max(site.ground(x,z)+.21,podium-.49*(travelled+t*length))
            if i==len(pts)-2:
                h=max(site.ground(x,z)+.09,(1-t)*(site.ground(*a)+.21)+t*stairs(1.40)[2])
            half=length/(2*n)
            site.mesh.loft([[xyz(x+u*cos(angle)-v*sin(angle),z+u*sin(angle)+v*cos(angle),level)
                             for u,v in [(-half,-.88),(half,-.88),(half,.88),(-half,.88)]]
                            for level in [min(site.ground(x,z)-.41,h-.4),h-.06]],dark)
            for side in (-1,1):
                off=.427*side
                half=length/(2*n)-.017
                rings=[]
                for w,d,y in [(half,.416,h-.13),(half,.416,h+.02),(half-.035,.38,h+.06)]:
                    rings.append([xyz(x+u*w*cos(angle)-(off+v*d)*sin(angle),
                                      z+u*w*sin(angle)+(off+v*d)*cos(angle),y)
                                  for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]])
                site.mesh.loft(rings,stone,[stone,worn])
        if i in (1,4,6):
            # Paired notched uprights mark the approach to the optical court.
            for side in (-1,1):
                x,z=a[0]-side*1.36*sin(angle),a[1]+side*1.36*cos(angle)
                h=site.ground(x,z)
                site.slab(x,z,.37,.38,h-.28,h+.24,stone,worn,angle)
                site.slab(x,z,.24,.25,h+.18,h+1.08,stone,worn,angle)
                for off in (-.145,.145):
                    site.slab(x-off*sin(angle),z+off*cos(angle),.19,.079,h+1.03,h+1.29,bronze,bronze,angle)
        travelled+=length


BUILDERS={'heliostat':mill,'frost':drill,'forge':foundry,'abyss':subsea,'sanctuary':procession}

if __name__=='__main__':
    for theme in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else BUILDERS:
        reset_scene()
        site=Site(theme)
        BUILDERS[theme](site)
        anchor=min(p[2] for p in site.mesh.vertices)
        site.mesh.vertices=[(x,y,h-anchor) for x,y,h in site.mesh.vertices]
        obj=site.mesh.object(theme+'-service-link')
        finish_surface(obj,reach=.38)
        folder=MODELS/'scenery'
        export_model(obj,5000,folder,preserve_shading=True)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)
        print(f'{theme} link anchor {anchor:.4f}')
