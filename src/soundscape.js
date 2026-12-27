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
export const defaultMix={music:42,effects:64};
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

export function createSoundscape(){
 let ctx,music,fx,echo,reflect,lowpass,score,bank,enabled=false,turn=0;
 let world='observatory',loadingMusic,loadingFx,lastTurn=-1;
 const mix={...defaultMix};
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
 }
 function setMix(channel,value){
  mix[channel]=mixValue(value,defaultMix[channel]);
  if(!ctx)return;
  approach(music.gain,mix.music/100*.78);
  approach(fx.gain,mix.effects/100);
  if(enabled)load();
 }
 async function decode(file){
  const res=await fetch(import.meta.env.BASE_URL+'audio/'+file);
  if(!res.ok)throw Error('Missing audio '+file);
  return ctx.decodeAudioData(await res.arrayBuffer());
 }
 function load(){
  if(!bank&&mix.effects&&!loadingFx){
   loadingFx=decode('optics.wav').then(buffer=>{bank=buffer})
    .catch(()=>{loadingFx=null});
  }
  if(!score&&mix.music&&!loadingMusic){
   loadingMusic=decode('orrery.mp3').then(buffer=>{
    score=ctx.createBufferSource();
    score.buffer=buffer;
    score.loop=true;
    score.connect(music);
    score.start();
   }).catch(()=>{loadingMusic=null});
  }
 }
 function init(){
  ctx=new AudioContext();
  music=ctx.createGain();fx=ctx.createGain();
  music.connect(ctx.destination);fx.connect(ctx.destination);
  echo=ctx.createDelay(.5);reflect=ctx.createGain();lowpass=ctx.createBiquadFilter();
  lowpass.type='lowpass';
  fx.connect(echo).connect(lowpass).connect(reflect).connect(ctx.destination);
  music.gain.value=mix.music/100*.78;
  fx.gain.value=mix.effects/100;
  reflect.gain.value=0;
  setBiome(world);
  document.addEventListener('visibilitychange',()=>{
   if(!enabled)return;
   if(document.hidden)void ctx.suspend().catch(()=>{});
   else void ctx.resume().catch(()=>{});
  });
 }
 async function setEnabled(on){
  enabled=on;
  if(!on){
   for(const node of playing)node.stop();
   playing.clear();
   if(ctx)await ctx.suspend();
   return;
  }
  if(!ctx)init();
  const running=ctx.resume();
  load();
  await Promise.all([running,loadingFx]);
  if(enabled&&!document.hidden)effect('select');
 }
 function play(key,rate,level,offset=0){
  const [start,duration]=clips[key];
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=bank;
  node.playbackRate.value=rate;
  gain.gain.value=level;
  node.connect(gain).connect(fx);
  playing.add(node);
  node.onended=()=>{playing.delete(node);node.disconnect();gain.disconnect()};
  node.start(ctx.currentTime+offset,start,duration);
 }
 function effect(event){
  if(!event||!enabled||document.hidden||!mix.effects||!bank||ctx?.state!=='running')return;
  switch(event){
   case 'turn':
    if(ctx.currentTime-lastTurn<.06)return;
    lastTurn=ctx.currentTime;
    play(['turnA','turnB','turnC'][turn++%3],.86,.42);break;
   case 'place':play('click',.65,.62);play('turnC',.71,.31,.037);break;
   case 'stow':play('turnB',.92,.34);play('click',.55,.37,.056);break;
   case 'undo':play('turnA',.74,.34);play('turnB',.59,.32,.053);break;
   case 'redo':play('turnB',.59,.32);play('turnA',.74,.34,.053);break;
   case 'lit':play('crystal',.84,.30,.055);break;
   case 'lost':play('turnC',.42,.25,.07);break;
   case 'hint':play('crystal',.62,.24);break;
   case 'complete':play('complete',.85,.54);break;
   case 'select':play('click',1.14,.42);break;
  }
 }
 return {setEnabled,effect,setBiome,setMix};
}
