// Coordinates match the elevation in pier-galleries.py. Each bay is
// instanced on all four sides. Only the time uniform changes at runtime.
import {washFor} from './sky-wash.js';
import {galleryBase} from './station-gallery.js';

const profiles={
 observatory:{
  lamps:[5.96,5.96,5.96,-2.37],
  colour:'.063,.55,.98',
  opening:`
   vec2 hub=vec2(u-5.96,y+2.37);
   float radius=length(hub);
   vec2 sweep=vec2(cos(t*.55),sin(t*.55));
   float scan=pow(max(0.,dot(hub,sweep)/max(radius,.01)),6.);
   float source=exp(-5.*abs(radius-.57))*(.36+1.6*scan);
  `},
 shipyard:{
  lamps:[5.34,6.58,6.58,-2.37],
  colour:'1.,.31,.048',
  opening:`
   vec2 roller=vec2(abs(u-5.96)-.62,y+2.37);
   float lamp=.63+.37*sin(2.2*t+floor(u+.3)*2.);
   float source=exp(-6.*abs(length(roller)-.38))*lamp;
  `},
 heliostat:{
  lamps:[0,7.24,7.24,-2.39],
  colour:'1.,.48,.094',
  opening:`
   float source=exp(-1.68*dot(vec2(pier,y+2.39),vec2(pier,y+2.39)));
   source+=.27*exp(-3.*abs(y+2.56))*smoothstep(.2,.87,cos(1.51*u-.55*t));
  `},
 grotto:{
  lamps:[0,7.24,7.24,-4.42],
  colour:'.29,.43,1.',
  opening:`
   float echo=cos(1.04*u-.88*t+.42*y);
   float source=(.48+.38*echo)*exp(-.51*abs(y+2.34));
   source+=.57*exp(-.93*pier*pier-.63*abs(y+4.42));
  `},
 frost:{
  lamps:[1.38,3.62,5.86,-2.44],
  colour:'1.,.49,.18',
  opening:`
   float pane=abs(mod(u-3.62+.56,1.12)-.56);
   float source=exp(-1.7*abs(y+2.44)-1.4*pane*pane)*smoothstep(.5,.91,pier);
   source*=.84+.16*cos(.78*t+floor((u+.3)/1.12)*2.);
  `},
 forge:{
  lamps:[2.12,3.62,5.12,-2.73],
  colour:'1.,.185,.018',
  opening:`
   float draft=.75+.17*sin(2.77*u-2.23*t)+.08*cos(4.5*y-3.1*t);
   float source=draft*exp(-.91*abs(y+2.73))*smoothstep(.62,1.39,pier);
  `},
 abyss:{
  lamps:[1.54,3.62,5.70,-2.64],
  colour:'.025,.76,.78',
  opening:`
   vec2 pane=vec2(abs(u-3.62),y+2.64);
   pane.x=min(pane.x,abs(pane.x-2.08));
   float source=exp(-3.75*abs(length(pane)-.5));
   source*=.78+.22*sin(t*1.12+u*1.6+y);
   source+=.64*exp(-1.87*length(vec2(pier,y+4.13)));
  `},
 sanctuary:{
  lamps:[1.69,5.55,5.55,-4.51],
  colour:'1.,.46,.133',
  opening:`
   float lantern=length(vec2(abs(u-3.62)-1.93,y+4.51));
   float source=exp(-1.72*lantern)*(.96+.09*cos(1.56*t+u));
   source+=.48*exp(-2.*abs(y+2.03));
  `}
};

