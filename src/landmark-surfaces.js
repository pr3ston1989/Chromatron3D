import {sonarLocal} from './landscape-glass.js';

const iceBands=`
  float layer=landmarkPoint.y-.18*sin(landmarkPoint.x*.51)-.073*landmarkPoint.z;
  float veins=abs(fract(layer*1.13+.068*sin(landmarkPoint.x*2.1))-.5);
  float seam=1.-smoothstep(.024,.083+fwidth(veins),veins);
  float density=.56+.44*sin(landmarkPoint.x*.84+landmarkPoint.z*.92+2.8*layer);
  diffuseColor.rgb*=.82+.17*density;
  diffuseColor.rgb+=vec3(.019,.058,.088)*seam*density;
`;

const crustCells=`
 float crustBoundary(vec2 point){
  vec2 cell=floor(point),piece=fract(point);
  float nearest=9.,second=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 offset=vec2(float(x),float(y));
   vec2 seed=cell+offset;
   vec2 center=.17+.66*fract(sin(vec2(dot(seed,vec2(127.1,311.7)),
      dot(seed,vec2(269.5,183.3))))*43758.5453);
   vec2 delta=offset+center-piece;
   float radius=dot(delta,delta);
   second=min(second,max(nearest,radius));
   nearest=min(nearest,radius);
  }
  return second-nearest;
 }
`;

// Slightly bowed vintage panes reflect broad sky and ground bands. Keep
// the greenhouse opaque so glazing stays inexpensive even on a phone.
const orangeryGlass=`
  vec3 eye=normalize(vViewPosition);
  vec2 pane=landmarkPoint.xz;
  float bow=.06*sin(pane.x*5.1)+.035*sin(pane.y*4.8);
  float skyBand=smoothstep(.15,.83,eye.y+.29*eye.x+.70+bow+.14*sin(pane.x*.59+pane.y*.46));
  float streak=1.-smoothstep(.018,.18,abs(sin(pane.x*.65+pane.y*.89+eye.x*2.+bow)-.27));
  diffuseColor.rgb=mix(diffuseColor.rgb*.76,vec3(.195,.31,.277),skyBand*.62);
  diffuseColor.rgb+=vec3(.054,.080,.072)*streak*skyBand;
`;
const bathyalRock=`
  vec3 p=landmarkPoint;
  float bedding=.92*p.y+.16*p.x+.13*p.z+.19*sin(.85*p.z+.4*p.x);
  float cut=abs(fract(bedding)-.5);
  float seam=1.-smoothstep(.025,.11+fwidth(bedding),cut);
  float weather=smoothstep(-.4,.74,sin(.51*p.x-.36*p.z)+.48*cos(.88*p.y+.28*p.z));
  float patina=smoothstep(.22,.85,.58*sin(.54*p.x-.21*p.z+.46*p.y)+.38*cos(.61*p.y+.71*p.z));
  diffuseColor.rgb*=mix(vec3(.84,.92,1.),vec3(1.13,.97,.72),patina)*(.87+.16*weather-.19*weather*seam);
`;

