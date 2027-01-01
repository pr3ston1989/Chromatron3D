import {receiverInputs,channels,colorName} from './analysis.js';
import {cellAddress} from './hint-controls.js';
import {COLORS} from './optics.js';
import {t} from './i18n.js';
import {isPortal} from './portal-guide.js';

// Paths are ordered from receiver to laser. Only a verified adjacency
// in the live chain can identify the far mouth of a jump. An aligned
// portal elsewhere in the scene is not evidence of a link.
export function pathJump(legs,index,preferred=1){
 const current=legs[index];
 if(!current)return null;
 for(const delta of [preferred,-preferred]){
  const other=legs[index+delta];
  if(!other)continue;
  const entry=delta>0?other.target:current.target;
  const exit=delta>0?current.source:other.source;
  if(!isPortal(entry)||!isPortal(exit)||entry.x===exit.x&&entry.y===exit.y)continue;
  return {entry,exit,delta,partner:delta>0?entry:exit};
 }
 return null;
}


// Bands are ordered from the source along a single compass heading.
// A change after N edges happens on the Nth tile, even on a diagonal.
export function spectrumSteps(leg){
 const points=[];
 if(!leg)return points;
 const {source,target,bands}=leg;
 const dx=Math.sign(target.x-source.x),dy=Math.sign(target.y-source.y);
 for(let i=1;i<bands.length;i++)if(bands[i]!==bands[i-1])
  points.push({x:source.x+i*dx,y:source.y+i*dy,at:i/bands.length,from:bands[i-1],to:bands[i]});
 return points;
}

