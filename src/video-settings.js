import {displayChoices} from './display-options.js';
import {adapterCaption} from './video-adapter.js';
import {pcPanel} from './pc-panel.js';

const labels={
 mode:['Tryb ekranu','Display mode'],resolution:['Rozdzielczość 3D','3D resolution'],
 quality:['Profil jakości','Quality preset'],fps:['Limit klatek','Frame limit'],precision:['Modele Ultra','Ultra models'],
 shadows:['Cienie dynamiczne','Dynamic shadows'],reflections:['Odbicia','Reflections'],antialias:['Wygładzanie krawędzi','Anti-aliasing'],
 bloom:['Poświata','Bloom'],post:['Postprocessing','Post-processing']
};
const captions={
 profile:['Z profilu','Use preset'],native:['Natywna','Native'],on:['Wł.','On'],off:['Wył.','Off'],
 window:['Okienkowy','Windowed'],fullscreen:['Pełny ekran','Full screen']
};
const tips={
 mode:['Alt + Enter przełącza tryb ekranu także podczas gry.','Alt + Enter also switches display mode during play.'],
 resolution:['Zmienia rozdzielczość sceny 3D. Napisy i przyciski zachowują swój rozmiar.','Changes 3D resolution while keeping text and controls at their current size.'],
 quality:['Profil steruje opcjami oznaczonymi „Z profilu”. Ręczny wybór ma pierwszeństwo.','The preset controls options marked “Use preset”. Manual choices take priority.'],
 fps:['Niższy limit zmniejsza obciążenie i pomaga oszczędzać baterię.','A lower cap saves battery power and reduces GPU load.'],
 precision:['Dokładniejsze przyrządy i podpory planszy można włączyć również na niższym profilu.','Use detailed instruments and platform supports even on a lower preset.'],
 shadows:['Przyrządy i elementy otoczenia rzucają cienie na powierzchnie sceny.','Instruments and scenery cast shadows onto nearby surfaces.'],
 reflections:['Odbicia na planszy i w lustrach wymagają dodatkowych obliczeń karty graficznej.','Deck and mirror reflections add extra work for the GPU.'],
 antialias:['FXAA jest szybsze. SMAA lepiej zachowuje szczegóły krawędzi.','FXAA is faster. SMAA preserves more edge detail.'],
 bloom:['Miękka łuna wokół wiązek, kryształów i świateł otoczenia.','A soft glow around laser beams, crystals and scene lights.'],
 post:['Korekcja barw i winieta. W profilach Filmowym i Ultra także cieniowanie detali.','Colour grading and vignette, plus fine contact shading on Cinematic and Ultra.']
};

