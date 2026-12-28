// Sample offsets in optics.wav. The three detents alternate on successive turns.
const clips={
 click:[0,.25],turnA:[.25,.25],turnB:[.5,.25],turnC:[.75,.25],
 crystal:[1,.8],complete:[1.8,1.2]
};
// Delay, wet level and high-frequency cutoff for the room reflection.
const rooms={
 observatory:[.12,.10,5200],shipyard:[.16,.14,4100],heliostat:[.19,.08,3500],
 grotto:[.29,.24,6700],frost:[.21,.17,6100],forge:[.115,.13,2600],
 abyss:[.31,.21,1150],sanctuary:[.38,.19,4500]
};
// Each slot occupies half a second in instruments.wav. Order matches the
// source reel. Select a distinct timbre and tuning per movable optic.
const slots=['glass','pin','ratchet','catch','lever','ping','slide','tube',
 'shift','charge','valve','relay','lock','drop'];
export const instrumentSounds={
 mirror:['glass',.84],dualReflector:['glass',.61],
 bender:['ratchet',1.08],quadBender:['ratchet',.74],
 splitter:['ping',.69],prism:['ping',1.03],
 filter:['catch',1.09],multiFilter:['lever',1.12],
 doppler:['shift',1.08],tangler:['tube',.82],mobileTeleporter:['charge',.96],
 complementor:['valve',1.14],logicGate:['relay',.91],primaryLogicGate:['relay',1.24]
};
const levels={music:.78,air:.65,effects:1,instruments:1};
export const defaultMix={music:42,air:30,effects:64,instruments:64};
export function soundtrack(id,menu=false){
 const name=Object.hasOwn(rooms,id)?id:'observatory';
 return {music:menu?'orrery.mp3':name+'.mp3',air:name+'-air.ogg'};
}
export function mixValue(value,fallback){
 if(value==null||value===''||!Number.isFinite(Number(value)))return fallback;
 return Math.min(100,Math.max(0,Math.round(Number(value))));
}

// Compare only committed moves, never predictions, level loads or graphics changes.
// One sound for a group of targets, even if the total did not change.
export function receiverCue(pieces,before,after){
 if(!before||!after||before.truncated||after.truncated||after.won)return;
 let lost=false;
 for(const p of pieces){
  if(p.type!=='target'||p.inTray)continue;
  const was=(before.received.get(p.id)??0)===p.color;
  const now=(after.received.get(p.id)??0)===p.color;
  if(now&&!was)return 'lit';
  if(was&&!now)lost=true;
 }
 if(lost)return 'lost';
}

// A layer owns one current loop and at most one fading tail. Decoding can
// complete out of order when the player skips several levels quickly.
export function createLoop(ctx,bus,decode){
 let current,tail,pending;
 function retire(){
  if(!current)return;
  if(tail)tail.node.stop();
  const old=tail=current;
  current=null;
  const now=ctx.currentTime;
  old.level.gain.cancelAndHoldAtTime(now);
  old.level.gain.linearRampToValueAtTime(0,now+1.15);
  old.node.stop(now+1.15);
 }
 return async function change(file){
  if(pending?.file===file)return;
  pending?.abort();
  pending=null;
  if(!file){retire();return}
  if(current?.file===file)return;
  const request=new AbortController();
  request.file=file;
  pending=request;
  try{
   const buffer=await decode(file,request.signal);
   if(pending!==request)return;
   const node=ctx.createBufferSource(),level=ctx.createGain();
   node.loop=true;
   node.buffer=buffer;
   node.connect(level).connect(bus);
   const now=ctx.currentTime;
   level.gain.setValueAtTime(0,now);
   level.gain.linearRampToValueAtTime(1,now+1.25);
   node.onended=()=>{
    if(tail?.node===node)tail=null;
    node.disconnect();level.disconnect();
   };
   node.start(now);
   retire();
   current={file,node,level};
  }catch{
   // A missing backdrop must not leave the previous biome playing.
   if(pending===request)retire();
  }finally{
   if(pending===request)pending=null;
  }
 };
}

