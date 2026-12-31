// Paths follow the four shores. Coordinates are game metres (Y up). The
// board is centred at zero, with the quay at -4.22 and sea level at -6.80.
const wind=`
 float x=max(position.x-.46,0.);
 transformed.z+=x*.092*sin(4.21*x-tide*2.7);
 transformed.y+=x*.06*sin(3.41*x-tide*1.67);`;

// Keep the hierarchy for the animation rig (poles, cloth, rotors). Submit
// the repeated meshes just once per finish, even in a mirror pass. These
// six workshops have several identical actors with positive scales.
function batchTraffic(THREE,root,rig){
 const visible=new THREE.Group(),layers=new Map();
 visible.name=rig.name;
 root.add(visible);
 rig.traverse(node=>{
  if(!node.isMesh)return;
  const key=node.geometry.id+':'+node.material.id;
  if(!layers.has(key))layers.set(key,[]);
  layers.get(key).push(node);
 });
 const moving=[];
 for(const sources of layers.values()){
  const first=sources[0];
  const draw=new THREE.InstancedMesh(first.geometry,first.material,sources.length);
  draw.name=first.name;
  draw.receiveShadow=true;
  draw.castShadow=first.castShadow;
  draw.matrixAutoUpdate=false;
  visible.add(draw);
  // Only stands and pennant posts cast shadows. Neither moves, even
  // when its children turn in the wind.
  if(first.castShadow){
   for(let i=0;i<sources.length;i++){
    sources[i].updateWorldMatrix(true,false);
    draw.setMatrixAt(i,sources[i].matrixWorld);
    sources[i].matrixAutoUpdate=false;
   }
  }else{
   draw.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   draw.frustumCulled=false;
   moving.push({draw,sources});
  }
 }
 return ()=>{
  rig.updateMatrixWorld();
  for(const {draw,sources} of moving){
   for(let i=0;i<sources.length;i++)draw.setMatrixAt(i,sources[i].matrixWorld);
   draw.instanceMatrix.needsUpdate=true;
  }
 };
}

