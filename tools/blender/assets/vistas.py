"""Silhouette landmarks for the eight original regions. Use Blender -b -P this_file.
Coordinates are surveyed against campaign-worlds, not camera billboards.
Local +Z is up. The facade looks down -Y, converted to Three +Z at export.
"""
from importlib import import_module
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).parent))
halls=import_module('court-halls')
kit=halls.kit
from scenic_joints import Bearings
rig=Bearings(kit)
place,drive=rig.place,rig.drive
box,post,pole=kit.box,kit.post,kit.pole
plate,ring,disk,arc=halls.plate,halls.ring,halls.disk,halls.arc
egg=halls.canopies.life.egg
tones={**halls.palette,'Glint':'afeaff','Orange':'fc6e21','Aubergine':'3c1f56',
       'Quartz':'bf88ff','Opal':'729cd8','Tin':'6082a8','Beam':'faac62',
       'Mortar':'746460','Brine':'196179','Ice':'c5e9ff','Sapphire':'244382',
       'Eaves':'602d49','Jade':'306d60','Olive':'709632','Pane':'347d86'}
luminous={'Glint':1.26,'Beam':1.38,'Orange':1.08,'Arc':1.23,'Quartz':.26,'Ice':.09}


def platform(z,w,d,base,stone,trim):
    # The abutments continue through the irregular banks, down into solid rock.
    for s in (-1,1):
        for k in (-1,1):
            x=s*(w/2-.91)
            y=k*(d/2-.92)
            post(x,y,[(base,1.26),(z-1.6,.79),(z-1.16,.83),(z-.65,1.08)],stone,8)
            post(x,y,[(z-1.25,.913),(z-1.04,.92)],trim,8)
        box(s*(w/2-.91),0,z-1.04,1.48,d-.34,.51,stone,.09)
    plate(0,0,z-.74,w,d,.58,.68,stone)
    plate(0,0,z-.193,w+.21,d+.22,.22,.71,trim)


