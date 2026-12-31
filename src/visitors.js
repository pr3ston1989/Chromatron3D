// The visitors travel in world space above the quays, not with the camera.
// Radius, altitude, speed (rad/s on a circuit, m/s at docks), side, size, number,
// wing frequency, amplitude, engine station. Paired escorts trail the leader.
const routes={
 observatory:[14.1,2.85,3.35,-1,1.02,2,0,0,.542],
 heliostat:  [16.4,4.3,.136,-1,.86,3,11.8,.85,0],
 grotto:     [17.6,4.6,.165,-1,1.35,2,3.8,.39,0],
 shipyard:   [17.6,1.75,3.15, 1,1.23,1,0,0,.688],
 frost:      [17.2,4.7,.171, 1,1.37,2,5.6,.46,0],
 forge:      [17.2,5.7,.215, 1,1.28,1,0,0,.644],
 abyss:      [17.2,4.4,.136, 1,1.54,2,2.4,.44,0],
 sanctuary:  [17.6,5.3,.192,-1,1.25,2,6.1,.51,0],
 japan:      [17.8,5.5,.161, 1,1.12,2,4.2,.52,0],
 greece:     [17.5,4.8,.203,-1,.98,3,5.3,.45,0],
 rome:       [18.2,5.4,.187, 1,1.46,1,4.8,.43,0],
 nordic:     [17.8,5.2,.22, 1,1.26,3,6.5,.63,0],
 cyber:      [17.6,5.1,.302, 1,1.13,2,0,0,.89],
 steam:      [17.8,5.8,.195,-1,1.28,1,0,0,.72],
 springs:    [17.4,4.9,.159, 1,.86,3,9.7,.78,0],
 ink:        [17.6,5.6,.297,-1,1.25,2,0,0,.738]
};

// A separating plane through the eye and an edge of the optics volume.
// When the eye is beyond that edge use the bottom edge, otherwise the top.
// Only show an entire bounding sphere on the far side of at least one plane.
// This works for tilted, panned and overhead views without reading the GPU.
export function flightClearance(eye,p,half){
 let best=-Infinity;
 for(let i=0;i<4;i++){
  const sign=i%2?1:-1;
  const edge=half-sign*(i<2?eye.x:eye.z);
  const height=edge<0?-.2:1.75;
  const rise=eye.y-height,dist=sign*(i<2?p.x:p.z)-half;
  const d=(dist*rise+edge*(p.y-height))/Math.sqrt(edge*edge+rise*rise);
  best=Math.max(best,d);
 }
 return best;
}

const articulation=`
 attribute vec2 flightPart;
 attribute float veil;
 uniform float airTime;
 uniform vec3 drive;
 varying vec2 flightLight;

 void swing(inout vec2 p,inout vec2 n,vec2 origin,float angle){
  float c=cos(angle),s=sin(angle);
  mat2 r=mat2(c,s,-s,c);
  p=origin+r*(p-origin);
  n=r*n;
 }
 void articulate(inout vec3 p,inout vec3 n){
  float side=sign(p.x);
  float phase=airTime*drive.x+float(gl_InstanceID)*1.76;
  float span=max(0.,abs(p.x)-.09);
  int part=int(flightPart.x+.5);
  flightLight=vec2(veil,flightPart.y);
  if(part==1){
   // Fold at the shoulder and allow the feather tips to lag on the upstroke.
   float flutter=sin(phase-.61*span-.31*p.z);
   float lift=drive.x>9.?(.63+.84*flutter):(.15+flutter*(.65+.35*sin(.33*phase)));
   swing(p.xy,n.xy,vec2(side*.09,.03),side*drive.y*lift);
  }else if(part==2){
   swing(p.xz,n.xz,vec2(0.,.685),.19*sin(phase-1.42*p.z));
  }else if(part==3){
   float heave=sin(phase-1.32*span-.85*p.z);
   swing(p.xy,n.xy,vec2(side*.09,.02),side*drive.y*heave);
   flightLight.y*=1.+.62*cos(phase-5.*span);
  }else if(part==6){
   float t=max(0.,p.z-.918);
   float exhaust=sin(airTime*12.+float(gl_InstanceID)+side);
   p.z+=.17*t*exhaust;
   flightLight.y=(1.68+.21*exhaust)*(1.-smoothstep(.06,.77,t));
   flightLight.x*=1.-smoothstep(.24,.81,t);
  }else if(part>=4){
   float spin=part==4?14.:4.7;
   swing(p.xy,n.xy,vec2(side*drive.z,.083),side*spin*airTime);
   flightLight.y*=.82+.18*cos(airTime*4.);
  }
 }
`;

function flightFinish(THREE,clock,drive,sky){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.14,roughness:.48});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{airTime:clock,drive,flightSky:sky});
  shader.vertexShader=articulation+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    vec3 inFlight=position;
    articulate(inFlight,objectNormal);`)
   .replace('#include <begin_vertex>','vec3 transformed=inFlight;');
  shader.fragmentShader='varying vec2 flightLight; uniform vec3 flightSky;\n'+shader.fragmentShader
   .replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    // Short, coverage-based fade. Keep depth testing against real roofs
    // and cliffs without blending the back wing through the front one.
    if(flightLight.x<1. && flightLight.x<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;`)
   .replace('#include <opaque_fragment>',`
    float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=flightSky*(.012+.49*grazing*grazing)+diffuseColor.rgb*flightLight.y*1.48;
    #include <opaque_fragment>`);
 };
 return mat;
}

