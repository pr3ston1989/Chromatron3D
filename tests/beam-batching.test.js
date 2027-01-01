import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createBeamBatcher} from '../src/beam-batching.js';
import {incomingBand,incidentChain} from '../src/incident-light.js';
import {renderLaserFX} from '../src/laser-vfx.js';
import {beamSpans} from '../src/beam-profile.js';
import {COLORS,trace} from '../src/optics.js';
import ports from '../src/optic-ports.json' with {type:'json'};
import {measurePorts} from '../tools/measure-optic-ports.mjs';

function flashes(group){
 const {geometry,material}=group.getObjectByName('laser-glints');
 const {origin,signal,diameter}=geometry.attributes;
 return Array.from({length:geometry.instanceCount},(_,i)=>({
  position:new THREE.Vector3().fromBufferAttribute(origin,i),
  color:new THREE.Color().fromBufferAttribute(signal,i),
  opacity:signal.getW(i)*material.uniforms.uVisibility.value,
  scale:diameter.getX(i)
 }));
}

test('contact offsets match the exported glass on every heading',async()=>{
 assert.deepEqual(ports,await measurePorts(),'refresh with node tools/measure-optic-ports.mjs after changing a GLB');
 for(const type of ['mirror','splitter','bender','filter','prism']){
  assert.ok(ports[type].every(r=>r>0&&r<.6),type);
 }
 assert.equal(ports.doppler[2],null,'no glint in an open bore');
 assert.equal(ports.conduit[0],null);
});

test('a rotated prism lights each glass face at its measured distance without extra draws',()=>{
 const point=(x,y,h)=>new THREE.Vector3(x*1.3,h,y*1.3);
 const piece={type:'prism',x:7,y:13,rot:2};
 // Downward white input, three outgoing colours. The red branch runs
 // left so batching swaps its endpoints. The blue ray reaches the boundary.
 const edges=[
  {x:7,y:12,nx:7,ny:13,color:7},
  {x:7,y:13,nx:6,ny:13,color:1},
  {x:7,y:13,nx:6,ny:14,color:2},
  {x:7,y:13,nx:7,ny:14,color:4}
 ];
 const scene=new THREE.Group();
 const fx=renderLaserFX(THREE,scene,edges,[piece],new Map(),COLORS,point,
  {opticScale:1.05,maxBeamLights:0,maxOpticLights:0},[{x:7,y:14,nx:7,ny:14.5,color:4}]);
 assert.equal(fx.geometryStats.drawCalls,12);
 assert.equal(fx.dynamicLightCount,0);
 const sprites=flashes(scene);
 assert.equal(sprites.length,1,'only the boundary impact emits a glint');
 assert.ok(sprites[0].position.distanceTo(point(7,14.5,.78))<1e-5);
 const halos=scene.children.filter(n=>n.renderOrder===8);
 assert.equal(halos.length,4);
 for(const [mask,dir,startsHere] of [[7,6,false],[1,4,false],[2,3,false],[4,2,true]]){
  const mesh=halos.find(n=>n.material.uniforms.uColor.value.equals(new THREE.Color(COLORS[mask])));
  const attrs=mesh.geometry.attributes;
  const uv=attrs.portDistance;
  const offset=startsHere?uv.getX(0):uv.getY(2);
  assert.ok(Math.abs(offset+ports.prism[dir]*1.05)<1e-5,mask);
  assert.ok((startsHere?uv.getY(2):uv.getX(0))>1,'empty end has no port');
  if(mask===4)assert.ok(Math.abs(uv.getX(2)-offset-1.95)<1e-5);
 }
});

