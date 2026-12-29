import {applyOpticFinish} from './optic-textures.js';
import {mountScatteredLight} from './landmark-lights.js';

// Metres in the existing landmark's local frame, not offsets from the camera.
// Aperture mounts use the same inclined axes as their original Blender profiles.
export const exhibits={
 heliostat:{model:'heliostat-corolla',host:'heliostat-optical-collector',
  // Match the outboard shift of the dish in heliostat_optical_collector.
  position:[0,4.48+.57*1.61,.82*1.61-.35+1.14],tilt:Math.atan2(.82,.57),
  lamp:[0,.22,0],tint:0xffb747,reach:3.85,nearby:['heliostat-millrace','heliostat-waterworks']},
 grotto:{model:'grotto-carousel',host:'grotto-survey',
  position:[.31,3.79+.32*.148,3.97+.95*.148],tilt:Math.atan2(.95,.32),
  lamp:[0,.43,0],tint:0x65dfff,reach:3.35,nearby:['grotto-resonance']},
 frost:{model:'frost-anemometer',host:'frost-optical-lab',
  position:[-2.56,7.64,.42],scale:.86,
  lamp:[0,.43,0],tint:0xff8945,reach:4.7,nearby:['frost-radome']},
 forge:{model:'forge-turbovent',host:'forge-casting-line',
  position:[1.82,6.42,-1.64],tint:0xff7025,reach:4.4,lamp:[0,.91,0],
  nearby:['forge-recuperator','forge-furnace-bank']},
 sanctuary:{model:'sanctuary-ecliptic',host:'sanctuary-clepsydra',
  position:[0,16.33511-7.58,0],tint:0xffbd63,reach:5.6,lamp:[0,0,0],nearby:['sanctuary-zenith']},
 abyss:{model:'abyss-hawksbill',nearby:['abyss-terrain','abyss-fan-slope','abyss-diving-lock',
  'abyss-vent-reef','abyss-table-corals','abyss-scree','abyss-ground-detail']},
 shipyard:{model:'shipyard-array',position:[-1.56,4.01,.63],
  lamp:[0,1.3,.33],tint:0x59dfff,reach:4.75},
 observatory:{model:'observatory-sentry',scale:.92,lamp:[0,0,1.44],tint:0x72dfff,reach:4.86}
};

function turtleStroke(actor){
 const left=actor.getObjectByName('Flipper_L'),right=actor.getObjectByName('Flipper_R');
 return t=>{
  // The head follows the tangent. A power stroke folds back and gives way to a glide.
  const orbit=t*.167+2.21,phase=t*1.61;
  const stroke=Math.sin(phase+.33*Math.sin(phase));
  const bank=.13+.072*Math.sin(2*orbit);
  const x=Math.cos(orbit),z=Math.sin(orbit);
  actor.position.set(11.25+4.96*x,-2.09+.38*Math.sin(2*orbit)+.096*stroke,15.77+2.84*z);
  actor.rotation.set(.071*Math.sin(phase-.54),Math.atan2(-4.96*z,2.84*x),bank,'YXZ');
  const lift=.48*stroke-.074,fold=.22*Math.cos(phase)-.13;
  left.rotation.set(.17*stroke,-fold,-lift,'YZX');
  right.rotation.set(.17*stroke,fold,lift,'YZX');
 };
}

function inspectionFlight(actor){
 // Follow the outside of the magnetic rail. The camera looks radially inward.
 return t=>{
  const a=2.47-.21*Math.sin(.41*t);
  const r=5.13+.12*Math.sin(.62*t);
  actor.position.set(r*Math.cos(a),2.18+r*Math.sin(a),-2.41+.13*Math.cos(.53*t));
  actor.rotation.set(.54*Math.sin(a),Math.atan2(-Math.cos(a),.92),.15*Math.sin(.51*t),'YXZ');
 };
}

function turn(id,rotor){
 switch(id){
  case 'heliostat':return t=>{rotor.rotation.y=.27*t};
  case 'grotto':return t=>{
   // Advance a single specimen at a time, then dwell for the exposure.
   const k=t/3.7,f=Math.min(1,(k-Math.floor(k))*3.4);
   rotor.rotation.y=(Math.floor(k)+f*f*(3-2*f))*Math.PI/4;
  };
  case 'frost':return t=>{rotor.rotation.y=1.98*t+.59*Math.sin(t*.86)};
  case 'forge':return t=>{rotor.rotation.y=1.47*t};
  case 'sanctuary':return t=>{rotor.rotation.y=.31*t+.47};
  case 'shipyard':return t=>{rotor.rotation.y=.66*Math.sin(t*.62)-.29};
 }
}

