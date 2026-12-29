import {scenicLight,weatherField,volumeSwitch} from './scenic-light.js';

// The static rock casts shadows even in Performance mode. The same texture
// carries the two pools of bounced light and the floor's access to skylight.
const chamber=`
 uniform sampler2D cavernSheet;
 uniform float cavernReady;
 uniform float cavernTime;
 float skylight(vec3 p,vec3 n){
  vec3 q=p+n*.17;
  vec2 uv=.5+(q.xz+vec2(15.,9.)/11.*(q.y+8.))/96.;
  return 1.-cavernReady*surveyShadow(cavernSheet,uv,q.y,.58,p);
 }
`;

const finishes={
 deck:`
  float edge=smoothstep(4.,14.,length(p.xz));
  outgoingLight*=mix(vec3(.96,.93,1.10),vec3(.69,.64,.97),edge);
 `,
 ground:`
  float seam=sin(.46*p.x-.81*p.z+.56*p.y+1.4*field);
  float mica=1.-smoothstep(.015,.09+fwidth(seam),abs(seam));
  outgoingLight*=mix(.43,1.05,field)*mix(1.,light.a,cavernReady);
  outgoingLight+=bounced*mica*.105+light.b*vec3(.002,.026,.032)*cavernReady;
  // Fine wet mineral bands follow the contour rather than the view.
  float vein=abs(sin(3.2*p.y+.45*p.x+.8*seam+field));
  float deposit=1.-smoothstep(.06,.22+fwidth(vein),vein);
  outgoingLight+=deposit*(.44*bounced+vec3(.014,.012,.024)*direct);
  outgoingLight+=vec3(.006,.061,.092)*light.b*cavernReady*(.5+.5*rim);
 `,
 arcade:`
  outgoingLight*=vec3(.78,.78,.85);
 `,
 basalt:`
  float drift=sin(.84*p.x+.47*p.z+.43*p.y);
  float strata=sin(2.15*p.y+.4*p.x-.23*p.z+1.6*drift+.21*sin(4.5*p.y+p.x));
  float lip=smoothstep(.81,.99,strata)*smoothstep(-.45,.65,drift);
  outgoingLight*=.84+.12*lip;
  outgoingLight+=lip*(.09*bounced+vec3(.003,.002,.006)*direct);
 `,
 wet:`
  float flow=sin(p.z*3.4+.84*cavernTime+sin(p.x*3.8));
  float ripple=sin(p.x*6.8+p.z*8.1-1.6*cavernTime+1.2*flow);
  outgoingLight+=vec3(.008,.102,.136)*(.48+.19*flow+.33*ripple)
                 +vec3(.11,.38,.42)*smoothstep(.75,1.,ripple)*smoothstep(.47,1.,flow);
 `,
 lens:`
  float horizon=ray.y+.38*ray.z-.34*ray.x;
  float gleam=exp(-11.*abs(horizon-.42-.047*sin(.45*cavernTime)));
  float reflection=pow(max(0.,dot(ray,normalize(vec3(.58,.42,-.75)))),7.);
  // glTF reverses Blender's UV V axis about .5 during export.
  float radius=length(facetUV-vec2(0.,1.));
  float radialFeather=clamp(fwidth(radius),.01,.14);
  float focus=.51+.065*sin(cavernTime*.67);
  float ghost=1.-smoothstep(.0,.022+radialFeather,abs(radius-focus));
  float aperture=1.-smoothstep(.10,.51,radius);
  vec3 core=mix(vec3(.012,.036,.13),vec3(.047,.32,.49),smoothstep(.43,.88,radius));
  outgoingLight=core+vec3(.012,.08,.105)*skylight(p,n)+vec3(.14,.11,.32)*reflection;
  outgoingLight+=vec3(.25,.78,.85)*ghost*.82+vec3(.048,.48,.65)*rim
                +vec3(.32,.54,.81)*gleam+vec3(.26,.65,.87)*aperture*aperture;
 `,
 alloy:`
  outgoingLight+=vec3(.032,.066,.094)*rim+.16*bounced;
 `,
 quartz:`
  float flash=pow(max(0.,dot(ray,normalize(vec3(.32,.84,-.43)))),13.);
  float facet=.5+.5*sin(dot(n,vec3(3.2,2.1,5.4)));
  outgoingLight=outgoingLight*.89+vec3(.105,.022,.28)*(.28+facet)+vec3(.29,.22,.46)*rim
                +vec3(.38,.47,.74)*flash;
 `,
 ice:`
  float flash=pow(max(0.,dot(ray,normalize(vec3(.22,.91,.35)))),14.);
  outgoingLight+=vec3(.016,.14,.23)*(.55+.4*n.x)+vec3(.17,.48,.66)*(rim*.67+flash);
 `,
 amethyst:`
  // Follow each slanted prism in its own coordinates. Taper the width at
  // the six triangular faces of the termination, including the edge glint.
  float h=clamp(1.-facetUV.y,0.,1.);
  float u=abs(facetUV.x-.5)*2.;
  float side=min(1.,(1.-h)/.19);
  float edge=side-u;
  float width=max(.012,fwidth(edge));
  float glint=(1.-smoothstep(.0,width*1.12,edge))*smoothstep(.04,.36,h);
  float facet=smoothstep(-.6,.8,dot(n,normalize(vec3(-.69,.55,.44))));
  float band=h+.045*facet+.025*sin(2.4*p.x+1.8*p.z);
  float core=pow(max(0.,1.-u),1.6)*smoothstep(.13,.56,h);
  float reflection=1.-smoothstep(.012,.19,abs(ray.y-.36*ray.x+.41*ray.z-.08));
  float inclusion=1.-smoothstep(.004,.024+fwidth(band),abs(band-.67));
  // Moving reflections along the facets. The narrow twin line dissolves
  // in the distance, so the small crystals do not flicker on orbit.
  float vein=h+.19*facet+.16*sin(.54*cavernTime+.57*p.x+.38*p.z);
  float streak=abs(vein-.68-.14*u);
  float sheen=(1.-smoothstep(.014,.094+fwidth(streak),streak))*(1.-smoothstep(.09,.32,fwidth(h)));
  float breath=.90+.10*sin(.76*cavernTime+.84*p.x-.3*p.z);
  vec3 body=mix(vec3(.022,.002,.081),vec3(.32,.032,.72),smoothstep(.05,.75,band));
  body=mix(body,vec3(.39,.28,.96),smoothstep(.72,1.04,band));
  outgoingLight=outgoingLight*.41+body*(.14+.92*facet)*breath
    +vec3(.095,.023,.20)*(core+.34*inclusion)
    +vec3(.18,.32,.44)*sheen*(.29+.71*facet)
    +vec3(.026,.13,.26)*smoothstep(.72,1.,h)*smoothstep(-.5,.4,n.x)
    +vec3(.41,.33,.68)*(reflection*.76+rim*.32+glint*(.16+.48*facet))*smoothstep(.06,.68,h);
 `
};