export function createSoundscape(){
 let ctx,echo,reflect,lowpass,score,air,enabled=false,turn=0;
 let world='observatory',inMenu=false,lastTurn=-1;
 const mix={...defaultMix},buses={},banks={},loading={};
 const playing=new Set();
 function approach(param,value){
  param.setTargetAtTime(value,ctx.currentTime,.028);
 }
 function setBiome(id){
  world=id;
  if(!ctx)return;
  const [time,level,freq]=rooms[id]??rooms.observatory;
  approach(echo.delayTime,time);
  approach(reflect.gain,level);
  approach(lowpass.frequency,freq);
  if(enabled)load();
 }
 function setMenu(open){
  inMenu=open;
  if(enabled&&ctx)load();
 }
 function setMix(channel,value){
  mix[channel]=mixValue(value,defaultMix[channel]);
  if(!ctx)return;
  approach(buses[channel].gain,mix[channel]/100*levels[channel]);
  if(enabled)load();
 }
 async function decode(file,signal){
  const res=await fetch(import.meta.env.BASE_URL+'audio/'+file,{signal});
  if(!res.ok)throw Error('Missing audio '+file);
  return ctx.decodeAudioData(await res.arrayBuffer());
 }
 function load(){
  const files=soundtrack(world,inMenu);
  score(mix.music?files.music:null);
  air(mix.air?files.air:null);
  if(mix.effects||mix.instruments){
   for(const name of ['optics','instruments']){
    if(!banks[name]&&!loading[name]){
     loading[name]=decode(name+'.wav').then(buffer=>{banks[name]=buffer})
      .catch(()=>{}).finally(()=>{delete loading[name]});
    }
   }
  }
 }
 function init(){
  ctx=new AudioContext();
  for(const name of Object.keys(mix)){
   const bus=buses[name]=ctx.createGain();
   bus.gain.value=mix[name]/100*levels[name];
   bus.connect(ctx.destination);
  }
  score=createLoop(ctx,buses.music,decode);
  air=createLoop(ctx,buses.air,decode);
  echo=ctx.createDelay(.5);reflect=ctx.createGain();lowpass=ctx.createBiquadFilter();
  lowpass.type='lowpass';
  buses.instruments.connect(echo).connect(lowpass).connect(reflect).connect(ctx.destination);
  reflect.gain.value=0;
  setBiome(world);
  document.addEventListener('visibilitychange',()=>{
   if(!enabled)return;
   if(document.hidden)void ctx.suspend().catch(()=>{});
   else void ctx.resume().catch(()=>{});
  });
 }
 let generation=0;
 async function setEnabled(on){
  const request=++generation;
  enabled=on;
  if(!on){
   for(const entry of playing)entry.node.stop();
   playing.clear();
   if(ctx)await ctx.suspend();
   return;
  }
  if(!ctx)init();
  const running=ctx.resume();
  load();
  await Promise.all([running,...Object.values(loading)]);
  if(enabled&&request===generation&&!document.hidden)effect('select');
 }
 function play(channel,key,rate,level,offset=0,group){
  if(!mix[channel])return;
  const slot=slots.indexOf(key);
  const buffer=slot<0?banks.optics:banks.instruments;
  if(!buffer)return;
  const [start,duration]=slot<0?clips[key]:[slot*.5,.5];
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=buffer;
  node.playbackRate.value=rate;
  gain.gain.value=level;
  node.connect(gain).connect(buses[channel]);
  const entry={node,gain,group};
  playing.add(entry);
  node.onended=()=>{playing.delete(entry);node.disconnect();gain.disconnect()};
  node.start(ctx.currentTime+offset,start,duration);
 }
 // Quickly release the previous mechanical sound while leaving the much
 // more important receiver chime audible during a flurry of wheel events.
 function damp(group){
  const now=ctx.currentTime;
  for(const entry of playing){
   if(entry.group!==group||entry.fading)continue;
   entry.fading=true;
   entry.gain.gain.setTargetAtTime(0,now,.008);
   entry.node.stop(now+.04);
  }
 }
 function effect(event,type,dir=1){
  if(!event||!enabled||document.hidden||ctx?.state!=='running')return;
  const shifting=event==='turn'||event==='move';
  const action=(key,rate,level,offset)=>play('effects',key,rate,level,offset,shifting?'mechanism':null);
  const optic=(...args)=>play('instruments',...args);
  const voice=instrumentSounds[type];
  if(event==='turn'){
   if(ctx.currentTime-lastTurn<.075)return;
   lastTurn=ctx.currentTime;
  }
  if(shifting)damp('mechanism');
  if(['select','place','stow','move','turn'].includes(event)&&voice){
   const [key,pitch]=voice;
   const tuning={select:1.13,place:1,stow:.76,move:.91,turn:dir<0?.93:1.04};
   const volume={select:.12,place:.26,stow:.14,move:.18,turn:.15};
   optic(key,pitch*tuning[event],volume[event],event==='place'?.035:0,'mechanism');
  }
  switch(event){
   case 'turn':
    action(['turnA','turnB','turnC'][turn++%3],dir<0?.76:.88,.31);break;
   case 'place':action('lock',1.1,.55);break;
   case 'move':action('pin',.9,.35);action('relay',1.18,.34,.046);break;
   case 'stow':action('slide',1.32,.37);break;
   case 'reset':action('valve',.81,.42);break;
   case 'undo':action('turnA',.74,.34);action('turnB',.59,.32,.053);break;
   case 'redo':action('turnB',.59,.32);action('turnA',.74,.34,.053);break;
   case 'inspect':optic('tube',1.23,.18);break;
   case 'lit':case 'lost':
    // Only the most recent receiver transition matters.
    damp('receiver');
    if(event==='lit')optic('crystal',.84,.30,.055,'receiver');
    else optic('drop',.85,.29,.07,'receiver');
    break;
   case 'hint':action('crystal',.62,.24);break;
   case 'complete':action('complete',.85,.54);break;
   case 'select':action('click',1.14,.36);break;
  }
 }
 return {setEnabled,effect,setBiome,setMenu,setMix};
}
