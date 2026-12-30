// Locations in game metres. The foot lands on the exported quay, bridge
// or pier. Each local pivot is the bearing in the matching Blender model.
const types={
 japan: {base:'bracket',head:'chochin',pivot:[1.11,2.58,0],bulb:[0,-.9,0],tint:0xff9842},
 greece:{base:'meridian',head:'orrery',pivot:[0,2.51,0],bulb:[0,0,0],tint:0xffcd65},
 rome:  {base:'millrace',head:'paddles',pivot:[0,2.05,0],bulb:[0,0,.98],tint:0xffad48},
 nordic:{base:'pyre',head:'tongues',pivot:[0,2.48,0],bulb:[0,.59,0],tint:0xff7834},
 cyber: {base:'pylon',head:'prism',pivot:[0,2.48,0],bulb:[0,0,0],tint:0x1de6ff},
 steam: {base:'engine',head:'ram',pivot:[0,3.54,0],bulb:[0,1.53,0],tint:0xff9f31},
 springs:{base:'stalk',head:'petals',pivot:[0,2.88,.45],bulb:[0,0,.26],tint:0xffc833},
 ink:   {base:'fork',head:'spotlight',pivot:[0,1.75,0],bulb:[0,0,.94],tint:0x72e8ff}
};

function socket(region,side,bank,dusk){
 switch(region){
  case 'japan':return [side*15.67,8.42-.022*3.72**2-12,-side*(10.36+3.72*bank),side>0?Math.PI:0,1.13];
  case 'greece':return [side*10.77,-4.35,bank*10.77,dusk?.46:-.46,.92];
  case 'rome':return [side*15.32,-4.46,bank*11.28,bank>0?0:Math.PI,1.13];
  case 'nordic':return [side*10.79,-4.35,bank*10.79,0,.87];
  case 'cyber':return [side*11.67,-3.89,bank*5.85,-side*Math.PI/2,.74];
  case 'steam':return [side*12.98,-4.3,bank*5.85,-side*.35,.87];
  case 'springs':return [side*11.67,-3.89,bank*8.15,side*.33,.97];
  case 'ink':return [side*12.94,-6.39,bank*13.21,Math.atan2(side,bank),1.19];
 }
}

// All poses are functions of scene time. Pausing motion rewinds highlights,
// lenses and the light pools together, without a second animation loop.
function pose(region,head,t,i,side,bank){
 const phase=i*1.72;
 const swing=Math.sin(t*1.63+phase);
 switch(region){
  case 'japan':
   head.rotation.set(.16*swing,.27*Math.sin(.53*t+phase),.127*Math.cos(t*1.27+phase));
   return .93+.07*Math.sin(t*3.6+phase);
  case 'greece':
   head.rotation.set(.66*Math.cos(t*.32+phase),t*.72+phase,.44);
   return .87+.13*swing;
  case 'rome':
   head.rotation.z=phase-t*.83*side*bank;
   return .91+.09*swing;
  case 'nordic':
   head.scale.set(1+.11*swing,.94+.139*Math.sin(t*5.13+phase)+.088*Math.sin(t*8.3),1);
   head.rotation.set(.08*swing,t*.74+phase,.18+.081*Math.sin(t*2.7));
   return head.scale.y;
  case 'cyber':
   head.rotation.y=phase+.63*t+.21*swing;
   return .79+.21*Math.sin(t*2.7+phase);
  case 'steam':
   head.position.y=3.54+.53*swing;
   return .84+.16*swing;
  case 'springs':
   head.rotation.z=side*(phase+1.24*t+.41*Math.sin(.66*t+phase));
   return .92+.08*swing;
  case 'ink':
   head.rotation.x=-.57+.26*Math.cos(.42*t+phase);
   return .97+.03*swing;
 }
}

// One instanced draw per finish, shared by four shores. Do not constantly
// invalidate the scene shadow map for swaying or rotating parts.
function batch(THREE,parent,source,coat,stationary){
 const group=new THREE.Group();
 group.name=source.name;
 parent.add(group);
 const batches=[];
 source.updateMatrixWorld(true);
 source.traverse(node=>{
  if(!node.isMesh)return;
  const mat=node.material.clone();
  mat.side=THREE.DoubleSide;
  coat(mat);
  const items=new THREE.InstancedMesh(node.geometry,mat,4);
  items.name=source.name+' · '+mat.name;
  items.castShadow=stationary&&mat.name!=='Radiant';
  items.receiveShadow=true;
  if(!stationary)items.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(items);
  batches.push({items,local:node.matrixWorld.clone()});
 });
 const tmp=new THREE.Matrix4();
 return (matrices,initial)=>{
  for(const {items,local} of batches){
   for(let i=0;i<4;i++)items.setMatrixAt(i,tmp.multiplyMatrices(matrices[i],local));
   items.instanceMatrix.needsUpdate=true;
   if(initial){
    items.computeBoundingSphere();
    // Includes every orientation of the swinging glass and projecting fins.
    if(!stationary)items.boundingSphere.radius+=4;
   }
  }
 };
}

