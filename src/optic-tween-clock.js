/**
 * A render frame can be delayed for seconds in a background tab or when the
 * GPU is overloaded. Ensure optical hardware finishes its visual transition
 * even if requestAnimationFrame is stalled. Logical optics are never delayed.
 *
 * Browser scheduling is injected so this module stays deterministic in tests.
 */
export function applyOpticTween(tween,progress) {
 const amount=Math.max(0,Math.min(1,progress));
 if(tween.kind==='move'){
  tween.object.position.copy(tween.from).lerp(tween.to,amount);
  if(tween.lane&&amount>0&&amount<1){
   // Mirrored arcs keep two exchanging models apart at the midpoint.
   const {from,to,object}=tween;
   const dx=to.x-from.x,dz=to.z-from.z;
   const arc=Math.sin(amount*Math.PI)*tween.lane;
   const side=arc/Math.hypot(dx,dz);
   object.position.x-=dz*side;
   object.position.z+=dx*side;
   object.position.y+=arc*.38;
  }
 }else if(tween.kind==='rotate'){
  tween.object.rotation.y=tween.from+(tween.to-tween.from)*amount;
  if(tween.footprint) tween.footprint.rotation.y=tween.object.rotation.y;
 }else if(tween.kind==='appear'){
  tween.object.position.y=tween.toY-.18*(1-amount);
  tween.object.scale.setScalar(.62+.38*amount);
 }
}
export function separateExchange(tweens,now,tileSize){
 const moves=tweens.filter(t=>t.start===now&&t.kind==='move');
 if(moves.length!==2)return;
 const [a,b]=moves;
 if(a.from.x===a.to.x&&a.from.z===a.to.z)return;
 if(a.from.equals(b.to)&&b.from.equals(a.to))a.lane=b.lane=.48*tileSize;
}
export function enqueueOpticTween(tweens,tween,schedule,onTimeout) {
 if(typeof schedule!=='function')throw new TypeError('A scheduler is required');
 tweens.push(tween);
 // At normal frame rates the RAF loop finishes and removes this tween first.
 // On a stuck renderer the lightweight timer settles the same final pose.
 schedule(()=>{
  const index=tweens.indexOf(tween);
  if(index===-1)return;
  applyOpticTween(tween,1);
  tweens.splice(index,1);
  onTimeout?.(tween);
 },Math.max(0,tween.duration)+50);
 return tween;
}
