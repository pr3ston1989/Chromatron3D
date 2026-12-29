import test from 'node:test';
import assert from 'node:assert/strict';
import {assetProgress,queueLighting} from '../src/launch-progress.js';

test('3D loader measures the current batch, resisting newly discovered dependencies',()=>{
 const half=assetProgress(260,270,250,22);
 assert.equal(half,55);
 assert.equal(assetProgress(261,295,250,half),half);
 assert.equal(assetProgress(295,295,250,half),89);
 assert.equal(assetProgress(295,300,295,0),22);
 assert.equal(assetProgress(296,300,295,0),35);
 assert.equal(assetProgress(0,0,0,0),22);
 assert.equal(assetProgress(13,13,0,22,35),35);
});

test('lighting progresses once per unique GPU program and restores the previous render target',()=>{
 const sky={program:{},isReady:()=>false};
 let checked=0,ready=false;
 const lamp={program:{},isReady(){checked++;return ready}};
 const renderer={
  extensions:{has:name=>name==='KHR_parallel_shader_compile'},
  current:'screen',getRenderTarget(){return this.current},setRenderTarget(t){this.current=t},
  info:{programs:[]},
  compile(scene,camera){
   assert.equal(this.current,'linear');
   assert.equal(scene,'board');
   assert.equal(camera,'orbit');
   this.info.programs.push(sky,lamp,lamp);
  }
 };
 const poll=queueLighting(renderer,'board','orbit','linear');
 assert.equal(renderer.current,'screen');
 assert.equal(poll(),0);
 ready=true;
 assert.equal(poll(),.5);
 assert.equal(poll(),.5);
 assert.equal(checked,2);
 sky.program=undefined; // A model has been disposed while loading.
 assert.equal(poll(),1);
 renderer.compile=()=>{throw Error('compile failed')};
 assert.throws(()=>queueLighting(renderer,'board','orbit','linear'),/compile failed/);
 assert.equal(renderer.current,'screen');
});

test('a GPU without parallel compilation can draw the first frame directly',()=>{
 assert.equal(queueLighting({extensions:{has:()=>false}}),null);
});
