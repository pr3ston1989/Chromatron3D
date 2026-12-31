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
  case 'greece':
  case 'nordic':{
   // The four capped piers modelled in court_corners.py alternate
   // between the east/west and north/south walls.
   const across=side===bank;
   const yaw=(across?Math.PI/2:0)+(dusk?.12:-.12);
   return [side*(across?12.40:8.91),-3.78,bank*(across?8.91:12.40),yaw,region==='greece'?.92:.87];
  }
  case 'rome':return [side*15.32,-4.46,bank*11.28,bank>0?0:Math.PI,1.13];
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

// Small, short-lived details originate on the moving model. Compile just
// the local motion for this region. One billboard batch includes all four
// halos and their trails, with no simulation or position uploads per mote.
const wakes={
 japan:`
   // Fireflies among the lanterns. Separate slow orbits and flashes.
   float a=seed*6.28+clock*(.43+.58*spin);
   centerWorld+=vec3(cos(a)*1.24,.64*sin(clock+id)-.15,sin(a)*1.15);
   strength*=.62+.58*sin(3.1*clock+phase*26.);
   extent=vec2(.115+.062*spin);
   hue=vec3(1.,.79,.21);`,
 greece:`
   // Sun glints on the actual rotating ecliptic band.
   float a=id*6.2831853/12.;
   centerWorld=(lampFrame[index]*vec4(.923*cos(a),.778*sin(a),-.496*sin(a),1.)).xyz;
   strength*=pow(max(0.,cos(clock*1.41-a)),7.);
   extent=vec2(.23,.115);
   hue=vec3(1.,.81,.42);`,
 rome:`
   // Water released by the bottom bucket. Fall back into the millrace.
   float f=fract(clock*1.37+phase);
   vec3 hub=lampFrame[index][3].xyz;
   centerWorld=hub+vec3((.46+.64*f)*sign(hub.x)*sign(hub.z),
     -1.18+f*(1.93+spin-3.23*f),(seed-.5)*1.43);
   extent=vec2(.092,.18);
   strength*=sin(f*3.14159);
   hue=vec3(.39,.8,1.);`,
 nordic:`
   float f=fract(clock*(.44+.23*spin)+phase);
   centerWorld+=vec3(.49*sin(id*3.+f*5.)+.72*f*f,2.38*f-.13,.46*cos(id+f*4.));
   strength*=1.3*(1.-f);
   extent=vec2(.095,.205)*(1.-.53*f);
   hue=mix(vec3(1.,.66,.08),vec3(1.,.07,.01),f);`,
 cyber:`
   // Packets climb the three exposed edges of the rotating display.
   float a=2.0943951*floor(id/4.);
   float f=fract(clock*.59+id*.25);
   centerWorld=(lampFrame[index]*vec4(1.256*sin(a),mix(-1.48,1.53,f),1.256*cos(a),1.)).xyz;
   extent=vec2(.117,.29);
   strength*=sin(f*3.14159);
   hue=mod(id,2.)<.5?vec3(.02,.85,1.):vec3(1.,.03,.47);`,
 steam:`
   // The pressure release coincides with the upstroke of the ram.
   float side=mod(id,2.)*2.-1.;
   float f=fract((clock*1.63+float(index)*1.72)/6.2831853-.18+floor(id*.5)*.032);
   centerWorld=(lampFrame[index]*vec4(side*.431,5.67,0.,1.)).xyz;
   centerWorld+=vec3(f*(1.14+seed),f*3.48,.5*f*sin(18.*f+id));
   extent=vec2(.26+f*1.86);
   strength*=.34*(1.-smoothstep(.0,.68,f));
   hue=vec3(.62,.85,.98);`,
 springs:`
   // Flecks of pollen drift out of the turning wind rose.
   float f=fract(clock*.35+phase);
   float a=seed*6.28;
   centerWorld+=vec3(cos(a)*(1.02+f)+.67*f,sin(a)+f*1.17,.54*sin(id+5.*f));
   strength*=sin(3.14159*f);
   extent=vec2(.13,.18);
   hue=mix(vec3(1.,.19,.07),vec3(1.,.89,.16),spin);`,
 ink:`
   // Dust caught in the searchlight cone, following the lens tilt.
   float f=fract(.18*clock+phase);
   vec2 offset=vec2(sin(id*4.56),cos(id*1.72))*(.27+.79*f);
   centerWorld=(lampFrame[index]*vec4(offset,1.48+6.34*f,1.)).xyz;
   strength*=.82*(1.-f);
   extent=vec2(.13,.09);
   hue=vec3(.65,.94,1.);`
};

function halos(THREE,parent,uniforms,clearance,region){
 const geometry=new THREE.PlaneGeometry(1,1);
 const material=new THREE.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
  vertexShader:`
   uniform vec4 lampSite[4];
   uniform mat4 lampFrame[4];
   uniform vec3 lampTint;
   uniform float clock;
   varying vec2 disc;
   varying vec3 shore;
   varying vec3 hue;
   varying float power;
   void main(){
    int index=gl_InstanceID%4;
    vec4 light=lampSite[index];
    vec3 centerWorld=light.xyz;
    hue=lampTint;
    vec2 extent=vec2(3.45);
    float strength=.58;
    float bias=.52;
    if(gl_InstanceID>=4){
     float id=float(gl_InstanceID/4-1);
     float phase=fract(.618034*id+float(index)*.275);
     float seed=fract(id*.42831+phase*3.17);
     float spin=fract(seed*7.33);
     strength=1.48;
     bias=.07;
     ${wakes[region]}
     strength=max(0.,strength);
    }
    vec4 center=viewMatrix*vec4(centerWorld,1.);
    disc=position.xy*2.;
    power=light.w*strength;
    center.xy+=position.xy*extent;
    center.z+=bias;
    shore=cameraPosition+center.xyz*mat3(viewMatrix);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec3 shore;
   varying vec2 disc;
   varying float power;
   varying vec3 hue;
   void main(){
    ${clearance}
    float d=length(disc);
    float glow=pow(max(0.,1.-d),3.);
    gl_FragColor=vec4(hue,glow*power);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new THREE.InstancedMesh(geometry,material,4*(1+12));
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
 const clock={value:0};
 halos(THREE,set,{...uniforms,clock,lampFrame:{value:region==='steam'?bases:moving}},clearance,region);
 const beams=region==='ink'?searchlights(THREE,set,uniforms,clearance):null;
 const prior=record.exhibit;
 let last;
 function update(t,initial){
  if(t===last)return;
  last=t;
  clock.value=t;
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