const finishes={
 'Bathyal marl':bathyalRock,
 'Carbonate bedding':bathyalRock,
 'Settled foraminiferal ooze':bathyalRock,
 'Scoured undercut':bathyalRock,
 'Cirque old glacier ice':iceBands,
 'Polar striated gneiss':`
  vec3 p=landmarkPoint;
  vec3 n=normalize(vNormal);
  vec3 surface=normalize((vec4(n,0.)*viewMatrix).xyz);
  float drift=.5*sin(.41*p.x+.33*p.z+1.4*sin(.26*p.y))+.26*sin(1.12*p.z-.81*p.x)+.14*sin(2.7*p.x+.87*p.y);
  vec3 facet=normalize(cross(dFdx(p),dFdy(p)));
  float accumulation=mix(abs(surface.y),abs(facet.y),.31)+.11*surface.z+.23*drift;
  float cover=smoothstep(.66,.88,accumulation);
  float layer=p.y*.56+p.x*.18-p.z*.14+.41*sin(.37*p.z+.19*p.x);
  float grain=sin(3.2*p.x+1.27*p.z+1.8*drift)*sin(2.4*p.y-.93*p.z);
  float marking=smoothstep(.56,.91,sin(6.28*layer+.89*drift))*(.5+.45*drift);
  vec3 rock=vec3(.126,.162,.188)*(.92+.20*drift+.085*grain+.21*marking);
  vec3 firn=mix(vec3(.27,.40,.49),vec3(.51,.63,.69),smoothstep(.65,.97,accumulation));
  float ledge=smoothstep(.32,.66,drift)*smoothstep(.78,.97,abs(surface.y));
  diffuseColor.rgb*=mix(rock,firn,cover*(1.-.52*ledge))/vec3(.19,.24,.28);`,
 'Hillside exposed limestone':`
  vec3 rock=landmarkPoint;
  float bed=rock.y*2.7+.23*rock.x+.15*rock.z+.46*sin(.68*rock.x+.19*rock.z);
  float seam=abs(fract(bed)-.5);
  float line=(1.-smoothstep(.025,.105+fwidth(bed),seam))/(1.+3.*fwidth(bed));
  float weathering=.5+.5*sin(.91*rock.x+.72*rock.z+2.7*sin(.29*rock.z-.18*rock.y));
  diffuseColor.rgb*=.89+.14*weathering-.18*line;
  diffuseColor.rgb+=vec3(.029,.023,.014)*smoothstep(.68,.94,weathering);`,
 'Stone pine needle pads':`
  vec3 p=landmarkPoint;
  float sprays=sin(p.x*3.1+p.z*2.7+1.6*sin(p.y*3.8-p.x*1.1));
  float glint=smoothstep(.22,.96,sprays)*(.5+.5*cos(p.z*4.8+.95*p.y));
  diffuseColor.rgb*=.90+.13*sprays;
  diffuseColor.rgb+=vec3(.026,.034,.010)*glint;`,
 'Terrace honey limestone':`
  // Bed joints follow gravity. The derivative of elevation suppresses
  // the pattern on the horizontal top faces and distant subpixel courses.
  float course=landmarkPoint.y*1.72;
  float slope=smoothstep(.002,.021,fwidth(course));
  float joint=1.-smoothstep(.012,.065+fwidth(course),abs(fract(course)-.5));
  float along=(landmarkPoint.x+.71*landmarkPoint.z)*.91+.5*mod(floor(course+.5),2.);
  float head=1.-smoothstep(.014,.081+fwidth(along),abs(fract(along)-.5));
  diffuseColor.rgb*=1.-slope*(.13*joint+.09*head)/(1.+5.*fwidth(course));
 `,
 'Orangery bottle glass':orangeryGlass,
 'Orangery clerestory glass':orangeryGlass,
 'Abyss clam mantle':`
  vec2 skin=landmarkPoint.xz;
  float vein=sin(dot(skin,vec2(4.7,2.9))+1.8*sin(skin.y*3.1-skin.x*.9));
  float markings=smoothstep(.43,.88,vein);
  float glint=.78+.22*sin(landmarkTime*.79+dot(skin,vec2(.73,.38)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.122,.27),markings*.83);
  diffuseColor.rgb+=vec3(.045,.15,.13)*glint*(1.-smoothstep(.10,.42,abs(vein)));
 `,
 'Calcite cascade':`
  float down=landmarkFlow.y;
  float phase=down*16.-landmarkTime*2.7;
  float crossflow=landmarkFlow.x+.065*sin(down*8.)+.038*sin(phase);
  float strands=.5+.5*cos(crossflow*18.+.86*sin(phase+crossflow*6.));
  float glint=smoothstep(.12,.94,sin(phase+crossflow*5.));
  float spray=smoothstep(.78,1.,down)*(.34+.37*glint);
  float core=1.-abs(2.*landmarkFlow.x-1.);
  float edge=smoothstep(.015,.39,core+.095*sin(phase*1.6+crossflow*4.));
  float ends=smoothstep(.0,.11,down)*(1.-smoothstep(.88,1.,down));
  diffuseColor.a*=edge*ends*(.42+.44*strands);
  diffuseColor.rgb+=vec3(.24,.32,.32)*(strands*glint+spray);
 `,
 'Honed calcite flutes':`
  float fold=landmarkPoint.y*9.+.8*sin(landmarkPoint.x*1.9)+.55*sin(landmarkPoint.z*2.1);
  float band=smoothstep(.32,.89,sin(fold))*(.5+.5*sin(fold*.27));
  diffuseColor.rgb*=vec3(.88,.90,.93)+vec3(.17,.13,.09)*band;
 `,
 'Irrigation current':`
  float phase=landmarkFlow.y*4.8-landmarkTime*2.15+.45*sin(landmarkFlow.x*5.2+landmarkFlow.y);
  float ripple=smoothstep(.35,.91,sin(phase));
  float middle=smoothstep(0.,.20,landmarkFlow.x)*(1.-smoothstep(.80,1.,landmarkFlow.x));
  diffuseColor.rgb=diffuseColor.rgb*(.82+.19*middle)+vec3(.11,.18,.15)*ripple*(.25+.75*middle);
 `,
 'Drip basin surface':`
  float radius=length(basinUV-.5)*4.;
  float crest=fract(radius*.85-landmarkTime*.53);
  float circle=smoothstep(.70,.84,crest)*(1.-smoothstep(.85,.98,crest));
  diffuseColor.rgb+=vec3(.075,.118,.100)*circle*exp(-radius*.71);
 `,
 'Cooling lava seams':`
  float heat=sin(.91*landmarkPoint.x+.42*landmarkPoint.z-landmarkTime*.57);
  diffuseColor.rgb*=.85+.22*heat;
 `,
 'Wind-scoured ice lip':`
  float drift=sin(.82*landmarkPoint.x+.36*landmarkPoint.z-landmarkTime*.71);
  diffuseColor.rgb+=vec3(.031,.035,.038)*smoothstep(.38,1.,drift);
 `,
 'Runnel water':`
  float slope=landmarkPoint.y*3.1+landmarkTime*1.6;
  float ripple=sin(slope+.36*sin(landmarkPoint.x*3.2-landmarkPoint.z));
  float crest=smoothstep(.72,.99,ripple);
  diffuseColor.rgb=diffuseColor.rgb*(.82+.14*ripple)+vec3(.055,.105,.10)*crest;
 `,
 'Runout iron':`
  float travel=landmarkPoint.y*2.7+landmarkTime*1.35;
  float skin=sin(travel+.56*sin(landmarkPoint.x*2.8+landmarkPoint.z*3.1));
  diffuseColor.rgb=mix(diffuseColor.rgb*.61,vec3(.67,.19,.025),smoothstep(.15,.86,skin));
 `,
 'Solar furnace aperture':`
  float sunPulse=.82+.18*cos(landmarkTime*.78);
 `,
 'Polar radar shell':`
  vec3 shell=landmarkPoint-vec3(1.45,8.17,.86);
  vec2 aim=vec2(cos(.93*landmarkTime),sin(.93*landmarkTime));
  float scan=pow(max(0.,dot(aim,shell.xz)/max(.01,length(shell.xz))),9.);
  float frost=smoothstep(.15,.55,shell.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.85,.93),frost*.69);
 `,
 'Collimator dichroic halo':`
  vec2 radius=landmarkPoint.xy-vec2(0.,4.09);
  float arc=dot(normalize(radius),vec2(cos(landmarkTime*.32),sin(landmarkTime*.32)));
  float alignment=pow(abs(arc),10.);
 `,
 'Heliostat coated glass':`
  float glint=exp(-5.2*abs(landmarkPoint.y-.41*landmarkPoint.x-4.59-.13*sin(landmarkTime*.29)));
  diffuseColor.rgb*=.87+.13*smoothstep(-1.4,1.8,landmarkPoint.x);
  diffuseColor.rgb+=vec3(.082,.137,.119)*glint;
 `,
 'Terrain · heliostat':`
  vec2 ground=landmarkPoint.xz;
  float meadow=sin(ground.x*.59+.86*sin(ground.y*.51))+cos(ground.y*.75+ground.x*.26);
  float grit=sin(ground.y*3.8+ground.x*2.7)*cos(ground.x*4.12-ground.y*.71);
  diffuseColor.rgb*=.86+.21*smoothstep(-1.4,1.24,meadow)+.045*grit;
  float distanceTint=smoothstep(36.,93.,length(vViewPosition));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.076,.111,.114),distanceTint*.81);
 `,
 'Meridian fractured filter':`
  float catchlight=exp(-10.*abs(landmarkPoint.y+.51*landmarkPoint.x-4.41));
  diffuseColor.rgb+=vec3(.040,.081,.099)*catchlight;
 `,
 'Cast iron moulds':`
  // The receiving pans follow a .12 m rise per casting. The lip
  // catches heat from the liquid in the first three moulds only.
  float pan=clamp(floor((landmarkPoint.x+4.93)/1.94),0.,4.);
  float wall=landmarkPoint.y-3.44-.12*pan;
  float smut=sin(23.*landmarkPoint.x+sin(11.*landmarkPoint.z));
  float fireline=exp(-5.3*abs(wall+.038*smut))*(1.-smoothstep(2.,3.4,pan));
  diffuseColor.rgb*=.89+.10*smut;
  diffuseColor.rgb+=vec3(.59,.104,.018)*fireline;
 `,
 'Foundry flowing metal':`
  // The pouring stream lands off-centre in the second mould.
  vec2 p=landmarkPoint.xz;
  float radius=length(p+vec2(2.35,0.));
  float drift=sin(3.2*p.y+.72*landmarkTime+sin(2.9*p.x));
  float swirl=sin(5.4*p.x+drift*2.+1.4*landmarkTime+sin(4.1*p.y-drift));
  float ripple=cos(21.*radius-landmarkTime*4.)*(1.-smoothstep(.05,.81,radius));
  float tray=abs(mod(p.x+4.93,1.94)-.97);
  vec2 bevel=abs(vec2(tray,p.y))-vec2(.369,.738);
  float cooling=smoothstep(.04,.25,length(max(bevel,vec2(0.)))+.035*swirl)
                *(1.-smoothstep(4.,4.35,landmarkPoint.y));
  float heat=clamp(.65+.25*swirl+.14*drift+.21*ripple-.49*cooling,.015,.99);
  diffuseColor.rgb=mix(vec3(.39,.042,.006),vec3(1.,.51,.055),heat);
 `,
 'Billet incandescence':`
  // The outside crust darkens first. Local X follows the finishing line.
  vec2 p=landmarkPoint.xz;
  float centre=p.x<2.8?1.86:p.x<5.?3.80:7.30;
  vec2 q=abs(p-vec2(centre,0.))/vec2(.53,.85);
  float skin=sin(16.*p.x+sin(17.*p.y))*sin(13.*p.y+sin(23.*p.x));
  float core=1.-smoothstep(.48,.99,max(q.x,q.y)+.11*skin);
  float heat=(1.-centre*.075)*(.42+.61*core+.08*skin);
  diffuseColor.rgb=mix(vec3(.19,.012,.007),vec3(1.,.31,.014),heat);
 `,
 'Slag seam embers':`
  vec2 slag=landmarkPoint.xz;
  float fold=sin(slag.x*6.7+slag.y*5.1+.66*sin(slag.y*8.4));
  float seams=abs(sin(slag.y*7.2+.49*fold));
  float hot=1.-smoothstep(.09,.30+fwidth(seams),seams);
  float pulse=.82+.18*sin(landmarkTime*1.4-slag.x*2.8+slag.y*1.3);
  float glow=(.12+.71*hot)*pulse;
  diffuseColor.rgb=mix(vec3(.095,.034,.018),vec3(.68,.164,.024),glow);
 `,
 'Spillway molten glass':`
  float distanceAlongFall=landmarkPoint.z*.61-landmarkPoint.y;
  float ripples=sin(distanceAlongFall*5.8-landmarkTime*3.9+1.25*sin(landmarkPoint.x*4.7));
  float seams=sin(landmarkPoint.x*18.+ripples*.94+landmarkPoint.y*.57);
  float flow=smoothstep(.20,.91,.57*seams+.43*ripples);
  diffuseColor.rgb=diffuseColor.rgb*(.31+.69*flow)+vec3(.64,.19,.014)*flow;
 `,
 'Forge channel lava':`
  vec2 run=landmarkFlow;
  float core=smoothstep(.03,.24,run.x)*(1.-smoothstep(.76,.97,run.x));
  vec2 crust=vec2(run.x*4.2+.14*sin(run.y*.96),run.y*.68-landmarkTime*.43);
  crust+=vec2(.24*sin(crust.y*1.25+.63*cos(crust.x*.9)),.34*sin(crust.x*1.7+crust.y*.51));
  float boundary=crustBoundary(crust);
  float seam=1.-smoothstep(.014,.096+.61*fwidth(boundary),boundary);
  float surge=.76+.24*sin(run.y*1.79-landmarkTime*1.54+run.x*7.);
  float distanceTint=smoothstep(36.,82.,length(vViewPosition));
  float flow=(.035+.92*seam)*(.38+.62*core)*surge*(1.-.47*distanceTint);
  float glow=1.-smoothstep(0.,.51,boundary);
  diffuseColor.rgb=mix(vec3(.043,.021,.027),vec3(.85,.174,.028),flow+.17*glow*core);
 `,
 'Terrain · forge':`
  vec3 rock=landmarkPoint;
  float folds=sin(rock.x*.60+rock.z*.34+.48*sin(rock.z*.71));
  float grains=sin(rock.x*3.3+rock.z*1.5)*cos(rock.z*2.8-rock.x*.92);
  diffuseColor.rgb*=.90+.14*smoothstep(-.49,.59,folds)+.062*grains;
  float falloff=smoothstep(36.,105.,length(vViewPosition));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.050,.034,.044),falloff*.72);
 `,
 'Glacier compressed blue ice':iceBands,
 'Glacier clear fracture':iceBands,
 'Terrain · frost':`
  float layer=landmarkPoint.y-.18*landmarkPoint.x+.53*sin(landmarkPoint.z*.25);
  float veins=abs(fract(layer*.81)-.5);
  float bands=1.-smoothstep(.047,.12+fwidth(veins),veins);
  float steep=smoothstep(.18,.65,abs(dFdx(layer))+abs(dFdy(layer)));
  float drift=.56+.24*sin(landmarkPoint.x*.36+landmarkPoint.z*.81+1.24*sin(landmarkPoint.z*.24))
    +.16*sin(landmarkPoint.z*2.6-landmarkPoint.x*.42);
  diffuseColor.rgb*=.91+.18*drift;
  diffuseColor.rgb+=vec3(.012,.026,.041)*bands*(.38+.62*steep);
  float veil=smoothstep(34.,100.,length(vViewPosition));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.103,.148),veil*.73);
 `,
 'Heated polar glazing':`
  vec2 panel=landmarkPoint.xy;
  float ridge=panel.y-.22*sin(panel.x*.75)-3.01-.034*sin(landmarkTime*.56);
  float reflection=exp(-10.*abs(ridge));
  diffuseColor.rgb+=vec3(.066,.119,.143)*reflection;
 `,
 'Bathyal sonar dome':`
  // The dome sits on the central collar. Sweep a narrow fan around its
  // vertical axis without the discontinuity of an angular lookup.
  vec2 dome=landmarkPoint.xz;
  float range2=dot(dome,dome);
  vec2 bearing=vec2(sin(.83*landmarkTime),cos(.83*landmarkTime));
  float sweep=pow(max(0.,dot(dome,bearing)*inversesqrt(range2+.008)),15.);
  float echo=1.-smoothstep(.028,.12+fwidth(range2),abs(range2-.57));
  diffuseColor.rgb+=vec3(.014,.56,.47)*sweep+vec3(.022,.18,.26)*echo;
 `,
 'Foundry induction winding':`
  float heat=.68+.32*cos(1.0472*landmarkTime-2.7*landmarkPoint.x);
  diffuseColor.rgb=mix(vec3(.20,.045,.009),vec3(.94,.42,.048),heat);
 `,
 'Bathyal coated glass':`
  vec2 face=landmarkPoint.xy;
  float diagonal=face.y-.36*face.x-3.04;
  float reflected=exp(-9.*abs(diagonal-.07*sin(landmarkTime*.48)));
  diffuseColor.rgb+=vec3(.063,.139,.165)*reflected;
 `,
 'Glass sponge lattice':`
  vec3 surface=landmarkPoint;
  float ribs=sin(27.*surface.x-17.*surface.z+.71*sin(surface.y*9.));
  float crossweave=cos(22.*surface.y+.76*cos(21.*surface.z+13.*surface.x));
  float lattice=smoothstep(.46,.91,.5+.5*ribs*crossweave);
  float visibility=1.-smoothstep(.21,.74,length(fwidth(surface))*14.);
  diffuseColor.rgb*=.87+.26*visibility*lattice;
 `,
 'Terrain · abyss':`
  vec2 seaFloor=landmarkPoint.xz;
  float reefShade=sin(seaFloor.x*.14-seaFloor.y*.21);
  diffuseColor.rgb*=.87+.23*reefShade;
 `,
 'Terrain · sanctuary':`
  vec2 slate=landmarkPoint.xz;
  float breakInStone=sin(slate.x*.48-slate.y*.16+.62*sin(slate.y*.37));
  float grain=sin(slate.x*1.8+landmarkPoint.y*.89)+.41*cos(2.1*slate.y+slate.x*.37);
  float weathering=.88+.19*smoothstep(-.21,.77,breakInStone*.69+grain*.31);
  diffuseColor.rgb*=weathering;
  // Silt collects between the inclined beds. The exposed lips stay pale
  // while patches of grey-green thyme soften the flatter valley floor.
  float bed=landmarkPoint.y*.62+.14*breakInStone+.065*slate.x-.092*slate.y;
  float seam=abs(fract(bed)-.5);
  float lip=(1.-smoothstep(.025,.11+fwidth(bed),seam))/(1.+4.*fwidth(bed));
  float cover=smoothstep(.04,1.28,breakInStone+.31*grain+.43*cos(.23*slate.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.69,.90,.70),cover*.84);
  diffuseColor.rgb+=vec3(.022,.016,.014)*lip*(1.-cover*.82);
 `,
 'Garden running water':`
  vec2 water=landmarkPoint.xz;
  float wave=sin(water.x*7.2-landmarkTime*1.12+1.4*sin(water.y*8.5));
  float curl=sin(water.y*15.4+water.x*4.1-landmarkTime*.81);
  float ripple=wave*.57+curl*.43;
  float crest=smoothstep(.62,.98,ripple);
  vec3 waterNormal=normalize(cross(dFdx(landmarkPoint),dFdy(landmarkPoint)));
  float spill=(1.-smoothstep(.4,.82,abs(waterNormal.y)))*smoothstep(.27,.85,ripple);
  diffuseColor.rgb=diffuseColor.rgb*(.85+.12*ripple)+vec3(.030,.071,.056)*crest;
  diffuseColor.rgb+=vec3(.216,.263,.196)*spill;
 `,
 'Grotto falling water':`
  float distanceDownstream=landmarkPoint.z-landmarkPoint.y*.81;
  float waves=sin(12.*distanceDownstream-landmarkTime*4.6+1.2*sin(7.5*landmarkPoint.x));
  vec3 faceNormal=normalize(cross(dFdx(landmarkPoint),dFdy(landmarkPoint)));
  float foam=(1.-abs(faceNormal.y))*smoothstep(.68,1.,waves);
  diffuseColor.rgb*=.82+.21*waves;
  diffuseColor.rgb+=vec3(.022,.091,.128)*foam;
 `,
 'Luminous cave pearls':`
  float shimmer=.5+.5*sin(landmarkTime*.68+landmarkPoint.x*.61+landmarkPoint.z*.25);
  diffuseColor.rgb*=.72+.35*shimmer;
 `,
 'Terrain · grotto':`
  vec2 shale=landmarkPoint.xz;
  float layers=sin(shale.x*.62-shale.y*.33+.87*sin(shale.y*.42));
  float chips=sin(shale.x*3.7+shale.y*.57)*sin(shale.y*3.3+shale.x*.28);
  diffuseColor.rgb*=.86+.17*smoothstep(-.44,.88,layers)+.052*chips;
  float mist=smoothstep(32.,93.,length(vViewPosition));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.063,.094),mist*.80);
 `,
 'Grotto vault strata':`
  vec3 stone=landmarkPoint;
  float foliation=sin(stone.y*2.5-.27*stone.x+.55*cos(.72*stone.z+.22*stone.x));
  float calcite=smoothstep(.72,.97,foliation)*(.54+.46*sin(stone.x*1.14));
  diffuseColor.rgb=diffuseColor.rgb*(.88+.13*foliation)+vec3(.052,.042,.060)*calcite;
  float depth=smoothstep(35.,86.,length(vViewPosition));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.048,.078),depth*.67);
  float recess=smoothstep(.25,4.9,-stone.z);
  float falloff=exp(-.021*stone.x*stone.x)*recess;
  float reflected=.8+.2*sin(.95*stone.x+.43*stone.z-.34*landmarkTime);
  diffuseColor.rgb+=vec3(.012,.040,.058)*falloff*reflected;
 `,
 'Calibration copper patina':`
  // The brass scale is engraved in the horizontal face of the swivel seat.
  vec2 q=landmarkPoint.xz;
  float radius=length(q);
  float annulus=1.-smoothstep(.021,.087,abs(landmarkPoint.y-1.98));
  float direction=atan(q.y,q.x+.00001);
  float ticks=abs(fract(direction*7.63944+.5)-.5);
  float tick=(1.-smoothstep(.045,.11+min(.19,fwidth(ticks)),ticks))*smoothstep(1.70,1.81,radius);
  float grooves=min(abs(radius-1.63),abs(radius-2.09));
  float engraving=max(tick,1.-smoothstep(.019,.046+fwidth(radius),grooves));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.396,.13),annulus*engraving*.88);
 `,
 'Clepsydra pool':`
  // Four diagonal spouts meet the pool 2.02 units from the spindle.
  vec2 pool=landmarkPoint.xz;
  float radius=length(pool);
  float r=length(abs(pool)-vec2(1.42836));
  float waves=cos(22.*r-4.1*landmarkTime+.24*sin(pool.y*11.+landmarkTime));
  float crest=smoothstep(.53,1.,waves)*(1.-smoothstep(.17,1.19,r));
  float sky=.5+.5*sin(pool.y*5.2+1.6*sin(pool.x*3.1+landmarkTime*.66)+.24*waves);
  float rim=1.-smoothstep(2.26,2.56,radius);
  diffuseColor.rgb=mix(vec3(.021,.116,.156),vec3(.041,.349,.387),rim*(.47+.53*sky));
  diffuseColor.rgb+=vec3(.31,.56,.52)*(crest+.83*(1.-smoothstep(.04,.21,r)));
 `,
 'Clepsydra streams':`
  float glint=.5+.5*cos(17.*landmarkPoint.y+6.6*landmarkTime);
  diffuseColor.rgb+=vec3(.27,.32,.29)*glint;
 `,
 'Sanctuary active lens':`
  vec2 radial=vec2(landmarkPoint.x,landmarkPoint.y-4.09);
  float distanceFromAxis=length(radial);
  float edge=smoothstep(.73,1.42,distanceFromAxis);
  float coat=sin(distanceFromAxis*12.-landmarkTime*.42)*edge;
  float streak=exp(-5.1*abs(radial.y-.38*radial.x-.48-.09*sin(landmarkTime*.36)));
  diffuseColor.rgb*=.65+.20*edge+.10*coat;
  diffuseColor.rgb+=vec3(.040,.083,.112)*streak*(.52+.48*smoothstep(-1.,1.,radial.x));
 `
};

