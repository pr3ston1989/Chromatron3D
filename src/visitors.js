// The visitors travel in world space above the quays, not with the camera.
// Radius, altitude, speed (rad/s on a circuit, m/s at docks), side, size, number,
// wing frequency, amplitude, engine station. Paired escorts trail the leader.
const routes={
 observatory:[14.1,2.85,3.35,-1,1.02,2,0,0,.542],
 heliostat:  [16.4,4.3,.136,-1,.86,3,11.8,.85,0],
 grotto:     [17.6,3.7,.165,-1,1.35,2,3.8,.39,0],
 shipyard:   [17.6,1.75,3.15, 1,1.23,1,0,0,.688],
 frost:      [17.8,4.7,.171, 1,1.37,2,5.6,.46,0],
 forge:      [17.2,4.5,.161, 1,1.28,1,0,0,.644],
 abyss:      [17.2,5.0,.136, 1,1.54,2,2.4,.44,0],
 sanctuary:  [17.6,4.4,.192,-1,1.25,2,6.1,.51,0],
 japan:      [17.8,5.5,.161, 1,1.12,2,4.2,.52,0],
 greece:     [18.1,3.6,.203,-1,.98,3,5.3,.45,0],
 rome:       [18.8,5.4,.187, 1,1.46,1,4.8,.43,0],
 nordic:     [17.8,5.2,.22, 1,1.26,3,6.5,.63,0],
 cyber:      [18.2,3.9,.302, 1,1.13,2,0,0,.89],
 steam:      [18.4,4.0,.195,-1,1.28,1,0,0,.72],
 springs:    [17.4,4.9,.159, 1,.86,3,9.7,.78,0],
 ink:        [17.6,3.8,.297, 1,1.25,2,0,0,.738]
};

// Excursion, climb, cycles per radian, turn, entry phase and spacing.
// Wide soaring arcs, short darting hops and slow diving rays share a
// perimeter but follow different paths. Distances are in world units.
const paths={
 heliostat: [.96,.54, 7.4,.42,1.09,.19],
 grotto:    [1.32,.81,3.8,.26,1.12,.23],
 frost:     [.78,.59,2.4,.19,1.58,.21],
 forge:     [1.12,.84,2.9,.37,1.52,0],
 abyss:     [1.46,1.14,3.7,.25,2.04,.27],
 sanctuary: [1.07,.95,4.2,.39,1.52,.19],
 japan:     [.73,.55,2.2,.17,1.45,.16],
 greece:    [1.04,.89,3.4,.28,.98,.22],
 rome:      [1.42,.79,2.1,.35,1.39,0],
 nordic:    [1.25,1.03,4.1,.44,1.19,.15],
 cyber:     [1.26,.78,3.3,.51,1.24,.22],
 steam:     [.78,.76,2.8,.31,1.01,0],
 springs:   [.82,.68,8.2,.38,1.47,.17],
 ink:       [1.19,.94,3.6,.47,1.19,.21]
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
 varying vec2 flightFinish;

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
  flightFinish=uv;
  if(part==1){
   if(drive.x>9.){
    // The pair of hind wings closes a little after the forewings.
    float flutter=sin(phase+.44*sin(phase*.37)-.42*span-.53*p.z);
    swing(p.xy,n.xy,vec2(side*.09,.035),side*drive.y*(.69+.87*flutter));
   }else{
    // Alternate active downstrokes with a long, shallow glide. Rotate at
    // the wrist before applying the shoulder, so the folded tips follow it.
    float stroke=smoothstep(-.55,.38,sin(.18*phase+.54));
    float beat=phase+.21*sin(phase);
    float bend=stroke*(sin(beat-.91-.43*p.z)-sin(beat));
    swing(p.xy,n.xy,vec2(side*.66,.105),side*drive.y*bend*smoothstep(.39,.89,span));
    swing(p.xy,n.xy,vec2(side*.09,.03),side*drive.y*(.22+stroke*sin(beat)));
   }
  }else if(part==7){
   swing(p.yz,n.yz,vec2(.051,.236),.14*sin(phase*.54));
   swing(p.xz,n.xz,vec2(0.,.236),.12*sin(phase*.26));
  }else if(part==2){
   swing(p.xz,n.xz,vec2(0.,.685),.29*sin(phase-2.37*p.z));
   swing(p.yz,n.yz,vec2(.033,.685),.11*cos(phase-1.23*p.z));
  }else if(part==3){
   float heave=sin(phase-1.54*span-1.43*p.z);
   swing(p.xy,n.xy,vec2(side*.09,.02),side*drive.y*heave);
   flightLight.y*=1.+.76*cos(phase-5.*span);
  }else if(part==6){
   float t=max(0.,p.z-.918);
   float exhaust=sin(airTime*12.+float(gl_InstanceID)+side);
   p.z+=.17*t*exhaust;
   flightLight.y=(1.68+.21*exhaust)*(1.-smoothstep(.06,.77,t));
   flightLight.x*=1.-smoothstep(.24,.81,t);
  }else if(part==4||part==5){
   float spin=part==4?14.:4.7;
   swing(p.xy,n.xy,vec2(side*drive.z,.083),side*spin*airTime);
   flightLight.y*=.82+.18*cos(airTime*4.);
  }else if(drive.z>0.){
   float beacon=max(0.,cos(airTime*2.85+float(gl_InstanceID)));
   flightLight.y*=mix(.78,1.8,beacon*beacon*beacon*beacon);
  }
 }
