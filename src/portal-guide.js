import {DX,DY} from './optics.js';

export const isPortal=piece=>piece?.type==='teleporter'||piece?.type==='mobileTeleporter';

// A ray skips intervening optics, but stops at the first portal on its
// heading. During a move the old location of the travelling gate is empty.
export function portalExits(pieces,source,cell=source){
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
 return nearest.filter(Boolean);
}

export function portalLabel(exits,language){
 if(!exits.length)return language==='pl'?'Brak portalu w linii':'No portal in line';
 const address=exits.map(p=>'('+p.x+', '+p.y+')').join(' · ');
 return (language==='pl'?'Możliwe wyjścia  ':'Possible exits  ')+address;
}

// A single transparent pass under the beams. Distances are in tiles, so
// the guide has the same dash pitch on diagonals and straight lines.
export function createPortalGuide(THREE,parent,grid,tile){
 const half=(grid-1)/2;
 const spans=new THREE.InstancedBufferAttribute(new Float32Array(17),1);
 spans.setUsage(THREE.DynamicDrawUsage);
 const plane=new THREE.PlaneGeometry(1,1);
 plane.rotateX(-Math.PI/2);
 plane.setAttribute('span',spans);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float span;
   varying vec2 coord;
   varying float lengthCells;
   void main(){
    coord=uv-.5;
    lengthCells=span;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 coord;
   varying float lengthCells;
   void main(){
    vec2 p=abs(coord);
    float d;
    if(lengthCells>0.){
     float t=coord.x*lengthCells;
     float dash=abs(fract(t*2.+.5)-.5);
     d=max((dash-.20)*.50,p.y-.023);
    }else{
     float edge=max(p.x,p.y);
     d=max(abs(edge-.449)-.019,.194-min(p.x,p.y));
    }
    float aa=clamp(fwidth(d),.006,.055);
    float line=1.-smoothstep(-.5*aa,.5*aa,d);
    float band=1.-smoothstep(.028,.028+aa,d);
    gl_FragColor=vec4(mix(vec3(.045,.009,.12),vec3(.88,.63,1.),line),band*.93);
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
 let result,source,x,y,exits=[];
 function stamp(cx,cy,angle=0,span=0){
  matrix.makeRotationY(angle).scale(scale.set(tile*(span||1),1,tile));
  matrix.setPosition((cx-half)*tile,.068,(cy-half)*tile);
  spans.setX(mesh.count,span);
  mesh.setMatrixAt(mesh.count++,matrix);
 }
 function show(board,pieces,part,cell){
  if(!isPortal(part)||!cell||cell.occupied){
   source=null;mesh.visible=false;mesh.count=0;
   return;
  }
  if(board===result&&source===part&&cell.x===x&&cell.y===y)return;
  result=board;source=part;x=cell.x;y=cell.y;
  exits=portalExits(pieces,part,cell);
  mesh.visible=exits.length>0;
  mesh.count=0;
  if(!mesh.visible)return;
  stamp(x,y);
  for(const end of exits){
   stamp(end.x,end.y);
   if(end.span<=1)continue;
   const dx=end.x-x,dy=end.y-y;
   const length=(end.span-1)*Math.hypot(DX[end.dir],DY[end.dir]);
   stamp((x+end.x)/2,(y+end.y)/2,-Math.atan2(dy,dx),length);
  }
  spans.needsUpdate=true;
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {mesh,show,get count(){return mesh.visible?exits.length:0},dispose(){
  parent.remove(mesh);mesh.dispose();plane.dispose();material.dispose();
 }};
}
