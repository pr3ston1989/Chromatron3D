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
 const animate=motion==='flutter'?`
   float beat=sin(poseTime*10.0+flightPhase);
   float wing=smoothstep(.10,.82,abs(position.x));
   transformed.y+=abs(position.x)*wing*beat*.40;
   transformed.x*=1.-wing*.10*beat*beat;
 `:motion==='swim'?`
   float tail=smoothstep(-.30,1.35,-position.z);
   transformed.x+=.22*tail*tail*sin(poseTime*5.7+position.z*2.9+flightPhase);
 `:'';
 material.customProgramCacheKey=()=>'flight-'+(motion??'rigid');
 material.onBeforeCompile=shader=>{
  shader.uniforms.poseTime=poseTime;
  shader.uniforms.skylight=skylight;
  const shared='uniform float poseTime; varying float flightPhase;\n';
  shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>',`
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
 const from=new THREE.Vector3(...spec.from),to=new THREE.Vector3(...spec.to);
 const direction=to.clone().sub(from).normalize();
 const side=new THREE.Vector3(direction.z,0,-direction.x);
 const heading=spec.heading??Math.atan2(direction.x,direction.z);
 const dummy=new THREE.Object3D(),matrix=new THREE.Matrix4();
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
  parts.push({mesh,base:node.matrixWorld.clone()});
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
   dummy.position.addScaledVector(direction,offset*.93);
   dummy.position.addScaledVector(side,Math.sin(phase)*.98+.34*Math.sin(t*.72+phase));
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
   dummy.updateMatrix();
   for(const {mesh,base} of parts)mesh.setMatrixAt(i,matrix.multiplyMatrices(dummy.matrix,base));
  }
  for(const {mesh} of parts)mesh.instanceMatrix.needsUpdate=true;
 }
 root.name=spec.model;
 update(0,true);
 return {root,update,shadow};
}

export const stationFlights={
 observatory:{model:'ambient-relay-probe',period:39,duration:14,offset:6,scale:.78,
  from:[9,-4.4,-24],to:[30,-3.6,-14],swayRate:.33,bank:.23,glint:0x96d5ff},
 shipyard:{model:'ambient-quay-courier',period:34,duration:10,offset:4,scale:.91,
  from:[19,-3.35,-28],to:[35,-3.20,-16],swayRate:.66,bank:.24,glint:0xffb477}
};
