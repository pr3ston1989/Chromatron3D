import './desktop-game.css';
import {mountVideoSettings} from './video-settings.js';

// The installed game shares one native display mode with its keyboard
// shortcuts. A regular tab continues to use the document Fullscreen API.
export function mountDesktop($,onDisplay,videoActions){
 const bridge=window.chromatronDesktop;
 if(!bridge||location.protocol!=='chromatron:')return null;
 const app=$('app'),menu=$('main-menu'),actions=menu.querySelector('nav');
 app.classList.add('native-game');
 const exit=document.createElement('button');
 exit.type='button';
 exit.id='menu-exit';
 actions.append(exit);
 const marks={
  'menu-campaign':'M12 2 22 12 12 22 2 12Z M12 7 17 12 12 17 7 12Z',
  'menu-orbital':'M4 13a8 8 0 1 1 4 6 M2 19 Q7 9 22 6 Q17 16 2 19Z',
  'menu-settings':'M3 6H8M13 6H21M3 12H14M19 12H21M3 18H6M11 18H21 M8 4h5v4H8Z M14 10h5v4h-5Z M6 16h5v4H6Z',
  'menu-guide':'M4 3H20V20L12 18 4 20Z M12 3V18 M7 8H9 M15 8H17 M7 12H9 M15 12H17',
  'menu-exit':'M12 2V12 M7 5a9 9 0 1 0 10 0'
 };
 exit.innerHTML='<span class="menu-symbol" aria-hidden="true"></span><span></span>';
 for(const [id,path] of Object.entries(marks)){
  $(id).querySelector('.menu-symbol').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
 }
 const footer=document.createElement('footer');
 footer.className='desktop-legend';
 footer.innerHTML='<span><kbd>↑</kbd> <kbd>↓</kbd> <b></b></span><span><kbd>Enter</kbd> <b></b></span><span><kbd>Alt</kbd> + <kbd>Enter</kbd> <b></b></span><small></small>';
 menu.append(footer);
 const caption=document.createElement('div');
 caption.className='desktop-place';
 menu.append(caption);
 const quit=document.createElement('dialog');
 quit.id='exit-prompt';
 quit.setAttribute('aria-labelledby','exit-title');
 quit.innerHTML='<h2 id="exit-title"></h2><div><button id="exit-back" type="button" autofocus></button><button id="exit-game" type="button"></button></div>';
 menu.append(quit);
 const settings=$('settings-content');
 const video=mountVideoSettings($,videoActions);
 // Keep one source of truth for quality, locale and persistence.
 const controls=['menu-language','menu-quality'].map(id=>{
  const select=$(id),button=document.createElement('button');
  button.type='button';
  button.id=id+'-cycle';
  button.className='desktop-cycle';
  button.innerHTML='<i aria-hidden="true">‹</i><b></b><i aria-hidden="true">›</i>';
  const label=select.labels[0];
  label.htmlFor=button.id;
  select.hidden=true;
  select.after(button);
  const advance=step=>{
   select.selectedIndex=(select.selectedIndex+select.length+step)%select.length;
   select.dispatchEvent(new Event('change',{bubbles:true}));
  };
  button.onclick=e=>advance(e.target===button.firstChild?-1:1);
  button.onkeydown=e=>{
   if(e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   if(!e.repeat)advance(e.key==='ArrowLeft'?-1:1);
  };
  return ()=>{
   const value=select.selectedOptions[0]?.textContent??'';
   button.querySelector('b').textContent=value;
   button.setAttribute('aria-label',label.textContent+' · '+value);
  };
 });
 settings.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowUp','ArrowDown'].includes(e.key))return;
  const rows=[...settings.querySelectorAll('button:enabled,input:enabled')].filter(o=>o.getClientRects().length);
  const index=rows.indexOf(e.target);
  if(index<0)return;
  e.preventDefault();
  rows[(index+rows.length+(e.key==='ArrowUp'?-1:1))%rows.length].focus();
 });
 let full=false,pl=true;
 function update(){
  const hints=pl?['Nawigacja','Wybierz',full?'Tryb okienkowy':'Pełny ekran']:
   ['Navigate','Select',full?'Windowed':'Full screen'];
  footer.querySelectorAll('b').forEach((el,i)=>{el.textContent=hints[i]});
  exit.lastElementChild.textContent=pl?'Wyjdź z gry':'Quit game';
  $('exit-title').textContent=pl?'Zakończyć grę?':'Quit the game?';
  $('exit-back').textContent=pl?'Wróć':'Back';
  $('exit-game').textContent=pl?'Zakończ':'Quit';
  caption.textContent=$('mission-world').textContent;
 }
 function changed(mode){
  if(full===mode)return;
  full=mode;
  update();
  onDisplay();
 }
 bridge.onDisplay(changed);
 // Capture even inside a dialog or a focused menu button. Don't let
 // Alt+Enter activate the focused action as well.
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;
  if(e.altKey?e.key!=='Enter':e.code!=='F11')return;
  e.preventDefault();
  e.stopPropagation();
  if(!e.repeat)void bridge.toggle().then(changed);
 },true);
 bridge.display().then(state=>{
  if(!state)return;
  footer.querySelector('small').textContent='v'+state.version;
  changed(state.full);
 });
 exit.onclick=()=>quit.showModal();
 $('exit-back').onclick=()=>quit.close();
 $('exit-game').onclick=()=>bridge.exit();
 // showModal restores the opener synchronously. Focusing again from
 // the later close event would steal the player's next arrow key.
 quit.addEventListener('keydown',e=>{
  // Native Escape dismisses the confirmation without resuming the board.
  e.stopPropagation();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();
   $(e.key==='ArrowRight'?'exit-game':'exit-back').focus();
  }
 });
 actions.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const items=[...actions.querySelectorAll('button:enabled')].filter(o=>o.getClientRects().length);
  const at=items.indexOf(e.target);
  if(at<0)return;
  e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?items.length-1:
   (at+(e.key==='ArrowUp'?-1:1)+items.length)%items.length;
  items[next].focus({preventScroll:true});
 });
 return {
  video,
  get fullscreen(){return full},
  toggle:async()=>changed(await bridge.toggle()),
  syncControls(){for(const refresh of controls)refresh();video.sync(pl,full)},
  sync(language){pl=language==='pl';update()}
 };
}
