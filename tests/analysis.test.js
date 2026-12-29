import test from 'node:test';
import assert from 'node:assert/strict';
import {trace} from '../src/optics.js';
import {inspectLight,colorName,channels,receiverInputs,receiverOrder,nextUnmatched,stoppedCells} from '../src/analysis.js';
const p=(id,type,x,y,rot=0,color=0)=>({id,type,x,y,rot,color});
test('receiver review starts with mismatches, including unwanted light on a dark crystal',()=>{
 const dark=p(1,'target',7,4),red=p(2,'target',7,7,0,1),green=p(3,'target',9,7,0,2);
 const laser=p(4,'laser',0,7,2,1),unlit=p(5,'target',12,9,0,7);
 const pieces=[dark,red,laser,green,unlit];
 assert.deepEqual(receiverOrder(pieces,trace(pieces)),[green,unlit,dark,red]);
 laser.y=4;
 assert.deepEqual(receiverOrder(pieces,trace(pieces)),[dark,red,green,unlit]);
 assert.deepEqual(pieces,[dark,red,laser,green,unlit]);
 assert.deepEqual(receiverOrder([laser],trace([laser])),[]);
});
test('quick review prioritizes wrong light and cycles only through unresolved crystals',()=>{
 const empty=p(0,'target',7,4,0,1),green=p(1,'target',8,7,0,2);
 const dark=p(2,'target',9,7),red=p(3,'target',10,7,0,1);
 const all=[p(4,'laser',0,7,2,1),empty,red,green,dark,{...p(5,'target',2,5,0,7),inTray:true}];
 const result=trace(all);
 const next=id=>nextUnmatched(all,result,id);
 assert.equal(next(null),green);
 assert.equal(next(green.id),dark);
 assert.equal(next(dark.id),empty);
 assert.equal(next(empty.id),green);
 assert.equal(next(red.id),green);
 assert.equal(nextUnmatched([red],result,null),undefined);
 assert.equal(nextUnmatched(all,{...result,truncated:true},null),undefined);
});
test('receiver separates opposing inputs and prioritizes the unwanted channel',()=>{
 const target=p(2,'target',7,7,0,1),left=p(1,'laser',0,7,2,1),right=p(3,'laser',13,7,6,6);
 const pieces=[left,target,right,p(4,'target',10,7,0,7),p(5,'occupiedSquare',3,7),
  {...p(6,'mirror',4,7),inTray:true}];
 const result=trace(pieces);
 const expected=[{source:right,color:6,extra:6},{source:left,color:1,extra:0}];
 assert.deepEqual(receiverInputs(pieces,result,target),expected);
 assert.deepEqual(receiverInputs(pieces,{...result,segments:result.segments.slice().reverse()},target),expected);
 assert.deepEqual(receiverInputs(pieces,{...result,truncated:true},target),[]);
});
test('the last leg starts at the filter or portal exit and never crosses a gap',()=>{
 const target=p(1,'target',13,7,0,4),filter=p(2,'filter',6,7,0,4);
 const pieces=[p(3,'laser',1,7,2,7),filter,target];
 assert.deepEqual(receiverInputs(pieces,trace(pieces),target),[{source:filter,color:4,extra:0}]);
 pieces.push(p(4,'teleporter',8,7));
 assert.deepEqual(receiverInputs(pieces,trace(pieces),target),[]);
 const exit=p(5,'mobileTeleporter',11,7);
 pieces.push(exit);
 assert.deepEqual(receiverInputs(pieces,trace(pieces),target),[{source:exit,color:4,extra:0}]);
});
test('a remote Doppler can change the input without changing its last instrument',()=>{
 const target=p(1,'target',7,2,0,2),source=p(2,'tangler',7,7,0);
 const pieces=[target,source,p(3,'laser',2,7,2,1),p(4,'doppler',7,9,6)];
 const result=trace(pieces);
 assert.equal(result.received.get(target.id),2);
 assert.deepEqual(receiverInputs(pieces,result,target),[{source,color:2,extra:0,changes:[1,2]}]);
});
test('several channel emissions on one leg produce a single reading',()=>{
 const target=p(1,'target',5,5,0,1),source=p(2,'logicGate',4,4,3);
 const segments=[1,4,1].map(color=>({x:4,y:4,nx:5,ny:5,color}));
 assert.deepEqual(receiverInputs([target,source],{segments},target),[{source,color:5,extra:4}]);
});
test('analyzer names the color and channels without color-only cues',()=>{
 assert.equal(colorName(3,'pl'),'Żółty');
 assert.equal(colorName(5,'en'),'Magenta');
 assert.deepEqual(channels(5),['R','B']);
});
test('analyzer describes an illuminated exact-color target',()=>{
 const pieces=[p(1,'laser',2,7,2,4),p(2,'target',8,7,0,4)];
 const d=inspectLight(pieces,trace(pieces));
 assert.equal(d.lasers,1);assert.equal(d.targets.length,1);
 assert.equal(d.targets[0].correct,true);assert.equal(d.targets[0].missing,0);
 assert.equal(d.allCorrect,true);assert.equal(d.collisions.length,0);
});
test('analyzer differentiates missing and unexpected wavelengths',()=>{
 const pieces=[p(1,'laser',2,7,2,1),p(2,'target',8,7,0,4)];
 const d=inspectLight(pieces,trace(pieces));
 assert.equal(d.targets[0].missing,4);assert.equal(d.targets[0].unexpected,1);
 assert.equal(d.allCorrect,false);
});
test('analyzer sees a wall absorption, deduplicating repeated hits',()=>{
 const pieces=[p(1,'laser',2,7,2,1),p(2,'wall',4,7),p(3,'target',8,7,0,1)];
 const d=inspectLight(pieces,trace(pieces));
 assert.deepEqual(d.collisions.map(e=>[e.x,e.y,e.type]),[[4,7,'wall']]);
});
test('stops follow each actual arrival through filters, prisms and portals',()=>{
 const parts=[p(1,'laser',0,7,2,7),p(2,'filter',3,7,0,1),p(3,'wall',6,7),
  p(4,'laser',3,0,4,4),p(5,'prism',10,5),p(6,'laser',10,3,4,7),
  p(7,'laser',0,9,2,4),p(8,'teleporter',3,9)];
 const r=trace(parts);
 assert.deepEqual(stoppedCells(r),[{x:10,y:5,color:7},{x:3,y:7,color:4},{x:6,y:7,color:1},{x:3,y:9,color:4}]);
 assert.equal(inspectLight(parts,r).collisions.length,4);
 assert.deepEqual(stoppedCells({...r,truncated:true}),[]);
 const paired=trace([...parts,p(9,'mobileTeleporter',6,9)]);
 assert.equal(stoppedCells(paired).length,3);
});
test('one mark for a shared stop, no marks for deferred gate inputs',()=>{
 const parts=[p(1,'laser',1,7,2,1),p(2,'laser',12,7,6,2),p(3,'wall',6,7),
  p(4,'laser',7,1,4,1),p(5,'logicGate',7,4,0)];
 const result=trace(parts);
 assert.deepEqual(stoppedCells(result),[{x:6,y:7,color:null}]);
 assert.deepEqual(inspectLight(parts,result).collisions.map(s=>s.color),[1,2]);
});
test('optics in the tray never affect diagnostics',()=>{
 const pieces=[p(1,'laser',2,7,2,1),{...p(2,'wall',4,7),inTray:true},p(3,'target',8,7,0,1)];
 const d=inspectLight(pieces,trace(pieces));
 assert.equal(d.allCorrect,true);assert.equal(d.collisions.length,0);
});