export function createVisitors(THREE,scene,half){
 const clock={value:0},drive={value:new THREE.Vector3()},sky={value:new THREE.Color()};
 const material=flightFinish(THREE,clock,drive,sky);
 const fade=new THREE.InstancedBufferAttribute(new Float32Array(3),1);
 fade.setUsage(THREE.DynamicDrawUsage);
 const pose=new THREE.Object3D();
 const rigged=new WeakMap();
 let source,flock,route,id,bearing=0,elapsed=0,visible=0,radius=0;
 function attach(){
  if(!source||!route)return;
  const asset=source.getObjectByName('visitor_'+id).geometry;
  let geometry=rigged.get(asset);
  if(!geometry){
   // Share the immutable GLB buffers. A second viewport has its own veil.
   geometry=new THREE.BufferGeometry();
   geometry.setIndex(asset.index);
   for(const name of ['position','normal','color'])geometry.setAttribute(name,asset.attributes[name]);
   geometry.setAttribute('flightPart',asset.attributes.uv1);
   geometry.setAttribute('veil',fade);
   geometry.boundingSphere=asset.boundingSphere;
   rigged.set(asset,geometry);
  }
  // The armature can sweep a tip beyond the rest bounding box.
  radius=geometry.boundingSphere.radius+geometry.boundingSphere.center.length()+.32;
  if(!flock){
   flock=new THREE.InstancedMesh(geometry,material,3);
   flock.name='Outer circuit';
   flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   flock.matrixAutoUpdate=false;
   flock.frustumCulled=false;
   flock.userData.scenicOnly=true;
   scene.add(flock);
  }
  flock.visible=false;
  flock.geometry=geometry;
  flock.count=route[5];
  drive.value.set(route[6],route[7],route[8]);
  material.metalness=route[8]?.54:.08;
  material.roughness=route[8]?.29:.52;
 }
 function setWorld(art){
  id=art.region??(art.scene==='kepler'?'observatory':art.id);
  route=routes[id];
  bearing=-.8+(art.landscapeOrbit?.yawOffset??0)+(art.scene==='kepler'?.24:0);
  sky.value.setHex(art.edge??art.accent??0xbeeaff).multiplyScalar(art.dusk?1.26:.87);
  visible=elapsed=0;
  if(flock)flock.visible=false;
  attach();
 }
 function update(delta,eye,paused){
  if(!flock||!route)return;
  visible=0;
  flock.visible=false;
  if(paused)return;
  const [orbit,height,rate,side,size,count]=route;
  // The orbital cameras look across narrow docking lanes. At the same
  // radius a circular flyby would only skim the top of the desktop HUD.
  const dock=id==='observatory'||id==='shipyard';
  const duration=dock?31/rate:4.72/rate,period=duration+(dock?18:12);
  elapsed=(elapsed+delta)%(period*2);
  const second=elapsed>=period;
  const t=elapsed%period;
  if(t>duration)return;
  clock.value=t;
  const direction=second?-side:side;
  const sweep=direction*rate;
  const center=bearing+direction*(id==='abyss'?1.79:1.43);
  for(let i=0;i<count;i++){
   const k=i===0?0:i===1?1:-1;
   const scale=size*(i===0?1:i===1?.79:.69);
   if(dock){
    const z=(second?-14:17)+(second?1:-1)*(t*rate-4.3*i);
    const a=.18*z+.38*i,heading=second?Math.PI:0;
    pose.position.set(side*(orbit+.14*i+.18*Math.cos(a)),height+.54*Math.sin(a)-.45*i,z);
    pose.rotation.set((second?1:-1)*.097*Math.cos(a),heading-.032*side*Math.sin(a),.12*Math.cos(a),'YXZ');
   }else{
    const phi=center+sweep*(t-3.05)-direction*(i===0?0:i===1?.176:.265);
    const bank=phi*2+.81*i;
    // Keep even the inner escort outside the diagonal of the full deck.
    const r=Math.max(half*Math.SQRT2+radius*scale+.64,orbit+1.69*k)+.64*Math.sin(bank);
    const altitude=height+.62*Math.sin(phi*3+i*1.94)+k*.57;
    pose.position.set(r*Math.sin(phi),altitude,r*Math.cos(phi));
    pose.rotation.set(.103*direction*Math.cos(phi*3+i*1.94),
     phi-direction*Math.PI/2-Math.atan2(1.28*Math.cos(bank),r),
     direction*(.21+.109*Math.sin(bank)),'YXZ');
   }
   const clearance=flightClearance(eye,pose.position,half)-radius*scale;
   const visibility=THREE.MathUtils.smoothstep(Math.min(t,duration-t,dock?clearance*3:clearance),0,1.23);
   fade.setX(i,visibility);
   if(!visibility)continue;
   pose.scale.setScalar(scale);
   pose.updateMatrix();
   flock.setMatrixAt(i,pose.matrix);
   visible++;
  }
  if(!visible)return;
  flock.visible=true;
  fade.needsUpdate=true;
  flock.instanceMatrix.needsUpdate=true;
 }
 return {setWorld,update,setSource(model){source=model;attach()},
  stats:()=>({id,visible,time:elapsed,ready:Boolean(flock)})};
}
