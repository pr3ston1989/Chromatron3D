import {adapterCaption} from './video-adapter.js';

export function pcPanel($,read,root){
 const bridge=window.chromatronDesktop;
 const tab=document.createElement('button'),panel=document.createElement('section');
 tab.id='tab-pc';tab.type='button';tab.setAttribute('aria-controls','pc-content');
 $('tab-video').after(tab);
 panel.id='pc-content';panel.hidden=true;root.after(panel);
 const settings=document.createElement('div'),performance=document.createElement('div');
 const note=document.createElement('p'),open=document.createElement('button');
 open.type='button';open.id='pc-folder';open.onclick=()=>bridge.showGame();
 panel.append(settings,performance,note,open);
 const choices=[
  ['wheel',['Obrót rolką','Mouse wheel'],[1,-1]],
  ['right',['Prawy przycisk','Right click'],[1,-1]],
  ['scale',['Rozmiar interfejsu','Interface size'],[90,100,110,120,125]]
 ];
 let lang=0,info;
 const prefs={scale:100,wheel:1,right:1};
 for(const k of ['wheel','right'])try{
  if(localStorage.getItem('chromatron-control-'+k)==='-1')prefs[k]=-1;
 }catch{}
 const buttons=choices.map(([k,names,values])=>{
  const line=document.createElement('div'),title=document.createElement('span');
  line.className='settings-row';
  const button=document.createElement('button');
  button.id='pc-'+k;
  button.type='button';
  line.append(title,button);
  settings.append(line);
  function step(dir){
   prefs[k]=values[(values.indexOf(prefs[k])+dir+values.length)%values.length];
   if(k==='scale')bridge.scale(prefs[k]);
   else try{localStorage.setItem('chromatron-control-'+k,String(prefs[k]))}catch{}
   refresh();
  }
  button.onclick=()=>step(1);
  button.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();step(e.key==='ArrowRight'?1:-1);
   }
  };
  return ()=>{
   title.textContent=names[lang];
   const rotation=k==='wheel'?[['Standardowy','Normal'],['Odwrócony','Inverted']]:[['W prawo','Clockwise'],['W lewo','Counterclockwise']];
   const value=k==='scale'?prefs[k]+'%':rotation[prefs[k]===1?0:1][lang];
   button.textContent='‹   '+value+'   ›';
   button.setAttribute('aria-label',names[lang]+' · '+value);
  };
 });
 function refresh(){
  for(const f of buttons)f();
  if(panel.hidden)return;
  const {adapter,diagnostics}=read();
  const {samples,geometries,textures}=diagnostics;
  const pl=lang===0;
  const ms=v=>v.toFixed(1)+' ms';
  const rows=[
   ['GPU',adapterCaption(adapter,pl)],['CPU',info?.cpu??'—'],['RAM',(info?.ram??'—')+' GiB'],
   [pl?'Bufory geometrii / tekstury':'Geometries / textures',geometries+' / '+textures],
   [pl?'Mediana / 95. percentyl':'Median / 95th percentile',samples?ms(samples.median)+' / '+ms(samples.p95):'—'],
   [pl?'Najdłuższa klatka':'Longest frame',samples?ms(samples.worst):'—'],
   [pl?'Klatki powyżej 50 ms':'Frames over 50 ms',samples?samples.long+' / '+samples.count:'—']
  ];
  performance.replaceChildren(...rows.map(([name,value])=>{
   const line=document.createElement('div'),valueNode=document.createElement('strong');
   valueNode.textContent=value;line.append(name,valueNode);return line;
  }));
  note.textContent=pl?
   'Skala uwzględnia miejsce w oknie. Pomiar obejmuje ostatnie 360 odstępów między klatkami gry, w tym limit FPS. Aby zaktualizować grę, rozpakuj nowy ZIP do osobnego folderu. Postęp zostaje w profilu Windows.':
   'Scaling fits the window. Measurements include up to 360 recent frame intervals and the FPS cap. To update, extract the new ZIP to a separate folder. Progress stays in your Windows profile.';
  open.textContent=(pl?'Pokaż plik gry':'Show game file')+' · v'+(info?.version??'…');
 }
 return {panel,tab,prefs,refresh,
  display(data){info=data;prefs.scale=data.scale??100;refresh()},
  sync(index){lang=index;tab.textContent=index?'PC & controls':'PC i sterowanie';refresh()}
 };
}
