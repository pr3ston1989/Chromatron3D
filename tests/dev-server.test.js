import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createFilter} from 'vite';
import config from '../vite.config.js';

test('only the game boots the dependency scan and archived pages stay outside HMR',()=>{
 assert.deepEqual(config.optimizeDeps.entries,['index.html']);
 const watched=createFilter(undefined,config.server.watch.ignored,{resolve:false});
 const local=path=>fileURLToPath(new URL('../'+path,import.meta.url));
 for(const path of ['screenshots/ci/playwright-report/index.html','release/win/app/index.html',
  'desktop/game/index.html','original/build/index.html','remake/index.html','playwright-report/index.html']){
  assert.equal(watched(local(path)),false,path);
 }
 for(const path of ['index.html','src/main.js','public/example.js','assets/models/example.glb']){
  assert.equal(watched(local(path)),true,path);
 }
});
