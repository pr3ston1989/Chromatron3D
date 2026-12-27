import test from 'node:test';
import assert from 'node:assert/strict';
import {trace} from '../src/optics.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {PROTOTYPE_LEVELS} from '../src/levels.js';
import {receiverChanges,createMovePreview,previewLabel} from '../src/move-preview.js';

test('hovering previews the actual placement, rotation and relocation without editing the board',()=>{
 const pieces=createPuzzlePieces(PROTOTYPE_LEVELS[0]),mirror=pieces.find(p=>p.type==='mirror');
 const preview=createMovePreview(),actual=trace(pieces);
 assert.equal(preview(pieces,actual,mirror,7,7).gained,0);
 mirror.rot=1;
 const snapshot=structuredClone(pieces);
 const win=preview(pieces,actual,mirror,7,7);
 assert.equal(win.gained,1);
 assert.equal(previewLabel(win,'pl'),'Po ruchu 1/1  (+1)');
 assert.equal(preview(pieces,actual,mirror,7,7),win);
 assert.equal(preview(pieces,actual,mirror,7,3),null);
 assert.equal(preview(pieces,actual,mirror,15,3),null);
 assert.deepEqual(pieces,snapshot);
 assert.equal(actual.active,0);
 Object.assign(mirror,{x:7,y:7,inTray:false});
 const solved=trace(pieces);
 assert.equal(preview(pieces,solved,mirror,8,7).lost,1);
 assert.equal(preview(pieces,solved,mirror,7,7).gained,0);
 assert.equal(preview(pieces,{...solved,truncated:true},mirror,8,7),null);
});

test('exchanges include dark targets and reject incomplete forecasts',()=>{
 const pieces=[{type:'target',color:0,id:8,x:3,y:5},{type:'target',color:6,id:9,x:5,y:5}];
 const a={active:1,total:2,unsupported:[],received:new Map([[9,4]])};
 const b={...a,received:new Map([[8,4],[9,6]])};
 const swap=receiverChanges(pieces,a,b);
 assert.deepEqual(swap.changes.map(p=>[p.id,p.gain]),[[8,false],[9,true]]);
 assert.equal(previewLabel(swap,'en'),'After move 1/2  (+1, −1)');
 assert.equal(previewLabel(receiverChanges(pieces,a,a),'pl'),'');
 assert.equal(receiverChanges(pieces,a,{...b,unsupported:['unknown']}),null);
 assert.equal(receiverChanges(pieces,a,{...b,truncated:true}),null);
});
