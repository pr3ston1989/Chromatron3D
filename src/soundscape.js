import {createRepertoire,lightEvents,sceneEvents,spatialPosition} from './sound-direction.js';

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
 complementor:['valve',1.14],spectralSwitch:['relay',1.08],logicGate:['relay',.91],primaryLogicGate:['relay',1.24]
};
const levels={music:.78,air:.65,effects:1,instruments:1,lasers:1};
export const defaultMix={music:42,air:30,effects:64,instruments:64,lasers:36};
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
export function createLoop(ctx,bus,decode,started=null){
 let current,tail,pending;
 function retire(){
  if(!current)return;
  if(tail)tail.node.stop();
  const old=tail=current;
  current=null;
  const now=ctx.currentTime;
  old.level.gain.cancelAndHoldAtTime(now);
  const end=now+(started?2.45:1.15);
  old.level.gain.linearRampToValueAtTime(0,end);
  old.node.stop(end);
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
   level.gain.linearRampToValueAtTime(1,now+(started?2.1:1.25));
   node.onended=()=>{
    if(tail?.node===node)tail=null;
    node.disconnect();level.disconnect();
   };
   node.start(now);
   retire();
   current={file,node,level};
   started?.(file,buffer.duration);
  }catch{
   // A missing backdrop must not leave the previous biome playing.
   if(pending===request)retire();
  }finally{
   if(pending===request)pending=null;
  }
 };
}

// Only the playing track and its brief crossfade partner are decoded.
// Schedule the handover on the audio clock so suspension cannot skip music.
export function createScore(ctx,bus,decode,choose=createRepertoire()){
 const body=ctx.createBiquadFilter(),presence=ctx.createBiquadFilter();
 body.type='lowshelf';body.frequency.value=230;body.gain.value=-2;
 presence.type='highshelf';presence.frequency.value=2100;presence.gain.value=-3;
 const expression=ctx.createGain();
 body.connect(presence).connect(expression).connect(bus);
 let world=null,progress=0,alarm=null;
 function cancel(){
  if(alarm){alarm.onended=null;alarm.stop();alarm.disconnect();alarm=null}
 }
 const play=createLoop(ctx,body,async(file,signal)=>{
  try{return await decode(file,signal)}
  catch(error){
   if(signal.aborted||!file.startsWith('score/'))throw error;
   return decode(soundtrack(world).music,signal);
  }
 },(file,duration)=>{
  cancel();
  if(!file.startsWith('score/'))return;
  // A silent, unconnected clock marker has no PCM allocation.
  const marker=alarm=ctx.createConstantSource();
  marker.onended=()=>{
   if(marker!==alarm)return;
   marker.disconnect();alarm=null;
   if(world)void play(choose(world,progress));
  };
  alarm.start();
  alarm.stop(ctx.currentTime+Math.max(1,duration-3.1));
 });
 function express(){
  const value=world==='menu'?0.55:progress;
  body.gain.setTargetAtTime(-2+3.1*value,ctx.currentTime,.95);
  presence.gain.setTargetAtTime(-3+4.4*value,ctx.currentTime,1.35);
  expression.gain.setTargetAtTime(.86+.19*value,ctx.currentTime,.85);
 }
 return {
  change(to){
   if(to===world)return;
   cancel();
   world=to;
   express();
   void play(!world?null:world==='menu'?'orrery.mp3':choose(world,progress));
  },
  progress(value){progress=Math.max(0,Math.min(1,value));express()}
 };
}

// Offsets in two mono reels. Keep stereo placement separate from the samples.
const photons=['ignite','reflect','split','filter','absorb','prism','jump','glint',
 'pin2','lever2','tick','click2','bloom','shut','snap','vent'];
const fields=['launch','probe','glider','wings','rotor','train','shoal','airship',
 'ice','lava','manta','meteor','press','dock','wake'];
const chooseClip=(name,take)=>{
 const variant={courier:['probe','launch'],bend:['filter','reflect'],jump:['jump','ignite'],
  glider:['glider','probe'],shoal:['shoal','wake'],train:['train','dock']}[name];
 return variant?variant[take%2]:name;
};

