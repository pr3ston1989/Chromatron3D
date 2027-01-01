import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createCollectorField} from '../src/collector-field.js';
import {lightGallery} from '../src/gallery-light.js';
import {volumeSwitch} from '../src/scenic-light.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';
import {COLORS,trace} from '../src/optics.js';

test('the physical field intersects every outgoing edge ray, including corners',()=>{
 const field=createCollectorField(THREE,new THREE.Group(),{cells:15,tileSize:1.3,palette:COLORS});
 const screen=field.group.getObjectByName('collector-membrane');
 const tex=screen.material.uniforms.contacts.value;
 const ray=new THREE.Raycaster();
 for(let rot=0;rot<8;rot++){
  const {boundaryHits}=trace([{id:1,type:'laser',x:7,y:7,color:1,rot}]);
  const {nx,ny}=boundaryHits[0];
  const end=new THREE.Vector3((nx-7)*1.3,.78,(ny-7)*1.3);
  const start=new THREE.Vector3(0,.78,0);
  ray.set(start,end.clone().sub(start).normalize());
  const hits=ray.intersectObject(screen,false);
  assert.ok(hits.some(h=>h.point.distanceTo(end)<1e-5),'direction '+rot);
  field.updateHits([...boundaryHits,{...boundaryHits[0],color:2}]);
  const pixels=tex.image.data;
  let contacts=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]){
   contacts++;
   assert.ok(pixels[i+1]>100,'coincident red and green display yellow');
  }
  assert.equal(contacts,rot%2?2:1);
 }
 field.updateHits([]);
 assert.equal(tex.image.data.filter((v,i)=>i%4!==3&&v!==0).length,0);
});

test('challenge mechanisms follow the region independently of the borrowed deck and light rig',async()=>{
 const file=new URL('../assets/models/scenery/collector-kit.glb',import.meta.url);
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(file)).buffer,'');
 const field=createCollectorField(THREE,new THREE.Group(),{cells:15,tileSize:1.3,palette:COLORS});
 field.setRail(scene);
 const view=new Set(),profiles=new Set(),hues=new Set();
 const modes={japan:3,greece:1,rome:8,nordic:8,cyber:3,steam:1,springs:1,ink:3};
 for(const {finish,region} of COURTS.filter(c=>!c.dusk)){
  field.setBiome(finish,region,false);
  const bay=field.group.getObjectByName('collector-bays');
  view.add(bay);
  const geo=bay.geometry;
  const {position:p,coupling,finish:paint}=geo.attributes;
  profiles.add(p.array.join(','));
  assert.ok(geo.index.count<=1600*3);
  assert.equal(bay.count,8);
  const surfaces=new Set(),motion=new Set();
  for(let i=0;i<p.count;i++){
   const mode=coupling.getX(i);
   motion.add(mode);
   surfaces.add(paint.getX(i));
   // Mode 3 has a 36 mm oscillation plus a 46 mm pressure stroke.
   assert.ok(p.getY(i)+(mode===3?.082:0)<1.87,region+' intrudes above the rail');
   assert.ok(p.getZ(i)<=0);
   if(mode){
    assert.ok(p.getY(i)>1.3);
    if(mode===1||mode===8){
     const y=mode===8?1.073:1.082;
     assert.ok(Math.hypot(p.getX(i),p.getZ(i)+y)<y-.3);
    }
   }
  }
  assert.deepEqual(motion,new Set([0,modes[region]]));
  assert.equal(surfaces.size,5);
  for(let i=0;i<8;i++){
   const matrix=new THREE.Matrix4();
   bay.getMatrixAt(i,matrix);
   const b=new THREE.Box3().setFromBufferAttribute(p).applyMatrix4(matrix);
   assert.ok(Math.max(b.min.x,-b.max.x,b.min.z,-b.max.z)>=9.75);
   assert.ok(b.max.y<.45&&b.min.y<=0&&b.max.y>0);
  }
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  bay.material.onBeforeCompile(shader);
  const {crestLight,samplesRGB}=shader.uniforms;
  hues.add(samplesRGB.value[1].getHex());
  const day=crestLight.value.r;
  field.setBiome(finish,region,true);
  assert.equal(bay.geometry,geo);
  assert.ok(crestLight.value.r>day);
  field.setBiome(finish);
  assert.notEqual(bay.geometry,geo);
  assert.ok(crestLight.value.r>0&&crestLight.value.r<samplesRGB.value[4].r);
  field.setBiome(finish,region);
  assert.equal(bay.geometry,geo);
 }
 assert.equal(view.size,1);
 assert.equal(profiles.size,8);
 assert.equal(hues.size,8);
});