test('long laser path batches the glow and camera-facing core into two draw calls',()=>{
 const scene=new THREE.Group();
 const batcher=createBeamBatcher(THREE,scene);
 const beam=new THREE.MeshBasicMaterial({color:'#56aaff',transparent:true});
 const core=new THREE.ShaderMaterial();
 const a=new THREE.Vector3(),b=new THREE.Vector3();
 for(let n=0;n<60;n++){
  a.set(n,1,0);b.set(n+1,1,0);
  batcher.addRibbon(a,b,.6,'horizontal',beam);
  batcher.addRibbon(a,b,.22,'camera',core,9);
 }
 const stats=batcher.flush();
 assert.equal(stats.drawCalls,2);
 assert.equal(stats.segments,120);
 const [ribbon,coreRibbon]=scene.children;
 assert.equal(ribbon.geometry.getAttribute('position').count,360);
 assert.equal(ribbon.geometry.getAttribute('uv').count,360);
 const position=coreRibbon.geometry.getAttribute('position');
 const axis=coreRibbon.geometry.getAttribute('beamAxis');
 assert.equal(axis.count,360);
 assert.equal(position.getX(32*6),32);
 assert.equal(position.getY(32*6),1);
 assert.equal(axis.getX(32*6),1);
 assert.ok(Math.abs(axis.getW(32*6)-.22)<1e-6);
});
test('differing wavelengths keep separate, correctly colored batches',()=>{
 const scene=new THREE.Group(),batcher=createBeamBatcher(THREE,scene);
 const blue=new THREE.MeshBasicMaterial({color:0x4444ff});
 const red=new THREE.MeshBasicMaterial({color:0xff4444});
 for(const material of [blue,red]){
  const a=new THREE.Vector3(0,.8,0),b=new THREE.Vector3(1,.8,0);
  batcher.addRibbon(a,b,.42,'vertical',material);
 }
 const stat=batcher.flush();
 assert.equal(stat.drawCalls,2);
 assert.notEqual(scene.children[0].material.color.getHex(),scene.children[1].material.color.getHex());
});
test('empty path does not allocate zero-length instanced meshes',()=>{
 const scene=new THREE.Group();
 const batcher=createBeamBatcher(THREE,scene);
 const result=batcher.flush();
 assert.equal(result.drawCalls,0);
 assert.equal(scene.children.length,0);
});

test('overlapping rays use one core in the combined color, without changing their directions',()=>{
 const scene=new THREE.Group();
 const segments=[{x:1,y:1,nx:2,ny:1,color:1},{x:2,y:1,nx:1,ny:1,color:2}];
 const point=(x,y,height)=>new THREE.Vector3(x,height,y);
 const result=renderLaserFX(THREE,scene,segments,[],new Map(),COLORS,point);
 assert.equal(result.geometryStats.drawCalls,3);
 const core=scene.children.find(mesh=>mesh.renderOrder===9);
 assert.equal(core.geometry.getAttribute('beamAxis').count,6);
 assert.equal(core.material.uniforms.uColor.value.getHexString(),COLORS[3].slice(1));
 assert.equal(core.material.blending,THREE.NormalBlending);
 const photons=scene.children.find(mesh=>mesh.isPoints).geometry;
 assert.deepEqual([...photons.getAttribute('position').array].filter((_,i)=>i%3===0),[1,1,2,2]);
});

test('parallel white rows limit bloom without shrinking filaments or muting coloured paths',()=>{
 function sample(rows){
  const group=new THREE.Group(),point=(x,y,h)=>new THREE.Vector3(x*1.3,h,y*1.3);
  const edges=rows.flatMap(y=>Array.from({length:14},(_,x)=>({x,y,nx:x+1,ny:y,color:7})));
  edges.push({x:1,y:14,nx:2,ny:14,color:1});
  renderLaserFX(THREE,group,edges,[],new Map(),COLORS,point);
  const ribbons=group.children.filter(n=>n.renderOrder===9&&n.isMesh);
  assert.equal(ribbons.length,2);
  const white=ribbons.find(r=>r.material.uniforms.uColor.value.g===1);
  assert.equal(ribbons.find(r=>r!==white).material.uniforms.uHighlight.value,1);
  assert.ok(Math.abs(white.geometry.attributes.beamAxis.getW(0)-.246)<1e-5);
  return white.material.uniforms.uHighlight.value;
 }
 assert.equal(sample([0,1,2]),1);
 assert.equal(sample(Array(12).fill(1)),1,'overlapping rays count once');
 const mid=sample([0,1,2,3,4]),dense=sample([0,1,2,3,4,5,6,7,8]);
 assert.ok(1>mid&&mid>dense&&dense>.2);
});

