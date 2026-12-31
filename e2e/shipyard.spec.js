import {selectQuality} from './hud-tools.js';
import {expect,test} from '@playwright/test';
import {captureFrame,luminance,projectCells} from './frame.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {exhibits} from '../src/kinetic-stations.js';

for(const [name,level,channel] of [
 ['garden waterwheel',2,'waterwheelAngle'],
 ['forge spillway',5,'finishTime'],
 ['forge blast fan',5,'blastFanAngle'],
 ['forge finishing press',5,'pressTravel'],
 ['forge ore carriers',5,'ropewayTravel'],
 ['grotto lake',3,'poolTime'],
 ['polar radiometer',4,'radiometerAngle'],
 ['polar core sampler',4,'corerAngle'],
 ['polar shelf drift',4,'finishTime'],
 ['abyss reef current',6,'finishTime'],
 ['abyss intake impeller',6,'outletAngle'],
 ['sanctuary prism',7,'calibrationAngle'],
 ['sanctuary water clock',7,'clepsydraAngle'],
 ['sanctuary orrery',7,'orreryAngle'],
 ['shipyard gantry',8,'cargoGantryTravel']
])test(`${name} moves and parks with reduced motion`,async({page})=>{
 await page.setViewportSize({width:1280,height:720});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','performance'));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(level=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(level);
 },level);
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready',null,{timeout:45000});
 await page.evaluate(()=>{
  window.__debug.renderStill();
  window.__debug.freezeAnimations(false);
 });
 const motion=()=>page.evaluate(channel=>window.__debug.getAmbientMotion()[channel],channel);
 const magnitude=async()=>Math.abs((await motion())??NaN);
 await expect.poll(magnitude).toBe(0);
 await page.emulateMedia({reducedMotion:'no-preference'});
 if(channel==='pressTravel'){
  // The press parks for two seconds in every six. Sample its actual
  // working stroke even on software GPUs rendering less than one FPS.
  await page.waitForFunction(()=>!window.chromatron.getVisualStats().reducedMotion);
  await page.evaluate(()=>window.__debug.renderPreviewAt(1.5));
  expect(await motion()).toBeCloseTo(.98,2);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>window.chromatron.getVisualStats().reducedMotion);
  await page.evaluate(()=>window.__debug.renderPreviewAt(1.5));
  expect(await motion()).toBe(0);
  return;
 }
 await expect.poll(magnitude,{timeout:15000}).toBeGreaterThan(.10);
 if(channel==='waterwheelAngle')expect(await motion()).toBeGreaterThan(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect.poll(magnitude).toBe(0);
});

test('shipyard inspection arch, welder and tank cradle travel and park together',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  const scenes=[];
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)scenes.push(detail);
  });
  window.dockPositions=()=>{
   const yard=scenes.map(scene=>scene.getObjectByName('Orbital Shipyard')).find(node=>node?.visible);
   return [yard.getObjectByName('Inspection_arch').position.z,
    yard.getObjectByName('Welding_head').position.x,
    yard.getObjectByName('shipyard-tank-cradle').parent.position.x].map(v=>Math.round(v*100));
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(8);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 const preview=()=>page.evaluate(()=>{
  window.__debug.renderPreviewAt(7);
  return window.dockPositions();
 });
 await expect.poll(preview).toEqual([-348,-96,-418]);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await expect.poll(preview).toEqual([348,30,108]);
 expect(await page.evaluate(()=>window.__debug.getSceneryOcclusion())).toEqual([]);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect.poll(preview).toEqual([-348,-96,-418]);
});

