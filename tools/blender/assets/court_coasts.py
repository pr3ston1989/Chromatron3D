"""Blender coastal landforms. Sizes in the local quay frame. Water at 5.2 m."""
from math import cos, sin, tau, pi
from random import Random


def watershed(kit):
    """Two watersheds with continuous ridgelines and a common drainage pattern.
    Distances include a rear slope, so the high camera can see over each pass.
    Keep the outer shore behind existing villages, factories and rail viaducts.
    """
    region=kit.style
    # First crest, relief, frequency of valleys, upper slopes.
    distance,height,n,cover={
        'japan':(43,18,5,'Foliage'), 'greece':(47,15,4,'Moss'),
        'rome':(44,14,6,'Moss'), 'nordic':(48,24,7,'Snow'),
        'cyber':(49,20,5,'Basalt'), 'steam':(43,16,6,'Strata'),
        'ink':(47,17,4,'Basalt'), 'springs':(51,19,5,'Leaves')
    }[region]
    m,c=kit.mesh,kit.colors
    rng=Random('watershed/'+region)
    grove=Random('uplands/'+region)
    sharp={'nordic':1.,'steam':.78,'ink':.68,'cyber':.6,'japan':.48,
           'greece':.32,'rome':.39,'springs':.14}[region]
    for far in (0,1):
        steps=144 if far else 196
        phase=[rng.random()*tau for _ in range(6)]
        rows=[]
        for i in range(steps):
            a=tau*i/steps
            saddle=sin(n*a+phase[0]+.81*sin(3*a+phase[1]))
            fold=sin((2*n+1)*a+phase[2])+.6*sin(23*a+phase[3])
            flute=sin(39*a+phase[4]+1.6*fold)
            shoulder=.69+.24*saddle+.092*fold+sharp*(.071*flute+rng.uniform(-.056,.056))
            if region=='greece' and not far:
                # Downfaulted limestone benches, interrupted at the two headlands.
                shoulder-=.039*sin(24*shoulder)
            if region in ('nordic','greece'):
                shoulder*=1.-(.55-.18*far)*max(0.,-sin(a))**4
            h=max(3.2,(height+far*8)*shoulder)
            r=distance+far*17+2.35*sin(5*a+phase[5])-1.45*fold
            gully=1.6*flute+rng.uniform(-.83,.83)
            # Low interlocking fans, a steep inner face, a ragged snow or
            # tree line. Displace the crest sideways relative to its talus.
            if far:
                section=[(-8,2),(-3+gully,5+h*.58),(0,5+h),(7,2)]
                bands=['Basalt','Strata','Basalt']
            else:
                section=[(-11+gully,2),(-7+.82*gully,5+h*.29),(-4.9+.68*gully,5+h*.39),
                         (-2.8+.49*gully,5+h*(.81+.05*flute+rng.uniform(-.068,.068))),
                         (0,5+h),(2.6,5+.91*h),(7,2)]
                bands=['Basalt','Strata','Strata',cover if h>height*.58 else 'Strata',cover,'Basalt']
            start=len(m.vertices)
            for dr,z in section:
                b=a+dr*.0028*sin(4*a+phase[1])
                m.vertices.append(((r+dr)*cos(b),(r+dr)*sin(b),z))
            rows.append((start,bands))
            # Place clumps on the actual shoulder vertices rather than
            # sampling a different height function that could leave gaps.
            if not far and region in ('japan','greece','rome','nordic'):
                if cos(11*a+phase[2])+.73*sin(23*a+phase[4])>.78:
                    u,v,t=m.vertices[start+1]
                    size=grove.uniform(.68,1.42)
                    if region=='nordic':
                        for k in (-1,0,1):
                            x,y=u-k*.83*sin(a),v+k*.83*cos(a)
                            s=size*grove.uniform(.74,1.34)
                            kit.post(x,y,[(t-2,.67*s),(t+.42*s,.77*s),(t+2.94*s,.033)],
                                     'Foliage',5)
                    else:
                        spray(kit,u,v,t-.09,2.1*size,1.74*size,1.88*size,a+fold,
                              tip='Frond' if region=='japan' else 'Leaves',n=6)
        for i,(start,bands) in enumerate(rows):
            prev=rows[i-1][0]
            for j,mat in enumerate(bands):
                m.face((prev+j,prev+j+1,start+j+1,start+j),c[mat])


