import {profileFor,rasterScale,QUALITY_MODES} from './visual-quality.js';

const switchValues=['profile','on','off'];
export const displayChoices={
 resolution:['profile','native','720','900','1080','1440','2160'],
 fps:['off','30','60','90','120'],
 precision:switchValues,shadows:switchValues,reflections:switchValues,
 antialias:['profile','fxaa','smaa','off'],bloom:switchValues,post:switchValues
};
export function displayOptions(raw){
 return Object.fromEntries(Object.entries(displayChoices).map(([key,values])=>
  [key,values.includes(raw?.[key])?raw[key]:values[0]]));
}

// Keep one undo point only while the automatic configuration is untouched.
export function videoUndo(mode,options,saved){
 const defaults=displayOptions();
 const automatic=(m,o)=>m==='auto'&&Object.keys(defaults).every(k=>o[k]===defaults[k]);
 if(!automatic(mode,options)||!QUALITY_MODES.includes(saved?.mode)||!saved.options)return null;
 const previous=displayOptions(saved.options);
 return automatic(saved.mode,previous)?null:{mode:saved.mode,options:previous};
}

export function videoProfile(mode,auto,options){
 const base=profileFor(mode,auto);
 const level=mode==='auto'?auto:mode;
 const high=level==='ultra'||level==='cinematic';
 const enabled=(key,fallback)=>options[key]==='profile'?fallback:options[key]==='on';
 const reflections=enabled('reflections',high);
 // Mirror faces and the low-angle deck capture use separate budgets.
 const mirrors=options.reflections==='profile'?base:reflections?profileFor(high?level:'cinematic'):profileFor('performance');
 return {
  ...base,reflectorCount:mirrors.reflectorCount,reflectionSize:mirrors.reflectionSize,
  deck:reflections?(level==='ultra'?'ultra':'cinematic'):'performance',
  models:enabled('precision',level==='ultra'),shadows:enabled('shadows',level!=='performance'),
  bloom:enabled('bloom',level!=='performance'),post:enabled('post',true),
  antialias:options.antialias==='profile'?base.antialias:options.antialias
 };
}

// Only the 3D buffer changes. Never change OS display modes or CSS geometry.
// The requested height is approximate for ultrawide windows at the UHD cap.
export function renderSize(profile,choice,dpr,w,h,maxEdge=8192){
 const preset=rasterScale(profile,dpr,w,h);
 const limit=Math.min(Math.sqrt(3840*2160/(w*h)),maxEdge/w,maxEdge/h);
 const native=Math.min(limit,dpr);
 const scale=choice==='profile'?preset.scene:choice==='native'?native:Number(choice)/h;
 const scene=Math.min(scale,limit);
 return {width:Math.max(1,Math.round(w*scene)),height:Math.max(1,Math.round(h*scene)),
  output:choice==='profile'?Math.min(limit,preset.output):Math.min(native,scene)};
}

// Measure sustained play, not a GPU brand. Once a tier proves too slow,
// don't keep trying it every few seconds in the same session.
export function autoTuner(){
 const levels=['performance','balanced','cinematic'];
 let ceiling=2,slow=0,fast=0;
 return function sample(level,fps,limit){
  const target=Math.min(60,Number(limit)||60);
  slow=fps<target*.7?slow+1:0;
  fast=fps>=target*.96?fast+1:0;
  const index=levels.indexOf(level);
  if(slow>=3&&index>0){
   slow=fast=0;
   ceiling=index-1;
   return levels[ceiling];
  }
  if(fast>=8&&index<ceiling){
   slow=fast=0;
   return levels[index+1];
  }
  return level;
 };
}

// Evaluate the default orbit in camera space. A user zoom or a loupe then
// magnifies this *same* composition without the fit fighting the gesture.
export function fitOrbit(camera,point,half,width,height,top,bottom,deltaDistance){
 const focal=height*.5/Math.tan(camera.fov*Math.PI/360);
 let min=Infinity,max=-Infinity,halfWidth=0;
 for(let i=0;i<8;i++){
  const radius=i<4?half:half-.5;
  point.set(i&1?radius:-radius,i<4?0:1.55,i&2?radius:-radius).applyMatrix4(camera.matrixWorldInverse);
  const k=focal/Math.max(1,deltaDistance-point.z);
  const y=-point.y*k;
  halfWidth=Math.max(halfWidth,Math.abs(point.x*k));
  min=Math.min(min,y);max=Math.max(max,y);
 }
 const zoom=Math.min(1.10,(bottom-top)/(max-min),width*.465/halfWidth);
 const offset=(height+zoom*(min+max)-top-bottom)*.5;
 return {zoom,offset};
}
