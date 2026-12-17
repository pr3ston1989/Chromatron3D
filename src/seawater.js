import {scenicLight,weatherField} from './scenic-light.js';

// Use the same distant water on the terrain skirt and the sky sphere.
export const deepWater=`
 vec3 deepWaterColor(vec3 ray){
  float sunward=.5+.5*dot(ray.xz,vec2(-.864,-.504));
  float light=smoothstep(-.73,.02,ray.y)*(.63+.37*sunward);
  return mix(vec3(.002,.021,.081),vec3(.008,.139,.225),light);
 }
`;

// The same oblique projection is used for the sun, the moving caustic
// pattern and the light map in tools/bake-abyss-light.mjs.
const waterColumn=deepWater+`
 uniform sampler2D reefSheet;
 uniform float reefReady;
 uniform float seaTime;
 uniform vec3 mantaCentre;
 const vec2 slopeToSun=vec2(-.48,-.28);
 float transmitted(vec3 p,vec3 n){
  vec3 q=p+.18*n;
  vec2 offset=(q.xz-slopeToSun*(q.y+8.))/96.;
  vec2 uv=offset+.5;
  return 1.-reefReady*surveyShadow(reefSheet,uv,q.y,.77,p);
 }
 // Integrate an elliptical shaft between a surface and the top of the
 // lit water. Clamp both ends so the camera can also look straight down.
 float column(vec2 base,vec2 span,vec2 axis,vec2 radii){
  vec2 a=(base-axis)/radii,b=span/radii;
  float length2=dot(b,b)+.0001;
  float along=clamp(-dot(a,b)/length2,0.,1.);
  vec2 nearAxis=a+along*b;
  float width=inversesqrt(length2);
  return exp(-1.7*dot(nearAxis,nearAxis))*min(1.,.32+min(along,1.-along)+width);
 }
`;

const finishes={
 sand:`
  vec4 bed=texture2D(reefSheet,.5+pos.xz/96.);
  float inSurvey=reefReady*(1.-smoothstep(41.,48.,range));
  float lee=bed.g*inSurvey;
  float siltWave=(bed.b-.5)*inSurvey;
  float dune=smoothstep(.53,.96,n.y)*(1.-lee);
  float tide=smoothstep(.19,.75,.33*field+.24*sin(.31*pos.x-.17*pos.z)+.38);
  vec3 sand=vec3(.30,.39,.33)*(.56+.44*tide+.31*siltWave);
  outgoingLight=mix(outgoingLight,sand*(.13+.73*key),.58*dune);
  outgoingLight*=1.-.70*lee;
  outgoingLight+=vec3(.054,.14,.12)*sparkle*dune;
  // Low sand ripples curve with the current. Their lee is cooler than
  // the crest, which catches moving patches of refracted light.
  float line=sin(5.1*pos.x+2.6*pos.z+1.4*sin(.94*pos.z)+3.6*siltWave);
  float crest=smoothstep(.2,.98,line);
  outgoingLight*=1.-.22*dune*(1.-crest);
  outgoingLight+=vec3(.105,.18,.142)*dune*crest*(.24*key+sparkle);
  vec2 offset=pos.xz-mantaCentre.xz-.25*slopeToSun*(pos.y-mantaCentre.y);
  outgoingLight*=1.-.63*exp(-.30*dot(offset,offset));
 `,
 stone:`
  float layer=sin(.55*pos.z+.31*pos.x+2.9*pos.y+sin(.86*pos.x-.38*pos.y));
  float porous=sin(5.*pos.y+pos.x+layer)*cos(3.*pos.z-1.6*pos.x);
  float algae=smoothstep(.39,.92,n.y+.29*layer+.18*porous);
  outgoingLight*=mix(vec3(.47,.65,.92),vec3(.58,.98,.79),algae)*(.79+.16*porous+.15*layer);
  outgoingLight+=vec3(.011,.038,.061)*fresnel;
 `,
 flora:`
  outgoingLight*=vec3(1.06,1.14,.93);
  outgoingLight+=vec3(.026,.119,.078)*(.68*fresnel+.55*key);
 `,
 coral:`
  outgoingLight*=vec3(1.52,1.06,.92);
  outgoingLight+=vec3(.16,.047,.034)*(.42+fresnel);
 `,
 glass:`
  // Centres and clear radii of the three pressure windows in model space.
  vec3 port=landmarkPoint.x < -1.3 ? vec3(-2.22,2.82,.408)
           :landmarkPoint.x > 1.3 ? vec3(2.06,2.72,.392):vec3(-.10,2.79,.848);
  vec2 pane=(landmarkPoint.xy-port.xy)/port.z;
  float radius2=dot(pane,pane);
  float warm=(1.-smoothstep(.23,1.,radius2))*(1.-smoothstep(-.5,.39,pane.y));
  float arc=pane.y+.48*radius2-.19*pane.x+.18*eye.x;
  float glint=exp(-15.*abs(arc-.71))+.36*exp(-9.*abs(arc-.48));
  outgoingLight=mix(vec3(.003,.032,.066),vec3(.9,.353,.054),warm)
                +vec3(.28,.65,.76)*(glint+.18*fresnel+.13*max(0.,pane.y));
 `,
 steel:`
  float shine=pow(max(0.,dot(reflect(-eye,n),sun)),15.);
  outgoingLight+=vec3(.071,.204,.257)*(fresnel*.42+shine*direct);
 `,
 manta:`
  outgoingLight+=vec3(.031,.153,.197)*fresnel;
 `
};

