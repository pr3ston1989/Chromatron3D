import {receiverInputs,channels,colorName} from './analysis.js';
import {cellAddress} from './hint-controls.js';
import {COLORS} from './optics.js';
import {t} from './i18n.js';

// Fixed-size, non-interactive overlays. The dark edge preserves contrast on
// both snow and lava. Point along the incoming ray even in a rotated view.
export function createPathMarkers(THREE,parent,vec,raised=false){
 const root=new THREE.Group(),line=new THREE.Group();
 parent.add(root);
 root.add(line);
 root.visible=false;
 function ink(color){
  return new THREE.MeshBasicMaterial({color,transparent:true,opacity:.96,
   depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
 }
 const dark=ink(0x0b1630),light=ink(0xffde90);
 // One reusable pair of reticles. The four short outer arcs remain legible
 // in overhead mode without painting a solid disc over the crystal.
 const plate=new THREE.PlaneGeometry(1.42,1.42);
 function reticle(source){
  const material=new THREE.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tint:{value:new THREE.Color(0x82eaff)},source:{value:source},raised:{value:raised}},
   vertexShader:`
    uniform bool raised;
    varying vec2 point;
    void main(){
     point=uv*2.-1.;
     vec4 eye=modelViewMatrix*vec4(position,1.);
     // Frame the visible glass instead of the floor behind the socket.
     // A camera-facing reticle also survives a shallow viewing angle.
     if(raised)eye=modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.);
     gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`
    uniform bool source;
    uniform vec3 tint;
    varying vec2 point;
    void main(){
     float r=length(point);
     float aa=clamp(.65*fwidth(r),.014,.09);
     float axis=min(abs(point.x),abs(point.y));
     float sector=1.-smoothstep(.20-aa,.20+aa,axis);
     float d=abs(r-.795);
     float rim=1.-smoothstep(.108-aa,.108+aa,d);
     float core=1.-smoothstep(.052-aa,.052+aa,d);
     float tick=sector*(1.-smoothstep(.068-aa,.068+aa,abs(r-.926)));
     float coverage=source?sector:1.;
     float haze=exp(-19.*d)*.5;
     vec3 col=mix(vec3(.003,.009,.027),tint,core);
     gl_FragColor=vec4(mix(col,vec3(1.),tick),max(tick,coverage*max(rim*.97,haze)));
     #include <colorspace_fragment>
    }`
  });
  const mesh=new THREE.Mesh(plate,material);
  mesh.rotation.x=-Math.PI/2;
  mesh.renderOrder=source?20:21;
  root.add(mesh);
  return mesh;
 }
 const origin=reticle(true),focus=reticle(false);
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
 return function mark(target,source,matched,atSource=false){
  root.visible=!!target;
  if(!target)return;
  focus.position.copy(vec(target.x,target.y,raised?.82:.085));
  focus.material.uniforms.tint.value.setHex(target.type!=='target'?0x93dfff:matched?0x5effc3:0xffc457);
  origin.visible=!!source;
  line.visible=!!source;
  focus.material.uniforms.source.value=atSource;
  if(!source)return;
  origin.material.uniforms.source.value=!atSource;
  origin.scale.setScalar(atSource?1.18:1);
  origin.position.copy(vec(source.x,source.y,raised?.78:.085));
  const start=vec(source.x,source.y,.78),end=vec(target.x,target.y,.78);
  const length=start.distanceTo(end);
  line.position.copy(start);
  line.rotation.y=-Math.atan2(end.z-start.z,end.x-start.x);
  const count=Math.max(1,Math.min(7,Math.round(length/2.5)));
  for(const [j,mesh] of arrows.entries()){
   mesh.count=count;
   stamp.scale.setScalar((j===0?1.45:1)*(raised&&length>1.8?1.29:1));
   for(let i=0;i<count;i++){
    stamp.position.x=.5+(length-1)*(i+.5)/count;
    stamp.updateMatrix();
    mesh.setMatrixAt(i,stamp.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
}

export function createReceiverPath(THREE,parent,vec,navigation,reveal,inspect){
 const mark=createPathMarkers(THREE,parent,vec,true);
 const row=document.createElement('div'),detail=document.createElement('button');
 const desktop=matchMedia('(min-width:961px) and (orientation:landscape)');
 detail.id='receiver-locate';
 detail.type='button';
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
 const steps=document.createElement('div'),count=document.createElement('output');
 const back=document.createElement('button'),upstream=document.createElement('button');
 steps.id='receiver-legs';
 steps.hidden=true;
 back.id='leg-downstream';
 upstream.id='leg-upstream';
 back.type=upstream.type='button';
 back.textContent='‹';
 upstream.textContent='›';
 steps.append(back,count,upstream);
 navigation.before(row,steps);

 let target=null,rays=[],index=0,lang,atSource=false;
 let legs=[],leg=0;
 const choices=[];
 const focus=()=>atSource?(legs[leg]?.source??rays[index]?.source):target;
 function render(){
  const input=rays[index];
  legs=inspect(input?.source,target,leg,choices)??[];
  if(!legs[leg])leg=0;
  const segment=legs[leg];
  const channelsAlong=segment?.bands.filter((v,i,a)=>v!==a[i-1]);
  const ray=leg?{source:segment.source,color:channelsAlong.at(-1),
   changes:channelsAlong.length>1?channelsAlong:null}:input;
  const matched=target&&(lastResult?.received.get(target.id)??0)===target.color;
  mark(leg?segment.target:target,ray?.source,matched,atSource);
  steps.hidden=legs.length<2||!desktop.matches;
  row.hidden=!ray;
  if(!ray)return;
  const en=lang==='en',part=ray.source;
  if(!steps.hidden){
   const fork=legs[leg+1]?.options?.length??0;
   const jump=legs[leg+1]&&legs[leg+1].target!==segment.source;
   const hint=jump?(en?'Portal entrance':'Wejście portalu'):
    fork>1?(en?'Inputs':'Wejścia')+' ×'+fork:'';
   upstream.dataset.via=jump?'◎':fork>1?'×'+fork:'';
   count.textContent=(en?'Leg ':'Odcinek ')+(leg+1)+' / '+legs.length;
   for(const [button,enabled,label] of [
    [back,leg>0,(en?'Towards the receiver':'W stronę rezonatora')+' · PgDn'],
    [upstream,leg<legs.length-1,(hint||(en?'Upstream towards the laser':'W stronę lasera'))+' · PgUp']
   ]){
    button.title=label;
    button.setAttribute('aria-label',label);
    // Keep keyboard focus at the end of the chain for the return trip.
    button.setAttribute('aria-disabled',String(!enabled));
   }
  }
  const name=t(lang,'type'+part.type[0].toUpperCase()+part.type.slice(1));
  mask.style.setProperty('--beam',COLORS[ray.color]);
  const sequence=ray.changes?.map(color=>channels(color).join('')).join(' → ');
  const labelColor=sequence?(sequence.length>15?channels(ray.changes[0]).join('')+' → … → '+channels(ray.color).join(''):sequence):
   channels(ray.color).join(' + ');
  mask.textContent=(en?'Beam ':'Wiązka ')+labelColor;
  mask.title=sequence||colorName(ray.color,lang);
  mask.setAttribute('aria-label',(en?'Beam ':'Wiązka ')+(ray.changes??[ray.color]).map(c=>colorName(c,lang)).join(' → '));
  source.textContent=name+' ('+cellAddress(part)+')';
  detail.disabled=!desktop.matches;
  detail.setAttribute('aria-pressed',String(atSource));
  detail.title=atSource?(en?'Back to receiver':'Wróć do rezonatora'):
   (en?'Locate the instrument · Hold Z to frame this leg':'Wskaż przyrząd · Przytrzymaj Z, żeby zobaczyć cały odcinek');
  detail.setAttribute('aria-label',detail.title+' · '+source.textContent+' · '+mask.getAttribute('aria-label'));
  // On a junction input the same control chooses the parent of this
  // leg. Moving back to the receiver restores its own input selection.
  const inputs=leg?segment.options:rays,selected=leg?segment.index:index;
  next.hidden=inputs.length<2;
  if(!next.hidden){
   next.textContent=(selected+1)+'/'+inputs.length+' ›';
   const label=leg?(en?'Next input':'Następne wejście'):(en?'Next incoming beam':'Następna wiązka');
   const colors=inputs.map(r=>r.bands?.at(-1)??r.color);
   const name=label+' · '+(selected+1)+' / '+inputs.length+' · '+colors.map(c=>colorName(c,lang)).join(', ');
   next.title=name+' · ↑ ↓';
   next.setAttribute('aria-label',name);
   const swatches=document.createElement('i');
   swatches.setAttribute('aria-hidden','true');
   for(const [n,c] of colors.entries()){
    const bar=document.createElement('i');
    bar.style.setProperty('--swatch',COLORS[c]);
    if(n===selected)bar.className='current';
    swatches.append(bar);
   }
   next.append(swatches);
  }
 }
 function follow(delta){
  if(steps.hidden||!desktop.matches)return false;
  if(!legs[leg+delta])return true;
  leg+=delta;
  atSource=true;
  render();
  reveal(focus());
  return true;
 }
 back.onclick=()=>follow(-1);
 upstream.onclick=()=>follow(1);
 desktop.addEventListener('change',()=>{choices.length=0;leg=0;atSource=false;render()});
 detail.onclick=()=>{
  if(!rays[index]||!desktop.matches)return;
  atSource=!atSource;
  if(!atSource)leg=0;
  render();
  reveal(focus());
 };
 function step(delta){
  if(leg){
   const {options,index:current}=legs[leg];
   if(options.length<2)return false;
   choices.length=leg+1;
   choices[leg]=(current+delta+options.length)%options.length;
  }else{
   if(rays.length<2)return false;
   choices.length=0;
   index=(index+delta+rays.length)%rays.length;
  }
  render();
  reveal(atSource?focus():null);
  return true;
 }
 next.onclick=()=>step(1);
 let lastResult;
 function show(part,pieces,result,language){
  if(target!==part||lastResult!==result){
   atSource=false;
   leg=0;
   choices.length=0;
   target=part;
   lastResult=result;
   rays=part?receiverInputs(pieces,result,part):[];
   index=0;
  }
  lang=language;
  render();
 }
 return {show,step,focus,follow,currentLeg:()=>legs[leg]??null};
}
