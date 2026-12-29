import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {coatLandscapeGlass} from '../src/landscape-glass.js';
import {applyLandmarkFinish} from '../src/landmark-surfaces.js';
import {volumeSwitch} from '../src/scenic-light.js';

const surfaces=[
 ['benchmark/kepler-service-dock',['Dock | Polarised canopy'],'Survey_tender',26000],
 ['scenery/shipyard-slipway',['Shuttle canopy'],'Survey_shuttle',6900],
 ['scenery/heliostat-optical-collector',['Heliostat coated glass','Heliostat shadowed panes']],
 ['scenery/grotto-survey',['Spectrometer objective']],
 ['scenery/frost-radome',['Radome slate laminate','Radome pearl laminate']],
 ['scenery/frost-atelier',['Weather cells']],
 ['scenery/forge-casting-line',['Foundry flowing metal']],
 ['scenery/abyss-diving-lock',['Bathyal sonar dome']],
 ['scenery/abyss-observatory',['Bathyal sonar dome']],
 ['scenery/sanctuary-highlands',['Dome verdigris','Transit scope sapphire']]
];

for(const [id,names,ship,limit] of surfaces)test(id+' has selective view-dependent highlights',async()=>{
 const data=await readFile(new URL('../assets/models/'+id+'.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
 const clock={value:0},heavy=volumeSwitch(THREE);
 const seen=new Set(),covered=new Set();
 let triangles=0;
 scene.traverse(node=>{
  if(!node.isMesh)return;
  triangles+=node.geometry.index.count/3;
  const m=node.material;
  if(seen.has(m))return;
  seen.add(m);
  const old=m.onBeforeCompile;
  if(!names.includes(m.name)){
   coatLandscapeGlass(THREE,m,clock);
   assert.equal(m.onBeforeCompile,old,m.name);
   return;
  }
  covered.add(m.name);
  if(ship){
   assert.equal(node.parent.name,ship);
   // Smooth highlights across a curved windshield require interpolated
   // normals. Panels of the surrounding hull keep their hard edges.
   const g=node.geometry,n=g.attributes.normal;
   let smooth=0;
   for(let i=0;i<g.index.count;i+=3){
    const a=new THREE.Vector3().fromBufferAttribute(n,g.index.getX(i));
    const b=new THREE.Vector3().fromBufferAttribute(n,g.index.getX(i+1));
    const c=new THREE.Vector3().fromBufferAttribute(n,g.index.getX(i+2));
    if(a.distanceTo(b)>.01||a.distanceTo(c)>.01)smooth++;
   }
   assert.ok(smooth>g.index.count/5,m.name);
  }
  let calls=0;
  applyLandmarkFinish(THREE,m,clock);
  const previous=m.onBeforeCompile;
  m.onBeforeCompile=function(shader){assert.equal(this,m);calls++;previous.call(this,shader)};
  const key=m.customProgramCacheKey();
  coatLandscapeGlass(THREE,m,clock);
  assert.notEqual(m.customProgramCacheKey(),key);
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  m.onBeforeCompile(shader);
  assert.equal(calls,1);
  assert.equal(shader.uniforms.coatTime,clock);
  assert.equal(shader.uniforms.coatEnabled,heavy);
  assert.match(shader.fragmentShader,/if\(coatEnabled\)/);
  assert.match(shader.fragmentShader,/reflect\(-eye,n\)/);
  if(m.name==='Bathyal sonar dome'){
   const points=node.geometry.attributes.position;
   const centre=new THREE.Vector3(),v=new THREE.Vector3();
   for(let i=0;i<points.count;i++)centre.add(v.fromBufferAttribute(points,i));
   centre.divideScalar(points.count);
   const cap=id.endsWith('lock')?[-17.58021,-16.47469]:[0,0];
   assert.ok(Math.hypot(centre.x-cap[0],centre.z-cap[1])<.001);
   assert.equal(shader.vertexShader.match(/-17\.58021/g).length,2);
  }else assert.match(shader.vertexShader,/coatP=position/);
  assert.equal(shader.fragmentShader.match(/#include <opaque_fragment>/g).length,1);
 });
 assert.deepEqual(covered,new Set(names));
 if(limit)assert.ok(triangles<=limit,id+' '+triangles);
});
