// Stroke in model units. The ram starts 0.98 above the billet in the GLB.
export function mountFinishingPress(root){
 const ram=root.getObjectByName('Forging_ram');
 const rest=ram.position.y;
 // The scene shadow map is baked while the press is parked.
 ram.traverse(node=>{if(node.isMesh)node.castShadow=false});
 return {
  get travel(){return rest-ram.position.y},
  update(seconds){
   const t=seconds%6;
   // Lower, hold on the billet, retract slowly, then park until the next cycle.
   const phase=t<1.3?t/1.3:1-(t-1.85)/2.1;
   ram.position.y=rest-.49*(1-Math.cos(Math.PI*Math.min(1,Math.max(0,phase))));
  }
 };
}