def spray(kit,x,y,z,w,d,h,phase,shade='Foliage',tip='Leaves',n=8):
    """An off-centre crown with long drooping lobes, shaded underneath."""
    rings=[]
    for level,(width,rise) in enumerate(((.53,-.57),(1,.02),(.51,.68))):
        ring=[]
        for j in range(n):
            a=phase+j*tau/n+.27*level
            reach=sin(3*a+phase)+.48*cos(5*a)
            r=width*(1+.19*reach)
            t=rise+.12*sin(2*a)-.13*reach+.1*cos(a)
            ring.append((x+w*(r*cos(a)+.11*level),y+d*(r*sin(a)-.07*level),z+h*t))
        rings.append(ring)
    kit.mesh.loft(rings,kit.colors[shade],[kit.colors[shade],kit.colors[tip]])


def ledge(kit,rng,x,y,z,w,d,h,cap,lean=.19,n=8):
    """Split blocks along a common inclined bedding plane. Irregular broken lip."""
    phase=rng.random()*tau
    profile=[]
    for i in range(n):
        a=phase+tau*i/n
        q=rng.uniform(.81,1.14)
        u,v=q*cos(a),q*sin(a)
        profile.append((u,v,.095*u-.057*v+rng.uniform(-.041,.041)))
    rings=[]
    for r,t,drift in ((.93,-.33,0),(1,.33,.41),(.84,.79,.79),(.62,1,1)):
        ring=[]
        for u,v,tilt in profile:
            s=r*rng.uniform(.91,1.07)
            ring.append((x+w*(s*u+drift*lean),y+d*(s*v+.135*drift),
                         max(0,z+h*(t+tilt+rng.uniform(-.032,.032)))))
        rings.append(ring)
    kit.mesh.loft(rings,kit.colors['Strata'],[kit.colors[c] for c in ('Basalt','Strata',cap)])


def spine(kit,k):
    """Long fluted arêtes. The high snowfields extend down the sheltered clefts."""
    rng=Random('arete'+str(k))
    for j in range(6):
        x=-22+8.6*j
        y=rng.uniform(35.9,39.3)
        h=19+6*sin(1.79*j+k*1.6)+rng.uniform(0,4)
        # The south pass opens towards the observer. Preserve a notch between
        # the buttresses instead of clipping the ridge as the camera moves.
        if k==2:
            h*=.34+.44*min(1,abs(x)/23)
        sweep=rng.uniform(-3.9,3.8)
        phase=rng.random()*tau
        # Both neighbouring ribs and the snowline share the same run of gullies.
        rays=[]
        for i in range(18):
            a=phase+i*tau/18
            q=rng.uniform(.89,1.21) if i%2 else rng.uniform(.53,.86)
            rays.append((cos(a)*q,sin(a)*q,rng.uniform(-.063,.052)))
        rings=[]
        for scale,t in ((1.24,.05),(.92,.44),(.66,.65),(.39,.8),(.18,.943),(.047,.986)):
            band=[]
            for i,(u,v,e) in enumerate(rays):
                a=t+e+(.12 if i%2 and t==.65 else 0)
                spread=scale*rng.uniform(.86,1.15)
                band.append((x+sweep*t+9*u*spread,y+1.8*t+8*v*spread,max(0,1+h*a)))
            rings.append(band)
        kit.mesh.loft(rings,kit.colors['Strata'],[kit.colors[c] for c in
                      ('Basalt','Strata','Strata','Snow','Snow')])
        for i in range(3):
            ledge(kit,rng,x+3.46*(i-1),y-4.9-rng.random(),3,
                  rng.uniform(2.4,4.1),3.4,h*rng.uniform(.28,.62),'Snow',.48,6)


