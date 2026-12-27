import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPlacementGuide} from '../src/placement-guide.js';

test('registration ticks reach the boundaries without drawing twice over the destination',()=>{
 const world=new THREE.Group(),guide=createPlacementGuide(THREE,world,15,1.3);
 const tiles=guide.root.getObjectByName('placement-row-and-column');
 const corners=guide.root.getObjectByName('placement-corners');
 assert.equal(guide.root.visible,false);
 const matrix=new THREE.Matrix4();
 for(const [x,y] of [[7,7],[0,14],[14,14],[0,0],[12,3]]){
  guide.setCell({x,y,occupied:false});
  assert.equal(guide.root.visible,true);
  assert.equal(corners.position.x,(x-7)*1.3);
  assert.equal(corners.position.z,(y-7)*1.3);
  const seen=new Set();
  for(let i=0;i<tiles.count;i++){
   tiles.getMatrixAt(i,matrix);
   const cx=Math.round(matrix.elements[12]/1.3+7);
   const cy=Math.round(matrix.elements[14]/1.3+7);
   assert.ok(cx>=0&&cx<15&&cy>=0&&cy<15);
   assert.notEqual(cx===x,cy===y);
   seen.add(cx+','+cy);
  }
  assert.equal(seen.size,28);
  const version=tiles.instanceMatrix.version;
  assert.equal(corners.material.uniforms.blocked.value,0);
  guide.setCell({x,y,occupied:true});
  assert.equal(corners.material.uniforms.blocked.value,1);
  assert.equal(tiles.instanceMatrix.version,version,'no buffer churn on the same tile');
 }
 guide.setCell(null);
 assert.equal(guide.root.visible,false);
 guide.dispose();
 assert.equal(world.children.length,0);
});
