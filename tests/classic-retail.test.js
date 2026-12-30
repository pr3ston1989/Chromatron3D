import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {extractChromatronExecutable} from '../src/classic-exe.js';
import {convertClassicPack,convertRetailLibrary} from '../src/classic-import.js';
import {archiveStories} from '../src/archive-stories.js';
import {archiveStory,prepareArchive} from '../src/archive.js';
import {validateLevels} from '../src/levels.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {trace} from '../src/optics.js';
import {receiverInputs} from '../src/analysis.js';
import {contextualHint} from '../src/hint-assistant.js';
import {guideCue} from '../src/hint-controls.js';
import {classicStrategy} from '../src/classic-strategies.js';
import {classicTechnique} from '../src/classic-techniques.js';
import {routeLesson} from '../src/classic-lessons.js';
import {assertLightPath} from './assert-light-path.js';

function checkForecast(before,forecast,pieces){
 const after=trace(pieces);
 if(before.truncated||after.truncated||before.unsupported.length||after.unsupported.length){
  assert.equal(forecast,null);
  return;
 }
 assertLightPath(before,forecast,after);
 const expected=[];
 for(const p of pieces.filter(p=>p.type==='target')){
  const wasCorrect=(before.received.get(p.id)??0)===p.color;
  const isCorrect=(after.received.get(p.id)??0)===p.color;
  if(wasCorrect!==isCorrect)expected.push([p.x,p.y,isCorrect]);
 }
 assert.deepEqual(forecast.changes.map(p=>[p.x,p.y,p.gain]),expected);
}

// Exercise the public instructions without looking up their destinations
// in the winning layout. Five reproducible drafts per puzzle include
// misplaced tools, different angles and occupied destinations.
function checkDrafts(level,seed){
 const random=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
 for(let trial=0;trial<5;trial++){
  const pieces=createPuzzlePieces(level);
  const at=(x,y)=>pieces.find(p=>!p.inTray&&p.x===x&&p.y===y);
  for(const [index,p] of pieces.entries()){
   if(!p.inTray||random(4)===1)continue;
   const correct=level.solution.find(m=>m.index===index);
   let x=random(15),y=random(15);
   if(correct&&random(2))({x,y}=correct);
   if(!at(x,y))Object.assign(p,{x,y,inTray:false,rot:random(8)});
  }
  for(let turn=0;turn<90&&!trace(pieces).won;turn++){
   const before=trace(pieces);
   const hint=contextualHint(level,pieces,3,'pl',level.solution,before);
   const {focus,preview,instruction,verified}=hint;
   const picked=pieces.find(p=>p.id===guideCue(hint,null,false).pick);
   assert.ok(picked,'The exact guide must select a live instrument');
   assert.ok(verified&&focus&&instruction);
   const {x,y}=focus;
   if(!preview){
    assert.match(instruction,/Odłóż/);
    assert.equal(picked,at(x,y));
    assert.equal(guideCue(hint,picked,false).control,'return-tray');
    at(x,y).inTray=true;
    checkForecast(before,hint.forecast,pieces);
    continue;
   }
   const from=instruction.match(/z pola \((\d+), (\d+)\)/);
   const part=from?at(+from[1],+from[2]):at(x,y)??pieces.find(p=>p.inTray&&p.type===preview.type&&
    (p.type!=='filter'||p.color===preview.color));
   assert.equal(part?.type,preview.type);
   assert.equal(picked,part,'Select the source named in the instructions');
   assert.equal(hint.action.kind,from?'move':part.inTray?'place':'turn');
   if(from)assert.equal(guideCue(hint,picked,false).control,'relocate');
   assert.ok(!at(x,y)||at(x,y)===part);
   Object.assign(part,{x,y,rot:preview.rot,inTray:false});
   checkForecast(before,hint.forecast,pieces);
  }
  assert.ok(trace(pieces).won,'Guide stalled on draft '+trial+' of '+level.sourceGame+'/'+level.sourceIndex);
 }
}

