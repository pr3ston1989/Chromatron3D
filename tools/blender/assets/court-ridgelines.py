"""Plant and build on the actual coast and district meshes in Blender.
Run in background with -- [region ...] to select a subset.
"""
from importlib import import_module
from math import cos, sin, tau, pi, hypot, atan2
from pathlib import Path
from random import Random
import sys
import bpy
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).parent))
life=import_module('court-life')
import court_finials
kit=life.kit
place,box,post,pole=kit.place,kit.box,kit.post,kit.pole
plate=life.plate
REGIONS=('japan','greece','rome','nordic','cyber','steam','springs','ink')
FOLDER=kit.MODELS/'scenery'


def terrain(region):
    """Use the highest hit so a canopy, roof or bridge always vetoes planting."""
    kit.reset_scene()
    for prefix in ('court','district'):
        bpy.ops.import_scene.gltf(filepath=str(FOLDER/(prefix+'-'+region+'.glb')))
    points,faces,labels=[],[],[]
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH':continue
        mesh=obj.data
        start=len(points)
        points.extend(obj.matrix_world@v.co for v in mesh.vertices)
        names=[m.name.split('.')[0] for m in mesh.materials]
        for poly in mesh.polygons:
            faces.append(tuple(i+start for i in poly.vertices))
            labels.append(names[poly.material_index])
    ground=BVHTree.FromPolygons(points,faces)
    kit.reset_scene()

    def sample(x,y):
        hit,normal,index,_=ground.ray_cast((x,y,60),(0,0,-1),64)
        if hit is None:return None,0,0
        return labels[index],hit.z,normal.z
    return sample

# Lower to upper crown, shrub tip, and luminous spots. The light material is
# shared with the windows of the three industrial regions.
GROVES={
 'japan':('163f3c','286055','789658','ec99ac','ffced8'),
 'greece':('243e33','526e39','9caa68','b9457a','fa75ac'),
 'rome':('264938','477235','9da446','ae4937','f99838'),
 'nordic':('12263a','214557','547988','b6d2e7','f1faff'),
 'springs':('12734e','3da939','8ee23b','fd5b6d','ffdd5b')
}
CITIES={
 'cyber':('131a42','251c52','505781','58f4fa','fe3de1'),
 'ink':('171635','1e3579','4671a0','ffda65','fc4557'),
 'steam':('422429','703833','c18447','ffc450','ff7c37')
}


def tuft(x,y,z,r,h,angle,mat,cap,n=6):
    # Offset the crown around a forked branch, with a notched trailing edge.
    layers=[]
    for level,(width,dz) in enumerate(((.5,-.4),(1,.03),(.47,.68))):
        ring=[]
        for j in range(n):
            a=angle+j*tau/n+.26*level
            d=width*r*(1+.19*sin(3*a+angle))
            ring.append((x+d*cos(a)+.11*r*level,y+d*sin(a),
                         z+h*(dz+.16*cos(a*3+level))))
        layers.append(ring)
    kit.mesh.loft(layers,kit.colors[mat],[kit.colors[mat],kit.colors[cap]])


def fir(h,r,jitter):
    post(0,0,[(-.29*h,.075*h),(.8*h,.026*h)],'Trunk',5)
    for i in range(3):
        rings=[]
        # Swept boughs under a cap of fresh snow with a broken snowline.
        for level,(w,v) in enumerate(((1,0),(.91,.077),(.096,.42))):
            row=[]
            for j in range(8):
                a=tau*j/8+i*.56+jitter
                d=r*(w*(1-.18*i))*(.84+.16*cos(j*pi)+.052*sin(a*3))
                z=.169+.22*i+v+.065*(j%2)-.024*cos(a)
                row.append((d*cos(a),d*sin(a),h*z))
            rings.append(row)
        kit.mesh.loft(rings,kit.colors['Shadow'],[kit.colors['Branch'],kit.colors['Tip' if i else 'Leaf']])


