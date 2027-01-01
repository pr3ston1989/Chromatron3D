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

// Close orbits can put the eye inside the rooftop machinery. Move only
// the near clip, leaving the pan anchor, perspective and aiming ray intact.
// The third row of the *final* view matrix gives negative camera depth.
// Take the closest corner of the entire deck envelope including the outer
// collectors and room for a raised piece, even if the pivot is off centre.
export function clearForeground(camera,zoom,rest,halfBoard){
 const t=Math.max(0,Math.min(1,(rest-zoom)/(.32*rest)));
 const m=camera.matrixWorldInverse.elements;
 const front=-m[14]-(halfBoard+2.35)*(Math.abs(m[2])+Math.abs(m[10]))-2.5*Math.abs(m[6]);
 const near=.1+t*t*(3-2*t)*Math.max(0,Math.min(7.4,front-1.1));
 if(camera.near===near)return;
 camera.near=near;
 camera.updateProjectionMatrix();
}

// Keep OS/browser zoom and international keyboard layouts intact. A bare
// equals key is convenient for laptop keyboards where + needs Shift.
export function zoomDirection({key,code,ctrlKey,altKey,metaKey,isComposing}){
 if(ctrlKey||altKey||metaKey||isComposing)return 0;
 if(key==='+'||key==='='||code==='NumpadAdd')return -1;
 if(key==='-'||key==='−'||code==='NumpadSubtract')return 1;
 return 0;
}

// A temporary optical crop leaves the dolly, orbit and pan untouched.
// The projection matrix changes for picking and reflections as well as the
// visible frame. Hold the crop through pointer-up so a drop cannot shift.
export function createInspection(){
 let active=false,held=false,left=0,top=0;
 let scale=1.85;
 return {
  get active(){return active},
  begin(x,y){
   if(active)return false;
   scale=1.85;
   left=x*(1-1/scale);
   top=y*(1-1/scale);
   active=held=true;
   return true;
  },
  // A tracked ray uses the free part of the view between the HUD and
  // the card. Recover uncropped coordinates first. Fitting each new leg
  // directly prevents drift when stepping back and forth while holding Z.
  frame(points,rect,width){
   if(!active||!held||!points.length||rect.right<=rect.left||rect.bottom<=rect.top)return false;
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
   for(const p of points){
    const x=left+p.x/scale,y=top+p.y/scale;
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    x0=Math.min(x0,x);x1=Math.max(x1,x);
    y0=Math.min(y0,y);y1=Math.max(y1,y);
   }
   scale=Math.min(1.85,(rect.right-rect.left)/Math.max(x1-x0,1),
    (rect.bottom-rect.top)/Math.max(y1-y0,1));
   const span=(x1-x0)*scale/2;
   const centreX=Math.max(rect.left+span,Math.min(width/2,rect.right-span));
   left=(x0+x1)/2-centreX/scale;
   top=(y0+y1)/2-(rect.bottom+rect.top)/(2*scale);
   return true;
  },
  move(dx,dy){
   left-=dx/scale;
   top-=dy/scale;
  },
  release(defer=false){
   held=false;
   if(!active||defer)return false;
   active=false;
   return true;
  },
  finishGesture(){return !held&&this.release()},
  project(camera,width,height,offset){
   const x=active?left:0,y=offset+(active?top:0);
   const w=active?width/scale:width,h=active?height/scale:height;
   const view=camera.view;
   if(!view?.enabled||view.fullWidth!==width||view.fullHeight!==height||
      view.offsetX!==x||view.offsetY!==y||view.width!==w||view.height!==h)
    camera.setViewOffset(width,height,x,y,w,h);
  }
 };
}

// Pan only as far as needed to keep the optical head and the selection
// brackets between the two side cards, the header and the tray. All inputs
// are CSS pixels, including the space occupied by a scaled desktop HUD.
export function revealDestination(foot,top,width,headerBottom,dockTop){
 // Include the outer corners of a highlighted tile at maximum zoom.
 const rail=Math.min(width*.36,width*.29+(dockTop-headerBottom)*.14);
 const pad=(dockTop-headerBottom)*.10;
 const dx=top.x-foot.x,dy=top.y-foot.y;
 const fit=(at,offset,lo,hi)=>{
  const left=lo-Math.min(0,offset),right=hi-Math.max(0,offset);
  if(right<left)return (left+right)/2;
  return Math.min(right,Math.max(left,at));
 };
 const x=fit(foot.x,dx,rail,width-rail);
 const y=fit(foot.y,dy,headerBottom+pad,dockTop-pad);
 return Math.abs(x-foot.x)+Math.abs(y-foot.y)<1?null:{x,y};
}