def heliostat():
    # The winter garden at the upper end of the irrigation terrace.
    with place(-28.2,-7.91,-8.44,1.42):
        platform(0,10.66,6.8,-11,'Mortar','Ivory')
        for s in (-1,1):
            for i in range(7):
                box((i-3)*1.484,s*2.813,0,1.47,.74,1.26,'Porcelain',.088)
            box(0,s*2.81,1.18,10.47,.91,.26,'Ivory',.061)
            for i in range(6):
                with place((i-2.5)*1.61,s*2.83,1.43):
                    box(0,0,0,1.54,.169,2.36,'Pane')
                    for j in (-1,0,1):
                        box(j*.45,0,0,.079,.273,1.67,'Jade')
                    arc(0,-.165,1.64,.681,.105,0,pi,.322,'Brass',9)
            for i in range(7):
                post((i-3)*1.61,s*2.83,[(1.36,.196),(1.67,.184),(3.34,.138),(3.64,.249)],'Ivory',7)
            box(0,s*2.83,3.54,10.36,.57,.292,'Brass',.06)
        # Convex glass panes, continuous meridians, gilded ridge vent.
        for i in range(10):
            def strip(t):
                return [(x,r*cos(t),3.74+r*sin(t)) for x,r in
                        [(-4.83,2.75),(-4.83,2.86),(4.83,2.86),(4.83,2.75)]]
            kit.mesh.loft([strip(pi*i/10),strip(pi*(i+1)/10)],kit.colors['Pane' if i%3 else 'Jade'])
        for j in (2,4,6,8):
            t=j*pi/10
            pole([(s*4.86,2.87*cos(t),3.74+2.87*sin(t)) for s in (-1,1)],.067,'Brass',6)
        for i in range(-3,4):
            x=i*1.61
            pole([(x,2.872*cos(j*pi/16),3.74+2.872*sin(j*pi/16)) for j in range(17)],.094,'Brass',7)
        for s in (-1,1):
            with place(s*4.812,0,0,s*pi/2):
                disk(0,.121,3.74,2.772,.214,'Jade',24)
                ring(0,-.147,3.74,2.03,.095,'Brass')
                for i in range(12):
                    t=i*pi/6
                    pole([(r*cos(t),-.169,3.74+r*sin(t)) for r in (.287,2.72)],.066,'Brass',5)
                disk(0,-.163,3.74,.458,.14,'Beam',10)
                # The fanlight doubles as a ventilator. A broad gilded
                # bezel holds the axle well clear of the glass tracery.
                ring(0,-.327,3.74,1.42,.109,'Ivory',24)
                disk(0,-.244,3.74,.23,.347,'Iron',12)
                with drive((0,-.489,3.74),(0,1,0),s*.592):
                    for j in range(6):
                        a=j*pi/3
                        def leaf(r,w,b,d):
                            return [(r*cos(a)-u*sin(a),v,3.74+r*sin(a)+u*cos(a))
                                    for u,v in ((b-w,d),(b,d-.122),(b+w,d+.07),(b,d+.091))]
                        kit.mesh.loft([leaf(.133,.086,0,-.481),leaf(.811,.314,.11,-.484),
                                       leaf(1.184,.198,.346,-.503),leaf(1.229,.029,.515,-.562)],
                                      kit.colors['Brass' if j%2 else 'Ivory'])
                    disk(0,-.456,3.74,.309,.241,'Beam',12)
                box(0,0,.02,2.72,.47,2.55,'Jade')
                for j in (-1,1):
                    box(j*.55,-.28,.04,.96,.16,2.41,'Maple',.039)
            for j in range(10):
                x=(j-4.5)*1.029
                egg(x,s*3.13,1.05,.67,.491,.62+.24*cos(j*2.52),'Olive' if j%3 else 'Jade')
        box(0,0,6.56,10.47,.42,.3,'Brass',.061)
        # Two banks of roof vents. Each glass leaf stays on the ridge as
        # it opens, leaving the half-round stained glass visible below.
        for side in (-1,1):
            for i in range(-3,3):
                x=(i+.5)*1.61
                pole([(x-.68,.18*side,6.82),(x+.68,.18*side,6.82)],.091,'Gold',7)
                with drive((x,.18*side,6.82),(side,0,0),.43+.031*i,.275):
                    for j in (-1,1):
                        pole([(x+.684*j,.18*side,6.82),(x+.684*j,1.947*side,6.95)],.055,'Brass',6)
                    for a,b in ((.18,.44),(.46,1.63),(1.65,1.94)):
                        kit.mesh.loft([[(x+dx,y*side,6.8+dz+y*.072)
                                       for dx,dz in ((-.68,0),(.68,0),(.68,.079),(-.68,.079))]
                                       for y in (a,b)],kit.colors['Pane' if a==.46 else 'Gold'])
                    box(x,side*1.95,6.89,1.51,.131,.138,'Ivory',.034)
        for x in (-4.86,0,4.86):
            post(x,0,[(6.71,.265),(7.22,.141),(7.47,.347),(8.11,.031)],'Gold',8)


