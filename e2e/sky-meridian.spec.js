import {test, expect} from '@playwright/test';

// Render the real dome shader on two adjacent strips, looking just to
// either side of the -Z meridian. A sky full of black pixels would also
// have zero error, so require a working image and a working GL program.
test('wind, smoke and aurora close around the campaign sky at every laptop size',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/meridian.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Sky</title>'}));
 await page.goto('/meridian.html');
 const results=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {gradientSky}=await import('/src/campaign-art.js');
  const renderer=new T.WebGLRenderer();
  const scene=new T.Scene(),camera=new T.Camera(),sky=gradientSky(T);
  const material=sky.material;
  material.vertexShader=`
   varying vec3 direction;
   void main(){
    float h=position.y*.75;
    direction=vec3(position.x*.00002,h,-sqrt(1.-h*h));
    gl_Position=vec4(position.xy,0.,1.);
   }`;
  material.side=T.DoubleSide;
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),material);
  plane.frustumCulled=false;
  scene.add(plane);
  const {glow,dark,time,kind}=material.uniforms;
  dark.value.setHex(0x0d1523);
  glow.value.setHex(0xf6be99);
  const samples=[];
  for(const [w,h] of [[1093,614],[1280,720],[1366,768]]){
   renderer.setSize(w,h);
   const target=new T.WebGLRenderTarget(2,h);
   renderer.setRenderTarget(target);
   const pixels=new Uint8Array(8*h);
   for(let air=1;air<=6;air++){
    kind.value=air;
    let gap=0,peak=0;
    for(const t of [0,37.5,182]){
     time.value=t;
     renderer.render(scene,camera);
     renderer.readRenderTargetPixels(target,0,0,2,h,pixels);
     for(let i=0;i<pixels.length;i+=8)for(let k=0;k<3;k++){
      peak=Math.max(peak,pixels[i+k]);
      gap=Math.max(gap,Math.abs(pixels[i+k]-pixels[i+k+4]));
     }
    }
    samples.push({air,w,h,gap,peak});
   }
   renderer.setRenderTarget(null);
   target.dispose();
  }
  plane.geometry.dispose();sky.geometry.dispose();material.dispose();renderer.dispose();
  return samples;
 });
 expect(errors).toEqual([]);
 for(const sample of results){
  expect(sample.peak,JSON.stringify(sample)).toBeGreaterThan(5);
  expect(sample.gap,JSON.stringify(sample)).toBeLessThanOrEqual(2);
 }
});
