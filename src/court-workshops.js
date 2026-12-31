// Optical height and radius of each local wash in game metres.
const locations={
 japan:[16.03,-3.3,10.51,5.1,0xff963d],
 greece:[17,4.1,0,6.6,0xffc167],
 rome:[17.14,-.38,0,5.1,0xffc173],
 nordic:[-15.78,-3.1,9.67,6.3,0xffaa52],
 cyber:[17.92,-.6,0,6,0x0cdbff],
 steam:[17.92,-1.84,0,7.77,0xff5810],
 springs:[17.92,.14,0,6.2,0xffcb53],
 ink:[17.92,1.58,0,6.14,0xff8a26]
};
export function stageLight(THREE,definition){
 const [x,y,z,r,c]=locations[definition.region];
 return {
  stage:{value:new THREE.Vector4(x,y,z,r)},
  stageTint:{value:new THREE.Color(c).multiplyScalar(definition.dusk?1.17:.86)},
  daylight:{value:new THREE.Color(definition.key)}
 };
}

// Project a broken cloud layer along the key direction. A second sample
// along the view ray fades the light columns at grazing angles. No extra
// depth passes or shadow cameras, and no effect on the table materials.
export const shafts=`
 vec3 stageOffset=(shore-stage.xyz)/stage.w;
 float localEnergy=pow(max(0.,1.-dot(stageOffset,stageOffset)),2.);
 float flicker=.88+.12*sin(2.15*tide+shore.y*.27);
 outgoingLight+=stageTint*localEnergy*flicker*(.107+.71*diffuseColor.rgb);
 #ifdef USE_SHADOWMAP
  vec3 rayToEye=normalize(cameraPosition-shore);
  vec3 sunPlane=vec3(.85,0.,.53);
  sunPlane.y=-dot(sunPlane.xz,hazeSun.xz)/max(.29,hazeSun.y);
  float phase=dot(shore,sunPlane)*.36+.081*tide;
  float ripple=sin(phase*1.67+.19*sin(.23*tide));
  float slit=cos(phase+.48*ripple);
  float beam=pow(max(0.,slit),6.)+.54*pow(max(0.,ripple),9.);
  float airPath=1./(1.+3.*abs(dot(sunPlane,rayToEye)));
  vec3 bankAxis=normal*mat3(viewMatrix);
  float facing=clamp(.24+.76*dot(bankAxis,hazeSun),0.,1.);
  // Warm edges of silhouettes facing the sun, with cool skylight in the
  // recesses. Restrict the air scatter to the middle and distant banks.
  vec3 cold=mix(vec3(.52,.63,.77),vec3(1.03),facing);
  float lip=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float shoreBounce=1.-smoothstep(-6.7,-2.5,shore.y);
  float aperture=smoothstep(.04,1.52,beam);
  // Large patches of sun cross a roof and its quay together. Project
  // along the key so the bright side of a cliff stays continuous.
  vec2 layer=shore.xz-hazeSun.xz*(shore.y/max(.29,hazeSun.y));
  float cover=sin(dot(layer,vec2(.13,.21))+.064*tide+.61*ripple);
  float opening=smoothstep(-.49,.78,cover+.27*slit);
  outgoingLight*=mix(vec3(.73,.81,.94),vec3(1.21,1.13,1.015),opening);
  outgoingLight*=mix(cold,vec3(1.17,1.12,1.04),.12+.46*aperture);
  vec3 skylight=mix(skyTint,daylight,.22);
  outgoingLight+=diffuseColor.rgb*skylight*(1.-facing)*(.095+.084*bankAxis.y);
  outgoingLight+=diffuseColor.rgb*(daylight*.64*lip*lip*facing+vec3(.05,.13,.16)*shoreBounce);
  outgoingLight+=daylight*(.008+.062*airPath)*beam*smoothstep(13.,24.,length(shore.xz));
 #endif`;

