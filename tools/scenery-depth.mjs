// Bake the actual GLB triangles, including the arch openings, in metres.
import {readFileSync} from 'node:fs';
import {Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {getCampaignWorld,CAMPAIGN_FOOTING_Y} from '../src/campaign-worlds.js';
import {galleryBase} from '../src/station-gallery.js';
import {mounts} from '../src/atelier.js';

export const size=1024,scale=size/96;
export const height=h=>Math.round(Math.min(255,Math.max(0,(h+27)*8)));
export async function sceneDepth(worldId,[x,y,z],emit,capture){
 const world=getCampaignWorld(worldId);
 const field=()=>new Float32Array(size*size).fill(-40);
 const solar=field(),top=field(),soil=field();
 const ground=world.region?field():null;
 const paint=world.region&&capture?new Float32Array(size*size*3):null;
 const loader=new GLTFLoader();
 const meshes=[
  ['overhaul-platform-'+(world.platform??world.deck),[0,-3.768,0]],
  ...(world.region?[]:[
   ['scenery/biome-deck-'+(world.masonry?'arcade':'truss'),[0,CAMPAIGN_FOOTING_Y,0]],
   ...[0,1,2,3].map(i=>['scenery/'+worldId+'-gallery',[0,galleryBase(worldId),0],1,i*Math.PI/2])
  ]),
  ...world.models.map(([id,...placement])=>['scenery/'+id,...placement]),
  ...(world.region?['ridge-','hall-'].map(prefix=>['scenery/'+prefix+world.region,world.models[0][1]]):[])
 ];

 function raster(target,a,b,c,material,tint){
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
   const elevation=a.y+u*(b.y-a.y)+v*(c.y-a.y);
   if(elevation<=target[i])continue;
   target[i]=elevation;
   if(capture&&material){
    capture(i,material);
    // Sample the GLB's linear vertex colours at the winning fragment.
    // Many of the landscape atlases use a white base material throughout.
    if(paint)for(let k=0;k<3;k++){
     paint[i*3+k]=tint?(1-u-v)*tint[k]+u*tint[3+k]+v*tint[6+k]:1;
    }
   }
  }
 }

 // Survey the static fittings in the very same frame as the landmark.
 // Keep their triangles separate from the soil used to seat future props.
 const mount=mounts[worldId];
 if(mount?.host){
  const [,position,scale,yaw]=world.models.find(([name])=>name===mount.host);
  meshes.push(['scenery/'+worldId+'-atelier',position,scale,yaw,'atelier']);
 }
 for(const [id,anchor,s=1,yaw=0,role] of meshes){
  if(['manta','survey','grass','jelly'].includes(role))continue;
  if(worldId==='sanctuary'&&role==='left')continue; // hidden on the near side
  const file=readFileSync(new URL('../assets/models/'+id+'.glb',import.meta.url));
  let {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
  if(role==='atelier'){
   for(const pivot of [mount.pivot,'Irises','Tentacles','Jets']){
    if(pivot)scene.getObjectByName(pivot)?.removeFromParent();
   }
   scene.position.fromArray(mount.position);
   scene.rotation.y=mount.yaw??0;
   scene=new Group().add(scene);
  }
  scene.position.fromArray(anchor);
  if(Array.isArray(s))scene.scale.fromArray(s);
  else scene.scale.setScalar(s);
  scene.rotation.y=yaw;
  // Moving parts must not leave a frozen silhouette in the static shadow.
  for(const pivot of ['Sluice_Wheel','Outlet_rotor','Coring_spindle','Radiometer_Pivot',
   'Blast_impeller','Forging_ram','Loaded_skip','Return_skip','Drive_sheave','Tension_sheave',
   'Calibration_Pivot','Orrery_spindle','Clepsydra_pointer'])
   scene.getObjectByName(pivot)?.removeFromParent();
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{
   if(!node.isMesh||node.material.name==='Geode falling drops'||node.material.name.startsWith('Laminaria '))return;
   // The challenge landscapes batch animated geometry by material.
   // Leave no parked trains, sails of a windmill or gears in the reflection.
    if(world.region&&/^(Moving |Train( |$)|(Wing|Rib|Flywheel|Axle) \d$)/.test(node.material.name))return;
   const {attributes:{position,color,_axis,uv2},index}=node.geometry;
   const tint=paint&&color&&node.material.vertexColors?new Float32Array(9):null;
   const quay=ground&&/^(Strata|Moss|Basalt|Snow|Terrace|Water)$/.test(node.material.name);
   const points=[new Vector3(),new Vector3(),new Vector3()];
   for(let i=0;i<(index?.count??position.count);i+=3){
    if(_axis&&uv2.getX(index?index.getX(i):i)!==0)continue;
    for(let j=0;j<3;j++){
     const v=index?index.getX(i+j):i+j;
     const p=points[j].fromBufferAttribute(position,v).applyMatrix4(node.matrixWorld);
     if(tint){
      tint[j*3]=color.getX(v);
      tint[j*3+1]=color.getY(v);
      tint[j*3+2]=color.getZ(v);
     }
     p.x=p.x*scale+(size-1)/2;p.z=p.z*scale+(size-1)/2;
    }
    raster(top,...points,node.material,tint);
    if(quay)raster(ground,...points);
    emit?.(node.material.name,...points,raster,id);
    if(role==='ground')raster(soil,...points);
    // Parallel projection along the key light to y = -8 m.
    for(const p of points){
     p.x-=scale*(x/y)*(p.y+8);p.z-=scale*(z/y)*(p.y+8);
    }
    raster(solar,...points);
   }
  });
 }

 // Unlike the foundation kits, a court is one continuous landscape. The
 // survey shades the actual receiver at each pixel, even on a flat roof.
 if(world.region)soil.set(top);

 // Horizon obscurance around feet and walls, with less weight for distant shelter.
 const rays=Array.from({length:16},(_,i)=>[2,4,8,15,28,47].map(d=>{
  const angle=i*Math.PI/8;
  return [Math.round(Math.cos(angle)*d)+size*Math.round(Math.sin(angle)*d),d/scale];
 }));
 const obscurance=new Float64Array(size*size);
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
  obscurance[i]=shelter;
 }
 return {solar,top,soil,obscurance,ground,paint};
}

export function blur(input,radius){
 // Sliding sum with a transpose so both passes have the same addressing.
 const rowPass=(src,dest)=>{
  for(let row=0;row<size;row++){
   const base=row*size;
   let sum=0;
   for(let x=-radius;x<size;x++){
    if(x+radius<size)sum+=src[base+x+radius];
    if(x>radius)sum-=src[base+x-radius-1];
    if(x>=0)dest[x*size+row]=sum/(2*radius+1);
   }
  }
 };
 const temp=new Float32Array(input.length),out=new Float32Array(input.length);
 for(let i=0;i<3;i++){rowPass(i?out:input,temp);rowPass(temp,out)}
 return out;
}