function halos(THREE,parent,uniforms,clearance){
 const geometry=new THREE.PlaneGeometry(1,1);
 const material=new THREE.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
  vertexShader:`
   uniform vec4 lampSite[4];
   varying vec2 disc;
   varying vec3 shore;
   varying float power;
   void main(){
    vec4 light=lampSite[gl_InstanceID];
    vec4 center=viewMatrix*vec4(light.xyz,1.);
    disc=position.xy*2.;
    power=light.w;
    center.xy+=position.xy*3.45;
    center.z+=.52;
    shore=cameraPosition+center.xyz*mat3(viewMatrix);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec3 shore;
   varying vec2 disc;
   varying float power;
   uniform vec3 lampTint;
   void main(){
    ${clearance}
    float d=length(disc);
    float glow=pow(max(0.,1.-d),3.);
    gl_FragColor=vec4(lampTint,glow*.58*power);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new THREE.InstancedMesh(geometry,material,4);
 mesh.name='Lamp diffusion';
 mesh.frustumCulled=false;
 parent.add(mesh);
}

// A single open frustum per searchlight. A soft rim and a short fade keep
// the sweep distinct from puzzle beams, including from the overhead camera.
function searchlights(THREE,parent,uniforms,clearance){
 const length=8.6;
 const geometry=new THREE.CylinderGeometry(1.95,.49,length,24,1,true);
 geometry.rotateX(Math.PI/2);
 geometry.translate(0,0,.92+length*.5);
 const material=new THREE.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
  vertexShader:`
   varying vec3 shore;
   varying float falloff;
   void main(){
    vec4 point=instanceMatrix*vec4(position,1.);
    shore=point.xyz;
    vec3 n=mat3(instanceMatrix)*normal;
    float edge=max(0.,dot(normalize(n),normalize(cameraPosition-shore)));
    falloff=edge*edge*(1.-uv.y);
    gl_Position=projectionMatrix*viewMatrix*point;
   }`,
  fragmentShader:`
   uniform vec3 lampTint;
   varying vec3 shore;
   varying float falloff;
   void main(){
    ${clearance}
    gl_FragColor=vec4(lampTint,.33*falloff*falloff);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const beams=new THREE.InstancedMesh(geometry,material,4);
 beams.name='Searchlight sweep';
 beams.frustumCulled=false;
 beams.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 parent.add(beams);
 return beams;
}

export function mountBeacons(THREE,record,source,coat,clearance){
 const {region,dusk}=record.definition;
 const spec=types[region];
 const lights=Array.from({length:4},()=>new THREE.Vector4());
 const uniforms={lampSite:{value:lights},lampTint:{value:new THREE.Color(spec.tint)}};
 const set=new THREE.Group();
 set.name='Shore lights';
 record.root.add(set);
 const feet=batch(THREE,set,source.getObjectByName(spec.base),coat,true);
 const heads=batch(THREE,set,source.getObjectByName(spec.head),coat,false);
 const bases=[],moving=[],points=[];
 const bulb=new THREE.Vector3(...spec.bulb);
 for(const side of [-1,1])for(const bank of [-1,1]){
  const [x,y,z,angle,size]=socket(region,side,bank,dusk);
  const stand=new THREE.Object3D();
  stand.position.set(x,y,z);
  stand.scale.setScalar(size);
  stand.rotation.y=angle;
  const head=new THREE.Object3D();
  head.position.fromArray(spec.pivot);
  stand.add(head);
  stand.updateMatrixWorld();
  bases.push(stand.matrixWorld);
  moving.push(head.matrixWorld);
  points.push({head,side,bank});
 }
 feet(bases,true);
 halos(THREE,set,uniforms,clearance);
 const beams=region==='ink'?searchlights(THREE,set,uniforms,clearance):null;
 const prior=record.exhibit;
 let last;
 function update(t,initial){
  if(t===last)return;
  last=t;
  for(let i=0;i<4;i++){
   const {head,side,bank}=points[i];
   const power=pose(region,head,t,i,side,bank);
   head.updateMatrixWorld();
   const anchor=region==='steam'?bases[i]:moving[i];
   const spot=lights[i];
   spot.set(bulb.x,bulb.y,bulb.z,1).applyMatrix4(anchor);
   spot.w=power*(dusk?1.32:.81);
   if(beams)beams.setMatrixAt(i,moving[i]);
  }
  if(beams)beams.instanceMatrix.needsUpdate=true;
  heads(moving,initial);
 }
 update(0,true);
 record.exhibit=t=>{prior?.(t);update(t,false)};
 return uniforms;
}
