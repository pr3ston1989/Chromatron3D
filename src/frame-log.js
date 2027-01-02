// Intervals between frames presented by the game loop, including the
// chosen FPS cap. Menu time and intentional still frames are excluded.
export function createFrameLog(size=360){
 const values=new Float64Array(size);
 let next=0,count=0,previous=null;
 return {
  sample(time){
   if(previous!==null&&time>previous){
    values[next]=time-previous;
    next=(next+1)%size;
    count=Math.min(size,count+1);
   }
   previous=time;
  },
  pause(){previous=null},
  clear(){next=count=0;previous=null},
  summary(){
   if(!count)return null;
   // Sort a copy only when the player opens diagnostics.
   const copy=values.slice(0,count).sort();
   return {count,median:copy[Math.ceil(.50*count)-1],p95:copy[Math.ceil(.95*count)-1],
    worst:copy[count-1],long:copy.filter(ms=>ms>50).length};
  }
 };
}