export function mountCourtLife(THREE,record,source,coat){
 const {root,definition}=record;
 const {region,dusk}=definition;
 const population=new THREE.Group();
 population.name='Local traffic';
 const surfaces=new Map(),ticks=[];
 function use(name,parent,x,y,z,size=1,angle=0){
  const piece=source.getObjectByName(name).clone(true);
  piece.traverse(node=>{
   if(!node.isMesh)return;
   const fabric=name==='banner'||name==='carp';
   const key=node.material.name+(fabric?'-cloth':'');
   if(!surfaces.has(key)){
    const mat=node.material.clone();
    mat.side=THREE.DoubleSide;
    coat(mat,fabric?wind:'');
    if(mat.name==='Guidance')mat.emissiveIntensity=dusk?2.12:1.04;
    surfaces.set(key,mat);
   }
   node.material=surfaces.get(key);
   node.castShadow=name==='market'||name==='pennant';
   node.receiveShadow=true;
  });
  piece.position.set(x,y,z);
  piece.scale.setScalar(size);
  piece.rotation.y=angle;
  parent.add(piece);
  return piece;
 }

 // The two changing headings put the secondary landmark on opposite shores
 // without mirroring its silhouette or reversing the winding of the hull.
 for(const sign of [-1,1]){
  const phase=sign===1?1.63:0;
  if(region==='japan'){
   // Bridgeheads on the pagoda and torii islands.
   const pole=use('pennant',population,sign*18.31,-4.38,-sign*3.94,1.32);
   for(let j=0;j<2;j++){
    const fish=use('carp',pole,0,j?2.47:4.62,0,j?.78:1.27);
    ticks.push(t=>{
     fish.rotation.y=(sign>0?.25:Math.PI+.25)+.25*Math.sin(t*.68+phase+j*.6);
     fish.rotation.z=-.19+.129*Math.sin(t*1.21+phase+j*.72);
    });
   }
  }
  if(region==='greece'){
   // Moor in the inner channel, clear of the beacons and entrance steps.
   const sample=record.wakes?.[sign>0?1:0];
   const boat=use('trireme',population,0,0,0,sign===1?.81:.72);
   ticks.push(t=>{
    boat.position.set(11.29*sign+.29*Math.sin(t*.19),-6.82+.071*Math.sin(t*1.02+phase),
     sign*(17.37+1.18*Math.sin(t*.146+phase)));
    boat.rotation.set(.052*Math.cos(t*1.15+phase),-1.42*sign+.114*Math.sin(t*.32+phase),
     .043*Math.cos(t*.98));
    sample?.set(boat.position.x,boat.position.z,boat.rotation.y,boat.scale.x);
   });
  }
  if(region==='rome'){
   for(const side of [-1,1]){
    for(let i=0;i<2;i++){
     const stand=use('market',population,side*(7.88+i*3.47),-4.48,sign*16.76,
      i?.92:1,sign>0?Math.PI:0);
     const pennon=use('banner',stand,0,3.22,0,1.14);
     ticks.push(t=>{pennon.rotation.y=.27*Math.sin(1.47*t+phase+side+.5*i)});
    }
   }
  }
  if(region==='nordic'){
   const eagle=use('eagle',population,0,0,0,sign<0?.94:1.13);
   const wings=[-1,1].map(s=>{
    const wing=use('feather',eagle,0,0,0);
    wing.scale.z=s;
    return wing;
   });
   ticks.push(t=>{
    const a=phase+t*.24+.42;
    eagle.position.set(sign*(16.61+2.42*Math.cos(a)),2.22+.53*Math.sin(a*2),Math.abs(9.83+4.12*Math.sin(a)));
    eagle.rotation.y=Math.atan2(-4.12*Math.cos(a),-sign*2.42*Math.sin(a));
    eagle.rotation.x=.25+.22*Math.sin(a);
    const flap=.16+.55*Math.sin(t*5.87+phase)*Math.pow(.5+.5*Math.cos(a*3),3);
    wings[0].rotation.x=flap;
    wings[1].rotation.x=-flap;
   });
  }
  if(region==='cyber'||region==='ink'){
   const flight=region==='ink';
   const craft=use(flight?'helicopter':'taxi',population,0,0,0,sign<0?1.04:.78);
   const main=flight&&use('rotor',craft,0,1.33,0);
   const tail=flight&&use('rotor',craft,-3.08,.61,.285,.18);
   if(tail)tail.rotation.x=Math.PI/2;
   ticks.push(t=>{
    const a=t*(flight?.161:.39)+phase+.43;
    craft.position.set(sign*(16.42+1.69*Math.cos(a)),(flight?2.96:1.06)+.32*Math.sin(3.2*a),
     sign*(10.11+3.46*Math.sin(a)));
    craft.rotation.y=Math.atan2(-sign*3.46*Math.cos(a),-sign*1.69*Math.sin(a));
    craft.rotation.x=.14*Math.cos(a);
    craft.rotation.z=-.081+.053*Math.sin(a*3);
    if(flight){
     main.rotation.y=t*8.6+.47;
     tail.rotation.y=t*11;
    }
   });
  }
  if(region==='steam'&&sign===(dusk?1:-1)){
   const ship=use('gondola',population,0,0,0,.86);
   const screw=use('fan',ship,-3.88,2.98,0,1.27);
   const prop=use('fan',ship,-2,.18,0,.67);
   ticks.push(t=>{
    ship.position.set(sign*(16.76+1.57*Math.cos(t*.14)),1.34+.42*Math.sin(t*.66),9.67+1.76*Math.sin(t*.17));
    ship.rotation.y=sign*.35+.31*Math.sin(t*.25);
    ship.rotation.z=.055*Math.cos(t*.56);
    screw.rotation.x=t*3.3;
    prop.rotation.x=-t*5.1;
   });
  }
  if(region==='springs'){
   const balloon=use('balloon',population,0,0,0,sign<0?1:.73);
   ticks.push(t=>{
    const a=t*.22+phase;
    balloon.position.set(sign*(20.68+1.37*Math.cos(a)),1.28+1.31*Math.sin(2*a),
     14.29+1.52*Math.sin(a));
    balloon.rotation.set(.073*Math.cos(a*4),.37*t+.2*sign,.051*Math.sin(a*4));
   });
  }
 }
 const upload=['japan','greece','rome','cyber','ink','springs'].includes(region)?batchTraffic(THREE,root,population):null;
 if(!upload)root.add(population);
 const machinery=record.exhibit;
 let lastPose;
 record.exhibit=seconds=>{
  if(seconds===lastPose)return;
  lastPose=seconds;
  machinery?.(seconds);
  for(const tick of ticks)tick(seconds);
  upload?.();
 };
 record.exhibit(0);
}
