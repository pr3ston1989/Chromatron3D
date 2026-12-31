import {Reflector} from 'three/addons/objects/Reflector.js';
const fittings=new WeakMap();
const apertures=new WeakMap();

// Scissoring rejects fragments, but still submits every vertex in the
// virtual camera's full field of view. Narrow just the CPU visibility test
// to the sampled rectangle. Never touch the oblique projection sent to GL.
function makeWindowCull(THREE){
 const crop=new THREE.Matrix4(),frustum=new THREE.Frustum(),ball=new THREE.Sphere();
 const hidden=[],masks=[];
 function consider(node){
  if(!node.isMesh||!node.frustumCulled||node.isReflector||node.isSkinnedMesh||
     node.morphTargetInfluences||!node.layers.mask)return;
  // The small sampled rectangle barely benefits from early depth. Its
  // opaque colour draw still writes the very same depth in each mirror.
  if(!node.userData.shoreDepth){
   const source=node.boundingSphere===undefined?node.geometry:node;
   // Let Three compute fresh bounds on first use or after invalidation.
   if(!source.boundingSphere)return;
   ball.copy(source.boundingSphere).applyMatrix4(node.matrixWorld);
   ball.radius+=.35; // sail and foliage displacement, in world metres
   if(frustum.intersectsSphere(ball))return;
  }
  hidden.push(node);
  masks.push(node.layers.mask);
  node.layers.disableAll(); // children retain their own visibility
 }
 return {
  begin(scene,camera,target){
   const {x,y,z:w,w:h}=target.scissor;
   const W=target.width,H=target.height;
   if(w<=0||h<=0||w*h>=W*H)return;
   crop.set(W/w,0,0,(W-2*x-w)/w, 0,H/h,0,(H-2*y-h)/h, 0,0,1,0, 0,0,0,1);
   crop.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(crop,THREE.WebGLCoordinateSystem,camera.reversedDepth);
   scene.traverseVisible(consider);
  },
  restore(){
   while(hidden.length)hidden.pop().layers.mask=masks.pop();
  }
 };
}

// Bound every sample of texture2DProj, including the filter footprint, the
// MSAA edge and floating point roundoff. Project the box instead of a pair
// of diagonal points: the insert can turn about both axes simultaneously.
// Near the eye the projected bounds can be unbounded, so fail open.
function sampleWindow(box,matrix,width,height,out,corner){
 let l=width,r=0,b=height,t=0;
 for(let i=0;i<8;i++){
  corner.set((i&1?box.max:box.min).x,(i&2?box.max:box.min).y,(i&4?box.max:box.min).z,1)
   .applyMatrix4(matrix);
  if(!(corner.w>1e-5))return out.set(0,0,width,height);
  const x=corner.x*width/corner.w,y=corner.y*height/corner.w;
  l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
 }
 l=Math.max(0,Math.floor(l)-3);b=Math.max(0,Math.floor(b)-3);
 r=Math.min(width,Math.ceil(r)+3);t=Math.min(height,Math.ceil(t)+3);
 return out.set(l,b,r-l,t-b);
}

function restrictReflection(THREE,reflector){
 const reflect=reflector.onBeforeRender,target=reflector.getRenderTarget();
 const bounds=reflector.geometry.boundingBox;
 const corner=new THREE.Vector4(),projected=new THREE.Vector4(),matrix=new THREE.Matrix4();
 const toUV=new THREE.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
 const cull=makeWindowCull(THREE);
 apertures.set(target,cull);
 let before;
 // Reflector has computed the precise texture transform at this point.
 // Keep the viewport, projection, oblique clip plane and pixel density intact.
 function limit(renderer,scene,camera,output){
  scene.onBeforeRender=before;
  before.apply(this,arguments);
  if(output!==target||camera!==reflector.camera)return;
  sampleWindow(bounds,reflector.material.uniforms.textureMatrix.value,target.width,target.height,target.scissor,corner);
  target.scissorTest=true;
  renderer.setRenderTarget(target);
  cull.begin(scene,camera,target);
 }
 reflector.onBeforeRender=function(renderer,scene,camera){
  const parent=renderer.getRenderTarget();
  const outer=apertures.get(parent);
  if(outer&&parent.scissorTest&&!this.forceUpdate){
   // A reflection in another mirror only contributes where its glass
   // actually intersects the other insert's footprint in that camera.
   matrix.copy(toUV).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(this.matrixWorld);
   const a=sampleWindow(bounds,matrix,parent.width,parent.height,projected,corner),b=parent.scissor;
   if(a.x+a.z<=b.x||b.x+b.z<=a.x||a.y+a.w<=b.y||b.y+b.w<=a.y)return;
  }
  // Three has already collected the parent's render list. A nested
  // camera can see objects outside its parent insert, so start unmasked.
  outer?.restore();
  const auto=scene.matrixWorldAutoUpdate;
  before=scene.onBeforeRender;
  scene.matrixWorldAutoUpdate=false;
  scene.onBeforeRender=limit;
  try{return reflect.apply(this,arguments)}
  finally{
   cull.restore();
   scene.onBeforeRender=before;
   scene.matrixWorldAutoUpdate=auto;
   target.scissorTest=false;
   target.scissor.set(0,0,target.width,target.height);
  }
 };
}

