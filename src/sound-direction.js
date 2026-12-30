// Music stays in the same scene across level changes. Each round visits
// all three recordings before a repeat. The final movement is more rhythmic.
export function createRepertoire(random=Math.random){
 const worlds=new Map();
 return (world,progress)=>{
  let state=worlds.get(world);
  if(!state){state={remaining:[],last:null};worlds.set(world,state)}
  if(!state.remaining.length)state.remaining=[1,2,3];
  const options=state.remaining.filter(i=>i!==state.last);
  const preferred=progress>=.7?3:progress>=.3?2:null;
  const choice=options.includes(preferred)?preferred:options[Math.floor(random()*options.length)];
  state.remaining.splice(state.remaining.indexOf(choice),1);
  state.last=choice;
  return 'score/'+world+'-'+choice+'.mp3';
 };
}

// Compare actual emission ports, not the length of a line. Turning a tool
// out of a beam, a blocked mirror and a functioning reflector sound different.
function emission(result){
 const paths=new Map();
 for(const {x,y,nx,ny,color} of result.segments.concat(result.boundaryHits??[])){
  const key=y*15+x;
  if(!paths.has(key))paths.set(key,new Set());
  paths.get(key).add(Math.sign(nx-x)+3*Math.sign(ny-y)+10*color);
 }
 return paths;
}
const voices={
 mirror:'reflect',dualReflector:'reflect',bender:'bend',quadBender:'bend',twister:'bend',
 prism:'prism',splitter:'split',starburst:'split',tangler:'split',
 filter:'filter',multiFilter:'filter',doppler:'filter',complementor:'filter',
 spectralSwitch:'filter',logicGate:'filter',primaryLogicGate:'filter',mobileTeleporter:'jump',teleporter:'jump'
};
export function lightEvents(pieces,before,after){
 if(!before||!after||before.truncated||after.truncated||before===after)return [];
 const previous=emission(before),current=emission(after);
 // A blocked arrival can share a cell with a working exit. Compare its
 // direction and spectrum independently, even on a previously dark path.
 const stopId=s=>((s.ny*15+s.nx)*225+s.y*15+s.x)*8+s.color;
 const stopped=new Set(before.segments.filter(s=>s.stopped).map(stopId));
 const absorbed=new Set();
 for(const s of after.segments)if(s.stopped&&!stopped.has(stopId(s)))absorbed.add(s.ny*15+s.nx);
 const at=new Map();
 for(const p of pieces)if(!p.inTray&&
  (Object.hasOwn(voices,p.type)||absorbed.has(15*p.y+p.x)))at.set(15*p.y+p.x,p);
 const hits=[],seen=new Set();
 function visit(key,incoming=false){
  const piece=at.get(key);
  if(!piece||seen.has(key))return;
  seen.add(key);
  const from=previous.get(key),to=current.get(key);
  if(!to||absorbed.has(key)){
   if(absorbed.has(key)||(from&&incoming))hits.push({key:'absorb',piece});
   return;
  }
  if(from?.size===to.size&&[...to].every(port=>from.has(port)))return;
  const voice=voices[piece.type];
  if(voice==='split'&&new Set([...to].map(port=>port%10)).size===1)return;
  hits.push({key:voice,piece});
 }
 // Follow the incident path first, then remote emitters (portals and gates).
 for(const s of after.segments){
  visit(s.ny*15+s.nx,true);
  if(hits.length===2)return hits;
 }
 for(const key of current.keys()){
  visit(key);
  if(hits.length===2)break;
 }
 return hits;
}

export function spatialPosition(x,y,z,camera,focus){
 // Keep a near-field perspective on the board even with a long camera lens.
 // The virtual listener follows the actual view (including top-down rotation).
 const m=camera.matrixWorld.elements;
 const dx=x-focus.x,dy=y-focus.y,dz=z-focus.z;
 return [dx*m[0]+dy*m[1]+dz*m[2],dx*m[4]+dy*m[5]+dz*m[6],
  dx*m[8]+dy*m[9]+dz*m[10]-Math.min(14,Math.max(8,camera.position.distanceTo(focus)*.36))];
}

// Only fire on a forward crossing of a motion marker. Stepping into another
// level or restoring the window partway through a pass should stay quiet.
export function crossed(before,now,period,mark){
 if(before==null||now<=before||now-before>1)return false;
 return Math.floor((before-mark)/period)<Math.floor((now-mark)/period);
}
const passVoice={observatory:'probe',shipyard:'courier',heliostat:'glider',grotto:'wings',
 frost:'rotor',forge:'train',abyss:'shoal',sanctuary:'airship'};
export function sceneEvents(world,previous,scene,emit){
 const {seconds,traffic,extra}=scene;
 if(traffic?.root.visible){
  const {period,duration,offset=0,shuttle}=traffic.spec;
  const mark=(shuttle?period*.35:Math.max(.4,duration*.5-1.6))-offset;
  if(crossed(previous,seconds,period,mark))emit(passVoice[world],traffic.centre);
 }
 if(!extra)return;
 switch(world){
  case 'observatory':
   if(crossed(previous,seconds,57,2))emit('launch',extra.position);
   if(crossed(previous,seconds,57,48))emit('dock',extra.position);
   break;
  case 'abyss':
   if(crossed(previous,seconds,36,22.4))emit('manta',extra.position);
   break;
  case 'forge':
   if(crossed(previous,seconds,18,1.3))emit('press',extra.position);
   if(scene.furnace&&crossed(previous,seconds,30,9.5))emit('lava',scene.furnace.position);
   break;
  case 'frost':
   if(crossed(previous,seconds,36,13))emit('ice',extra.position);
   break;
 }
}
