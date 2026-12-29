import {volumeSwitch} from './scenic-light.js';
import {attachTrafficLights,mothHinge} from './traffic-effects.js';

// Individual flybys leave a quiet interval between passes. Mechanical tracks
// reverse smoothly at their fixed ends and remain parked in reduced motion.
export function trafficProgress(seconds,{period,duration,offset=0,shuttle=false},still){
 if(still)return shuttle?0:null;
 const cycle=(seconds+offset)%period;
 if(shuttle)return (1-Math.cos(cycle/period*Math.PI*2))*.5;
 return cycle<duration?cycle/duration:null;
}

// One program per articulation. Material masks are uniforms so a new finish
// does not compile another copy of the shader for every panel.
function lightTraffic(material,motion,poseTime,skylight,roll){
 const wheel=/^Hauler (steel tyre|brass hub)$/.test(material.name);
 const glass=/canopy|glazing|windscreen|observation lens/.test(material.name);
 const cell=/solar laminate|cobalt wafer/.test(material.name);
 const cloth=/sailcloth|sail gores/.test(material.name);
 const ore=material.name==='Glowing ore fragments';
 // Bend lighting normals with the fins. Keep the two wings attached to
 // the thorax and delay the trailing lobes relative to the leading edge.
 const joint=wheel?`
   mat2 spin=mat2(cos(axleRoll),sin(axleRoll),-sin(axleRoll),cos(axleRoll));
   objectNormal.xy=spin*objectNormal.xy;
 `:motion==='flutter'?`
   mat2 wing=mothHinge(position,poseTime);
   objectNormal.xy=wing*objectNormal.xy;
 `:motion==='swim'?`
   float phase=poseTime*5.7+float(gl_InstanceID)*2.39996+position.z*2.9;
   float k=clamp((.30-position.z)/1.65,0.,1.);
   float tail=k*k*(3.-2.*k);
   float slope=.27*(tail*2.9*cos(phase)-6.*k*(1.-k)/1.65*sin(phase));
   objectNormal.z-=objectNormal.x*slope;
 `:'';
 const animate=wheel?`
   vec2 hub=vec2(sign(position.x)*1.21,.35);
   transformed.xy=hub+spin*(position.xy-hub);
 `:motion==='flutter'?`
   vec2 hinge=vec2(sign(position.x)*.06,.14);
   transformed.xy=hinge+wing*(position.xy-hinge);
 `:motion==='swim'?'transformed.x+=.27*tail*sin(phase);':'';
 material.customProgramCacheKey=()=>'flight-'+(wheel?'wheel':motion??'rigid');
 material.onBeforeCompile=shader=>{
  shader.uniforms.poseTime=poseTime;
  shader.uniforms.skylight=skylight;
  if(wheel)shader.uniforms.axleRoll=roll;
  shader.uniforms.flightFinish={value:[Number(glass),Number(cell),Number(cloth),Number(ore)]};
  const shared='uniform float poseTime; varying float flightPhase; varying vec3 hull;\n';
  shader.vertexShader=shared+(motion==='flutter'?mothHinge:'')+shader.vertexShader
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+joint)
   .replace('#include <begin_vertex>',`
   #include <begin_vertex>
   hull=position;
   flightPhase=float(gl_InstanceID)*2.39996;
   ${animate}`);
  if(wheel)shader.vertexShader='uniform float axleRoll;\n'+shader.vertexShader;
  shader.fragmentShader=shared+'uniform vec3 skylight; uniform vec4 flightFinish;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    vec3 eye=normalize(vViewPosition);
    vec3 reflection=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float horizon=1.-smoothstep(.0,.24,abs(reflection.y-.27));
    float rim=1.-clamp(dot(normal,eye),0.,1.);
    float pulse=.5+.5*sin(poseTime*2.6+flightPhase);
    outgoingLight+=skylight*(.23*rim*rim+.34*horizon*(1.-roughnessFactor)*metalnessFactor);
    outgoingLight+=totalEmissiveRadiance*(.67*pulse-.12);
    if(flightFinish.x+flightFinish.y>.5){
     // Broad sky and a tighter glint, both locked to the reflection vector.
     float sky=smoothstep(-.26,.78,reflection.y);
     float arc=exp(-19.*abs(reflection.y-.44+.23*reflection.x));
     outgoingLight+=vec3(.18,.48,.78)*(.35*sky+.52*rim)+skylight*arc*.63;
     if(flightFinish.y>.5){
      vec2 uv=hull.xz*vec2(3.075,2.14);
      vec2 seam=abs(fract(uv)-.5);
      vec2 aa=max(fwidth(uv),vec2(.0001));
      vec2 wires=(1.-smoothstep(.014-aa*.46,.033+aa*.46,seam))*(1.-smoothstep(.25,.85,aa));
      outgoingLight=mix(outgoingLight,skylight*.64,.47*max(wires.x,wires.y));
     }
    }
    if(flightFinish.z>.5){
     float sunward=smoothstep(-.6,.93,dot(normal*mat3(viewMatrix),normalize(vec3(1.,1.,.48))));
     float pleat=cos(7.*hull.z+.25*hull.x);
     outgoingLight*=.79+.24*sunward+.075*pleat;
     outgoingLight+=vec3(.42,.18,.052)*(.36+.64*sunward)*(.38+rim*rim);
    }
    if(flightFinish.w>.5){
     float heat=sin(4.1*hull.x+7.*hull.z+2.7*poseTime)*.19;
     outgoingLight*=vec3(1.,.81+heat,.58+heat);
    }
    ${motion==='flutter'||motion==='swim'?`
    float sheen=pow(rim,2.)*(.52+.22*sin(flightPhase));
    float opal=.5+.5*cos(reflection.y*7.+flightPhase+3.1*hull.z);
    outgoingLight+=skylight*sheen*mix(vec3(.39,.89,1.),vec3(.93,.62,.96),opal);
    `:''}
   }
   #include <opaque_fragment>`);
 };
}

