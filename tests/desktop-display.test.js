import test from 'node:test';
import assert from 'node:assert/strict';
import display from '../desktop/display.cjs';
const {windowBounds}=display;
for(const [width,height] of [[1366,768],[1280,720],[1093,614],[960,540]]){
 test('Windows restores a playable rectangle at '+width+'x'+height,()=>{
  const area={x:0,y:0,width,height:height-40};
  const initial=windowBounds(null,area);
  assert.equal(initial.fullscreen,true);
  for(const size of [initial,windowBounds({x:8192,y:-1080,width:3840,height:2160},area),windowBounds({width:-1,height:0,x:null,y:'bad'},area)]){
   assert.ok(size.x>=0&&size.x+size.width<=width&&size.width>=Math.min(width,980));
   assert.ok(size.y>=0&&size.y+size.height<=area.height&&size.height>=Math.min(area.height,560));
  }
 });
}
test('Windows remembers a window on a secondary display left of the primary',()=>{
 const original={x:-1800,y:48,width:1470,height:834,fullscreen:false};
 assert.deepEqual(windowBounds(original,{x:-1920,y:0,width:1920,height:1040}),original);
});
