import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,PerspectiveCamera,WebGLRenderTarget} from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {SceneRelief} from '../src/scene-relief.js';

test('contact shading uses a single reusable depth attachment only at high quality',()=>{
 const camera=new PerspectiveCamera(35,1093/614,.1,220);
 const grade=new ShaderPass({uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'});
 const relief=new SceneRelief(camera,grade);
 const gather=relief.quad.material.fragmentShader;
 assert.match(gather,/weight\*=smoothstep[\s\S]+if\(weight==0\.\)continue;\s*vec3 lit=textureLod\(radiance/);
 const target=new WebGLRenderTarget(1093,615);
 const composer={readBuffer:null,renderTarget2:target,swaps:0,swapBuffers(){this.readBuffer=target;this.swaps++}};
 relief.setQuality('performance',target);
 relief.prepare(composer);
 assert.equal(composer.swaps,0);
 assert.equal(relief.enabled,false);
 relief.setSize(1093,615);
 assert.deepEqual([relief.sheet.width,relief.sheet.height],[547,308]);
 relief.setQuality('cinematic',target);
 assert.equal(relief.samples,16);
 const depth=target.depthTexture;
 assert.ok(depth.isDepthTexture);
 assert.equal(grade.material.defines.SCENE_RELIEF,1);
 relief.prepare(composer);
 relief.prepare(composer);
 assert.equal(composer.swaps,1);
 relief.setQuality('ultra',target);
 assert.equal(relief.samples,28);
 assert.equal(target.depthTexture,depth);
 let released=0;
 relief.sheet.addEventListener('dispose',()=>released++);
 relief.setQuality('balanced',target);
 assert.equal(released,1);
 assert.equal(target.depthTexture,null);
 assert.equal(grade.material.defines.SCENE_RELIEF,undefined);
 relief.setQuality('cinematic',target);
 assert.ok(relief.enabled&&target.depthTexture!==depth);
 relief.dispose();target.dispose();grade.dispose();
});

test('focus follows the size of a landmark in the camera even with zoom and a cropped viewport',()=>{
 const camera=new PerspectiveCamera(40,16/9,.1,200);
 const grade=new ShaderPass({uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'});
 const relief=new SceneRelief(camera,grade);
 const target=new WebGLRenderTarget(1280,720);
 relief.setQuality('ultra',target);
 for(const [w,h,zoom] of [[1093,614,1],[1280,720,1.8],[1366,768,.8],[3840,2160,1]]){
  camera.zoom=zoom;
  camera.setViewOffset(w,h,17,31,w,h-48);
  camera.updateMatrixWorld();
  relief.render({setRenderTarget(){},render(){}},null,target);
  const scale=grade.uniforms.clipRange.value.w;
  for(const z of [18,43,86]){
   const top=new Vector3(3,2,-z).project(camera).y;
   const bottom=new Vector3(3,-2,-z).project(camera).y;
   // The projected fraction of a four-metre building must be the same
   // whether derived from its endpoints or from the focus pass.
   assert.ok(Math.abs((top-bottom)/2-4/(scale*z))<1e-8);
  }
 }
 relief.dispose();target.dispose();grade.dispose();
});

test('depth pass reconstructs world coordinates on tilted and offset overhead cameras',()=>{
 const camera=new PerspectiveCamera(40,1366/768,.1,200);
 const grade=new ShaderPass({uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'});
 const relief=new SceneRelief(camera,grade);
 const target=new WebGLRenderTarget(1366,768);
 relief.setQuality('ultra',target);
 assert.equal(grade.uniforms.frustum,relief.uniforms.frustum);
 for(const [x,y,z,offset] of [[-13,24,17,0],[0,32,.01,78],[23,14,-14,-52]]){
  camera.position.set(x,y,z);
  camera.lookAt(0,0,0);
  camera.setViewOffset(1366,768,offset,12,1366,768);
  camera.updateMatrixWorld();
  relief.render({setRenderTarget(){},render(){}},null,target);
  const {frustum:{value:f},clipRange:{value:c},cameraWorld:{value:world}}=grade.uniforms;
  for(const p of [new Vector3(9.75,.78,9.75),new Vector3(-9.75,.78,0),new Vector3(11,-4,-15)]){
   const uv=p.clone().project(camera).multiplyScalar(.5).addScalar(.5);
   const depth=c.x/(c.y-c.z*uv.z);
   const local=new Vector3(uv.x*f.x+f.z,uv.y*f.y+f.w,-1);
   const recovered=local.clone().multiplyScalar(depth).applyMatrix4(world);
   assert.ok(p.distanceTo(recovered)<1e-8);
   const ray=local.transformDirection(world);
   const hit=camera.position.clone().addScaledVector(ray,(.78-camera.position.y)/ray.y);
   if(p.y===.78)assert.ok(Math.max(Math.abs(hit.x),Math.abs(hit.z))<10.3);
  }
 }
 relief.dispose();target.dispose();grade.dispose();
});