test('abyss gas streams and manta share the reef clock and park with reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  const scenes=[];
  window.mantaPosition=()=>scenes.map(scene=>scene.getObjectByName('abyss-manta'))
    .find(Boolean)?.parent.position.toArray();
  window.turtlePose=()=>{
   const turtle=scenes.map(scene=>scene.getObjectByName('abyss-hawksbill')).find(Boolean);
   return [turtle.position.toArray(),turtle.getObjectByName('Flipper_L').rotation.z];
  };
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)scenes.push(detail);
  });
  window.readBubbleStreams=()=>{
   const streams=[];
   for(const scene of scenes)scene.getObjectByName('Abyssal Optics')?.traverseVisible(part=>{
    if(part.name==='Rising gas bubbles')streams.push({
     count:part.geometry.instanceCount,time:part.material.uniforms.seconds.value
    });
   });
   return streams.sort((a,b)=>a.count-b.count);
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(6);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await page.evaluate(()=>window.__debug.renderStill());
 const streams=()=>page.evaluate(()=>window.readBubbleStreams());
 const parked=[{count:15,time:0},{count:30,time:0}];
 await expect.poll(streams).toEqual(parked);
 const manta=()=>page.evaluate(()=>window.mantaPosition());
 const start=await manta();
 expect(start).toHaveLength(3);
 const turtle=()=>page.evaluate(()=>window.turtlePose());
 const resting=await turtle();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>window.__debug.renderPreviewAt(2.5));
 expect(await streams()).toEqual(parked.map(stream=>({...stream,time:2.5})));
 expect(await manta()).not.toEqual(start);
 const swimming=await turtle();
 expect(swimming[0]).not.toEqual(resting[0]);
 expect(swimming[1]).not.toEqual(resting[1]);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>window.__debug.renderPreviewAt(3));
 expect(await streams()).toEqual(parked);
 expect(await manta()).toEqual(start);
 expect(await turtle()).toEqual(resting);
});

test('polar bridge keeps its authored PBR finishes at its campaign placement',async({page})=>{
 await page.addInitScript(()=>{
  // Inspect the assembled Three scene through its DevTools observation hook.
  const scenes=[];
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)scenes.push(detail);
  });
  window.polarBridgeFinishes=()=>{
   const names=[];
   for(const scene of scenes){
    scene.getObjectByName('Polar Laboratory')?.getObjectByName('frost-core-bridge')?.traverseVisible(part=>{
     if(part.material?.isMeshStandardMaterial)names.push(part.material.name);
    });
   }
   return names;
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{window.__debug.switchCampaign('demo');window.__debug.loadLevel(4)});
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await expect.poll(()=>page.evaluate(()=>window.polarBridgeFinishes())).toEqual(
  expect.arrayContaining(['Dark polar grating','Frosted sampling core']));
});

// Service routes and the centres of peripheral instruments in the default view.
const serviceFittings={
 1:[[2,-7.7,9],[-10.1,1.53,-12.6],[25,-2.62,-5]],
 2:[[13,-11.3,34],[20,-7.42,-.13],[19.02,-7.98,3.75]],
 3:[[-2.9,-8.02,10.43],[-19.42,-3.54,-3.3],[11.13,-2.93,16.14]],
 4:[[3,-8.36,-11.87],[20,-12.74,-1.47],[19.50,-13.53,2.21],[-9.63,-3.06,-20.39]],
 5:[[-1.6,-14,-30.7],[19.9,-11.90,7],[29.78,-16.70,9.12],[12.74,-.69,14.43]],
 6:[[-24,-13.1,-11],[-20,-12.78,-3.57],[-15.35,-4.27,-15.52],[-17.58,-2.2,-16.47]],
 7:[[11.9,-8.7,-8.6],[20.86,-12.69,-5.2],[35.39,-13.40,4.21]],
 8:[[2,-7.7,9],[-14.90,-1.59,0],[-11.25,-2.36,-3.13],[-11.25,-2.36,3.13],[-18.43,-1.7,-2.30]]
};

