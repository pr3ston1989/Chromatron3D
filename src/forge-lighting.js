import {scenicLight,weatherField,volumeSwitch} from './scenic-light.js';

// Static shadows and diffuse bounce from the actual pours, moulds and lava.
// Same coordinate system as tools/bake-forge-light.mjs, XZ in metres.
const lightField=`
 uniform sampler2D kilnSheet;
 uniform float kilnReady;
 uniform float kilnTime;
 float forgeSun(vec3 point,vec3 n){
  vec3 q=point+n*.155;
  vec2 spot=(q.xz-vec2(-.5,.75)*(q.y+8.))/96.;
  return 1.-kilnReady*surveyShadow(kilnSheet,spot+.5,q.y,.54,point);
 }
`;

const finishes={
 ground:`
  float shale=.37*p.x+.59*p.z+.84*sin(p.z*.31)+2.4*(field-.5);
  float fold=cos(shale+sin(1.55*p.y+.7*p.x)+.33*sin(p.z*2.7));
  float crust=smoothstep(.22,.80,field+.14*fold+.16*n.y-.19*sampleBed.g);
  float fault=abs(sin(shale*1.12+1.3*field+.57*sin(.9*p.x)));
  float crack=1.-smoothstep(.015,.09+fwidth(fault),fault);
  float ash=smoothstep(.41,.83,mix(field,reliefSample.r,.53)+.12*fold);
  outgoingLight*=mix(vec3(.30,.38,.53),vec3(.56,.60,.69),crust);
  outgoingLight+=vec3(.016,.023,.032)*ash*(.45+.55*day);
  outgoingLight*=1.-.28*crack;
  outgoingLight+=fire*(.43+.94*crack+.34*max(0.,fold));
  outgoingLight+=vec3(.014,.019,.032)*ash*(1.-crust)*(1.-sampleBed.g);
  outgoingLight*=1.-.66*sampleBed.g*kilnReady;
 `,
 basalt:`
  float band=sin(.71*p.x-.32*p.z+1.75*p.y+.66*sin(.88*p.z+.24*p.y));
  float grit=sin(2.4*p.y+band)*cos(3.*p.x-.86*p.z);
  float weather=smoothstep(.55,.98,n.y+.16*band+.07*grit);
  float fractures=abs(sin(1.37*p.y+.45*band+.24*grit-.23*p.x+.17*p.z));
  float lip=(1.-smoothstep(.0,.08+fwidth(fractures),fractures))*smoothstep(-.35,.76,grit);
  outgoingLight*=vec3(.52,.63,.90)*(.64+.17*band+.12*grit+.29*weather-.24*lip);
  outgoingLight+=vec3(.025,.027,.039)*rim*(.78+.22*grit);
  outgoingLight+=vec3(.043,.024,.021)*day*weather;
  outgoingLight+=fire*(.31+.46*max(0.,-n.y)+.092*band);
 `,
 metal:`
  float reflection=pow(max(0.,dot(ray,sun)),24.);
  float burnish=pow(max(0.,1.-abs(ray.y)),6.);
  outgoingLight+=vec3(.048,.084,.144)*(.71*rim+.26*burnish)+vec3(.48,.25,.14)*reflection*day;
  outgoingLight+=fire*(.086+.22*burnish+.25*max(0.,-n.y));
 `,
 copper:`
  outgoingLight*=vec3(1.08,.72,.54);
  outgoingLight+=vec3(.21,.084,.031)*rim+fire*(.15+.35*rim);
 `,
 channel:`
  outgoingLight+=vec3(1.,.144,.007)*(.79*flow+.21*glow*core);
 `,
 melt:`
  outgoingLight+=vec3(.55,.073,.003)*min(1.,totalEmissiveRadiance.r)*pulse;
 `,
 fault:`
  float dip=sin(p.x*.84+p.z*.59+.55*sin(.8*kilnTime+p.y));
  outgoingLight*=smoothstep(-.37,.94,dip)*.78+.08;
 `
};

