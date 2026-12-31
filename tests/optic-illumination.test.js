import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOpticIllumination} from '../src/optic-illumination.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';
import {mountRealMirror,createMirrorRack} from '../src/mirror-reflections.js';
import {COLORS,DX,DY,trace} from '../src/optics.js';
import ports from '../src/optic-ports.json' with {type:'json'};

for(const tier of ['optical-bench','precision'])
test(tier+': crest housings keep all signal windows visible from above',async()=>{
 for(const [type,windows] of Object.entries({
  spectralSwitch:{0:.305,2:.305,4:.305,6:.305},conduit:{0:.297,4:.297},doppler:{6:.300,2:.306},tangler:{0:.345,6:.269,4:.345}
 })){
  const glb=await readFile(new URL(`../assets/models/${tier}/${type}.glb`,import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
  scene.updateMatrixWorld(true);
  for(const [port,centre] of Object.entries(windows)){
   for(const radius of type==='spectralSwitch'?[.257,.288]:type==='conduit'?[centre]:[.178,.224,centre,.35]){
    const origin=new THREE.Vector3(DX[port]*radius,2,DY[port]*radius);
    const [first]=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObject(scene,true);
    assert.equal(first?.object.material.name,'Signal lens',type+' '+port+' at '+radius);
   }
  }
 }
});

for(const tier of ['optical-bench','precision'])
test(`${tier}: the crown indicators match the working directions of the three redirectors`,async()=>{
 const illumination=createOpticIllumination(THREE,15,1.3);
 for(const [type,windows] of Object.entries({
  mirror:{5:.212,6:.14,7:.212},bender:{4:.439,5:.235,6:.124,7:.235},
  splitter:{1:.297,2:.447,3:.297,5:.297,6:.447,7:.297}
 })){
  const glb=await readFile(new URL(`../assets/models/${tier}/${type}.glb`,import.meta.url));
  const asset=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
  const loader=createOpticModelLoader(THREE,{modelUrls:{[type]:type},illumination,loader:{load:(_,done)=>done(asset)}});
  loader.load(type);
  const head=loader.cloneOptic(type,new THREE.Color(),{deck:'kepler'});
  for(let rot=0;rot<8;rot++){
   head.rotation.y=-rot*Math.PI/4;
   head.updateMatrixWorld(true);
   for(let axis=0;axis<8;axis++){
    const port=(axis+rot)%8;
    const dir=new THREE.Vector3(DX[port],0,DY[port]).normalize();
    const {segments}=trace([{type,x:7,y:7,rot},
     {type:'laser',x:7+DX[port],y:7+DY[port],rot:(port+4)%8,color:1}]);
    const label=type+' / '+axis+' / '+rot;
    assert.equal(segments.some(s=>s.x===7&&s.y===7),axis in windows,label);
    if(!(axis in windows))continue;
    const origin=dir.multiplyScalar(1.05*windows[axis]);
    origin.y=2;
    const light=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObject(head,true)[0];
    assert.equal(light?.object.material.name,'Signal lens',label);
    assert.ok(light.object.material.customProgramCacheKey().includes('|socket'),label);
   }
  }
 }
 illumination.map.dispose();
});

for(const tier of ['optical-bench','precision'])
test(`${tier}: diagonal gate inputs and radial couplers admit light through their lenses`,async()=>{
 const illumination=createOpticIllumination(THREE,15,1.3);
 const octants=[0,1,2,3,4,5,6,7];
 for(const [type,axes] of Object.entries({
  logicGate:[0,3,5],primaryLogicGate:[0,3,5],complementor:[0,2,4,6],
  multiFilter:octants,starburst:octants,dualReflector:[1,2,3,5,6,7]
 })){
  const glb=await readFile(new URL(`../assets/models/${tier}/${type}.glb`,import.meta.url));
  const gltf=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
  const catalog=createOpticModelLoader(THREE,{modelUrls:{[type]:type},illumination,loader:{load:(_,ready)=>ready(gltf)}});
  catalog.load(type);
  const model=catalog.cloneOptic(type,new THREE.Color(0xffffff),{deck:'kepler'});
  const origin=new THREE.Vector3(0,.78,0);
  for(const rot of octants){
   model.rotation.y=-rot*Math.PI/4;
   model.updateMatrixWorld(true);
   for(const axis of axes){
    const port=(axis+rot)%8;
    const dir=new THREE.Vector3(DX[port],0,DY[port]).normalize();
    const ray=new THREE.Raycaster(origin.clone().add(dir),dir.clone().negate(),0,1);
    const hit=ray.intersectObject(model,true)[0];
    const label=type+' / '+axis+' / '+rot;
    assert.equal(hit?.object.material.name,type==='dualReflector'?'Twin silver':'Signal lens',label);
    assert.ok(Math.abs((1-hit.distance)/1.05-ports[type][axis])<.001,label);
    if(type==='dualReflector')continue;
    assert.ok(hit.object.material.customProgramCacheKey().includes('|socket'),label);
    if(type==='multiFilter'||type==='starburst')continue;
    const radius=type==='complementor'?.148:axis===0?.184:.147;
    const centre=dir.multiplyScalar((ports[type][axis]-.34*radius)*1.05);
    centre.y=2;
    const above=new THREE.Raycaster(centre,new THREE.Vector3(0,-1,0));
    assert.equal(above.intersectObject(model,true)[0]?.object.material.name,'Signal lens','top '+label);
   }
  }
 }
 illumination.map.dispose();
});

test('a coated surface sees the incident and filtered colours on their respective sides',()=>{
 const light=createOpticIllumination(THREE,15,1.3);
 const data=light.map.image.data;
 const channel=(x,y,dir)=>data[(y*15+x)*8+dir];
 light.update([
  {x:12,y:3,nx:13,ny:3,color:3},
  {x:12,y:3,nx:13,ny:3,color:4},
  {x:13,y:3,nx:14,ny:3,color:2}
 ],[{x:14,y:3,nx:14.5,ny:2.5,color:2}]);
 assert.equal(channel(13,3,6),7);
 assert.equal(channel(13,3,2),2);
 assert.equal(channel(14,3,1),2);
 assert.equal(channel(13,3,0),0);
 light.update([],[]);
 assert.equal(light.map.image.data,data);
 assert.ok(data.every(value=>value===0));
});

test('both portal wells and the frequency guides reuse the bench ray map at both detail levels',async()=>{
 const illumination=createOpticIllumination(THREE,15,1.3);
 const clock=new Set();
 for(const tier of ['optical-bench','precision']){
  for(const kind of ['teleporter','mobileTeleporter','doppler','tangler']){
   const bytes=await readFile(new URL('../assets/models/'+tier+'/'+kind+'.glb',import.meta.url));
   const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
   const loader=createOpticModelLoader(THREE,{illumination,baseUrl:'',loader:{load:(_,ok)=>ok(gltf)}});
   loader.load(kind);
   const well=kind.toLowerCase().includes('teleporter');
   const model=loader.cloneOptic(kind,new THREE.Color(0xffffff),{deck:'polar'});
   const materials=new Map();
   model.traverse(o=>{if(o.isMesh)materials.set(o.material.name,o.material)});
   const find=name=>materials.get(name);
   const filament=find('Quartz filament');
   assert.ok(filament?.emissive.r>0,kind);
   assert.equal(Boolean(find('Phase well')),well);
   for(const material of [filament,find('Phase well')].filter(Boolean)){
    const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
     fragmentShader:THREE.ShaderLib.standard.fragmentShader};
    material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.opticRays.value,illumination.map);
    if(material===filament){
     assert.equal(shader.uniforms.phaseAngle,undefined);
    }else{
     assert.match(material.customProgramCacheKey(),/\|well/);
     clock.add(shader.uniforms.phaseAngle);
    }
   }
  }
 }
 assert.equal(clock.size,1);
 const [angle]=clock;
 const version=illumination.map.version;
 illumination.setTime(1);
 assert.ok(angle.value>0);
 illumination.setTime(0);
 assert.equal(angle.value,0);
 assert.equal(illumination.map.version,version,'animation never uploads the ray map');
 illumination.map.dispose();
});