for(const levels of [[1,2,3,8],[4,5,6,7]])
test(`scenery keeps all playable cells visible in worlds ${levels.join(', ')}`,async({page})=>{
 test.setTimeout(process.env.CI?90000*levels.length:120000);
 await page.addInitScript(()=>{
  const scenes=[];
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)scenes.push(detail);
  });
  window.keelLighting=()=>{
   const state=[];
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(!node.isInstancedMesh||node.material.name!=='Radiator fluting')return;
    const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
    node.material.onBeforeCompile(shader);
    state.push([node.count,shader.uniforms.keelTime?.value,shader.fragmentShader.includes('dockShade(')]);
   });
   return state;
  };
  window.visibleRanges=()=>{
   const ridges=[];
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(node.material?.name==='Distant ridges')ridges.push([node.name,node.material.uniforms.clock.value]);
   });
   return ridges;
  };
  window.visibleAteliers=()=>{
   const active=[];
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(node.name.endsWith('-atelier'))active.push(node.name);
   });
   return active;
  };
  window.horizonParts=()=>{
   const names=[];
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(node.isMesh&&node.material.name.startsWith('Vista '))names.push(node.material.name);
   });
   return names;
  };
  window.shoreReceivers=biome=>{
   const materials=new Set();
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(node.isMesh&&node.material.customProgramCacheKey?.().endsWith('-shore-receiver-'+biome))
     materials.add(node.material);
   });
   return [...materials].map(material=>{
    const shader={uniforms:{},defines:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <opaque_fragment>'};
    material.onBeforeCompile(shader);
    return [shader.fragmentShader.includes('if(nearLight)'),shader.uniforms.nearLight.value,shader.uniforms.nearTime.value];
   });
  };
  window.visibleFittings=(prefix='landmark-fitting-')=>{
   const active=[];
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(!node.isMesh)return;
    const key=node.material.customProgramCacheKey?.();
    if(!key?.startsWith(prefix))return;
    const shader={uniforms:{},vertexShader:'',fragmentShader:''};
    node.material.onBeforeCompile(shader);
    const u=shader.uniforms;
    active.push(prefix==='shore-'?[key,u.shoreTime.value,u.movingShore.value]:[key,u.detailTime.value]);
   });
   return active;
  };
  window.litTraffic=()=>scenes.some(scene=>{
   let lit=false;
   scene.traverseVisible(node=>{if(node.name==='Traffic lights')lit=true});
   return lit;
  });
  window.landmarkCentre=name=>{
   const actor=scenes.map(scene=>scene.getObjectByName(name)).find(Boolean);
   const pivot=actor.getObjectByName('Rotor')??actor;
   return pivot.getWorldPosition(pivot.position.clone()).toArray();
  };
 });
 const shaderErrors=[];
 page.on('console',message=>{
  if(message.type()==='error'&&/WebGLProgram|WebGLShader/.test(message.text()))shaderErrors.push(message.text());
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1366,height:768});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await selectQuality(page,'performance');
 await page.evaluate(()=>window.__debug.switchCampaign('demo'));
 for(const level of levels){
  await page.evaluate(n=>{window.__debug.loadLevel(n);window.__debug.freezeAnimations(true,{onDemand:true})},level);
  const biome=campaignWorld('demo',level-1).id;
  // Loading the board mesh alone doesn't guarantee that prop materials
  // and decorations finished mounting. Report a failed scene immediately.
  await page.waitForFunction(id=>{
   const env=window.chromatron.getVisualStats().environment;
   return env.biome===id&&['ready','error'].includes(env.status);
  },biome,{timeout:process.env.CI?60000:30000});
  expect(await page.evaluate(()=>window.chromatron.getVisualStats().environment))
   .toEqual({biome,status:'ready',visible:true});
  if(level===1)expect(await page.evaluate(()=>window.__debug.getLevelState().artScene)).toBe('kepler');
  const model=exhibits[biome].model;
  const centre=await page.evaluate(name=>window.landmarkCentre(name),model);
  if(level===1||level===8){
   await page.evaluate(()=>window.__debug.renderStill());
   expect(await page.evaluate(()=>window.keelLighting())).toEqual([[4,0,true]]);
  }
  expect(await page.evaluate(()=>window.visibleRanges())).toEqual(
   level===1||level===8?[]:[[biome+'-watershed',0]]
  );
  expect(await page.evaluate(()=>window.visibleAteliers())).toEqual([biome+'-atelier']);
  const vista=await page.evaluate(()=>window.horizonParts());
  expect(vista).toHaveLength(biome==='frost'?10:5);
  expect(vista).toContain('Vista lamp');
  expect(await page.evaluate(()=>window.visibleFittings())).toEqual(
   Array(5).fill(['landmark-fitting-'+biome,0])
  );
  const shore=await page.evaluate(()=>window.visibleFittings('shore-'));
  expect(shore.sort()).toEqual([...Array(4).fill(['shore-'+biome,0,false]),['shore-'+biome+'-lit',0,false]].sort());
  const receivers=await page.evaluate(id=>window.shoreReceivers(id),biome);
  expect(receivers.length).toBeGreaterThan(0);
  expect(receivers).toEqual(Array(receivers.length).fill([true,false,0]));
  expect(await page.evaluate(()=>window.litTraffic()),biome+' reduced motion').toBe(false);
  for(const [width,height] of [[1366,768],[1280,720],[1093,614],[390,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    window.__debug.renderStill();resolve();
   }))));
   expect(await page.evaluate(()=>window.__debug.getSceneryOcclusion()),`Demo ${level} · ${width} × ${height}`).toEqual([]);
   if(width>=1093&&serviceFittings[level]){
    const fittings=await page.evaluate(points=>points.map(([x,y,z])=>
     window.chromatron.projectCell(7+x/1.3,7+z/1.3,y)),[...serviceFittings[level],centre]);
    for(const point of fittings){
     expect(point.x).toBeGreaterThan(12);
     expect(point.x).toBeLessThan(width-12);
     expect(point.y).toBeGreaterThan(50);
     expect(point.y).toBeLessThan(height-60);
    }
   }
  }
 }
 expect(shaderErrors).toEqual([]);
});

