// Electron reports device-independent pixels, already scaled by Windows.
module.exports=function windowZoom(width,height){
 // Keep a complete laptop layout even below the title bar on scaled
 // displays. Interpolate between desktop sizes instead of 25% jumps.
 const fit=Math.min(width/1093,height/614);
 if(fit<1)return Math.max(.25,fit);
 const ratio=Math.min(width/1920,height/1080);
 return Math.min(2,Math.max(1,1+(ratio-1)*.75,1.25+(ratio-4/3)*1.125));
};