def grotto():
    # A broken resonator cradle follows the calcite fault. The tips are
    # sheared hexagonal facets with a separate bevel on each fracture.
    with place(-7,34,-10.72,-.12):
        for s in (-1,1):
            post(5*s,0,[(-13,3.21),(-.74,2.62),(2.47,2.14),(3.41,1.68)],'Aubergine',7)
            post(5*s,0,[(2.09,2.19),(2.41,2.26),(2.66,1.91)],'Tin',7)
            for j in range(11):
                x=s*(3.92+j*.365)
                y=-1.42-.9*cos(j*1.87)
                w=.54+.29*sin(j*.91)
                h=2.21+2.79*(.6+.5*sin(j*2.64))+.18*j
                kit.mesh.lathe([(x,y,-3,w,w),(x+.057*s*h,y,h*.76,w*.79,w*.77),
                                (x+.115*s*h,y+.11,h,w*.075,w*.054)],
                                kit.colors['Quartz'],6,bands=[kit.colors['Sapphire' if j%2 else 'Aubergine'],kit.colors['Quartz']])
        arc(0,-.68,2.82,4.53,1.16,-.05,pi+.05,1.36,'Aubergine',32)
        arc(0,-.725,2.82,4.73,.16,-.05,pi+.05,.08,'Glint',32)
        for i in range(17):
            t=pi*i/17
            arc(0,-.9,2.82,5.02,.92,t+.012,t+.166,1.82,'Sapphire' if i%3 else 'Opal',4)
        for i in range(-4,5):
            x=i*.819
            z=2.89+(4.56**2-x*x)**.5
            w=.49-.025*abs(i)
            tip=z-(4.31-.731*abs(i))
            # Rock in the free plane perpendicular to the row of prisms.
            with drive((x,0,z),(1,0,0),1.19+i*.076,.196):
                post(x,0,[(tip,.026),(tip+.91,w*.81),(z,w)],'Quartz',6)
                for j in range(3):
                    with place(x,0,0,j*tau/3):
                        pole([(0,-.116,tip+.31),(0,-w*.731,tip+.92),(0,-w*.818,z-.28)],
                             .039,'Glint' if (i+j)%3==0 else 'Opal',5)
                post(x,0,[(tip+.85,w*.86),(tip+.985,w*.88)],'Glint' if i%2 else 'Ice',6)
            post(x,0,[(z-.49,w),(z-.34,w+.026),(z+.21,w+.013)],'Brass',6)
        for i in (-1,0,1):
            t=pi*.5+i*.62
            x,z=5.56*cos(t),2.82+5.56*sin(t)
            disk(x,-.81,z,.685,.34,'Aubergine',8)
            disk(x,-1.15,z,.429,.073,'Glint',8)
            # Faceted sockets and a dark outer rim frame each opal.
            ring(x,-1.17,z,.574,.073,'Brass',12)
            for s in (-1,1):
                u=t+.156*s
                pole([(r*cos(u),-.948,2.82+r*sin(u)) for r in (4.997,5.92)],.088,'Opal',5)
        # A crown of irregular geodes grows directly out of the ring.
        for i in range(-5,6):
            a=pi*.5+i*.214
            r=5.61
            h=1.09+.622*cos(i*2.691)+.75*(1.-abs(i)/5.)
            def shard(d,w,b):
                return [(d*cos(a)-sin(a)*(b+w*cos(t*pi/3)),w*sin(t*pi/3),
                         2.82+d*sin(a)+cos(a)*(b+w*cos(t*pi/3))) for t in range(6)]
            kit.mesh.loft([shard(r,.466,0),shard(r+h*.65,.391,.052),shard(r+h,.061,.17)],
                          kit.colors['Quartz'],[kit.colors['Sapphire' if i%2 else 'Opal'],kit.colors['Quartz']])


def frost():
    # A split ice-blue telescope dome on four legs drilled into the divide.
    with place(14.32,-25,-9.63,-2.81):
        platform(0,8.92,7.63,-13,'Pewter','Glacier')
        post(0,0,[(0,3.327),(.42,3.47),(.87,2.966),(2.83,2.966),(3.15,3.467)],'Pewter',24)
        for j in range(12):
            with place(0,0,0,j*pi/6):
                box(0,-2.98,1.01,1.14,.064,1.47,'Tin',.027)
                box(0,-3.04,1.85,.89,.108,.395,'Glint' if j%3 else 'Beam')
                box(.727,-3.066,.74,.223,.43,2.12,'Glacier',.079)
        for z,r,c in ((.42,3.492,'Orange'),(2.64,3.24,'Ice'),(3.12,3.54,'Orange'),(3.41,3.67,'Obsidian')):
            post(0,0,[(z,r),(z+.29,r)],c,24)
        # Spherical shells cut on planes x=+/-0.87, leaving an actual slit.
        for s in (-1,1):
            def seam(t,r):
                return [(s*r*cos(t),r*sin(t)*cos(a*pi/18),3.69+r*sin(t)*sin(a*pi/18)) for a in range(19)]
            for j in range(6):
                a=.04+.213*j
                b=a+.212
                kit.mesh.loft(list(zip(*[seam(t,r) for t,r in [(a,3.347),(a,3.586),(b,3.59),(b,3.348)]])),
                              kit.colors['Glacier' if j in (0,5) else 'Ice'])
            pole(seam(1.315,3.612),.123,'Orange',8)
            pole(seam(.878,3.61),.051,'Tin',6)
            pole([(s*3.47,0,3.69),(s*3.66,0,3.69)],.538,'Pewter',12)
            # Curved maintenance rails sit above the hemisphere. Divide
            # the snow shield into latitude bands using raised lock seams.
            for j in (3,6,9,12,15):
                a=j*pi/18
                pole([(s*3.607*cos(t),3.607*sin(t)*cos(a),3.69+3.607*sin(t)*sin(a))
                      for t in [.14+.117*u for u in range(11)]],.047,'Tin',5)
            for r,h,c in ((.41,3.72,'Ice'),(.261,3.84,'Tin'),(.136,3.88,'Orange')):
                pole([(s*(h-.139),0,3.69),(s*h,0,3.69)],r,c,12)
        with drive((0,0,4.01),(1,0,0),.331,.316):
            for a,b,r,c in ((0,3.92,.687,'Pewter'),(1.98,2.24,.816,'Glacier'),
                            (3.61,4.63,.808,'Orange'),(4.32,4.84,.858,'Pewter'),
                            (4.72,4.84,.892,'Ice'),(4.82,4.903,.69,'Glint')):
                pole([(0,-.852*t,4.01+.523*t) for t in (a,b)],r,c,20)
            for j in range(8):
                a=j*pi/4
                pole([(.693*cos(a),-.852*t+.36*sin(a),4.01+.523*t+.591*sin(a))
                      for t in (2.24,3.61)],.057,'Tin',6)
            pole([(0,-4.18,6.58),(0,-4.22,6.61)],.412,'Sapphire',16)
            pole([(.16,-4.244,6.55),(.16,-4.27,6.58)],.112,'Ice',9)
        for i in range(24):
            with place(0,0,0,i*pi/12):
                box(0,-3.544,3.15,.42,.142,.19,'Pewter',.026)
        for s in (-1,1):
            post(s*3.963,0,[(-.07,.116),(2.38,.096),(3.67,.043)],'Tin',7)
            post(s*3.963,0,[(3.65,.094),(3.88,.113)],'Beam',7)
            for j in range(5):
                y=(j-2)*1.568
                post(s*4.181,y,[(0,.092),(.91,.084)],'Orange',6)
            for z in (.37,.91):
                pole([(s*4.181,-3.14,z),(s*4.181,3.14,z)],.061,'Glacier',6)


