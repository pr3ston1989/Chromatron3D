import {Box3} from 'three';

// The level keeps a static directional PCF map. During play only the
// instruments move. Clip BOTH the clear and the raster to the union of
// the old and new silhouettes. Keep submitting all overlapping casters,
// including architecture behind the removed instrument.
export function opticShadowWindow(renderer,light,group){
 const dirty=new Set(),last=new WeakMap(),area=new Box3();
 let requested=false;
 function touch(body){dirty.add(body)}
 function settle(tween){
  touch(tween.kind==='rotate'?tween.object.parent:tween.object);
  requested=true;
 }
 function record(body){
  if(!body)return;
  let box=last.get(body);
  if(box)area.union(box);
  if(body.parent!==group){last.delete(body);return}
  if(!box){box=new Box3();last.set(body,box)}
  // Include all children even when the visible receivers are instanced.
  // Box3 updates the nested head and foot matrices before the next draw.
  area.union(box.setFromObject(body));
 }
 function prepare(tweens){
  const state=renderer.shadowMap;
  const {map,matrix}=light.shadow;
  if(!state.enabled){dirty.clear();requested=false;return}
  if(!state.needsUpdate&&!requested)return;
  area.makeEmpty();
  if(state.needsUpdate||!map||state.autoUpdate){
   // A new level, light rig, model refresh or resolution always wins.
   for(const body of group.children)if(body.userData.piece)record(body);
  }else{
   // A second move can interrupt the first tween before its final frame.
   for(const t of tweens)touch(t.kind==='rotate'?t.object.parent:t.object);
   for(const body of dirty)record(body);
   if(!area.isEmpty()){
    area.applyMatrix4(matrix);
    // matrix maps to [0,1] in both axes. Guard rounding at texel edges.
    const x=Math.max(0,Math.floor(area.min.x*map.width)-2);
    const y=Math.max(0,Math.floor(area.min.y*map.height)-2);
    const right=Math.min(map.width,Math.ceil(area.max.x*map.width)+2);
    const top=Math.min(map.height,Math.ceil(area.max.y*map.height)+2);
    if(right>x&&top>y&&right-x<=map.width&&top-y<=map.height){
     map.scissor.set(x,y,right-x,top-y);
     map.scissorTest=true;
    }
   }
  }
  state.needsUpdate=true;
  requested=false;
  dirty.clear();
  return map?.scissorTest?map:null;
 }
 return {touch,settle,request(){requested=true},prepare};
}
