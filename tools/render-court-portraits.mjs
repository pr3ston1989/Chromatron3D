// Bake transparent tray art from the in-game models. Playwright serves only the
// local ES modules and GLBs via route interception. No server or network needed.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';

const files=new Map();
for(const level of [...MASTER_LEVELS,...PARADOX_LEVELS,...COUPLED_LEVELS]){
 for(const {index} of level.solution){
  const [type,,,,mask]=level.pieces[index];
  files.set(type==='filter'?type+'-'+mask:type,[type,mask]);
 }
}
const dir=new URL('../assets/models/workshops/portraits/',import.meta.url);
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMATRON_CHROME_PATH});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',route=>{
  const {pathname,origin}=new URL(route.request().url());
  if(origin!=='http://studio.invalid')return route.abort();
  if(pathname==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html>
   <script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js",
    "three/addons/":"/node_modules/three/examples/jsm/"}}</script>`});
  if(!/^\/(src|node_modules\/three|assets\/models)\/[A-Za-z0-9._/-]+\.(js|glb)$/.test(pathname))return route.abort();
  return route.fulfill({path:fileURLToPath(new URL('..'+pathname,import.meta.url))});
 });
 await page.goto('http://studio.invalid/');
 const portraits=await page.evaluate(async entries=>{
  const T=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {createOpticModelLoader}=await import('/src/optic-model-loader.js');
  const {COLORS}=await import('/src/optics.js');
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(512,512);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
  function light(x,y,z,color,strength){
   const lamp=new T.DirectionalLight(color,strength);
   lamp.position.set(x,y,z);
   scene.add(lamp);
  }
  scene.add(new T.HemisphereLight(0xe5f2ff,0x8294aa,1.52));
  light(-4,3.8,1,0xffeddb,1.98);
  light(1,2,-4,0xbedfff,2.8);
  light(-2,1,-4,0xbfe9ff,1.4);
  const buffer=[],reader=new GLTFLoader();
  const loader={
   load:(url,ok)=>buffer.push(reader.loadAsync(url).then(ok)),
   loadAsync:url=>{const job=reader.loadAsync(url);buffer.push(job);return job}
  };
  const urls=Object.fromEntries(entries.map(([, [name]])=>[name,'/assets/models/precision/'+name+'.glb']));
  const optics=createOpticModelLoader(T,{loader,modelUrls:urls,detailUrls:urls});
  optics.setPrecision(true);
  const tile=document.createElement('canvas'),out=tile.getContext('2d');
  tile.width=tile.height=160;
  out.imageSmoothingQuality='high';
  const images={};
  for(const deck of ["japan","greece","rome","nordic","cyber","steam","springs","ink"]){
   for(const [, [type]] of entries)optics.load(type,deck);
   await Promise.all(buffer);
   for(const [name,[type,mask]] of entries){
    const piece=optics.cloneOptic(type,new T.Color(COLORS[type==='filter'?mask:6]),{deck});
    if(piece?.userData.court!==deck)throw new Error('Missing '+name+' '+deck);
    scene.add(piece);
    const center=new T.Box3().setFromObject(piece).getCenter(new T.Vector3());
    camera.position.copy(center).add(new T.Vector3(-3.9,3.62,2.85));
    camera.lookAt(center);camera.updateMatrixWorld();
    const box=new T.Box3();
    piece.traverse(node=>{
     if(!node.isMesh)return;
     const p=node.geometry.attributes.position,point=new T.Vector3();
     for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      box.expandByPoint(point);
     }
    });
    const half=.535*Math.max(box.max.x-box.min.x,box.max.y-box.min.y);
    const mid=box.getCenter(new T.Vector3());
    camera.left=mid.x-half;camera.right=mid.x+half;
    camera.top=mid.y+half;camera.bottom=mid.y-half;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    out.clearRect(0,0,160,160);
    out.drawImage(renderer.domElement,0,0,160,160);
    images[deck+'-'+name]=tile.toDataURL('image/webp',.94).split(',')[1];
    scene.remove(piece);
   }
  }
  renderer.dispose();
  return images;
 },[...files]);
 if(errors.length)throw Error(errors[0]);
 for(const [name,bytes] of Object.entries(portraits)){
  await writeFile(new URL(name+'.webp',dir),Buffer.from(bytes,'base64'));
 }
 console.log('Rendered',Object.keys(portraits).length,'equipment portraits');
}finally{await browser.close()}