test.describe('touch scenery',()=>{
 test.use({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
 // Each inspection raycasts every cell through the full scenery. Group the
 // worlds as in the laptop checks, including one orbital dock per group.
 for(const levels of [[1,2,3,8],[4,5,6,7]])
 test(`phone boards fit around scenery in Map and 3D views for worlds ${levels.join(', ')}`,async({page})=>{
  // Match the per-world SwiftShader budget of the desktop raycast checks.
  test.setTimeout(process.env.CI?90000*levels.length:120000);
  await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','performance'));
  await page.goto('/?debug=1');
  const status=()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus);
  const map=page.locator('#phone-camera-map'),orbit=page.locator('#phone-camera-orbit');
  const inspect=()=>page.evaluate(()=>{
   const api=window.__debug;
   api.renderStill();
   const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
   const top=Math.max(bounds('.header').bottom,bounds('.mission').bottom);
   const bottom=bounds('.game-dock').top;
   const corners=[[-.5,-.5],[14.5,-.5],[14.5,14.5],[-.5,14.5]]
    .map(([x,y])=>window.chromatron.projectCell(x,y));
   return {
    fits:corners.every(({x,y})=>x>=8&&x<=innerWidth-8&&y>=top&&y<=bottom),
    width:Math.max(...corners.map(({x})=>x))-Math.min(...corners.map(({x})=>x)),
    blocked:api.getSceneryOcclusion()
   };
  });
  for(const level of levels){
   await page.evaluate(n=>{
    const api=window.__debug;
    if(n.first)api.switchCampaign('demo');
    api.freezeAnimations(true,{onDemand:true});
    api.loadLevel(n.level);
   },{level,first:level===levels[0]});
   await expect.poll(status).toBe('ready');
   expect((await inspect()).blocked,`Map · demo ${level}`).toEqual([]);
   for(const [width,height] of [[390,844],[320,568]]){
    await page.setViewportSize({width,height});
    await orbit.tap();
    const frame=await inspect();
    expect(frame,`3D · demo ${level} at ${width} × ${height}`).toMatchObject({fits:true,blocked:[]});
    expect(frame.width).toBeGreaterThan(width*.86);
    await map.tap();
   }
   await page.setViewportSize({width:390,height:844});
  }
 });
});

for(const [level,world] of [[2,'garden'],[3,'grotto'],[4,'frost'],[5,'forge'],[6,'abyss'],[7,'sanctuary'],[8,'shipyard']])
test(`${world} scenery stays clear when orbiting the board at a low angle`,async({page})=>{
 test.setTimeout(90000);
 const failedShaders=[];
 page.on('console',message=>{
  if(message.type()==='error'&&/WebGLProgram|WebGLShader/.test(message.text()))failedShaders.push(message.text());
 });
 await page.setViewportSize({width:1280,height:720});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(level=>{
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(level);
  window.__debug.freezeAnimations(true,{onDemand:true});
 },level);
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).toBe('ready');
 await page.evaluate(()=>window.__debug.renderStill());
 const corner=()=>page.evaluate(()=>window.chromatron.projectCell(0,0));
 for(let turn=0;turn<4;turn++){
  const before=await corner();
  const start=await page.evaluate(()=>{
   const api=window.chromatron,canvas=document.querySelector('#scene canvas');
   for(const x of [7,6,8,5,9])for(const y of [9,8,10,7,11]){
    const point=api.projectCell(x,y);
    if(point.y>90&&point.x<innerWidth-355&&document.elementFromPoint(point.x,point.y)===canvas&&
       api.inspectPointer(point.x,point.y).intent==='clear')return point;
   }
   return null;
  });
  expect(start).not.toBeNull();
  await page.mouse.move(start.x,start.y);
  await page.mouse.down();
  await page.mouse.move(start.x+349,start.y-(turn===0?78:0),{steps:5});
  await page.mouse.up();
  await expect.poll(corner).not.toEqual(before);
  await page.evaluate(()=>window.__debug.renderStill());
  expect(await page.evaluate(()=>window.__debug.getSceneryOcclusion()),'quarter turn '+(turn+1)).toEqual([]);
 }
 expect(failedShaders).toEqual([]);
});