test('all eight collector housings are outboard, share one contact map and reuse their buffers',async()=>{
 const bytes=readFileSync(new URL('../assets/models/scenery/collector-kit.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const field=createCollectorField(THREE,new THREE.Group(),{cells:15,tileSize:1.3,palette:COLORS});
 field.setBiome('forge');
 field.setRail(scene);
 const parts=field.group.children.filter(m=>m.isInstancedMesh);
 assert.deepEqual(parts.map(m=>m.count),[60,4,8]);
 const [ruler,corner,bays]=parts;
 assert.equal(ruler.material,corner.material);
 assert.equal(bays.material,corner.material);
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 ruler.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.contacts.value,field.group.getObjectByName('collector-membrane').material.uniforms.contacts.value);
 const geometries=new Map(),swatches=new Set(),profiles=new Set();
 for(const {id} of CAMPAIGN_WORLDS){
  field.setBiome(id);
  assert.equal(field.getStats().world,id);
  geometries.set(id,parts.map(p=>p.geometry));
  profiles.add(ruler.geometry.attributes.position.array.join(','));
  assert.ok(ruler.geometry.index.count/3<=220);
  assert.ok(corner.geometry.index.count/3<=280);
  swatches.add(shader.uniforms.samplesRGB.value[1].getHex());
  assert.ok(bays.geometry.index.count/3<=1600);
  const {coupling,position}=bays.geometry.attributes;
  const mode=['observatory','shipyard','frost','forge','heliostat','grotto','abyss','sanctuary'].indexOf(id)+1;
  let driven=0;
  for(let i=0;i<coupling.count;i++){
   if(!coupling.getX(i))continue;
   assert.equal(coupling.getX(i),mode,id);
   assert.ok(Number.isFinite(coupling.getY(i)));
   assert.ok(position.getY(i)>1&&position.getZ(i)<-.3,id+' motion stays above the fixed socket and outside the deck');
   driven++;
  }
  assert.ok(driven>0&&driven<position.count,id+' has both a moving part and a fixed bracket');
  for(const fixed of [ruler,corner])assert.ok(fixed.geometry.attributes.coupling.array.every(v=>v===0));
  for(const part of parts){
   for(let i=0;i<part.count;i++){
    const matrix=new THREE.Matrix4();
    part.getMatrixAt(i,matrix);
    const bounds=part.geometry.boundingBox??new THREE.Box3().setFromBufferAttribute(part.geometry.attributes.position);
    const b=bounds.clone().applyMatrix4(matrix);
    const reaches=[b.min.x,-b.max.x,b.min.z,-b.max.z];
    assert.ok(Math.max(...reaches)>=9.75-1e-5,id+' inside deck');
    assert.ok(b.max.y<.45&&b.min.y<=0&&b.max.y>0,id+' touches plinth below beam');
   }
  }
 }
 assert.equal(profiles.size,8);
 assert.equal(swatches.size,8);
 const corners=shader.uniforms.cornerRGB.value;
 const rgb=mask=>new THREE.Color(mask?COLORS[mask]:0).toArray().map(v=>Math.round(v*255)/255);
 const samples=()=>corners.map(c=>c.toArray());
 assert.deepEqual(samples(),[0,0,0,0].map(rgb));
 field.updateHits([{nx:-.5,ny:-.5,color:1},{nx:14.5,ny:14.5,color:2},
  {nx:-.5,ny:-.5,color:4},{nx:14,ny:-.5,color:4}]);
 assert.deepEqual(samples(),[5,0,0,2].map(rgb),'only the exact corners respond, with additive colour');
 field.updateHits([]);
 assert.deepEqual(samples(),[0,0,0,0].map(rgb));
 field.setBiome('forge');
 parts.forEach((p,i)=>assert.equal(p.geometry,geometries.get('forge')[i]));
 const guide=shader.uniforms.address.value;
 field.align({x:2,y:7,occupied:false});
 assert.deepEqual(guide.toArray(),[-6.5,0,1]);
 field.align({x:2,y:7,occupied:true});
 assert.equal(guide.z,-1);
 field.align(null);
 assert.equal(guide.z,0);
 const links=shader.uniforms.links.value;
 for(const {id} of CAMPAIGN_WORLDS){
  const support=new THREE.MeshStandardMaterial();
  support.name=id+' Light';
  lightGallery(support,id,{value:0});
  field.lightSupport(support);
  const under={...THREE.ShaderLib.standard,uniforms:{}};
  support.onBeforeCompile(under);
  assert.equal(under.uniforms.bayLinks.value,links);
  assert.equal(under.uniforms.cornerRGB,shader.uniforms.cornerRGB);
  assert.equal(under.uniforms.bayClock,shader.uniforms.linkTime);
  assert.equal(under.uniforms.bayStation,shader.uniforms.station);
  assert.equal(under.uniforms.bayEnabled,volumeSwitch(THREE));
  assert.equal(under.uniforms.collectorCharge,shader.uniforms.collectorCharge);
  const lamp=new THREE.MeshStandardMaterial();
  lamp.name='Lantern '+id+' 4';
  lightGallery(lamp,id,{value:0});
  field.lightSupport(lamp);
  const light={...THREE.ShaderLib.standard,uniforms:{}};
  lamp.onBeforeCompile(light);
  assert.equal(light.uniforms.lampCharge,shader.uniforms.collectorCharge);
  lamp.dispose();
  assert.match(under.vertexShader,/modelMatrix\*instanceMatrix/);
  assert.match(under.fragmentShader,/bayPosition.y<-.4/);
  assert.match(under.fragmentShader,/reflectedRail/);
  support.dispose();
 }
 const first=links[0];
 field.setCharge(4,12);
 assert.equal(shader.uniforms.collectorCharge.value,1/3);
 field.updateHits([{nx:1,ny:-.5,color:1},{nx:6,ny:-.5,color:2},{nx:12,ny:-.5,color:4}]);
 assert.equal(shader.uniforms.collectorCharge.value,1/3,'preview contacts never change the solved fraction');
 field.setCharge(2,2);
 assert.equal(shader.uniforms.collectorCharge.value,1);
 field.setCharge(0,0);
 assert.equal(shader.uniforms.collectorCharge.value,0);
 assert.equal(first.w,6*1.3);
 assert.ok(first.x>first.y&&first.x>first.z);
 assert.ok(links[1].z>links[1].x&&links[1].w===5*1.3);
 assert.ok(links.slice(2).every(link=>link.lengthSq()===0));
 field.align(null,3.8);
 assert.equal(shader.uniforms.linkTime.value,3.8);
 field.align(null);
 assert.equal(shader.uniforms.linkTime.value,-1);
 field.updateHits([{nx:7,ny:14.5,color:7},{nx:-.5,ny:-.5,color:1}]);
 assert.deepEqual(links[2].toArray(),links[3].toArray());
 assert.ok(links[2].x>0&&links[2].w===0);
 assert.equal(first,links[0]);
 assert.deepEqual(first.toArray(),links[4].toArray());
 assert.equal(first.w,9.75);
 field.updateHits([]);
 assert.ok(links.every(link=>link.lengthSq()===0));
});

test('all 16 precision heads retain their baked glazing, clearance and bearings across asynchronous swaps',async()=>{
 const load=async file=>{
  const data=readFileSync(new URL('../assets/models/scenery/'+file+'.glb',import.meta.url));
  return (await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'')).scene;
 };
 let requests=0,resolve,redraws=0;
 const field=createCollectorField(THREE,new THREE.Group(),{cells:15,tileSize:1.3,palette:COLORS,
  loadDetail:()=>{requests++;return new Promise(done=>{resolve=done})},invalidate:()=>redraws++});
 const [base,heads]=await Promise.all([load('collector-kit'),load('collector-heads')]);
 field.setBiome('forge');
 field.setRail(base);
 const bay=field.group.getObjectByName('collector-bays'),material=bay.material;
 assert.equal(requests,0);
 field.setPrecision(true);
 field.setBiome('abyss');
 field.setPrecision(false);
 const standard=bay.geometry;
 resolve(heads);
 await new Promise(done=>setImmediate(done));
 assert.equal(bay.geometry,standard);
 assert.equal(redraws,0);
 assert.equal(field.getStats().detail,'standard');
 const seen=new Set();
 for(const a of [...CAMPAIGN_WORLDS,...COURTS]){
  const id=a.region??a.id;
  field.setBiome(a.finish??a.id,a.region,a.dusk);
  const original=bay.geometry;
  field.setPrecision(true);
  const g=bay.geometry;
  assert.equal(field.getStats().detail,'ultra');
  assert.equal(g,heads.getObjectByName('intake_'+id).geometry);
  assert.equal(bay.material,material);
  assert.equal(bay.count,8);
  assert.ok(g.index.count>original.index.count&&g.index.count<=3200*3,id);
  const silhouette=new THREE.Box3().setFromBufferAttribute(g.attributes.position);
  assert.ok(silhouette.min.z< -1.88,id+' has an outboard return');
  const {position:p,coupling,finish}=g.attributes;
  assert.equal(coupling,g.attributes.uv1);
  assert.equal(finish,g.attributes.uv);
  const motion=new Set(),roles=new Set();
  let lit=0;
  for(let i=0;i<p.count;i++){
   const mode=coupling.getX(i),x=p.getX(i),z=p.getZ(i),h=p.getY(i);
   const layer=Math.floor(finish.getX(i)),spill=finish.getX(i)-layer;
   motion.add(mode);
   roles.add(layer);
   assert.ok(spill>=0&&spill<=.5&&finish.getY(i)>0&&finish.getY(i)<=1,id);
   if(spill>.001){
    lit++;
    assert.ok(!mode&&layer!==4,id+' only receives bounce on fixed opaque surfaces');
   }
   assert.ok(z<=0&&Math.abs(x)<1.42&&h+(mode===3?.082:0)<1.87,id+' clears the rail');
   if(mode===1||mode===8){
    const r=mode===8?1.073:1.082;
    assert.ok(Math.hypot(x,z+r)<r-.3,id+' stays outboard through a full turn');
   }
   if(mode===2)assert.ok(Math.hypot(h-1.25,z+1.09)<.58,id+' reel clears its housing');
   if(mode===9){
    const phase=coupling.getY(i);
    assert.equal(id,'japan');
    for(const fold of [0,.025,.05,.075,.10,.12]){
     const a=phase*fold;
     const y=x*Math.sin(a)+(z+.5)*Math.cos(a)-.5;
     assert.ok(y<-.3&&h+.014*Math.abs(a)<1.87,'fan stays clear of the board');
    }
   }
  }
  assert.ok(lit>8,id+' has bounced light');
  assert.deepEqual(roles,new Set([0,1,2,3,4]),id);
  assert.equal(motion.size,2);
  if(id==='japan')assert.ok(motion.has(9));
  assert.ok(motion.has(0));
  seen.add(g);
  field.setPrecision(false);
  assert.equal(bay.geometry,original);
 }
 assert.equal(seen.size,16);
 assert.equal(requests,1);
});

