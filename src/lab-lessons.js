// Completion is based on measured output rays. Multiple settings can
// satisfy the same assignment, with no reference to a campaign solution.
export const lessons=[
 ['mirror','Skieruj wiązkę w dół ↓.','Send the beam down ↓.',
  'Zmień kąt lustra. Ciemna strona pochłania światło.','Turn the mirror. Its dark face absorbs light.',[[4,7]]],
 ['filter','Z białego światła uzyskaj sam błękit.','Get only blue from white light.',
  'Wybierz barwę filtra. Zostaw białe RGB na wejściu.','Set the filter colour. Keep RGB at the input.',[[2,4]]],
 ['splitter','Wyślij biel w prawo i w dół jednocześnie.','Send white right and down together.',
  'Jedna wiązka biegnie prosto. Obrót zmienia kierunek drugiej.','One beam continues straight. Rotate to steer the other.',[[2,7],[4,7]]],
 ['complementor','Uzyskaj magentę (RB) na wyjściu.','Produce magenta (RB).',
  'Dopełniacz wysyła składowe, których brakuje do bieli.','The complementor emits the channels missing from white.',[[2,5]]],
 ['logicGate','Dwa różne kolory mają dać samą zieleń.','Use two different colours to get only green.',
  'Bramka przepuszcza tylko wspólne składowe obu wiązek.','Only channels shared by both beams pass.',[[2,2]]],
 ['spectralSwitch','Z bieli wyślij żółty w górę i błękit w prawo.','From white, send yellow up and blue right.',
  'Klucz wybiera składniki, które skręcą. Żółty składa się z R i G.','The key selects which channels turn. Yellow contains R and G.',[[0,3],[2,4]]],
 ['linkedMirror','Obie białe wiązki mają zawrócić do swoich laserów.','Return both white beams to their emitters.',
  'Ustaw obie jasne strony prostopadle do wiązek.','Face both reflective surfaces directly into the beams.',[[2,7],[6,7]]]
];

export function completed(lesson,state,record){
 const [type,,,,,goal]=lesson;
 if(type!==state.type||record.result.truncated||record.result.unsupported.length)return false;
 if(type==='filter'&&state.color!==7)return false;
 if(type==='logicGate'&&state.color===state.second)return false;
 return record.outputs.length===goal.length&&goal.every(([d,c])=>record.outputs.some(r=>r.dir===d&&r.color===c));
}