for(const [level,world] of [[1,'observatory'],[2,'garden'],[3,'grotto'],[4,'frost'],[5,'forge'],[6,'abyss'],[7,'sanctuary'],[8,'shipyard']])
test(`${world} compact overhead framing retains all 14 inner grid lines on each axis`,async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:640,height:360});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(level=>{
  const quality=document.querySelector('#graphics-quality');
  quality.value='balanced';quality.dispatchEvent(new Event('change'));
  window.__debug.switchCampaign('demo');window.__debug.loadLevel(level);
  window.__debug.freezeAnimations(true,{onDemand:true});
 },level);
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).toBe('ready');
 await page.locator('#camera-preset').click();
 await page.evaluate(()=>window.__debug.renderStill());
 await expect(page.locator('.board-symbol').first()).toBeVisible();
 const setups=[[640,360,'balanced'],[1093,614,'performance'],[390,844,'performance'],[1280,720,'cinematic'],[1366,768,'balanced']];
 for(const [width,height,profile] of setups){
  await page.setViewportSize({width,height});
  await selectQuality(page,profile);
  const frame=await captureFrame(page);
  for(const axis of ['vertical','horizontal']){
   const vertical=axis==='vertical',cells=[];
   // Sample ordinary cells, away from the bright horizontal beam and the board rim.
   for(let line=0;line<14;line++)for(const cell of [1,5,10,12,13])
    cells.push(vertical?[line+.5,cell]:[cell,line+.5]);
   const points=await projectCells(page,cells);
   const lines=[];
   for(let i=0;i<points.length;i+=5){
    const samples=points.slice(i,i+5).map(({x,y})=>{
     const sample=offset=>vertical?luminance(frame,x+offset,y):luminance(frame,x,y+offset);
     return (sample(-3)+sample(3))/2-Math.min(sample(-1),sample(0),sample(1));
    }).sort((a,b)=>a-b);
    lines.push(Math.round(samples[2]));
   }
   expect(lines.filter(delta=>delta>=12),`${width} × ${height} ${axis} luminance deltas: ${lines.join(', ')}`).toHaveLength(14);
  }
 }
});

