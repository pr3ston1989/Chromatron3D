import test from 'node:test';
import assert from 'node:assert/strict';
import {MASTER_LEVELS,MASTER_WORLDS,masterClue,campaignProgressId} from '../src/master-trials.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {PROTOTYPE_LEVELS} from '../src/levels.js';
import {trace} from '../src/optics.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {packFingerprint} from '../src/hint-economy.js';
import {assertLightPath} from './assert-light-path.js';

test('extending the built-in trials preserves progress without aliasing imported packs',()=>{
 assert.equal(packFingerprint(MASTER_LEVELS.slice(0,5)),'zpwa0t');
 assert.equal(campaignProgressId(MASTER_LEVELS),'zpwa0t');
 assert.equal(campaignProgressId(MASTER_LEVELS.slice()),packFingerprint(MASTER_LEVELS));
 assert.notEqual(campaignProgressId(MASTER_LEVELS),packFingerprint(MASTER_LEVELS));
 assert.equal(campaignProgressId(PROTOTYPE_LEVELS),packFingerprint(PROTOTYPE_LEVELS));
});

test('fifty hand-authored trials cover eight settings with distinct optical toolkits',()=>{
 assert.equal(MASTER_LEVELS.length,50);
 assert.equal(new Set(MASTER_WORLDS).size,16);
 assert.equal(new Set(MASTER_LEVELS.map(l=>l.mechanics.slice().sort().join())).size,MASTER_LEVELS.length);
 assert.equal(campaignWorld('master',MASTER_LEVELS.length),null);
 for(const [i,l] of MASTER_LEVELS.entries()){
  assert.equal(campaignWorld('master',i).id,MASTER_WORLDS[i]);
  assert.ok(!l.sourceGame&&l.startMovablesInTray&&l.difficulty>=4);
  const initial=createPuzzlePieces(l);
  assert.equal(initial.filter(p=>p.inTray).length,l.solution.length);
  assert.equal(trace(initial).won,false);
  const {valid,result}=verifyPuzzleSolution(l,l.solution);
  assert.ok(valid,l.title.en);
  assert.ok(result.total>=8&&result.segments.length>=50);
  if(i>=5)assert.ok(l.solution.length>=8&&result.total>=10&&l.difficulty===5);
  // No subset of the reference route should win, including cases where
  // removing two instruments reinstates a previously blocked line.
  for(let mask=0;mask<2**l.solution.length-1;mask++){
   const subset=l.solution.filter((_,k)=>mask&(1<<k));
   assert.ok(!verifyPuzzleSolution(l,subset).valid,l.title.en+' subset '+mask);
  }
 }
});

test('a later clue appears only after the relevant route is live',()=>{
 for(const [i,level] of MASTER_LEVELS.entries()){
  const pieces=createPuzzlePieces(level);
  const progress=[
   [0,1,2,3,4],[0,1,2],[0,1,2,3,4,5,6,8],[0,1,2,4,5,6],[0,1,2,3,4],
   [0,1,2,3,4],[0,1,2,3,4],[0,1],[0,1,2,3,4],[0,1,2,3,4,5,6],
   [0,1,2,3,4],[0,1],[0,1,2,3,4,5,6],[0,1,2,3,4,5,6],
   [0,1,2],[0,1,2,3,4,5],[0,1,2,3],
   [0,1,5],[0,1,2,3,4,8],[0,1,2,3],[0,1,2,3,4,5],[0,1,2,3,4,5,6],
   [0,1,2,3,4,5,6,7],[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3],[0,1,2,3,4,5,6],
   [0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6,7,8],[0,1,2,3,4,5,6,7,8,9],
   [0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7],
   ...[8,12,8,8,8,10,10,10,10,11,12,11,9,9,9,12,10,12].map(n=>Array.from({length:n},(_,k)=>k))
  ][i];
  for(const n of progress){
   const m=level.solution[n];
   Object.assign(pieces[m.index],m,{inTray:false});
  }
  assert.equal(masterClue(level,pieces,trace(pieces),1),level.hints[2],level.title.en);
  assert.equal(masterClue(level,pieces,trace(pieces),2),null);
 }
});