// Fold the four elevations onto one quadrant and evaluate only the
// nearest emitter. The light pools stop at the edge of the service apron.
export const galleryBounce=`
 vec3 galleryBounce(vec3 p,vec3 n,vec4 lamps,vec3 tint){
  vec2 q=abs(p.xz);
  float face=max(q.x,q.y);
  if(face<9.5||face>18.||p.y>=lamps.w)return vec3(0.);
  float along=min(q.x,q.y);
  vec3 gap=abs(lamps.xyz-along);
  float nearest=gap.x<gap.y?lamps.x:lamps.y;
  if(gap.z<abs(nearest-along))nearest=lamps.z;
  vec2 local=q.x>q.y?vec2(10.47,nearest):vec2(nearest,10.47);
  vec2 delta=local*sign(p.xz+vec2(.0001))-p.xz;
  vec3 toLamp=vec3(delta.x,lamps.w-p.y,delta.y);
  float incidence=max(0.,dot(n,normalize(toLamp)));
  vec2 offset=vec2(along-nearest,face-11.45);
  float falloff=exp(-dot(offset*vec2(.32,.23),offset));
  float range=1./(1.+.037*dot(toLamp,toLamp));
  vec2 foot=q-vec2(11.04);
  float corner=exp(-.235*dot(foot,foot))*max(0.,n.y);
  // The bright centre and a dimmer pair of reflected lobes pick out
  // facets below the lamp. The narrow lobe stretches away from the pier.
  vec3 eye=normalize(cameraPosition-p);
  vec3 halfRay=eye+normalize(toLamp);
  float reflection=max(0.,dot(n,halfRay)*inversesqrt(max(.001,dot(halfRay,halfRay))));
  float sheen=.42*pow(reflection,12.)+.83*pow(reflection,47.);
  float skirt=exp(-dot(offset*vec2(.73,.071),offset));
  float lit=incidence*range*(falloff+sheen*skirt);
  return tint*(lit+.25*corner)*smoothstep(9.5,10.65,face);
 }
`;

// Reflections on the underside of the rail and on the polished deck use
// the same emitter spacing and linear light as the actual gallery below.
export function galleryProfile(world){
 const {lamps,colour}=profiles[world]??profiles.observatory;
 return {centres:lamps.slice(0,3),tint:colour.split(',').map(Number)};
}

export function galleryLamp(world){
 const {lamps,colour}=profiles[world];
 return 'vec4('+lamps.map(v=>v.toFixed(2)).join(',')+'),vec3('+colour+')';
}

// A broad sky reflection above a darker horizon, and a narrow reflection
// of the lamp rail below it. Keep the lobes in world space while orbiting.
// Evaluate on the piers and their corner fittings, never on a playing tile.
const reflectedRail=`
 vec3 reflectedRail(vec3 n,vec3 eye,float metal,float roughness,vec3 lamps,float energy){
  vec3 ray=(vec4(reflect(-eye,n),0.)*viewMatrix).xyz;
  float height=ray.y+.09*ray.x-.06*ray.z;
  float width=.08+.27*roughness;
  float sky=1.-smoothstep(.0,width+.14,abs(height-.27));
  float rail=1.-smoothstep(.0,width,abs(height+.18));
  float strength=(.14+.86*metal)*(1.-.78*roughness);
  // A broken skylight on curved casings. Blur the bar boundaries when
  // the normal changes faster than a pixel across a bevel.
  float rib=abs(ray.x*.86-ray.z*.51);
  float soft=.045+.15*roughness;
  float pane=smoothstep(.15,.15+soft,rib)*(1.-smoothstep(.59,.59+soft,rib));
  float trim=1.-smoothstep(.0,soft,abs(height-.49));
  return strength*(vec3(.20,.31,.48)*sky*(.79+.51*pane)+lamps*rail*energy*.76
    +vec3(.49,.69,.97)*trim*(.12+.55*pane));
 }
`;

// Local coordinates are relative to the centre of the dish / lantern.
// The housing and the nearby sill use the same light cycle.
const lanternProfiles={
 observatory:['.14,.72,1.', '2.51','1.-smoothstep(.0,.45,abs(dot(q,vec2(cos(t),sin(t)))))'],
 shipyard:['1.,.43,.08', '2.43','.5+.5*sin(2.8*t+3.1*q.x)'],
 heliostat:['1.,.62,.13', '2.24','.6+.4*sin(1.7*t+3.*length(q))'],
 frost:['1.,.53,.17', '2.18','.5+.5*cos(1.32*t)'],
 abyss:['.04,1.,.72', '2.58','.5+.5*cos(4.3*length(q)-2.15*t)'],
 forge:['1.,.18,.012', '2.52','.51+.28*sin(3.71*t+5.*q.x)+.21*cos(7.23*t-4.*q.y)'],
 grotto:['.08,.72,1.', '2.28','.5+.5*cos(3.2*q.x-1.6*t)'],
 sanctuary:['1.,.49,.12', '2.14','.66+.34*sin(1.23*t+.67*cos(t*2.7))']
};