// Blender uses Z up. Exported workshops and pivots are in the same 12 m
// harbour frame as the static banks. Move all finishes of a part together.
export function mountWorkshop(THREE,group){
 const pieces=new Map();
 group.traverse(mesh=>{
  const id=mesh.material?.name?.match(/^Moving (\w+) /)?.[1];
  if(!id)return;
  if(!pieces.has(id))pieces.set(id,[]);
  pieces.get(id).push(mesh);
 });
 function pivot(id,x,y,z,yaw=0){
  if(!pieces.has(id))return;
  const mount=new THREE.Group(),joint=new THREE.Group();
  mount.name='Bearing '+id;
  joint.name='Joint '+id;
  mount.position.set(x,y,z);
  mount.rotation.y=yaw;
  group.add(mount);
  mount.add(joint);
  for(const part of pieces.get(id)){
   part.castShadow=false;
   // Preserve the imported pose under the new pivot without a world update
   // of the entire landscape for every piece of trim.
   part.position.sub(mount.position).applyAxisAngle(up,-yaw);
   part.rotation.y=-yaw;
   joint.add(part);
  }
  return joint;
 }
 const up=new THREE.Vector3(0,1,0);
 const mill=pivot('Mill',16.03,7.23,10.51,-.46);
 const sun=pivot('Sun',17,16.12,0);
 const flag=pivot('Flag',18.54,15.82,0,-Math.PI/2);
 const rope=pivot('Tackle',-15.78,12.32,9.67,Math.PI+.18);
 const weight=pivot('Cargo',-15.78,8.69,9.67,Math.PI+.18);
 const koi=pivot('Koi',17.92,12.36,0,-.22);
 const press=pivot('Press',17.92,9.85,0);
 const world=pivot('World',17.92,14.23,0);
 const wheel=pivot('Fair',17.92,12.14,0,-.46);
 // Neck centre in court_islands.keeper, transformed by each landing.
 function neck(id,x,z,scale,yaw){
  return pivot(id,x+1.89*scale*Math.sin(yaw),7.78+1.29*scale,z+1.89*scale*Math.cos(yaw),yaw);
 }
 const keeper=neck('Keeper',-18.07,0,1.27,.38);
 const bud=neck('Bud',-.16,17.24,.81,Math.PI+2.79);
 const route=wheel&&Array.from({length:6},(_,i)=>({
  lift:pivot('Lift'+i,0,0,0),cloud:pivot('Cloud'+i,0,0,0)
 }));
 const pods=wheel&&Array.from({length:10},(_,i)=>pivot('Pod'+i,17.92,12.14,0,-.46));
 const nod=time=>Math.pow(Math.max(0,Math.sin(.61*time)),8);
 return t=>{
  if(mill)mill.rotation.z=.51*t;
  if(sun)sun.rotation.y=-.31+.93*Math.sin(.56*t);
  if(flag)flag.rotation.x=.24+.142*Math.sin(2.06*t)+.079*Math.sin(4.65*t);
  if(weight){
   const lift=2.04*Math.pow(.5+.5*Math.sin(.57*t),1.6);
   rope.scale.y=1-lift/3.63;
   weight.position.y=lift;
  }
  if(koi){
   koi.position.y=.35*Math.sin(1.47*t);
   koi.rotation.set(.16*Math.sin(1.67*t),.41*Math.sin(.66*t),-.08+.13*Math.cos(1.47*t));
  }
  if(press)press.position.y=1.41*Math.pow(.5-.5*Math.cos(t*2.15),.53);
  if(world)world.rotation.y=.53*t;
  // The hatchling follows a long nod a moment after the adult. Let both
  // pause between nods instead of driving every joint like a metronome.
  if(keeper||bud){
   if(keeper)keeper.rotation.set(.052*Math.sin(t*.96)+.19*nod(t),.27*Math.sin(t*.61),.043*Math.cos(t*.69));
   if(bud)bud.rotation.set(.072*Math.cos(t*1.35)+.25*nod(t-.79),.32*Math.sin(t*.83),.09*Math.sin(t*.91));
  }
  if(route)for(let i=0;i<route.length;i++){
   const {lift,cloud}=route[i];
   if(lift){
    const phase=1.19*t-i*.93;
    lift.position.y=.43*Math.sin(phase);
    // Platform meshes share the quay origin. Translate them only, so
    // a small sway never turns into a wide arc across the playfield.
    lift.position.x=.13*Math.sin(.53*phase);
    lift.position.z=.09*Math.cos(.42*phase);
   }
   if(cloud)cloud.position.set(1.41*Math.sin(.28*t+i),.29*Math.cos(.4*t+i),.39*Math.sin(.32*t+.7*i));
  }
  if(wheel){
   const angle=t*.283;
   wheel.rotation.z=angle;
   // All gondolas move on one circle while gravity keeps the seats level.
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    pods[i].position.set(3.23*(Math.cos(a+angle)-Math.cos(a)),
                         3.23*(Math.sin(a+angle)-Math.sin(a)),0);
   }
  }
 };
}