def orchard(region,rng,h,far):
    if region=='nordic':
        fir(h,.294*h,rng.random())
        return
    if region=='springs':
        # The foreshortened bells echo the round lifted islands.
        post(0,0,[(-.16*h,.21*h),(.61*h,.212*h),(.83*h,.171*h),(.894*h,.066*h)],
             rng.choice(['Branch','Leaf']),7)
        post(0,0,[(.81*h,.16*h),(.9*h,.086*h),(.918*h,.034*h)],'Leaf',7)
        return
    if region=='greece' and rng.random()<.54:
        # A spire tapers gradually. The little scale-like shoots lean upwards.
        post(0,0,[(-.25*h,.069*h),(.99*h,.012*h)],'Trunk',5)
        for i in range(4):
            u=i*.17*h
            a=i*2.39
            w=h*(.166-.023*i)
            tuft(.32*w*cos(a),.32*w*sin(a),.31*h+u,w,.36*h,a,'Shadow','Leaf' if i==3 else 'Branch')
        return
    cherry=region=='japan' and rng.random()<.42
    # Umbrella pines in Rome, olive trees on the Aegean terraces, crooked
    # mountain pines or pale blossom in Japan.
    breadth=h*({'rome':.49,'greece':.438,'japan':.54}[region])
    sway=rng.uniform(-.135,.135)*h
    fork=h*(.59 if region=='rome' else .43)
    kit.mesh.cable([(0,0,-.23*h,.083*h),(-.32*sway,0,fork,.052*h),
                    (sway,0,.84*h,.037*h)],kit.colors['Trunk'],5)
    for j in range(4):
        a=j*2.4
        reach=0 if j==3 else (.48+j*.086)*breadth
        u,v=sway+reach*cos(a),reach*sin(a)
        z=h*(.857 if j==3 else (.72 if region=='rome' else .496)+j*.064)
        if j<3:pole([(-.32*sway,0,fork),(u,v,z)],h*.029,'Trunk',4)
        tuft(u,v,z,breadth*(.69 if j!=3 else .85),h*(.232 if region=='rome' else .337),a,
             'Bloom' if cherry else 'Shadow','Tip' if cherry else 'Leaf' if j==3 else 'Branch',5 if far else 7)


def hedgerow(region,rng,h):
    if region=='nordic':
        # Shorter spruces above the waterline among the cabins.
        fir(h,.37*h,rng.random())
        return
    for j in range(3):
        a=j*tau/3
        u,v=.42*h*cos(a),.42*h*sin(a)
        tuft(u,v,h*(.27 if j else .38),.53*h,h*.83,a,'Shadow','Leaf' if j else 'Branch')
        if j==0 or rng.random()<.31:
            for k in range(3):
                b=k*tau/3
                x,y=u+.24*h*cos(b),v+.29*h*sin(b)
                tuft(x,y,h*(.78+.096*sin(k)),.21*h,.42*h,b,'Bloom','Tip',5)


def metropolis(region,rng,h):
    # A setback tower is built from its actual rock socket. Place a lift
    # core and a cascade of lit storeys only on the two inward façades.
    n=int(h/1.49)
    dark,wall,trim='Shadow','Branch','Leaf'
    bulb='Tip' if rng.random()<.39 else 'Bloom'
    w=rng.uniform(1.71,2.62)
    plate(0,0,-3,w+.66,w+.66,h+2.9,.26,dark)
    plate(0,0,h-.19,w+.86,w+.86,.42,.3,trim)
    for side in (-1,1):
        for i in range(2,n):
            for part in range(2):
                if rng.random()<.28:continue
                with place(0,0,0,0 if side==-1 else pi/2):
                    box((part-.5)*w*.45,-w/2-.349,1.49*i,w*.34,.078,.316,
                        bulb if rng.random()<.65 else wall)
        with place(0,0,0,0 if side==-1 else pi/2):
            box(side*w*.39,-w/2-.38,-1,.29,.26,h+1.05,wall)
    if region=='cyber':
        box(.28,0,h,w*.66,w*.68,2.36,wall)
        for i in range(3):
            box(.28,-w*.355,h+.46+i*.56,w*.48,.075,.126,bulb)
        x=-.44
    else:
        for i in range(3):
            plate(0,0,h+i*.66,w*(1-.21*i),w*(1-.21*i),.76,.18,wall if i%2 else trim)
        x=0
    post(x,0,[(h+1,.224),(h+3.26,.092),(h+4.16,.037)],trim,5)
    post(x,0,[(h+3.64,.163),(h+3.84,.177),(h+4.11,.034)],'Tip',6)


def smokestack(rng,h):
    # A pair of flues on a brick furnace. The narrower return flue ends
    # below the tall chimney. Forged bands carry the hood and rain cap.
    box(0,0,-2.62,3.8,2.44,h*.48+2.62,'Branch',.14)
    box(0,0,h*.48-.24,4.2,2.66,.35,'Leaf',.092)
    for j in range(4):
        box((j-1.5)*.81,-1.23,h*.48-1.52,.411,.126,1.13,'Bloom')
    for s in (-1,1):
        x=.84*s
        hi=h*(1 if s==1 else rng.uniform(.72,.86))
        post(x,0,[(h*.46,.79),(hi-.48,.451),(hi,.698)],'Branch',8)
        for t in (hi-.76,hi-.22):
            post(x,0,[(t,.654),(t+.144,.715)],'Leaf',8)
        post(x,0,[(hi-.075,.392),(hi+.01,.407)],'Shadow',8)


