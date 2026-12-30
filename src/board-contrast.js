// Meter the canonical spans, once per trace. Half-cell samples catch two
// diagonals meeting between tiles. Axis bits keep reversed light, additive
// colours and adjacent segments from turning one line into a crossing.
const side=15, pitch=side*2-1;
export function boardContrast(spans,pieces,receivers){
 const axes=new Uint8Array(pitch*pitch);
 const density=new Uint8Array(side*side);
 let field=0,intersections=0;
 for(const {x,y,nx,ny} of spans){
  const dx=Math.sign(nx-x),dy=Math.sign(ny-y);
  const length=Math.max(Math.abs(nx-x),Math.abs(ny-y));
  field+=length;
  const axis=!dx?1:!dy?2:dx===dy?4:8;
  for(let i=0;i<=2*length;i++){
   const u=2*x+i*dx,v=2*y+i*dy;
   if(u<0||u>=pitch||v<0||v>=pitch)continue;
   axes[u+pitch*v]|=axis;
  }
 }
 // Discard the turns inside devices, but retain the cost of a bank of
 // adjacent instruments. The tray and its size play no role here.
 let sockets=0;
 for(const p of pieces){
  if(p.inTray)continue;
  axes[2*(p.x+pitch*p.y)]=0;
  sockets++;
 }
 for(let i=0;i<axes.length;i++){
  const mask=axes[i];
  if(!mask)continue;
  const x=i%pitch,y=(i-x)/pitch;
  const cross=(mask&(mask-1))!==0;
  if(cross)intersections++;
  if(!cross&&((x|y)&1))continue;
  for(let v=y>>1;v<=(y+1)>>1;v++)
   for(let u=x>>1;u<=(x+1)>>1;u++){
    const j=u+side*v;
    density[j]=Math.max(density[j],cross?255:105);
   }
 }
 const load=field+1.6*receivers+1.55*Math.max(0,sockets-19)+3.6*intersections;
 const t=Math.max(0,Math.min(1,(load-60)/150));
 return {crowding:t*t*(3-2*t),density};
}
