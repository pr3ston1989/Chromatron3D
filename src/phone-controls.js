// The same controls retain their keyboard handlers, ARIA state and translations.
export function mountPhoneControls(phoneBoard){
 const tools=document.querySelector('#phone-tools');
 const menu=tools.querySelector('.phone-tools-menu');
 const goal=document.querySelector('#phone-goal');
 const description=document.querySelector('#level-desc');
 const descriptionHome=document.createComment('level-desc');
 description.before(descriptionHome);
 const pilot=document.querySelector('#app').classList.contains('orbital-pilot');
 const utilities=pilot?[]:[
  ['analysis-toggle','phoneAnalysis'],['keyboard-board-button'],
  ['board-focus'],['fullscreen'],['audio'],['language']
 ];
 for(const [id,label] of utilities){
  const button=document.getElementById(id);
  if(label)button.dataset.i18n=label;
  else if(!button.dataset.i18n)button.classList.add('utility-caption');
  menu.append(button);
 }
 if(!pilot)menu.append(document.querySelector('.quality-widget'));
 const placements=[
  ['reset',menu,'phoneReset'],['receiver-toggle',menu],
  ['orbital-settings',menu,'menuSettings']
 ].map(([id,host,label])=>{
  const button=document.getElementById(id);
  const placeholder=document.createComment(id);
  button.before(placeholder);
  if(label){
   const caption=document.createElement('span');
   caption.dataset.i18n=label;caption.className='phone-tool-label';
   button.append(caption);
  }
  return {button,placeholder,host};
 });
 function layout(){
  tools.open=false;
  closeGoal();
  if(phoneBoard.matches)goal.querySelector('.phone-goal-card').append(description);
  else descriptionHome.after(description);
  for(const {button,placeholder,host} of placements){
   if(phoneBoard.matches||(!pilot&&button.id==='orbital-settings'))host.append(button);
   else placeholder.after(button);
  }
 }
 function closeGoal(restoreFocus=false){
  if(!goal.open)return false;
  goal.open=false;
  if(restoreFocus)goal.querySelector('summary').focus();
  return true;
 }
 menu.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  tools.open=false;
  if(menu.contains(document.activeElement))tools.querySelector('summary').focus();
 });
 tools.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&tools.open){
   event.stopPropagation();tools.open=false;tools.querySelector('summary').focus();
  }
 });
 document.addEventListener('pointerdown',event=>{
  if(tools.open&&!tools.contains(event.target))tools.open=false;
  if(!goal.contains(event.target))closeGoal();
 });
 phoneBoard.addEventListener('change',layout);
 layout();
 return closeGoal;
}

export function createPhoneOverview(button,grid,palette,onNavigate){
 const canvas=button.querySelector('canvas');
 const ctx=canvas.getContext('2d');
 const clamp=v=>Math.max(0,Math.min(grid,v));
 button.addEventListener('click',event=>{
  const box=canvas.getBoundingClientRect();
  if(!box.width)return;
  const x=event.detail?clamp((event.clientX-box.left)*grid/box.width):grid/2;
  const y=event.detail?clamp((event.clientY-box.top)*grid/box.height):grid/2;
  onNavigate(x-grid/2,y-grid/2);
 });
 return (pieces,segments,cx,cy,across,down)=>{
  if(!ctx)return;
  ctx.setTransform(canvas.width/grid,0,0,canvas.height/grid,0,0);
  ctx.fillStyle='#101b2b';ctx.fillRect(0,0,grid,grid);
  ctx.lineWidth=.28;
  for(const s of segments){
   ctx.beginPath();ctx.strokeStyle=palette[s.color];
   ctx.moveTo(s.x+.5,s.y+.5);ctx.lineTo(s.nx+.5,s.ny+.5);ctx.stroke();
  }
  for(const p of pieces){
   if(p.inTray)continue;
   ctx.fillStyle=palette[p.color]&&p.color?palette[p.color]:'#aebdce';
   if(p.type==='target'){
    ctx.beginPath();ctx.arc(p.x+.5,p.y+.5,.55,0,2*Math.PI);ctx.fill();
   }else ctx.fillRect(p.x+.06,p.y+.06,.88,.88);
  }
  const left=clamp(cx-across/2),top=clamp(cy-down/2);
  const w=clamp(cx+across/2)-left,h=clamp(cy+down/2)-top;
  ctx.beginPath();
  ctx.rect(0,0,grid,grid);
  ctx.rect(left,top,w,h);
  ctx.fillStyle='#070f1c73';ctx.fill('evenodd');
  ctx.lineWidth=.32;ctx.strokeStyle='#a4edff';
  ctx.strokeRect(left+.16,top+.16,Math.max(0,w-.32),Math.max(0,h-.32));
 };
}

export function fitPhoneOrbit(frame,{yaw,pitch,halfBoard,objectHeight,fov,viewportHeight}){
 const sinYaw=Math.sin(yaw),cosYaw=Math.cos(yaw);
 const sinPitch=Math.sin(pitch),cosPitch=Math.cos(pitch);
 const focal=viewportHeight/(2*Math.tan(fov*Math.PI/360));
 let distance=0;
 // The near corners are larger in perspective. Fit each corner at both the
 // deck and the top of the instruments, accounting for its camera depth.
 for(const x of [-halfBoard,halfBoard])for(const z of [-halfBoard,halfBoard])for(const y of [0,objectHeight]){
  const forward=x*sinYaw+z*cosYaw;
  const depth=forward*cosPitch+y*sinPitch;
  const horizontal=x*cosYaw-z*sinYaw;
  const vertical=y*cosPitch-forward*sinPitch;
  distance=Math.max(distance,depth+Math.abs(horizontal)*focal/frame.halfWidth,
   depth+Math.abs(vertical)*focal/frame.halfHeight);
 }
 return distance;
}
