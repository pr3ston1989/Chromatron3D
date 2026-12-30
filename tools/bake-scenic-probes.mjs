// A 512² top-down colour and depth field for short reflections on static scenery.
// RGB stores square-root radiance, alpha stores height in eighths of a metre.
import {PNG} from 'pngjs';
import {writeFileSync} from 'node:fs';
import {sceneDepth,size,height,scale,blur} from './scenery-depth.mjs';

import {COURTS} from '../src/heritage-courts.js';

const keys={
 ...Object.fromEntries(COURTS.map(c=>[c.id,c.rig.sun])),
 heliostat:[9,12,-8],frost:[-8,16,12],grotto:[-15,11,-9],
 forge:[-8,16,12],sanctuary:[1.04,1,.48],abyss:[-.48,1,-.28]
};
const args=process.argv.slice(2);
// The terrain is identical in both light rigs. Keep contact shadows and
// the tidal line independent of sun direction. Height rejects overhangs.
function bakeTerrain(region,top,obscurance){
 const land=blur(top.map(h=>h> -6.68?1:0),6);
 const broad=blur(obscurance,3);
 const field=new PNG({width:size/2,height:size/2});
 for(let z=0;z<size;z+=2)for(let x=0;x<size;x+=2){
  const i=z*size+x,p=z*size+2*x;
  const mean=a=>(a[i]+a[i+1]+a[i+size]+a[i+size+1])*.25;
  field.data[p]=height(mean(top));
  field.data[p+1]=Math.round(255*Math.min(1,1.42*mean(obscurance)+.63*mean(broad)));
  field.data[p+2]=Math.round(255*Math.min(1,mean(land)));
  field.data[p+3]=255;
 }
 writeFileSync(new URL('../assets/materials/'+region+'-terrain.png',import.meta.url),PNG.sync.write(field));
}
for(const world of args.length?args:Object.keys(keys)){
 const key=keys[world],surface=new Array(size*size);
 const {top,solar,obscurance}=await sceneDepth(world,key,null,(i,m)=>{surface[i]=m});
 const court=COURTS.find(c=>c.id===world);
 if(court&&!court.dusk)bakeTerrain(court.region,top,obscurance);
 const image=new PNG({width:size/2,height:size/2});
 for(let z=0;z<size;z+=2)for(let x=0;x<size;x+=2){
  const k=z*size+x;
  let i=k;
  for(const j of [k+1,k+size,k+size+1])if(top[j]>top[i])i=j;
  const m=surface[i];
  if(!m)continue;
  const sx=Math.round(i%size-key[0]/key[1]*scale*(top[i]+8));
  const sz=Math.round(Math.floor(i/size)-key[2]/key[1]*scale*(top[i]+8));
  const shadow=sx>=0&&sx<size&&sz>=0&&sz<size&&solar[sz*size+sx]>top[i]+.44;
  const power=(shadow?.37:.97)*(1-.39*obscurance[i]);
  const offset=z*size+2*x;
  for(const [channel,axis] of ['r','g','b'].entries()){
   const light=m.color[axis]*power+m.emissive[axis]*m.emissiveIntensity;
   image.data[offset+channel]=Math.round(255*Math.sqrt(Math.min(1,light*.5)));
  }
  image.data[offset+3]=height(top[i]);
 }
 writeFileSync(new URL('../assets/materials/'+world+'-probe.png',import.meta.url),PNG.sync.write(image));
 console.log(world);
}