function surface(name){
 if(name.startsWith('Talus '))return 'stone';
 if(name==='Terrain · abyss')return 'sand';
 if(name==='Bathyal coated glass')return 'glass';
 if(name.startsWith('Manta '))return 'manta';
 if(/Laminaria|Eelgrass|Kelp/.test(name))return 'flora';
 if(/Gorgonian|Foliose|Reef (vermilion|apricot|new|violet)|anemone|Sea fan|Sea pen|Vase sponge/.test(name))return 'coral';
 if(/Reef wall|marl|ooze|undercut|bedding|crust|mineral|basalt|limestone|silt|sulfide|exposed beds|bank deposits|weathered joints|crest/.test(name))return 'stone';
 return 'steel';
}

export function createSeawater(THREE,time,rayShadow){
 const sheet={value:null},ready={value:0};
 new THREE.TextureLoader().load(new URL('../assets/materials/abyss-light.png',import.meta.url).href,texture=>{
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.flipY=false;
  sheet.value=texture;
  ready.value=1;
 });
 return function light(material){
  const kind=surface(material.name);
  const canopy=material.name.startsWith('Laminaria ');
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|ocean-'+kind+(canopy?'-kelp':'');
  material.fog=false;
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.weatherMap=weatherField(THREE);
   Object.assign(shader.uniforms,{seaTime:time,reefSheet:sheet,reefReady:ready,mantaCentre:rayShadow});
   if(canopy)shader.vertexShader='uniform float seaTime;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     float phase=uv.y*6.283-2.9*uv.x;
     float sway=sin(phase+.66*seaTime)-sin(phase);
     transformed.x+=.62*uv.x*uv.x*sway;
     transformed.z+=.24*uv.x*(cos(.58*seaTime+phase)-cos(phase));`);
   shader.fragmentShader=scenicLight+waterColumn+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 n=normal*mat3(viewMatrix);
     vec3 sun=normalize(vec3(slopeToSun.x,1.,slopeToSun.y));
     vec3 eye=normalize(cameraPosition-pos);
     float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
     float t=seaTime*.41;
     float direct=transmitted(pos,n);
     float range=length(pos.xz);
     float depth=smoothstep(3.,21.,-pos.y);
     float farBank=smoothstep(20.,57.,range);
     vec2 q=pos.xz-slopeToSun*(pos.y+8.);
     vec2 flow=vec2(sin(.84*q.y+.53*t),cos(.61*q.x-.47*t));
     vec2 uv=(q+.27*flow)/31.;
     float a=texture2D(reefSheet,uv+vec2(.007,-.014)*t).a;
     float b=texture2D(reefSheet,mat2(.81,.59,-.59,.81)*uv*1.36+vec2(-.011,.008)*t).a;
     float pool=.54+.46*sin(.24*q.x+.46*cos(q.y*.34))*.77+.18*sin(.49*q.y-.38*t);
     float key=direct*smoothstep(-.13,.91,dot(n,sun))*(.33+.94*pool)*(1.-.75*farBank);
     float sparkle=key*reefReady*(.61*a+.32*b+.96*a*b)*(1.-farBank);
     outgoingLight=mix(outgoingLight,totalEmissiveRadiance,.09);
     outgoingLight*=mix(vec3(.22,.38,.55),vec3(.89,1.02,1.04),key);
     outgoingLight+=vec3(.046,.22,.21)*sparkle;
     ${finishes[kind]}
     ${kind==='stone'?'outgoingLight=weathered(outgoingLight,pos,n,vec3(.007,.062,.047));':''}
     outgoingLight=groundEdge(outgoingLight,pos,n);
     // Dissolve distant silhouettes into open blue water while keeping the
     // nearby observation station legible at any camera zoom.
     float path=length(vViewPosition);
     float haze=smoothstep(23.,71.,path)*(.09+.79*farBank+.11*depth);
     float shelfMist=smoothstep(14.,34.,range)*smoothstep(6.,16.,-pos.y+2.*pool);
     haze=mix(haze,.98,.59*shelfMist);
     vec3 water=mix(vec3(.003,.128,.201),vec3(.002,.021,.081),depth);
     water+=vec3(.001,.052,.082)*pool*shelfMist;
     float valleyVeil=bankMist(pos,length(vViewPosition),seaTime*.074);
     water+=vec3(.002,.048,.083)*valleyVeil;
     haze=mix(haze,.94,valleyVeil*.54*smoothstep(14.,32.,range));
     outgoingLight=mix(outgoingLight*vec3(1.-.43*depth,1.,1.),water,haze);
     vec3 wet=eye*min(path,(8.-pos.y)/max(.01,eye.y));
     vec2 span=wet.xz-slopeToSun*wet.y;
     float sway=.64*sin(t*.31);
     float shaft=column(q,span,vec2(-22.+sway,-13.),vec2(3.8,5.9))
              +.52*column(q,span,vec2(-17.+sway,-14.),vec2(1.18,4.2))
              +.83*column(q,span,vec2(-30.,-6.),vec2(2.2,5.3))
              +.69*column(q,span,vec2(14.,8.),vec2(2.9,6.1))
              +.46*column(q,span,vec2(22.,-12.),vec2(2.1,7.3));
     float rays=column(q,span,vec2(-20.+sway,-10.),vec2(.8,1.15))
               +.55*column(q,span,vec2(-22.3+sway,-10.),vec2(.4,.68))
               +.48*column(q,span,vec2(-13.+sway,-18.),vec2(.91,1.42))
               +.68*column(q,span,vec2(16.+sway,-8.),vec2(.82,1.35));
     outgoingLight+=(vec3(.026,.145,.195)*shaft+vec3(.066,.24,.31)*rays)
                    *(.84+.16*sin(.68*t));
     outgoingLight=mix(outgoingLight,deepWaterColor(-eye),smoothstep(45.,96.,range));
    }
    #include <opaque_fragment>`);
  };
 };
}