// The visible shapes and base PBR materials come from Blender. A shared
// time uniform drives the water and the lens finish for each loaded scene.
export function applyLandmarkFinish(THREE,material,time){
 const finish=finishes[material.name];
 const coral=material.name.startsWith('Gorgonian ');
 const pennant=material.name==='Polar survey pennant';
 const seaPen=material.name.startsWith('Sea pen ');
 const awning=material.name==='Observatory woven linen'||material.name==='Observatory linen border';
 const drop=material.name==='Geode falling drops';
 if(!finish&&!coral&&!pennant&&!seaPen&&!awning&&!drop)return false;
 if(awning)material.side=THREE.DoubleSide;
 if(pennant)material.side=THREE.DoubleSide;
 const channel=material.name==='Forge channel lava';
 const current=material.name==='Irrigation current'||material.name==='Calcite cascade';
 if(material.name==='Calcite cascade'){
  material.transparent=true;
  material.depthWrite=false;
  material.forceSinglePass=true;
 }
 const spillway=material.name==='Spillway molten glass';
 const slag=material.name==='Slag seam embers';
 if(material.name==='Garden running water'||spillway||current)material.side=THREE.DoubleSide;
 material.customProgramCacheKey=()=>material.name;
 material.onBeforeCompile=shader=>{
  shader.uniforms.landmarkTime=time;
  if(drop){
   shader.vertexShader='uniform float landmarkTime;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     float cycle=fract(landmarkTime*.72+uv.y);
     float fall=clamp((cycle-.36)/.64,0.,1.);
     transformed.y-=uv.x*fall*fall;`);
   return;
  }
  if(awning){
   shader.vertexShader='uniform float landmarkTime;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     float phase=position.x*.57+position.z*.41;
     float breeze=sin(landmarkTime*1.52+phase)-sin(phase);
     float gust=cos(landmarkTime*2.15-phase*.49)-cos(phase*.49);
     transformed.y+=uv.x*(.18*breeze+.095*gust);
     transformed.z+=uv.x*.082*breeze;`);
   return;
  }
  if(seaPen){
   shader.vertexShader='uniform float landmarkTime;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     float phase=.38*position.x+.23*position.z;
     float flex=uv.x*uv.x;
     transformed.x+=.103*flex*(sin(landmarkTime*.81-phase)+sin(phase));
     transformed.z+=.042*flex*(cos(landmarkTime*.61-phase)-cos(phase));`);
   return;
  }
  if(pennant){
   shader.vertexShader='uniform float landmarkTime;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     float phase=position.x*.74+uv.x*4.3;
     float wind=sin(landmarkTime*3.4-phase)+.37*sin(landmarkTime*5.-phase*.70);
     float rest=sin(-phase)+.37*sin(-phase*.70);
     transformed.z+=.19*uv.x*uv.x*(wind-rest);
     transformed.y+=.045*uv.x*(wind-rest);`);
   return;
  }
  if(coral){
   shader.vertexShader='uniform float landmarkTime;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     float flex=pow(clamp((position.y-1.45)/4.7,0.,1.),1.65);
     float phase=.37*position.x+.32*position.y;
     transformed.x+=.36*flex*(sin(.89*landmarkTime+phase)-sin(phase));
     transformed.z+=.24*flex*(cos(.64*landmarkTime+phase)-cos(phase));
    `);
   return;
  }
  const basin=material.name==='Drip basin surface';
  const flowVarying=channel||current?'varying vec2 landmarkFlow;\n':basin?'varying vec2 basinUV;\n':'';
  shader.vertexShader='varying vec3 landmarkPoint;\n'+flowVarying+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n landmarkPoint=position;'+(channel||current?'\n landmarkFlow=uv;':basin?'\n basinUV=uv;':''));
  if(material.name==='Bathyal sonar dome'){
   shader.vertexShader=shader.vertexShader.replace('landmarkPoint=position;','landmarkPoint='+sonarLocal+';');
  }
  if(material.name==='Abyss clam mantle'){
   shader.vertexShader='uniform float landmarkTime;\n'+shader.vertexShader.replace(
    'landmarkPoint=position;',`landmarkPoint=position;
     float phase=position.x*.45+position.z*.28;
     transformed.y+=.115*uv.x*(sin(landmarkTime*1.16+phase)-sin(phase));`);
  }
  shader.fragmentShader='varying vec3 landmarkPoint; uniform float landmarkTime;\n'+flowVarying+
   (channel?crustCells:'')+shader.fragmentShader.replace(
   '#include <color_fragment>','#include <color_fragment>\n'+finish);
  const emission=spillway?'.26+.74*flow':channel?'.09+1.26*flow':slag?'glow':
   material.name==='Solar furnace aperture'?'sunPulse':
   material.name==='Polar radar shell'?'.52+3.1*scan':
   material.name==='Collimator dichroic halo'?'.64+1.85*alignment':
   material.name==='Foundry flowing metal'?'.30+1.22*heat':
   material.name==='Foundry induction winding'?'.24+1.4*heat':
   material.name==='Bathyal sonar dome'?'.31+2.6*sweep+.62*echo':
   material.name==='Billet incandescence'?'.09+1.13*heat':
   material.name==='Cooling lava seams'?'.64+.34*heat':null;
  if(emission)shader.fragmentShader=shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance*=${emission};`);
 };
 return true;
}

