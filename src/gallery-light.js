// Coordinates match the elevation in pier-galleries.py. Each bay is
// instanced on all four sides. Only the time uniform changes at runtime.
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
  return tint*(incidence*falloff*range+.25*corner)*smoothstep(9.5,10.65,face);
 }
`;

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
  return strength*(vec3(.18,.28,.44)*sky+lamps*rail*energy*.65);
 }
`;

export function lightGallery(material,world,clock){
 if(material.name.startsWith('Corbel '))return finishCorbel(material,world,clock);
 const {colour,opening}=profiles[world];
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const lit=material.name===world+' Light';
 material.customProgramCacheKey=()=>key+'|gallery-'+world+(lit?'-lit':'');
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.galleryClock=clock;
  shader.vertexShader='varying vec3 galleryPosition;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n galleryPosition=position;');
  shader.fragmentShader=reflectedRail+'varying vec3 galleryPosition; uniform float galleryClock;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
   {
    float t=galleryClock;
    float u=abs(galleryPosition.x);
    float y=galleryPosition.y+(${galleryBase(world).toFixed(3)});
    float pier=min(u,abs(u-7.24));
    ${opening}
    vec3 tint=vec3(${colour});
    float lip=smoothstep(9.43,10.66,galleryPosition.z);
    float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    // Recesses keep their baked shadow. Catch the sky on polished edges.
    outgoingLight+=vec3(.07,.133,.21)*edge*edge*lip*(.32+metalnessFactor);
    outgoingLight+=reflectedRail(normal,normalize(vViewPosition),metalnessFactor,roughnessFactor,tint,source)*lip;
    outgoingLight+=tint*source*(.085+.26*lip);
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
  const header='uniform float corbelTime; varying vec3 fitting;\n';
  shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   fitting=position;
   ${sway?`{
    float stem=smoothstep(1.86,3.15,position.y);
    float wave=.6*sin(corbelTime*1.7+position.z)+.4*sin(corbelTime*.72+position.x*1.6);
    transformed.x+=.088*stem*stem*wave;
   }`:''}`);
  shader.fragmentShader=reflectedRail+header+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    float x=fitting.x, y=fitting.y, z=fitting.z, t=corbelTime;
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float spill=exp(-3.85*abs(${distance}))*smoothstep(-.4,.75,z);
    float pulse=${pulse};
    outgoingLight+=vec3(${colour})*spill*(.093+.154*pulse);
    outgoingLight+=reflectedRail(normal,normalize(vViewPosition),metalnessFactor,roughnessFactor,vec3(${colour}),spill*pulse);
    outgoingLight+=vec3(.11,.155,.235)*rim*rim*(.31+metalnessFactor);
    ${beacon?'outgoingLight+=totalEmissiveRadiance*(.54*pulse-.29);':''}
   }
   #include <opaque_fragment>`);
 };
}
