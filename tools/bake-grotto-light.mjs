// Project the real GLB facets into a pair of diffuse light fields. The two
// blur scales describe light close to a seam and a broader pool of colour.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Vector3} from 'three';
import {sceneDepth,size,scale,height} from './scenery-depth.mjs';

const field=()=>new Float32Array(size*size);
const violet=field(),aqua=field();
const ab=new Vector3(),ac=new Vector3();
const {solar,obscurance}=await sceneDepth('grotto',[-15,11,-9],(name,a,b,c)=>{
 const gem=/Amethyst growth faces|Amethyst fracture highlights|Zoned iris quartz|Clear lilac termination/.test(name);
 const blue=/Glacial quartz|Water clear termination|Drip basin surface|Calcite cascade|Grotto falling water|Luminous cave pearls/.test(name);
 if(!gem&&!blue)return;
 const x=Math.round((a.x+b.x+c.x)/3),z=Math.round((a.z+b.z+c.z)/3);
 if(x<0||x>=size||z<0||z>=size)return;
 ab.subVectors(b,a);ab.y*=scale;
 ac.subVectors(c,a);ac.y*=scale;
 const area=.5*ab.cross(ac).length()/(scale*scale);
 const target=gem?violet:aqua;
 target[z*size+x]+=area;
});

function blur(input,radius){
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
 const temp=field(),out=field();
 for(let i=0;i<3;i++){rowPass(i?out:input,temp);rowPass(temp,out)}
 return out;
}

function radiance(input,strength){
 const near=blur(input,15),far=blur(input,46);
 return near.map((value,i)=>255*(1-Math.exp(-strength*(value+far[i]*3))));
}

const purple=radiance(violet,165),cyan=radiance(aqua,375);
const png=new PNG({width:size,height:size});
for(let i=0;i<solar.length;i++){
 png.data.set([height(solar[i]),Math.round(purple[i]),Math.round(cyan[i]),
               Math.round(255-190*obscurance[i])],4*i);
}
writeFileSync(new URL('../assets/materials/grotto-light.png',import.meta.url),PNG.sync.write(png));
