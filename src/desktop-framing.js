// Camera offsets are measured in the plane of the deck. Apply them after
// composing each biome's angle and focus. This also handles perspective
// foreshortening and the vertical shift used to clear the equipment tray.
export function createDesktopFraming(distance,limit){
 const clamp=v=>Math.min(limit,Math.max(-limit,v));
 function view(){
  let x=0,z=0,anchor=null;
  return {
   get x(){return x},get z(){return z},
   focus(point,cx,cy){
    anchor=point&&Math.abs(point.x)<=limit&&Math.abs(point.z)<=limit
     ?{x:point.x,z:point.z,cx,cy}:null;
   },
   // Project through the unshifted camera, then translate parallel to
   // the deck. Always use the original anchor, even on an eased zoom.
   zoom(previous,next,project){
    if(next>=distance){x=z=0;return}
    if(next>previous){
     const weight=(distance-next)/(distance-previous);
     x*=weight;z*=weight;
    }else if(anchor){
     const hit=project(anchor.cx,anchor.cy);
     if(!hit)return;
     x=clamp(anchor.x-hit.x);
     z=clamp(anchor.z-hit.z);
    }
   },
   drag(start,hit){
    if(!start||!hit)return;
    x=clamp(x+start.x-hit.x);
    z=clamp(z+start.z-hit.z);
   },
   clear(){x=z=0;anchor=null}
  };
 }
 const orbit=view(),top=view();
 return {orbit,top,clear(){orbit.clear();top.clear()}};
}
