import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {trace,movable} from '../src/optics.js';
import {canExchange,describeExchange,exchangePositions} from '../src/optic-exchange.js';
import {createMovePreview,previewLabel} from '../src/move-preview.js';
import {applyOpticTween,separateExchange} from '../src/optic-tween-clock.js';
import {createPlacementGuide} from '../src/placement-guide.js';
import {createReceiverBadges} from '../src/receiver-badges.js';
import {stepChanges} from '../src/move-history.js';
import {encodePuzzleDraft,restorePuzzleDraft} from '../src/puzzle-drafts.js';

const optic=(type,x,y,rot,color,id)=>({type,x,y,rot,color,id,inTray:false});
const a=optic('filter',4,7,0,1,1),b=optic('filter',4,9,0,4,2);

test('a swap needs two distinct loose optics and a visible change',()=>{
 const fixed=[{...a,coupling:{peer:1}},...['target','laser','teleporter','wall'].map(type=>({...a,type}))];
 for(const p of fixed){
  assert.equal(exchangePositions(p,b),null);
  assert.equal(exchangePositions(b,p),null);
 }
 assert.equal(canExchange(a,a),false);
 assert.equal(canExchange({...b,x:2},b),false);
 assert.equal(canExchange({...b,x:2,rot:1},b),true);
 assert.equal(canExchange(a,{...b,inTray:true}),false);
 assert.equal(canExchange({...a,inTray:true},b),true);
});

test('preview and commit use the same two positions, preserve IDs and do not mutate a saved frame',()=>{
 const pieces=[a,b,optic('laser',0,7,2,7,3),optic('laser',0,9,2,7,4),
  optic('target',10,7,0,4,5),optic('target',10,9,0,1,6)];
 const before=structuredClone(pieces),actual=trace(pieces),preview=createMovePreview();
 const project=()=>preview(pieces,actual,a,b.x,b.y,a.rot,b);
 const result=project();
 assert.equal(actual.active,0);
 assert.equal(project(),result);
 assert.equal(preview(pieces,actual,a,b.x,b.y),null);
 assert.equal(preview(pieces,actual,a,5,9,a.rot,b),null);
 assert.equal(preview(pieces,actual,a,b.x,b.y,a.rot,{...b}),null);
 assert.deepEqual(pieces,before);
 const positions=exchangePositions(a,b);
 const next=pieces.map((p,i)=>({...p,...positions[i]}));
 assert.equal(result.gained,2);
 const recovered=preview(pieces,{...actual,truncated:true},a,b.x,b.y,a.rot,b);
 assert.equal(previewLabel(recovered,'pl'),'Po ruchu 2/2');
 assert.deepEqual(recovered.changes,[]);
 assert.equal(recovered.path,null);
 assert.equal(result.active,trace(next).active);
 assert.deepEqual(describeExchange(stepChanges({pieces},{pieces:next})),next.slice(0,2));
 const level={pieces:pieces.map(p=>[p.type,p.x,p.y,p.rot,p.color])};
 assert.deepEqual(restorePuzzleDraft(level,pieces,encodePuzzleDraft(level,next,movable),movable),next);
});

test('tool replacement stows its partner with its original orientation and works with portals',()=>{
 const tray={...a,inTray:true,rot:5},portal={...b,type:'mobileTeleporter',rot:3};
 const pieces=[tray,portal,optic('laser',0,9,2,7,3),optic('teleporter',8,9,0,0,4),
  optic('target',6,9,0,0,5),optic('target',10,9,0,1,6)];
 const slots=exchangePositions(tray,portal);
 const next=pieces.map((p,i)=>({...p,...slots[i]}));
 assert.deepEqual(next[1],{...portal,inTray:true});
 assert.deepEqual(next[0],{...tray,inTray:false,x:4,y:9});
 const forecast=createMovePreview()(pieces,trace(pieces),tray,4,9,tray.rot,portal);
 assert.equal(forecast.active,trace(next).active);
 assert.deepEqual(describeExchange(stepChanges({pieces},{pieces:next}).reverse()),next.slice(0,2));
});

test('the same pair of low-cost markers follows both endpoints and releases on Shift up',()=>{
 const guide=createPlacementGuide(THREE,new THREE.Group(),15,1);
 const end=guide.root.getObjectByName('placement-corners');
 const origin=guide.root.getObjectByName('exchange-origin');
 const cell={x:4,y:9,source:a,occupied:true,swap:true};
 guide.setCell(cell);
 assert.equal(origin.visible,true);
 assert.equal(origin.geometry,end.geometry);
 assert.equal(origin.material,end.material);
 assert.equal(origin.position.z,0);
 assert.equal(end.position.z,2);
 assert.equal(end.material.uniforms.exchange.value,1);
 assert.equal(end.material.uniforms.blocked.value,0);
 guide.setCell({...cell,source:{...a,inTray:true}});
 assert.equal(origin.visible,false);
 guide.setCell({...cell,swap:false});
 assert.equal(end.material.uniforms.exchange.value,0);
 assert.equal(end.material.uniforms.blocked.value,1);
 guide.dispose();
});

test('exchange badges share the receiver draw call, including an incomplete forecast',()=>{
 const group=new THREE.Group(),show=createReceiverBadges(group,(x,y,z)=>new THREE.Vector3(x,z,y),1.3);
 const forecast={changes:[{x:1,y:3,gain:true},{x:2,y:4,gain:false}]};
 const cell={swap:true,source:a,x:4,y:9};
 show(forecast,cell);
 const mesh=group.children[0];
 assert.equal(mesh.count,4);
 assert.deepEqual([...mesh.geometry.getAttribute('gain').array.slice(0,4)],[1,0,2,2]);
 const version=mesh.instanceMatrix.version;
 show(forecast,cell);
 assert.equal(mesh.instanceMatrix.version,version);
 show(null,{...cell,source:{...a,inTray:true}});
 assert.equal(mesh.count,1);
 show(null);
 assert.equal(mesh.visible,false);
 assert.equal(group.children.length,1);
});

test('crossing instruments travel in opposite arcs and settle exactly on their new tiles',()=>{
 const p=new THREE.Vector3(-3,.24,2),q=new THREE.Vector3(2,.24,-1);
 const move=(from,to)=>({kind:'move',object:new THREE.Group(),from,to,start:20});
 const moves=[move(p,q),move(q,p)];
 separateExchange(moves,20,1.3);
 for(const m of moves)applyOpticTween(m,.5);
 assert.ok(moves[0].object.position.distanceTo(moves[1].object.position)>1.2);
 for(const m of moves){
  applyOpticTween(m,1);
  assert.deepEqual(m.object.position,m.to);
 }
 const normal=[move(p,q),move(q,new THREE.Vector3())];
 separateExchange(normal,20,1.3);
 assert.equal(normal[0].lane,undefined);
});
