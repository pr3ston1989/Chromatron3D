import test from 'node:test';
import assert from 'node:assert/strict';
import {createDesktopFraming} from '../src/desktop-framing.js';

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