def forge():
    # An inclined converter on trunnions. The channel runs to the adjacent
    # tapping furnace. Separate refractory lining and incandescent mouth.
    with place(25.15,-3.78,-12.07,-.97):
        platform(0,9.71,7.19,-10,'Obsidian','Bronze')
        for s in (-1,1):
            x=s*3.31
            for k in (-1,1):
                pole([(x,2.52*k,.08),(x,1.31*k,2.17),(x,.16*k,6.83)],.492,'Iron',7)
                pole([(x+.44*s,2.52*k,.08),(x+.44*s,.16*k,6.83)],.117,'Copper',6)
                box(x,2.41*k,.13,1.61,1.32,.68,'Bronze',.141)
            pole([(s*2.08,0,6.31),(s*4.283,0,6.31)],.631,'Tar',14)
            pole([(s*3.75,0,6.31),(s*4.08,0,6.31)],1.231,'Bronze',16)
            for i in range(12):
                a=tau*i/12
                pole([(s*x,.998*cos(a),6.31+.998*sin(a)) for x in (4.06,4.24)],.145,'Gold',5)
            # Recessed bull gears transmit the tilt around the trunnion.
            # The sign of the motion is shared with the vessel below.
            with drive((x,0,6.31),(1,0,0),.52,.41):
                with place(s*4.35,0,6.31,pi/2):
                    ring(0,0,0,1.192,.18,'Iron',22)
                    disk(0,.15,0,.495,.3,'Copper',12)
                    disk(0,.193,0,.237,.386,'Orange',10)
                    for j in range(8):
                        a=j*pi/4
                        pole([(r*cos(a),0,r*sin(a)) for r in (.362,1.24)],.107,'Gold',5)
                    for j in range(16):
                        a=j*pi/8
                        pole([(r*cos(a),0,r*sin(a)) for r in (1.19,1.51)],.166,'Bronze',5)
        first=len(kit.mesh.vertices)
        post(0,0,[(-4.52,.371),(-4.16,1.571),(-2.87,2.264),(1.72,2.486),(3.44,1.78),(4.36,1.641)],'Tar',20)
        for h,r,c in ((-3.54,2.05,'Bronze'),(-2.83,2.36,'Orange'),(-2.49,2.38,'Iron'),
                      (.39,2.52,'Bronze'),(1.48,2.57,'Orange'),(1.88,2.551,'Iron'),(3.66,1.894,'Copper')):
            post(0,0,[(h,r),(h+.212,r)],c,20)
        for i in range(12):
            with place(0,0,0,i*pi/6):
                pole([(0,-2.14,-3.42),(0,-2.392,-2.59),(0,-2.537,1.81),(0,-1.8,3.69)],.104,'Copper',6)
                box(0,-2.434,-1.915,.315,.104,1.62,'Orange',.04)
        post(0,0,[(4.33,1.783),(4.62,1.756),(4.64,1.349)],'Bronze',20)
        post(0,0,[(4.632,1.29),(4.66,1.338)],'Beam',20)
        for i in range(first,len(kit.mesh.vertices)):
            x,y,z=kit.mesh.vertices[i]
            kit.mesh.vertices[i]=(x,y*cos(.55)-z*sin(.55),6.31+z*cos(.55)+y*sin(.55))
        # Register after the rest tilt, around the actual pair of trunnions.
        with drive((0,0,6.31),(1,0,0),.52,.41,start=first):
            for j in range(20):
                a=j*tau/20
                def rim(r,z):
                    return (r*cos(a),r*sin(a)*cos(.55)-z*sin(.55),6.31+z*cos(.55)+r*sin(a)*sin(.55))
                pole([rim(1.71,4.49),rim(1.84,4.74),rim(1.61,4.88)],.123,'Iron',6)
            pole([(0,-sin(.55)*z,6.31+cos(.55)*z) for z in (4.657,4.695)],.847,'Orange',18)
        for x in (-1.84,1.84):
            box(x,0,0,.39,7.11,.84,'Iron',.059)
        # A continuous crucible trough with three narrow incandescent seams.
        box(0,0,.03,3.36,7.18,.182,'Tar')
        for i in (-1,0,1):
            box(i*.87,0,.19,.63,7.12,.071,'Orange' if i else 'Beam')
        for side in (-1,1):
            for i in range(5):
                box(side*1.83,i*1.31-2.62,.782,.512,.974,.159,'Bronze',.046)


