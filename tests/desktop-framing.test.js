import test from 'node:test';
import assert from 'node:assert/strict';
import {createDesktopFraming,zoomDirection,revealDestination} from '../src/desktop-framing.js';

test('zoom shortcuts leave browser shortcuts alone and accept keypad keys',()=>{
 assert.equal(zoomDirection({key:'+',shiftKey:true}),-1);
 assert.equal(zoomDirection({key:'='}),-1);
 assert.equal(zoomDirection({key:'-'}),1);
 assert.equal(zoomDirection({code:'NumpadAdd'}),-1);
 assert.equal(zoomDirection({code:'NumpadSubtract'}),1);
 for(const mod of ['metaKey','ctrlKey','altKey','isComposing']){
  assert.equal(zoomDirection({key:'-',[mod]:true}),0);
 }
});

test('keyboard pan protects the optic from both HUD cards without moving a centred tile',()=>{
 for(const [w,h,s] of [[1093,614,1],[1280,720,1],[1366,768,1],[1920,1080,1],[2560,1440,1.25],[3840,2160,1.85]]){
  const reveal=(x,y)=>revealDestination({x,y},{x:x+34*s,y:y-58*s},w,52*s,h-94*s);
  assert.equal(reveal(w/2,h/2),null);
  const a=reveal(0,0),b=reveal(w,h);
  assert.ok(a.x>=308*s+64*s&&a.y>110*s);
  assert.ok(w-b.x>=372*s&&h-b.y>100*s);
  assert.equal(reveal(a.x,a.y),null);
  assert.equal(reveal(b.x,b.y),null);
 }
});

test('desktop zoom follows a world point through eased frames and recedes to the original centre',()=>{
 const {orbit,top}=createDesktopFraming(44,9.75);
 orbit.focus({x:8,z:-6},302,178);
 for(const d of [42,38,33,26,22]){
  orbit.zoom(d+1,d,(x,y)=>{
   assert.deepEqual([x,y],[302,178]);
   return {x:8*d/44,z:-6*d/44};
  });
  assert.equal(orbit.x,8-8*d/44);
  assert.equal(orbit.z,-6+6*d/44);
 }
 assert.equal(top.x,0);
 orbit.zoom(22,33);
 assert.deepEqual([orbit.x,orbit.z],[2,-1.5]);
 orbit.zoom(33,50);
 assert.deepEqual([orbit.x,orbit.z],[0,0]);
});
test('cursor over scenery cannot pull the board out of reach, panning is limited and views are independent',()=>{
 const views=createDesktopFraming(44,9.75);
 views.top.focus({x:-10,z:-6},0,24);
 views.top.zoom(44,28,()=>assert.fail('outside deck'));
 assert.equal(views.top.x,0);
 views.top.drag({x:7,z:-4},{x:-12,z:12});
 views.top.drag(null,{x:1,z:1});
 assert.deepEqual([views.top.x,views.top.z],[9.75,-9.75]);
 assert.deepEqual([views.orbit.x,views.orbit.z],[0,0]);
 views.clear();
 assert.deepEqual([views.top.x,views.top.z],[0,0]);
});
