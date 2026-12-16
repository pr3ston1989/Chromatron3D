// Run with node tools/bake-garden-light.mjs after changing the static terraces.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {size,sceneDepth,height} from './scenery-depth.mjs';

const {solar,top,obscurance}=await sceneDepth('heliostat',[9,12,-8]);
const png=new PNG({width:size,height:size});
for(let i=0;i<top.length;i++){
 png.data.set([height(solar[i]),height(top[i]),Math.round(255*obscurance[i]),255],4*i);
}
writeFileSync(new URL('../assets/materials/garden-light.png',import.meta.url),PNG.sync.write(png,{colorType:2}));