def abyss():
    # Research bell inside a ribbed diving cage, held by two guide rails.
    with place(-9.24,29,-11.06,-.37):
        post(0,0,[(-13,4.98),(-1.73,3.73),(-1.25,4.43),(-.21,4.28),(.11,3.751)],'Brine',16)
        for s in (-1,1):
            x=s*3.61
            post(x,0,[(-.74,.619),(.78,.588),(1.4,.375),(7.13,.32),(7.76,.51),(8.64,.314)],'Tin',9)
            pole([(x,-.35,.67),(x,-.35,7.12)],.087,'Arc',5)
            pole([(x,0,7.91),(s*2.36,0,9.72),(s*.9,0,10.22),(0,0,10.22)],.244,'Brass',8)
            for j in range(3):
                y=1.54*(j-1)
                pole([(x*.89,y,-.55),(x*1.14,y,1.57),(x*1.23,y,1.63+j*.45)],.188,'Brine',6)
                egg(x*1.23,y,1.63+j*.45,.265,.251,.342,'Glint')
        # A long cable retracts through a fixed drum in the lintel.
        pole([(-.679,0,10.23),(.679,0,10.23)],.48,'Copper',12)
        for s in (-1,1):
            pole([(s*.61,0,10.23),(s*.781,0,10.23)],.664,'Tin',12)
        # The line moves by 0.815 m, so a drum of radius .5 m rocks
        # through 1.63 radians. Stagger the brass wire and the two rims.
        with drive((0,0,10.23),(1,0,0),-.581,1.63):
            for j in range(-3,4):
                x=j*.154
                pole([(x-.043,0,10.23),(x+.043,0,10.23)],.509,'Brass',14)
            for j in range(6):
                a=j*pi/3
                pole([(-.579,.516*cos(a),10.23+.516*sin(a)),(.579,.516*cos(a),10.23+.516*sin(a))],
                     .046,'Glint' if j==0 else 'Copper',6)
        pole([(0,0,6.26),(0,0,10.27)],.113,'Tar')
        for h,r,c in ((.05,4.38,'Brass'),(.312,4.01,'Arc')):
            post(0,0,[(h,r),(h+.25,r*.986)],c,20)
        lift=len(kit.mesh.vertices)
        post(0,0,[(1.61,2.92),(2.28,3.017),(2.54,2.72),(5.14,2.5),(6.56,1.56),(6.81,.69)],'Pane',20)
        for h,r,c in ((1.43,3.15,'Copper'),
                      (2.12,3.138,'Arc'),(5.41,2.517,'Brass'),(6.49,1.667,'Copper'),(6.79,.837,'Beam')):
            post(0,0,[(h,r),(h+.25,r*.986)],c,20)
        for i in range(8):
            with place(0,0,0,i*pi/4):
                if i%2==0:
                    disk(0,-2.192,3.937,1.191,.446,'Tar',16)
                    ring(0,-2.69,3.937,1.106,.151,'Brass',18)
                    for j in range(10):
                        t=j*pi/5
                        disk(1.083*cos(t),-2.722,3.937+1.083*sin(t),.086,.164,'Ice',6)
                    egg(0,-2.64,3.937,.912,.584,.927,'Aqua')
                    egg(-.29,-3.13,4.234,.169,.082,.177,'Glint')
                else:
                    pole([(0,-3.16,1.64),(0,-2.7,5.28),(0,-1.72,6.63),(0,-.52,6.97)],.148,'Brass')
                    pole([(0,-2.985,3.23),(0,-2.84,4.679)],.082,'Glint')
        for s in (-1,1):
            pole([(s*2.78,0,1.89),(s*3.62,0,1.89)],.404,'Brass',9)
        with drive((0,0,0),(0,0,1),.581,-.815,start=lift):
            post(0,0,[(6.85,.576),(7.45,.491),(7.78,.212)],'Iron',12)
            for k in range(8):
                with place(0,0,0,k*pi/4):
                    box(0,-3.088,1.51,.384,.23,.391,'Arc',.045)