// The optical centre and the clock are shared by the glass, the cast
// light on the mounting sill, and the air around each individual lamp.
export function lampAnchor(world){
 const [colour,height]=lanternProfiles[world];
 return {height:Number(height)-3.50,radius:10.65+.82,colour:colour.split(',').map(Number)};
}

// The second UV set marks the driven parts of the Blender assembly.
// x is the mechanical coupling (-1 for an opposing shaft), y the phase
// of the individual petal, reed or pendant. The bracket stays stationary.
const drives={
 observatory:`
  float tilt=.108*sin(.48*time);
  vec3 r=p-vec3(0.,2.05,.82);
  r.yz=turnLamp(tilt)*r.yz;
  n.yz=turnLamp(tilt)*n.yz;
  mat2 pan=turnLamp(.82*sin(.31*time));
  r.xz=pan*r.xz;
  n.xz=pan*n.xz;
  p=r+vec3(0.,2.05,.82);`,
 shipyard:`
  vec2 pivot=vec2(.6*uv1.x,.71);
  mat2 drum=turnLamp(uv1.x*2.7*sin(.55*time));
  p.xz=pivot+drum*(p.xz-pivot);
  n.xz=drum*n.xz;`,
 frost:`
  vec2 pivot=vec2(0.,.8);
  mat2 sweep=turnLamp(.99*time);
  p.xz=pivot+sweep*(p.xz-pivot);
  n.xz=sweep*n.xz;`,
 forge:`
  vec2 pivot=vec2(0.,.82);
  mat2 eddy=turnLamp((.54-.37*uv1.y)*time);
  p.xz=pivot+eddy*(p.xz-pivot);
  p.y+=.012*sin(2.1*time+phase);
  n.xz=eddy*n.xz;`,
 heliostat:`
  vec2 radial=vec2(cos(phase+.31),sin(phase+.31));
  vec3 hinge=vec3(.23*radial.x,1.89,.82+.23*radial.y);
  vec3 arm=p-hinge;
  mat2 rise=turnLamp(.16*sin(.68*time+.6*cos(phase))-.06);
  vec2 reach=vec2(dot(radial,arm.xz),arm.y);
  vec2 normalArm=vec2(dot(radial,n.xz),n.y);
  vec2 a=rise*reach-reach,b=rise*normalArm-normalArm;
  p+=vec3(a.x*radial.x,a.y,a.x*radial.y);
  n+=vec3(b.x*radial.x,b.y,b.x*radial.y);`,
 grotto:`
  float bend=.047*sin(1.38*time-phase)*smoothstep(1.91,2.77,p.y);
  p.xz+=bend*vec2(cos(phase),sin(phase));`,
 abyss:`
  float tip=smoothstep(1.82,2.91,p.y);
  p.xz+=tip*vec2(.106*sin(1.5*time+1.3*p.z)+.065*sin(time+.4*phase),
                  .087*sin(.95*time+phase));
  p.y+=tip*.043*sin(.83*time+phase);`,
 sanctuary:`
  vec2 hinge=vec2(.92*cos(phase),2.536);
  mat2 swing=turnLamp(.183*sin(1.8*time+.53*cos(phase))+.077*sin(2.7*time+phase));
  p.xy=hinge+swing*(p.xy-hinge);
  n.xy=swing*n.xy;`
};