// Fixed-size, non-interactive overlays. The dark edge preserves contrast on
// both snow and lava. Point along the incoming ray even in a rotated view.
export function createPathMarkers(THREE,parent,vec,raised=false){
 const root=new THREE.Group(),line=new THREE.Group();
 parent.add(root);
 root.add(line);
 root.visible=false;
 // Reusable endpoint reticles. The four short outer arcs remain legible
 // in overhead mode without painting a solid disc over the crystal.
 const plate=new THREE.PlaneGeometry(1.42,1.42);
 function reticle(source){
  const material=new THREE.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tint:{value:new THREE.Color(0x82eaff)},source:{value:source},raised:{value:raised},gate:{value:0}},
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
    uniform float gate;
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
     if(gate!=0.){
      // A split amber ring for the mouth, a continuous cyan ring at
      // the outlet. No fictitious ray between disconnected cells.
      float arcs=gate<0.?smoothstep(.064,.064+aa,axis):1.;
      float thin=1.-smoothstep(.024,.024+aa,abs(r-.664));
      vec3 signal=gate<0.?vec3(1.,.51,.115):vec3(.09,.86,1.);
      if(gate>1.5){
       signal=vec3(.86,.43,1.);
       thin*=smoothstep(.22,.22+aa,axis);
      }
      gl_FragColor=vec4(mix(vec3(.006,.016,.045),signal,max(core,thin*.84)),
                        arcs*max(rim,thin*.90));
     }
     #include <colorspace_fragment>
    }`
  });
  const mesh=new THREE.Mesh(plate,material);
  mesh.rotation.x=-Math.PI/2;
  mesh.renderOrder=source?20:21;
  root.add(mesh);
  return mesh;
 }
 const origin=reticle(true),focus=reticle(false),remote=reticle(false),linked=reticle(false);
 linked.material.uniforms.gate.value=2;
 const pointer=new THREE.ShaderMaterial({
  uniforms:{spectrum:{value:COLORS.map(c=>new THREE.Color(c))}},
  transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
  vertexShader:`
   attribute vec2 change;
   varying vec2 local,shift;
   void main(){
    shift=change;
    local=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 local,shift;
   uniform vec3 spectrum[8];
   void main(){
    // Signed distance to a rounded angle. Outline and antialiasing share
    // the same derivative, so the tips do not break on a diagonal beam.
    vec2 p=vec2(local.x,abs(local.y))-vec2(.34,0.);
    vec2 v=vec2(-.76,.61);
    float d=length(p-v*clamp(dot(p,v)/dot(v,v),0.,1.));
    float aa=clamp(.64*fwidth(d),.025,.28);
    float fill=1.-smoothstep(.119-aa,.119+aa,d);
    float cover=1.-smoothstep(.263-aa,.263+aa,d);
    vec3 ink=vec3(.004,.012,.034);
    gl_FragColor=vec4(mix(ink,vec3(1.,.90,.57),fill),cover*.97);
    if(shift.x>0.){
     // A split jewel borrows the actual colours on either side of the
     // change. It shares the arrows' mesh and only appears on inspection.
     float r=abs(local.x)+abs(local.y);
     float edge=clamp(.65*fwidth(r),.018,.23);
     float face=1.-smoothstep(.66-edge,.66+edge,r);
     float seam=smoothstep(.04,.04+edge,abs(local.x));
     vec3 band=spectrum[int(local.x<0.?shift.x:shift.y)];
     gl_FragColor=vec4(mix(ink,band,seam*face),1.-smoothstep(.9-edge,.9+edge,r));
    }
    #include <colorspace_fragment>
   }`
 });
 // Fourteen edges across the board give at most thirteen changes.
 const arrows=new THREE.InstancedMesh(new THREE.PlaneGeometry(.51,.68),pointer,7+13);
 const change=new THREE.InstancedBufferAttribute(new Float32Array(arrows.count*2),2);
 arrows.geometry.setAttribute('change',change);
 arrows.renderOrder=22;
 arrows.frustumCulled=false;
 line.add(arrows);
 const stamp=new THREE.Object3D();
 stamp.rotation.x=-Math.PI/2;
 return function mark(target,source,matched,atSource=false,jump=null,changes=[],doppler=null){
  root.visible=!!target;
  if(!target)return;
  focus.position.copy(vec(target.x,target.y,raised?.82:.085));
  focus.material.uniforms.tint.value.setHex(target.type!=='target'?0x93dfff:matched?0x5effc3:0xffc457);
  origin.visible=!!source;
  line.visible=!!source;
  focus.material.uniforms.source.value=atSource;
  focus.material.uniforms.gate.value=jump?.delta===-1?-1:0;
  origin.material.uniforms.gate.value=jump?.delta===1?1:0;
  linked.visible=!!doppler;
  if(doppler)linked.position.copy(vec(doppler.x,doppler.y,.78));
  remote.visible=!!jump;
  if(jump){
   remote.position.copy(vec(jump.partner.x,jump.partner.y,.78));
   remote.material.uniforms.gate.value=-jump.delta;
  }
  if(!source)return;
  origin.material.uniforms.source.value=!atSource;
  origin.scale.setScalar(atSource?1.18:1);
  origin.position.copy(vec(source.x,source.y,raised?.78:.085));
  const start=vec(source.x,source.y,.78),end=vec(target.x,target.y,.78);
  const length=start.distanceTo(end);
  line.position.copy(start);
  line.rotation.y=-Math.atan2(end.z-start.z,end.x-start.x);
  const count=Math.max(1,Math.min(7,Math.round(length/2.5)));
  arrows.count=0;
  function place(distance,from=0,to=0){
   stamp.position.x=distance;
   stamp.updateMatrix();
   change.setXY(arrows.count,from,to);
   arrows.setMatrixAt(arrows.count++,stamp.matrix);
  }
  stamp.scale.setScalar(raised&&length>1.8?1.29:1);
  for(let i=0;i<count;i++){
   const distance=.5+(length-1)*(i+.5)/count;
   if(!changes.some(c=>Math.abs(c.at*length-distance)<.82))place(distance);
  }
  stamp.scale.set(2.04,1.53,1);
  for(const c of changes)place(c.at*length,c.from,c.to);
  arrows.instanceMatrix.needsUpdate=change.needsUpdate=true;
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
 const isolate=document.createElement('button');
 isolate.id='leg-isolate';
 isolate.type='button';
 isolate.setAttribute('aria-keyshortcuts','Y');
 isolate.append(count);
 steps.append(back,isolate,upstream);
 const jumpButton=document.createElement('button');
 jumpButton.type='button';
 jumpButton.id='receiver-jump';
 jumpButton.hidden=true;
 const inlet=document.createElement('span'),outlet=document.createElement('span');
 jumpButton.append(inlet,' → ',outlet);
 const shiftInfo=document.createElement('button');
 shiftInfo.type='button';
 shiftInfo.id='receiver-shift';
 navigation.before(row,shiftInfo,jumpButton,steps);

 let target=null,rays=[],index=0,lang,atSource=false;
 let legs=[],leg=0,jump=null,preferred=1,linkedIndex=-1;
 let solo=false;
 const linked=()=>legs[leg]?.twins?.[linkedIndex]??null;
 const choices=[];
 const focus=()=>linked()?.target??(atSource?(legs[leg]?.source??rays[index]?.source):target);
 function render(){
  const input=rays[index];
  legs=inspect(input?.source,target,leg,choices,linkedIndex,solo&&desktop.matches)??[];
  if(!legs[leg])leg=0;
  const segment=legs[leg];
  const channelsAlong=segment?.bands.filter((v,i,a)=>v!==a[i-1]);
  const ray=leg?{source:segment.source,color:channelsAlong.at(-1),
   changes:channelsAlong.length>1?channelsAlong:null}:input;
  const matched=target&&(lastResult?.received.get(target.id)??0)===target.color;
  jump=desktop.matches?pathJump(legs,leg,preferred):null;
  const changes=spectrumSteps(segment);
  const twin=linked(),twins=segment?.twins??[];
  mark(leg?segment.target:target,ray?.source,matched,atSource,jump,changes,twin?.target);
  shiftInfo.hidden=!changes.length||!desktop.matches;
  if(!shiftInfo.hidden){
   const en=lang==='en',cells=changes.map(c=>'('+cellAddress(c)+')');
   const point=twin?'('+cellAddress(twin.point)+')':cells[0]+(cells.length>1?' +'+(cells.length-1):'');
   shiftInfo.textContent=(en?'Colour change at ':'Zmiana koloru na ')+point;
   shiftInfo.disabled=!twins.length;
   shiftInfo.setAttribute('aria-pressed',String(!!twin));
   shiftInfo.title=(en?'Colour changes at ':'Zmiany koloru na ')+cells.join(', ');
   if(twins.length){
    const tag=document.createElement('strong');
    const next=linkedIndex+1;
    tag.textContent=twin?'Doppler ('+cellAddress(twin.target)+')':(en?'Show linked Doppler':'Pokaż powiązany Doppler');
    if(twin&&twins.length>1)tag.textContent+=' · '+next+'/'+twins.length;
    tag.textContent+=next<twins.length?' ›':' ↩';
    shiftInfo.append(tag);
    shiftInfo.title=next<twins.length?(en?'Show the other beam at ':'Pokaż drugą wiązkę · ')+
     'Doppler ('+cellAddress(twins[next].target)+')':(en?'Back to the selected beam':'Wróć do wybranej wiązki');
   }
  }
  jumpButton.hidden=!jump;
  if(jump){
   const en=lang==='en';
   inlet.textContent=(en?'In':'Wlot')+' ('+cellAddress(jump.entry)+')';
   outlet.textContent=(en?'Out':'Wylot')+' ('+cellAddress(jump.exit)+')';
   const label=jump.delta>0?(en?'Go to entrance':'Przejdź do wlotu'):(en?'Go to exit':'Przejdź do wylotu');
   jumpButton.dataset.at=jump.delta>0?'out':'in';
   jumpButton.title=label+' · '+(jump.delta>0?'PgUp':'PgDn');
   jumpButton.setAttribute('aria-label',jumpButton.textContent+' · '+label);
  }
  steps.hidden=legs.length<2||!desktop.matches;
  isolate.setAttribute('aria-pressed',String(solo));
  isolate.title=(lang==='en'?'Isolate this leg':'Wyróżnij tylko ten odcinek')+' · Y';
  row.hidden=!ray;
  if(!ray)return;
  const en=lang==='en',part=ray.source;
  if(!steps.hidden){
   const fork=legs[leg+1]?.options?.length??0;
   const jump=pathJump(legs,leg)?.delta===1;
   const hint=jump?(en?'Portal entrance':'Wejście portalu'):
    fork>1?(en?'Inputs':'Wejścia')+' ×'+fork:'';
   upstream.dataset.via=jump?'◎':fork>1?'×'+fork:'';
   count.textContent=(en?'Leg ':'Odcinek ')+(leg+1)+' / '+legs.length;
   isolate.setAttribute('aria-label',count.textContent+' · '+isolate.title);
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
  detail.setAttribute('aria-label',detail.title+' · '+source.textContent+' · '+mask.getAttribute('aria-label')+
   (shiftInfo.hidden?'':' · '+shiftInfo.textContent+' · '+shiftInfo.title));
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
 shiftInfo.onclick=()=>{
  const count=legs[leg]?.twins?.length;
  if(!desktop.matches||!count)return;
  linkedIndex=linkedIndex+1<count?linkedIndex+1:-1;
  render();
  reveal(focus());
 };
 function follow(delta){
  if(steps.hidden||!desktop.matches)return false;
  if(!legs[leg+delta])return true;
  linkedIndex=-1;
  preferred=-delta;
  leg+=delta;
  atSource=true;
  render();
  reveal(focus());
  return true;
 }
 function isolateLeg(){
  if(steps.hidden||!desktop.matches||!target)return false;
  solo=!solo;
  render();
  reveal(null);
  return true;
 }
 isolate.onclick=isolateLeg;
 jumpButton.onclick=()=>{if(jump)follow(jump.delta)};
 back.onclick=()=>follow(-1);
 upstream.onclick=()=>follow(1);
 desktop.addEventListener('change',()=>{choices.length=0;leg=0;preferred=1;atSource=false;linkedIndex=-1;render()});
 detail.onclick=()=>{
  if(!rays[index]||!desktop.matches)return;
  linkedIndex=-1;
  atSource=!atSource;
  if(!atSource){leg=0;preferred=1}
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
  linkedIndex=-1;
  render();
  reveal(atSource?focus():null);
  return true;
 }
 next.onclick=()=>step(1);
 let lastResult;
 function show(part,pieces,result,language){
  if(target!==part||lastResult!==result){
   solo=false;
   linkedIndex=-1;
   preferred=1;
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
 return {show,step,focus,follow,linked,isolateLeg,currentLeg:()=>legs[leg]??null,partner:()=>jump?.partner};
}