export function createSoundscape(){
 let ctx,echo,reflect,lowpass,score,air,duck,enabled=false,turn=0;
 let beam,beamGain,beamFilter,beamPan,board,view,focus,progress=0;
 let sceneTime=null,lastScene,meteorPoint,lastGlint=-1,lastFrame=-1;
 const takes=new Map();
 function vary(name){
  const index=takes.get(name)??0;
  takes.set(name,index+1);
  return index;
 }
 let world='observatory',inMenu=false,lastTurn=-1;
 const mix={...defaultMix},buses={},banks={},loading={};
 const playing=new Set();
 function approach(param,value){
  param.setTargetAtTime(value,ctx.currentTime,.028);
 }
 function setBiome(id){
  if(world!==id){
   sceneTime=null;meteorPoint=null;progress=0;
   if(ctx){damp('scenery');score.progress(0)}
  }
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
  sceneTime=null;meteorPoint=null;
  if(ctx&&open){damp('scenery');damp('beam')}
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
  score.change(mix.music?(inMenu?'menu':world):null);
  air(mix.air?files.air:null);
  const machinery=mix.effects||mix.instruments;
  const wanted={optics:machinery,instruments:machinery,photon:machinery||mix.lasers,
   events:!inMenu&&mix.air,beam:!inMenu&&mix.lasers};
  for(const [name,on] of Object.entries(wanted)){
   if(!on||banks[name]||loading[name])continue;
   loading[name]=decode(name+(['optics','instruments'].includes(name)?'.wav':'.ogg')).then(buffer=>{
    banks[name]=buffer;
    if(name==='beam')syncBeam();
   }).catch(()=>{}).finally(()=>{delete loading[name]});
  }
  syncBeam();
 }
 function init(){
  ctx=new AudioContext();
  // Catch coincident peaks at high slider settings. Leave normal play alone.
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-4;limiter.knee.value=3;limiter.ratio.value=15;
  limiter.attack.value=.002;limiter.release.value=.14;
  limiter.connect(ctx.destination);
  for(const name of Object.keys(mix)){
   const bus=buses[name]=ctx.createGain();
   bus.gain.value=mix[name]/100*levels[name];
   bus.connect(limiter);
  }
  duck=ctx.createGain();
  duck.connect(buses.music);
  score=createScore(ctx,duck,decode);
  score.progress(progress);
  air=createLoop(ctx,buses.air,decode);
  beamGain=ctx.createGain();beamGain.gain.value=0;
  beamFilter=ctx.createBiquadFilter();beamFilter.type='lowpass';beamFilter.frequency.value=590;
  beamPan=ctx.createStereoPanner();
  beamFilter.connect(beamGain).connect(beamPan).connect(buses.lasers);
  echo=ctx.createDelay(.5);reflect=ctx.createGain();lowpass=ctx.createBiquadFilter();
  lowpass.type='lowpass';
  buses.instruments.connect(echo).connect(lowpass).connect(reflect).connect(limiter);
  reflect.gain.value=0;
  setBiome(world);
  document.addEventListener('visibilitychange',()=>{
   pauseScene();
   if(!enabled)return;
   if(document.hidden)void ctx.suspend().catch(()=>{});
   else void ctx.resume().catch(()=>{});
  });
 }
 // A saved sound preference is unlocked by the first real gesture. Keep
 // just the latest UI action if that gesture arrived before decoding.
 let generation=0,starting=false,pendingCue=null;
 async function setEnabled(on){
  const request=++generation;
  starting=on;
  pendingCue=null;
  enabled=on;
  if(!on){
   for(const entry of playing)entry.node.stop();
   playing.clear();
   sceneTime=null;
   if(ctx)await ctx.suspend();
   return;
  }
  if(!ctx)init();
  const running=ctx.resume();
  load();
  await Promise.all([running,...Object.values(loading)]);
  if(request!==generation)return;
  starting=false;
  const cue=pendingCue;
  pendingCue=null;
  if(enabled&&!document.hidden)effect(cue??'select');
 }
 function locate(pan,point,initial=false){
  if(!view||!focus)return;
  const [x,y,z]=spatialPosition(point.x,point.y,point.z,view,focus);
  if(initial){
   // Position the attack before playback, then smooth camera and source motion.
   pan.positionX.value=x;pan.positionY.value=y;pan.positionZ.value=z;
   return;
  }
  approach(pan.positionX,x);approach(pan.positionY,y);approach(pan.positionZ,z);
 }
 function play(channel,key,rate,level,offset=0,group,point){
  if(!mix[channel])return;
  const slot=slots.indexOf(key),field=fields.indexOf(key),light=photons.indexOf(key);
  const buffer=field>=0?banks.events:light>=0?banks.photon:slot<0?banks.optics:banks.instruments;
  if(!buffer)return;
  const [start,duration]=field>=0?[field*4,4]:light>=0?[light,1]:slot<0?clips[key]:[slot*.5,.5];
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=buffer;
  node.playbackRate.value=rate;
  gain.gain.value=level;
  const pan=point&&view?ctx.createPanner():null;
  if(pan){
   pan.panningModel='equalpower';
   pan.distanceModel='inverse';
   pan.refDistance=field>=0?20:12;
   pan.rolloffFactor=.65;
   locate(pan,point,true);
   node.connect(pan).connect(gain);
  }else node.connect(gain);
  gain.connect(buses[channel]);
  const entry={node,gain,group,pan,point};
  playing.add(entry);
  node.onended=()=>{playing.delete(entry);node.disconnect();pan?.disconnect();gain.disconnect()};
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
 // One shared low bed instead of a separate oscillator per segment.
 function syncBeam(){
  const live=enabled&&!inMenu&&mix.lasers&&board?.segments&&!board.won;
  if(live&&!beam&&banks.beam){
   beam=ctx.createBufferSource();
   beam.buffer=banks.beam;beam.loop=true;beam.connect(beamFilter);beam.start();
  }
  if(!beam)return;
  const density=live?Math.min(1,Math.sqrt(board.segments/120)):0;
  beamGain.gain.setTargetAtTime(live ? .126+.074*density : 0,ctx.currentTime,.24);
  beamFilter.frequency.setTargetAtTime(420+density*600+progress*380,ctx.currentTime,.4);
 }
 function updateBoard(parts,before,after,position){
  const origin=parts.find(p=>p.type==='laser'&&!p.inTray);
  board={segments:after.segments.length,won:after.won,origin:origin&&position(origin.x,origin.y)};
  progress=after.total?after.active/after.total:0;
  if(!ctx)return;
  score.progress(progress);
  syncBeam();
  if(!before){damp('beam');damp('receiver');return}
  if(!enabled||inMenu||document.hidden||ctx.state!=='running')return;
  const transition=receiverCue(parts,before,after);
  if(transition){
   const lit=(r,p)=>(r.received.get(p.id)??0)===p.color;
   const p=parts.find(p=>p.type==='target'&&lit(before,p)!==lit(after,p)&&lit(after,p)===(transition==='lit'));
   effect(transition,null,1,p&&position(p.x,p.y));
  }
  if(!mix.lasers||ctx.currentTime-lastGlint<.115)return;
  const events=lightEvents(parts,before,after);
  if(!events.length)return;
  damp('beam');lastGlint=ctx.currentTime;
  events.forEach(({key,piece},index)=>{
   const take=vary(key);
   const voice=chooseClip(key,take);
   const gain=(transition||after.won ? .16 : .32)*(index ? .6 : 1);
   play('lasers',voice,[1.12,1,1.18,.95][take%4],gain,.07+index*.1,'beam',position(piece.x,piece.y));
  });
 }
 function sceneryEvent(name,point){
  const take=vary(name),clip=chooseClip(name,take);
  const speed={glider:.61,wings:1.6,ice:.76,courier:1.34,dock:.88,press:1.22,meteor:1.13};
  const level={ice:.37,shoal:.43,press:.24,glider:.18,meteor:.42,lava:.36};
  play('air',clip,(speed[name]??1)*[1,.935,1.09][take%3],level[name]??.32,0,'scenery',point);
 }
 function pauseScene(){
  if(sceneTime!==null)damp('scenery');
  sceneTime=null;meteorPoint=null;
 }
 function frame(camera,target,scene,meteor,still){
  view=camera;focus=target;
  if(!enabled||inMenu||!ctx||ctx.state!=='running'||document.hidden)return;
  // In reduced motion we might only render once. Never skip that last update.
  if(!still&&ctx.currentTime-lastFrame<1/24)return;
  lastFrame=ctx.currentTime;
  if(beam&&board?.origin){
   const {x,y,z}=board.origin;
   const [side]=spatialPosition(x,y,z,view,focus);
   approach(beamPan.pan,Math.min(.4,Math.max(-.4,side/24)));
  }
  if(still||!scene||!mix.air)pauseScene();
  else{
   sceneEvents(world,lastScene===scene?sceneTime:null,scene,sceneryEvent);
   lastScene=scene;sceneTime=scene.seconds;
   if(meteor?.visible){
    const first=!meteorPoint;
    meteorPoint??=camera.position.clone();
    meteorPoint.copy(camera.position).addScaledVector(meteor.material.uniforms.head.value,44);
    if(first)sceneryEvent('meteor',meteorPoint);
   }else meteorPoint=null;
  }
  for(const entry of playing)if(entry.pan)locate(entry.pan,entry.point);
 }
 function effect(event,type,dir=1,point){
  if(!event||!enabled||document.hidden)return;
  const ui=event.startsWith('hint')||['panelOpen','panelClose','arrival','tab'].includes(event);
  if(starting&&(ui||event==='complete'||event==='campaignComplete')){
   if(mix.effects)pendingCue=event;
   return;
  }
  if(ctx?.state!=='running')return;
  // Leave the feedback clear without overriding a player's music volume.
  const victory=(event==='complete'||event==='campaignComplete')&&mix.effects;
  if(victory||(event==='lit'||event==='lost')&&mix.instruments){
   const now=ctx.currentTime;
   duck.gain.cancelAndHoldAtTime(now);
   duck.gain.linearRampToValueAtTime(victory ? .62 : .8,now+.045);
   duck.gain.setTargetAtTime(1,now+(event==='campaignComplete' ? 1.3 : victory ? .8 : .28),.25);
  }
  const variant=vary(event+':'+type);
  const alternate=variant%2&&banks.photon;
  const tune=[1,.977,1.035,.989,1.014][variant%5];
  const shifting=event==='turn'||event==='move';
  const group=shifting?'mechanism':ui?'interface':victory?'victory':null;
  const action=(key,rate,level,offset)=>play('effects',key,rate*tune,level,offset,group,point);
  const optic=(key,rate,level,offset,group)=>play('instruments',key,rate*tune,level,offset,group,point);
  const voice=instrumentSounds[type];
  if(event==='turn'){
   if(ctx.currentTime-lastTurn<.075)return;
   lastTurn=ctx.currentTime;
  }
  if(group)damp(group);
  if(victory)damp('interface');
  if(['select','place','stow','move','turn'].includes(event)&&voice){
   const [key,pitch]=voice;
   const tuning={select:1.13,place:1,stow:.76,move:.91,turn:dir<0?.93:1.04};
   const volume={select:.12,place:.26,stow:.14,move:.18,turn:.15};
   optic(key,pitch*tuning[event],volume[event],event==='place'?.035:0,'mechanism');
  }
  switch(event){
   case 'previewLaser':
    damp('beam');play('lasers','reflect',1,.32,0,'beam');break;
   case 'turn':
    action(['turnA','turnB','turnC'][turn++%3],dir<0?.76:.88,.31);break;
   case 'place':action('lock',1.1,.48);if(alternate)action('snap',.9,.22,.025);break;
   case 'move':action(alternate?'pin2':'pin',.9,.35);action('relay',1.18,.34,.046);break;
   case 'stow':action('slide',1.32,.37);if(alternate)action('shut',1.16,.19);break;
   case 'reset':action('valve',.81,.42);if(alternate)action('vent',.94,.26);break;
   case 'undo':action(alternate?'lever2':'turnA',.74,.34);action('turnB',.59,.32,.053);break;
   case 'redo':action('turnB',.59,.32);action(alternate?'tick':'turnA',.74,.34,.053);break;
   case 'inspect':optic(alternate?'glint':'tube',1.23,.18);break;
   case 'lit':case 'lost':
    // Only the most recent receiver transition matters.
    damp('receiver');
    if(event==='lit')optic('crystal',.84,.30,.055,'receiver');
    else optic('drop',.85,.29,.07,'receiver');
    break;
   // Short, centred UI cues. Reveals progress from glass to a mechanical
   // latch, so they cannot be mistaken for a newly powered receiver.
   case 'panelOpen':action('slide',1.45,.16);break;
   case 'panelClose':action('catch',.83,.14);break;
   case 'tab':action('turnB',1.2,.18);break;
   case 'arrival':action('slide',.91,.16);action('relay',1.13,.14,.12);break;
   case 'hintOpen':action('click',.88,.18);break;
   case 'hint1':action('glass',1.22,.25);break;
   case 'hint2':action('relay',1.05,.26);action('ping',.96,.20,.07);break;
   case 'hint3':action('lock',.93,.32);action('glint',1.1,.23,.09);break;
   case 'hintPin':action('pin',1.18,.34);break;
   case 'complete':case 'campaignComplete':
    action('complete',.85,.54);
    action('bloom',.96,.21,.08);
    if(event==='campaignComplete'){
     action('charge',.76,.22,.52);
     action('glint',.81,.28,.96);
    }
    break;
   case 'select':action(alternate?'click2':'click',1.14,.36);break;
  }
 }
 return {setEnabled,effect,setBiome,setMenu,setMix,updateBoard,frame,pauseScene};
}