test('collector motors idle independently, accelerate only at a connected intake and park for reduced motion',async()=>{
 const data=readFileSync(new URL('../assets/models/scenery/collector-kit.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 const field=createCollectorField(THREE,new THREE.Group(),{cells:15,tileSize:1.3,palette:COLORS});
 field.setBiome('observatory');
 field.setRail(scene);
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 field.group.getObjectByName('collector-bays').material.onBeforeCompile(shader);
 const state=shader.uniforms.strokes.value;
 field.align(null,18);
 field.align(null,18.1);
 assert.ok(state[1]>0&&state[3]>state[1]);
 const before=state[1];
 field.updateHits([{nx:3,ny:-.5,color:1}]);
 assert.equal(state[1],before);
 field.align(null,18.2);
 assert.ok(state[0]>0&&state[0]<1&&state[1]-before>before);
 for(let i=2;i<16;i+=2)assert.equal(state[i],0);
 const gain=state[0];
 field.updateHits([]);
 field.align(null,18.3);
 assert.ok(state[0]>0&&state[0]<gain);
 field.align(null,-1);
 assert.ok(state.every(v=>v===0));
 field.align(null,500);
 assert.ok(state.every(v=>v===0));
 assert.equal(state,shader.uniforms.strokes.value);
});

test('all 22 live bench models have cell-sized footprints, authored materials and stock portraits',()=>{
 for(const kind of CLASSIC_TYPE_NAMES.slice(1)){
  const bytes=readFileSync(new URL('../assets/models/optical-bench/'+kind+'.glb',import.meta.url));
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const parts=doc.meshes.flatMap(m=>m.primitives);
  const triangles=parts.reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
  assert.ok(triangles<=5500,kind+' exceeds the Blender export budget');
  assert.ok(parts.every(p=>p.attributes.TEXCOORD_0!==undefined),kind+' needs machining UVs');
  const bounds=parts.map(p=>doc.accessors[p.attributes.POSITION]);
  assert.equal(Math.min(...bounds.map(b=>b.min[1])),0,kind);
  assert.ok(bounds.every(b=>[0,2].every(axis=>Math.max(-b.min[axis],b.max[axis])*1.05<.65)),kind);
  assert.ok(parts.every(p=>p.attributes.NORMAL!==undefined&&p.attributes.COLOR_0!==undefined),kind);
  const portrait=readFileSync(new URL('../assets/models/optical-bench/portraits/'+kind+'.png',import.meta.url));
  assert.equal(portrait.readUInt32BE(16),160,kind);
 }
});

test('tray portraits retain the seven filter colours across the centre of each lens',()=>{
 for(let mask=1;mask<8;mask++){
  const file=new URL('../assets/models/optical-bench/portraits/filter-'+mask+'.png',import.meta.url);
  const {width,height,data}=PNG.sync.read(readFileSync(file));
  assert.equal(width,160);
  assert.equal(height,160);
  // Sample a patch so a single specular highlight cannot hide a grey lens.
  const totals=[0,0,0];
  for(let y=68;y<=76;y++)for(let x=73;x<=81;x++){
   const offset=4*(width*y+x);
   assert.equal(data[offset+3],255);
   for(let c=0;c<3;c++)totals[c]+=data[offset+c];
  }
  const threshold=Math.max(...totals)*.58;
  const visible=totals.reduce((bits,v,i)=>v>threshold?bits|(1<<i):bits,0);
  assert.equal(visible,mask,'filter-'+mask+'.png');
 }
});

test('the actual coloured crystal intersects all eight beam headings and indicates correct reception independently',async()=>{
 const bytes=readFileSync(new URL('../assets/models/optical-bench/target.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const loader=createOpticModelLoader(THREE,{modelUrls:{target:'target'},loader:{load:(_,ok)=>ok(gltf)}});
 loader.load('target');
 const red=new THREE.Color(COLORS[1]),model=loader.cloneOptic('target',red,{deck:'kepler'});
 const findMaterial=name=>{
  let result;model.traverse(n=>{if(n.material?.name===name)result=n});return result;
 };
 const gem=findMaterial('Resonance crystal'),lock=findMaterial('Receiver lock');
 assert.ok(gem.material.isMeshStandardMaterial);
 model.updateMatrixWorld(true);
 for(let i=0;i<8;i++){
  const d=new THREE.Vector3(Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4));
  const ray=new THREE.Raycaster(new THREE.Vector3(0,.78,0).add(d),d.negate());
  const first=ray.intersectObject(model,true)[0];
  assert.equal(first?.object,gem,'mount must leave the crystal exposed at heading '+i);
  assert.ok(first.distance<.70,'heading '+i);
 }
 const inactive=gem.material;
 const inactiveLock=lock.material;
 const power=()=>{
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
  gem.material.onBeforeCompile(shader);
  return shader.uniforms.receiverPowered.value;
 };
 assert.equal(power(),0);
 loader.tint(model,red,true,'target');
 assert.equal(power(),1);
 assert.equal(gem.material.color.getHex(),red.getHex());
 assert.ok(gem.material.emissiveIntensity>inactive.emissiveIntensity);
 assert.notEqual(lock.material.emissive.getHex(),inactiveLock.emissive.getHex());
 loader.tint(model,red,false,'target');
 assert.equal(power(),0);
 assert.equal(gem.material,inactive);
 const dark=new THREE.Color(COLORS[0]);
 loader.tint(model,dark,true,'target');
 assert.equal(power(),1);
 assert.equal(gem.material.color.getHex(),0);
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
 gem.material.onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/float ring=/);
 loader.tint(model,dark,false,'target',1);
 const strayRed=gem.material;
 assert.equal(power(),0);
 assert.equal(strayRed.userData.stray.getHex(),red.getHex());
 loader.tint(model,dark,false,'target',6);
 assert.equal(gem.material.userData.stray.getHex(),new THREE.Color(COLORS[6]).getHex());
 assert.equal(gem.material.color.getHex(),0);
 loader.tint(model,dark,false,'target',1);
 assert.equal(gem.material,strayRed);
 loader.tint(model,dark,false,'target');
 assert.equal(power(),0);
 assert.equal(lock.material.emissiveIntensity,0);
});