test('solutions use two-way travel, three colour pairs, all three gates, entanglement and feedback',()=>{
 const [hinge,sums,veto,tides,loop]=MASTER_LEVELS.map(l=>verifyPuzzleSolution(l,l.solution).result);
 const edge=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny).map(s=>s.color);
 assert.deepEqual(edge(hinge,7,3,8,3),[4]);
 assert.deepEqual(edge(hinge,8,3,7,3),[2]);
 assert.deepEqual(new Set(sums.received.values()),new Set([1,2,3,4,5,6,7]));
 for(const [x,y,nx,ny,c] of [[3,3,4,4,1],[3,11,4,10,4],[12,10,11,9,2]])
  assert.deepEqual(edge(veto,x,y,nx,ny),[c]);
 assert.equal(tides.entangledPairs,1);
 assert.deepEqual(edge(tides,8,12,9,12),[4]);
 assert.deepEqual(edge(tides,3,1,2,1),[4]);
 assert.deepEqual(new Set(edge(loop,3,6,3,7)),new Set([1,2,4]));
});

test('trials 6–10 use a shared filter, three-way exit, opposing complements, paired bends and two entanglements',()=>{
 const [filter,hub,negative,rose,helix]=MASTER_LEVELS.slice(5).map(l=>verifyPuzzleSolution(l,l.solution).result);
 const outputs=(r,x,y)=>r.segments.filter(s=>s.x===x&&s.y===y)
  .map(s=>[s.nx,s.ny,s.color]).sort();
 assert.deepEqual(outputs(filter,7,7),[[6,7,4],[7,8,1],[8,8,2]].sort());
 assert.deepEqual(outputs(hub,8,7),[[9,7,1],[8,8,2],[9,8,4]].sort());
 assert.equal(hub.segments.some(s=>s.nx===8&&s.ny===7),false);
 assert.deepEqual(outputs(negative,9,4),[[10,4,4],[9,5,3],[9,3,1]].sort());
 for(const [x,y] of [[11,3],[11,7],[7,11]])assert.equal(outputs(rose,x,y).length,2);
 assert.equal(helix.entangledPairs,3);
 assert.deepEqual(outputs(helix,7,9),[[7,10,4]]);
 assert.deepEqual(outputs(helix,7,12),[[6,12,4],[8,12,4]]);
});

test('the bridge combines three primary channels and the echoes recirculate each channel',()=>{
 const [bridge,echoes]=MASTER_LEVELS.slice(10).map(l=>verifyPuzzleSolution(l,l.solution).result);
 for(const [board,x,y] of [[bridge,8,8],[echoes,7,7]]){
  const left=board.segments.filter(s=>s.x===x&&s.y===y&&s.nx===x-1&&s.ny===y);
  assert.deepEqual(new Set(left.map(r=>r.color)),new Set([1,2,4]));
 }
});

test('Red returns isolates a shared channel and Four passes redirects four different spectra',()=>{
 const [gate,loops]=MASTER_LEVELS.slice(12).map(l=>verifyPuzzleSolution(l,l.solution).result);
 const exits=(trace,x,y)=>trace.segments.filter(s=>s.x===x&&s.y===y);
 assert.deepEqual(exits(gate,10,7).map(s=>s.color),[1]);
 const center=exits(loops,7,7);
 assert.deepEqual(center.map(s=>s.color),[1,2,4,3]);
 assert.equal(new Set(center.map(s=>s.nx+','+s.ny)).size,4);
});

test('trials 15–17 depend on opposite Doppler shifts, a timed portal and a cascade of gates',()=>{
 const [rosette,silent,smelt]=MASTER_LEVELS.slice(14).map(l=>verifyPuzzleSolution(l,l.solution).result);
 const colours=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny).map(s=>s.color);
 assert.deepEqual(colours(rosette,7,7,6,7),[2]);
 assert.deepEqual(colours(rosette,7,7,8,7),[1]);
 assert.equal(silent.entangledPairs,1);
 assert.equal(silent.segments.some(s=>s.nx===3&&s.ny===3),false);
 assert.deepEqual(colours(silent,3,0,4,0),[1]);
 assert.deepEqual(colours(silent,4,0,5,0),[4]);
 const delay=MASTER_LEVELS[15],late=delay.solution.map(s=>s.y===5?{...s,y:4}:s);
 assert.equal(verifyPuzzleSolution(delay,late).valid,false,'skipping the dark crystal alone is insufficient');
 assert.deepEqual(colours(smelt,4,5,5,5),[3]);
 assert.deepEqual(colours(smelt,11,9,12,9),[2]);
});