const originalI=new URL('../original/chromatron.exe',import.meta.url);
test('local retail Archive I wins via bilingual clues and protects completed connections on both long routes',
 {skip:!existsSync(originalI)},()=>{
 const raw=extractChromatronExecutable(readFileSync(originalI));
 const {levels,archive}=convertRetailLibrary(raw);
 assert.equal(levels.length,50);
 assert.equal(archive.length,12);
 assert.equal(new Set([...levels,...archive].map(l=>l.sourceIndex)).size,62);
 assert.deepEqual(archive.map(l=>l.solution.length),[11,15,8,10,5,6,80,55,8,15,7,8]);
 const previous=convertClassicPack({...raw,level_order:raw.archive_order},{game:1,strict:false});
 const migrated=prepareArchive(validateLevels(JSON.parse(JSON.stringify(previous))));
 assert.deepEqual(migrated.map(l=>l.solution),archive.map(l=>l.solution));
 assert.equal(prepareArchive(archive.toReversed()),null);
 for(const [index,level] of archive.entries()){
  const story=archiveStories[index];
  assert.equal(archiveStory(level),story);
  assert.equal(archiveStory(level,level.solution.slice(1)),null);
  const pieces=createPuzzlePieces(level);
  for(const p of pieces)if(p.inTray)p.rot=0;
  assert.equal(trace(pieces).won,false);
  const seen=new Set(),last={};
  for(let turn=0;turn<level.solution.length;turn++){
   const before=trace(pieces);
   const guide=contextualHint(level,pieces,3,'pl',level.solution,before);
   assert.ok(guide.verified&&guide.preview&&guide.reason);
   for(const lang of ['pl','en']){
    const look=contextualHint(level,pieces,1,lang,level.solution,before);
    const experiment=contextualHint(level,pieces,2,lang,level.solution,before);
    assert.ok(look.verified&&experiment.verified);
    assert.equal(look.focus,null);
    assert.notEqual(look.body,last[lang]);
    last[lang]=look.body;
    seen.add(look.body);
    assert.doesNotMatch(look.body+experiment.body,/\(\d+, \d+\)|\d+°|undefined|NaN/);
    if(turn===0){
     assert.equal(look.body,story.look[lang]);
     assert.equal(experiment.body,story.try[lang]);
    }
   }
   const part=pieces.find(p=>p.id===guide.action.pieceId);
   assert.ok(part.inTray);
   const {x,y,rot}=guide.preview;
   Object.assign(part,{x,y,rot,inTray:false});
   checkForecast(before,guide.forecast,pieces);
   if(story.long){
    const after=trace(pieces);
    for(const t of pieces.filter(p=>p.type==='target'&&before.received.get(p.id)===p.color))
     assert.equal(after.received.get(t.id),t.color,'Lost a lit receiver on '+(index+1)+' step '+(turn+1));
   }
  }
  assert.ok(trace(pieces).won);
  for(const beat of Object.values(story.beats))assert.ok(seen.has(beat.en)&&seen.has(beat.pl));
  checkDrafts(level,3100+index);
 }
});

