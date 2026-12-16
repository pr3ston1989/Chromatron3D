// Linear RGBA. Key depth, shelter, sand ridges and a seamless caustic tile.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {sceneDepth,size,height,blur} from './scenery-depth.mjs';

const {solar,obscurance}=await sceneDepth('abyss',[-.48,1,-.28]);
const png=new PNG({width:size,height:size});
// Forward-project light through a periodic water surface. The two components
// of the surface gradient steer the incident rays. Where rays converge the
// footprint becomes smaller and the irradiance increases.
const power=new Float32Array(size*size);
const waves=[[4,2,.021,1],[2,-5,.018,2],[6,-1,.012,4],[1,8,.009,3],
             [7,5,.008,5],[-8,4,.006,.42],[12,-5,.0031,2.1],[-3,14,.0024,4.4]];
const w=2*Math.PI;
for(let j=0;j<size*2;j++)for(let i=0;i<size*2;i++){
 const u=i/(size*2),v=j/(size*2);
 let x=u,z=v;
 for(const [a,b,amplitude,phase] of waves){
  const slope=Math.cos(w*(u*a+v*b)+phase)*amplitude*.26;
  x+=slope*a;z+=slope*b;
 }
 const col=Math.floor((x+1)*size)%size,row=Math.floor((z+1)*size)%size;
 power[row*size+col]+=.25;
}
const rays=blur(power,3);
for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const k=j*size+i,x=96*((i+.5)/size-.5),z=96*((j+.5)/size-.5);
 const current=z+.31*x+.53*Math.sin(.53*x+.26*z)+.27*Math.cos(1.14*x-.22*z);
 const phase=5.9*current+.76*Math.sin(.84*current+.4*x)+.7*Math.sin(1.03*z-.23*x);
 const crest=Math.sin(phase+.54*Math.sin(phase));
 const ridge=.5+.38*crest+.12*Math.cos(phase*2);
 png.data.set([height(solar[k]),Math.round(255*obscurance[k]),Math.round(63*ridge)*4,
               Math.round(63*(1-Math.exp(-.50*Math.max(0,rays[k]-.72))))*4],4*k);
}
writeFileSync(new URL('../assets/materials/abyss-light.png',import.meta.url),PNG.sync.write(png));