// Origins correspond to the two high chimneys in the Blender reef, in Y-up.
export const ventMouths=[[-1.67,5.00,-.71],[2.14,4.52,-1.52]];

export function createVentPlumes(THREE,time,mouths=ventMouths,tint=new THREE.Color(.20,.31,.33)){
 const origins=[],phases=[];
 for(const [i,origin] of mouths.entries()){
  for(let j=0;j<10;j++){
   origins.push(...origin);
   phases.push(j/10,((j*7+i*3)%11)/11);
  }
 }
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([
  -.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0
 ],3));
 geometry.setAttribute('vent',new THREE.InstancedBufferAttribute(new Float32Array(origins),3));
 geometry.setAttribute('phase',new THREE.InstancedBufferAttribute(new Float32Array(phases),2));
 geometry.instanceCount=phases.length/2;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{seconds:time,plumeColor:{value:tint}},
  vertexShader:`
   attribute vec3 vent;
   attribute vec2 phase;
   uniform float seconds;
   #ifdef CLEAR_TABLE
    varying vec3 plumePoint;
   #endif
   varying vec2 sprite;
   varying float fade,pattern;
   void main(){
    float age=fract(phase.x+seconds*(.22+.08*phase.y));
    float drift=sin(19.*phase.y+2.7*age);
    vec3 point=vent+vec3(.71*age+.21*drift*age,.11+1.82*age,(phase.y-.5)*.53*age);
    vec4 center=modelViewMatrix*vec4(point,1.);
    float size=(.23+.87*age)*length(modelMatrix[0].xyz);
    center.xy+=position.xy*vec2(size,size*1.16);
    #ifdef CLEAR_TABLE
     // Include the billboard offset so the fringe fades before the centre.
     plumePoint=cameraPosition+center.xyz*mat3(viewMatrix);
    #endif
    sprite=position.xy*2.;
    fade=smoothstep(0.,.18,age)*(1.-smoothstep(.35,1.,age));
    pattern=phase.y;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   uniform vec3 plumeColor;
   #ifdef CLEAR_TABLE
    varying vec3 plumePoint;
   #endif
   varying vec2 sprite;
   varying float fade,pattern;
   void main(){
    float fringe=length(sprite)+.09*sin(7.3*sprite.x+4.2*sprite.y+pattern*18.);
    float veil=1.-smoothstep(.18,.98,fringe);
    #ifdef CLEAR_TABLE
     // Intersect the viewing ray with the playing surface. The actual
     // steam can stay aloft while the player orbits around a chimney.
     vec3 ray=plumePoint-cameraPosition;
     if(plumePoint.y>0. && ray.y<-.001){
      vec2 deck=abs(plumePoint.xz-ray.xz*plumePoint.y/ray.y);
      veil*=smoothstep(10.15,11.65,max(deck.x,deck.y));
     }
    #endif
    gl_FragColor=vec4(plumeColor,.24*veil*fade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const plumes=new THREE.Mesh(geometry,material);
 plumes.name='Hydrothermal plumes';
 plumes.frustumCulled=false;
 return plumes;
}

export function createSurveyLights(THREE){
 const length=3.8,tilt=Math.PI*.55;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:`
   varying float distanceAlong,aperture;
   void main(){
    vec4 point=modelViewMatrix*vec4(position,1.);
    distanceAlong=uv.y;
    aperture=abs(dot(normalize(normalMatrix*normal),normalize(-point.xyz)));
    gl_Position=projectionMatrix*point;
   }`,
  fragmentShader:`
   varying float distanceAlong,aperture;
   void main(){
    float mask=smoothstep(0.,.15,distanceAlong)*(1.-smoothstep(.17,1.,distanceAlong));
    gl_FragColor=vec4(.29,.50,.48,mask*smoothstep(.15,.90,aperture)*.105);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const lights=new THREE.Group();
 for(const side of [-1,1]){
  const guide=new THREE.CylinderGeometry(.81,.077,length,10,1,true);
  guide.rotateX(tilt);
  guide.translate(side*.61,.82+Math.cos(tilt)*length/2,.91+Math.sin(tilt)*length/2);
  lights.add(new THREE.Mesh(guide,material));
 }
 return lights;
}