def needles(kit,rng,x,y,z,s,near=False):
    """Overlapping drooping boughs, scalloped snow pockets and exposed tips."""
    m,c=kit.mesh,kit.colors
    lean=rng.uniform(-.23,.23)
    height=rng.uniform(3.64,4.93)*s
    if near:
        kit.post(x,y,[(z-.5,.16*s),(z+.75*height,.07*s)],'Cedar',6)
    count=5 if near else 3
    for j in range(count):
        u=j/count
        n=14 if near else 8
        phase=j*2.35+s+x
        radius=s*(1.13-.83*u)*rng.uniform(.84,1.14)
        cx=x+lean*u
        base=z+(.095+.72*u)*height
        peak=z+min(1.,.51+.73*u)*height
        rings=[[],[],[]]
        for i in range(n):
            a=tau*i/n+phase+.083*sin(3*i+x+j)
            r=radius*rng.uniform(.88,1.13)*(1 if i%2 else .61)
            dx,dy=r*cos(a),r*sin(a)
            drop=rng.uniform(.18,.47)*r
            snow=rng.uniform(.36,.79) if j+1<count else rng.uniform(.53,.91)
            rings[0].append((cx+dx,y+dy,base-drop))
            rings[1].append((cx+snow*dx,y+snow*dy,base+.24*s-drop*.91+.34*(1-snow)*s))
            rings[2].append((cx+.055*dx+lean*.27,y+.055*dy+.08*radius,peak+.034*dy))
        m.loft(rings,c['Foliage'],[c['Frond' if j%2 else 'Foliage'],c['Snow']])


def archway(kit,x,y,z,r,h,mat):
    """Inset arched aperture facing the harbour."""
    m=kit.mesh
    first=len(m.vertices)
    m.vertices.extend([(x-r,y,z),(x+r,y,z)])
    for i in range(7):
        a=pi*i/6
        m.vertices.append((x+r*cos(a),y,z+h+r*sin(a)))
    m.face(tuple(range(first,first+9)),kit.colors[mat])


def island_house(kit,rng,upper):
    b=kit.box
    t=rng.uniform(2.18,3.4)
    b(0,0,-.22,2.88,2.64,t+.22,'Plaster',.075)
    b(0,0,t-.11,3.01,2.76,.18,'Cornice')
    for u in (-.79,.79):
        archway(kit,u,-1.333,.36,.33,1.02,'Lacquer')
        b(u,-1.42,.264,.93,.29,.12,'Roof')
        for s in (-1,1):
            b(u+s*.43,-1.351,.38,.16,.11,1.05,'Lacquer')
    if upper:
        kit.post(0,0,[(t,1.21),(t+.72,1.17)],'Plaster',10)
        kit.post(0,0,[(t+.69,1.32),(t+.98,1.28),(t+1.6,.89),(t+1.97,.23)],'Lacquer',12)
        kit.post(0,0,[(t+1.95,.15),(t+2.35,.08)],'Gold',6)
        for i in range(5):
            with kit.place(0,0,t,i*tau/5):
                archway(kit,0,-1.18,.04,.16,.35,'Shadow')
    else:
        for i in range(2):
            b(-1.3+2.6*i,0,t,.17,2.54,.4,'Plaster')
        b(0,1.22,t,2.69,.2,.4,'Plaster')
        for i in range(rng.choice((3,6,9))):
            a=2.4*i
            u,v=-1.24+.52*cos(a),-1.28+.29*sin(a)
            q=t+.27-i*.193
            kit.mesh.lathe([(u,v,q-.39,.19,.21),(u,v,q,.59,.42),(u,v,q+.24,.34,.25)],
                           kit.colors['Leaves'],5,bands=[kit.colors['Foliage'],kit.colors['Blossom']])


def lodge(kit,watch):
    b=kit.box
    t=3.93 if watch else 2.46
    b(0,0,-.23,3.53,3.65,t+.23,'Cedar')
    for s in (-1,1):
        for i in range(2):
            b(s*(.48+i*.63),-1.86,t-1.62,.39,.09,.91,'Light')
        b(s*1.69,-1.91,0,.19,.24,t+.13,'Terrace')
    b(0,0,t-.24,3.93,4.06,.27,'Lacquer')
    kit.mesh.loft([[(x,y,h) for x,h in [(-2.39,t-.22),(2.39,t-.22),(0,t+2.94)]]
                   for y in (2.43,-2.43)],kit.colors['Roof'])
    for s in (-1,1):
        kit.ribbon([(0,y,t+3.03) for y in (-2.43,-1.1,.4,1.6,2.43)],
                   [(s*w,y,t+3.03-1.32*w) for y,w in
                    [(-2.43,2.14),(-1.1,2.3),(.4,1.73),(1.6,2.18),(2.43,1.9)]],'Snow')
        kit.pole([(s*2.39,-2.54,t-.24),(0,-2.54,t+2.96),(-s*.45,-2.54,t+3.63)],.116,'Terrace',5)
    b(0,-2.46,t+.41,.6,.11,.73,'Light')
    if watch:
        for j in range(2):
            b(0,-2.25,t-2.12+.96*j,4.57,1.07,.17,'Terrace')
        for j in range(7):
            b(j*.7-2.1,-2.71,t-2,.11,.14,1,'Terrace')


