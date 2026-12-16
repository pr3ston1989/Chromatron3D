// One linear sheet. R: key-light depth, G: shelter, B: fissure, A: scoured ice.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {sceneDepth,size,scale,height} from './scenery-depth.mjs';

const {solar,obscurance}=await sceneDepth('frost',[-8,16,12]);
const crack=new Float32Array(size*size),bare=new Float32Array(size*size);
let seed=118;
function random(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return seed/4294967296;
}

// Draw a frost halo and a variable-width break in one pass. Each branch
// inherits its origin from the centreline of the parent fracture.
function fracture(x,z,angle,length,width,branch=true){
 const steps=Math.ceil(length/.64);
 for(let i=0;i<steps;i++){
  const t=(i+.5)/steps;
  const a=angle+.73*(random()-.5)+.22*Math.sin(10*t);
  const dx=length*Math.cos(a)/steps,dz=length*Math.sin(a)/steps;
  const r=width*Math.sin(Math.PI*t)**.66;
  if(branch&&random()<.17)
   fracture(x,z,a+(random()<.5?-1:1)*.92,1+random()*3.5,r*.45,false);
  const reach=scale*(r*7+1),cx=x*scale+(size-1)/2,cz=z*scale+(size-1)/2;
  for(let v=Math.ceil(cz-reach);v<=cz+reach;v++)for(let u=Math.ceil(cx-reach);u<=cx+reach;u++){
   if(u<0||v<0||u>=size||v>=size)continue;
   const px=(u-cx)/scale,pz=(v-cz)/scale;
   const s=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
   const d=Math.hypot(px-s*dx,pz-s*dz),idx=v*size+u;
   crack[idx]=Math.max(crack[idx],Math.max(0,1-d/(r+.045))*Math.min(1,r*15));
   bare[idx]=Math.max(bare[idx],Math.max(0,1-d/(7*r+.22))*Math.min(1,r*8));
  }
  x+=dx;z+=dz;
 }
}

// Stress fans below the calving front and on both sides of the bore site.
for(const seam of [[-30,4,.72,17,.29],[-29,11,.77,12,.18],[-18,4,1.06,9,.16],
 [-12,19,.43,17,.31],[-8,24,.51,19,.25],[2,15,.36,9,.14],[11,12,.12,12,.13],
 [13,9,.02,15,.22],[25,-18,1.21,17,.27],[29,-17,1.18,13,.17],
 [-4,-20,.91,9,.17],[1,-23,.85,11,.25],[-23,-6,-2.16,12,.23]])fracture(...seam);

const png=new PNG({width:size,height:size});
for(let i=0;i<solar.length;i++){
 png.data.set([height(solar[i]),Math.round(255*obscurance[i]),Math.round(255*crack[i]),
               Math.round(255*bare[i])],4*i);
}
writeFileSync(new URL('../assets/materials/frost-light.png',import.meta.url),PNG.sync.write(png));