test('top view labels adjacent optics without intercepting their cells',async({page})=>{
 await page.setViewportSize({width:1366,height:768});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
 });
 await page.goto('/?play=1');
 const camera=page.locator('#camera-preset'),symbols=page.locator('#board-symbols');
 await expect(symbols).toBeHidden();
 // Deliver a press while the camera is still between its two presets.
 await page.evaluate(()=>{
  document.querySelector('#camera-preset').click();
  document.querySelector('#scene canvas').dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,button:0}));
 });
 await expect(symbols).toBeVisible();
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Sąsiednie przyrządy',pieces:[
  ['laser',1,6,2,1],['target',11,4,0,1],['mirror',7,8,0,0],['splitter',8,8,1,0]
 ]}]));
 await expect(symbols.locator('.board-symbol')).toHaveCount(4);
 await expect(symbols.locator('[data-optic-type=laser] path')).toHaveAttribute('transform','rotate(90 8 8)');
 const mirror=symbols.locator('[data-optic-type=mirror]');
 const splitter=symbols.locator('[data-optic-type=splitter]');
 expect(await mirror.locator('path').getAttribute('d')).not.toBe(await splitter.locator('path').getAttribute('d'));
 for(const [width,height] of [[1366,768],[1280,720],[1093,614],[390,844],[640,360]]){
  await page.setViewportSize({width,height});
  await expect.poll(()=>page.evaluate(()=>{
   const game=window.chromatron;
   const parts=game.getState().pieces;
   const marker=type=>document.querySelector(`.board-symbol[data-optic-type="${type}"]`).getBoundingClientRect();
   const left=marker('mirror'),right=marker('splitter');
   const part=parts.find(p=>p.type==='splitter');
   const {x,y}=game.projectCell(part.x-.5,part.y-.5);
   const end=game.projectCell(part.x+.5,part.y+.5);
   return left.right<=right.left&&right.left>=x&&right.top>=y&&right.right<=end.x&&right.bottom<=end.y&&
    Boolean(document.elementFromPoint(right.x+right.width/2,right.y+right.height/2)?.closest('#scene'));
  }),`${width} × ${height} markers stay in their own cell and permit clicks`).toBe(true);
 }
 const box=await splitter.boundingBox();
 await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
 await expect(splitter).toHaveClass(/selected/);
 await page.locator('#return-tray').click();
 await expect(splitter).toHaveCount(0);
 await page.locator('#undo').click();
 await expect(splitter).toBeVisible();

 await page.locator('#main-menu-toggle').click();
 await page.locator('#menu-settings').click();
 const preference=page.getByRole('button',{name:'Symbole w widoku z góry'});
 await expect(preference).toHaveAttribute('aria-pressed','true');
 await preference.click();
 await page.keyboard.press('Escape');
 await page.locator('#menu-play').click();
 await expect(symbols).toBeHidden();
 await page.reload();
 await camera.click();
 await expect(symbols).toBeHidden();
});