test('deck paint keeps optical and metal light separate while sharing the ray map',async()=>{
 const light=createOpticIllumination(THREE,15,1.3);
 const models={};
 for(const kind of ['splitter','mirror','wall']){
  const bytes=await readFile(new URL('../assets/models/optical-bench/'+kind+'.glb',import.meta.url));
  models[kind]=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 }
 const loader=createOpticModelLoader(THREE,{illumination:light,baseUrl:'',
  loader:{load:(uri,ok)=>ok(models[uri.split('.')[0]])}});
 for(const kind of Object.keys(models))loader.load(kind);
 const returns=new Set();
 for(const deck of ['drydock','kepler','sanctuary','forge','abyss','polar','grotto','garden']){
  const surface=(type,name)=>{
   let material;
   const model=type==='wall'?loader.instanceWalls([{x:0}],()=>new THREE.Vector3(),deck):
    loader.cloneOptic(type,new THREE.Color(0xffffff),{deck});
   model.traverse(n=>{if(n.material?.name===name)material=n.material});
   assert.ok(material,name);
   const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
    fragmentShader:THREE.ShaderLib.standard.fragmentShader};
   material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.opticRays.value,light.map);
   assert.equal(shader.fragmentShader.match(/gl_FragColor.rgb\+=surfaceContact/g)?.length,1);
   return material;
  };
  const trim=surface('wall','Diamond cut edges');
  const traps=surface('wall','Absorber cells');
  assert.match(traps.customProgramCacheKey(),/\|absorber/);
  assert.notEqual(traps.customProgramCacheKey(),trim.customProgramCacheKey());
  assert.match(trim.customProgramCacheKey(),/\|trim/);
  assert.equal(trim,surface('wall','Diamond cut edges'));
  const glass=surface('splitter','Splitter crown glass');
  assert.ok(glass.transparent&&!glass.depthWrite);
  assert.notEqual(glass.customProgramCacheKey(),trim.customProgramCacheKey());
  const silver=surface('mirror','Silvered aperture');
  assert.notEqual(glass.customProgramCacheKey(),silver.customProgramCacheKey());
  const housing=surface('mirror','Anodized cobalt');
  assert.match(housing.customProgramCacheKey(),/\|trim/);
  returns.add(housing.userData.sillTint.getHex());
 }
 assert.equal(returns.size,8);
 light.map.dispose();
});