function lightLantern(material,world,clock){
 const [colour,height,cycle]=lanternProfiles[world];
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const luminous=material.name.endsWith(' 4');
 material.customProgramCacheKey=()=>key+'|pier-light-'+world+(luminous?'-core':'');
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.lanternTime=clock;
  // The installed gallery shares the rail's progress uniform. Standalone
  // asset viewers still have a valid unpowered state.
  shader.uniforms.lampCharge={value:0};
  const header='uniform float lanternTime, lampCharge; varying vec3 fittingP, toLamp; varying vec2 drivePulse; varying float lampTime, saddleDistance;\n';
  shader.vertexShader=header+`
   #ifndef USE_UV1
    attribute vec2 uv1;
   #endif
   mat2 turnLamp(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void driveLamp(inout vec3 p,inout vec3 n){
    float time=lanternTime+1.713*float(gl_InstanceID);
    lampTime=time;
    float phase=6.283185*uv1.y;
    drivePulse=vec2(abs(uv1.x),.5+.5*cos(time*1.41-phase));
    saddleDistance=abs(uv1.x)<.5?uv1.y:0.;
    if(abs(uv1.x)<.5)return;
    ${drives[world]}
   }
  `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    vec3 carried=position;
    driveLamp(carried,objectNormal);`)
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed=carried;
    fittingP=carried-vec3(0.,0.,.82);
    toLamp=vec3(0.,${height},0.)-fittingP;
    #ifdef USE_INSTANCING
     toLamp=mat3(instanceMatrix)*toLamp;
    #endif
    toLamp=mat3(modelViewMatrix)*toLamp;`);
  shader.fragmentShader=reflectedRail+header+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    float t=lampTime;
    vec2 q=fittingP.xz;
    float energy=${cycle};
    vec3 glow=vec3(${colour});
    vec3 v=fittingP-vec3(0.,${height},0.);
    float pool=1./(1.+2.4*dot(v,v));
    vec3 eye=normalize(vViewPosition);
    float rim=1.-clamp(dot(normal,eye),0.,1.);
    float highlight=drivePulse.x*drivePulse.y;
    // Separate the moving head from the stepped shoe. Keep the
    // dark recesses below the lip even on the white polar casting.
    float shoulder=smoothstep(1.35,1.94,fittingP.y);
    float seat=1.-smoothstep(.02,.17,abs(fittingP.y-1.49));
    outgoingLight*=mix(.67,1.,shoulder)*(1.-.26*seat);
    outgoingLight+=glow*highlight*(.042+.24*rim*rim);
    outgoingLight+=glow*pool*(.058+.14*energy+.26*rim*rim);
    // Let each cut catch the lamp on its inward-facing lip. The outward
    // faces retain the cold environment reflection above the horizon.
    float inward=max(0.,dot(normal,toLamp*inversesqrt(max(dot(toLamp,toLamp),.0001))));
    float gloss=1.-roughnessFactor;
    float glint=dot(reflect(-eye,normal),toLamp*inversesqrt(max(dot(toLamp,toLamp),.0001)));
    float strip=smoothstep(.67,.97,glint)*gloss;
    outgoingLight+=glow*pool*inward*(.14+.16*energy+strip*.48);
    outgoingLight+=reflectedRail(normal,eye,metalnessFactor,roughnessFactor,glow,pool*energy);
    ${luminous?'outgoingLight+=totalEmissiveRadiance*(.72*energy-.32);':''}
    // Both light guides fill towards the head from the sill. The bright
    // return stops on the active section even with animation disabled.
    if(saddleDistance>0.){
     float aa=min(.21,.024+fwidth(saddleDistance)*.65);
     float charged=step(.0001,lampCharge)*(1.-smoothstep(lampCharge-aa,lampCharge+aa,saddleDistance));
     float hot=charged*exp(-19.*abs(lampCharge-saddleDistance));
     ${luminous?`
      outgoingLight=outgoingLight*.12+glow*(.04+charged*(.91+.25*energy)+hot*.81);
     `:`
      outgoingLight+=glow*(.22*charged+.35*hot)*(.45+.55*rim);
     `}
    }else{
     float foot=smoothstep(.86,1.58,abs(q.x))*(1.-smoothstep(1.56,2.1,abs(q.x)));
     outgoingLight+=glow*foot*lampCharge*(.10+.15*rim);
    }
   }
   #include <opaque_fragment>`);
 };
}

