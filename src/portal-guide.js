import {DX,DY} from './optics.js';

export const isPortal=piece=>piece?.type==='teleporter'||piece?.type==='mobileTeleporter';

// A ray skips intervening optics, but stops at the first portal on its
// heading. During a move the old location of the travelling gate is empty.
export function portalExits(pieces,source,cell=source,segments){
 if(!isPortal(source)||!cell||cell.occupied)return [];
 const nearest=Array(8);
 for(const other of pieces){
  if(other===source||other.inTray||!isPortal(other))continue;
  const dx=other.x-cell.x,dy=other.y-cell.y;
  if((!dx&&!dy)||(dx&&dy&&Math.abs(dx)!==Math.abs(dy)))continue;
  const dir=DX.findIndex((x,i)=>x===Math.sign(dx)&&DY[i]===Math.sign(dy));
  const span=Math.max(Math.abs(dx),Math.abs(dy));
  if(!nearest[dir]||nearest[dir].span>span)nearest[dir]={x:other.x,y:other.y,span,dir};
 }
 // A jump is triggered by arrival at either endpoint from its far side.
 // A segment leaving a portal can belong to a different jump entirely.
 if(segments)for(const {x,y,nx,ny} of segments){
  if(nx===cell.x&&ny===cell.y){
   const exit=nearest[DX.findIndex((dx,i)=>dx===nx-x&&DY[i]===ny-y)];
   if(exit)exit.flow|=1;
  }else if(nx-x===Math.sign(cell.x-nx)&&ny-y===Math.sign(cell.y-ny)){
   const peer=nearest[DX.findIndex((dx,i)=>dx===x-nx&&DY[i]===y-ny)];
   if(peer&&peer.x===nx&&peer.y===ny)peer.flow|=2;
  }
 }
 return nearest.filter(Boolean);
}

export function portalLabel(exits,language){
 if(!exits.length)return language==='pl'?'Brak portalu w linii':'No portal in line';
 const headings=language==='pl'?['Możliwe wyjścia','Światło do','Światło z','W obie strony']:
  ['Possible exits','Light to','Light from','Both ways'];
 const lines=[];
 for(const flow of [2,1,3,0]){
  const cells=exits.filter(p=>(p.flow??0)===flow);
  if(cells.length)lines.push(headings[flow]+' '+cells.map(p=>'('+p.x+',\u00a0'+p.y+')').join(' · '));
 }
 return lines.join('\n');
}

// A single transparent pass under the beams. Distances are in tiles, so
// the guide has the same dash pitch on diagonals and straight lines.
export function createPortalGuide(THREE,parent,grid,tile){
 const half=(grid-1)/2;
 const spans=new THREE.InstancedBufferAttribute(new Float32Array(17),1);
 const flow=new THREE.InstancedBufferAttribute(new Float32Array(17),1);
 flow.setUsage(THREE.DynamicDrawUsage);
 spans.setUsage(THREE.DynamicDrawUsage);
 const plane=new THREE.PlaneGeometry(1,1);
 plane.rotateX(-Math.PI/2);
 plane.setAttribute('span',spans);
 plane.setAttribute('traffic',flow);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float span;
   attribute float traffic;
   varying float link;
   varying vec2 coord;
   varying float lengthCells;
   void main(){
    coord=uv-.5;
    lengthCells=span;
    link=traffic;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 coord;
   varying float lengthCells;
   varying float link;
   void main(){
    vec2 p=abs(coord);
    float d;
    if(lengthCells>0.){
     float t=coord.x*lengthCells;
     if(link>.5){
      // Repeated arrowheads survive a wall occluding the middle of
      // the line. Two-way traffic gets two offset rows.
      float signX=link>2.5?sign(coord.y):link>1.5?-1.:1.;
      float crossAxis=link>2.5?abs(p.y-.116):p.y;
      float tip=fract(t*signX*1.35+.5)-.5;
      d=max(abs(tip-.09+crossAxis*1.63)*.48-.029,crossAxis-.104);
     }else{
      float dash=abs(fract(t*2.+.5)-.5);
      d=max((dash-.20)*.50,p.y-.023);
     }
    }else{
     float edge=max(p.x,p.y);
     d=max(abs(edge-.449)-.019,.194-min(p.x,p.y));
    }
    float aa=clamp(fwidth(d),.006,.055);
    float line=1.-smoothstep(-.5*aa,.5*aa,d);
    float band=1.-smoothstep(.028,.028+aa,d);
    vec3 fill=link>.5?vec3(.31,1.,.84):vec3(.88,.63,1.);
    gl_FragColor=vec4(mix(vec3(.045,.009,.12),fill,line),band*.93);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new THREE.InstancedMesh(plane,material,17);
 mesh.name='portal-alignment';
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;mesh.renderOrder=15;
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 parent.add(mesh);
 const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
 let result,rays,source,x,y,exits=[];
 function stamp(cx,cy,angle=0,span=0,direction=0){
  matrix.makeRotationY(angle).scale(scale.set(tile*(span||1),1,tile));
  matrix.setPosition((cx-half)*tile,.068,(cy-half)*tile);
  spans.setX(mesh.count,span);
  flow.setX(mesh.count,direction);
  mesh.setMatrixAt(mesh.count++,matrix);
 }
 function show(board,pieces,part,cell,segments=board?.segments){
  if(!isPortal(part)||!cell||cell.occupied){
   source=result=rays=null;mesh.visible=false;mesh.count=0;
   return;
  }
  if(board===result&&segments===rays&&source===part&&cell.x===x&&cell.y===y)return;
  result=board;rays=segments;source=part;x=cell.x;y=cell.y;
  exits=portalExits(pieces,part,cell,segments);
  mesh.visible=exits.length>0;
  mesh.count=0;
  if(!mesh.visible)return;
  stamp(x,y);
  for(const end of exits){
   stamp(end.x,end.y,0,0,end.flow);
   if(end.span<=1)continue;
   const dx=end.x-x,dy=end.y-y;
   const length=(end.span-1)*Math.hypot(DX[end.dir],DY[end.dir]);
   stamp((x+end.x)/2,(y+end.y)/2,-Math.atan2(dy,dx),length,end.flow);
  }
  spans.needsUpdate=true;
  flow.needsUpdate=true;
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {mesh,show,get count(){return mesh.visible?exits.length:0},dispose(){
  parent.remove(mesh);mesh.dispose();plane.dispose();material.dispose();
 }};
}
