import assert from 'node:assert/strict';
import {edgeId,spanCoverage} from '../src/beam-forecast.js';

// Rebuild a visible field from a raw trace without using the preview logic.
// Opposite rays show the mixed colour and a pair of opposed arrowheads.
function field(result){
 const map=new Map();
 for(const s of [...result.segments,...result.boundaryHits]){
  const key=edgeId(s.x,s.y,s.nx,s.ny);
  const direction=s.x<s.nx||(s.x===s.nx&&s.y<s.ny)?1:2;
  map.set(key,(map.get(key)??0)|s.color|(direction<<3));
 }
 return map;
}

export function assertLightPath(before,forecast,after){
 const predicted=field(before);
 for(const key of forecast.path?.dim??[])assert.ok(predicted.delete(key),'Only existing light can fade');
 for(const span of forecast.path?.spans??[]){
  const direction=span.flow===1?1:span.flow===-1?2:3;
  for(const key of spanCoverage(span).keys){
   assert.ok(!predicted.has(key),'A projected edge cannot cover another active edge');
   predicted.set(key,span.color|(direction<<3));
  }
 }
 assert.deepEqual(predicted,field(after));
 assert.equal(forecast.active,after.active);
}
