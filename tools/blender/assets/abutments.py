"""Architectural skirts surveyed from the gallery piers and district quays.
Run in Blender with -b --factory-startup --python-exit-code 1 -P this_file.
One shoulder per model. The partner turns inward on the other side of a gate.
Metres, +Z up. After export +Z faces away from the table.
"""
from pathlib import Path
from math import cos, sin, tau, pi
from random import Random
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene
from tools.blender.orbital_finish import finish_surface
from tools.blender.assets.pier_details import outfit
from tools.blender.assets.pier_ultra import embellish
from blender_sculpt import paint

# Underbuild, ashlar, coping, binding, substrate, crown, highlight, glass.
paints={
 'observatory':'0b172a 254567 94bddf b27a49 132b4a 34576e 6ba8e6 63edff',
 'shipyard':'101829 304766 9eaecc f16f28 15243a 563825 a36329 ffac42',
 'heliostat':'503526 ae7950 f8dc9c 216557 384120 73932d bad34d ffd260',
 'grotto':'150d31 433061 aa8dc1 40599a 331f56 8853ce c8afff 75eaff',
 'frost':'0a223e 2e5779 d1e9fa e37b38 33619b 6db5db f4ffff 88eaff',
 'forge':'21121c 522e30 a66b40 be4a23 321f2a 703927 c85a23 ff7e1a',
 'abyss':'072135 1a525e 74c2b9 c68744 183355 287e94 da6f73 55ffcf',
 'sanctuary':'341e29 6e4a5a efc99b 216561 3d323b 94485c f891ac ffba55',
 'japan':'241725 643933 cf9155 b32121 233f24 58943a 9fc645 ffd68b',
 'greece':'443748 c8ab83 fff3cb 215db6 39532e 92ad50 fc6c82 ffcb57',
 'rome':'472832 9b452e edbb85 bd823a 334322 728538 b3be60 ffa644',
 'nordic':'0e1e32 4d4750 b6d7ef a36238 274265 4981a6 f6fcff ffb951',
 'cyber':'110e2a 28366d 808cc2 fc1a8b 1c1c49 3379bb 96ddef 22edff',
 'steam':'261926 674033 b77c45 196c68 361824 7c4433 e6af5f ff9a30',
 'springs':'672335 be5a2a ffe5aa 1d9a83 367a22 82c927 d6ec53 ffce27',
 'ink':'090925 182755 456db6 e92945 1a1b37 3a476b ffe181 ffbd23'
}
orbital={'shipyard','observatory'}
gallery={'heliostat','grotto','frost','forge','abyss','sanctuary'}
machines=orbital|{'steam','cyber','ink'}
ultra='--ultra' in sys.argv


