import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Vector3,Mesh,Raycaster,DoubleSide,MeshBasicMaterial,PerspectiveCamera} from 'three';
import {readFile} from 'node:fs/promises';
import {clearForeground} from '../src/desktop-framing.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';
// Reproduce a close inspection at the left broadcast tower in Paradox 7.
// Reflect that camera across the centre line and rotate to all four shores.
// This is an offline geometry check, independent of the private campaigns.
// Both faces count, even if a fragment shader would discard one of them.
const loader=new GLTFLoader(), camera=new PerspectiveCamera(40,16/9,.1,200);
const fixed=new Vector3(),pole=new Vector3(),p=new Vector3(),dir=new Vector3();
const mat=new MeshBasicMaterial({side:DoubleSide});
const eyes=[];
const vertical=new Vector3(0,1,0);
for(let side=0;side<4;side++)for(const mirror of [-1,1]){
 const v=(x,y,z)=>new Vector3(mirror*x,y,z).applyAxisAngle(vertical,side*Math.PI/2);
 camera.position.copy(v(-12.8,10.63,26.10));
 camera.lookAt(v(-3.18,0,2.0));camera.updateMatrixWorld();
 clearForeground(camera,22,44,9.75);
 const facing=camera.getWorldDirection(new Vector3());
 const origin=camera.position.clone();
 // Test both shoulders as well as the centre of the collector head.
 for(const x of [-.54,0,.54]){
  const target=v(-6.5+x,.18,10.82),delta=target.clone().sub(origin);
  const ray=new Raycaster(origin,delta.clone().normalize(),.1,delta.length()-.1);
  if(delta.dot(facing)<camera.near+1)throw Error('Receiver is too close to the clip plane');
  eyes.push({ray,eye:origin,facing,near:camera.near});
 }
}
console.log('Landmark / sightlines / obstructed before clipping / still obstructed');
let sum=0,before=0,after=0;
for(const a of [...CAMPAIGN_WORLDS,...COURTS.filter(c=>!c.dusk)]){
 const model=a.region?'hall-'+a.region:'vistas/vista-'+a.id;
 const file=await readFile(new URL('../assets/models/scenery/'+model+'.glb',import.meta.url));
 const {scene}=await loader.parseAsync(new Uint8Array(file).buffer,'');
 const g=scene.getObjectByName(model.split('/').at(-1)).geometry;
 const mesh=new Mesh(g,mat);
 if(a.region)mesh.position.set(...a.models[0][1]);
 mesh.updateMatrixWorld(true);
 const {position,_hinge,_axis,uv2}=g.attributes,base=position.clone();
 let old=0,newCount=0,n=0;
 // Match src/scenic-joints.js at a representative set of poses. The
 // regular raycaster otherwise tests the rest geometry at every time.
 for(const t of [0,1.2,2.5,4,5.8,7.3,9.5,12]){
  for(let i=0;i<base.count;i++){
   const speed=uv2.getX(i),limit=uv2.getY(i);
   if(!speed)continue;
   pole.fromBufferAttribute(_axis,i); fixed.fromBufferAttribute(_hinge,i);
   p.fromBufferAttribute(base,i);
   const phi=t*speed;
   if(limit<0)p.addScaledVector(pole,-limit*Math.sin(phi));
   else p.sub(fixed).applyAxisAngle(pole,limit?limit*Math.sin(phi):phi).add(fixed);
   position.setXYZ(i,p.x,p.y,p.z);
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  for(const {ray,eye,facing,near} of eyes){
   n++;
   const hits=ray.intersectObject(mesh,false);
   if(hits.length)old++;
   if(hits.some(h=>dir.copy(h.point).sub(eye).dot(facing)>=near))newCount++;
  }
 }
 sum+=n;before+=old;after+=newCount;
 console.log(model,n,old,newCount);
}
console.log('Total',sum,before,after);
if(after)throw Error('A moving landmark intersects the close inspection view');
