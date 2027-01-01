import {glyphs} from './board-symbols.js';
import {colors} from './variant-map.js';
import {lightRoutes} from './light-map.js';

// The canvas and the interactive receiver buttons share a 17-unit frame,
// with one unit of margin for the zero-based coordinate labels.
export const mapPercent=cell=>(cell+1.5)*100/17+'%';
const icons=new Map();
function instrument(c,p,mask){
 c.save();
 c.translate(p.x,p.y);
 const laser=p.type==='laser',glass=p.type==='filter';
 const color=laser||glass?colors[p.color]:p.coupling?'#ffc971':'#c4d7ed';
 if(laser&&!(p.color&mask))c.globalAlpha=.48;
 c.fillStyle=p.type==='wall'?'#324861':'#0a1a2e';
 c.strokeStyle=laser||glass?color:'#45637e';c.lineWidth=.046;
 c.beginPath();c.roundRect(-.38,-.38,.76,.76,.13);c.fill();c.stroke();
 c.strokeStyle=p.type==='wall'?'#8aa5bc':color;
 if(p.type==='mirror'||p.type==='dualReflector'||p.type==='bender'||glass){
  c.rotate((p.rot-2)*Math.PI/4);
  if(p.type==='bender')c.rotate(-Math.PI/8);
  c.lineWidth=.104;
  c.beginPath();c.moveTo(-.26,0);c.lineTo(.26,0);c.stroke();
  // The reflecting face receives light travelling along rot+2.
  c.lineWidth=.075;
  c.beginPath();
  if(p.type==='dualReflector'||glass){c.moveTo(-.26,.15);c.lineTo(.26,.15)}
  else{c.moveTo(0,0);c.lineTo(0,-.17)}
  c.stroke();
 }else if(glyphs[p.type]){
  if(laser||p.type==='spectralSwitch')c.rotate(p.rot*Math.PI/4);
  c.scale(.044,.044);c.translate(-8,-8);c.lineWidth=1.85;
  if(!icons.has(p.type))icons.set(p.type,new Path2D(glyphs[p.type]));
  const icon=icons.get(p.type);
  if(laser){c.fillStyle=color;c.fill(icon)}
  c.stroke(icon);
 }
 c.restore();
}

export function drawLightChart(canvas,{saved,result},mask){
 const c=canvas.getContext('2d'),scale=canvas.width/17;
 c.setTransform(scale,0,0,scale,1.5*scale,1.5*scale);
 c.clearRect(-1.5,-1.5,17,17);
 c.lineCap=c.lineJoin='round';
 const line=(x,y,u,v,width,color)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
 };
 c.font='600 .39px system-ui';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#809eb8';
 for(let i=0;i<15;i++){
  c.fillText(i,i,-.98);c.fillText(i,-1,i);
  c.fillText(i,i,15.02);c.fillText(i,15,i);
 }
 for(let i=0;i<=15;i++){
  const ink=i%5?'#1e3952':'#375776',j=i-.5;
  line(-.5,j,14.5,j,.023,ink);line(j,-.5,j,14.5,.023,ink);
 }
 for(const {x,y,nx,ny,color,paired} of lightRoutes(result,mask)){
  const length=Math.hypot(ny-y,nx-x),tone=colors[color];
  c.save();
  c.translate(x,y);c.rotate(Math.atan2(ny-y,nx-x));
  if(paired)c.translate(0,.122);
  line(0,0,length,0,paired ? .19 : .29,tone+'25');
  line(0,0,length,0,paired ? .071 : .088,tone);
  const count=Math.ceil(length/4);
  for(let n=0;n<count&&length>.8;n++){
   const steps=Math.max(Math.abs(nx-x),Math.abs(ny-y));
   const at=(Math.floor((n+.5)*steps/count)+.5)*length/steps;
   const h=paired ? .083 : .126;
   c.beginPath();c.moveTo(at-h,-h);c.lineTo(at+h*.48,0);c.lineTo(at-h,h);
   c.strokeStyle='#071424';c.lineWidth=.15;c.stroke();
   c.strokeStyle=tone;c.lineWidth=.074;c.stroke();
  }
  c.restore();
 }
 for(const p of saved)if(!p.inTray&&p.type!=='target')instrument(c,p,mask);
}
