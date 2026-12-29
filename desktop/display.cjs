// Windows reports logical pixels. Refit a saved rectangle to the current
// work area, including after a monitor has been unplugged or rescaled.
function windowBounds(saved,work){
 const clip=(v,lo,hi,fallback)=>Math.min(hi,Math.max(lo,Number.isSafeInteger(v)?v:fallback));
 const width=clip(saved?.width,Math.min(980,work.width),work.width,Math.min(1440,Math.floor(work.width*.91)));
 const height=clip(saved?.height,Math.min(560,work.height),work.height,Math.min(900,Math.floor(work.height*.91)));
 return {
  x:clip(saved?.x,work.x,work.x+work.width-width,work.x+Math.round((work.width-width)/2)),
  y:clip(saved?.y,work.y,work.y+work.height-height,work.y+Math.round((work.height-height)/2)),
  width,height,fullscreen:saved?.fullscreen!==false
 };
}
module.exports={windowBounds};
