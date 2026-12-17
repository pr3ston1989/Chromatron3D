import {scenicLight,weatherField,volumeSwitch} from './scenic-light.js';

// Static light and wind-scoured fissures share the 96 m survey sheet.
// The projection matches tools/bake-frost-light.mjs and the campaign key.
const polarLight=`
 uniform sampler2D polarSheet;
 uniform float polarReady;
 uniform float polarTime;
 float sunVisibility(vec3 p,vec3 n){
  vec3 q=p+.15*n;
  vec2 uv=.5+(q.xz-vec2(-.5,.75)*(q.y+8.))/96.;
  return 1.-polarReady*surveyShadow(polarSheet,uv,q.y,.51,p);
 }
`;

const surfaces={
 ground:`
  vec4 bed=texture2D(polarSheet,.5+p.xz/96.)*polarReady;
  float silt=.55*field+.23*sin(.36*p.x+.17*p.z+1.6*field)+.24*sin(.52*p.z);
  float powder=smoothstep(.17,.70,silt+.14*n.y-.27*bed.a);
  float exposed=(1.-powder)*.70+.29*bed.a;
  float wind=.26*p.x+.61*p.z+.46*sin(.24*p.z)+field;
  float drift=smoothstep(.4,.99,cos(wind-.38*polarTime))*powder;
  float sparkle=pow(max(0.,dot(ray,sun)),17.);
  float sheen=pow(max(0.,dot(ray,normalize(vec3(.32,.54,-.84)))),8.);
  float lens=dampGround*(1.-bed.g)*smoothstep(.41,.89,n.y);
  outgoingLight*=mix(vec3(.93,1.,1.02),vec3(.68,.89,.97),lens);
  outgoingLight+=vec3(.084,.21,.25)*lens*(.33+.67*sheen);
  outgoingLight*=mix(vec3(.18,.49,.63),vec3(.82,.93,.98),powder);
  outgoingLight+=direct*vec3(.029,.086,.092)*exposed*(.6+sparkle);
  outgoingLight+=vec3(.06,.069,.074)*drift*(.35+.65*day);
  // Compressed snow ridges on the exposed side of the windslab.
  float comb=cos(9.*wind+.46*sin(p.x*2.7)+1.4*field);
  float ridge=smoothstep(.04,.98,comb)*powder*(1.-bed.g);
  outgoingLight+=vec3(.065,.086,.096)*ridge*(.28+day);
  outgoingLight*=1.-.14*exposed*(1.-ridge);
  float lip=smoothstep(.02,.23,bed.b)*(1.-smoothstep(.24,.45,bed.b));
  outgoingLight+=vec3(.12,.22,.23)*lip*(.22+.78*day);
  outgoingLight=mix(outgoingLight,vec3(.002,.032,.079),smoothstep(.18,.93,bed.b));
  outgoingLight*=1.-.68*bed.g;
  outgoingLight+=vec3(.037,.068,.084)*(1.-day)*(1.-.88*bed.g);
  float lightPool=length((p.xz-vec2(-9.4,-16.2))/vec2(5.,2.8));
  outgoingLight+=vec3(.105,.043,.012)*(1.-smoothstep(.2,1.35,lightPool));
 `,
 ice:`
  float layer=p.y+.21*p.x-.12*p.z+.19*sin(p.x*1.35+.72*p.z);
  float bubble=.5+.5*sin(p.z*4.3+p.x*.72+layer*7.1);
  float fold=sin(3.54*layer+.28*bubble);
  float line=smoothstep(.89,.99,fold)*(1.-smoothstep(.3,1.2,fwidth(fold)));
  #ifdef SERAC
   float lift=smoothstep(.22,.96,1.-iceUV.y);
   float clarity=iceUV.x;
  #else
   float lift=smoothstep(-15.,-3.,p.y+.8*fold);
   float clarity=.5+.38*sin(p.x*.62+.94*p.z);
  #endif
  float fault=abs(sin(p.x*1.92+p.z*.67+.68*p.y+.21*sin(2.4*layer)));
  float split=(1.-smoothstep(.0,.035+fwidth(fault),fault))*smoothstep(.33,.9,bubble);
  float sheen=smoothstep(.04,.68,ray.y);
  float transmitted=(.12+.84*lift)*(.17+.71*clarity+.31*max(0.,dot(-n,sun)));
  outgoingLight*=vec3(.47,.67,.91)*(.49+.17*bubble);
  outgoingLight+=mix(vec3(.001,.010,.038),vec3(.017,.30,.39),transmitted)
                 +vec3(.19,.62,.76)*(rim*.51+line*.071*clarity+split*.19)*(.26+.68*lift)
                 +vec3(.12,.21,.29)*sheen*sheen;
  // Wind-polished blue faces split along the flow. A narrow bright cut
  // sits beside the fracture and disappears before it aliases at distance.
  float flow=p.x*.49+p.z*.218+.16*layer+.059*sin(p.z*2.7+.39*p.y);
  float aperture=fract(flow)-.5;
  float screen=max(.007,fwidth(flow));
  float nearEdge=1.-smoothstep(.072,.29,screen);
  float fissure=(1.-smoothstep(.0,.021+screen,abs(aperture)))*nearEdge;
  float cutEdge=(1.-smoothstep(.0,.02+screen,abs(aperture-.044)))*nearEdge;
  outgoingLight*=1.-.56*fissure;
  outgoingLight+=vec3(.12,.39,.45)*cutEdge*(.28+.72*day);
  outgoingLight+=vec3(.15,.43,.48)*(.3+.7*direct)*pow(max(0.,dot(ray,normalize(vec3(.38,.29,-.86)))),13.);
 `,
 rock:`
  vec3 slope=normalize(cross(dFdx(p),dFdy(p)));
  float fold=sin(1.05*p.x+.68*p.z+.95*p.y+.8*sin(p.z*1.5));
  float scree=sin(3.1*p.y+1.48*p.x+fold);
  float cover=smoothstep(.49,.92,dot(mix(n,slope,.3),vec3(.13,1.,-.16))+.18*fold+.071*scree);
  vec3 schist=vec3(.045,.072,.126)*(.59+.15*fold+.12*scree);
  vec3 firn=mix(vec3(.078,.158,.29),vec3(.87,.64,.52),day);
  outgoingLight=.25*outgoingLight+mix(schist*(.48+day),firn,cover)*.69;
  outgoingLight+=vec3(.24,.105,.061)*smoothstep(-6.,-1.,p.y)*(.24+.76*day);
 `,
 snow:`
  outgoingLight*=vec3(.91,.97,1.02);
  outgoingLight+=vec3(.13,.21,.25)*rim+.086*day;
 `,
 window:`
  float blind=.5+.5*cos(p.y*29.);
  float shade=smoothstep(-3.20,-2.41,p.y+.10*sin(2.*p.x));
  float blinds=.32+.68*smoothstep(-.8,.6,sin(p.x*1.67+.4*p.z)+.68);
  outgoingLight*=.13+.48*shade;
  outgoingLight+=vec3(.87,.285,.054)*(.11+.19*blind+.85*shade)*blinds;
  outgoingLight+=vec3(.02,.05,.083)*(1.-shade);
  outgoingLight+=vec3(.31,.44,.53)*rim;
 `,
 metal:`
  outgoingLight+=vec3(.045,.106,.166)*rim+vec3(.46,.29,.12)*direct*pow(max(0.,dot(ray,sun)),23.);
 `,
 enamel:`
  outgoingLight=outgoingLight*vec3(1.49,.77,.42)+vec3(.08,.013,.002);
 `,
 beacon:`
  outgoingLight+=vec3(.53,.19,.021);
 `
};

