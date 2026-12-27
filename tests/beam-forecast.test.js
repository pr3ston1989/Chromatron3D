import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {edgeId,changedPath,spanCoverage} from '../src/beam-forecast.js';
import {createForecastRibbons} from '../src/forecast-ribbons.js';
import {renderLaserFX} from '../src/laser-vfx.js';
import {createMovePreview,moveForecast} from '../src/move-preview.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {PROTOTYPE_LEVELS} from '../src/levels.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {DX,DY,trace,COLORS} from '../src/optics.js';
import {assertLightPath} from './assert-light-path.js';

const point=(x,y,h=.78)=>new THREE.Vector3(x*1.3,h,y*1.3);
const board=(...segments)=>({segments,boundaryHits:[]});
const edge=(x,y,nx,ny,color=1)=>({x,y,nx,ny,color});

test('each physical edge, crossed diagonal and collector has a distinct lookup key',()=>{
 const seen=new Map();
 for(let x=0;x<15;x++)for(let y=0;y<15;y++)for(let dir=0;dir<8;dir++){
  const dx=DX[dir],dy=DY[dir];
  const outside=x+dx<0||x+dx>14||y+dy<0||y+dy>14;
  const len=outside ? .5 : 1;
  const nx=x+dx*len,ny=y+dy*len,key=edgeId(x,y,nx,ny);
  const ends=[[x,y],[nx,ny]].sort().join();
  assert.equal(edgeId(nx,ny,x,y),key);
  if(seen.has(key))assert.equal(seen.get(key),ends);
  seen.set(key,ends);
 }
 const route=spanCoverage(edge(-.5,14.5,14.5,-.5));
 assert.equal(route.keys.length,16);
 assert.equal(route.from,.5);
 assert.equal(route.to,15.5);
 assert.ok(route.keys.every(id=>seen.has(id)));
});

test('path changes respect flow reversal, additive channels, blocked rays and teleport gaps',()=>{
 const a=edge(1,1,2,2),b=edge(2,2,1,1,4),c=edge(1,2,2,1);
 assert.equal(changedPath(board(a,c),board(c,a,a)),null);
 const both=changedPath(board(a,c),board(b,a,c));
 assert.deepEqual(both.spans,[{...a,color:5,flow:0}]);
 assert.deepEqual([...both.dim],[edgeId(1,1,2,2)]);
 assert.equal(changedPath(board(a),board(edge(2,2,1,1))).spans[0].flow,-1);
 assert.deepEqual(changedPath(board(a),board()).spans,[]);
 const portal=changedPath(board(),board(edge(1,0,2,0),edge(8,0,9,0),edge(9,0,10,0)));
 assert.deepEqual(portal.spans.map(s=>[s.x,s.nx]),[[1,2],[8,10]]);
});

test('a rotation preview keeps the incoming half of a continuous beam and restores it without allocating GPU resources',()=>{
 const pieces=createPuzzlePieces(PROTOTYPE_LEVELS[0]),mirror=pieces.find(p=>p.type==='mirror');
 const actual=trace(pieces),preview=createMovePreview();
 const group=new THREE.Group(),show=createForecastRibbons(group,point,COLORS);
 const fx=renderLaserFX(THREE,group,actual.segments,pieces,actual.received,COLORS,point,{},actual.boundaryHits);
 const ribbon=group.getObjectByName('Projected light path');
 const batch=group.children.find(mesh=>mesh.renderOrder===9);
 const mask=batch.geometry.attributes.route;
 const path=preview(pieces,actual,mirror,7,7,1).path;
 assert.equal(path.spans.length,1);
 assert.equal(path.spans[0].flow,-1);
 assert.equal(path.spans[0].y,-.5);
 assert.equal(mirror.rot,0);
 assert.equal(path.dim.size,8);
 fx.preview(path);show(path,0);
 assert.ok(Math.abs(mask.getX(0)-.427/1.3)<1e-5);
 assert.equal(mask.getY(0),0b1111111100000);
 assert.equal(ribbon.geometry.instanceCount,1);
 assert.equal(ribbon.visible,true);
 const version=mask.version,attr=ribbon.geometry.attributes.spectrum;
 fx.preview(path);show(path,1);
 assert.equal(mask.version,version);
 fx.preview(null);show(null,2);
 assert.equal(ribbon.visible,false);
 assert.equal(mask.getY(0),0);
 assert.equal(ribbon.geometry.attributes.spectrum,attr);
 assert.equal(batch.geometry.attributes.route,mask);
});

// Independently reconstruct every projected physical edge, including the
// collector halves. Check against the committed result, not a second preview.
test('preview plus untouched edges matches every tutorial and expert move',()=>{
 for(const level of [...PROTOTYPE_LEVELS,...MASTER_LEVELS]){
  const pieces=createPuzzlePieces(level),preview=createMovePreview();
  for(const {index,x,y,rot} of level.solution){
   const before=trace(pieces),part=pieces[index],projected=preview(pieces,before,part,x,y,rot);
   Object.assign(part,{x,y,rot,inTray:false});
   const after=trace(pieces);
   assertLightPath(before,projected,after);
   assert.equal(moveForecast(pieces,before,{...after,truncated:true}),null);
  }
 }
});
