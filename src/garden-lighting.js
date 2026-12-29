import {scenicLight,weatherField,volumeSwitch} from './scenic-light.js';

// One linear data sheet for the whole garden. See tools/bake-garden-light.mjs.
// The red channel is depth along the sun, green is height above the valley
// floor datum, blue is terrain shelter and inverse alpha tracks path wear.
const sunlight=`
 uniform sampler2D gardenLight;
 uniform float gardenReady;
 uniform float gardenTime;

 float gardenSun(vec3 point,vec3 n){
  vec3 receiver=point+.13*n;
  vec2 uv=.5+(receiver.xz-vec2(.75,-.666667)*(receiver.y+8.))/96.;
  return 1.-gardenReady*surveyShadow(gardenLight,uv,receiver.y,.44,point);
 }
`;

const finishes={
 ground:`
  // Shade under the orchard, crevices at the arcade feet and cultivated strips
  // below the far terraces. Fade the narrow furrows before they alias.
  vec4 survey=texture2D(gardenLight,.5+point.xz/96.);
  float shelter=survey.b*gardenReady;
  float row=.16*point.z+.38*sin(.12*point.x)+.16*sin(.26*point.x)+.28*field;
  float beds=.81*smoothstep(22.,35.,radius)*(1.-smoothstep(.1,.45,fwidth(row)));
  float furrow=smoothstep(.18,.46,abs(fract(row)-.5));
  float bank=smoothstep(.18,.72,field+.16*sin(.49*point.z));
  float worn=smoothstep(.011,.18,1.-survey.a+.13*(field-.5))*gardenReady;
  float turf=smoothstep(.31,.67,field+.12*sin(1.46*point.x+.5*point.z)+.09*sin(2.4*point.z));
  float mulch=smoothstep(.13,.74,shelter);
  vec3 meadow=mix(vec3(.19,.57,.42),vec3(.79,.92,.44),bank);
  outgoingLight*=meadow*(.74+.37*turf);
  outgoingLight=mix(outgoingLight,vec3(.054,.095,.037)*(.27+.77*daylight),.69*mulch);
  outgoingLight=mix(outgoingLight,vec3(.42,.269,.124)*(.22+.89*daylight)*(.62+.75*field),worn);
  outgoingLight*=mix(vec3(1.),mix(vec3(.29,.50,.42),vec3(.79,.81,.55),furrow),beds);
  // Diffuse sky filters through the orange trees and open arches.
  outgoingLight*=1.-.72*shelter;
  outgoingLight+=vec3(.014,.025,.023)*(1.-daylight)*(1.-shelter);
 `,
 leaves:`
  float crown=.5+.5*sin(point.x*3.1+point.y*4.)*sin(point.z*3.3-.6*point.y);
  float tips=pow(max(0.,dot(n,sun)),2.)*(.46+.54*crown);
  outgoingLight*=vec3(.63,.82,.59)*(.78+.46*crown);
  float through=pow(max(0.,dot(-eye,sun)),3.)*max(0.,dot(-n,sun));
  outgoingLight+=direct*(tips*vec3(.102,.115,.013)+vec3(.44,.34,.059)*through);
  outgoingLight*=mix(vec3(.74,.97,.94),vec3(1.09,1.04,.89),crown);
  outgoingLight=canopy(outgoingLight,point,n,vec3(.113,.139,.032)*(.22+.78*direct));
 `,
 spill:`
  // Travel from the sluice to the paddles, then down into the millpond.
  vec2 mill=point.xz-vec2(22.55,6.65);
  float along=dot(mill,vec2(.872745,.488177))+point.y;
  float across=dot(mill,vec2(-.488177,.872745));
  float phase=along+gardenTime*1.35;
  float jet=sin(2.4*phase+3.1*sin(6.7*across+sin(.83*phase)));
  float foam=smoothstep(.52,.98,jet*.55+sin(27.*across+phase*1.7+jet)*.45);
  float plunge=1.-smoothstep(-7.93,-6.84,point.y);
  outgoingLight*=vec3(.34,.66,.72)*(.83+.12*jet);
  outgoingLight+=vec3(.49,.74,.71)*(.04+.43*foam+.33*plunge)*(.43+.57*direct);
 `,
 water:`
  vec2 flow=vec2(point.x+.32*point.z,point.z-.32*point.x);
  float drift=sin(flow.x*2.7+flow.y*1.3-gardenTime*.75);
  float waveA=sin(flow.x*3.1+gardenTime*1.1+sin(flow.y*4.4-gardenTime));
  float waveB=cos(flow.y*14.7-gardenTime*1.7+1.6*waveA+drift);
  float eddy=sin(flow.y*18.4-flow.x*2.6+gardenTime*2.+1.9*drift);
  float sparkle=smoothstep(.55,.96,.46*waveB+.54*eddy)*smoothstep(-.4,.85,waveA);
  float bank=texture2D(gardenLight,.5+point.xz/96.).g*31.875-27.;
  float openSky=1.-gardenReady*smoothstep(.17,1.3,bank-point.y);
  float sky=pow(1.-clamp(dot(n,eye),0.,1.),2.);
  outgoingLight*=vec3(.29,.75,.93)*(.89+.11*drift);
  outgoingLight+=openSky*(vec3(.013,.072,.10)*(.65+.16*waveB+.13*eddy+sky)
                          +vec3(.51,.43,.32)*sparkle*(.12+.88*direct)*max(n.y,0.));
 `,
 mirror:`
  // Alternate sky and orchard reflections across the tilted individual panes.
  vec3 ray=reflect(-eye,n);
  float sky=smoothstep(-.27,.19,ray.y);
  float gleam=1.-smoothstep(.0,.15,abs(ray.y-.25*ray.x-.25));
  float ridge=ray.y+.085*sin(9.*ray.x+3.*ray.z)+.053*sin(17.*ray.x-5.*ray.z);
  float sunset=exp(-6.*abs(ridge-.07));
  outgoingLight*=vec3(.55,.81,.94);
  float sunDisk=pow(max(0.,dot(ray,sun)),24.);
  outgoingLight+=mix(vec3(.011,.041,.018),vec3(.033,.162,.196),sky)
                +vec3(.29,.38,.35)*gleam+vec3(.81,.46,.115)*sunDisk*direct
                +vec3(.31,.203,.086)*sunset;
 `,
 metal:`
  float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  float patina=.5+.5*sin(point.y*9.+point.x*4.)*cos(point.z*8.6+point.x*5.);
  outgoingLight*=.83+.28*patina;
  outgoingLight+=vec3(.054,.114,.122)*rim
                +vec3(.24,.18,.085)*pow(max(0.,dot(reflect(-eye,n),sun)),18.)*direct;
 `,
 stone:`
  // Stagger the joints on vertical ashlar faces. Only shade masonry,
  // leaving carved coping, horizontal paths and timber uninterrupted.
  float course=point.y*1.86;
  float along=abs(n.x)>abs(n.z)?point.z:point.x;
  vec2 block=vec2(along*.79+.5*mod(floor(course),2.),course);
  vec2 width=max(fwidth(vec2(along*.79,course)),vec2(.001));
  vec2 joint=1.-smoothstep(vec2(0.),width+.018,abs(fract(block+.5)-.5));
  float variation=fract(dot(floor(block),vec2(.73,.41)))-.5;
  float face=(1.-smoothstep(.15,.55,abs(n.y)))*(1.-smoothstep(.12,.34,max(width.x,width.y)));
  outgoingLight*=1.+face*(.093*variation-.19*max(joint.x,joint.y));
 `,
 other:'',
 hillside:'',
 deck:`
  // Keep the readable face clear of projected scenery. Let the cut limestone
  // shift from cooler shade at the front to sunlight at the opposite edge.
  outgoingLight*=mix(vec3(.76,.80,.92),vec3(1.23,1.09,.92),
                     smoothstep(-14.,14.,point.x*.8-point.z*.6));
 `
};

