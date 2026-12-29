import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {readLocalCampaigns} from '../scripts/local-campaigns.mjs';
import {portableLibrary} from '../src/portable-library.js';

const directory=fileURLToPath(new URL('../original/',import.meta.url));
const local=['','2','3','4'].every(n=>existsSync(join(directory,'chromatron'+n+'.exe')));

test('missing or malformed sidecar never grants free selection',()=>{
 for(const data of [null,{}, {format:'v2',packs:[]},
  {format:'chromatron-private-v1',freeSelect:true,packs:[null,null,null,null]},
  {format:'chromatron-private-v1',packs:[{game:1,levels:[]},2,3,4]}])
  assert.equal(portableLibrary(data),null);
});

test('a private copy opens all four validated games and Archive I only when complete',{skip:!local},()=>{
 const data={format:'chromatron-private-v1',freeSelect:true,packs:readLocalCampaigns(directory)};
 const library=portableLibrary(JSON.parse(JSON.stringify(data)));
 assert.equal(library.freeSelect,true);
 assert.deepEqual(library.packs.map(p=>p.levels.length),[50,50,50,50]);
 assert.equal(library.packs[0].archive.length,12);
 const missing=structuredClone(data);
 missing.packs[0].archive.pop();
 assert.equal(portableLibrary(missing),null);
 data.packs[3].levels[49].solution=null;
 assert.equal(portableLibrary(data),null);
});