def hamlet(kit,k,side):
    cold=kit.style=='nordic'
    rng=Random('quay'+kit.style+str(k)+str(side))
    # The central channel has a ship shed or a stoa. Frame its two ends.
    x=side*(13.9 if cold else (14.2 if side==1 else 18.4))
    with kit.place(x,27.92 if cold else 28.83,0,-side*.28):
        cap='Snow' if cold else 'Moss'
        levels=(7.1,10.57+rng.uniform(-.91,2.38))
        for j,h in enumerate(levels):
            w=6.9-j*.92
            v=5.1*j
            # A flat buildable shelf, raised upon riven stone.
            kit.mesh.lathe([(0,v,2,w+.89,5.3),(0,v,h-.46,w,4.53),(0,v,h,w-.26,4.11)],
                           kit.colors['Strata'],10,bands=[kit.colors['Strata'],kit.colors[cap]])
            for i in range(6):
                u=(i-2.5)*2.21
                ledge(kit,rng,u,v-3.63+.061*u*u,4.4,1.89,1.52,h-4.45+rng.uniform(-1,.52),cap,.36,6)
            if cold:
                with kit.place(-1.66*side,v,h,-side*.16,.79 if j==0 else .89):
                    lodge(kit,j==1)
                for i in range(5):
                    needles(kit,rng,side*(1.12+.73*i),v-1.81+2.83*rng.random(),h-.22,
                            rng.uniform(.75,1.45))
            else:
                for i in (-1,1):
                    if j==0 and i==-side and (k+side)%3==0:
                        continue
                    dome=(i==side if k%2 else i==-side) and (j==1 if side<0 else j==0)
                    with kit.place(i*2.11-.27*j,v+rng.uniform(-1.3,.07),h,-.18*i,
                                   rng.uniform(.72,1.1)):
                        island_house(kit,rng,dome)
                for a in range(3):
                    kit.post(4.1*side,v-1.75+1.19*a,[(h-.22,.19),(h+.91,.55),
                             (h+2.4+.42*a,.44),(h+3.56+a*.7,.027)],'Foliage',6)
        if not cold:
            for i in range(10):
                dz=i*(levels[1]-levels[0])/10
                kit.box(0,-.87+i*.365,levels[0]-.21,1.06,.395,.25+dz,'Cornice')


def fan_tree(kit,garden,rng,x,y,z,s):
    """Pruned boughs, broken into separate sprays above the retaining wall."""
    with kit.place(x,y,z,rng.uniform(0,tau),s):
        kit.mesh.cable([(0,0,-.17,.23),(.18,0,.98,.15),(.04,.21,1.98,.09)],
                       kit.colors['Cedar'],5)
        for j in range(4):
            a=2.4*j
            r=1-.19*j
            u,v=r*cos(a),r*sin(a)
            t=1.36+.32*j
            kit.pole([(.11,.07,.87),(u*.76,v*.76,t-.36),(u,v,t)],.077,'Cedar',4)
            spray(kit,u,v,t,.87,.79,.87,a+s+x,n=6)
            for i in range(6):
                b=i*2.4+.62*j
                garden.leaf(kit.mesh,kit.colors['Bud' if i%2 else 'Frond'],
                            u+.37*cos(b),v+.37*sin(b),t+.35,b,.76,.31,-.42,.28)


def orchard(kit,garden,x,y,h):
    """Weathered sandstone shelves with green overhangs, shaded clefts and shrubs."""
    rng=Random('orchard'+str(x))
    kit.mesh.lathe([(x,y,3,4.72,5.21),(x+.5,y,h-.66,3.83,4.34),
                    (x+.18,y,h,4.1,4.59),(x+.18,y,h+.56,3.7,4.18)],
                   kit.colors['Strata'],9,bands=[kit.colors[c] for c in ('Strata','Foliage','Leaves')])
    for i in range(4):
        u=x-3.13+2.03*i
        v=y-4.17+.12*(u-x)**2
        t=h*rng.uniform(.73,.97)
        ledge(kit,rng,u,v,3,1.92,1.64,t-3,'Moss',-.25,6)
    for i in range(3):
        u=x-2.6+i*2.63
        v=y-1.42-.58*(i%2)
        spray(kit,u,v,h+1.19,1.71,1.53,rng.uniform(1.71,2.35),x+i,tip='Bud')


