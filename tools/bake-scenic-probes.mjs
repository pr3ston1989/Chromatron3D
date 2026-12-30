// A 512² top-down colour and depth field for short reflections on static scenery.
// RGB stores square-root radiance, alpha stores height in eighths of a metre.
import {PNG} from 'pngjs';
import {writeFileSync} from 'node:fs';
import {sceneDepth,size,height,scale} from './scenery-depth.mjs';

import {COURTS} from '../src/heritage-courts.js';

const keys={
 ...Object.fromEntries(COURTS.map(c=>[c.id,c.rig.sun])),
 heliostat:[9,12,-8],frost:[-8,16,12],grotto:[-15,11,-9],
 forge:[-8,16,12],sanctuary:[1.04,1,.48],abyss:[-.48,1,-.28]
};
const args=process.argv.slice(2);
for(const world of args.length?args:Object.keys(keys)){
 const key=keys[world],surface=new Array(size*size);
 const {top,solar,obscurance}=await sceneDepth(world,key,null,(i,m)=>{surface[i]=m});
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