test('trials 18–22 use dual injection, a filtered fan, a shared exit, remote shifts and a recovered channel',()=>{
 const [orbits,shadow,ice,canon,dock]=MASTER_LEVELS.slice(17).map(l=>verifyPuzzleSolution(l,l.solution).result);
 const colours=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny)
  .reduce((mask,s)=>mask|s.color,0);
 assert.equal(colours(orbits,7,7,7,6),5);
 assert.equal(colours(orbits,7,7,8,7),5);
 assert.equal(colours(shadow,6,8,5,9),2);
 assert.equal(colours(shadow,9,9,10,10),2);
 assert.equal(colours(shadow,4,10,3,11),5);
 assert.equal(colours(ice,9,3,10,3),4);
 assert.equal(colours(ice,9,3,9,2),1);
 for(const [x,y] of [[6,3],[9,6]])assert.ok(!ice.segments.some(s=>s.nx===x&&s.ny===y));
 assert.equal(canon.entangledPairs,1);
 assert.equal(colours(canon,4,3,3,3),2);
 assert.equal(colours(canon,3,3,2,3),1);
 assert.equal(colours(canon,6,12,7,12),1);
 assert.equal(colours(dock,9,8,9,9),6);
 assert.equal(colours(dock,8,9,9,9),3);
 assert.equal(colours(dock,9,9,10,10),2);
});

test('trials 23–27 require three pairings, a bidirectional tunnel, two returns, a broken link and a final intersection',()=>{
 const [seals,tunnel,loop,bond,choir]=MASTER_LEVELS.slice(22).map(l=>{
  assert.ok(l.solution.length>=11);
  return verifyPuzzleSolution(l,l.solution).result;
 });
 const mask=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny)
  .reduce((a,s)=>a|s.color,0);
 assert.equal(mask(seals,10,4,11,5),2);
 assert.equal(mask(seals,4,10,3,11),1);
 assert.equal(mask(seals,11,7,10,6),4);
 assert.equal(mask(tunnel,5,7,4,7),1);
 assert.equal(mask(tunnel,9,7,10,7),2);
 assert.equal(mask(tunnel,4,7,3,7),4);
 assert.equal(mask(loop,7,7,6,7),2);
 assert.equal(mask(loop,12,12,11,11),2);
 assert.equal(mask(loop,12,12,11,12),1);
 assert.equal(bond.entangledPairs,2);
 assert.equal(mask(bond,6,3,7,3),6);
 assert.equal(mask(bond,7,3,6,3),3);
 assert.equal(mask(choir,7,5,7,6),2);
 assert.equal(mask(choir,7,6,8,6),2);
});

test('trials 28–32 preserve the fourth axis, portal delay, mirror backs, gate feedback and eight spokes',()=>{
 const [axes,delay,blind,tide,burst]=MASTER_LEVELS.slice(27,32).map(l=>{
  assert.ok(l.solution.length>=12);
  const {result}=verifyPuzzleSolution(l,l.solution);
  assert.ok(result.total>=20);
  return result;
 });
 const rays=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny)
  .map(s=>s.color).sort();
 assert.deepEqual([[8,7],[8,6],[7,8],[6,6]].map(p=>rays(axes,7,7,...p)),[[1],[2],[4],[6]]);
 assert.deepEqual(rays(delay,6,13,7,13),[4]);
 assert.deepEqual(rays(delay,13,6,13,7),[4]);
 const level=MASTER_LEVELS[28];
 const earlier=level.solution.map(s=>s.x===9&&s.y===1?{...s,x:8}:s);
 assert.ok(!verifyPuzzleSolution(level,earlier).valid,'the portal span controls the remote colour change');
 for(const x of [4,10]){
  assert.equal(blind.segments.filter(s=>s.nx===x&&s.ny===4).length,3);
  assert.equal(blind.segments.filter(s=>s.x===x&&s.y===4).length,1);
 }
 assert.deepEqual(rays(blind,7,13,6,13),[2]);
 assert.deepEqual(rays(blind,7,13,8,13),[4]);
 assert.deepEqual(rays(tide,7,7,8,7),[3,4]);
 assert.deepEqual(rays(tide,7,13,7,14),[1]);
 for(let x=6;x<=8;x++)for(let y=6;y<=8;y++){
  if(x===7&&y===7)continue;
  assert.deepEqual(rays(burst,7,7,x,y),x===7||y===7?[2,4]:[1]);
 }
});