for(const game of [1,2,3,4]){
 const file=new URL('../original/chromatron'+(game===1?'':game)+'.exe',import.meta.url);
 test('local Windows retail pack '+game+' decodes and all 50 solutions win',{skip:!existsSync(file)},()=>{
  const raw=extractChromatronExecutable(readFileSync(file));
  const damaged=readFileSync(file);
  damaged[0x3e8]^=1;
  assert.throws(()=>extractChromatronExecutable(damaged),/checksum/);
  assert.equal(raw.detectedGame,game);
  const pack=convertClassicPack(raw,{game});
  assert.equal(pack.length,50);
  assert.equal(new Set(pack.map(p=>p.sourceIndex)).size,50);
  const gateSlots=[],primarySlots=[];
  const seenClues={pl:new Set(),en:new Set(),technique:new Set(),confirmation:new Set()};
  for(const [slot,level] of pack.entries()){
   assert.equal(trace(createPuzzlePieces(level)).won,false,'starts unsolved '+slot);
   const verdict=verifyPuzzleSolution(level,level.solution);
   assert.ok(verdict.valid,'verified solution '+slot);
   const pieces=createPuzzlePieces(level);
   for(const part of pieces)if(part.inTray)part.rot=0;
   for(const language of ['pl','en']){
    const editorial=classicStrategy(level,language);
    assert.ok(editorial,'Missing '+language+' strategy '+game+':'+(slot+1));
    assert.equal(contextualHint(level,pieces,1,language,level.solution).body,editorial);
    assert.ok(!seenClues[language].has(editorial),'Repeated strategy '+slot);
    seenClues[language].add(editorial);
   }
   const {focus,verified,body}=contextualHint(level,pieces,2,'pl',level.solution);
   const editorial=classicTechnique(level,level.solution);
   assert.ok(editorial,'Missing technique '+game+':'+(slot+1));
   const middle=routeLesson(editorial.id,false),closing=routeLesson(editorial.id,true);
   assert.ok(middle&&closing&&middle!==closing,'Two coaching checkpoints for '+game+':'+(slot+1));
   assert.equal(body,editorial.technique,'Techniques must guide the live opening');
   assert.ok(verified&&!focus&&!/\(\d+, \d+\)|\d+°/.test(body),'Second clue disclosed an exact move');
   for(const key of ['technique','confirmation']){
    assert.ok(!seenClues[key].has(editorial[key]),'Repeated '+key+' '+slot);
    seenClues[key].add(editorial[key]);
   }
   // Follow exact clues with interchangeable inventory pieces, as a player can.
   const at=(p,x,y)=>!p.inTray&&p.x===x&&p.y===y;
   let previousObservation;
   for(let count=0;count<=level.solution.length&&!trace(pieces).won;count++){
    const exact=contextualHint(level,pieces,3,'pl',level.solution);
    assert.ok(exact.verified&&exact.focus,'Missing exact clue '+game+':'+(slot+1));
    assert.ok(exact.reason,'Explain the next step');
    for(const lang of ['pl','en']){
     const observation=contextualHint(level,pieces,1,lang,level.solution);
     const experiment=contextualHint(level,pieces,2,lang,level.solution);
     assert.ok(observation.verified&&experiment.verified);
     assert.equal(observation.focus,null);
     if(lang==='pl'){
      assert.notEqual(observation.body,previousObservation,'Stale observation '+game+'-'+(slot+1)+' step '+count);
      previousObservation=observation.body;
     }
     assert.notEqual(observation.body,experiment.body);
     assert.doesNotMatch(observation.body+experiment.body,/\(\d+, \d+\)|\d+°|undefined|NaN|\btype[A-Z]/);
     assert.equal(experiment.preview,undefined);
     assert.equal(observation.forecast,undefined);
     assert.equal(experiment.forecast,undefined);
     assert.equal(observation.action,undefined);
     assert.equal(experiment.action,undefined);
     if(experiment.focus)assert.deepEqual(experiment.focus,exact.focus);
     if(observation.crystal)assert.ok(pieces.some(p=>p.type==='target'&&p.x===observation.crystal.x&&p.y===observation.crystal.y));
     assert.ok(observation.beam,'Trace the incident light, including portal entrances');
     if(observation.beam){
      const {x,y,nx,ny,color}=observation.beam,dx=Math.sign(nx-x),dy=Math.sign(ny-y);
      const live=trace(pieces);
      for(let i=0;i<Math.max(Math.abs(nx-x),Math.abs(ny-y));i++){
       assert.ok(live.segments.some(r=>r.x===x+i*dx&&r.y===y+i*dy&&r.nx===r.x+dx&&r.ny===r.y+dy&&r.color===color));
      }
     }
    }
    const {x,y}=exact.focus;
    const move=level.solution.find(m=>m.x===x&&m.y===y);
    assert.ok(move);
    if(level.pieces[move.index][0]==='mobileTeleporter'){
     assert.match(exact.instruction,/Obrót nie ma znaczenia/);
     assert.doesNotMatch(exact.instruction,/°/);
    }else assert.ok(exact.instruction?.includes(move.rot*45+'°'),'Invalid guide angle '+slot);
    assert.ok(exact.instruction.includes('('+x+', '+y+')'),'Missing marked cell '+slot);
    if(count===0)assert.ok(exact.body.endsWith(editorial.confirmation),'Missing editorial check '+slot);
    else assert.ok(!exact.body.endsWith(editorial.confirmation),'Opening persists after the first move '+slot);
    const want=pieces[move.index];
    const part=pieces.find(p=>at(p,x,y))||pieces.find(p=>p.inTray&&p.type===want.type&&
     (p.type!=='filter'||p.color===want.color));
    assert.ok(part,'Exact clue needs a part not available '+slot);
    assert.equal(guideCue(exact,null,false).pick,part.id);
    // Interchangeable optics may have different cosmetic tints. Check
    // against the available copy, including the actual filter channel.
    assert.deepEqual(exact.preview,{type:part.type,color:part.color,rot:move.rot,x,y});
    const before=trace(pieces);
    Object.assign(part,{x,y,rot:move.rot,inTray:false});
    checkForecast(before,exact.forecast,pieces);
   }
   const final=trace(pieces);
   assert.ok(final.won,'Exact hints do not reach a win '+game+':'+(slot+1));
   for(const target of pieces.filter(p=>p.type==='target')){
    const rays=receiverInputs(pieces,final,target);
    assert.equal(rays.reduce((mask,r)=>mask|r.color,0),target.color,'Receiver inputs '+game+':'+(slot+1));
    assert.ok(rays.every(r=>!r.extra&&!r.source.inTray&&r.source.type!=='target'));
   }
   checkDrafts(level,game*100+slot);
   if(game===4){
    for(const [kind,slots] of [['logicGate',gateSlots],['primaryLogicGate',primarySlots]]){
     const active=level.solution.some(step=>level.pieces[step.index][0]===kind&&
      verdict.result.segments.some(s=>s.x===step.x&&s.y===step.y));
     if(active)slots.push(slot+1);
    }
   }
  }
  // Independently recorded gate activity in the reference remake.
  if(game===4){
   assert.deepEqual(gateSlots,[4,5,6,15,50]);
   assert.deepEqual(primarySlots,[41,42]);
  }
 });
}

test('local Archive XII keeps the board intact with three and four pieces missing',
 {skip:!existsSync(originalI)},async()=>{
 const {checkEndings}=await import('../scripts/audit-continuations.mjs');
 const {archive}=convertRetailLibrary(extractChromatronExecutable(readFileSync(originalI)));
 const rows=checkEndings(archive[11],512,[3,4]);
 assert.equal(rows.length,2);
 assert.ok(rows.every(r=>r.status==='solved'&&r.preserved));
});
