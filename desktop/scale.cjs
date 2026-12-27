// Electron reports device-independent pixels, already scaled by Windows.
module.exports=function windowZoom(width,height){
 return Math.max(1,Math.min(2,Math.floor(Math.min(width/1920,height/1080)*4)/4));
};
