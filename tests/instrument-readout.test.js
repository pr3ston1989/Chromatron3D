import test from 'node:test';
import assert from 'node:assert/strict';
import {trace} from '../src/optics.js';
import {instrumentReading,positionReadout} from '../src/optic-tooltip.js';

test('colour readings include the final half-step out of the board and blocked light',()=>{
 const part={type:'filter',x:14,y:7,rot:0,color:2};
 const laser={type:'laser',x:10,y:7,rot:2,color:7};
 const result=trace([laser,part]);
 assert.equal(instrumentReading(part,result,'pl'),'Biały → Zielony');
 assert.equal(instrumentReading(part,result,'en'),'White → Green');
 assert.equal(instrumentReading(laser,result,'pl'),'');
 assert.equal(instrumentReading(part,{...result,truncated:true},'pl'),'');
 assert.equal(instrumentReading(part,trace([part]),'pl'),'');
 part.rot=2;
 assert.equal(instrumentReading(part,trace([laser,part]),'pl'),'Biały → Brak wyjścia');
});

test('different routes are counted separately and only coincident channels are added',()=>{
 const part={type:'splitter',rot:0,x:14,y:7};
 const result=trace([{type:'laser',x:10,y:11,rot:1,color:7},part]);
 assert.equal(instrumentReading(part,result,'pl'),'Wejścia 1 · Wyjścia 2');
 const through=[{x:13,y:7,nx:14,ny:7,color:1},{x:13,y:7,nx:14,ny:7,color:2}];
 const sample={segments:through,boundaryHits:[{x:14,y:7,nx:14.5,ny:7,color:3}]};
 assert.equal(instrumentReading(part,sample,'en'),'Yellow → Yellow');
 through.push({x:14,y:6,nx:14,ny:7,color:2});
 assert.equal(instrumentReading(part,sample,'en'),'Inputs 2 · Outputs 1');
});

test('a closely packed group leaves the readout just outside the group, not on the distant HUD',()=>{
 const part={type:'conduit',x:7,y:7};
 const pieces=[part];
 for(let x=6;x<=8;x++)for(let y=6;y<=8;y++){
  if(x!==7||y!==7)pieces.push({type:'filter',x,y});
 }
 const project=(x,y)=>({x:640+(x-7)*44,y:340+(y-7)*44});
 const {left,top}=positionReadout({part,pieces,segments:[],project,hud:[],
  frame:{left:9,right:1271,top:60,bottom:634},width:150,height:76});
 assert.equal(left+75,640);
 const distance=Math.abs(top+38-340);
 assert.ok(distance>=103&&distance<=130,'clear of the outer row and near the selected device');
});

test('readout stays in the game area and leaves the device, neighbours and HUD visible',()=>{
 for(const [w,h] of [[1093,614],[1280,720],[1366,768],[1920,1080],[3840,2160]]){
  const frame={left:9,right:w-9,top:60,bottom:h-90};
  const width=248,height=84,project=(x,y,z)=>({x:w/2+(x-7)*31,y:h/2+(y-7)*27-z*16});
  const hud=[{left:w-300,right:w,top:60,bottom:128,width:300,height:68}];
  for(const [x,y] of [[0,0],[0,14],[14,14],[14,0],[7,7]]){
   const part={x,y,type:'filter'};
   const pieces=[part,{x,y:y<7?y+2:y-2,type:'target'}];
   const {left,top}=positionReadout({part,pieces,segments:[],project,hud,frame,width,height});
   assert.ok(left>=frame.left&&left+width<=frame.right&&top>=frame.top&&top+height<=frame.bottom);
   assert.ok(left+width<hud[0].left||top>hud[0].bottom);
   for(const p of pieces)for(const z of [0,.78,1.4]){
    const a=project(p.x,p.y,z);
    assert.ok(a.x<left||a.x>left+width||a.y<top||a.y>top+height);
   }
  }
 }
});