// One casting per side. In Blender the outboard strip follows the curved
// lip of the span, so its highlights stay on the metal in either view.
function lightSpan(material,world,clock){
 const [lamp,height,cycle]=lanternProfiles[world];
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'|span-'+world;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.spanClock=clock;
  shader.uniforms.lampCharge={value:0};
  const header='varying vec3 spanP; varying vec2 spanSurface;\n';
  shader.vertexShader=header+`
   #ifndef USE_UV1
    attribute vec2 uv1;
   #endif
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   spanP=position;
   spanSurface=vec2(uv1.x,1.713*float(gl_InstanceID));
  `);
  shader.fragmentShader=washFor(world)+header+reflectedRail+'uniform float spanClock,lampCharge;\n'+shader.fragmentShader
   .replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    float bevelMetal=1.-step(.4,abs(spanSurface.x-2.));
    metalnessFactor=mix(.26,.64,bevelMetal);
    roughnessFactor=mix(.41,.235,bevelMetal);
   `)
   .replace('#include <opaque_fragment>',`
   {
    float t=spanClock+spanSurface.y;
    vec2 q=spanP.xz-vec2(0.,11.47);
    float distanceAlong=abs(q.x)-1.9;
    float pool=exp(-.29*distanceAlong*distanceAlong-1.6*pow(abs(spanP.y-${height}),2.));
    float cycle=${cycle};
    vec3 glow=vec3(${lamp});
    vec3 eye=normalize(vViewPosition);
    float graze=1.-clamp(dot(eye,normal),0.,1.);
    float pulse=pow(.5+.5*cos(1.94*distanceAlong-1.83*t),5.);
    float feed=.33+.35*cycle+.32*pulse;
    float glass=step(3.5,spanSurface.x);
    vec3 positionOnSpan=cameraPosition-vViewPosition*mat3(viewMatrix);
    outgoingLight=skyWash(outgoingLight,positionOnSpan,spanClock,.78*(1.-glass));
    float fringe=exp(-7.*abs(q.y-.24))*smoothstep(1.73,2.,spanP.y);
    outgoingLight+=glow*(pool*(.095+.18*cycle)+fringe*feed*(.10+.12*lampCharge));
    outgoingLight+=reflectedRail(normal,eye,metalnessFactor,roughnessFactor,glow,feed);
    outgoingLight+=glow*glass*(.39+.72*feed+.38*lampCharge+.31*graze);
   }
   #include <opaque_fragment>`);
 };
}

export function lightGallery(material,world,clock){
 if(material.name.startsWith('Span '))return lightSpan(material,world,clock);
 if(material.name.startsWith('Lantern '))return lightLantern(material,world,clock);
 if(material.name.startsWith('Corbel '))return finishCorbel(material,world,clock);
 const {colour,opening}=profiles[world];
 const [lamp,height,cycle]=lanternProfiles[world];
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const lit=material.name===world+' Light';
 material.customProgramCacheKey=()=>key+'|gallery-'+world+(lit?'-lit':'');
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.galleryClock=clock;
  shader.vertexShader='varying vec3 galleryPosition; varying float galleryPhase;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n galleryPosition=position;galleryPhase=1.713*float(gl_InstanceID);');
  shader.fragmentShader=washFor(world)+reflectedRail+'varying vec3 galleryPosition; varying float galleryPhase; uniform float galleryClock;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
   {
    float t=galleryClock+galleryPhase;
    float u=abs(galleryPosition.x);
    float y=galleryPosition.y+(${galleryBase(world).toFixed(3)});
    float pier=min(u,abs(u-7.24));
    ${opening}
    vec3 tint=vec3(${colour});
    float lip=smoothstep(9.43,10.66,galleryPosition.z);
    float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 surfacePoint=cameraPosition-vViewPosition*mat3(viewMatrix);
    outgoingLight=skyWash(outgoingLight,surfacePoint,galleryClock,.94*lip);
    // Recesses keep their baked shadow. Catch the sky on polished edges.
    outgoingLight+=vec3(.07,.133,.21)*edge*edge*lip*(.32+metalnessFactor);
    outgoingLight+=reflectedRail(normal,normalize(vViewPosition),metalnessFactor,roughnessFactor,tint,source)*lip;
    outgoingLight+=tint*source*(.085+.26*lip);
    vec2 q=vec2(galleryPosition.x,galleryPosition.z-11.47);
    float distance2=dot(q,q)+(y+3.50-${height})*(y+3.50-${height});
    float radiance=${cycle};
    float pool=exp(-.33*distance2);
    float grazing=smoothstep(.35,1.,edge);
    outgoingLight+=vec3(${lamp})*pool*(.135+.235*radiance+.105*grazing);
    ${lit?'outgoingLight+=totalEmissiveRadiance*(source*.57-.14);':''}
   }
   #include <opaque_fragment>`);
 };
}

