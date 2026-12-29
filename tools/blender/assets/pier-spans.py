"""Paired, illuminated bridges from the lantern sills to the outer collectors.
Blender Z zero sits on the bearing shoes, at -3.50 in the installed gallery.
"""
from pathlib import Path
from math import cos, sin, tau, pi
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]))
from tools.blender.style import MODELS, Sculpture, reset_scene, export_model
from tools.blender.orbital_finish import finish_surface
from blender_sculpt import paint

# Back iron, shell, polished lip, inserts, edge glass.
paints={
 'observatory': ('101d32','395375','b4d7f5','245689','6ddcff'),
 'shipyard':    ('151f2f','365078','b6cbdb','db6021','ffd872'),
 'heliostat':   ('482619','aa7241','f2ce91','208779','fff1a1'),
 'grotto':      ('28162f','553767','d3a6e2','7355b4','92faff'),
 'frost':       ('102642','5076a1','daedfd','dd5720','ffbd64'),
 'forge':       ('291821','63362f','c16d41','b03514','ff8c18'),
 'abyss':       ('082138','196068','ed985a','257982','68ffdd'),
 'sanctuary':   ('301e30','7e433d','ffd890','2f646a','ffca67')
}


class Bridge(Sculpture):
    def beam(self,rows,coat,edge,strip):
        # A double rebate keeps the lit strip recessed along a variable sweep.
        start=len(self.faces)
        self.loft([[(x,-d+r*u,z-v*h) for u,v in [
          (-.74,1),(-1,.72),(-1,.2),(-.74,0),(-.31,0),(-.24,.13),
          (.24,.13),(.31,0),(.74,0),(1,.2),(1,.72),(.74,1)]]
          for x,d,z,r,h in rows],self.tones[coat])
        for i in range(len(rows)-1):
            for j,c in ((2,edge),(5,strip),(8,edge),(11,0)):
                if self.tones[c] not in self.palette:
                    self.palette.append(self.tones[c])
                self.finishes[start+i*12+1+j]=self.palette.index(self.tones[c])

    def cuff(self,x,d,z,shape,n=8):
        self.lathe([(x,-d,z+h,r,r) for h,r,k in shape],self.tones[0],n,
                   bands=[self.tones[k] for h,r,k in shape[1:]],phase=pi/n)

    def half(self,world):
        station=world in ('shipyard','observatory')
        arched=world in ('heliostat','grotto','sanctuary')
        # Broad ends reach behind the facing. The lantern and the high
        # pressure feed at x=6.5 have separate, clear service envelopes.
        rise=.42 if arched else .15 if station else .23
        self.beam([(1.73,10.03,1.92,.26,.51),(2.28,10.68,1.86,.46,.54),
                   (2.79,11.06,1.93,.48,.51),(3.36,11.22,1.84+rise,.523,.53),
                   (4.11,11.25,1.92+rise,.53,.57),(4.86,11.22,1.84+rise,.523,.53),
                   (5.43,11.06,1.93,.48,.51),(5.85,10.67,1.86,.44,.54),
                   (6.14,10.05,1.92,.24,.51)],1,2,0)
        # Diagonal bearing struts between the dressed stone or steel footing
        # and the outboard bridge. Cross sections flare into both seats.
        for x,s in [(2.66,1),(5.54,-1)]:
            rings=[]
            for h,d,w,l in [(0,9.81,.32,.54),(.29,10.02,.35,.47),
                            (1.21,11.13,.205,.28),(1.54,11.29,.21,.33),
                            (1.79,11.21,.31,.39)]:
                rings.append([(x+s*(h-1.6)*.19+u*w,-d+l*v,h) for u,v in
                    [(-1,-.66),(-.6,-1),(.6,-1),(1,-.66),(1,1),(-1,1)]])
            self.loft(rings,self.tones[0],[self.tones[j] for j in (2,1,3,2)])
        lip=[(x,d+.435,z+.036,.096,.178) for x,d,z in [
            (2.21,10.61,1.86),(2.87,11.12,1.93),(3.4,11.22,1.84+rise),
            (4.11,11.25,1.92+rise),(4.82,11.22,1.84+rise),
            (5.35,11.12,1.93),(5.98,10.59,1.86)]]
        self.beam(lip,0,2,4)
        if world in ('observatory','frost','forge'):
            # Folded solar slats, overlapping de-icing shutters, or an
            # open furnace grille with the fire visible between its vanes.
            n,lean,width=({'observatory':(7,.122,.151),'frost':(6,-.139,.203),
                           'forge':(5,.066,.132)})[world]
            for i in range(n):
                u=(i/(n-1)-.5)*2
                x=4.11+u*1.23
                d=11.26-.16*u*u
                h=2+rise-.19*u*u
                if world=='forge':
                    self.cuff(x,d,h-.22,[(0,.214,0),(.18,.235,2),(.246,.191,0),(.215,.15,4)])
                self.loft([[(x+dx+width*a,-d+r*b,h+z) for a,b in
                          [(-1,-.8),(-.73,-1),(.73,-1),(1,-.8),(1,.8),(.73,1),(-.73,1),(-1,.8)]]
                          for z,r,dx in [(-.175,.397,0),(.042,.405,lean*.4),
                               (.20+.083*cos(i*1.5),.355,lean),(.229+.083*cos(i*1.5),.315,lean+.01)]],
                          self.tones[0],[self.tones[j] for j in (1,2,1 if world=='frost' else 3)])
        elif world in ('abyss','shipyard'):
            # Domed pressure hatches or the staggered capstans at the yard.
            for i in (-1,0,1):
                x=4.11+.87*i
                d=11.22-.065*abs(i)
                h=1.89+rise-.134*abs(i)
                if world=='abyss':
                    self.cuff(x,d,h-.1,[(0,.377,0),(.18,.408,1),(.258,.372,2),
                            (.26,.287,2),(.234,.246,0),(.31,.194,3),(.348,.077,4)],10)
                else:
                    self.cuff(x,d,h-.1,[(0,.32,0),(.15,.359,1),(.241,.313,3),(.254,.231,2),
                            (.44,.212,0),(.45,.32,3),(.52,.318,2),(.532,.133,1)],8)
        elif world=='grotto':
            for i in range(-3,4):
                x=4.11+.391*i
                h=2.19-.029*i*i
                d=11.22-.015*i*i
                height=(.59,.47,.77,.31)[abs(i)]
                self.lathe([(x+i*dx,-d+y,h+z,r,r,a) for dx,y,z,r,a in [
                    (0,0,-.268,.167,0),(.014,0,.14,.208,.24),
                    (.044,.06,height*.72,.177,.34),(.061,.094,height,.022,.52)]],
                    self.tones[0],5,bands=[self.tones[j] for j in (2,3,4 if i%2 else 2)])
        else:
            # Folded palm fronds around a sun dial, or a stack of enamel
            # roof tiles opening towards the sanctuary's suspended lights.
            for side in (-1,1):
                for i in range(3):
                    x=4.11+side*(.21+.344*i)
                    d=11.23-.031*i*i
                    h=2.29-.048*i*i
                    for k in (-1,1):
                        self.blade([(x+side*u,-d+k*v,h+z,w,t) for u,v,z,w,t in [
                            (-.169,0,-.128,.076,.059),(.032,.127,.097,.18,.126),
                            (.26,.237,.21,.133,.107),(.55,.282,.258,.012,.018)]],
                            self.tones[3 if world=='heliostat' or i%2 else 1],self.tones[2])
            self.cuff(4.11,11.25,2.1,[(0,.284,0),(.19,.331,2),(.35,.225,1),
                        (.406,.284,2),(.494,.189,4)],10)

    def build(self,world):
        self.tones=[paint('Span '+str(i),tuple((int(c[j:j+2],16)/255)**2.2 for j in (0,2,4)))
                    for i,c in enumerate(paints[world])]
        self.half(world)
        cut=len(self.vertices)
        self.half(world)
        self.vertices[cut:]=[(-x,y,z) for x,y,z in self.vertices[cut:]]
        obj=self.object(world+'-span')
        finish_surface(obj,reach=.37)
        mesh=obj.data
        uv=mesh.uv_layers.new(name='Surface slot')
        colors=mesh.color_attributes['Baked cavity']
        for face in mesh.polygons:
            coat=mesh.materials[face.material_index]
            tone=self.tones.index(coat)
            for i in face.loop_indices:
                a=colors.data[i].color[0]
                colors.data[i].color=tuple(v*a for v in coat.diffuse_color[:3])+(1,)
                uv.data[i].uv=(tone,0)
        mesh.materials.clear()
        mesh.materials.append(paint('Span '+world,(1,1,1),.31,.39))
        folder=MODELS/'scenery'
        export_model(obj,2200,folder)
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(obj.name+'.blend')),compress=True)


if __name__=='__main__':
    bpy.context.preferences.filepaths.save_version=0
    for world in paints:
        reset_scene()
        Bridge().build(world)