// Preserve each world's own shader and shadow survey. A finite pool of reflected
// light affects only the mounting structure, never the puzzle or the sky.
function finish(THREE,id,objects,primary,second,light,actor){
 const seen=new Set(),water=id==='abyss',spec=exhibits[id];
 const dye=water?null:new THREE.Color(spec.tint);
 for(const object of objects)object.traverse(node=>{
  if(!node.isMesh||seen.has(node.material))return;
  const m=node.material;
  seen.add(m);
  if(!m.map&&node.geometry.attributes.uv&&m.metalness>.35)
   applyOpticFinish(THREE,m,m.roughness<.36?'polished':'brushed');
  if(water&&actor)return;
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  const kind=water?'reef':id==='forge'?'twin':'single';
  m.customProgramCacheKey=()=>key+'|landmark-'+kind;
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.stationFocus={value:primary};
   shader.uniforms.stationGlow=light;
   if(!water){
    shader.uniforms.stationTint={value:dye};
    shader.uniforms.stationSpan={value:spec.reach};
    if(kind==='twin')shader.uniforms.stationStack={value:second};
   }
   shader.fragmentShader='uniform vec3 stationFocus; uniform float stationGlow;\n'+
    (water?'':stationLighting)+(kind==='twin'?'uniform vec3 stationStack;\n':'')+
    shader.fragmentShader.replace('#include <opaque_fragment>',`
     {
      vec3 spot=cameraPosition-vViewPosition*mat3(viewMatrix);
      ${water?`
       // Soft silhouette projected down the same axis as the underwater caustics.
       float drop=stationFocus.y-spot.y;
       vec2 delta=spot.xz-stationFocus.xz-vec2(.48,.28)*drop;
       vec2 axis=vec2(sin(stationGlow),cos(stationGlow));
       vec2 footprint=vec2(dot(delta,axis),dot(delta,vec2(axis.y,-axis.x)));
       float radius=length(footprint/vec2(1.48,1.15));
       outgoingLight*=1.-.41*smoothstep(.03,1.,drop)*(1.-smoothstep(.26,1.38+max(drop,0.)*.042,radius));
      `:`
       vec3 faceNormal=normal*mat3(viewMatrix);
       vec3 look=normalize(vViewPosition)*mat3(viewMatrix);
       vec3 response=reflectedWorkLight(stationFocus-spot,faceNormal,look);
       ${kind==='twin'?'response+=reflectedWorkLight(stationStack-spot,faceNormal,look);':''}
       ${kind==='twin'?'response+=1.75*reflectedWorkLight(vec3(7.12,-3.22,13.61)-spot,faceNormal,look);':''}
       // Broad sky reflection with a narrow strip at the turned metal edge.
       vec3 skyRay=reflect(-look,faceNormal);
       float rim=1.-clamp(dot(faceNormal,look),0.,1.);
       float strip=exp(-19.*abs(skyRay.y-.21))+.47*max(0.,skyRay.y);
       outgoingLight+=metalnessFactor*(.14+.43*rim*rim)*strip*vec3(.71,.91,1.);
       outgoingLight+=response*(.34+.84*diffuseColor.rgb);
      `}
     }
     #include <opaque_fragment>`);
  };
 });
}

const stationLighting=`
 uniform vec3 stationTint;
 uniform float stationSpan;
 vec3 reflectedWorkLight(vec3 d,vec3 n,vec3 eye){
  float r2=dot(d,d);
  float mask=max(0.,1.-r2/(stationSpan*stationSpan));
  vec3 l=d*inversesqrt(r2+.004);
  float wrap=max(0.,.24+.76*dot(n,l));
  vec3 h=l+eye;
  float sheen=max(0.,dot(n,h)*inversesqrt(dot(h,h)+.001));
  return stationTint*mask*mask*stationGlow*(wrap+.98*pow(sheen,22.))/(1.+.64*r2);
 }
`;

// Mount after the hosts receive their normal materials so all clones and
// world-specific lighting remain isolated in their per-biome cache.
export function mountExhibit(THREE,id,actor,host,nearby=[]){
 const spec=exhibits[id],water=id==='abyss';
 const rotor=actor.getObjectByName('Rotor');
 const pose=water?turtleStroke(actor):id==='observatory'?inspectionFlight(actor):turn(id,rotor);
 actor.name=spec.model;
 if(spec.position)actor.position.fromArray(spec.position);
 actor.scale.setScalar(spec.scale??1);
 actor.rotation.x=spec.tilt??0;
 const primary=new THREE.Vector3(),second=new THREE.Vector3(),light={value:0};
 const source=rotor??actor;
 const lamps=new Map();
 actor.traverse(part=>{
  if(!part.isMesh)return;
  part.castShadow=false;
  if(part.material.name==='Beacon lens')lamps.set(part.material,part.material.emissiveIntensity);
 });
 const surfaces=nearby.map(prop=>prop.mesh);
 if(!water)surfaces.push(host);
 finish(THREE,id,surfaces,primary,second,light,false);
 finish(THREE,id,[actor],primary,second,light,true);
 host.add(actor);
 let twin;
 if(id==='forge'){
  const stack=actor.clone(true);
  stack.position.set(-3.64,5.46,-.67);
  stack.scale.setScalar(1.026);
  nearby.find(prop=>prop.id==='forge-furnace-bank').mesh.add(stack);
  twin=stack.getObjectByName('Rotor');
 }
 const mist=mountScatteredLight(THREE,host,id,primary,second,spec.tint);
 function update(t){
  pose(t);
  mist(t);
  if(water){
   primary.copy(actor.position);
   light.value=actor.rotation.y;
   return;
  }
  source.localToWorld(primary.fromArray(spec.lamp));
  if(twin){
   twin.rotation.y=t*1.17+.42;
   twin.localToWorld(second.fromArray(spec.lamp));
  }
  const pulse=id==='grotto'?Math.pow(Math.sin(Math.PI*(t%3.7)/3.7),4):
   id==='forge'?.5+.33*Math.sin(t*3.4)+.17*Math.sin(t*7.7):
   .5+.5*Math.sin(t*1.48);
  light.value=.54+.36*pulse;
  for(const [m,base] of lamps)m.emissiveIntensity=base*(.79+.41*pulse);
 }
 update(0);
 return update;
}