test('laser direction, line readout and keyboard magnification follow a source near the edge',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','performance'));
 await page.goto('/?play=1');
 await page.waitForFunction(()=>window.chromatron?.loadLevels!==undefined);
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'CHROMATRON 1 — 05 · Północny zachód',pieces:[
  ['laser',13,12,7,2],['target',10,9,0,1],['wall',8,7,0,0]
 ]}]));
 await page.locator('#camera-preset').click();
 const arrow=page.locator('.board-symbol[data-optic-type=laser] path');
 await expect(arrow).toHaveAttribute('transform','rotate(315 8 8)');
 const position=()=>page.evaluate(()=>window.chromatron.projectCell(13,12));
 for(const [width,height] of [[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  await expect(arrow).toBeVisible();
  // The old arrow is already visible before Chromium dispatches resize.
  // Sample the projected foot after the resized HUD has been measured.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const heading=page.locator('#level-title');
  await expect(heading).toContainText('CHROMATRON 1 — 05 · Północny zachód');
  expect(await heading.evaluate(el=>{
   const code=el.querySelector('.level-code');
   return code&&code.getBoundingClientRect().height<parseFloat(getComputedStyle(code).lineHeight)*1.1&&
    el.scrollWidth<=el.clientWidth+1;
  })).toBe(true);
  await page.mouse.move(1,300);
  const before=await position();
  await page.mouse.move(before.x,before.y);
  await expect(page.locator('#optic-tooltip')).toContainText('(10, 9)');
  const clear=await page.evaluate(()=>{
   const tip=document.querySelector('#optic-tooltip').getBoundingClientRect();
   return tip.top>document.querySelector('.header').getBoundingClientRect().bottom&&
    tip.bottom<document.querySelector('.game-dock').getBoundingClientRect().top&&
    [[13,12],[10,9],[8,7]].every(([x,y])=>{
     const p=window.chromatron.projectCell(x,y,.78);
     return p.x<tip.left||p.x>tip.right||p.y<tip.top||p.y>tip.bottom;
    });
  });
  expect(clear).toBe(true);
  await page.keyboard.press('Equal');
  await page.keyboard.press('Equal');
  const after=await position();
  expect(Math.hypot(after.x-before.x,after.y-before.y)).toBeLessThan(2);
  expect(await page.evaluate(()=>window.chromatron.projectCell(7,7).x)).toBeLessThan(width/2-10);
  await page.keyboard.press('Home');
  await expect.poll(position).toEqual(before);
 }
 await expect(page.locator('#undo')).toBeDisabled();
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Widmo',pieces:[
  ['laser',0,7,2,7],['filter',4,7,0,2],['target',10,7,0,1],['target',5,9,0,4],['target',3,9,0,4]
 ]}]));
 const filter=await page.evaluate(()=>window.chromatron.projectCell(4,7,.78));
 await page.mouse.move(filter.x,filter.y);
 await expect(page.locator('#optic-tooltip')).toContainText('Biały → Zielony');
});

test('shipyard pilot frames the mobile grid and keeps the same playable splitter puzzle',async({page})=>{
 await page.addInitScript(()=>{
  const scenes=[];
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)scenes.push(detail);
  });
  window.litCollets=()=>{
   const lights=[];
   for(const scene of scenes)scene.traverseVisible(node=>{
    if(node.name==='Yard_target')node.traverse(part=>{
     if(part.material?.name==='Receiver lock')lights.push(part.material.emissiveIntensity>0);
    });
   });
   return lights.sort();
  };
 });
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  const control=document.querySelector('#graphics-quality');
  control.value='performance';control.dispatchEvent(new Event('change'));
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(8);
  window.__debug.freezeAnimations(true);
 });
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).toBe('ready');
 await expect(page.evaluate(()=>window.__debug.getLevelState().theme)).resolves.toBe('shipyard');
 const collets=()=>page.evaluate(()=>window.litCollets());
 await expect.poll(collets).toEqual([false,true]);
 const framed=()=>page.evaluate(()=>{
  const corners=[[0,0],[14,0],[14,14],[0,14]];
  return corners.every(([x,y])=>{
   const p=window.chromatron.projectCell(x,y,0);
   return p.x>8&&p.x<innerWidth-8&&document.elementFromPoint(p.x,p.y)?.closest('#scene');
  });
 });
 for(const [width,height] of [[390,844],[768,1024],[844,390],[390,844]]){
  await page.setViewportSize({width,height});
  await expect.poll(framed).toBe(true);
 }
 const clicked=await page.evaluate(()=>{
  const splitter=window.__debug.getLevelState().pieces.find(piece=>piece.type==='splitter');
  return {...window.chromatron.projectCell(splitter.x,splitter.y,.57),id:splitter.id};
 });
 await page.mouse.click(clicked.x,clicked.y);
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().selectedId)).toBe(clicked.id);
 await expect(page.evaluate(()=>window.__debug.applyMove({index:3,x:7,y:8,rot:1}))).resolves.toBe(true);
 await expect(page.evaluate(()=>window.__debug.isSolved())).resolves.toBe(true);
 await expect.poll(collets).toEqual([true,true]);
 await page.evaluate(()=>window.__debug.undo());
 await expect(page.evaluate(()=>window.__debug.isSolved())).resolves.toBe(false);
 await expect.poll(collets).toEqual([false,true]);
 await page.evaluate(()=>window.__debug.loadLevel(7));
 await expect(page.evaluate(()=>window.__debug.getLevelState().theme)).resolves.toBe('sanctuary');
 await page.evaluate(()=>window.__debug.loadLevel(8));
 await expect(page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).resolves.toBe('ready');
});

