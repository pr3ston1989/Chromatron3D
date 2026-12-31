import routes from './hint-routes.json' with {type:'json'};
import {verifyPuzzleSolution} from './puzzle-solver.js';
import {movable} from './optics.js';

// Book patches are indexed only by the built-in campaign and stage.
// Never trust a title or a saved ID to select moves for an imported puzzle.
export function preparedRoutes(level,campaign,index){
 const main=level.solution;
 if(!Array.isArray(main))return [];
 const options=routes[campaign]?.[index]??[];
 return [main,...options.map(edits=>main.flatMap(move=>{
  const patch=edits.find(([id])=>id===move.index);
  if(!patch)return [move];
  const [,x,y,rot]=patch;
  return x<0?[]:[{index:move.index,x,y,rot}];
 }))];
}

function matching(level,placed,route){
 let score=0;
 for(const p of placed){
  const at=route.find(m=>m.x===p.x&&m.y===p.y);
  if(!at)continue;
  const [type,,,,color]=level.pieces[at.index];
  if(type!==p.type||(type==='filter'&&p.color!==color))continue;
  score+=p.rot===at.rot?3:1;
 }
 return score;
}

// Only compare positions when the player opens the hint card. A pinned
// guide stays on that route through partial turns, moves and undo. Validate
// each selected route once and reuse the exact same solved trace for it.
export function createHintBook(level,campaign,index){
 const [main,...alternates]=preparedRoutes(level,campaign,index);
 const saved=new Map();
 function read(moves){
  if(!moves)return null;
  if(!saved.has(moves)){
   const check=verifyPuzzleSolution(level,moves);
   saved.set(moves,check.valid?{moves,check,alternative:moves!==main}:null);
  }
  return saved.get(moves);
 }
 let chosen;
 return {
  current(){return chosen??=read(main)},
  select(pieces){
   chosen=read(main);
   if(!chosen||!alternates.length)return chosen;
   const placed=pieces.filter(p=>!p.inTray&&movable.has(p.type)&&!p.coupling);
   if(!placed.length)return chosen;
   let best=main,score=matching(level,placed,main);
   for(const route of alternates){
    if(score===3*placed.length)break;
    const value=matching(level,placed,route);
    if(value>score){best=route;score=value}
   }
   chosen=read(best)??chosen;
   return chosen;
  }
 };
}
