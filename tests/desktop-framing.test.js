import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {createDesktopFraming,createInspection,zoomDirection,revealDestination} from '../src/desktop-framing.js';

test('inspection preserves the pointer ray and the original projection during a drag and after release',()=>{
 for(const [w,h] of [[1093,614],[1280,720],[1366,768],[2560,1440],[3840,2160]]){
  const view=createInspection(),camera=new PerspectiveCamera(38,w/h,.05,400);
  const x=.29*w,y=.74*h,offset=.13*h;
  const project=()=>view.project(camera,w,h,offset);
  const ray=()=>new Vector3(2*x/w-1,1-2*y/h,.5).unproject(camera);
  project();
  const initial=camera.projectionMatrix.clone(),point=ray();
  assert.ok(view.begin(x,y));
  assert.ok(!view.begin(w-x,h-y));
  project();
  assert.ok(Math.abs(camera.view.width*1.85-w)<1e-6);
  assert.ok(ray().distanceTo(point)<1e-6);
  assert.ok(!view.finishGesture());
  view.move(40,-19);project();
  const tracked=point.clone().project(camera);
  assert.ok(Math.abs((tracked.x+1)*w/2-x-40)<1e-6);
  assert.ok(Math.abs((1-tracked.y)*h/2-y+19)<1e-6);
  assert.equal(view.release(true),false);
  assert.equal(view.active,true);
  assert.ok(view.finishGesture());
  project();
  assert.ok(initial.equals(camera.projectionMatrix));
 }
});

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

test('fit each new leg from the base projection, then release to the exact original camera',()=>{
 for(const [w,h] of [[1093,614],[1280,720],[1366,768],[1920,1080],[2560,1440],[3840,2160]]){
  const view=createInspection(),camera=new PerspectiveCamera(38,w/h,.05,400);
  const project=()=>view.project(camera,w,h,h*.08);
  const onScreen=p=>{const v=p.clone().project(camera);return {x:(1+v.x)*w/2,y:(1-v.y)*h/2}};
  const safe={left:w*.04,right:w*.72,top:h*.2,bottom:h*.82};
  const long=[new Vector3(-9,-7,-24),new Vector3(12,9,-21)];
  const short=[new Vector3(-6,2,-23),new Vector3(-3,4,-21)];
  project();
  const original=camera.projectionMatrix.clone();
  assert.ok(!view.frame([onScreen(long[0])],safe,w));
  view.begin(w*.92,h*.14);project();
  let reference;
  for(let i=0;i<18;i++){
   const pair=i%2?short:long;
   assert.ok(view.frame(pair.map(onScreen),safe,w));project();
   for(const p of pair){
    const {x,y}=onScreen(p);
    assert.ok(x>=safe.left-1e-6&&x<=safe.right+1e-6&&y>=safe.top-1e-6&&y<=safe.bottom+1e-6);
   }
   if(i%2)assert.ok(Math.abs(camera.view.width*1.85-w)<1e-6);
   else{
    reference??=camera.projectionMatrix.clone();
    camera.projectionMatrix.elements.forEach((v,j)=>assert.ok(Math.abs(v-reference.elements[j])<1e-9));
   }
  }
  assert.ok(!view.frame([],safe,w));
  assert.ok(!view.frame([{x:NaN,y:0}],safe,w));
  assert.ok(!view.release(true));
  assert.ok(!view.frame(long.map(onScreen),safe,w),'drag held through release');
  assert.ok(view.finishGesture());project();
  assert.ok(original.equals(camera.projectionMatrix));
  view.begin(1,1);project();
  assert.ok(Math.abs(camera.view.width*1.85-w)<1e-6);
 }
});
