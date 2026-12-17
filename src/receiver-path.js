import {receiverInputs,channels,colorName} from './analysis.js';
import {cellAddress} from './hint-controls.js';
import {COLORS} from './optics.js';
import {t} from './i18n.js';

// Fixed-size, non-interactive overlays. The dark edge preserves contrast on
// both snow and lava. Point along the incoming ray even in a rotated view.
export function createPathMarkers(THREE,parent,vec){
 const root=new THREE.Group(),line=new THREE.Group();
 parent.add(root);
 root.add(line);
 root.visible=false;
 function ink(color){
  return new THREE.MeshBasicMaterial({color,transparent:true,opacity:.96,
   depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
 }
 const dark=ink(0x0b1630),light=ink(0xffde90);
 function ring(inner,outer,material,order){
  const mesh=new THREE.Mesh(new THREE.RingGeometry(inner,outer,48),material);
  mesh.rotation.x=-Math.PI/2;
  mesh.renderOrder=order;
  root.add(mesh);
  return mesh;
 }
 const rim=ring(.47,.63,dark,21),focus=ring(.51,.59,light,22);
 const shape=new THREE.Shape();
 shape.moveTo(-.15,.25);
 shape.lineTo(.14,0);
 shape.lineTo(-.15,-.25);
 shape.lineTo(-.15,-.105);
 shape.lineTo(-.028,0);
 shape.lineTo(-.15,.105);
 shape.closePath();
 const chevron=new THREE.ShapeGeometry(shape);
 const arrows=[dark,light].map((material,i)=>{
  const mesh=new THREE.InstancedMesh(chevron,material,7);
  mesh.renderOrder=21+i;
  mesh.frustumCulled=false;
  line.add(mesh);
  return mesh;
 });
 const stamp=new THREE.Object3D();
 stamp.rotation.x=-Math.PI/2;
 return function mark(target,source){
  root.visible=!!target;
  if(!target)return;
  rim.position.copy(vec(target.x,target.y,.085));
  focus.position.copy(rim.position);
  line.visible=!!source;
  if(!source)return;
  const start=vec(source.x,source.y,.78),end=vec(target.x,target.y,.78);
  const length=start.distanceTo(end);
  line.position.copy(start);
  line.rotation.y=-Math.atan2(end.z-start.z,end.x-start.x);
  const count=Math.max(1,Math.min(7,Math.round(length/2.5)));
  for(const [j,mesh] of arrows.entries()){
   mesh.count=count;
   stamp.scale.setScalar(j===0?1.38:1);
   for(let i=0;i<count;i++){
    stamp.position.x=.5+(length-1)*(i+.5)/count;
    stamp.updateMatrix();
    mesh.setMatrixAt(i,stamp.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
}

export function createReceiverPath(THREE,parent,vec,nextReceiver){
 const mark=createPathMarkers(THREE,parent,vec);
 const row=document.createElement('div'),detail=document.createElement('div');
 const mask=document.createElement('strong'),source=document.createElement('span');
 const next=document.createElement('button');
 row.id='receiver-path';
 row.hidden=true;
 next.type='button';
 next.id='receiver-path-next';
 detail.setAttribute('aria-live','polite');
 detail.setAttribute('aria-atomic','true');
 detail.append(mask,source);
 row.append(detail,next);
 nextReceiver.before(row);

 let target=null,rays=[],index=0,lang;
 function render(){
  const ray=rays[index];
  mark(target,ray?.source);
  row.hidden=!ray;
  if(!ray)return;
  const en=lang==='en',part=ray.source;
  const name=t(lang,'type'+part.type[0].toUpperCase()+part.type.slice(1));
  mask.style.setProperty('--beam',COLORS[ray.color]);
  const sequence=ray.changes?.map(color=>channels(color).join('')).join(' → ');
  const labelColor=sequence?(sequence.length>15?channels(ray.changes[0]).join('')+' → … → '+channels(ray.color).join(''):sequence):
   channels(ray.color).join(' + ');
  mask.textContent=(en?'Beam ':'Wiązka ')+labelColor;
  mask.title=sequence||colorName(ray.color,lang);
  mask.setAttribute('aria-label',(en?'Beam ':'Wiązka ')+(ray.changes??[ray.color]).map(c=>colorName(c,lang)).join(' → '));
  source.textContent=name+' ('+cellAddress(part)+')';
  next.hidden=rays.length<2;
  next.textContent=(index+1)+'/'+rays.length+' ›';
  const label=en?'Next incoming beam':'Następna wiązka';
  next.title=label;
  next.setAttribute('aria-label',label+' · '+(index+1)+' / '+rays.length);
 }
 next.onclick=()=>{
  if(rays.length<2)return;
  index=(index+1)%rays.length;
  render();
 };
 let lastResult;
 return function show(part,pieces,result,language){
  if(target!==part||lastResult!==result){
   target=part;
   lastResult=result;
   rays=part?receiverInputs(pieces,result,part):[];
   index=0;
  }
  lang=language;
  render();
 };
}