// Mirrors from a single workshop share the same silver insert in head-local
// coordinates. Transfer a render target when another mirror takes priority,
// instead of destroying its MSAA attachments during a pointer event.
export function createMirrorRack(THREE,illumination){
 const parked=[];
 function release(head){
  const reflector=head?.children.find(c=>c.isReflector);
  if(!reflector)return;
  head.remove(reflector);
  parked.push(reflector);
 }
 function mount(head,resolution){
  if(parked.length){
   const coating=aperture(head);
   if(!coating)return null;
   const local=relativePose(THREE,head,coating);
   const slot=parked.findIndex(old=>old.getRenderTarget().width===resolution&&
    fittings.get(old).aperture===coating.geometry&&fittings.get(old).pose.equals(local));
   if(slot!==-1){
    const [reflector]=parked.splice(slot,1);
    head.add(reflector);
    return reflector;
   }
   // A change of workshop, insert or output size cannot share this slot.
   destroy(parked.pop());
  }
  return mountRealMirror(THREE,head,resolution,illumination);
 }
 function destroy(surface){
  surface.dispose();
  surface.geometry.dispose();
 }
 return {mount,release,dispose(){
  for(const item of parked)destroy(item);
  parked.length=0;
 }};
}

function aperture(head){
 let coating;
 head.traverse(node=>{if(node.material?.name==='Silvered aperture')coating=node});
 return coating;
}

function relativePose(THREE,head,coating){
 // Compose only the insert's parents. The world inverse introduces small
 // angle-dependent differences between copies of an identical GLB.
 const transform=new THREE.Matrix4();
 for(let node=coating;node!==head;node=node.parent){
  if(node.matrixAutoUpdate)node.updateMatrix();
  transform.premultiply(node.matrix);
 }
 return transform;
}

/**
 * True dynamic planar reflection of the actual Three.js scene.
 * Optical logic remains in optics.js: this is exclusively a visual surface.
 *
 * Mirror head coordinates:
 *   bright reflective FRONT faces local -X,
 *   dark opaque BACK faces local +X,
 *   rot 0 runs north-south (Z).
 */
export function mountRealMirror(THREE,head,resolution=160,illumination){
 const coating=aperture(head);
 if(!coating)return null;
 head.updateWorldMatrix(true,true);
 const transform=relativePose(THREE,head,coating);
 const geometry=coating.geometry.clone().applyMatrix4(transform);
 geometry.computeBoundingBox();
 const center=geometry.boundingBox.getCenter(new THREE.Vector3());
 const normal=new THREE.Vector3().fromBufferAttribute(geometry.getAttribute('normal'),0).normalize();
 // Reflector clips against its local +Z. Flatten the actual silver insert
 // into that space, then restore its pose just in front of the opaque film.
 const orientation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
 const pose=new THREE.Matrix4().compose(center,orientation,new THREE.Vector3(1,1,1));
 geometry.applyMatrix4(pose.invert());
 const size=Math.max(64,Math.min(512,Math.round(resolution)));
 const reflector=new Reflector(geometry,{textureWidth:size,textureHeight:size,
  clipBias:.003,color:0xc6dbe6,multisample:size===512?4:0});
 reflector.name='dynamic-planar-mirror';
 reflector.position.copy(center).addScaledVector(normal,.002);
 reflector.quaternion.copy(orientation);
 reflector.userData.isOpticalReflection=true;
 fittings.set(reflector,{aperture:coating.geometry,pose:transform});
 // Three calls this callback inside an already transformed frame. The
 // reflection uses a new camera but the very same world matrices, even
 // when a second mirror is visible in the first one.
 restrictReflection(THREE,reflector);
 illumination?.apply(reflector.material);
 head.add(reflector);
 return reflector;
}
/** Drain WebGLRenderTarget memory when optics are rebuilt. */
export function disposeReflectionTargets(group){
 let n=0;
 group.traverse(object=>{
  if(!object.isReflector)return;
  // The scene collector disposes geometry/material; Reflector owns an
  // additional offscreen render target that must be released explicitly.
  object.getRenderTarget()?.dispose();
  n++;
 });
 return n;
}
