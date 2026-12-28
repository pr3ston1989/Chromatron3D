// Individual flybys leave a quiet interval between passes. Mechanical tracks
// reverse smoothly at their fixed ends and remain parked in reduced motion.
export function trafficProgress(seconds,{period,duration,offset=0,shuttle=false},still){
 if(still)return shuttle?0:null;
 const cycle=(seconds+offset)%period;
 if(shuttle)return (1-Math.cos(cycle/period*Math.PI*2))*.5;
 return cycle<duration?cycle/duration:null;
}

// One program per articulation. The skylight and phase are shared across
// all materials of a flight, including the separate lamp and canopy meshes.
function lightTraffic(material,motion,poseTime,skylight){
 // Bend lighting normals with the fins. Keep the two wings attached to
 // the thorax and delay the trailing lobes relative to the leading edge.
 const joint=motion==='flutter'?`
   float phase=poseTime*8.6+float(gl_InstanceID)*2.39996+.58*position.z;
   float angle=sign(position.x)*smoothstep(.06,.32,abs(position.x))*
     (.55*sin(phase)+.12*sin(2.*phase));
   mat2 wing=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
   objectNormal.xy=wing*objectNormal.xy;
 `:motion==='swim'?`
   float phase=poseTime*5.7+float(gl_InstanceID)*2.39996+position.z*2.9;
   float k=clamp((.30-position.z)/1.65,0.,1.);
   float tail=k*k*(3.-2.*k);
   float slope=.27*(tail*2.9*cos(phase)-6.*k*(1.-k)/1.65*sin(phase));
   objectNormal.z-=objectNormal.x*slope;
 `:'';
 const animate=motion==='flutter'?`
   vec2 hinge=vec2(sign(position.x)*.06,.14);
   transformed.xy=hinge+wing*(position.xy-hinge);
 `:motion==='swim'?'transformed.x+=.27*tail*sin(phase);':'';
 material.customProgramCacheKey=()=>'flight-'+(motion??'rigid');
 material.onBeforeCompile=shader=>{
  shader.uniforms.poseTime=poseTime;
  shader.uniforms.skylight=skylight;
  const shared='uniform float poseTime; varying float flightPhase;\n';
  shader.vertexShader=shared+shader.vertexShader
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+joint)
   .replace('#include <begin_vertex>',`
   #include <begin_vertex>
   flightPhase=float(gl_InstanceID)*2.39996;
   ${animate}`);
  shader.fragmentShader=shared+'uniform vec3 skylight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    vec3 eye=normalize(vViewPosition);
    vec3 reflection=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float horizon=1.-smoothstep(.0,.24,abs(reflection.y-.27));
    float rim=1.-max(0.,dot(normal,eye));
    float pulse=.5+.5*sin(poseTime*2.6+flightPhase);
    outgoingLight+=skylight*(.23*rim*rim+.34*horizon*(1.-roughnessFactor)*metalnessFactor);
    outgoingLight+=totalEmissiveRadiance*(.67*pulse-.12);
    ${motion==='flutter'||motion==='swim'?`
    float sheen=pow(rim,2.)*(.52+.22*sin(flightPhase));
    outgoingLight+=skylight*sheen*vec3(.62,.95,1.);
    `:''}
   }
   #include <opaque_fragment>`);
 };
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
   lightTraffic(material,spec.motion,poseTime,skylight);
   materials.set(original,material);
  }
  const mesh=new THREE.InstancedMesh(node.geometry,materials.get(original),count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  // The bounds enclose the full route, so raycasts see the current poses
  // without rebuilding a bounding sphere on each animation frame.
  mesh.boundingSphere=new THREE.Sphere(from.clone().lerp(to,.5),from.distanceTo(to)*.5+8);
  root.add(mesh);
  const rotor=node.name==='Rotor_L'?-1:node.name==='Rotor_R'?1:0;
  if(rotor)mesh.name=node.name;
  parts.push({mesh,base:node.matrixWorld.clone(),rotor});
 });
 function update(time,still){
  poseTime.value=still?0:time;
  const progress=trafficProgress(time,spec,still);
  root.visible=progress!==null;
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
   dummy.position.addScaledVector(direction,offset*(flutter?1.39:1.04));
   dummy.position.addScaledVector(side,Math.sin(phase)*(school?1.52:flutter?1.36:.98)+.34*Math.sin(t*.72+phase));
   if(school)dummy.position.y+=.31*Math.sin(t*.69+phase*.6);
   if(flutter)dummy.position.y+=.21*Math.sin(t*3.1+phase);
   if(!spec.shuttle)dummy.position.y+=.29*Math.sin(t*1.36+phase)+offset*.18;
   // Bank into the turn. Keep the nose aligned with the lateral velocity.
   const course=t*.72+phase;
   const yaw=spec.shuttle?0:.16*Math.cos(course);
   const roll=spec.shuttle?0:(spec.bank??.14)*Math.sin(course);
   dummy.rotation.set(spec.shuttle?0:-.07*Math.cos(t*1.36+phase),heading+yaw,roll,'YXZ');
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
  from:[9,-4.4,-24],to:[30,-3.6,-14],swayRate:.33,bank:.23,glint:0x96d5ff},
 shipyard:{model:'ambient-quay-courier',period:34,duration:10,offset:4,scale:1.16,
  from:[19,-4.05,-28],to:[35,-3.90,-16],swayRate:.66,bank:.24,glint:0xffb477}
};