def anchor(region,sample,rng,occupied,bearing,radius,clearance):
    for _ in range(26):
        a=bearing+rng.uniform(-.086,.086)
        r=radius+rng.uniform(-3.33,3.33)
        x,y=r*cos(a),r*sin(a)
        if max(abs(x),abs(y))<13:continue
        tile,z,n=sample(x,y)
        if z<5.57 or n<.57:continue
        if region in CITIES:
            if tile not in ('Strata','Basalt') or z>14:continue
        else:
            allowed={'Moss','Snow'}
            if r>=32.7:allowed.add('Strata')
            if r>39.8 and region=='japan':allowed.add('Foliage')
            if r>37 and region=='springs':allowed.add('Leaves')
            if tile not in allowed:continue
        if any((u-x)**2+(v-y)**2<(reach+clearance)**2 for u,v,reach in occupied):continue
        if radius<30:
            # Leave paths through the existing groves and the sight line
            # from each local workshop to the axis of the bench.
            if min(abs(x),abs(y))<2.8:continue
            if any(sample(x+.71*cos(k*pi/2),y+.71*sin(k*pi/2))[1]>z+1.41 for k in range(4)):continue
        occupied.append((x,y,clearance))
        return x,y,z,a


def plant(region,sample):
    rng=Random('upper shore '+region)
    occupied=[]
    urban=region in CITIES
    bands=[(39,23,2.24)] if urban else [(17,18,.78),(27,21,1.32),(41,43,.948)]
    for radius,count,reach in bands:
        for j in range(count):
            angle=tau*(j+.19*radius)/count
            site=anchor(region,sample,rng,occupied,angle,radius,reach)
            if not site:continue
            x,y,z,a=site
            with place(x,y,z,a-pi/2 if urban else rng.random()*tau):
                if urban:
                    if region=='steam':smokestack(rng,rng.uniform(6,11))
                    else:
                        with place(0,0,0,-pi/4):metropolis(region,rng,rng.uniform(6,13))
                elif radius==17:
                    hedgerow(region,rng,rng.uniform(.49,.937)*(1.96 if region=='nordic' else 1))
                else:
                    orchard(region,rng,rng.uniform(1.82,4.26) if radius>35 else rng.uniform(1.68,3.5),radius>35)
    return len(occupied)

def build(region):
    sample=terrain(region)
    kit.mesh=kit.Sculpture()
    kit.colors={}
    urban=region in CITIES
    hues=CITIES[region] if urban else GROVES[region]
    for name,color in zip(('Shadow','Branch','Leaf','Bloom','Tip','Trunk'),(*hues,'543730')):
        life.towns.pigment(name,color)
    count=plant(region,sample)
    court_finials.finish(region,kit,life.towns.pigment)
    if count<6:raise ValueError(f'Too few sites in {region}')
    obj=kit.mesh.object('ridge-'+region)
    kit.finish_surface(obj,reach=.51)
    data=obj.data
    tint=data.color_attributes['Baked cavity']
    # Share a single material for every tree crown or tower façade.
    base=kit.paint('Skyline' if urban else 'Framework',(1,1,1),.29 if urban else .012,.73)
    live=kit.paint('Windows' if urban else 'Sprays',(1,1,1),0,.76,1 if urban else 0)
    data.materials.append(base)
    data.materials.append(live)
    for poly in data.polygons:
        if poly.area<1e-8:raise ValueError(f'{region}: collapsed face {poly.index}')
        src=data.materials[poly.material_index]
        bright=src.name in ('Bloom','Tip') if urban else not src.name.startswith(('Trunk','Fitting'))
        for j in poly.loop_indices:
            shade=1 if urban and bright else tint.data[j].color[0]
            tint.data[j].color=(*(shade*c for c in src.diffuse_color[:3]),1)
        poly.material_index=data.materials.find((live if bright else base).name)
    data.calc_loop_triangles()
    total=len(data.loop_triangles)
    print(f'RIDGE {region} {count} sites {total} triangles',flush=True)
    if total>18000:raise ValueError('Reduce density of horizon')
    life.export(obj.name,[obj],FOLDER)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(FOLDER/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    for selection in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or REGIONS:
        build(selection)
