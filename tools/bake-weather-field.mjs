// A tileable, linear data texture shared by all scenery shaders.
// R: cloud density. G: warped cell margins. B: granulation.
import {PNG} from 'pngjs';
import {writeFileSync} from 'node:fs';

const size=512,field=new PNG({width:size,height:size});
const mix=(a,b,t)=>a+(b-a)*t;
const curve=t=>t*t*(3-2*t);
const clamp=t=>Math.max(0,Math.min(1,t));
function lattice(x,y,n,seed){
 let h=Math.imul((x%n+n)%n,198491317)^Math.imul((y%n+n)%n,6542989)^Math.imul(seed,15731);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}

function noise(u,v,n,seed){
 const x=Math.floor(u*n),y=Math.floor(v*n),a=curve(u*n-x),b=curve(v*n-y);
 return mix(mix(lattice(x,y,n,seed),lattice(x+1,y,n,seed),a),
            mix(lattice(x,y+1,n,seed),lattice(x+1,y+1,n,seed),a),b);
}

function joint(u,v){
 let closest=10,second=10;
 const n=11;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const x=Math.floor(u*n)+i,y=Math.floor(v*n)+j;
  const dx=x+.16+.68*lattice(x,y,n,25)-u*n;
  const dy=y+.16+.68*lattice(x,y,n,50)-v*n;
  const d=dx*dx+dy*dy;
  if(d<closest){second=closest;closest=d}
  else if(d<second)second=d;
 }
 return clamp(1.7*(Math.sqrt(second)-Math.sqrt(closest)));
}

for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=(x+.5)/size,v=(y+.5)/size;
 const a=u+.062*noise(u,v,4,43)+.008*noise(u,v,24,46);
 const b=v+.058*noise(u,v,4,41)+.008*noise(u,v,24,47);
 let cloud=0;
 for(let k=0;k<6;k++)cloud+=noise(a,b,5<<k,3+k)*(.45*.56**k);
 const fleck=.47*noise(a,b,19,21)+.29*noise(a,b,41,83)+.15*noise(a,b,124,201)+.09*lattice(x,y,size,103);
 const i=4*(y*size+x);
 field.data[i]=Math.round(255*clamp((cloud-.50)*1.7+.5));
 field.data[i+1]=Math.round(255*joint(a,b));
 field.data[i+2]=Math.round(255*clamp((fleck-.5)*1.54+.5));
 field.data[i+3]=255;
}
writeFileSync(new URL('../assets/materials/weather-field.png',import.meta.url),PNG.sync.write(field));
