// Linear RGBA. Evening shadow depth, ground shelter, lantern spill and path wear.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {sceneDepth,size,height,blur} from './scenery-depth.mjs';

const paths=new Float32Array(size*size).fill(-40);
const lamps=new Float32Array(size*size).fill(-40);
const paving=new Set(['Worn processional paving','Processional limestone','Worn porphyry',
 'Pale tesserae','Court screenings','Approach worn slate','Ochre limestone seats']);
const {solar,obscurance}=await sceneDepth('sanctuary',[1.04,1,.48],(name,a,b,c,raster)=>{
 if(paving.has(name))raster(paths,a,b,c);
 if(name==='Sanctuary lantern glass'||name==='Clepsydra moonstone')raster(lamps,a,b,c);
});
// Dilation by diffusion follows the cut stones even around the stair turns.
const footfall=paths.map(y=>Number(y> -40)),lit=lamps.map(y=>Number(y> -40));
const near=blur(footfall,6),verge=blur(footfall,17);
const halo=blur(lit,9),bounce=blur(lit,21);
const image=new PNG({width:size,height:size});
for(let k=0;k<solar.length;k++){
 const spill=1-Math.exp(-19*halo[k]-21*bounce[k]);
 const wear=Math.min(1,1.02*near[k]+.72*verge[k]);
 image.data.set([height(solar[k]),Math.round(255*obscurance[k]),Math.round(255*spill),Math.round(255*wear)],4*k);
}
writeFileSync(new URL('../assets/materials/sanctuary-light.png',import.meta.url),PNG.sync.write(image));