function finishFor(name){
 if(name.startsWith('Talus '))return 'snow';
 if(name==='Terrain · frost')return 'ground';
 if(/schist|gneiss|moraine|exposed beds|weathered joints/.test(name))return 'rock';
 if(/Serac|Calved ice|clear fracture|blue ice|old glacier ice|glacial blue|core ice|sampling core/.test(name))return 'ice';
 if(/glazing|observation windows/.test(name))return 'window';
 if(/firn|cornice|windslab|snow lip|ice lip|wind-packed|wind crust|drift scallops|Drift across|frost crest|bank deposits/.test(name))return 'snow';
 if(/Orange|orange|enamel|pennant|supply sleeve/.test(name))return 'enamel';
 if(/pilot lights|heater traces|service lamps/.test(name))return 'beacon';
 return 'metal';
}

export function createFrostLighting(THREE,time){
 const sheet={value:null},ready={value:0};
 new THREE.TextureLoader().load(new URL('../assets/materials/frost-light.png',import.meta.url).href,texture=>{
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.flipY=false;
  sheet.value=texture;
  ready.value=1;
 });
 return function light(material){
  const kind=finishFor(material.name);
  const serac=material.name.startsWith('Serac ');
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-polar-'+(serac?'serac':kind);
  material.fog=false;
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.weatherMap=weatherField(THREE);
   shader.uniforms.cinematicVolume=volumeSwitch(THREE);
   if(serac){
    shader.vertexShader='varying vec2 iceUV;\n'+shader.vertexShader.replace(
     '#include <uv_vertex>','#include <uv_vertex>\niceUV=uv;');
    shader.fragmentShader='#define SERAC\nvarying vec2 iceUV;\n'+shader.fragmentShader;
   }
   Object.assign(shader.uniforms,{polarSheet:sheet,polarReady:ready,polarTime:time});
   shader.fragmentShader=scenicLight+polarLight+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
     vec3 n=normal*mat3(viewMatrix);
     vec3 ray=reflect(-eye,n);
     vec3 sun=normalize(vec3(-8.,16.,12.));
     float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
     float direct=sunVisibility(p,n);
     float day=direct*smoothstep(-.21,.86,dot(n,sun));
     outgoingLight*=mix(vec3(.23,.37,.56),vec3(1.16,.94,.80),day);
     outgoingLight+=vec3(.009,.017,.029);
     ${surfaces[kind]}
     ${kind==='ice'||kind==='rock'?'outgoingLight=weathered(outgoingLight,p,n,vec3(.057,.118,.145));':''}
     outgoingLight=groundEdge(outgoingLight,p,n);
     // Keep the near instruments clear and pool mist in the lower saddles.
     float range=length(p.xz);
     float farBank=smoothstep(19.,54.,range);
     float shelf=smoothstep(2.,16.,-p.y+sin(.39*p.x+.12*p.z));
     float haze=smoothstep(23.,82.,length(vViewPosition))*(.11+.87*farBank)*(.68+.32*shelf);
     float spindrift=sin(.22*p.x+.36*p.z-.31*polarTime);
     float driftBank=smoothstep(16.,32.,range)*smoothstep(5.,14.,-p.y+2.6*spindrift);
     haze=mix(haze,.96,.53*driftBank);
     vec3 air=mix(vec3(.04,.081,.174),vec3(.077,.154,.25),shelf);
     float sunset=smoothstep(38.,65.,range)*smoothstep(-14.,-3.,p.y);
     air+=vec3(.21,.091,.074)*sunset;
     air+=vec3(.061,.099,.12)*driftBank;
     float valleyVeil=bankMist(p,length(vViewPosition),polarTime*.10);
     air+=vec3(.14,.23,.33)*valleyVeil;
     haze=mix(haze,.94,valleyVeil*.55);
     outgoingLight=mix(outgoingLight,air,haze);
     outgoingLight=lightVolume(outgoingLight,p,polarSheet,polarReady,vec2(-.5,.75),vec3(.74,.94,1.23),polarTime);
    }
    #include <opaque_fragment>`);
  };
 };
}
