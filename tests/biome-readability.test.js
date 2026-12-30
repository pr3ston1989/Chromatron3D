import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {renderLaserFX} from '../src/laser-vfx.js';
import {COLORS} from '../src/optics.js';
import {animateVegetation} from '../src/vegetation-motion.js';

function beam(biome,colors){
 const group=new THREE.Group();
 const edges=colors.map(color=>({x:3,y:7,nx:4,ny:6,color}));
 const point=(x,y,h)=>new THREE.Vector3(x*1.3,h,y*1.3);
 const fx=renderLaserFX(THREE,group,edges,[],new Map(),COLORS,point,{biome});
 const ribbon=order=>group.children.find(m=>m.name==='batched-laser-ribbon'&&m.renderOrder===order);
 return {core:ribbon(9),halo:ribbon(8),floor:ribbon(5),fx};
}

test('polar contrast follows mixed white, preserves RGB and needs no extra draw call',()=>{
 const cold=beam('frost',[1,2,4]),ordinary=beam('observatory',[7]);
 const width=b=>b.core.geometry.attributes.beamAxis.getW(0);
 assert.equal(cold.fx.geometryStats.drawCalls,3);
 assert.equal(cold.core.material.defines.ICE_WHITE,1);
 assert.ok(cold.core.material.uniforms.uColor.value.equals(ordinary.core.material.uniforms.uColor.value));
 assert.equal(cold.core.material.uniforms.uHighlight.value,ordinary.core.material.uniforms.uHighlight.value);
 assert.ok(width(cold)>width(ordinary));
 assert.ok(cold.core.material.fragmentShader.includes('length(gradient)'));
 for(const layer of ['halo','floor']){
  assert.ok(cold[layer].material.uniforms.uStrength.value<ordinary[layer].material.uniforms.uStrength.value);
 }
 for(let mask=1;mask<7;mask++){
  const polar=beam('frost',[mask]),other=beam('heliostat',[mask]);
  assert.equal(polar.core.material.defines.ICE_WHITE,undefined);
  assert.equal(width(polar),width(other));
  assert.equal(polar.halo.material.uniforms.uStrength.value,other.halo.material.uniforms.uStrength.value);
 }
 for(const id of ['observatory','shipyard','forge','abyss','heliostat','grotto','sanctuary']){
  assert.equal(beam(id,[7]).core.material.defines.ICE_WHITE,undefined);
 }
});

test('each planted shoot has stem and tip weights and uses the reduced-motion clock',async()=>{
 for(const id of ['heliostat','sanctuary','abyss']){
  const bytes=await readFile(new URL('../assets/models/scenery/'+id+'-relief.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const time={value:0};
  let bases=0,tips=0,bends=0;
  scene.traverse(m=>{
   if(!m.isMesh)return;
   assert.ok(animateVegetation(m.material,time),m.material.name);
   const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader};
   m.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.flowSeconds,time);
   assert.match(shader.vertexShader,/float bend=.*uv\.x/);
   assert.match(shader.vertexShader,/smoothstep\(0\.,\.85,t\)/);
   const uv=m.geometry.attributes.uv;
   for(let i=0;i<uv.count;i++){
    const w=uv.getX(i);
    assert.ok(w>=0&&w<=1,id+' invalid flex weight');
    if(w===0)bases++;
    if(w===1)tips++;
    if(w>.2&&w<.8)bends++;
   }
  });
  assert.ok(bases>100&&tips>100&&bends>100,id+' '+[bases,tips,bends]);
 }
});
