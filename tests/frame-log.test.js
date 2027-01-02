import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameLog} from '../src/frame-log.js';

test('frame timing ignores paused intervals, wraps, resets and keeps stutters visible',()=>{
 const log=createFrameLog(4);
 assert.equal(log.summary(),null);
 log.sample(100);log.sample(110);log.sample(130);
 log.pause();log.sample(8000);log.sample(8040);log.sample(9160);
 assert.deepEqual(log.summary(),{count:4,median:20,p95:1120,worst:1120,long:1});
 log.sample(9190);
 assert.deepEqual(log.summary(),{count:4,median:30,p95:1120,worst:1120,long:1});
 log.clear();log.sample(20000);
 assert.equal(log.summary(),null);
});