class Shoulder(Sculpture):
    def __init__(self,key):
        super().__init__()
        self.key=key
        self.ultra=ultra
        self.joints={}
        self.rng=Random('quay:'+key)
        self.coats=[paint(key+' '+str(i),[(int(c[k:k+2],16)/255)**2.2 for k in (0,2,4)],
                          (.52 if i==3 else .07),.33 if i==3 else .73,1.1 if i==7 else 0) for i,c in enumerate(paints[key].split())]

    def mould(self,x,d,rows,cut=.28):
        # Offset each octagonal course independently to splay the toe.
        rings=[]
        for z,w,r,shift,tone in rows:
            c=min(w*.62,r*.76,cut)
            rings.append([(x+a,-d-b-shift,z) for a,b in [
                (-w+c,-r),(-w,-r+c),(-w,r-c),(-w+c,r),
                (w-c,r),(w,r-c),(w,-r+c),(w-c,-r)]])
        self.loft(rings,self.coats[rows[0][-1]],[self.coats[row[-1]] for row in rows[1:]])

    def jar(self,x,d,z,shape,n=9):
        if self.ultra and n>=9:
            n*=2
        self.lathe([(x,-d,z+h,r,r) for h,r,k in shape],self.coats[shape[0][-1]],n,
                   bands=[self.coats[k] for h,r,k in shape[1:]],phase=pi/n)

    def pipe(self,path,r,c,n=7):
        if self.ultra and r>.099:
            n+=n//2
        self.cable([(x,-d,z,r) for x,d,z in path],self.coats[c],n)

    def scree(self,x,d,z,w,r,h,stone,cap,tip=False):
        # A sheared fault with an irregular, overhanging upper course.
        rng=self.rng
        n=5 if tip else 6
        a=rng.random()*tau
        lean=rng.uniform(-.48,.48)
        pts=[(cos(a+i*tau/n)*rng.uniform(.8,1.14),
              sin(a+i*tau/n)*rng.uniform(.73,1.1),rng.uniform(-.086,.096)) for i in range(n)]
        rows=[(-.23,.77),(.48,1),(.77,.94),(1,.12)] if tip else [(-.39,.79),(.47,1),(.84,.9),(1,.57)]
        self.loft([[(x+w*(u*s+t*lean),-d+r*(v*s-.27*t),z+(t+k)*h) for u,v,k in pts]
                   for t,s in rows],self.coats[stone],[self.coats[j] for j in (stone,cap if tip else stone,cap)])

    def sprig(self,x,d,z,size,c):
        for i in range(6):
            a=i*2.4+x
            h=size*(.87+.31*sin(3.43*i))
            self.blade([(x+h*u*cos(a),-d+h*u*sin(a),z+h*v,h*w,h*t)
                        for u,v,w,t in [(0,-.12,.025,.02),(.31,.43,.156,.085),
                                        (.62,.56,.117,.069),(.83,.43,.014,.017)]],
                       self.coats[c if i%3 else 5],self.coats[4])

    def garden(self):
        key=self.key
        # A tapered rock berm keyed into a 7.24 m pier. The front layer
        # slumps across the heel of the retaining wall and into the scree.
        base={'forge':-10.14,'sanctuary':-9.43}.get(key,-8.88)
        self.mould(0,10.19,[(base,1.41,1.68,.37,0),(base+.55,1.42,1.67,.37,1),
            (-6.14,1.03,1.21,.17,1),(-5.96,1.13,1.31,.17,3),(-5.73,1.16,1.33,.17,2),
            (-4.65,.87,1.17,.03,1),(-4.42,.97,1.19,.03,2),(-4.28,.94,1.14,.03,3)])
        for i in (-1,1):
            self.mould(i*.86,10.88,[(base+.18,.41,.62,.65,0),(-6.19,.319,.52,.33,1),
                      (-5.85,.29,.48,.30,2),(-4.43,.17,.37,.09,3)],.126)
        for i in range(12):
            x=(i%4-1.5)*(.76+.13*(i//4))+.16*cos(2.4*i)
            d=11.48+.85*(i//4)+.24*sin(4*i)
            cap={'frost':6,'heliostat':5,'grotto':5,'abyss':5}.get(key,4)
            self.scree(x,d,base+.03,.61+.15*cos(i),.83,(2.86-.96*(i//4))*(.87+.28*cos(i)),
                       1 if i%3==0 else 4,cap if i%3 else 4)
        # A sill cut back to drain into the channels on the face.
        self.mould(0,10.57,[(-4.49,1.05,1.13,0,1),(-4.31,1.24,1.25,0,2),
                    (-4.11,1.23,1.24,0,1),(-4.06,1.18,1.21,0,3),(-4.05,1.04,1.10,0,4)])
        if key in ('heliostat','sanctuary'):
            for i in range(5):
                x=.88*cos(i*2.4)
                d=10.82+.73*sin(i*2.4)
                self.scree(x,d,-4.13,.46,.54,.39+.26*sin(i),4,5)
                if i in (0,3):
                    self.sprig(x,d,-3.91,.73,6)
            for x in (-.72,.29):
                for j in range(6 if x<0 else 4):
                    self.scree(x+.127*sin(j),11.77+j*.087,-4.23-.276*j,.26,.23,.39,4,5 if j%2 else 6)
        elif key=='abyss':
            # Fan coral and fluted tube sponges rooted in the reef.
            for j in range(-4,5):
                x=.21*j
                self.pipe([(x*.34,10.76,-4.12),(x*.68,10.71,-3.55),
                           (x,10.68,-3.18),(x*1.25,10.77,-2.62-.046*j*j)],.078,6,5)
                self.pipe([(x*.68,10.71,-3.55),(x+.07,10.59,-3.39),
                           (x+.13,10.49,-3.16-.015*j*j)],.046,6,5)
            for i in range(6):
                h=.68+.28*cos(i)
                self.jar((i-2.5)*.352,11.31+.138*sin(i),-4.16,
                         [(0,.18,4),(h*.64,.14,5),(h,.218,5),(h+.035,.139,7),(h-.12,.092,0)],7)
        elif key=='forge':
            for j in range(-2,3):
                x=j*.407
                self.pipe([(x,10.13,-3.86),(x,11.47,-3.86),(x,11.885,-4.18),
                           (x,11.885,-4.42),(x,11.29,-4.82)],.148,7 if j%2 else 0)
                for k in range(3):
                    self.scree(x,11.71+.31*k,-6.54-.25*k,.33,.41,1.27-.24*k,4,5)
        else:
            for i in range(12):
                x=.94*cos(i*2.4)
                d=10.73+.82*sin(i*2.4)
                h=(1.87 if key=='grotto' else 1.35)*(.64+.33*cos(i*1.81)-.24*sin(i*2.4))
                self.scree(x,d,-4.14,.263,.31,h,5,7 if i%4==0 else 6,True)
            if key=='frost':
                for i in range(-4,5):
                    self.jar(i*.245,11.77,-4.15,[(-.61-.36*cos(i*5),.016,6),(.06,.135,5),(.15,.16,6)],5)

    def court(self):
        # The inward half rests on the quay at -4.26. The two outer
        # brackets wrap over the -3.92 coping, outside the lamp posts.
        key=self.key
        self.mould(0,11.38,[(-5.41,1.56,.85,-.35,0),(-4.46,1.62,1.12,-.14,1),
            (-4.21,1.71,1.18,-.08,2),(-3.89,1.69,1.22,-.07,1),(-3.78,1.64,1.17,-.07,3),
            (-3.74,1.52,1.03,-.07,4)])
        for s in (-1,1):
            self.mould(s*1.35,11.78,[(-5.61,.19,.38,-.54,0),(-4.63,.18,.43,.04,1),
                       (-4.28,.235,.48,.08,3),(-3.79,.21,.53,.06,2)],.09)
        if key=='nordic':
            # Split logs and a snowdrift against a pair of turned shields.
            for i in range(8):
                x=(i%4-1.5)*.618
                self.pipe([(x,10.43,-3.56+i//4*.445),(x,12.24,-3.56+i//4*.445)],.267,1,8)
                self.pipe([(x,12.236,-3.56+i//4*.445),(x,12.28,-3.56+i//4*.445)],.192,3,8)
                self.scree(x,11.78-i//4*.84,-3.07,.53,.77,.44+.12*cos(i),5,6)
            for s in (-1,1):
                x=s*.86
                self.pipe([(x,12.19,-3.21),(x,12.34,-3.21)],.589,0,14)
                self.pipe([(x,12.28,-3.21),(x,12.39,-3.21)],.506,3,14)
                self.pipe([(x,12.38,-3.21),(x,12.48,-3.21)],.20,2,10)
        elif key in ('rome','greece'):
            for s in (-1,1):
                x=s*1.07
                if key=='rome':
                    form=[(0,.31,0),(.13,.41,2),(.26,.256,1),(.41,.364,3),(.91,.42,1),
                          (1.01,.26,1),(1.21,.21,1),(1.26,.28,2),(1.34,.27,1),(1.33,.16,0)]
                    for side in (-1,1):
                        self.pipe([(x+side*.36,11.41,-2.93),(x+side*.51,11.41,-2.61),
                                   (x+side*.43,11.41,-2.50),(x+side*.19,11.41,-2.54)],.052,1)
                else:
                    form=[(0,.4,1),(.16,.46,2),(.28,.28,2),(.47,.22,1),(.56,.39,3),
                          (.89,.54,2),(.95,.57,3),(1.03,.54,2),(.99,.44,4)]
                    self.sprig(x,11.41,-2.77,.68,5)
                self.jar(x,11.41,-3.79,form,12)
            for i in range(10):
                self.scree(.62*cos(i*2.4),11.47+.79*sin(i*2.4),-3.78,.41,.38,.53+.26*sin(i),4,5)
            self.sprig(.13,11.72,-3.37,.72,6)
        elif key=='japan':
            # Raked gravel, a dipping basin and a bamboo feed.
            for i in range(7):
                self.scree(-.86+.44*cos(2.4*i),11.38+.66*sin(2.4*i),-3.82,.5,.5,.79+.39*cos(i),0,5)
            self.sprig(-.93,11.24,-3.14,.91,6)
            self.jar(.57,11.55,-3.89,[(0,.55,0),(.3,.54,1),(.56,.77,0),
                     (.73,.75,1),(.761,.534,2),(.65,.502,0),(.65,.46,7)],12)
            for i in (-1,1):
                self.jar(.57+.244*i,10.79,-3.81,[(0,.081,5),(1.27,.077,5),(1.33,.093,2),(1.56,.078,5)],6)
            self.pipe([(.57,10.69,-2.43),(.57,11.57,-2.61)],.147,5)
            self.pipe([(.57,11.55,-2.61),(.57,11.57,-3.31)],.033,7,5)
        else:
            # A bed of clockwork flowers, with curled brass stems.
            for i in range(13):
                self.scree(-1.3+.216*i,11.45+.53*cos(i*2.37),-3.79,.44,.53,.57+.2*sin(i),4,5)
            for i in (-1,0,1):
                x=i*1.12
                z=-2.21-.25*abs(i)
                self.pipe([(x,11.61,-3.56),(x-.14,11.61,-2.94),(x,11.61,z)],.072,3)
                start=len(self.vertices)
                for k in range(6):
                    a=k*tau/6
                    self.scree(x+.31*sin(a),11.62,z+.31*cos(a)-.11,.22,.186,.33,1 if i else 2,2)
                self.pipe([(x,11.61,z),(x,11.89,z)],.223,7,12)
                self.joint(start,9,x)

    def joint(self,start,kind,arg=0):
        for i in range(start,len(self.vertices)):
            self.joints[i]=(kind,arg)

    def works(self):
        # Jacket cooling loop, pipe saddle or service duct. A two-stage
        # yoke seats each pair of headers, fed by the pipes at the rear.
        key=self.key
        station=key in orbital
        d=11.54
        z=-3.27 if station else -3.93
        self.mould(0,d,[(z-1.26,1.38,.54,-.54,0),(z-.33,1.54,1.12,-.18,1),
                (z-.15,1.67,1.24,-.11,2),(z+.13,1.68,1.24,-.11,1),
                (z+.18,1.56,1.17,-.11,0)])
        for s in (-1,1):
            x=s*1.28
            self.mould(x,d,[(z-1.47,.24,.63,-.94,1),(z-.4,.26,1.06,-.13,0),
                       (z+.24,.29,1.23,-.03,3),(z+.33,.27,1.14,-.04,2)],.113)
            self.pipe([(x,9.33,z+.3),(x,10.74,z+.55),(x,11.71,z+.57),
                       (x,12.39,z+.47),(x,12.64,z+.137),(x,12.65,z-.26)],.153,0)
            self.pipe([(x,11.94,z+.66),(x,12.39,z+.59),(x,12.732,z+.184)],.055,7)
        if key in ('steam','shipyard'):
            for j in (-1,0,1):
                x=j*.692
                if key=='steam':
                    top=1.36 if j==0 else .97
                    self.jar(x,11.94,z,[(.12,.314,0),(.32,.33,3),(.4,.278,2),
                        (top,.267,1),(top+.055,.32,2),(top+.15,.307,3),(top+.16,.23,0)],10)
                    self.pipe([(x,10.11,z+top+.53),(x,11.41,z+top+.53),(x,11.72,z+top+.5),
                               (x,11.91,z+top+.37),(x,11.94,z+top+.12)],.137,2,9)
                    self.pipe([(x,12.226,z+.46),(x,12.22,z+top-.12)],.044,7)
                else:
                    self.pipe([(x,10.02,z+.47),(x,12.62,z+.47)],.317,1,10)
                    for k in range(5):
                        self.pipe([(x,11+.33*k,z+.47),(x,11.14+.33*k,z+.47)],.342,3 if k%2 else 2,10)
                    # The turbine shroud is seated directly on this barrel.
        else:
            # Folding fins over a cold light well. A sawtooth vent is
            # interrupted by alternating tabs on the printed city.
            for j in range(9):
                x=(j-4)*.221
                drop=.23 if key=='ink' and j%2 else 0
                tilt={'ink':-.19,'cyber':.116,'observatory':.038}[key]
                self.loft([[(x+dx+u*w,-y,z+h+v) for u,v in
                       [(-1,-.11),(-.58,-.16),(.57,-.16),(1,-.11),(1,.11),(.34,.14),(-1,.11)]]
                     for y,dx,w,h in [(10.45,0,.097,.23),(11.52,tilt,.077,.68-drop),
                                      (12.27,tilt,.078,.81-drop),(12.48,tilt,.085,.72-drop)]],
                    self.coats[0],[self.coats[i] for i in (1,2 if j%3 else 3,7 if j%2 else 1)])
            self.pipe([(-1.22,12.62,z+.15),(1.22,12.62,z+.15)],.066,7)


reset_scene()
masters=[]
parts=[]
cladding=paint('Quay finish',(1,1,1),.13,.53)
for key in paints:
    m=Shoulder(key)
    if key in machines:
        m.works()
    elif key in gallery:
        m.garden()
    else:
        m.court()
    outfit(m)
    if ultra:
        embellish(m)
    master=m.object('Shoulder '+key)
    masters.append(master)
    part=master.copy()
    part.data=master.data.copy()
    bpy.context.collection.objects.link(part)
    part.name='bank_'+key
    part['lamp']=int(paints[key].split()[7],16)
    if hasattr(m,'spindle'):
        part['spindle']=m.spindle
    finish_surface(part,reach=.61)
    mesh=part.data
    mesh.uv_layers.new(name='Surface response')
    mesh.uv_layers.new(name='Wind and bearings')
    code=mesh.uv_layers[1]
    joints=mesh.uv_layers[2]
    colors=mesh.color_attributes['Baked cavity']
    for poly in mesh.polygons:
        tone=m.coats.index(mesh.materials[poly.material_index])
        # Pack roughness, metal and lamp class for a single scene program.
        metal=tone==3 or (key in machines and tone!=7)
        rough=.29 if metal else .31 if tone==7 or key in ('frost','grotto') and tone>4 else .81
        for i in poly.loop_indices:
            index=mesh.loops[i].vertex_index
            kind,arg=m.joints.get(index,(0,0))
            joints.data[i].uv=(kind,1-arg)
            code.data[i].uv=(rough,1-(2 if tone==7 else int(metal)))
            ao=1 if tone==7 else colors.data[i].color[0]
            colors.data[i].color=(*[ao*v for v in m.coats[tone].diffuse_color[:3]],1)
    mesh.materials.clear()
    mesh.materials.append(cladding)
    mesh.calc_loop_triangles()
    count=len(mesh.loop_triangles)
    print('Shoulder',key,count)
    assert (ultra or count<=2650) and min(p.area for p in mesh.polygons)>1.e-8,key
    parts.append(part)
folder=MODELS/'scenery'
if ultra:
    folder=folder/'piers'
folder.mkdir(parents=True,exist_ok=True)
exports={p.name[5:]:[p] for p in parts} if ultra else {'abutments':parts}
for key,objects in exports.items():
    bpy.ops.object.select_all(action='DESELECT')
    for part in objects:
        part.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=str(folder/(key+'.glb')),use_selection=True,
                              export_format='GLB',export_yup=True,export_extras=True,
                              export_vertex_color='ACTIVE')
for obj in parts:
    bpy.data.objects.remove(obj,do_unlink=True)
for i,obj in enumerate(masters):
    obj.location=(5*(i%4),6*(i//4),0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'abutments.blend'),compress=True)
