import {test,expect} from '@playwright/test';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {captureFrame} from './frame.js';

test.beforeEach(async({page})=>{
 await page.addInitScript(cpu=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  if(cpu)Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>.8});
 },Boolean(process.env.CI));
});

// Measure the crown around the confirmation star in screen space. A white
// centre is intentional. The facets must still encode the required channels.
function facetColor({data,width},{x,y,r}){
 const totals=[0,0,0];
 let count=0;
 for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
  const radius=Math.hypot(i+.5-x,j+.5-y)/r;
  if(radius<.58||radius>1)continue;
  const offset=(j*width+i)*4;
  for(let c=0;c<3;c++)totals[c]+=data[offset+c];
  count++;
 }
 expect(count).toBeGreaterThan(24);
 return totals.map(value=>value/count);
}

test('receiver labels follow committed light, release on blur and never intercept a crystal',async({page})=>{
 await page.setViewportSize({width:1093,height:614});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'RGB',startMovablesInTray:true,
  pieces:[['laser',2,7,2,4],['target',7,3,0,4],['target',11,4,0,3],['mirror',7,9,0,0]]}]));
 const layer=page.locator('#receiver-labels'),switcher=page.locator('#toggle-labels');
 const before=await page.evaluate(()=>window.chromatron.getState().pieces);
 await page.keyboard.press('Control+x');
 await expect(layer).toBeHidden();
 await page.keyboard.down('x');
 await expect(layer).toBeVisible();
 await expect(layer.locator('span')).toHaveText(['B','RG']);
 await expect(layer.locator('.matched')).toHaveCount(0);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await expect(layer).toBeHidden();
 await page.keyboard.up('x');
 await switcher.click();
 await expect(switcher).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('x');
 await expect(layer).toBeVisible();
 expect(await page.evaluate(()=>window.chromatron.getState().pieces)).toEqual(before);
 await page.keyboard.press('1');
 await page.keyboard.press('Enter');
 await page.keyboard.press('e');
 await expect(layer.locator('.matched')).toHaveCount(1);
 await page.keyboard.press('Control+z');
 await expect(layer.locator('.matched')).toHaveCount(0);
 await page.keyboard.press('c');
 await expect(page.locator('.board-symbol').first()).toBeVisible();
 const box=await layer.locator('span').first().boundingBox();
 await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
 await expect(page.locator('#receiver-card')).toBeVisible();
 await switcher.click();
 await expect(layer).toBeHidden();
});

test('beam stops are readable and reachable without moving optics on laptop screens',async({page})=>{
 test.setTimeout(120000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?play=1');
 await page.waitForFunction(()=>window.chromatron?.loadLevels!==undefined);
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Pochłanianie',startMovablesInTray:false,pieces:[
  ['laser',0,2,2,2],['filter',6,2,0,1],['laser',2,10,2,4],['wall',9,10,0,0],['target',12,7,0,4]
 ]}]));
 const before=await page.evaluate(()=>window.chromatron.getState().pieces);
 const rgb=page.locator('#toggle-labels'),markers=page.locator('#receiver-labels .beam-stop');
 const cell=page.locator('#board-cell-status');
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.keyboard.down('x');
  await expect(markers).toHaveCount(2);
  await expect(markers.first()).toBeVisible();
  await expect(markers.first()).toHaveCSS('pointer-events','none');
  await page.keyboard.up('x');
  await page.keyboard.press('Shift+x');
  await expect(cell).toContainText('6, 2');
  await expect(cell).toContainText('Brak wyjścia');
  await rgb.click({modifiers:['Shift']});
  await expect(cell).toContainText('9, 10');
  await expect(rgb).toHaveAttribute('aria-pressed','false');
  await expect(markers.first()).toBeHidden();
  await expect(page.locator('#scene canvas')).toBeFocused();
 }
 expect(await page.evaluate(()=>window.chromatron.getState().pieces)).toEqual(before);
});

