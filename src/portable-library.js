import {validateLevels} from './levels.js';
import {prepareArchive} from './archive.js';
import {verifyPuzzleSolution} from './puzzle-solver.js';

// Portable libraries are external data. Validate the entire set before
// exposing any new campaign or applying private free selection.
export function portableLibrary(data){
 if(data?.format!=='chromatron-private-v1'||!Array.isArray(data.packs)||data.packs.length!==4)return null;
 try{
  const packs=data.packs.map(({game,levels,archive},i)=>{
   if(game!==i+1||!Array.isArray(levels)||levels.length!==50)throw Error('Missing campaign');
   const pack=validateLevels(levels);
   if(!pack.every(l=>l.sourceGame===game&&l.startMovablesInTray&&l.solution&&verifyPuzzleSolution(l,l.solution).valid))
    throw Error('Invalid campaign');
   if(game!==1)return {game,levels:pack};
   const bonus=prepareArchive(validateLevels(archive));
   if(!bonus)throw Error('Invalid archive');
   return {game,levels:pack,archive:bonus};
  });
  return {packs,freeSelect:data.freeSelect===true};
 }catch{return null}
}