test('overhead precision fits all tiles with selected equipment and restores the orbit view',async({page})=>{
 test.setTimeout(process.env.CI?210000:120000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1366,height:768});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  const quality=document.querySelector('#graphics-quality');
  quality.value='performance';quality.dispatchEvent(new Event('change'));
  window.__debug.switchCampaign('demo');window.__debug.loadLevel(8);
 });
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).toBe('ready');
 const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const blank=await project(6,11);
 await page.mouse.move(blank.x,blank.y);
 await page.mouse.down();
 await page.mouse.move(blank.x+32,blank.y-9,{steps:3});
 await page.mouse.up();
 await page.mouse.wheel(0,-150);
 const orbit=await project(0,0);
 const camera=page.locator('#camera-preset');
 await camera.click();
 const splitter=await page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='splitter'));
 const at=await project(splitter.x,splitter.y);
 await page.mouse.click(at.x,at.y);
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getState().selectedId)).toBe(splitter.id);
 for(const [width,height] of [[1366,768],[1280,720],[1093,614],[1024,640],[390,844],[768,1024],[844,390],[640,360],[320,568]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  await expect.poll(()=>page.evaluate(()=>{
   let blocked=0;
   for(let x=0;x<15;x++)for(let y=0;y<15;y++){
    const point=window.chromatron.projectCell(x,y);
    if(!document.elementFromPoint(point.x,point.y)?.closest('#scene'))blocked++;
   }
   return blocked;
  }),`${width} × ${height} visible tile centers`).toBe(0);
  expect(await page.evaluate(()=>[...document.querySelectorAll('#transform-tools button,#prev,#next')]
   .filter(button=>button.getClientRects().length).filter(button=>{
    const rect=button.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return hit?.closest('button')!==button||button.scrollWidth>button.clientWidth+1;
   }).map(button=>button.id)),`${width} × ${height} usable optic controls`).toEqual([]);
  if(width===640||width===390)await page.screenshot({path:`test-results/precision-${width}x${height}.png`});
 }
 await page.setViewportSize({width:1366,height:768});
 const {x,y}=await project(7,7);
 const right=await project(8,7),below=await project(7,8);
 expect(right.y).toBeCloseTo(y,3);
 expect(below.x).toBeCloseTo(x,3);
 await page.mouse.move(x,y);
 await page.keyboard.down('Shift');
 await page.mouse.wheel(0,-180);
 await page.keyboard.up('Shift');
 await expect.poll(async()=>(await project(8,7)).x-x).toBeGreaterThan(right.x-x);
 await camera.click();
 const returned=await project(0,0);
 expect(returned.x).toBeCloseTo(orbit.x,3);
 expect(returned.y).toBeCloseTo(orbit.y,3);
 await camera.click();
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Sąsiednie przyrządy',pieces:[
  ['laser',1,6,2,1],['target',11,4,0,1],['mirror',7,8,0,0],['mirror',8,8,1,0]
 ]}]));
 const mirrors=await page.evaluate(()=>window.chromatron.getState().pieces.filter(p=>p.type==='mirror'));
 for(const piece of mirrors){
  const position=await project(piece.x,piece.y);
  await page.mouse.click(position.x,position.y);
  await expect.poll(()=>page.evaluate(()=>window.chromatron.getState().selectedId)).toBe(piece.id);
 }
 await page.setViewportSize({width:390,height:844});
 await page.keyboard.press('Escape');
 await page.evaluate(()=>new Promise(requestAnimationFrame));
 const originalCorner=await project(0,0);
 const adjacent=await project(mirrors[0].x,mirrors[0].y);
 await page.mouse.move(adjacent.x,adjacent.y);
 await page.mouse.down();
 await page.evaluate(()=>new Promise(requestAnimationFrame));
 await expect(page.locator('#transform-tools')).toBeVisible();
 expect(await project(0,0)).toEqual(originalCorner);
 await page.mouse.up();
});