function finishFor(name){
 if(/^(Talus |Hillside |Ochre limestone|Dry limestone|Pale limestone|heliostat )/.test(name))return 'hillside';
 if(name==='Terrain · heliostat')return 'ground';
 if(name==='Millrace whitewater')return 'spill';
 if(['Garden running water','Irrigation current','Runnel water'].includes(name))return 'water';
 if(/canopy|needle pads|foliage|crown|sage leaves|olive tips|sunlit tips|reed leaves/i.test(name))return 'leaves';
 if(name==='Heliostat coated glass'||name==='Heliostat shadowed panes')return 'mirror';
 if(/glass|brass|copper|bronze|verdigris|bearing edges|weathered pans|fittings|axles|heliostat backing|Terrace heliostat body/i.test(name))return 'metal';
 if(/limestone|dry stone|ashlar|body|substructure|casing|brick|exposed beds/i.test(name))return 'stone';
 return 'other';
}

export function createGardenLighting(THREE,time){
 const sheet={value:null},ready={value:0};
 new THREE.TextureLoader().load(new URL('../assets/materials/garden-light.png',import.meta.url).href,texture=>{
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.flipY=false;
  sheet.value=texture;
  ready.value=1;
 });
 return function light(material,kind=finishFor(material.name)){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-garden-'+kind;
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.weatherMap=weatherField(THREE);
   shader.uniforms.cinematicVolume=volumeSwitch(THREE);
   Object.assign(shader.uniforms,{gardenLight:sheet,gardenReady:ready,gardenTime:time});
   shader.fragmentShader=scenicLight+sunlight+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 n=normal*mat3(viewMatrix);
     vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
     vec3 sun=normalize(vec3(9.,12.,-8.));
     float radius=length(point.xz);
     ${kind==='deck'?finishes.deck:`
     float direct=gardenSun(point,n);
     float facing=smoothstep(-.26,.62,dot(n,sun));
     float daylight=direct*(.20+.80*facing);
     outgoingLight*=mix(vec3(.32,.44,.60),vec3(1.34,1.02,.73),daylight);
     outgoingLight+=vec3(.009,.015,.022)*(1.-daylight);
     ${finishes[kind]}
     ${kind==='hillside'?'outgoingLight=weathered(outgoingLight,point,n,vec3(.046,.023,.009));':''}
     outgoingLight=groundEdge(outgoingLight,point,n);
     float distanceFog=smoothstep(37.,86.,length(vViewPosition));
     float valley=smoothstep(15.,43.,radius);
     float lowMist=smoothstep(10.,19.,-point.y+.92*sin(point.x*.42+gardenTime*.057));
     float haze=valley*(.10+.85*distanceFog)*(.57+.43*lowMist);
     vec3 air=mix(vec3(.068,.154,.195),vec3(.50,.325,.154),smoothstep(-.05,.82,dot(-eye,sun)));
     air+=vec3(.094,.070,.042)*lowMist;
     float valleyVeil=bankMist(point,length(vViewPosition),gardenTime*.042);
     air+=vec3(.145,.097,.034)*valleyVeil;
     haze=mix(haze,.90,valleyVeil*.49*valley);
     outgoingLight=mix(outgoingLight,air+vec3(.042,.051,.039)*lowMist,haze);
     outgoingLight=lightVolume(outgoingLight,point,gardenLight,gardenReady,vec2(.75,-.666667),vec3(.95,.72,.36),gardenTime);
     `}
    }
    #include <opaque_fragment>`);
  };
 };
}