def roof_garden(kit,garden,tier,h):
    """Raised rail viaducts overlook rooftop orchards and lit conservatories."""
    b=kit.box
    shade='Light' if kit.style=='cyber' else 'Gold'
    if tier==3:
        # A greenhouse and its projecting planter sit on the roof slab.
        b(0,0,h,4.25,4.18,.38,'Terrace')
        for s in (-1,1):
            b(1.98*s,.27,h+.37,.11,3.53,1.75,'Cornice')
        for j in range(5):
            u=-1.98+.99*j
            kit.pole([(u,-1.69,h+.26),(u,-1.69,h+1.78),(u,.14,h+2.52),
                      (u,2,h+1.78),(u,2,h+.31)],.077,'Roof',5)
        for z in (.69,1.69):
            b(0,-1.76,h+z,4.08,.11,.08,shade)
        b(0,.14,h+2.49,4.07,.23,.13,'Cornice')
        for j in range(3):
            garden.bed(kit.mesh,kit.colors,j*1.14-1.14,-.27,h+.32,.94,j,False)
    if tier==2:
        b(1.03,-.21,h,1.87,4.72,.5,'Cedar')
        fan_tree(kit,garden,Random(str(h)),.95,.42,h+.42,.98)
        for j in range(4):
            garden.bed(kit.mesh,kit.colors,.94,-1.87+j*1.11,h+.47,.74,j,False)
    if tier in (0,2):
        for j in range(3):
            # Real projecting sills with lit windows and shadowed mullions.
            z=h-2.7-1.24*j
            b(0,-2.86,z,4.24,.57,.17,'Roof')
            for i in range(5):
                b(-1.64+.82*i,-2.77,z+.27,.61,.09,.55,shade if (j*5+i+tier)%4==0 else 'Basalt')


def condenser(kit,x,y,h):
    with kit.place(x,y,h):
        kit.post(0,0,[(-.35,1.17),(.52,1.14),(.67,.92),(3.3,.87),(3.5,1.01),
                      (3.91,.96),(3.98,.72)],'Cedar',10)
        kit.post(0,0,[(3.93,.74),(4,.74)],'Shadow',10)
        for t in (1,2.73,3.59):
            kit.post(0,0,[(t,.98),(t+.14,.99)],'Gold',10)
        for side in (-1,1):
            kit.pole([(0,0,1.86),(side*1.27,0,1.86),(side*1.58,0,1.53),
                      (side*1.58,0,-.66)],.14,'Gold',6)
        for i in range(6):
            with kit.place(0,0,0,tau*i/6):
                kit.box(0,-.9,1.31,.29,.12,1.11,'Sign')


def waterside(kit,garden,k):
    """Low breakwaters keep the sea visible below the crossing."""
    rng=Random('revetment'+str(k)+kit.style)
    park=kit.style=='springs'
    foundry=kit.style=='steam'
    comic=kit.style=='ink'
    b=kit.box
    for side in (-1,1):
        for j in range(6):
            x=side*(2.87+j*1.19)
            y=14.32+.14*(j-2.9)**2
            h=rng.uniform(1.18,2.25)
            ledge(kit,rng,x,y,4.71,1.33,1.6,h,'Moss' if park else 'Strata',side*.17,6)
            if j%2==0:
                x=side*(3.52+.58*j)
                if park:
                    garden.bed(kit.mesh,kit.colors,x,15.46,7.77,.76+.14*j,j,True)
                elif foundry:
                    # Reeds hug the wet line at the feet of the furnace wall.
                    kit.post(x,13.69,[(4.6,.59),(5.48,.46)],'Strata',6)
                    for i in range(10):
                        a=i*2.4
                        garden.leaf(kit.mesh,kit.colors['Leaves' if i%3 else 'Foliage'],
                                    x,13.69,5.42,a,.57,.17,rng.uniform(.54,1.28),.29)
        if not foundry and (k==3 or park):
            x=side*5.08
            if not park:
                b(x,17.92,7.69,1.76,3.56,.65,'Cedar')
                b(x,17.92,8.29,1.88,3.64,.15,'Cornice' if comic else 'Roof')
                b(x,17.92,8.43,1.48,3.21,.06,'Moss')
                for sign in (-1,1):
                    b(x+.93*sign,17.92,8.28,.069,3.48,.083,'Gold' if comic else 'Light')
                for j in range(3):
                    garden.bed(kit.mesh,kit.colors,x,16.91+.59*j,8.47,.66,j,False)
            fan_tree(kit,garden,rng,x,18.79,7.75 if park else 8.44,.89 if not park else 1.07)
        if foundry:
            # Iron piling protects the collector pipe where it passes the jetty.
            for j in range(3):
                x=side*(3.31+j*2.35)
                kit.post(x,12.27,[(4.71,.19),(7.63,.19),(7.71,.29),(7.92,.26)],'Cedar',8)
                kit.post(x,12.27,[(7.78,.28),(7.89,.28)],'Gold',8)
            b(side*5.66,12.31,6.82,5.09,.21,.23,'Cedar')


