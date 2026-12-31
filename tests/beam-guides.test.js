import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {classifyMirrorSegments,createSelectionGuides} from '../src/beam-guides.js';

test('guide reuse restores direction, size and incoming tint after a dark turn',()=>{
 const group=new THREE.Group();
 const markers=createSelectionGuides(THREE,group,(x,y,h)=>new THREE.Vector3(x,h,y));
 const optic={type:'mirror',x:3,y:4};
 const edge={x:3,y:4,nx:4,ny:4};
 markers.show(optic,[edge]);
 const first=group.children[0];
 assert.equal(first.line.material.color.getHex(),0xffcd86);
 const scale=first.cone.scale.y;
 markers.show(null,[edge]);
 assert.equal(group.children.length,0);
 const incoming={x:2,y:3,nx:3,ny:4};
 markers.show(optic,[incoming,edge]);
 assert.equal(group.children[0],first);
 assert.equal(first.cone.material.color.getHex(),0x8cf8d4);
 assert.ok(Math.abs(first.cone.scale.y/scale-Math.SQRT2)<1e-6);
 assert.ok(first.position.distanceTo(new THREE.Vector3(2.17,1.27,3.17))<1e-6);
 const second=group.children[1];
 markers.show(optic,[incoming]);
 let retired=0;
 second.line.material.addEventListener('dispose',()=>retired++);
 first.cone.geometry.addEventListener('dispose',()=>retired++);
 markers.dispose();
 markers.dispose();
 assert.equal(retired,2);
 assert.equal(group.children.length,0);
});
test('mirror guides label actual incoming/outgoing traced segments',()=>{
 const optic={type:'mirror',x:7,y:7,rot:1};
 const rays=[
  {x:6,y:7,nx:7,ny:7,color:4},
  {x:7,y:7,nx:7,ny:6,color:4},
  {x:4,y:5,nx:4,ny:4,color:1}
 ];
 const view=classifyMirrorSegments(optic,rays);
 assert.equal(view.incoming.length,1);assert.equal(view.outgoing.length,1);
 assert.deepEqual(view.incoming[0],rays[0]);
 assert.deepEqual(view.outgoing[0],rays[1]);
});
test('a mirror struck from its dark back has no outgoing guide',()=>{
 const optic={type:'mirror',x:7,y:7,rot:3};
 const rays=[{x:6,y:7,nx:7,ny:7,color:4}];
 const view=classifyMirrorSegments(optic,rays);
 assert.equal(view.incoming.length,1);assert.equal(view.outgoing.length,0);
});
test('unplaced and unrelated optics do not show guides',()=>{
 assert.deepEqual(classifyMirrorSegments({type:'mirror',inTray:true},[]),{incoming:[],outgoing:[]});
 assert.deepEqual(classifyMirrorSegments({type:'target',x:7,y:7},[]),{incoming:[],outgoing:[]});
});