function finishFor(name,id){
 if(id==='arcade')return 'arcade';
 if(name==='Terrain · grotto')return 'ground';
 if(name==='Spectrometer objective')return 'lens';
 if(id.startsWith('grotto-crystal-')&&/^(Smoky amethyst|Amethyst growth|Amethyst fracture)/.test(name))return 'amethyst';
 if(/Amethyst growth|Zoned iris|Clear lilac|Smoky quartz/.test(name))return 'quartz';
 if(/Glacial quartz|Water clear/.test(name))return 'ice';
 if(/water|cascade|Drip basin/.test(name))return 'wet';
 if(/steel|alloy|brass|gallery|fittings|lamps|objective|pearls|drops|silk/i.test(name))return 'alloy';
 return 'basalt';
}

export function createGrottoLighting(THREE,time){
 const sheet={value:null},ready={value:0};
 new THREE.TextureLoader().load(new URL('../assets/materials/grotto-light.png',import.meta.url).href,texture=>{
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.flipY=false;
  sheet.value=texture;
  ready.value=1;
 });
 return function light(material,id){
  const kind=id==='deck'?'deck':finishFor(material.name,id);
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-cavern-'+kind;
  if(kind!=='deck')material.fog=false;
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.weatherMap=weatherField(THREE);
   shader.uniforms.cinematicVolume=volumeSwitch(THREE);
   Object.assign(shader.uniforms,{cavernSheet:sheet,cavernReady:ready,cavernTime:time});
   if(kind==='amethyst'||kind==='lens'){
    shader.vertexShader='varying vec2 facetUV;\n'+shader.vertexShader.replace(
     '#include <uv_vertex>','#include <uv_vertex>\nfacetUV=uv;');
    shader.fragmentShader='varying vec2 facetUV;\n'+shader.fragmentShader;
   }
   shader.fragmentShader=scenicLight+chamber+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
     ${kind==='deck'?finishes.deck:`
     vec3 n=normal*mat3(viewMatrix);
     vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
     vec3 ray=reflect(-eye,n);
     float rim=pow(1.-clamp(dot(eye,n),0.,1.),3.);
     float direct=skylight(p,n);
     float radial=length(p.xz);
     vec4 light=texture2D(cavernSheet,.5+p.xz/96.);
     vec3 bounced=(light.g*vec3(.069,.010,.16)+light.b*vec3(.002,.062,.105))
                  *cavernReady*(1.-smoothstep(41.,48.,radial));
     float face=smoothstep(-.4,.63,dot(n,normalize(vec3(-15.,11.,-9.))));
     outgoingLight*=mix(vec3(.12,.13,.29),vec3(.63,.76,1.08),direct*(.20+.80*face));
     outgoingLight+=vec3(.003,.004,.010)+bounced*(.39+.38*max(n.y,0.)+.36*rim);
     ${finishes[kind]}
     ${kind==='basalt'?'outgoingLight=weathered(outgoingLight,p,n,vec3(.044,.027,.093));':''}
     outgoingLight=groundEdge(outgoingLight,p,n);
     float back=smoothstep(18.,68.,radial);
     float valley=smoothstep(2.,18.,-p.y);
     float depth=smoothstep(26.,98.,length(vViewPosition));
     float haze=clamp((back*.84+depth*.26)*(.61+.39*valley),0.,.97);
     float vapour=sin(.28*p.x+.4*p.z-.13*cavernTime);
     float hollow=smoothstep(8.,16.,-p.y+1.9*vapour)*smoothstep(14.,33.,radial);
     haze=mix(haze,.96,.46*hollow);
     float shaft=.5+.5*sin(.064*p.x-.035*p.z+.28*sin(.32*p.x+.22*p.z));
     vec3 air=mix(vec3(.018,.009,.054),vec3(.018,.086,.165),shaft)
              *(.56+.54*valley)*(1.-.61*smoothstep(64.,95.,radial));
     // The side passage opens onto a second, daylit chamber behind the arch.
     vec2 channel=(p.xz-vec2(38.,-15.6))*mat2(.842,.54,.54,-.842);
     float opening=1.-smoothstep(.0,1.,length((channel-vec2(0.,13.))/vec2(16.,21.)));
     air+=vec3(.015,.178,.231)*opening*valley;
     air+=vec3(.011,.037,.063)*hollow;
     float valleyVeil=bankMist(p,length(vViewPosition),cavernTime*.056);
     air+=vec3(.025,.052,.122)*valleyVeil;
     haze=mix(haze,.94,valleyVeil*.52*smoothstep(16.,32.,radial));
     outgoingLight=mix(outgoingLight,air,haze);
     outgoingLight=lightVolume(outgoingLight,p,cavernSheet,cavernReady,vec2(-15./11.,-9./11.),vec3(.16,.39,.86),cavernTime);
     `}
    }
    #include <opaque_fragment>`);
  };
 };
}