test('wall flashes and sparks share the actual struck face and merge coincident light',async()=>{
 const bytes=await readFile(new URL('../assets/models/optical-bench/wall.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 scene.updateMatrixWorld(true);
 const group=new THREE.Group(),point=(x,y,h)=>new THREE.Vector3(x*1.3,h,y*1.3);
 const pieces=[{type:'wall',id:1,x:4,y:4}];
 const hit=(x,y,color)=>({x,y,nx:4,ny:4,color});
 const ports=[[-1,0,3],[1,0,4],[1,1,7],[0,1,1],[-1,1,2],[-1,-1,5],[0,-1,6],[1,-1,7]];
 const segments=[hit(3,4,1),hit(3,4,2),...ports.slice(1).map(([dx,dy,c])=>hit(4+dx,4+dy,c))];
 const fx=renderLaserFX(THREE,group,segments,pieces,new Map(),COLORS,point,
  {maxBeamLights:0,maxOpticLights:0});
 assert.equal(fx.dynamicLightCount,0);
 const impacts=flashes(group).filter(n=>n.scale<1);
 const sparks=group.children.find(n=>n.geometry?.attributes.aVelocity);
 assert.equal(impacts.length,ports.length);
 assert.equal(segments[0].color,1);
 const start=sparks.geometry.attributes.position;
 for(const [i,[dx,dy,color]] of ports.entries()){
  const outward=new THREE.Vector3(dx,0,dy).normalize();
  const ray=new THREE.Raycaster(new THREE.Vector3(0,.78,0).add(outward),outward.clone().negate());
  const face=ray.intersectObject(scene,true)[0];
  const lip=outward.clone().multiplyScalar(.346);
  lip.y=2;
  const top=new THREE.Raycaster(lip,new THREE.Vector3(0,-1,0)).intersectObject(scene,true)[0];
  assert.equal(top.object.material.name,'Absorber cells','the lit lip is visible from overhead');
  assert.ok(top.point.y>.866&&top.point.y<.91);
  assert.equal(face.object.material.name,'Absorber cells','each ray must reach the glass before hitting metal');
  const expected=impacts[i].position;
  const offset=expected.clone().sub(point(4,4,0)).sub(face.point);
  assert.ok(offset.dot(outward)>0&&offset.length()<.02,'impact must clear the actual GLB face by less than 2 cm');
  assert.equal(impacts[i].color.getHexString(),COLORS[color].slice(1));
  assert.ok(new THREE.Vector3().fromBufferAttribute(start,i*start.count/ports.length).distanceTo(expected)<1e-5);
 }
});

test('receiver flares use the matched target color and skip the wrong wavelength',()=>{
 const scene=new THREE.Group();
 const point=(x,y,height)=>new THREE.Vector3(x,height,y);
 const pieces=[
  {type:'target',id:1,x:5,y:5,color:3},
  {type:'target',id:2,x:7,y:5,color:4}
 ];
 const segments=[
  {x:4,y:5,nx:5,ny:5,color:1},
  {x:5,y:4,nx:5,ny:5,color:2},
  {x:6,y:5,nx:7,ny:5,color:2}
 ];
 renderLaserFX(THREE,scene,segments,pieces,new Map([[1,3],[2,2]]),COLORS,point);
 const flares=flashes(scene);
 assert.equal(flares.length,1);
 assert.equal(flares[0].color.getHexString(),COLORS[3].slice(1));
 const pool=scene.getObjectByName('receiver-caustics');
 assert.equal(pool.geometry.attributes.position.count,6);
 const both=new THREE.Group();
 renderLaserFX(THREE,both,[...segments,{x:7,y:4,nx:7,ny:5,color:4}],pieces,
  new Map([[1,3],[2,6]]),COLORS,point);
 assert.equal(both.getObjectByName('receiver-caustics').geometry.attributes.position.count,6);
 const matched=new THREE.Group();
 renderLaserFX(THREE,matched,[...segments.slice(0,2),{...segments[2],color:4}],pieces,
  new Map([[1,3],[2,4]]),COLORS,point);
 assert.equal(matched.children.filter(p=>p.name==='receiver-caustics').length,1);
 assert.equal(matched.getObjectByName('receiver-caustics').geometry.attributes.position.count,12);
 const dark=new THREE.Group();
 renderLaserFX(THREE,dark,segments.slice(1),pieces,new Map([[1,2],[2,2]]),COLORS,point);
 assert.equal(dark.getObjectByName('receiver-caustics'),undefined);
});

test('incident spectrum rejects gaps and cross traffic, and follows colour changes with either heading',()=>{
 const a={x:7,y:2},b={x:4,y:5};
 const ray=[{x:7,y:2,nx:6,ny:3,color:2},{x:6,y:3,nx:5,ny:4,color:4},
  {x:5,y:4,nx:4,ny:5,color:1},{x:5,y:4,nx:4,ny:5,color:4},
  {x:4,y:5,nx:5,ny:4,color:2},{x:6,y:2,nx:6,ny:3,color:4}];
 assert.deepEqual(incomingBand(ray,a,b),[2,4,5]);
 assert.deepEqual(incomingBand(ray,b,a),[]);
 assert.deepEqual(incomingBand(ray.slice(1),a,b),[]);
 assert.deepEqual(incomingBand(ray,a,{x:4,y:4}),[]);
});

test('isolating an input reuses one strip, respects move previews and restores the original light',()=>{
 const scene=new THREE.Group(),point=(x,y,h)=>new THREE.Vector3(x,h,y);
 const a={type:'laser',x:0,y:7,rot:2,color:1},b={type:'laser',x:14,y:7,rot:6,color:4};
 const target={type:'target',id:1,x:8,y:7,color:5};
 const edges=Array.from({length:14},(_,x)=>[
  {x,y:7,nx:x+1,ny:7,color:1},{x:x+1,y:7,nx:x,ny:7,color:4}
 ]).flat();
 const fx=renderLaserFX(THREE,scene,edges,[a,b,target],new Map([[1,5]]),COLORS,point);
 const draws=fx.geometryStats.drawCalls;
 const energy=()=>[...scene.children.filter(n=>n.isPointLight).map(n=>n.intensity),
  ...flashes(scene).map(n=>n.opacity)];
 const bright=energy();
 assert.equal(scene.getObjectByName('incident-spectrum'),undefined);
 fx.inspect(a,target);
 const mesh=scene.getObjectByName('incident-spectrum');
 assert.ok(mesh.visible);
 assert.equal(mesh.geometry.drawRange.count,8*6);
 assert.equal(fx.geometryStats.drawCalls,draws+1);
 assert.ok(energy().every((n,i)=>n<bright[i]));
 assert.deepEqual(fx.incidentColors,Array(8).fill(1));
 fx.preview({dim:new Set()});
 assert.equal(mesh.visible,false);
 assert.deepEqual(energy(),bright);
 fx.preview(null);
 assert.equal(mesh.visible,true);
 fx.inspect(b,target);
 assert.equal(mesh.geometry.drawRange.count,6*6);
 assert.equal(scene.getObjectByName('incident-spectrum'),mesh);
 assert.deepEqual(fx.incidentColors,Array(6).fill(4));
 fx.inspect(null,null);
 assert.deepEqual(energy(),bright);
 assert.equal(fx.geometryStats.drawCalls,draws);
 assert.equal(mesh.visible,false);
});

test('continuous spans end at instruments, spectrum changes, gaps and the collector face',()=>{
 const edge=(a,b,c)=>({x:a,y:8-a,nx:b,ny:8-b,color:c});
 const source=[edge(1,0,1),edge(2,1,1),edge(3,2,1),edge(4,3,1),
  edge(3,4,2),edge(5,4,1),edge(7,6,1),edge(7.5,7,1)];
 const saved=structuredClone(source);
 const spans=beamSpans(source,new Map([['1,7',true]]));
 assert.deepEqual(spans.map(s=>[s.x,s.nx,s.color]).sort((a,b)=>a[0]-b[0]),
  [[0,1,1],[1,3,1],[3,4,3],[4,5,1],[6,7.5,1]]);
 assert.deepEqual(source,saved,'renderer preserves directed tracer data');
});

test('a west-facing source is trimmed to its lens after canonicalising the span',()=>{
 const scene=new THREE.Group();
 const point=(x,y,height)=>new THREE.Vector3(x,height,y);
 const emitter={id:1,type:'laser',x:3,y:0,rot:6,color:1};
 const path=[{x:3,y:0,nx:2,ny:0,color:1},{x:2,y:0,nx:1,ny:0,color:1}];
 const {geometryStats}=renderLaserFX(THREE,scene,path,[emitter],new Map(),COLORS,point);
 assert.equal(geometryStats.segments,3,'one span per layer');
 const positions=scene.children.find(obj=>obj.renderOrder===9).geometry.getAttribute('position');
 assert.ok(Math.abs(positions.getX(2)-(3-.427))<1e-5);
 assert.equal(positions.getY(2),Math.fround(.78));
 const [muzzle]=flashes(scene);
 assert.ok(Math.abs(muzzle.position.x-(3-.515))<1e-5);
});

test('inspect a bent colour-changing route without guessing parents at a merge or portal',()=>{
 const a={id:1,type:'laser',x:1,y:5,color:7,rot:2};
 const f={id:2,type:'filter',x:3,y:5,color:1,rot:2};
 const m={id:3,type:'mirror',x:5,y:5,rot:1};
 const t={id:4,type:'target',x:5,y:2,color:1};
 const pieces=[a,f,m,t];
 const edges=[1,2,3,4].map(x=>({x,y:5,nx:x+1,ny:5,color:x<3?7:1}))
  .concat([5,4,3].map(y=>({x:5,y,nx:5,ny:y-1,color:1})));
 const route=incidentChain(edges,pieces,m,t);
 assert.deepEqual(route.map(l=>l.bands),[[1,1,1],[1,1],[7,7]]);
 const scene=new THREE.Group(),point=(x,y,z)=>new THREE.Vector3(x,z,y);
 const fx=renderLaserFX(THREE,scene,edges,pieces,new Map([[4,1]]),COLORS,point);
 const draws=fx.geometryStats.drawCalls;
 fx.inspect(m,t);
 assert.equal(fx.incidentLegs,3);
 const spectrum=scene.getObjectByName('incident-spectrum').geometry;
 const {heading,ends}=spectrum.attributes;
 // Distances count down to real lenses, never to the next grid line.
 for(const [first,last] of [[0,17],[18,29],[30,41]]){
  assert.ok(Math.abs(ends.getX(first))<1e-5);
  assert.ok(Math.abs(ends.getY(last))<1e-5);
  for(let i=first+6;i<last;i+=6){
   assert.ok(ends.getX(i)>0&&ends.getY(i)>0);
   assert.equal(ends.getX(i-1),ends.getX(i));
   assert.equal(ends.getY(i-1),ends.getY(i));
  }
 }
 assert.ok(heading.getW(0)>heading.getW(30));
 fx.inspect(m,t,2,[],-1,true);
 assert.equal(fx.incidentLegs,3);
 assert.equal(fx.highlightedRoute.length,1);
 assert.deepEqual(fx.highlightedRoute[0].bands,[7,7]);
 assert.equal(spectrum.drawRange.count,12);
 assert.equal(fx.geometryStats.drawCalls,draws+1);
 fx.inspect(m,t,2);
 assert.equal(heading,spectrum.attributes.heading);
 assert.equal(ends,spectrum.attributes.ends);
 assert.ok(heading.getW(0)<heading.getW(30));
 assert.deepEqual(fx.incidentColors,[1,1,1]);
 assert.equal(fx.geometryStats.drawCalls,draws+1);
 assert.equal(scene.getObjectByName('incident-spectrum').geometry.drawRange.count,42);
 assert.equal(incidentChain(edges,pieces,{...m,type:'teleporter'},t).length,1);
 const side={...a,id:5,x:5,y:6,rot:0};
 assert.equal(incidentChain([...edges,{x:5,y:6,nx:5,ny:5,color:4}],[...pieces,side],m,t).length,1);
 fx.inspect(null,null);
 assert.equal(fx.incidentLegs,0);
});

test('linked Doppler light reaches the deck reflection without an extra draw or navigation step',()=>{
 const pieces=[['laser',7,4,4,3],['tangler',7,7,2],['doppler',6,7,4],['target',12,7,0,5]]
  .map(([type,x,y,rot,color],id)=>({type,x,y,rot,color,id}));
 const links=new Map(),res=trace(pieces,links),scene=new THREE.Group();
 const point=(x,y,z)=>new THREE.Vector3(x,z,y);
 const fx=renderLaserFX(THREE,scene,res.segments,pieces,res.received,COLORS,point,{},[],links);
 const [,source,partner,target]=pieces;
 const route=fx.inspect(source,target);
 const draws=fx.geometryStats.drawCalls;
 const geometry=scene.getObjectByName('incident-spectrum').geometry;
 const vertices=geometry.drawRange.count;
 assert.equal(fx.highlightedRoute,route);
 fx.inspect(source,target,0,[],0);
 assert.equal(fx.highlightedRoute.at(-1).target,partner);
 assert.equal(fx.incidentLegs,route.length);
 assert.equal(fx.highlightedRoute.length,route.length+1);
 assert.equal(geometry.drawRange.count,vertices+6);
 assert.equal(fx.geometryStats.drawCalls,draws);
 fx.inspect(source,target);
 assert.equal(fx.highlightedRoute.length,route.length);
 assert.equal(geometry.drawRange.count,vertices);
 fx.inspect(null,null);
 assert.equal(fx.highlightedRoute,null);
});