`;

function flightFinish(THREE,clock,drive,sky){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{airTime:clock,drive,flightSky:sky});
  shader.vertexShader=articulation+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    vec3 inFlight=position;
    articulate(inFlight,objectNormal);`)
   .replace('#include <begin_vertex>','vec3 transformed=inFlight;');
  shader.fragmentShader='varying vec2 flightLight, flightFinish; uniform vec3 flightSky;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=flightFinish.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=flightFinish.y;')
   .replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    // Short, coverage-based fade. Keep depth testing against real roofs
    // and cliffs without blending the back wing through the front one.
    if(flightLight.x<1. && flightLight.x<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;`)
   .replace('#include <opaque_fragment>',`
    float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float edge=grazing*grazing;
    outgoingLight+=flightSky*(.018+.27*edge)+diffuseColor.rgb*flightLight.y*1.48;
    #if NUM_DIR_LIGHTS > 0
     // Directional backlighting through the thin edges of wings and fins.
     float through=max(0.,-dot(normal,directionalLights[0].direction));
     float organic=1.-smoothstep(.0,.15,metalnessFactor);
     outgoingLight+=directionalLights[0].color*through*organic*(.025+.17*edge)*sqrt(diffuseColor.rgb);
    #endif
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
 let source,flock,route,id,reverseEntry=false,bearing=0,elapsed=0,visible=0,radius=0;
 function attach(){
  if(!source||!route)return;
  const asset=source.getObjectByName('visitor_'+id).geometry;
  let geometry=rigged.get(asset);
  if(!geometry){
   // Share the immutable GLB buffers. A second viewport has its own veil.
   geometry=new THREE.BufferGeometry();
   geometry.setIndex(asset.index);
   for(const name of ['position','normal','color','uv'])geometry.setAttribute(name,asset.attributes[name]);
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
 }
 function setWorld(art){
  id=art.region??(art.scene==='kepler'?'observatory':art.id);
  route=routes[id];
  // The evening court is viewed from across the river. Bring the plane
  // and gulls in from the open bank, away from the level title.
  reverseEntry=art.dusk&&(id==='steam'||id==='greece');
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
  const direction=second!==Boolean(reverseEntry)?-side:side;
  const path=paths[id];
  for(let i=0;i<count;i++){
   const k=i===0?0:i===1?1:-1;
   const scale=size*(i===0?1:i===1?.79:.69);
   if(dock){
    const z=(second?-14:17)+(second?1:-1)*(t*rate-4.3*i);
    const a=.18*z+.38*i+(second?1.85:0);
    const lateral=side*.0324*Math.sin(a);
    pose.position.set(side*(orbit+.14*i+.18*Math.cos(a)),height+.54*Math.sin(a)-.45*i,z);
    pose.rotation.set(Math.atan2((second?1:-1)*.0972*Math.cos(a),Math.sqrt(1+lateral*lateral)),
     (second?Math.PI:0)-Math.atan(lateral),side*.12*Math.cos(a),'YXZ');
   }else{
    const [reach,rise,cycles,roll,entry,lag]=path;
    const along=rate*(t-3.35);
    const turn=along*cycles+.86*i+(second?2.16:0);
    const phi=bearing+direction*(entry+along-lag*(i===2?1.65:i));
    const climb=turn*1.37-.88+k*.73;
    const r=Math.max(half*Math.SQRT2+radius*scale+reach,orbit+1.69*k)+reach*Math.sin(turn);
    const altitude=height+rise*Math.sin(climb)+k*.71;
    const sin=Math.sin(phi),cos=Math.cos(phi);
    pose.position.set(r*sin,altitude,r*cos);
    // Follow the actual tangent, including changes of radius and height.
    // Differentiate by arc parameter; the common time factor cancels out.
    const dr=reach*cycles*Math.cos(turn),dh=rise*cycles*1.37*Math.cos(climb);
    pose.rotation.set(Math.atan2(dh,Math.sqrt(r*r+dr*dr)),
     phi-direction*(Math.PI/2+Math.atan2(dr,r)),
     direction*roll*(.56+.64*Math.sin(turn+.45)),'YXZ');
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
