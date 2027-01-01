// Bake skylight and indirect light from the actual stationary window, fire,
// lantern and sign triangles. Each half-metre column has 24 floors, 75 cm
// apart. All 24 slices fit one texture shared by both times of day.
import {readFileSync,writeFileSync} from 'node:fs';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PNG} from 'pngjs';
import {COURTS} from '../src/heritage-courts.js';

const width=128,floor=width*width,levels=24,total=floor*levels;
const loader=new GLTFLoader();
const field=()=>new Float32Array(total);
const clamp=x=>Math.min(1,Math.max(0,x));

async function survey(world){
 const solid=field(),lamps=[field(),field(),field()];
 const ab=new Vector3(),ac=new Vector3(),cross=new Vector3();
 const points=[new Vector3(),new Vector3(),new Vector3()];
 const skyline=['ridge-','hall-'].map(prefix=>[prefix+world.region,world.models[0][1]]);
 for(const [name,anchor] of [...world.models,...skyline]){
  const raw=readFileSync(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(new Uint8Array(raw).buffer,'');
  scene.position.fromArray(anchor);
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{
   if(!node.isMesh)return;
   const mat=node.material;
   // No ghosts of passing trains, moving displays or rotating machinery.
   if(/^(Moving |Train|Water$|Surf$|Runoff$|(Wing|Rib|Flywheel|Axle) )/.test(mat.name))return;
   const base={Light:1,Sign:1.3,Windows:.67,Fire:1.9,Pollen:.6,'Azure ice':.42}[mat.name]??0;
   const landmark=mat.name==='Landmark';
   const cover=/^(Foliage|Sprays|Petals|Flowers|Leaves|Moss)$/.test(mat.name)?.31:1;
   const rgb=mat.emissive.toArray();
   const {attributes:{position,color,uv1,uv2,_axis},index}=node.geometry;
   const weights=[0,0,0];
   for(let i=0;i<index.count;i+=3){
    if(_axis&&uv2.getX(index.getX(i))!==0)continue;
    // Landmark emissive power is constant across each face. Its linear
    // colour already lives in COLOR_0, independent of the PBR material.
    const power=landmark?uv1.getX(index.getX(i)):base;
    for(let j=0;j<3;j++)points[j].fromBufferAttribute(position,index.getX(i+j)).applyMatrix4(node.matrixWorld);
    const [a,b,c]=points;
    ab.subVectors(b,a);ac.subVectors(c,a);
    const steps=Math.ceil(4*Math.max(ab.length(),ac.length()));
    if(!steps)continue;
    // Area weighting prevents tiny details or a different triangulation
    // of a window producing a brighter source.
    const area=cross.crossVectors(ab,ac).length()/(steps*(steps+1));
    if(power)for(let k=0;k<3;k++){
     let tint=1;
     if((landmark||mat.name==='Windows')&&color){
      tint=0;
      for(let j=0;j<3;j++)tint+=color.getComponent(index.getX(i+j),k)/3;
     }
     weights[k]=power*area*(landmark?1:rgb[k])*tint;
    }
    for(let u=0;u<steps;u++)for(let v=0;v<steps-u;v++){
     const x=(u+1/3)/steps,y=(v+1/3)/steps;
     const col=Math.floor((a.x+ab.x*x+ac.x*y)*2+64);
     const row=Math.floor((a.z+ab.z*x+ac.z*y)*2+64);
     const h=Math.floor((a.y+ab.y*x+ac.y*y+8)/.75);
     if(col<0||row<0||col>=width||row>=width||h<0||h>=levels)continue;
     const p=col+row*width+h*floor;
     solid[p]+=area*cover;
     if(power)for(let k=0;k<3;k++)lamps[k][p]+=weights[k];
    }
   }
  });
 }
 // Sky propagates downwards, with a wider penumbra per storey. Leave the
 // exterior of the survey open and attenuate successive translucent layers.
 const shade=solid.map(s=>1-Math.exp(-4*s));
 const sky=field().fill(1);
 for(let h=levels-2;h>=0;h--)for(let y=2;y<width-2;y++)for(let x=2;x<width-2;x++){
  const i=h*floor+width*y+x,j=i+floor;
  const incoming=.31*sky[j]+.1725*(sky[j-2]+sky[j+2]+sky[j-2*width]+sky[j+2*width]);
  sky[i]=(.062+.938*incoming)*(1-.91*shade[j]);
 }
 // Diffuse the linear emitter energy through air. Solids attenuate the
 // incoming light, but still contribute their own emission to neighbours.
 function scatter(source){
  let a=source.slice(),b=field();
  for(let pass=0;pass<15;pass++){
   for(let h=0;h<levels;h++)for(let row=1;row<width-1;row++){
    const end=h*floor+(row+1)*width-1;
    for(let i=end-width+2;i<end;i++){
     const vertical=(h?a[i-floor]:0)+(h<levels-1?a[i+floor]:0);
     const nearby=.2*(a[i-1]+a[i+1]+a[i-width]+a[i+width])+.1*vertical;
     b[i]=source[i]+.956*nearby*(1-.76*shade[i]);
    }
   }
   [a,b]=[b,a];
  }
  return a;
 }
 const bounce=lamps.map(scatter);
 const png=new PNG({width:width*6,height:width*4});
 for(let h=0;h<levels;h++)for(let p=0;p<floor;p++){
  const i=h*floor+p;
  const at=4*((h%6)*width+p%width+png.width*(width*Math.floor(h/6)+Math.floor(p/width)));
  for(let k=0;k<3;k++)png.data[at+k]=Math.round(255*Math.sqrt(1-Math.exp(-3.7*bounce[k][i])));
  png.data[at+3]=Math.round(64+191*clamp(sky[i]));
 }
 const bytes=PNG.sync.write(png);
 writeFileSync(new URL('../assets/materials/'+world.region+'-radiance.png',import.meta.url),bytes);
 console.log(world.region,bytes.length,'bytes',solid.filter(x=>x>0).length,'occupied cells');
}

for(const world of COURTS)if(!world.dusk)await survey(world);