def fjord(kit,k):
    """Planked jetties join the sheds to the settlements on either side."""
    b=kit.box
    for side in (-1,1):
        rng=Random('quay snow'+str(k)+str(side))
        # Rise off the two outer ends of the landing.
        with kit.place(-1.64,25.55,0,.065*k):
            n=16 if side==1 else 11
            start=5.1
            for i in range(n):
                t=i/(n-1)
                x=side*(start+.52*i)
                h=6.09+1.12*t
                b(x,-2.16,h-.18,.5,1.64,.18,'Terrace')
                if i%4==0 or i==n-1:
                    for s in (-1,1):
                        kit.post(x,-2.16+s*.81,[(4.71,.13),(h+.68,.134)],'Cedar',5)
                        kit.post(x,-2.16+s*.81,[(h+.65,.176),(h+.83,.094)],'Snow',5)
            for s in (-1,1):
                for dz in (-.26,.53):
                    kit.pole([(side*start,-2.16+s*.81,6.09+dz),
                              (side*(start+.52*(n-1)),-2.16+s*.81,7.21+dz)],.083,'Cedar',5)
        for i in range(4):
            x=side*(18.8+1.37*i)
            y=26.3-rng.random()*2.68
            ledge(kit,rng,x,y,4.59,2.38,1.68,rng.uniform(2.07,4.81),'Snow',.29,7)
        for i in range(3):
            needles(kit,rng,side*(15.44+i),28.83+rng.random(),6.93,1.04+.24*i)
        if k==3:
            continue
        # The lee shelf sits under the nearest spruces on the headland.
        for i in range(4):
            x=side*(3.92+i*.8)
            y=12.92+i*.52
            ledge(kit,rng,x,y,5.07,1.09,1.41,rng.uniform(1.35,2.18),'Snow',-.28*side,7)
        needles(kit,rng,side*3.86,14.07,7.39,.65,True)


def aegean(kit,garden,k):
    """Low stone walks meet the raised stoa at either end of the arcade."""
    rng=Random('aegean'+str(k))
    if k==2:
        # A blue and limestone radial pavement opens around the small rotunda.
        with kit.place(0,17,7.63):
            kit.post(0,0,[(0,3.54),(.09,3.47)],'Masonry',24)
            kit.post(0,0,[(.087,3.25),(.119,3.24)],'Lacquer',24)
            for i in range(24):
                with kit.place(0,0,.12,i*tau/24):
                    kit.ribbon([(-.215,1.73,0),(-.401,3.19,0)],
                               [(.215,1.73,0),(.401,3.19,0)],'Silk')
                    kit.ribbon([(-.14,2.51,.01),(0,2.11,.01)],
                               [(0,2.97,.01),(.14,2.51,.01)],'Lacquer')
            for i in range(9):
                a=i*.28+.46
                u,v=4.25*cos(a),3.88*sin(a)
                garden.bed(kit.mesh,kit.colors,u,v,0,.71,a,True)
    for side in (-1,1):
        # Olive crowns on exposed spits with splintered limestone underneath.
        for i in range(5):
            x=side*(2.84+.92*i)
            y=12.21+.215*i*i
            ledge(kit,rng,x,y,5.11,1.26,1.47,1.85+rng.uniform(-.45,.31),
                  'Moss' if i%2 else 'Masonry',-.32*side,7)
        if k in (0,2):
            fan_tree(kit,garden,rng,side*3.53,14.16,7.51,.85)
        for i in range(4):
            garden.bed(kit.mesh,kit.colors,side*(2.57+i*.51),14.03+.16*i,
                       7.61,.62+.09*sin(i+k),i,True)
        # Gaps beneath the walkway open onto the sea.
        reach=8.67 if side<0 else 5.19
        x=side*(7.6+reach*.5)
        for i in range(4):
            u=x+side*(i-1.5)*reach/4
            kit.box(u,26.8,6.5+.13*i,.251*reach,1.8,.47,'Cornice')
            kit.box(u,26.8,4.96,.68,1.29,1.57+i*.13,'Masonry')
            kit.box(u,26.11,6.96+.13*i,.21,.23,.47,'Lacquer')
        with kit.place(x,26.11,0):
            kit.pole([(-reach*.5,0,7.55-.22*side),(reach*.5,0,7.55+.22*side)],.097,'Gold',5)
    # Wall behind the fluted shafts, interrupted by tall painted bronze doors.
    with kit.place(0,26.8,7,.08*(k-2)):
        height=3.88+(k%2)*.74
        kit.box(0,1.06,0,13.07,.35,height,'Masonry')
        for i in range(4):
            x=i*3.2-4.8
            archway(kit,x,.86,.27,.68,height-1.26,'Lacquer')
            kit.box(x,.83,.3,.074,.11,height-1.05,'Gold')
            kit.box(x,.84,.42,1.41,.11,.14,'Cornice')
        for i in range(17):
            x=.83*(i-8)
            kit.pole([(x,-1.37,height+.32),(x,0,height+1.23),
                      (x,1.37,height+.32)],.053,'Terrace',4)


