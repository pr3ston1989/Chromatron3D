/**
 * Selected-mirror beam direction guides.
 * Uses current traced segments only: does not reveal moves or invent solutions.
 */
export function classifyMirrorSegments(selected,segments){
 if(!selected || selected.inTray || !['mirror','bender','splitter'].includes(selected.type))return {incoming:[],outgoing:[]};
 return {
  incoming:segments.filter(s=>s.nx===selected.x && s.ny===selected.y),
  outgoing:segments.filter(s=>s.x===selected.x && s.y===selected.y)
 };
}

// Keep at most four markers per direction in the board's overlay. Repeated
// wheel ticks update transforms without disposing Three's shared cone mesh.
export function createSelectionGuides(THREE,group,point){
 const markers=[];
 function markerAt(index){
  if(!markers[index]){
   const marker=new THREE.ArrowHelper();
   marker.line.material.transparent=true;
   marker.line.material.opacity=.75;
   marker.renderOrder=20;
   markers[index]=marker;
  }
  return markers[index];
 }
 function show(selected,segments){
  const streams=classifyMirrorSegments(selected,segments);
  let count=0;
  function arrows(rays,color,from){
   for(let i=0;i<Math.min(4,rays.length);i++){
    const seg=rays[i];
    const a=point(seg.x,seg.y,1.27),dir=point(seg.nx,seg.ny,1.27).sub(a);
    const length=dir.length();
    if(length<.01)continue;
    dir.normalize();
    const marker=markerAt(count++);
    marker.setColor(color);
    marker.setDirection(dir);
    marker.setLength(length*.36,length*.14,length*.065);
    marker.position.copy(a).addScaledVector(dir,length*from);
    if(!marker.parent)group.add(marker);
   }
  }
  arrows(streams.incoming,0x8cf8d4,.17);
  arrows(streams.outgoing,0xffcd86,.15);
  for(let i=count;i<markers.length;i++)markers[i].removeFromParent();
 }
 function dispose(){
  for(const arrow of markers){
   arrow.removeFromParent();
   arrow.line.material.dispose();
   arrow.cone.material.dispose();
  }
  // The helpers use the same two BufferGeometry objects.
  markers[0]?.line.geometry.dispose();
  markers[0]?.cone.geometry.dispose();
  markers.length=0;
 }
 return {show,dispose,sample:()=>markerAt(0)};
}
