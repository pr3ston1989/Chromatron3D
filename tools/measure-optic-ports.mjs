// Bake the actual surface reached from each of the eight compass directions.
// Runtime only looks up a distance, even while the player spins a device.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';
import {DX,DY} from '../src/optics.js';

export async function measurePorts(){
 const entries={},loader=new GLTFLoader();
 for(const type of [...CLASSIC_TYPE_NAMES,'spectralSwitch']){
  // Sources, receivers and wall impacts have dedicated light effects.
  if(['empty','occupiedSquare','laser','target','wall'].includes(type))continue;
  const bytes=await readFile(new URL('../assets/models/optical-bench/'+type+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  scene.updateMatrixWorld(true);
  entries[type]=DX.map((dx,i)=>{
   const dir=new Vector3(dx,0,DY[i]).normalize();
   const start=new Vector3(0,.78,0).add(dir);
   const hit=new Raycaster(start,dir.negate(),0,1).intersectObject(scene,true)[0];
   return hit?Math.round((1-hit.distance)*1000)/1000:null;
  });
 }
 return entries;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const entries=await measurePorts();
 const lines=Object.entries(entries).map(([name,ports])=>'  "'+name+'": '+JSON.stringify(ports));
 await writeFile(new URL('../src/optic-ports.json',import.meta.url),'{\n'+lines.join(',\n')+'\n}\n');
}
