// Run with node tools/bake-garden-light.mjs after changing the static terraces.
// Bake the actual GLB triangles, including the arch openings, in metres.
import {readFileSync,writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS,CAMPAIGN_FOOTING_Y} from '../src/campaign-worlds.js';

const garden=CAMPAIGN_WORLDS.find(world=>world.id==='heliostat');
const size=1024,scale=size/96;
const field=()=>new Float32Array(size*size).fill(-40);
const solar=field(),top=field(),soil=field();
const loader=new GLTFLoader();
const meshes=[
 ['overhaul-platform-'+garden.deck,[0,-3.768,0]],
 ['scenery/biome-deck-arcade',[0,CAMPAIGN_FOOTING_Y,0]],
 ...garden.models.map(([id,...placement])=>['scenery/'+id,...placement])
];

function raster(target,a,b,c){
 const loX=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));
 const hiX=Math.min(size-1,Math.floor(Math.max(a.x,b.x,c.x)));
 const loZ=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z)));
 const hiZ=Math.min(size-1,Math.floor(Math.max(a.z,b.z,c.z)));
 const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z;
 const det=dx*ez-dz*ex;
 if(Math.abs(det)<1e-8)return;
 for(let z=loZ;z<=hiZ;z++)for(let x=loX;x<=hiX;x++){
  const u=((x-a.x)*ez-(z-a.z)*ex)/det,v=(dx*(z-a.z)-dz*(x-a.x))/det;
  if(u<0||v<0||u+v>1)continue;
  const i=z*size+x;
  target[i]=Math.max(target[i],a.y+u*(b.y-a.y)+v*(c.y-a.y));
 }
}

for(const [id,anchor,s=1,yaw=0,role] of meshes){
 const file=readFileSync(new URL('../assets/models/'+id+'.glb',import.meta.url));
 const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
 scene.position.fromArray(anchor);
 if(Array.isArray(s))scene.scale.fromArray(s);
 else scene.scale.setScalar(s);
 scene.rotation.y=yaw;
 // Neither the mill nor the distributor should leave a frozen paddle shadow.
 scene.getObjectByName('Sluice_Wheel')?.removeFromParent();
 scene.getObjectByName('Outlet_rotor')?.removeFromParent();
 scene.updateMatrixWorld(true);
 scene.traverse(node=>{
  if(!node.isMesh)return;
  const {attributes:{position},index}=node.geometry;
  const points=[new Vector3(),new Vector3(),new Vector3()];
  for(let i=0;i<(index?.count??position.count);i+=3){
   for(let j=0;j<3;j++){
    const p=points[j].fromBufferAttribute(position,index?index.getX(i+j):i+j).applyMatrix4(node.matrixWorld);
    p.x=p.x*scale+(size-1)/2;p.z=p.z*scale+(size-1)/2;
   }
   raster(top,...points);
   if(role==='ground')raster(soil,...points);
   // Parallel projection along the key light (9,12,-8) to y = -8 m.
   for(const p of points){
    p.x-=scale*.75*(p.y+8);p.z+=scale*(2/3)*(p.y+8);
   }
   raster(solar,...points);
  }
 });
}

// Horizon obscurance around feet and walls, with less weight for distant shelter.
const rays=Array.from({length:16},(_,i)=>[2,4,8,15,28,47].map(d=>{
 const angle=i*Math.PI/8;
 return [Math.round(Math.cos(angle)*d)+size*Math.round(Math.sin(angle)*d),d/scale];
}));
const png=new PNG({width:size,height:size});
const height=h=>Math.round(Math.min(255,Math.max(0,(h+27)*8)));
for(let i=0;i<top.length;i++){
 let shelter=0;
 if(i%size>=48&&i%size<size-48&&i>=size*48&&i<size*(size-48)){
  for(const ray of rays){
   let horizon=0;
   for(const [offset,d] of ray){
    const rise=Math.max(0,top[i+offset]-soil[i]-.07);
    horizon=Math.max(horizon,rise/(rise+d)/(1+.32*d));
   }
   shelter+=horizon/rays.length;
  }
 }
 png.data.set([height(solar[i]),height(top[i]),Math.round(255*shelter),255],4*i);
}
writeFileSync(new URL('../assets/materials/garden-light.png',import.meta.url),PNG.sync.write(png,{colorType:2}));