def garden_walk(kit,garden,k):
    """Side paths meet the long stone wall or the garden pond."""
    rng=Random('court path'+str(k))
    japan=kit.style=='japan'
    for s in (-1,1):
        if japan:
            for i in range(5):
                x=s*(2.61+.82*i)
                y=12.4+.174*i*i
                ledge(kit,rng,x,y,4.83,1.31,1.49,1.91+rng.random()*.77,'Moss',s*.24,6)
            # Pale stepping stones branch around the torii, clear of the stair.
            for j in range(6):
                a=j*.48
                x=s*(1.72+1.72*sin(a))
                y=14.16+j*1.03
                kit.mesh.lathe([(x,y,7.56,.54,.75),(x,y,7.72,.51,.65)],
                               kit.colors['Masonry'],6,phase=j*1.31)
                garden.bed(kit.mesh,kit.colors,x+.61*s,y+.26,7.6,.47+.17*cos(j),j,not j%2)
        elif k%2==0:
            # Tapered, planted cypress boxes close the gaps behind the stalls.
            for x in (4.39,14.47):
                with kit.place(s*x,20.44,7.43):
                    kit.box(0,0,0,1.41,1.21,.66,'Roof',.11)
                    kit.box(0,0,.54,1.54,1.39,.21,'Cornice')
                    kit.post(0,0,[(.61,.14),(1.5,.11)],'Cedar',5)
                    kit.mesh.lathe([(0,0,1,.25,.24),(0,0,1.7,.74,.62),
                                    (.12,0,3.8,.47,.42),(.18,0,5.63,.02,.02)],
                                   kit.colors['Foliage'],8,bands=[kit.colors['Foliage']]*2+[kit.colors['Frond']])
                    for j in range(18):
                        a=j*2.4
                        r=.54-.016*j
                        garden.leaf(kit.mesh,kit.colors['Leaves' if j%3 else 'Frond'],r*cos(a),
                                    r*sin(a),1.52+j*.17,a,.27,.25,.76,.14)
                    for i in range(3):
                        garden.bed(kit.mesh,kit.colors,.45*(i-1),-.54,.72,.48,i,True)


def park_ridge(kit,garden,k):
    rng=Random('canopies'+str(k))
    for j in range(7):
        x=j*8.46-24.8
        y=rng.uniform(37,44)
        h=rng.uniform(12.4,22.2)+cos(j)*2.1
        ledge(kit,rng,x,y,3,7.48,6.7,h-3,'Moss',-.15,9)
        for i in range(6):
            a=2.4*i
            u,v=x-1.6+cos(a)*3.3,y+.55+sin(a)*2.88
            z=h+rng.uniform(-1,.8)
            spray(kit,u,v,z-.38,2.94,2.56,4.14,a+x)
        if j==2+k%3:
            fan_tree(kit,garden,rng,x-1,y+.91,h-.55,1.66)