test('33–37 recombine white, share six tunnels, branch pairs, recirculate colour and couple starbursts',()=>{
 const [white,square,pairs,loop,stars]=MASTER_LEVELS.slice(32,37).map(l=>{
  assert.ok(l.solution.length>=12);
  const {result}=verifyPuzzleSolution(l,l.solution);
  assert.ok(result.total>=21);
  return result;
 });
 const out=(r,x,y)=>r.segments.filter(s=>s.x===x&&s.y===y);
 const colours=(r,x,y,nx,ny)=>out(r,x,y).filter(s=>s.nx===nx&&s.ny===ny).map(s=>s.color).sort();
 assert.deepEqual(colours(white,11,7,12,7),[1,2,4]);
 for(const x of [4,6])assert.deepEqual(colours(white,5,2,x,2),[4]);
 for(const x of [3,11])for(const y of [3,11]){
  assert.deepEqual(new Set(out(square,x,y).map(s=>[s.nx===x,s.ny===y].join())),
   new Set(['true,false','false,true','false,false']));
 }
 assert.equal(pairs.entangledPairs,3);
 assert.deepEqual(colours(pairs,5,3,4,3),[4]);
 assert.deepEqual(colours(pairs,10,11,11,11),[1]);
 assert.deepEqual(colours(loop,7,11,7,12),[4]);
 assert.deepEqual(colours(loop,7,4,6,4),[2]);
 assert.deepEqual(colours(loop,7,4,8,4),[1]);
 assert.deepEqual(colours(stars,5,7,4,7),[2]);
 assert.deepEqual(colours(stars,9,7,10,7),[1]);
 assert.deepEqual(colours(stars,11,7,12,6),[1,2,4]);
 assert.deepEqual(colours(stars,8,12,8,13),[4]);
});

test('38–42 use three keys, staggered shifts, prism re-entry, black by inversion and a two-way duet',()=>{
 const [keys,echo,loop,port,duet]=MASTER_LEVELS.slice(37,42).map(level=>{
  assert.equal(level.solution.length,13);
  const {result}=verifyPuzzleSolution(level,level.solution);
  assert.equal(result.total,24);
  return result;
 });
 const mask=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny)
  .reduce((a,s)=>a|s.color,0);
 assert.equal(mask(keys,7,5,7,6),4);
 assert.equal(mask(keys,4,9,5,9),2);
 assert.equal(mask(keys,10,9,9,9),1);
 assert.equal(echo.entangledPairs,1);
 assert.equal(mask(echo,9,4,10,3),1);
 assert.equal(mask(echo,9,4,8,5),2);
 const race=MASTER_LEVELS[38];
 // A single reverse shift used to substitute for two simultaneous shifts.
 const shortcut=race.solution.filter(p=>p.x!==7||p.y!==10)
  .map(p=>p.x===7&&p.y===5?{...p,rot:2}:p);
 assert.equal(verifyPuzzleSolution(race,shortcut).valid,false);
 assert.equal(mask(loop,7,7,7,8),3);
 assert.equal(mask(loop,7,7,6,8),4);
 assert.equal(mask(loop,7,13,6,13),7);
 assert.equal(mask(port,10,5,11,5),7);
 assert.equal(mask(port,11,5,12,5),0);
 assert.equal(mask(port,11,5,11,6),1);
 assert.equal(mask(port,8,9,7,9),6);
 assert.equal(mask(duet,6,6,7,6),4);
 assert.equal(mask(duet,7,6,6,6),2);
 assert.equal(mask(duet,10,6,9,5),4);
 assert.equal(mask(duet,2,6,3,7),2);
});