// Depth-tested cross sections of the ion plume in the local nozzle frame.
// The courier's pair of engines share the same draw and time as each other.
function ionTrail(THREE,sockets,poseTime){
 const g=new THREE.InstancedBufferGeometry();
 g.setIndex([0,1,2,0,2,3]);
 g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const slices=16;
 const centres=sockets.flatMap(point=>Array.from({length:slices},()=>point).flat());
 g.setAttribute('nozzle',new THREE.InstancedBufferAttribute(new Float32Array(centres),3));
 g.instanceCount=slices*sockets.length;
 const material=new THREE.ShaderMaterial({
  depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
  uniforms:{poseTime},
  vertexShader:`
   uniform float poseTime;
   attribute vec3 nozzle;
   varying vec2 local;
   varying float section;
   void main(){
    section=mod(float(gl_InstanceID),${slices}.)/${slices}.;
    float reach=2.06+.19*sin(4.12*poseTime+nozzle.x);
    vec3 core=nozzle-vec3(0.,0.,reach*section);
    vec4 eye=modelViewMatrix*vec4(core,1.);
    float radius=(.54+.18*section)*length(modelViewMatrix[0].xyz);
    eye.xy+=radius*position.xy;
    local=position.xy;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 local;
   varying float section;
   void main(){
    float r=dot(local,local);
    float strength=pow(1.-section,1.52)*(.14*exp(-4.*r)+.32*exp(-20.*r));
    vec3 light=mix(vec3(.063,.48,1.),vec3(.62,1.,1.),exp(-11.*r-6.*section));
    gl_FragColor=vec4(light,strength);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const wake=new THREE.Mesh(g,material);
 wake.name='Ion exhaust';
 wake.raycast=()=>{};
 wake.frustumCulled=false;
 wake.matrixAutoUpdate=false;
 return wake;
}

export function createCampaignTraffic(THREE,source,spec){
 const root=new THREE.Group(),materials=new Map(),parts=[];
 const poseTime={value:0};
 const skylight={value:new THREE.Color(spec.glint??0xbadcff)};
 const shadow=spec.shadow?{
  flightCentre:{value:new THREE.Vector4(0,0,0,0)},
  flightAxis:{value:new THREE.Vector4()},
  flightSun:{value:new THREE.Vector2(...spec.shadow.sun)}
 }:null;
 const count=spec.count??1;
 const centre=new THREE.Vector3();
 const from=new THREE.Vector3(...spec.from),to=new THREE.Vector3(...spec.to);
 const direction=to.clone().sub(from).normalize();
 const roll={value:0},travel=from.distanceTo(to);
 const side=new THREE.Vector3(direction.z,0,-direction.x);
 const heading=spec.heading??Math.atan2(direction.x,direction.z);
 const dummy=new THREE.Object3D(),matrix=new THREE.Matrix4(),spin=new THREE.Matrix4();
 source.updateMatrixWorld(true);
 source.traverse(node=>{
  if(!node.isMesh)return;
  const original=node.material;
  if(!materials.has(original)){
   const material=original.clone();
   const tint=spec.palette?.[material.name];
   if(tint!==undefined)material.color.setHex(tint);
   lightTraffic(material,spec.motion,poseTime,skylight,roll);
   materials.set(original,material);
  }
  const mesh=new THREE.InstancedMesh(node.geometry,materials.get(original),count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  // The bounds enclose the full route, so raycasts see the current poses
  // without rebuilding a bounding sphere on each animation frame.
  mesh.boundingSphere=new THREE.Sphere(from.clone().lerp(to,.5),travel*.5+(count>1?11:8));
  root.add(mesh);
  const rotor=node.name==='Rotor_L'?-1:node.name==='Rotor_R'?1:0;
  if(rotor)mesh.name=node.name;
  parts.push({mesh,base:node.matrixWorld.clone(),rotor});
 });
 const trail=spec.nozzles&&ionTrail(THREE,spec.nozzles,poseTime);
 const body=parts.find(part=>!part.rotor)?.mesh;
 const lights=body&&attachTrafficLights(THREE,spec.model,root,body,poseTime);
 const effects=volumeSwitch(THREE);
 if(trail)root.add(trail);
 function update(time,still){
  poseTime.value=still?0:time;
  const progress=trafficProgress(time,spec,still);
  // The wheel radius in the hauler model is 35 cm. Deriving its angle
  // from travel also gives a smooth reversal and a reproducible parked pose.
  if(spec.shuttle)roll.value=-progress*travel/(.35*spec.scale);
  root.visible=progress!==null;
  if(lights)lights.visible=effects.value&&root.visible&&!still;
  if(trail)trail.visible=effects.value&&root.visible;
  if(progress===null){
   if(shadow)shadow.flightCentre.value.w=0;
   return;
  }
  for(let i=0;i<count;i++){
   const phase=i*2.39996;
   const offset=count>1?(i-(count-1)*.5):0;
   const t=spec.shuttle?0:time*(spec.swayRate??1);
   dummy.position.lerpVectors(from,to,progress);
   const school=spec.motion==='swim',flutter=spec.motion==='flutter';
   // Let the shoal spread across the current. Moths drift independently
   // along the crystal shelf, with a shallower, faster secondary bob.
   const arc=school?.66*Math.sin(t*.81+.53*offset):flutter?.48*Math.sin(t*1.49+phase):0;
   // Stagger the fish into three lanes so a following nose cannot overtake
   // the preceding tail, even as the group bends towards the light.
   const lane=school?((i%3)-1)*2.34+.24*Math.sin(phase):Math.sin(phase)*(flutter?2.17:.98);
   dummy.position.addScaledVector(direction,offset*(flutter?2.54:school?1.44:1.04));
   dummy.position.addScaledVector(side,lane+.34*Math.sin(t*.72+phase)+arc);
   if(school)dummy.position.y+=.31*Math.sin(t*.69+phase*.6);
   if(flutter)dummy.position.y+=.21*Math.sin(t*3.1+phase);
   if(!spec.shuttle)dummy.position.y+=.29*Math.sin(t*1.36+phase)+offset*(flutter?-.44:.18);
   // Bank into the turn. Keep the nose aligned with the lateral velocity.
   const course=t*.72+phase;
   const rate=school?.535*Math.cos(t*.81+.53*offset):flutter?.715*Math.cos(t*1.49+phase):0;
   const yaw=spec.shuttle?0:school||flutter?
    Math.atan2(.245*Math.cos(course)+rate,travel/spec.duration):.16*Math.cos(course);
   const bank=spec.shuttle?0:(spec.bank??.14)*Math.sin(course)+.16*arc;
   dummy.rotation.set(spec.shuttle?0:-.07*Math.cos(t*1.36+phase),heading+yaw,bank,'YXZ');
   const edge=spec.shuttle?1:THREE.MathUtils.smoothstep(progress,0,.09)*
    (1-THREE.MathUtils.smoothstep(progress,.91,1));
   dummy.scale.setScalar(spec.scale*Math.max(.001,edge)*(1+offset*.047));
   if(shadow){
    const {x,y,z}=dummy.position;
    shadow.flightCentre.value.set(x,y+.64,z,edge);
    shadow.flightAxis.value.set(Math.sin(heading+yaw),Math.cos(heading+yaw),
     spec.shadow.span*dummy.scale.x,spec.shadow.length*dummy.scale.x);
   }
   if(i===Math.floor(count/2))centre.copy(dummy.position);
   dummy.updateMatrix();
   if(trail?.visible){
    trail.matrix.copy(dummy.matrix);
    trail.matrixWorldNeedsUpdate=true;
   }
   for(const {mesh,base,rotor} of parts){
    matrix.multiplyMatrices(dummy.matrix,base);
    if(rotor)matrix.multiply(spin.makeRotationZ(rotor*poseTime.value*spec.rotorSpeed));
    mesh.setMatrixAt(i,matrix);
   }
  }
  for(const {mesh} of parts)mesh.instanceMatrix.needsUpdate=true;
 }
 root.name=spec.model;
 update(0,true);
 return {root,update,shadow,centre,spec};
}

export const stationFlights={
 observatory:{model:'ambient-relay-probe',period:39,duration:14,offset:6,scale:1.07,
  nozzles:[[0,.55,-1.21]],
  from:[9,-4.4,-24],to:[30,-3.6,-14],swayRate:.33,bank:.23,glint:0x96d5ff},
 shipyard:{model:'ambient-quay-courier',period:34,duration:10,offset:4,scale:1.16,
  nozzles:[[-1.36,.58,-1.86],[1.36,.58,-1.86]],
  from:[19,-4.05,-28],to:[35,-3.90,-16],swayRate:.66,bank:.24,glint:0xffb477}
};
