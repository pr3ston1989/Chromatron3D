import {Reflector} from 'three/addons/objects/Reflector.js';
const fittings=new WeakMap();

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
 const reflect=reflector.onBeforeRender;
 reflector.onBeforeRender=function(renderer,scene){
  const auto=scene.matrixWorldAutoUpdate;
  scene.matrixWorldAutoUpdate=false;
  try{return reflect.apply(this,arguments)}
  finally{scene.matrixWorldAutoUpdate=auto}
 };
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