// Blender +Y becomes local -Z. Follow the tangent of an ellipse between
// the intake and the scarp, banking slightly on the tighter turns.
export function swimManta(mesh,[x,y,z],seconds){
 const phase=seconds*Math.PI/18+.98;
 const u=Math.sin(phase),v=Math.cos(phase);
 mesh.position.set(x+5.55*u,y+.21*Math.sin(phase*3),z+4.1*v);
 mesh.rotation.set(.062*Math.cos(3*phase),Math.atan2(-5.55*v,4.1*u),-.13*u*u,'YXZ');
}

export function applyReefMotion(material,time,role){
 material.customProgramCacheKey=()=>'reef-'+role;
 material.onBeforeCompile=shader=>{
  shader.uniforms.strokeTime=time;
  shader.vertexShader='uniform float strokeTime;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>`+(role==='grass'?`
    float phase=dot(modelMatrix[3].xz,vec2(.81,.43))+.48*position.z;
    float swell=sin(1.13*strokeTime+phase-.73*position.y);
    float flexibility=smoothstep(.35,2.96,position.y);
    transformed.x+=flexibility*(.44*swell+.11*sin(phase+2.7*strokeTime));
    transformed.y-=flexibility*.19*swell;
    transformed.z+=flexibility*.15*cos(1.13*strokeTime+phase);
   `:`
    float reach=clamp((abs(position.x)-.36)/2.45,0.,1.);
    float stroke=sin(strokeTime*1.52-1.24*reach-.61*position.z+.92);
    transformed.y+=.75*reach*reach*stroke;
    transformed.x*=1.-.067*reach*stroke*stroke;
    float trail=smoothstep(1.18,3.40,position.z);
    transformed.x+=.43*trail*sin(strokeTime*1.19-position.z*1.42);
    transformed.y+=.13*trail*cos(strokeTime*1.19-position.z);
   `));
 };
}

export function applyJellyPulse(material,time){
 const bell=material.name==='Jelly mesoglea';
 if(bell){
  material.depthWrite=false;
  material.forceSinglePass=true;
 }
 material.customProgramCacheKey=()=>bell?'moon-jelly-bell':'moon-jelly-tissue';
 material.onBeforeCompile=shader=>{
  shader.uniforms.seaTime=time;
  shader.vertexShader='uniform float seaTime;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
    float phase=dot(modelMatrix[3].xz,vec2(.51,.32));
    float pulse=sin(seaTime*1.67+phase)-sin(phase);
    float margin=smoothstep(.22,1.,length(position.xz));
    float bell=smoothstep(1.16,1.59,position.y);
    transformed.xz*=1.-.113*pulse*margin*bell;
    transformed.y+=.13*pulse*margin*bell+.19*(cos(seaTime*1.67+phase)-cos(phase));
    float drift=sin(seaTime*.39+phase)-sin(phase);
    transformed.x+=.77*drift+.14*(1.-bell)*pulse;
    transformed.z+=.31*(cos(.43*seaTime+phase)-cos(phase));
   `);
  if(bell)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float pearl=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
   outgoingLight+=vec3(.113,.24,.31)*pearl;
   diffuseColor.a=.23+.38*pearl;
   #include <opaque_fragment>
  `);
 };
}

/** A single instanced draw per fixture, with Fresnel rims and paired reflections. */
export function createBubbleStream(THREE,time,outlets,rise){
 const offsets=[],seeds=[];
 for(const [index,point] of outlets.entries()){
  for(let i=0;i<15;i++){
   offsets.push(...point);
   seeds.push((i+.31*index)/15,(.27+i*.618034+index*.417)%1);
  }
 }
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
 geometry.setAttribute('outlet',new THREE.InstancedBufferAttribute(new Float32Array(offsets),3));
 geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(seeds),2));
 geometry.instanceCount=seeds.length/2;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{seconds:time,rise:{value:rise}},
  vertexShader:`
   attribute vec3 outlet;
   attribute vec2 seed;
   uniform float seconds,rise;
   varying vec2 disc;
   varying float opacity;
   void main(){
    float age=fract(seed.x+seconds*(.089+.035*seed.y));
    float twist=age*8.+seed.y*20.;
    float spread=.14+.36*age;
    vec3 bubble=outlet+vec3(spread*sin(twist)+.70*age*age,rise*age,spread*cos(twist*.91));
    vec4 centre=modelViewMatrix*vec4(bubble,1.);
    float diameter=(.14+.27*seed.y*seed.y)*(1.+age*.39)*length(modelMatrix[0].xyz);
    centre.xy+=position.xy*diameter*vec2(1.+.08*sin(twist),.95);
    gl_Position=projectionMatrix*centre;
    disc=position.xy*2.;
    opacity=smoothstep(0.,.07,age)*(1.-smoothstep(.77,1.,age));
    vec3 worldBubble=(modelMatrix*vec4(bubble,1.)).xyz;
    vec2 deck=worldBubble.xz+(worldBubble.xz-cameraPosition.xz)
              *max(0.,worldBubble.y-.10)/max(.1,cameraPosition.y-worldBubble.y);
    opacity*=smoothstep(9.,10.4,max(abs(deck.x),abs(deck.y)));
   }`,
  fragmentShader:`
   varying vec2 disc;
   varying float opacity;
   void main(){
    float r=length(disc),aa=clamp(fwidth(r),.018,.35);
    float mask=1.-smoothstep(1.-aa,1.+aa,r);
    float rim=smoothstep(.57,.93,r);
    float flash=exp(-19.*dot(disc-vec2(-.40,.49),disc-vec2(-.40,.49)));
    float lower=exp(-12.*dot(disc-vec2(.37,-.59),disc-vec2(.37,-.59)));
    vec3 color=mix(vec3(.028,.22,.30),vec3(.61,.95,1.),rim*.72+flash*.28);
    color+=vec3(.56,.67,.68)*flash+vec3(.11,.35,.34)*lower;
    gl_FragColor=vec4(color,mask*opacity*(.10+.59*rim+.64*flash+.26*lower));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const bubbles=new THREE.Mesh(geometry,material);
 bubbles.name='Rising gas bubbles';
 bubbles.frustumCulled=false;
 bubbles.raycast=()=>{};
 return bubbles;
}
