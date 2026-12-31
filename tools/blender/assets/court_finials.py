"""Architectural details fitted to the elevations in court-districts.py.
Dimensions are in Blender metres. Every run sits on a surveyed district part
and rotates with its parent shore. Exported in the ridgeline paint batches.
"""
from math import cos, sin, tau, pi

# Deep trim, facing, polished ridge, inlaid ornament.
PAINT={
 'japan':('202331','a92e20','eca04c','f8d8a0'),
 'greece':('344376','4571a3','ffe6ba','ce983c'),
 'rome':('451a19','9d3531','edb879','ffcd55'),
 'nordic':('352939','8f553c','ddeffe','eeac50'),
 'cyber':('131634','413880','93bad2','ca357d'),
 'steam':('422a27','904321','e8ab57','318586'),
 'springs':('834446','fc6476','fff3bc','6de9e3'),
 'ink':('100a28','384987','ffcc36','f55528'),
}


def finish(region,kit,paint):
    for i,c in enumerate(PAINT[region]):
        paint('Fitting'+str(i),c)
    dark,body,edge,inset=['Fitting'+str(i) for i in range(4)]
    box,post,pole,place=kit.box,kit.post,kit.pole,kit.place

    def shrine(k):
        # Curled bronze ends follow the ridge cap of the top watch house.
        with place(15 if k%2 else -12,34,0,.14*k):
            with place(0,0,9.87+2*2.76,0,.97):
                for side in (-1,1):
                    pole([(side*x,0,h) for x,h in (
                        (1.36,3.55),(2.28,3.61),(2.65,3.98),(2.63,4.35),(2.42,4.56))],.109,edge,6)
                    for x in (1.81,2.14):
                        post(side*x,0,[(3.51,.107),(3.81,.06),(3.96,.012)],inset,6)
                post(0,0,[(3.45,.34),(3.76,.293),(3.95,.137),(5.4,.03)],dark,7)
                for j in range(3):
                    h=3.98+.38*j
                    post(0,0,[(h,.36-.06*j),(h+.16,.116)],edge,7)
        # Three pairs of hanging lanterns under the eaves on the bridge.
        with place(5.2,25.72,6.89,0,.78):
            for y in (-1.36,1.36):
                for x in (-1.56,0,1.56):
                    post(x,y,[(1.29,.125),(1.39,.19),(1.91,.198),(2,.13)],inset,7)
                    post(x,y,[(1.93,.245),(2.12,.096),(2.6,.049)],body,6)
                    post(x,y,[(1.18,.117),(1.31,.154)],dark,5)

    def temple(k):
        # A continuous painted frieze facing the water. Acroteria terminate
        # the ridge and both eaves on the *short* ends of each colonnade.
        def crest(bays,h):
            x=bays*.8+.57
            for sign in (-1,1):
                box(0,sign*1.043,h-.05,2*x-.43,.085,.29,dark)
                for i in range(bays+1):
                    box(1.6*(i-bays*.5),sign*1.106,h-.01,.25,.075,.22,inset)
                for y in (-1.36,1.36):
                    pole([(sign*x,y,h+.32),(sign*x,0,h+1.23)],.093,edge,6)
                    post(sign*(x-.12),y*.9,[(h+.28,.15),(h+.66,.14),(h+.83,.025)],inset,6)
                for i in (-1,0,1):
                    pole([(sign*(x-.12),0,h+1.17),(sign*(x-.12),.37*i,h+1.79-.19*abs(i))],
                         .125 if not i else .09,inset,6)
        with place(0,26.8,7,.08*(k-2)):
            crest(8,3.88+(k%2)*.74)
        with place(-19.1,38.2,12,.36):
            crest(4,4.21)

    def aqueduct(k):
        # Stone coping over the covered conduit. A drainage opening sits
        # directly over each pier, with a keystone underneath.
        with place(0,26.1,14.48 if k%2==0 else 10.15,.07*(k-1)):
            for sign in (-1,1):
                box(0,.61*sign,.14,22.64,.26,.27,edge,.035)
                for i in range(8):
                    x=(i-3.5)*3.12
                    box(x,.66*sign,.109,.53,.29,.45,body)
                    box(x,.827*sign,.21,.23,.08,.23,dark)
        with place(13.45,27,0,.26):
            for j in range(4):
                with place(0,0,0,j*pi/2):
                    pole([(3.19,3.19,13.69),(.46,.46,15.95)],.099,edge,6)
                    for u in (-2.32,2.32):
                        box(u,-2.62,7.63,.37,.31,5.63,edge,.07)
                    box(0,-2.67,7.7,1.4,.13,2.76,body)
                    for u in (-.43,.43):
                        box(u,-2.76,7.81,.107,.095,2.51,inset)
                    pole([(-.42,-2.77,9.73),(0,-2.77,8.52),(.42,-2.77,9.73)],.071,inset,5)
            post(0,0,[(15.79,.49),(16.14,.42),(16.33,.24),(17.16,.045)],inset,8)

    def longhall(k):
        # Overlapping timber gable boards, carved tips and a snow comb.
        with place(-1.64,25.55,0,.065*k):
            for house in (-1,1):
                with place(house*2.39,0,6.08):
                    for direction in (-1,1):
                        y=direction*3.13
                        for side in (-1,1):
                            pole([(side*2.52,y,2.54),(-side*.28,y,6.59),(-side*.73,y,6.72),
                                  (-side*.85,y,7.19)],.127,body,6)
                            pole([(side*2.18,y,2.55),(0,y,5.69)],.069,inset,5)
                            pole([(-side*.77,y,6.86),(-side*1.04,y,7.16)],.073,inset,5)
                        box(0,y,2.56,4.83,.21,.17,dark)
                    pole([(0,-3.04,6.28),(0,3.04,6.28)],.129,edge,7)
                    # The outside gable is visible when looking across the
                    # fjord. Narrow planks step down beneath the two rafters.
                    for j in range(6):
                        z=2.76+j*.46
                        half=(6.12-z-.34)/1.44
                        box(0,3.094,z,2*half,.092,.397,body if j%2 else dark)
                    for j in range(4):
                        d=.45+j*.54
                        for side in (-1,1):
                            pole([(d*side,y,6.192-1.433*d) for y in (-3.05,3.05)],.071,dark,5)

    def interchange(k):
        y=25.31
        # Back and crown of the suspended station above the tram line.
        # A continuous service rail and repeaters follow the ticket bays.
        h=13+1.08*(k%2)
        box(0,y+.89,h+2.38,27.78,.094,.084,body)
        for i in range(12):
            x=(i-5.5)*2.33
            box(x,y,h+2.36,2.214,1.52,.087,dark)
            box(x,y-.68,h+2.423,2.11,.073,.059,edge)
            box(x,y+.935,h+.77,1.93,.115,.76,dark)
            box(x,y+1.01,h+.93,1.63,.081,.38,'Bloom' if i%4==1 else body)
            box(x,y+.51,h+2.429,1.96,.14,.064,'Tip' if i%3==1 else body)
            if i%3==2:
                for u in (-.61,-.3,0,.3,.61):
                    box(x+u,y-.16,h+2.426,.154,.53,.093,body)
        for sign in (-1,1):
            with place(sign*14.77,y,0):
                # Bright slots continue around the blind face of each lift
                # tower, in the gaps between the five existing floor slabs.
                for side in range(4):
                    with place(0,0,0,side*pi/2):
                        for i in range(5):
                            z=7.95+1.69*i
                            box(0,-2.24,z,2.92,.17,.7,dark)
                            box(-.59,-2.353,z+.18,1.45,.083,.24,'Tip' if (i+side)%3==1 else body)
                            box(.81,-2.353,z+.18,.81,.083,.24,'Bloom' if i%2 else edge)
                        box(1.55,-2.16,7.12,.136,.17,9.14,inset)
                post(0,0,[(16.48,.89),(16.76,.69),(17.28,.6)],body,8)
                for z in (16.88,17.16):
                    post(0,0,[(z,.67),(z+.083,.66)],'Tip',8)

    def pipeway(k):
        # Diagonal struts carry the overhead mains between pylons.
        h=11+1.08*(k%2)
        with place(0,25.31,h):
            for sign in (-1,1):
                for i in (-1,1):
                    with place(sign*6,i*.81,0):
                        for z in (-.13,-1.23):
                            box(0,0,z,9.14,.21,.16,body)
                        for j in range(7):
                            x=-4.49+j*1.28
                            pole([(x,0,-1.17 if j%2 else -.072),(x+1.28,0,-.072 if j%2 else -1.17)],.109,edge,5)
            # Inspection lamps bracket the fixed central support.
            for s in (-1,1):
                box(0,1.04*s,-.79,2.99,.29,.87,dark,.08)
                for j in range(3):
                    box(j*.87-.87,1.207*s,-.56,.64,.11,.24,'Tip')

    def orchard(k):
        # Scalloped borders hug the grass ledge. The vertical striped
        # collars fit the radial profile of the candy aqueduct's piers.
        with place(0,25.15,0,.052*(k-2)):
            for x in (-6.98,0,6.98):
                post(x,0,[(7.68,2.4),(7.98,2.38)],body,10)
                post(x,0,[(8.46,2.34),(8.64,2.32)],inset,10)
                for i in range(10):
                    a=i*tau/10
                    with place(x+2.087*cos(a),2.087*sin(a),0,a):
                        post(0,0,[(8.73,.11),(9.11,.312),(9.46,.32)],edge,6)
                        post(.23,0,[(9.73,.151),(10.09,.32),(10.33,.131)],body if i%2 else inset,6)

    def gazette(k):
        # The news district has accessible back faces. Wrap all four
        # setbacks in gold with illuminated ribbon windows and radio masts.
        for sign in (-1,1):
            with place(sign*13,25.07,0):
                for side in range(4):
                    with place(0,0,0,side*pi/2):
                        for j in range(4):
                            z=14.87+j*.75
                            width=2.57-j*.59
                            depth=(3.91-j*.69 if side%2 else 4.16-j*.64)*.5
                            box(0,-depth,z+.06,width,.121,.104,edge)
                            box(0,-depth,z+.239,width,.097,.341,dark)
                            if side!=0:
                                for i in (-1,0,1):
                                    box(i*width*.315,-depth-.067,z+.291,width*.239,.075,.201,
                                        'Tip' if (i+j+side+k)%4 else body)
                        for x in (-1.25,1.25):
                            box(x,-1.85,7.91,.19,.19,7,edge)
                post(0,0,[(17.9,.51),(18.34,.4),(18.56,.23),(19.52,.083)],dark,7)
                post(0,0,[(18.18,.37),(18.41,.4)],edge,7)
                post(0,0,[(19.41,.12),(19.67,.106)],'Bloom',6)

    build=dict(japan=shrine,greece=temple,rome=aqueduct,nordic=longhall,
               springs=orchard,steam=pipeway,cyber=interchange,ink=gazette)[region]
    for k in range(4):
        with place(0,0,0,k*pi/2):
            build(k)
