// Run with node tools/bake-garden-light.mjs after changing the static terraces.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {size,sceneDepth,height,blur} from './scenery-depth.mjs';

// Worn sand follows the actual stones, including the turns at the mill.
const walk=new Float32Array(size*size).fill(-40);
const {solar,top,obscurance}=await sceneDepth('heliostat',[9,12,-8],(name,a,b,c,raster)=>{
 if(name==='Mill path limestone')raster(walk,a,b,c);
});
const verge=blur(walk.map(y=>Number(y> -40)),7);
const png=new PNG({width:size,height:size});
for(let i=0;i<top.length;i++){
 // Opaque outside the walk so image decoders keep the packed depths.
 png.data.set([height(solar[i]),height(top[i]),Math.round(255*obscurance[i]),255-Math.round(96*verge[i])],4*i);
}
writeFileSync(new URL('../assets/materials/garden-light.png',import.meta.url),PNG.sync.write(png));
