// Reuse the game's context and GLB library. Render on input only, never
// allocate another renderer or dispose the game's shared mesh resources.
export function createLabPortrait(THREE,renderer,models,canvas){
 const size=canvas.width,ctx=canvas.getContext('2d');
 const scene=new THREE.Scene();
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,40);
 const pivot=new THREE.Group();
 scene.add(pivot,new THREE.HemisphereLight(0xebf5ff,0x75889d,1.52));
 for(const [x,y,z,tone,power] of [[4,7,4,0xfff1de,2.25],[-3,2,-4,0x6adbff,3.8],[-4,3,3,0xaccaff,1.45]]){
  const light=new THREE.DirectionalLight(tone,power);
  light.position.set(x,y,z);
  scene.add(light);
 }
 const pixels=ctx.createImageData(size,size);
 let target,yaw,tilt;
 function render(){
  if(!pivot.children.length)return;
  camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(5);
  camera.lookAt(0,0,0);
  target??=new THREE.WebGLRenderTarget(size,size,{samples:4,colorSpace:THREE.SRGBColorSpace});
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),bg=renderer.getClearColor(new THREE.Color());
  try{
   renderer.setRenderTarget(target);renderer.setClearColor(0,0);
   renderer.clear();
   renderer.render(scene,camera);
   renderer.readRenderTargetPixels(target,0,0,size,size,new Uint8Array(pixels.data.buffer));
   ctx.putImageData(pixels,0,0);
  }finally{
   renderer.setRenderTarget(old);renderer.setClearColor(bg,alpha);
  }
 }
 function update(type,color,deck,angle,lit){
  models.load(type,deck);
  const mesh=models.cloneOptic(type,color,{deck,energized:lit});
  pivot.clear();
  canvas.dataset.ready=String(!!mesh);
  ctx.clearRect(0,0,size,size);
  if(!mesh)return;
  const bounds=new THREE.Box3().setFromObject(mesh,true);
  mesh.position.sub(bounds.getCenter(new THREE.Vector3()));
  pivot.scale.setScalar(1.86/Math.max(.1,bounds.getSize(new THREE.Vector3()).length()));
  pivot.rotation.y=-angle*Math.PI/4;
  pivot.add(mesh);
  render();
 }
 function orbit(x,y=0){
  yaw+=x;
  tilt=Math.min(1.5,Math.max(.04,tilt+y));
  render();
 }
 function reset(){yaw=.55;tilt=.48}
 function release(){
  pivot.clear();
  target?.dispose();target=null;
  ctx.clearRect(0,0,size,size);
 }
 reset();
 return {update,orbit,reset,release};
}