test('RGB reports changes to incident light and Shift+I skips matched receivers',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?play=1');
 await page.waitForFunction(()=>window.chromatron?.loadLevels!==undefined);
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Widmo',pieces:[
  ['laser',1,7,2,5],['target',3,4,0,2],['target',5,7,0,5],
  ['target',7,7,0,3],['target',11,7,0,4]
 ]}]));
 const before=await page.evaluate(()=>window.chromatron.getState().pieces);
 const name=page.locator('#receiver-name');
 const labels=page.locator('#receiver-labels span');
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.keyboard.down('x');
  await expect(labels).toHaveCount(4);
  await expect(labels.nth(0).locator('small')).toBeHidden();
  await expect(labels.nth(1)).toHaveClass(/matched/);
  const change=labels.nth(2).locator('small');
  await expect(change).toBeVisible();
  await expect(change).toHaveAttribute('data-add','+G');
  await expect(change).toHaveAttribute('data-remove','−B');
  await expect(labels.nth(3).locator('small')).toHaveAttribute('data-remove','−R');
  await page.keyboard.up('x');
  await page.keyboard.press('Shift+i');
  await expect(name).toContainText('7, 7');
  await page.keyboard.press('Shift+i');
  await expect(name).toContainText('11, 7');
  await page.locator('#receiver-toggle').click({modifiers:['Shift']});
  await expect(name).toContainText('3, 4');
  await page.keyboard.press('i');
  await expect(page.locator('#receiver-card')).toBeHidden();
 }
 expect(await page.evaluate(()=>window.chromatron.getState().pieces)).toEqual(before);
 await expect(page.locator('#undo')).toBeDisabled();
});

// A white star raises the darkest channel. A bright saturated facet or
// incoming beam alone should not look like the white confirmation.
function coreWhite({data,width},{x,y,r}){
 let sum=0,count=0;
 for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
  if(Math.hypot(i+.5-x,j+.5-y)>r*.32)continue;
  const offset=(j*width+i)*4;
  sum+=Math.min(data[offset],data[offset+1],data[offset+2]);
  count++;
 }
 expect(count).toBeGreaterThan(3);
 return sum/count;
}

async function receiverCuts(page){
 return page.evaluate(()=>{
  const {projectCell,getState}=window.chromatron;
  const {pieces,result}=getState(),received=new Map(result.received);
  return pieces.filter(p=>p.type==='target').map(({x,y,color,id})=>{
   const a=projectCell(x,y,.908);
   const dx=projectCell(x+.2,y,.908),dy=projectCell(x,y+.2,.908);
   // Magnitude of the projection of the two board axes onto screen X.
   return {...a,r:Math.hypot(dx.x-a.x,dy.x-a.x)*1.44,color,id,lit:received.get(id)===color};
  });
 });
}

test('powered crystals retain all six hues around a white star in the grotto',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:1366,height:768});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  const d=window.__debug;
  d.freezeAnimations(true,{onDemand:true});
  const q=document.querySelector('#graphics-quality');
  q.value=window.devicePixelRatio<1?'performance':'balanced';
  q.dispatchEvent(new Event('change'));
  d.switchCampaign('master',0);
  d.loadLevel(23);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await page.waitForLoadState('networkidle');
 const before=await captureFrame(page);
 const resting=(await receiverCuts(page)).filter(p=>!p.lit);
 await page.evaluate(moves=>{
  for(const move of moves)if(!window.__debug.applyMove(move))throw Error('Rejected campaign move');
 },MASTER_LEVELS[22].solution.slice(0,-2));
 await page.locator('#cancel-selection').click();
 await page.waitForLoadState('networkidle');
 const frame=await captureFrame(page);
 const cuts=(await receiverCuts(page)).filter(p=>p.lit);
 const switches=resting.filter(p=>p.color!==7&&cuts.some(c=>c.id===p.id));
 expect(switches.length).toBeGreaterThan(4);
 for(const p of switches){
  expect(coreWhite(frame,cuts.find(c=>c.id===p.id))-coreWhite(before,p),'Star on '+p.id).toBeGreaterThan(90);
 }
 for(let mask=1;mask<=6;mask++){
  const group=cuts.filter(p=>p.color===mask).map(p=>facetColor(frame,p));
  expect(group.length).toBeGreaterThan(0);
  const mean=[0,1,2].map(c=>group.reduce((sum,rgb)=>sum+rgb[c],0)/group.length);
  const wanted=Math.min(...mean.filter((_,c)=>mask&(1<<c)));
  const other=Math.max(...mean.filter((_,c)=>!(mask&(1<<c))));
  expect(wanted-other,'mask '+mask+' sRGB '+mean.map(Math.round)).toBeGreaterThan(48);
 }
 await page.setViewportSize({width:1093,height:614});
 await page.keyboard.down('x');
 await page.evaluate(()=>window.__debug.renderStill());
 const boxes=await page.locator('#receiver-labels span').evaluateAll(nodes=>
  nodes.map(node=>node.getBoundingClientRect().toJSON()));
 expect(boxes).toHaveLength(18);
 for(const [i,a] of boxes.entries())for(const b of boxes.slice(0,i)){
  expect(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top).toBe(true);
 }
 await page.keyboard.up('x');
});