def sanctuary():
    # A gilt lotus, opening behind the western meridian. The bearing feet
    # straddle the stair and wrap the surveyed gallery at y = -8.78.
    with place(27,-15,-8.78,-2.69):
        for side in (-1,1):
            x=4.62*side
            post(x,2.09,[(-13,1.23),(-.79,.964),(-.05,1.074),(.58,.92),
                         (1.21,.51),(3.88,.351),(4.19,.636)],'Eaves',9)
            pole([(x,2.09,3.95),(x,1.55,3.95),(x*.819,1.37,3.59)],.209,'Brass')
            for z in (.57,3.84):
                post(x,2.09,[(z,.793),(z+.18,.763)],'Gold',9)
        arc(0,1.84,3.91,4.18,.61,-.19,pi+.19,.46,'Eaves',30)
        arc(0,1.8,3.91,4.46,.112,-.22,pi+.22,.11,'Gold',28)
        for i in range(13):
            a=pi*i/12
            def petal(r,w,y):
                return [(r*cos(a)-u*sin(a),d,r*sin(a)+u*cos(a)+3.91)
                        for u,d in ((-w,y),(0,y-.26),(w,y),(0,y+.24))]
            r=5.75 if i%2 else 6.62
            kit.mesh.loft([petal(4.62,.243,2.13),petal(5.11,.61,2.12),petal(r,.047,1.82)],
                          kit.colors['Copper' if i%2 else 'Brass'])
            # Inset folded enamel. Each outer leaf retains a metal margin.
            kit.mesh.loft([petal(4.89,.083,1.874),petal(5.136,.343,1.94),
                           petal(r-.217,.018,1.778)],kit.colors['Opal' if i%2 else 'Eaves'])
            pole([(q*cos(a),y,3.91+q*sin(a)) for q,y in
                  ((4.73,1.657),(5.11,1.61),(r-.21,1.508))],.049,'Gold',5)
            egg(4.49*cos(a),1.79,3.91+4.49*sin(a),.16,.128,.16,'Beam')
            if i%3==0:
                x,h=3.98*cos(a),3.91+3.98*sin(a)
                with drive((x,2.07,h+.364),(0,1,0),1.41+.082*i,.267):
                    pole([(x,2.07,h+.364),(x,2.07,h-.53)],.051,'Brass',5)
                    post(x,2.07,[(h-1.11,.112),(h-.87,.302),(h-.6,.19),(h-.48,.069)],'Beam',6)
                    post(x,2.07,[(h-1.17,.179),(h-1.05,.249)],'Gold',7)
                    pole([(x,2.07,h-1.1),(x,2.07,h-1.57)],.053,'Copper',6)
                    egg(x,2.07,h-1.59,.131,.131,.245,'Glint')