test('43–50 cover every biome, sharing ports, feedback and a second starburst phase',()=>{
 const chapter=MASTER_LEVELS.slice(42);
 assert.equal(new Set(MASTER_WORLDS.slice(42)).size,8);
 const solved=chapter.map(l=>{
  assert.ok(l.solution.length>=13);
  const {result}=verifyPuzzleSolution(l,l.solution);
  assert.equal(result.total,26);
  assert.equal(result.truncated,false);
  return result;
 });
 const out=(i,x,y)=>solved[i-43].segments.filter(s=>s.x===x&&s.y===y);
 const colours=(i,x,y)=>new Set(out(i,x,y).map(s=>s.color));
 assert.deepEqual([[4,4],[10,4],[4,10],[10,10]].map(([x,y])=>out(43,x,y)[0].color),[1,4,2,4]);
 assert.equal(solved[1].entangledPairs,1);
 assert.deepEqual(colours(44,3,1),new Set([1]));
 for(const x of [2,12])for(const y of [2,12])assert.equal(out(45,x,y).length,2);
 assert.equal(out(46,7,7).length,4);
 assert.equal(out(47,5,5).length,3);
 for(const y of [1,13])assert.deepEqual(colours(48,7,y),new Set([1,2,4]));
 for(const y of [3,11])assert.deepEqual(colours(49,7,y),new Set([2]));
 const rays=out(50,7,7);
 assert.equal(new Set(rays.map(s=>s.nx+15*s.ny)).size,8);
 assert.deepEqual(colours(50,7,7),new Set([7,1,4]));
});

test('a trade-off on White bridge explains both crystals only at the verified step',()=>{
 const level=MASTER_LEVELS[10],pieces=createPuzzlePieces(level);
 for(let i=0;i<8;i++){
  const {action,preview}=contextualHint(level,pieces,3,'pl',level.solution);
  Object.assign(pieces.find(p=>p.id===action.pieceId),preview,{inTray:false});
 }
 for(const lang of ['pl','en']){
  const hint=stage=>contextualHint(level,pieces,stage,lang,level.solution);
  assert.doesNotMatch(hint(1).body+hint(2).body,/\(\d+, \d+\)/);
  const {reason,verified}=hint(3);
  assert.ok(verified);
  assert.match(reason,/\(13, 5\).*(Zielony|green).*\(11, 10\)/);
 }
});

for(const lang of ['pl','en'])test('expert hints lead to every win without assuming tray IDs · '+lang,()=>{
 for(const level of MASTER_LEVELS){
  const pieces=createPuzzlePieces(level);
  for(const [index,p] of pieces.entries())p.id=index+801;
  const clue=step=>contextualHint(level,pieces,step,lang,level.solution);
  for(const stage of [1,2]){
   const opening=clue(stage);
   assert.equal(opening.body,level.hints[stage-1][lang]);
   assert.equal(opening.focus,null);
   assert.ok(!opening.preview);
  }
  for(let i=0;i<level.solution.length;i++){
   const {verified,preview,action,body,forecast}=clue(3);
   assert.ok(verified&&preview&&action.kind==='place',level.title.en+' move '+i);
   assert.doesNotMatch(body,/undefined|NaN/);
   const item=pieces.find(p=>p.id===action.pieceId);
   assert.ok(item.inTray&&item.type===preview.type);
   const equivalent=pieces.findLast(p=>p.inTray&&p.type===item.type);
   const before=trace(pieces);
   Object.assign(equivalent,preview,{inTray:false});
   const after=trace(pieces);
   assertLightPath(before,forecast,after);
   const changes=pieces.filter(p=>p.type==='target'&&
    ((before.received.get(p.id)??0)===p.color)!==((after.received.get(p.id)??0)===p.color));
   assert.deepEqual(forecast.changes.map(p=>p.id),changes.map(p=>p.id));
   for(const stage of [1,2]){
    const early=clue(stage);
    assert.doesNotMatch(early.body,/undefined|NaN/);
    assert.equal(early.forecast,undefined);
   }
  }
  assert.ok(trace(pieces).won,level.title.en);
  assert.equal(masterClue(level,pieces,trace(pieces),1),null);
 }
});
