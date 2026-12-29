import test from 'node:test';
import assert from 'node:assert/strict';
import {assetProgress} from '../src/launch-progress.js';

test('3D loader measures the current batch, resisting newly discovered dependencies',()=>{
 const half=assetProgress(260,270,250,22);
 assert.equal(half,55);
 assert.equal(assetProgress(261,295,250,half),half);
 assert.equal(assetProgress(295,295,250,half),89);
 assert.equal(assetProgress(295,300,295,0),22);
 assert.equal(assetProgress(296,300,295,0),35);
 assert.equal(assetProgress(0,0,0,0),22);
});
