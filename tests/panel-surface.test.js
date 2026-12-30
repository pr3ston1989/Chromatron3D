import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshStandardMaterial} from 'three';
import {washFor,washIndex,terrainWash} from '../src/sky-wash.js';
import {applyPanelSurface} from '../src/panel-surface.js';

test('a late mineral sample cannot replace the current deck, and cached sheets are reused',async()=>{
 const requests=[];
 const THREE={TextureLoader:class{
  loadAsync(url){return new Promise(resolve=>requests.push({url,resolve}))}
 }};
 const deck=new MeshStandardMaterial();
 applyPanelSurface(THREE,deck,'grotto');
 applyPanelSurface(THREE,deck,'shipyard');
 const shader={vertexShader:'#include <worldpos_vertex>',fragmentShader:'#include <color_fragment>',uniforms:{}};
 deck.onBeforeCompile(shader);
 assert.equal(shader.uniforms.panelReady.value,0);
 const previousKey=deck.customProgramCacheKey();
 assert.ok(shader.fragmentShader.includes(washFor('shipyard')));
 assert.deepEqual(shader.uniforms.galleryCentres.value,[5.34,6.58,6.58]);
 assert.deepEqual(shader.uniforms.galleryTint.value,[1,.31,.048]);
 assert.deepEqual(requests.map(req=>new URL(req.url).pathname.split('/').pop()),['slate.png','alloy.png']);
 const metal={},stone={};
 requests[1].resolve(metal);
 requests[0].resolve(stone);
 await new Promise(done=>setImmediate(done));
 assert.equal(shader.uniforms.panelSample.value,metal);
 assert.equal(shader.uniforms.panelReady.value,1);
 applyPanelSurface(THREE,deck,'sanctuary');
 assert.notEqual(deck.customProgramCacheKey(),previousKey);
 const updated={vertexShader:'#include <worldpos_vertex>',fragmentShader:'#include <color_fragment>',uniforms:{}};
 deck.onBeforeCompile(updated);
 assert.ok(updated.fragmentShader.includes(washFor('sanctuary')));
 assert.ok(!updated.fragmentShader.includes(washFor('shipyard')));
 await new Promise(done=>setImmediate(done));
 assert.equal(shader.uniforms.panelSample.value,stone);
 assert.deepEqual(shader.uniforms.galleryCentres.value,[1.69,5.55,5.55]);
 assert.deepEqual(shader.uniforms.galleryTint.value,[1,.46,.133]);
 assert.equal(requests.length,2);
});

test('all eight decks have a distinct light projection and terrain uses the matching one',()=>{
 const land=['frost','forge','abyss','heliostat','grotto','sanctuary'];
 const skies=[...land,'observatory','shipyard'];
 assert.equal(new Set(skies.map(washFor)).size,8);
 assert.equal(washFor('kepler'),washFor('observatory'));
 assert.equal(new Set(land.map(washIndex)).size,6);
 for(const id of land){
  assert.ok(washIndex(id)>0);
  assert.ok(terrainWash.includes('#if CONTACT_WASH == '+washIndex(id)+'\n'+washFor(id)));
 }
});
