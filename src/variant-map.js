import {COLORS,movable} from './optics.js';

// Draw a compact, plan-view diagram from the completed trace. Endpoints
// are half a cell outside the last centre. Merge opposite traversals of
// the same segment just as the main beam display does.
export function mapBeams({segments,boundaryHits}){
 const paths=new Map();
 for(const list of [segments,boundaryHits])for(const s of list){
  const i=s.x+s.y*32,j=s.nx+s.ny*32;
  const key=Math.min(i,j)*1024+Math.max(i,j);
  const path=paths.get(key);
  if(path)path.color|=s.color;
  else paths.set(key,{...s});
 }
 return paths.values();
}

export const colors=['#142236','#ff5057','#50f98b','#ffdd50','#6796ff','#ff67ed','#47efff','#f4faff'];
export function layoutMap(pieces,result,delta,canvas=document.createElement('canvas')){
 canvas.setAttribute('aria-hidden','true');
 if(canvas.width!==480||canvas.height!==480)canvas.width=canvas.height=480;
 const c=canvas.getContext('2d');
 c.resetTransform();
 c.clearRect(0,0,480,480);
 c.scale(30,30);
 c.translate(1,1);
 const line=(x,y,nx,ny,w,color)=>{
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny);c.stroke();
 };
 const dot=(r,color)=>{
  c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
 };
 c.lineCap='round';
 for(let i=-.5;i<15;i++){
  const tint=i===-.5||i===14.5?'#4b6986':'#203c55';
  line(i,-.5,i,14.5,.04,tint);line(-.5,i,14.5,i,.04,tint);
 }
 if(!result.truncated)for(const {x,y,nx,ny,color} of mapBeams(result)){
  line(x,y,nx,ny,.38,COLORS[color]+'30');line(x,y,nx,ny,.125,colors[color]);
 }
 for(const p of pieces){
  if(p.inTray)continue;
  c.save();
  c.translate(p.x,p.y);
  const light=colors[p.color]??'#a9d8fa';
  if(p.type==='target'){
   const active=!result.truncated&&(result.received.get(p.id)??0)===p.color;
   dot(.46,active?'#fff':'#071425');dot(.37,p.color?light:'#7a889b');
   dot(active ? .21 : .255,active?'#fff':'#071425');
  }else if(p.type==='wall'){
   c.fillStyle='#455a71';c.fillRect(-.44,-.44,.88,.88);
  }else{
   const source=p.type==='laser';
   c.rotate((p.rot-2)*Math.PI/4);
   dot(.38,'#091625');
   if(source){
    dot(.32,light);
    line(0,0,.4,0,.12,'#fff');
   }else{
    const body=p.coupling?'#ffc974':movable.has(p.type)?'#bbdaef':'#668199';
    line(-.3,0,.3,0,.22,p.type==='filter'?light:body);
    line(0,0,0,.23,.09,body);
   }
  }
  c.restore();
 }
 // Keep the centre clear so a highlighted mirror still shows its angle.
 for(const cell of delta){
  const x=cell%15,y=Math.floor(cell/15);
  for(const s of [-1,1]){
   const a=x+s*.41,b=y+s*.41;
   line(a,b,a-s*.28,b,.105,'#ffcb71');
   line(a,b,a,b-s*.28,.105,'#ffcb71');
  }
 }
 return canvas;
}