def observatory():
    # Collector petals wired into the underside of the relay crown.
    with place(25,5,-7,.1):
        post(0,0,[(-4.64,.48),(-4.18,1.17),(-3.64,1.18),(-1.88,1.46),
                  (-1.57,2.1),(.89,2.08)],'Pewter',18)
        for h,r in ((-3.74,1.24),(-2.01,1.83),(-.89,2.28)):
            post(0,0,[(h,r),(h+.128,r)],'Arc',18)
        for i in range(10):
            with place(0,0,0,i*tau/10):
                pole([(0,-1.23,-3.01),(0,-5.65,-1.58),(0,-8.56,-1.58)],.212,'Iron',7)
                for side in (-1,1):
                    pole([(0,-4.41,-1.86),(side*1.41,-6.49,-1.58),(side*1.41,-9.6,-1.58)],.096,'Tin')
                for j in range(2):
                    y=-6.93-j*1.843
                    plate(0,y,-1.51,3.124,1.78,.208,.26,'Tin')
                    for s in (-1,1):
                        for t in (-1,1):
                            plate(.748*s,y+.399*t,-1.28,1.358,.72,.088,.103,'Sapphire')
                    box(0,y,-1.21,.059,1.51,.045,'Brass')
                box(0,-9.8,-1.42,1.94,.165,.11,'Arc' if i%2 else 'Beam')
                if i%2==0:
                    pole([(0,-7.01,-1.42),(0,-6.78,1.23),(0,-5.24,2.38)],.159,'Pewter',6)
                else:
                    # Interleaved cryogenic lines bypass the tracker mast.
                    for s in (-1,1):
                        x=s*1.168
                        pole([(0,-4.76,-1.55),(x,-6.063,-1.81),(x,-9.41,-1.81),
                              (0,-9.41,-1.56)],.153,'Tin',7)
                        for y in (-6.62,-8.92):
                            pole([(x,y,-1.81),(x,y-.163,-1.81)],.193,'Beam',8)
                # Tracking panels extend out from the fixed collector skirt.
                pole([(0,-9.41,-1.56),(0,-10.51,-1.32),(0,-10.51,.97)],.219,'Tin',7)
                pole([(-2.01,-10.51,.94),(2.01,-10.51,.94)],.173,'Pewter',8)
                with drive((0,-10.51,.94),(1,0,0),.237+.014*i,.61):
                    for s in (-1,1):
                        x=s*1.14
                        plate(x,-10.51,.94,2.18,3.29,.116,.135,'Tin')
                        for k in range(6):
                            y=-11.822+.528*k
                            for j in (-1,1):
                                plate(x+.491*j,y,1.049,.896,.468,.084,.052,'Sapphire')
                            box(x,y,1.118,.044,.52,.034,'Opal')
                        box(x,-12.13,.91,1.62,.092,.116,'Beam' if i%3 else 'Arc')
                        for k in (-1,1):
                            box(x+k*1.041,-10.51,1.042,.059,3.036,.077,'Brass')
                            box(x,-10.51+k*.781,.881,2.046,.154,.113,'Pewter')