test('the reflection target changes owners only for identical local coatings and resolution',()=>{
 const rack=createMirrorRack(THREE);
 const head=new THREE.Group(),paint=new THREE.MeshBasicMaterial();
 paint.name='Silvered aperture';
 head.add(new THREE.Mesh(new THREE.PlaneGeometry(1,1),paint));
 head.rotation.y=.72;
 const next=head.clone();
 next.position.set(-2,.04,7);
 next.rotation.y=-.83;
 const first=rack.mount(head,512);
 const buffer=first.getRenderTarget();
 let disposed=0;
 buffer.addEventListener('dispose',()=>disposed++);
 rack.release(head);
 assert.equal(head.children.length,1);
 assert.equal(rack.mount(next,512),first);
 assert.equal(first.parent,next);
 assert.equal(first.getRenderTarget(),buffer);
 assert.equal(disposed,0);
 rack.release(next);
 head.children[0].position.y=.22;
 const shifted=rack.mount(head,512);
 assert.notEqual(shifted,first);
 assert.equal(disposed,1);
 rack.release(head);
 const smaller=rack.mount(head,160);
 assert.equal(smaller.getRenderTarget().width,160);
 smaller.getRenderTarget().addEventListener('dispose',()=>disposed++);
 rack.release(head);
 rack.dispose();
 rack.dispose();
 assert.equal(disposed,2);
});