function finishFor(name){
 if(name.startsWith('Talus '))return 'basalt';
 if(name==='Terrain · forge')return 'ground';
 if(name==='Forge channel lava')return 'channel';
 if(name==='Caldera exposed melt')return 'fault';
 if(/molten|flowing metal|throat|incandescence|Runout iron|pouring stream|seam embers|Cooling lava|Hot scale|Tapping race/.test(name))return 'melt';
 if(/Caldera|lava seams|ash |basalt|Basalt|exposed beds|weathered joints|crest|channel edges|slag crust|fractures|Cinder|magnetite|Hematite|bank deposits/.test(name))return 'basalt';
 if(/copper|oxidised|Oxidised|primer|ochre|trim|fittings|Kiln enamel/.test(name))return 'copper';
 return 'metal';
}

export function createForgeLighting(THREE,time){
 const sheet={value:null},ready={value:0};
 new THREE.TextureLoader().load(new URL('../assets/materials/forge-light.png',import.meta.url).href,texture=>{
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.flipY=false;
  sheet.value=texture;
  ready.value=1;
 });
 return function light(material){
  const kind=finishFor(material.name);
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-forge-'+kind;
  material.fog=false;
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.weatherMap=weatherField(THREE);
   shader.uniforms.cinematicVolume=volumeSwitch(THREE);
   Object.assign(shader.uniforms,{kilnSheet:sheet,kilnReady:ready,kilnTime:time});
   shader.fragmentShader=scenicLight+lightField+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
     vec3 n=normal*mat3(viewMatrix);
     vec3 ray=reflect(-eye,n);
     vec3 sun=normalize(vec3(-8.,16.,12.));
     float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
     float span=max(abs(p.x),abs(p.z));
     vec4 sampleBed=texture2D(kilnSheet,.5+p.xz/96.);
     float above=p.y-(sampleBed.a*31.875-27.);
     float pulse=.95+.074*sin(2.8*kilnTime+.66*p.x+.26*p.z)+.043*sin(5.1*kilnTime-.46*p.x);
     float flux=kilnReady*sampleBed.b*pulse*(1.-smoothstep(41.,47.,span));
     vec3 fire=vec3(.97,.172,.019)*flux/(1.+.18*above*above);
     ${['melt','channel','fault'].includes(kind)?'':`
     float day=forgeSun(p,n)*smoothstep(-.18,.92,dot(n,sun));
     outgoingLight*=mix(vec3(.19,.28,.49),vec3(.94,.83,.80),day);
     outgoingLight+=vec3(.004,.006,.013);
     `}
     ${finishes[kind]}
     ${kind==='basalt'?'outgoingLight=weathered(outgoingLight,p,n,vec3(.068,.027,.008));':''}
     outgoingLight=groundEdge(outgoingLight,p,n);
     float range=length(p.xz);
     float valley=smoothstep(3.,16.,-p.y+1.37*sin(.32*p.x-.23*p.z));
     float distanceFog=smoothstep(23.,64.,range);
     float haze=smoothstep(24.,73.,length(vViewPosition))*(.046+.89*distanceFog)*(.62+.38*valley);
     float smoke=sin(.48*p.z-.27*p.x+.28*kilnTime+.16*p.y);
     float ashBank=smoothstep(15.,32.,range)*smoothstep(4.,15.,-p.y+3.*smoke);
     haze=mix(haze,.94,.46*ashBank);
     vec3 air=mix(vec3(.048,.044,.078),vec3(.123,.057,.048),valley);
     air+=vec3(.21,.055,.013)*ashBank*flux;
     air+=vec3(.066,.065,.087)*smoothstep(36.,68.,range);
     float valleyVeil=bankMist(p,length(vViewPosition),kilnTime*.12);
     air+=vec3(.12,.035,.01)*valleyVeil;
     haze=mix(haze,.94,valleyVeil*.63);
     outgoingLight=mix(outgoingLight,air,haze);
     outgoingLight=lightVolume(outgoingLight,p,kilnSheet,kilnReady,vec2(-.5,.75),vec3(.83,.255,.087),kilnTime);
    }
    #include <opaque_fragment>`);
  };
 };
}
