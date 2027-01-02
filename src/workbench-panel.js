import {workbench,sandboxKey,encodeScene,decodeScene,simulateScene,editScene} from './sandbox.js';
import {labTypes,preset} from './optical-lab.js';
import {drawLightChart} from './light-chart.js';
import {colors} from './variant-map.js';
import {colorName,channels} from './analysis.js';
import {t} from './i18n.js';

export function createWorkbench({$,storage,close}){
 const bench=workbench(),canvas=$('bench-canvas'),tool=$('bench-type'),tip=$('bench-tip');
 const palette=$('bench-colors'),input=$('bench-import');
 let lang,cursor={x:7,y:7},anchor=null,rot=0,color=7,erase=false,record,session=0;
 const label=(pl,en)=>lang==='pl'?pl:en;
 function sync(){
  $('bench-angle').textContent=rot*45+'°';
  $('bench-undo').disabled=!bench.canUndo;
  $('bench-redo').disabled=!bench.canRedo;
  $('bench-clear').disabled=!bench.board.length;
  $('bench-erase').setAttribute('aria-pressed',String(erase));
  canvas.style.cursor=erase?'not-allowed':'crosshair';
  palette.hidden=!['laser','target','filter'].includes(tool.value);
  for(const b of palette.children){
   b.hidden=b.value==='0'&&tool.value!=='target';
   b.setAttribute('aria-pressed',String(+b.value===color));
  }
  tip.textContent=anchor?label('Wskaż drugie puste pole pary.','Select the second empty cell of the pair.'):
   erase?label('Wskaż przyrząd do usunięcia.','Pick a device to erase.'):
   label('Kliknij, aby ustawić. Prawy przycisk obraca. Delete usuwa.','Click to place. Right click rotates. Delete removes.');
 }
 const backdrop=document.createElement('canvas');
 backdrop.width=canvas.width;backdrop.height=canvas.height;
 function paint(){
  const c=canvas.getContext('2d');
  c.save();
  c.resetTransform();
  c.clearRect(0,0,canvas.width,canvas.height);
  c.drawImage(backdrop,0,0);
  const scale=canvas.width/17;
  c.setTransform(scale,0,0,scale,1.5*scale,1.5*scale);
  c.textAlign='center';c.textBaseline='middle';
  for(const p of record.saved){
   if(p.type==='target'){
    c.fillStyle=colors[p.color];c.beginPath();c.arc(p.x,p.y,.39,0,Math.PI*2);c.fill();
    c.lineWidth=.085;
    c.strokeStyle=(record.result.received.get(p.id)??0)===p.color?'#a6ffd4':'#99b6d2';c.stroke();
   }
   if(p.coupling){
    c.fillStyle='#ffcc78';c.font='bold .35px system-ui';c.fillText(p.coupling.letter,p.x+.32,p.y-.32);
   }
  }
  for(const p of [anchor,cursor])if(p){
   c.lineWidth=.055;c.strokeStyle=p===anchor?'#ffd976':erase?'#ff8f7a':'#5eeaff';
   c.strokeRect(p.x-.49,p.y-.49,.98,.98);
  }
  c.restore();
  $('bench-coords').textContent=cursor.x+', '+cursor.y;
 }
 function draw(save=true){
  sync();
  record=simulateScene(bench.board);
  drawLightChart(backdrop,record,7);
  paint();
  const r=record.result;
  $('bench-result').textContent=r.truncated||r.unsupported.length?t(lang,'analysisWarning'):
   (r.won?'✓ ':'')+t(lang,'variantLit',r);
  if(save)try{storage().setItem(sandboxKey,encodeScene(bench.board))}
  catch{tip.textContent=t(lang,'variantStorage')}
 }
 function choose(){
  rot=preset(tool.value).rot;
  color=['filter','target'].includes(tool.value)?1:7;
  anchor=null;erase=false;sync();paint();
 }
 function open(language){
  session++;lang=language;
  tool.replaceChildren(...labTypes.map(id=>new Option(t(lang,id==='linkedMirror'?id:'type'+id[0].toUpperCase()+id.slice(1)),id)));
  palette.replaceChildren(...[1,2,4,3,5,6,7,0].map(value=>{
   const b=document.createElement('button');
   b.type='button';b.value=value;b.style.setProperty('--beam',colors[value]);
   b.textContent=value?channels(value).join(''):'Ø';
   b.title=value?colorName(value,lang):label('Ciemny rezonator','Dark receiver');
   b.setAttribute('aria-label',b.title);
   b.onclick=()=>{color=value;erase=false;sync();paint()};
   return b;
  }));
  let error=false;
  try{
   const raw=storage().getItem(sandboxKey);
   if(raw)bench.start(decodeScene(raw));
  }catch{error=true}
  tool.value='laser';rot=2;color=7;erase=false;anchor=null;draw(false);
  if(error)tip.textContent=t(lang,'variantStorage');
 }
 function place(action){
  const {x,y}=cursor,type=tool.value;
  if(action===undefined&&erase)action='erase';
  if(action===undefined&&type==='linkedMirror'&&!anchor){
   if(bench.board.some(p=>p.x===x&&p.y===y)){
    tip.textContent=label('Wybierz puste pole.','Select an empty cell.');return;
   }
   anchor={x,y,rot};sync();paint();return;
  }
  const next=editScene(bench.board,x,y,action??{type,rot,anchor,color:palette.hidden?0:color});
  if(anchor&&next===bench.board)return;
  anchor=null;bench.edit(next);draw();
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  const x=Math.floor(17*(e.clientX-r.left)/r.width)-1;
  const y=Math.floor(17*(e.clientY-r.top)/r.height)-1;
  if(x<0||x>=15||y<0||y>=15)return false;
  cursor={x,y};return true;
 }
 canvas.onclick=e=>{if(point(e))place()};
 canvas.oncontextmenu=e=>{e.preventDefault();if(point(e))place(e.shiftKey?-1:1)};
 canvas.onpointermove=e=>{
  const {x,y}=cursor;
  if(point(e)&&(x!==cursor.x||y!==cursor.y))paint();
 };
 tool.onchange=choose;
 const rotate=d=>{rot=(rot+d+8)%8;sync()};
 $('bench-left').onclick=()=>rotate(-1);
 $('bench-right').onclick=()=>rotate(1);
 $('bench-undo').onclick=()=>{anchor=null;bench.back();draw()};
 $('bench-redo').onclick=()=>{anchor=null;bench.forward();draw()};
 $('bench-clear').onclick=()=>{anchor=null;bench.edit([]);draw()};
 $('bench-erase').onclick=()=>{anchor=null;erase=!erase;sync();paint()};
 $('bench-save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([encodeScene(bench.board)],{type:'application/json'}));
  link.download='Chromatron-Lab.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 };
 $('bench-load').onclick=()=>input.click();
 input.onchange=async()=>{
  const file=input.files[0],ticket=session;
  input.value='';if(!file)return;
  try{
   if(file.size>64000)throw Error();
   const pieces=decodeScene(await file.text());
   if(ticket!==session)return;
   anchor=null;bench.edit(pieces);draw();
  }catch{if(ticket===session)tip.textContent=label('Nieprawidłowy plik planszy.','Invalid board file.')}
 };
 $('bench-close').onclick=close;
 function key(e){
  if(e.metaKey||e.altKey||e.isComposing)return false;
  if(e.code==='Escape'&&(anchor||erase)){anchor=null;erase=false;sync();paint()}
  else if(e.ctrlKey&&['KeyZ','KeyY'].includes(e.code))$(e.code==='KeyY'||e.shiftKey?'bench-redo':'bench-undo').click();
  else if(e.ctrlKey)return false;
  else if(e.code==='KeyQ'||e.code==='KeyE')rotate(e.code==='KeyQ'?-1:1);
  else if(e.target!==canvas)return false;
  else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.code)){
   const move=axis=>Math.max(0,Math.min(14,axis));
   cursor={x:move(cursor.x+(e.code==='ArrowRight')-(e.code==='ArrowLeft')),y:move(cursor.y+(e.code==='ArrowDown')-(e.code==='ArrowUp'))};
   paint();
  }else if(e.key==='Enter'||e.code==='Space')place();
  else if(e.code==='Delete'||e.code==='Backspace')place('erase');
  else if(e.code==='KeyR')place(1);
  else return false;
  e.preventDefault();return true;
 }
 return {open,key,release(){session++;anchor=null;record=null}};
}