export function mountVideoSettings($,{read,change}){
 const general=$('settings-content'),panel=document.createElement('section');
 panel.id='video-content';
 panel.hidden=true;
 const nav=document.createElement('div');
 nav.className='display-tabs';
 nav.innerHTML='<button id="tab-general" type="button" aria-controls="settings-content" aria-pressed="true"></button><button id="tab-video" type="button" aria-controls="video-content" aria-pressed="false"></button>';
 general.before(nav);
 general.after(panel);
 const pc=pcPanel($,read,panel);
 panel.innerHTML='<div class="video-grid"></div><div class="video-info"><div><strong></strong><p></p></div><button id="video-auto" type="button"></button></div>';
 const grid=panel.firstChild,quality=$('menu-quality');
 const note=panel.querySelector('p');
 const adapter=document.createElement('span');
 adapter.id='video-adapter';
 const status=document.createElement('div');
 status.className='video-status';
 note.before(status);
 status.append(panel.querySelector('strong'),adapter);
 note.id='video-tip';
 let lang=0,full=false,tip=null,defaultTip='';
 const keys=new Map();
 function describeTip(key){
  tip=key;
  note.textContent=key==='auto'?autoButton.title:tips[key]?.[lang]??defaultTip;
 }
 function describe(control,key){
  keys.set(control,key);
  control.setAttribute('aria-describedby',note.id);
  control.onfocus=control.onpointerenter=()=>describeTip(key);
  control.onblur=control.onpointerleave=()=>{
   if(tip===key)describeTip(keys.get(document.activeElement)??null);
  };
 }
 function select(video,system=false){
  tip=null;
  general.hidden=video||system;
  panel.hidden=!video;
  pc.panel.hidden=!system;
  pc.tab.setAttribute('aria-pressed',String(system));
  if(system)pc.refresh();
  $('tab-general').setAttribute('aria-pressed',String(!video&&!system));
  $('tab-video').setAttribute('aria-pressed',String(video));
  if(video)refresh();
 }
 $('tab-general').onclick=()=>select(false);
 $('tab-video').onclick=()=>select(true);
 pc.tab.onclick=()=>select(false,true);
 const autoButton=$('video-auto');
 describe(autoButton,'auto');
 autoButton.onclick=()=>change(read().canRestore?'restore':'auto');
 // Both pages use the same keyboard loop. Never navigate to a hidden mixer.
 function controls(page){
  return [...page.querySelectorAll('button:enabled,input:enabled')].filter(el=>el.getClientRects().length);
 }
 function navigate(e){
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  // Preserve native min/max on volume sliders.
  if(e.target.type==='range'&&(e.key==='Home'||e.key==='End'))return;
  const buttons=controls(e.currentTarget);
  const index=buttons.indexOf(e.target);
  if(index<0)return;
  e.preventDefault();
  if(e.repeat)return;
  const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:
   (index+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
  buttons[next].focus();
 }
 general.addEventListener('keydown',navigate);
 panel.addEventListener('keydown',navigate);
 pc.panel.addEventListener('keydown',navigate);
 nav.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   controls(!pc.panel.hidden?pc.panel:panel.hidden?general:panel).at(e.key==='ArrowUp'?-1:0)?.focus();
   return;
  }
  const buttons=[...nav.children];
  const next=buttons[(buttons.indexOf(e.target)+(e.key==='ArrowLeft'?2:1))%3];
  next.click();next.focus();
 };
 const rows=Object.keys(labels).map(key=>{
  const row=document.createElement('div');
  row.className='settings-row';
  row.innerHTML='<span></span><button type="button" class="desktop-cycle"><i aria-hidden="true">‹</i><b></b><i aria-hidden="true">›</i></button>';
  grid.append(row);
  const control=row.lastChild;
  control.id='video-'+key;
  describe(control,key);
  function advance(step){
   if(key==='mode')return $('settings-fullscreen').click();
   const values=key==='quality'?[...quality.options].map(o=>o.value):displayChoices[key];
   const value=key==='quality'?quality.value:read().options[key];
   change(key,values[(values.indexOf(value)+step+values.length)%values.length]);
  }
  control.onclick=e=>advance(e.clientX&&e.clientX<control.getBoundingClientRect().left+control.offsetWidth*.30?-1:1);
  control.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   if(!e.repeat)advance(e.key==='ArrowLeft'?-1:1);
  };
  return ({options:opts,profile,size})=>{
   const value=key==='mode'?(full?'fullscreen':'window'):opts[key];
   const name=labels[key][lang];
   const fromProfile=value==='profile';
   const active=key==='precision'?profile.models:key==='reflections'?profile.deck!=='performance':profile[key];
   const resolved=key==='resolution'?size.height+'p':key==='antialias'?profile.antialias.toUpperCase():
    captions[active?'on':'off'][lang];
   const caption=key==='quality'?quality.selectedOptions[0].textContent:fromProfile?resolved:
    captions[value]?.[lang]??(key==='fps'?value+' FPS':key==='resolution'?value+'p':value.toUpperCase());
   row.firstChild.textContent=name;
   control.querySelector('b').textContent=caption;
   if(fromProfile)control.dataset.source=captions.profile[lang];
   else delete control.dataset.source;
   control.setAttribute('aria-label',[name,control.dataset.source,caption].filter(Boolean).join(' · '));
  };
 });
 function refresh(){
  if(panel.hidden)return;
  const state=read(),{level,size,still,fps}=state;
  adapter.textContent=adapterCaption(state.adapter,lang===0);
  adapter.title=state.adapter?.raw||adapter.textContent;
  adapter.classList.toggle('software',Boolean(state.adapter?.cpu));
  for(const paint of rows)paint(state);
  const auto=quality.value==='auto';
  const preset=[...quality.options].find(o=>o.value===level).textContent;
  panel.querySelector('strong').textContent=size.width+' × '+size.height+'   /   '+(auto?'Auto · ':'')+preset+
   (fps===null||still?'':'   /   '+fps+' FPS');
  const info=auto?still?['Pomiar płynności ruszy po włączeniu animacji 3D.','Resume 3D motion to measure performance.']:
   ['Auto mierzy płynność gry i zmienia profil przy ładowaniu planszy. Ręczne ustawienia mają pierwszeństwo.','Auto measures frame rate and switches presets when a board loads. Manual settings take priority.']:
   ['Rozdzielczość 3D zachowuje proporcje okna. Interfejs pozostaje ostry.','3D resolution follows the window aspect ratio. Menus stay sharp.'];
  autoButton.textContent=(state.canRestore?['Cofnij dopasowanie','Undo auto-detect']:['Dopasuj do sprzętu','Auto-detect quality'])[lang];
  const action=state.canRestore?
   ['Przywróć poprzedni profil i efekty. Ręczna zmiana grafiki usunie tę możliwość.','Restore the previous preset and effects. Editing graphics clears this option.']:
   ['Włącz Auto i przywróć domyślne opcje obrazu.','Enable Auto and reset video options to their defaults.'];
  autoButton.title=action[lang];
  defaultTip=info[lang];
  describeTip(tip);
 }
 return {
  pc,
  resetTab(){select(false)},
  sync(pl,fullscreen){
   lang=pl?0:1;full=fullscreen;
   pc.sync(lang);
   $('tab-general').textContent=pl?'Gra i dźwięk':'Game & audio';
   $('tab-video').textContent=pl?'Obraz i efekty':'Video & effects';
   refresh();
  },refresh
 };
}