test('the mirror reflection follows the front coating exported by Blender after selection changes',async()=>{
 const buffer=await readFile(new URL('../assets/models/optical-bench/mirror.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length),'');
 const head=new THREE.Group();
 head.add(scene);
 scene.scale.set(1.05,1,1.05);
 scene.position.y=-.7;
 head.position.set(2,.7,-3);
 head.rotation.y=Math.PI*.75;
 let coating;
 scene.traverse(mesh=>{if(mesh.material?.name==='Silvered aperture')coating=mesh});
 assert.ok(coating);
 const first=mountRealMirror(THREE,head);
 assert.ok(first?.isReflector);
 const normal=new THREE.Vector3(0,0,1).applyQuaternion(first.quaternion);
 assert.ok(normal.x<-.9&&normal.y>.24,'front should face outwards and upwards');
 const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,first.position);
 const vertices=coating.geometry.getAttribute('position');
 const relative=head.matrixWorld.clone().invert().multiply(coating.matrixWorld);
 for(let i=0;i<vertices.count;i++){
  const point=new THREE.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(relative);
  assert.ok(Math.abs(plane.distanceToPoint(point)+.002)<.0001);
 }
 head.remove(first);
 const next=mountRealMirror(THREE,head);
 assert.ok(next.position.distanceTo(first.position)<1e-6);
 assert.ok(next.quaternion.angleTo(first.quaternion)<1e-6);
 for(const m of [first,next]){m.geometry.dispose();m.dispose()}
});

test('the splitter glass and axial stops match the traced beam from every direction after rotation',async()=>{
 const buffer=await readFile(new URL('../assets/models/optical-bench/splitter.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length),'');
 scene.scale.set(1.05,1,1.05);
 const center=new THREE.Vector3(0,.78,0);
 for(let rot=0;rot<8;rot++){
  scene.rotation.y=-rot*Math.PI/4;
  scene.updateMatrixWorld(true);
  for(let dir=0;dir<8;dir++){
   const laser={type:'laser',x:7-DX[dir],y:7-DY[dir],rot:dir,color:6};
   const splitter={type:'splitter',x:7,y:7,rot};
   const {segments}=trace([laser,splitter]);
   const carriesLight=segments.some(s=>s.x===7&&s.y===7);
   const heading=new THREE.Vector3(DX[dir],0,DY[dir]).normalize();
   const ray=new THREE.Raycaster(center.clone().addScaledVector(heading,-1),heading,0,1);
   const hits=ray.intersectObject(scene,true);
   const first=hits[0]?.object.material;
   assert.ok(first,`empty head at rotation ${rot}, direction ${dir}`);
   if(carriesLight){
    assert.equal(first.name,'Splitter crown glass');
    assert.ok(first.transparent&&first.opacity>0&&first.opacity<1);
    assert.ok(hits.some(hit=>hit.object.material.name==='Optical coating'));
   }else{
    assert.equal(first.transparent,false);
    assert.ok(first.name!=='Optical coating','axial incidence must meet a stop first');
   }
  }
 }
});

for(const tier of ['optical-bench','precision'])
test(`the ${tier} prism has a clear crown and a ray-lit window on each RGB path in both dispersion tables`,async()=>{
 const bytes=await readFile(new URL(`../assets/models/${tier}/prism.glb`,import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const illumination=createOpticIllumination(THREE,15,1.3);
 const catalog=createOpticModelLoader(THREE,{modelUrls:{prism:'optical-bench'},detailUrls:{prism:'precision'},illumination,
  loader:{load:(name,ready)=>{assert.equal(name,tier);ready(gltf)}}});
 catalog.setPrecision(tier==='precision');
 catalog.load('prism');
 const origin=new THREE.Vector3(0,.78,0);
 for(const deck of ['kepler','sanctuary'])for(const sourceGame of [undefined,1]){
  const model=catalog.cloneOptic('prism',new THREE.Color(0xffffff),{deck});
  assert.equal(model.userData.precision,tier==='precision');
  model.updateMatrixWorld(true);
  const overhead=new THREE.Raycaster(new THREE.Vector3(0,2,0),new THREE.Vector3(0,-1,0));
  const table=overhead.intersectObject(model,true)[0];
  assert.equal(table.object.material.name,'Dispersive flint');
  assert.ok(table.point.y>1.14&&table.point.y<1.17);
  assert.ok(table.object.material.color.b>table.object.material.color.r*2);
  for(let rot=0;rot<8;rot++){
   model.rotation.y=-rot*Math.PI/4;
   model.updateMatrixWorld(true);
   const dir=(rot+2)%8;
   const laser={type:'laser',x:7-DX[dir],y:7-DY[dir],rot:dir,color:7,sourceGame};
   const {segments,boundaryHits}=trace([laser,{type:'prism',x:7,y:7,rot,sourceGame}]);
   illumination.update(segments,boundaryHits);
   const rays=illumination.map.image.data.subarray((7*15+7)*8,(7*15+8)*8);
   const ports=[[(dir+4)%8,7],[dir,sourceGame?1:4],[(rot+3)%8,2],[(rot+4)%8,sourceGame?4:1]];
   for(const [port,mask] of ports){
    assert.equal(rays[port],mask);
    const outward=new THREE.Vector3(DX[port],0,DY[port]).normalize();
    const ray=new THREE.Raycaster(origin.clone().add(outward),outward.negate(),0,1);
    const first=ray.intersectObject(model,true)[0]?.object;
    assert.equal(first?.material.name,'Dispersive flint');
    assert.ok(first.material.transparent&&!first.material.depthWrite);
    assert.ok(first.material.customProgramCacheKey().includes('optic-entry-exit'));
   }
  }
 }
 illumination.map.dispose();
});

test('sanctuary enamel and crystal reflections do not leak across worlds or change RGB masks',async()=>{
 const bytes=await readFile(new URL('../assets/models/optical-bench/target.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const catalog=createOpticModelLoader(THREE,{modelUrls:{target:'target'},loader:{load:(_,ready)=>ready(gltf)}});
 catalog.load('target');
 function part(group,name){
  let mesh;
  group.traverse(n=>{if(n.material?.name===name)mesh=n});
  assert.ok(mesh,name);
  return mesh;
 }
 for(let mask=1;mask<=7;mask++){
  const tint=new THREE.Color(COLORS[mask]);
  const target=deck=>catalog.cloneOptic('target',tint,{deck});
  const a=target('sanctuary'),b=target('grotto');
  const crystal=group=>part(group,'Resonance crystal').material;
  const housing=group=>part(group,'Copper ferrule');
  assert.equal(housing(a).geometry,housing(b).geometry);
  assert.ok(!housing(a).material.color.equals(housing(b).material.color));
  assert.notEqual(crystal(a).customProgramCacheKey(),crystal(b).customProgramCacheKey());
  const resting=crystal(a);
  catalog.tint(a,tint,true,'target');
  assert.ok(crystal(a).color.equals(tint)&&crystal(b).color.equals(tint));
  assert.ok(crystal(a).emissiveIntensity>resting.emissiveIntensity);
  catalog.tint(a,tint,false,'target');
  assert.equal(crystal(a),resting);
  assert.equal(crystal(target('sanctuary')),resting);
 }
});

test('shipyard tooling shares meshes without masking a laser aperture, crystal or splitter port',async()=>{
 const names=['laser','target','splitter','tooling'];
 const parts=new Map();
 for(const name of names){
  const file=name==='tooling'?'scenery/shipyard-tooling':'optical-bench/'+name;
  const bytes=await readFile(new URL('../assets/models/'+file+'.glb',import.meta.url));
  parts.set(name,await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),''));
 }
 let kits=0;
 const loader={load:(url,ready)=>{
  if(url.endsWith('shipyard-tooling.glb')){kits++;ready(parts.get('tooling'))}
  else ready(parts.get(url));
 }};
 const catalog=createOpticModelLoader(THREE,{loader,modelUrls:{laser:'laser',target:'target',splitter:'splitter'}});
 for(const type of names.slice(0,3)){
  catalog.load(type);
  const make=deck=>catalog.cloneOptic(type,new THREE.Color(COLORS[4]),{deck});
  const polar=make('shipyard'),name='Yard_'+type;
  assert.equal(polar.getObjectByName(name),undefined);
  const yard=make('drydock'),fitting=yard.getObjectByName(name);
  assert.ok(fitting);
  assert.equal(fitting.children[0].geometry,make('drydock').getObjectByName(name).children[0].geometry);
  fitting.traverse(node=>{
   if(!node.isMesh)return;
   assert.ok(node.userData.catalogMesh);
   const pos=node.geometry.attributes.position;
   for(let i=0;i<pos.count;i++)assert.ok(1.05*Math.hypot(pos.getX(i),pos.getZ(i))<.645);
  });
  yard.updateMatrixWorld(true);
  for(let i=0;i<8;i++){
   if(type==='laser'&&i!==0||type==='splitter'&&i%4===0)continue;
   const dir=new THREE.Vector3(DX[i],0,DY[i]).normalize();
   const ray=new THREE.Raycaster(new THREE.Vector3(0,.78,0).add(dir),dir.negate(),0,1);
   assert.equal(ray.intersectObject(fitting).length,0,type+' beam '+i);
  }
 }
 assert.equal(kits,1);
});

test('the filter exposes both lens faces and a separate colour index from overhead',async()=>{
 const bytes=await readFile(new URL('../assets/models/optical-bench/filter.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const illumination=createOpticIllumination(THREE,15,1.3);
 const catalog=createOpticModelLoader(THREE,{modelUrls:{filter:'filter'},illumination,
  loader:{load:(_,ready)=>ready(gltf)}});
 catalog.load('filter');
 for(let mask=0;mask<8;mask++){
  const tint=new THREE.Color(COLORS[mask]);
  const model=catalog.cloneOptic('filter',tint,{deck:'kepler'});
  for(let rot=0;rot<8;rot++){
   model.rotation.y=-rot*Math.PI/4;
   model.updateMatrixWorld(true);
   const fromTop=new THREE.Raycaster(new THREE.Vector3(0,2,0),new THREE.Vector3(0,-1,0));
   const index=fromTop.intersectObject(model,true)[0].object.material;
   assert.equal(index.name,'Filter index glass');
   assert.ok(index.emissive.equals(tint));
   assert.ok(!index.customProgramCacheKey().includes('optic-entry-exit'));
   for(const dir of [(rot+2)%8,(rot+6)%8]){
    const outward=new THREE.Vector3(DX[dir],0,DY[dir]).normalize();
    const origin=new THREE.Vector3(0,.78,0).add(outward);
    const first=new THREE.Raycaster(origin,outward.negate()).intersectObject(model,true)[0];
    assert.equal(first.object.material.name,'Filter doublet');
    assert.ok(first.object.material.emissive.equals(tint));
    assert.ok(first.object.material.customProgramCacheKey().includes('optic-entry-exit'));
   }
  }
 }
 illumination.map.dispose();
});

test('both portal collars leave the bore open and expose eight separate live bearings',async()=>{
 for(const tier of ['optical-bench','precision'])for(const kind of ['teleporter','mobileTeleporter']){
  const bytes=await readFile(new URL('../assets/models/'+tier+'/'+kind+'.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  scene.updateMatrixWorld(true);
  function surface(angle,r){
   const origin=new THREE.Vector3(Math.sin(angle)*r,2,-Math.cos(angle)*r);
   const [hit]=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObject(scene,true);
   return hit?.object.material.name;
  }
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   const label=[tier,kind,i].join(' ');
   assert.equal(surface(angle,.22),'Signal lens',label);
   assert.notEqual(surface(angle+Math.PI/8,.22),'Signal lens',label);
   assert.ok(['Phase well','Quartz filament'].includes(surface(angle,.089)),label+' bore');
  }
 }
});

// The glass arrow must remain visible through both tiers of the cooling shroud.
for(const tier of ['optical-bench','precision'])
test(`${tier}: the emitter sight has an unobstructed shaft and a taper towards the beam`,async()=>{
 const glb=await readFile(new URL(`../assets/models/${tier}/laser.glb`,import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
 scene.updateMatrixWorld(true);
 // Looking down on the unrotated barrel, the front points along -Z.
 function lit(x,z){
  const ray=new THREE.Raycaster(new THREE.Vector3(x,2,z),new THREE.Vector3(0,-1,0));
  return ray.intersectObject(scene,true)[0]?.object.material.name==='glow';
 }
 for(const z of [-.20,-.13,0,.1,.16])assert.ok(lit(0,z));
 for(const side of [-1,1]){
  assert.ok(lit(.1*side,0));
  assert.ok(!lit(.09*side,-.18));
  assert.ok(!lit(.09*side,.16));
 }
});
