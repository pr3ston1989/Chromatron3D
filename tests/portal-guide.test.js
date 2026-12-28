import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DX,DY,trace} from '../src/optics.js';
import {createPortalGuide,portalExits,portalLabel} from '../src/portal-guide.js';
import {createMovePreview} from '../src/move-preview.js';

const gate=(x,y,type='teleporter')=>({x,y,type,id:15*y+x,rot:0});
test('portal alignment agrees with all eight simulator headings, including walls and competing exits',()=>{
 const origin=gate(7,7,'mobileTeleporter');
 for(let dir=0;dir<8;dir++){
  const along=(length,type)=>gate(7+DX[dir]*length,7+DY[dir]*length,type);
  const close=along(4,dir%2?'teleporter':'mobileTeleporter');
  const end=along(6);
  const board=[origin,end,along(3,'wall'),close,{...along(1),inTray:true},
   {...along(-1,'laser'),rot:dir,color:1}];
  const exits=portalExits(board,origin);
  assert.deepEqual(exits,[{x:close.x,y:close.y,span:4,dir}]);
  const {segments}=trace(board);
  assert.equal(portalExits(board,origin,origin,segments)[0].flow,1);
  const back=portalExits(board,close,close,segments);
  assert.equal(back.find(e=>e.dir===(dir+4)%8).flow,2);
  assert.equal(back.find(e=>e.dir===dir).flow,undefined,'emergence alone never triggers another jump');
  assert.ok(segments.some(b=>b.x===close.x&&b.y===close.y));
  assert.ok(!segments.some(b=>b.x===end.x&&b.y===end.y));
 }
});

test('a portal preview reads two-way traffic through an intervening wall without applying the move',()=>{
 const origin={...gate(3,2,'mobileTeleporter'),inTray:true};
 const peer=gate(10,7);
 const laser=(x,rot)=>({...gate(x,7,'laser'),rot,color:1});
 const pieces=[origin,peer,gate(6,7,'wall'),laser(1,2),laser(13,6)];
 const snapshot=structuredClone(pieces);
 const trial=createMovePreview()(pieces,trace(pieces),origin,3,7);
 const links=portalExits(pieces,origin,{x:3,y:7},trial.portalSegments);
 assert.deepEqual(links,[{x:10,y:7,dir:2,span:7,flow:3}]);
 assert.match(portalLabel(links,'pl'),/W obie strony/);
 assert.match(portalLabel(links,'en'),/Both ways/);
 assert.deepEqual(pieces,snapshot);
});

test('moving an instrument never counts its own pickup point or a blocked destination',()=>{
 const origin=gate(3,3,'mobileTeleporter'),peer=gate(1,1);
 const pieces=[peer,origin,gate(6,5)];
 const links=portalExits(pieces,origin,{x:7,y:7});
 assert.equal(links.length,1);
 assert.match(portalLabel(links,'pl'),/wyjścia.*\(1,\u00a01\)/);
 assert.match(portalLabel(links,'en'),/exits.*\(1,\u00a01\)/);
 assert.deepEqual(portalExits(pieces,origin,{x:7,y:7,occupied:true}),[]);
 assert.deepEqual(portalExits(pieces,gate(7,7,'mirror')),[]);
});

test('one reusable guide draws matched gates and gaps without crossing their apertures',()=>{
 const parent=new THREE.Group(),guide=createPortalGuide(THREE,parent,15,1.3);
 const origin=gate(7,7),pieces=[origin,...DX.map((x,i)=>gate(7+3*x,7+3*DY[i]))];
 const result=trace(pieces);
 guide.show(result,pieces,origin,origin);
 assert.equal(guide.count,8);
 assert.equal(guide.mesh.count,17);
 const {version}=guide.mesh.instanceMatrix;
 guide.show(result,pieces,origin,{x:7,y:7});
 assert.equal(guide.mesh.instanceMatrix.version,version);
 const m=new THREE.Matrix4();
 for(let i=0;i<8;i++){
  guide.mesh.getMatrixAt(2*i+2,m);
  const a=new THREE.Vector3(-.5,0,0).applyMatrix4(m);
  const b=new THREE.Vector3(.5,0,0).applyMatrix4(m);
  for(const [p,factor] of [[a,.5],[b,2.5]]){
   assert.ok(Math.abs(p.x-1.3*factor*DX[i])<1e-5);
   assert.ok(Math.abs(p.z-1.3*factor*DY[i])<1e-5);
  }
 }
 guide.show(result,pieces,null,null);
 assert.equal(guide.count,0);
 assert.equal(guide.mesh.visible,false);
 guide.dispose();
 assert.equal(parent.children.length,0);
});