def shipyard():
    # A cantilever from the starboard side of the drydock. Crossmembers
    # carry an open engine test stand and its heat shielding.
    with place(33.2,2.4,-4.08):
        for s in (-1,1):
            for h in (-.58,.26):
                pole([(s*.86,-.74,h),(s*.86,-5,h),(-5.41+s*.86,-9.41,h)],.214,'Pewter',6)
            for i in range(6):
                a=i/6
                x=-a*5.41+s*.86
                y=-5.-a*4.41
                pole([(x,y,-.55),(x-.451,y-.367,.27),(x-.902,y-.735,-.55)],.107,'Orange',5)
        for i in range(5):
            box(0,-1.21-i*.92,-.03,1.96,.14,.24,'Tin')
    with place(27.79,-7.01,-4.08,-1.09):
        plate(0,0,-.8,7.38,6.52,1.2,.646,'Pewter')
        plate(0,0,.37,7.61,6.614,.195,.64,'Tin')
        plate(0,0,.55,7.11,6.18,.094,.53,'Obsidian')
        for s in (-1,1):
            box(0,s*3.13,.524,5.67,.152,.093,'Copper',.029)
            for j in range(9):
                box((j-4)*.577,s*3.159,.486,.326,.197,.191,'Orange' if j%2==0 else 'Tar')
                box(s*3.33,(j-4)*.61,.632,.418,.477,.076,'Pewter',.032)
            box(s*3.19,0,-.771,.38,5.76,.137,'Iron')
            pole([(s*3.52,-2.62,.62),(s*3.52,-2.62,1.29),(s*3.52,2.62,1.29),
                  (s*3.52,2.62,.62)],.077,'Copper',6)
        for s in (-1,1):
            box(s*2.51,0,.47,.649,5.61,.456,'Tin',.12)
            for j in range(4):
                box(s*2.51,1.21*j-1.89,.81,.41,.69,.172,'Orange',.04)
        for j in range(3):
            y=(j-1)*2.21
            for s in (-1,1):
                pole([(s*2.51,y,.81),(s*2.491,y,2.81),(s*1.59,y,4.76),
                      (s*.89,y,5.074)],.219,'Tin',7)
                pole([(s*2.32,y-.16,2.81),(s*1.526,y-.16,4.56)],.065,'Beam',6)
                box(s*2.49,y,.93,.62,.65,.71,'Iron',.094)
            disk(0,y+.87,2.62,1.42,1.861,'Iron',18)
            ring(0,y-.97,2.62,1.53,.152,'Copper',22)
        for i in range(12):
            a=tau*i/12
            pole([(1.41*cos(a),y,2.62+1.41*sin(a)) for y in (-2.53,2.86)],.11,'Pewter',5)
        disk(0,-3.165,2.62,1.209,.067,'Obsidian',18)
        ring(0,-3.271,2.62,.92,.16,'Arc',22)
        # Flared exhaust shroud. Individually folded heat shields follow
        # the fan but stay clear of its entire swept disc.
        for i in range(12):
            a=i*pi/6
            def shroud(r,d,w):
                return [(q*cos(a+t),d,2.62+q*sin(a+t)) for q,t in
                        ((r,-w),(r+.121,-w),(r+.121,w),(r,w))]
            kit.mesh.loft([shroud(1.451,-3.16,.244),shroud(1.357,-3.61,.232),
                           shroud(1.218,-3.88,.171)],kit.colors['Tin' if i%3 else 'Copper'])
            pole([(r*cos(a),y,2.62+r*sin(a)) for r,y in ((1.281,-3.746),(1.24,-3.896))],
                 .081,'Arc',6)
        with drive((0,-3.32,2.62),(0,1,0),1.04):
            for i in range(9):
                a=tau*i/9
                def fin(r,t,d):
                    return [(r*cos(a+t+q),y,2.62+r*sin(a+t+q)) for q,y in
                            ((0,d),(.32,d+.072),(.32,d+.15),(0,d+.076))]
                kit.mesh.loft([fin(.283,0,-3.44),fin(.61,.26,-3.45),fin(1.04,.49,-3.435)],
                              kit.colors['Ice' if i%3==0 else 'Tin'])
            disk(0,-3.242,2.62,.368,.31,'Pewter',14)
            disk(0,-3.541,2.62,.197,.075,'Arc',12)


def build(model):
    kit.reset_scene()
    kit.mesh=kit.Sculpture()
    kit.colors={}
    for name,color in tones.items():
        halls.canopies.life.towns.pigment(name,color)
    model()
    name='vista-'+model.__name__
    obj=kit.mesh.object(name)
    kit.finish_surface(obj,reach=.91)
    data=obj.data
    tint=data.color_attributes['Baked cavity']
    uv=data.uv_layers.active
    uv.name='Roughness and metalness'
    control=data.uv_layers.new(name='Emission and occlusion')
    mat=kit.paint('Vista',(1,1,1),.124,.58)
    data.materials.append(mat)
    for poly in data.polygons:
        if poly.area<1e-8:raise ValueError(f'{name}: collapsed face {poly.index}')
        src=data.materials[poly.material_index]
        glow=luminous.get(src.name,0)
        metal=src.name in halls.gilt or src.name in ('Pewter','Tin','Gold','Sapphire')
        rough=.227 if src.name in ('Pane','Quartz','Aqua','Ice','Sapphire') else .365 if metal else .715
        for j in poly.loop_indices:
            value=tint.data[j].color[0]
            tint.data[j].color=(*((1 if glow else value)*c for c in src.diffuse_color[:3]),1)
            uv.data[j].uv=(rough,.52 if metal else .94)
            control.data[j].uv=(glow,1-value)
        poly.material_index=data.materials.find(mat.name)
    data.calc_loop_triangles()
    print(f'VISTA {name} {len(data.loop_triangles)} triangles',flush=True)
    folder=kit.MODELS/'scenery'/'vistas'
    rig.export(obj,folder)


if __name__=='__main__':
    regions={f.__name__:f for f in (observatory,shipyard,grotto,heliostat,frost,forge,abyss,sanctuary)}
    for region in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or regions:
        build(regions[region])
