// The two terminal positions and the midspan saddle are authored with the
// cables in Blender. All coordinates here are local to the inclined line.
export function mountOreRopeway(root){
 const outbound=root.getObjectByName('Loaded_skip'),inbound=root.getObjectByName('Return_skip');
 const outboundOre=outbound.getObjectByName('Outbound_ore'),inboundOre=inbound.getObjectByName('Inbound_ore');
 const wheels=[root.getObjectByName('Drive_sheave'),root.getObjectByName('Tension_sheave')];
 const radius=Math.abs(outbound.position.z-inbound.position.z)*.5;
 const span=inbound.position.x,low=outbound.position.y,rise=inbound.position.y-low;
 const sag=low+rise*.5-root.getObjectByName('Midspan_saddle').position.y;
 for(const moving of [outbound,inbound,...wheels])moving.traverse(part=>{if(part.isMesh)part.castShadow=false});
 function place(skip,u){
  skip.position.x=span*u;
  skip.position.y=low+rise*u-4*sag*u*(1-u);
 }
 return {
  get travel(){return outbound.position.x},
  update(seconds){
   // Each passage has a short dwell at both ends for loading and discharge.
   const leg=seconds/13,phase=leg%1;
   const outward=Math.floor(leg)%2===0;
   const p=Math.min(1,Math.max(0,(phase-.08)/.84));
   const eased=(1-Math.cos(Math.PI*p))*.5,u=outward?eased:1-eased;
   place(outbound,u);
   place(inbound,1-u);
   for(const wheel of wheels)wheel.rotation.y=span*u/radius;
   outboundOre.visible=outward;
   inboundOre.visible=!outward;
  }
 };
}
