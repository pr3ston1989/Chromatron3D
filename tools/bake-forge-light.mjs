// R: projected key depth. G: ground shelter. B: thermal irradiance.
// A: energy-weighted source height, so hot metal below a deck lights its
// underside instead of leaving a bright patch on the roof above it.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Vector3} from 'three';
import {sceneDepth,size,scale,height,blur} from './scenery-depth.mjs';

const sources=new Map(Object.entries({
 'Forge channel lava':.74,'Spillway molten glass':1.26,'Cooling lava seams':.64,'Tapping race':.68,
 'Foundry flowing metal':1.08,'Furnace refractory throat':1.35,'Billet incandescence':1.25,
 'Runout iron':.89,'Slag seam embers':.79,'Caldera exposed melt':.86,'Ladle pouring stream':1.52
}));
const energy=new Float32Array(size*size),moment=new Float32Array(size*size);
const ab=new Vector3(),ac=new Vector3();
const {solar,obscurance}=await sceneDepth('forge',[-8,16,12],(name,a,b,c)=>{
 const power=sources.get(name);
 if(!power)return;
 ab.subVectors(b,a);ab.y*=scale;
 ac.subVectors(c,a);ac.y*=scale;
 const count=Math.ceil(Math.max(ab.length(),ac.length())/6);
 const weight=power*ab.cross(ac).length()/(count*(count+1)*scale*scale);
 // Stratified sampling includes long narrow ribbons and vertical pours.
 for(let i=0;i<count;i++)for(let j=0;j<count-i;j++){
  const u=(i+1/3)/count,v=(j+1/3)/count,w=1-u-v;
  const x=Math.round(w*a.x+u*b.x+v*c.x),z=Math.round(w*a.z+u*b.z+v*c.z);
  if(x<0||x>=size||z<0||z>=size)continue;
  const k=z*size+x;
  energy[k]+=weight;
  moment[k]+=weight*(w*a.y+u*b.y+v*c.y);
 }
});

function scatter(data){
 const near=blur(data,10),far=blur(data,38);
 return near.map((value,i)=>value+.72*far[i]);
}
const glow=scatter(energy),altitude=scatter(moment);
const png=new PNG({width:size,height:size});
for(let i=0;i<solar.length;i++){
 png.data.set([height(solar[i]),Math.round(255*obscurance[i]),Math.round(255*(1-Math.exp(-188*glow[i]))),
               glow[i]>1e-8?height(altitude[i]/glow[i]):height(-16)],4*i);
}
writeFileSync(new URL('../assets/materials/forge-light.png',import.meta.url),PNG.sync.write(png));