// Blender's corner pieces are mounted in a local frame. x follows the
// chamfer, y is measured up from its heel and z points away from the tiles.
const cornerEffects={
 observatory:['.17,.64,1.', 'length(vec2(x,y-2.38))-.32', '.5+.5*cos(t*1.6-5.*x)'],
 shipyard:['1.,.43,.1', 'length(vec2(x,z-.72))-.48', '.65+.35*sin(t*1.7+x*4.)'],
 frost:['1.,.59,.23', 'length(vec2(abs(x)-.83,y-2.18))', '.78+.22*sin(t*1.4)'],
 grotto:['.22,.66,1.', 'length(vec2(x,y-2.07))-.57', '.5+.5*cos(2.4*y-.8*t+3.*x)'],
 sanctuary:['1.,.44,.095', 'length(vec2(x,y-2.38))-.48', '.72+.28*cos(t*1.3)'],
 forge:['1.,.19,.02', 'length(vec2(abs(x)-.57,y-2.88))-.27', '.66+.24*sin(t*2.7+x*4.)+.10*cos(t*6.8-z)'],
 abyss:['.04,.97,.82', 'length(vec2(x,y-2.55))-.52', '.48+.52*cos(3.2*x+2.7*y-t)'],
 heliostat:['1.,.66,.14', 'length(vec2(x,y-2.78))-.31', '.72+.28*sin(.83*t+3.*x-z)']
};

function finishCorbel(material,world,clock){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const [colour,distance,pulse]=cornerEffects[world];
 const beacon=material.name.endsWith(' 4');
 const sway=world==='heliostat'||world==='abyss';
 material.customProgramCacheKey=()=>key+'|corbel-'+world+(beacon?'-signal':'');
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.corbelTime=clock;
  const header='uniform float corbelTime; varying vec3 fitting; varying float cornerPhase;\n';
  shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   fitting=position;
   cornerPhase=1.713*float(gl_InstanceID);
   ${sway?`{
    float stem=smoothstep(1.86,3.15,position.y);
    float wave=.6*sin(corbelTime*1.7+position.z)+.4*sin(corbelTime*.72+position.x*1.6);
    transformed.x+=.088*stem*stem*wave;
   }`:''}`);
  shader.fragmentShader=reflectedRail+header+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    float x=fitting.x, y=fitting.y, z=fitting.z, t=corbelTime+cornerPhase;
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float spill=exp(-3.85*abs(${distance}))*smoothstep(-.4,.75,z);
    float pulse=${pulse};
    // The saddle shelters the base. The exposed lip picks up a broad
    // sky reflection above a narrower return from the light housing.
    float sky=smoothstep(1.54,3.2,y);
    float heel=smoothstep(.03,1.81,y)*smoothstep(-1.3,.27,z);
    float edgeLight=sky*rim*rim;
    outgoingLight*=.73+.27*heel;
    outgoingLight+=vec3(${colour})*edgeLight*(.082+.23*metalnessFactor);
    ${world==='abyss'||world==='frost'||world==='grotto'?`
     float band=sin(5.*x+3.1*z+t*.63)+.53*cos(6.*z-4.*y-t*.54);
     float width=.075+min(.3,fwidth(band));
     float caustic=1.-smoothstep(.0,width,abs(band));
     outgoingLight+=vec3(.39,.76,1.)*sky*caustic*(.048+.117*rim);
    `:''}
    outgoingLight+=vec3(${colour})*spill*(.093+.154*pulse);
    outgoingLight+=reflectedRail(normal,normalize(vViewPosition),metalnessFactor,roughnessFactor,vec3(${colour}),spill*pulse);
    outgoingLight+=vec3(.11,.155,.235)*rim*rim*(.31+metalnessFactor);
    ${beacon?'outgoingLight+=totalEmissiveRadiance*(.54*pulse-.29);':''}
   }
   #include <opaque_fragment>`);
 };
}
