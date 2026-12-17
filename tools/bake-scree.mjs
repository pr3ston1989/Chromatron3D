// Run with --sites before sculpting. Run without it after placing the new
// debris to include its shadow but never seed a second generation from it.
import {writeFileSync,mkdirSync} from 'node:fs';
import {PNG} from 'pngjs';
import {sceneDepth,size,scale,height,blur} from './scenery-depth.mjs';
import {isBedrock} from '../src/scree.js';

const keys={
 heliostat:[9,12,-8],frost:[-8,16,12],grotto:[-15,11,-9],
 forge:[-8,16,12],sanctuary:[1.04,1,.48],abyss:[-.48,1,-.28]
};
const findSites=process.argv.includes('--sites');
const args=process.argv.slice(2).filter(a=>a!=='--sites');
const n=size*size,mid=(size-1)/2;
const saturate=x=>Math.min(1,Math.max(0,x));
const offsets=Array.from({length:48},(_,k)=>{
 const angle=k*2.39996323,r=Math.sqrt((k+.5)/48);
 return [r*Math.cos(angle),r*Math.sin(angle)];
});

// Integrate a disc light over the surveyed terrain. The outer samples
// contribute only for high blockers. This leaves small stones anchored.
function halfLight(soil,solar,key){
 const shadow=new Float32Array(n);
 const sx=key[0]/key[1],sz=key[2]/key[1];
 for(let i=0;i<n;i++){
  const h=soil[i],x=i%size-scale*sx*(h+8),z=Math.floor(i/size)-scale*sz*(h+8);
  if(x<9||x>size-10||z<9||z>size-10)continue;
  let sum=0;
  for(let k=0;k<48;k++){
   const [u,v]=offsets[k];
   const r=k<16?2.3:k<32?4.6:8;
   const gap=solar[Math.round(z+r*v)*size+Math.round(x+r*u)]-h;
   const depth=k<16?.11:k<32?.6:1.75;
   sum+=saturate((gap-depth)/(depth+.14));
  }
  shadow[i]=sum/48;
 }
 return blur(shadow,1);
}

for(const id of args.length?args:Object.keys(keys)){
 const crest=new Float32Array(n).fill(-40),obstacle=new Float32Array(n).fill(-40);
 const {soil,solar}=await sceneDepth(id,keys[id],(name,a,b,c,raster,path)=>{
  if(path.endsWith('-terrain')||path.endsWith('-scree'))return;
  if(findSites&&path.endsWith('-bedding'))return; // Seats follow the cliff, not its overhangs.
  raster(isBedrock(path,name)?crest:obstacle,a,b,c);
 });
 const footprint=Float32Array.from(crest,(h,i)=>h>soil[i]+.13?1:0);
 const apron=blur(footprint,9),tight=blur(footprint,2);
 if(findSites){
  const sites=[];
  // Sample outside the toe along the normal of the softened outcrop mask.
  for(let i=24*size;i<n-24*size;i+=3){
   const x=(i%size-mid)/scale,z=(Math.floor(i/size)-mid)/scale;
   if(footprint[i]||apron[i]<.18||apron[i]>.4||tight[i]>.27||
     Math.max(Math.abs(x),Math.abs(z))<11||Math.hypot(x,z)>34||soil[i]<-22)continue;
   const dx=apron[i-2]-apron[i+2],dz=apron[i-2*size]-apron[i+2*size];
   if(Math.hypot(dx,dz)<.08)continue;
   const bearing=Math.atan2(dz,dx);
   const behind=i-Math.round(1.7*scale*Math.cos(bearing))-size*Math.round(1.7*scale*Math.sin(bearing));
   if(crest[behind]<soil[behind]+.44)continue;
   let free=true;
   for(let j=-10;j<=10&&free;j+=2)for(let k=-10;k<=10;k+=2){
    const q=i+j*size+k;
    if(obstacle[q]>soil[q]+.05||Math.abs(soil[q]-soil[i])>.92){free=false;break}
   }
   if(free)sites.push([x,z,bearing]);
  }
  const cache=new URL('../node_modules/.cache/scree/',import.meta.url);
  mkdirSync(cache,{recursive:true});
  writeFileSync(new URL(id+'.json',cache),JSON.stringify(sites));
  console.log(id,sites.length);
 }else{
  const shade=halfLight(soil,solar,keys[id]);
  const image=new PNG({width:size,height:size});
  for(let i=0;i<n;i++){
   const o=4*i;
   image.data[o]=height(soil[i]);
   image.data[o+1]=Math.round(255*apron[i]);
   image.data[o+2]=Math.round(255*tight[i]);
   image.data[o+3]=255-Math.round(160*shade[i]);
  }
  writeFileSync(new URL('../assets/materials/'+id+'-contact.png',import.meta.url),PNG.sync.write(image));
  console.log(id,'contact');
 }
}
