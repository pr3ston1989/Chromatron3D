import * as THREE from 'three';
import {SceneRelief} from './scene-relief.js';
import {createMovePreview,previewLabel,moveForecast} from './move-preview.js';
import {createReceiverBadges} from './receiver-badges.js';
import {createForecastRibbons} from './forecast-ribbons.js';
import {createAnglePicker} from './angle-picker.js';
import {bindPreviewControl} from './preview-control.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createVisitors} from './visitors.js';
import {createVistas} from './vistas.js';
import {createAbutments} from './abutments.js';
import {groundSurvey} from './scree.js';
import {loadSurfaceSample} from './panel-surface.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {PROTOTYPE_LEVELS,validateLevels} from './levels.js';
import {COUPLED_LEVELS} from './coupling.js';
import {attachment,otherAngle} from './mirror-links.js';
import {createPairMarkers} from './pair-markers.js';
import {PARADOX_LEVELS,draftPackId} from './paradox.js';
import {MASTER_LEVELS,campaignProgressId} from './master-trials.js';
import {localizeClassic} from './classic-pl.js';
import {readAdapter} from './video-adapter.js';
import {createSoundscape,defaultMix,mixValue} from './soundscape.js';
import {COLORS,trace,movable} from './optics.js';
import {inspectLight,colorName,channels,compareSpectrum,receiverOrder,nextUnmatched,stoppedCells} from './analysis.js';
import {createReceiverPath} from './receiver-path.js';
import {applyLanguage,t,loc,normalizeLanguage} from './i18n.js';
import {clampHints,hintFor,progressKey} from './hints.js';
import {normalizeWallet,stageKey,rewardOnce,ensurePreviousHints,buyNextHint,HINT_COSTS} from './hint-economy.js';
import {createHintBook} from './hint-book.js';
import {contextualHint} from './hint-assistant.js';
import {cellAddress,createHintControls,guideTarget,slotKey} from './hint-controls.js';
import {createHintVisuals} from './hint-visuals.js';
import './hint-coach.css';
import {loadLevelBundle} from './classic-import.js';
import {portableLibrary} from './portable-library.js';
import {prepareArchive,colourCounts} from './archive.js';
import {archiveStories} from './archive-stories.js';
import {disposeGroupChildren} from './dispose.js';
import {stageEntryMode,stagePresentation} from './stage-presentation.js';
import {buildLevelAtlas} from './level-atlas.js';
import {createPuzzleShelf} from './puzzle-shelf.js';
import {createLabPanel} from './lab-panel.js';
import {createWorkbench} from './workbench-panel.js';
import {createFrameLog} from './frame-log.js';
import {archiveWin,readSolutions,solutionKey} from './solution-archive.js';
import {createProgressPanel} from './progress-panel.js';
import {captureFrame,takeSteps,timeline} from './move-history.js';
import {createHistoryPanel} from './history-panel.js';
import {pinKey,togglePin} from './puzzle-library.js';
import {draftKey as storageDraftKey,encodePuzzleDraft,restorePuzzleDraft} from './puzzle-drafts.js';
import {readVariant,variantKey,writeVariant,compareLayouts} from './board-variants.js';
import {createVariantPanel} from './variant-panel.js';
import {createBestAttempt} from './best-attempt.js';
import {createLightPanel} from './light-panel.js';
import {createShipyard} from './shipyard.js';
import {createCampaignArt} from './campaign-art.js';
import {createOrbitalBenchmark,orbitalArt} from './orbital-benchmark.js';
import {createSkyMeteor} from './sky-meteor.js';
import {campaignWorld, getCampaignWorld} from './campaign-worlds.js';
import {opticDescription,opticExample} from './optic-help.js';
import {createSelectionGuides} from './beam-guides.js';
import {renderLaserFX} from './laser-vfx.js';
import {createBeamBuffers} from './beam-batching.js';
import {createOpticIllumination} from './optic-illumination.js';
import {createCollectorField} from './collector-field.js';
import {createVictoryFX} from './victory-vfx.js';
import {createScorekeeper,clockLabel} from './player-records.js';
import {renderRecords} from './record-panel.js';
import {createMirrorRack,disposeReflectionTargets} from './mirror-reflections.js';
import {createInstrumentPicker} from './instrument-picker.js';
import {batchFixedOptics} from './fixed-optics.js';
import {createOpticModelLoader} from './optic-model-loader.js';
import {createCinematicPass} from './cinematic-pass.js';
import {normalizeQuality,rasterScale,reflectionCandidates,nextAutoProfile} from './visual-quality.js';
import {autoTuner,displayOptions,fitOrbit,renderSize,videoProfile,videoUndo} from './display-options.js';
import {easeOutCubic,shortestAngle,travelDuration} from './optic-motion.js';
import {applyOpticTween,enqueueOpticTween,separateExchange} from './optic-tween-clock.js';
import {canExchange,exchangePositions} from './optic-exchange.js';
import {opticShadowWindow} from './optic-shadow-window.js';
import {boardArrowOffset,classifyClick,isFreeCell,nextTrayPiece} from './interaction-model.js';
import {createSelectionReticle} from './selection-reticle.js';
import {createPlacementGuide} from './placement-guide.js';
import {createPortalGuide,isPortal,portalExits,portalLabel} from './portal-guide.js';
import {clearForeground,createDesktopFraming,createInspection,revealDestination,zoomDirection} from './desktop-framing.js';
import {createReceiverLabels} from './receiver-labels.js';
import {createBoardSymbols,firstInBeam} from './board-symbols.js';
import {lightBench} from './bench-light.js';
import {instrumentReading,positionReadout} from './optic-tooltip.js';
import {createOverheadGrid} from './overhead-grid.js';
import {createOpticContactShadows} from './optic-contact-shadows.js';
import {createDeckReflection} from './deck-reflection.js';
import {createWheelRotation,toWheelPixels} from './wheel-rotation.js';
import './style.css';
import './redesign.css';
import './compact-layout.css';
import './level-atlas.css';
import './stage-arrival.css';
import './game-interface.css';
import './main-menu.css';
import './orbital-benchmark.css';
import './phone-board.css';
import './variant-panel.css';
import './light-panel.css';
import './puzzle-shelf.css';
import {mountDesktop} from './desktop-game.js';
import {trackLaunch} from './launch-progress.js';
import {compactPointLights} from './point-light-loop.js';
import {createPhoneOverview,fitPhoneOrbit,mountPhoneControls} from './phone-controls.js';
const $=id=>document.getElementById(id);
const GRID=15, HALF=7, T=1.3;
const searchParams=new URLSearchParams(location.search);
const debugEnabled=searchParams.get('debug')==='1';
const orbitalPilot=searchParams.get('benchmark')==='orbital';
const startsInGame=orbitalPilot||debugEnabled||searchParams.get('play')==='1';
const portable=!orbitalPilot&&window.chromatronDesktop?.library
 ?portableLibrary(await window.chromatronDesktop.library().catch(()=>null)):null;
const desktopGame=mountDesktop($,()=>{
 syncFullscreenButton();syncMenuSettings();
},{read:videoState,change:changeVideo});
const frameLog=desktopGame?createFrameLog():null;
const mousePrefs=desktopGame?.video.pc.prefs??{wheel:1,right:1};
$('app').classList.toggle('orbital-pilot',orbitalPilot);
document.querySelector('.header-right').append($('camera-preset'),$('orbital-settings'),$('help'));
document.querySelector('.hud-bottom').append($('hint'),$('review-result'));
const debugData=debugEnabled?new Map():null;
const transientStorage=debugData&&{
 getItem:key=>debugData.get(key)??null,
 setItem:(key,value)=>debugData.set(key,String(value)),
 removeItem:key=>debugData.delete(key)
};
const pilotStorage={
 getItem:key=>localStorage.getItem('kepler:'+key)??(['chromatron-reborn-language','chromatron-graphics-quality','chromatron-still-board','chromatron-audio'].includes(key)?localStorage.getItem(key):null),
 setItem:(key,value)=>localStorage.setItem('kepler:'+key,value),
 removeItem:key=>localStorage.removeItem('kepler:'+key)
};
const gameStorage=()=>transientStorage||(orbitalPilot?pilotStorage:window.localStorage);
let debugFrozen=false,manualFrames=false,debugTheme=null;
const scene=new THREE.Scene();scene.background=new THREE.Color('#0d1b2c');scene.fog=new THREE.FogExp2('#0d1b2c',0.008);
const camera=new THREE.PerspectiveCamera(40,1,.1,200);
const cameraTarget=new THREE.Vector3(0,0,0);
const touchPortrait='(pointer:coarse) and (max-width:680px) and (orientation:portrait)';
const touchLandscape='(pointer:coarse) and (min-width:540px) and (max-width:960px) and (max-height:500px) and (orientation:landscape)';
const compactBoard=window.matchMedia(`(max-width:680px), (max-width:960px) and (orientation:portrait), ${touchLandscape}`);
const phonePortrait=window.matchMedia(touchPortrait),phoneLandscape=window.matchMedia(touchLandscape);
const phoneBoard=window.matchMedia(`${touchPortrait}, ${touchLandscape}`);
const closePhoneGoal=mountPhoneControls(phoneBoard);
const defaultZoom=44,defaultYaw=-.80;
let yaw=defaultYaw,pitch=.86,zoomLastFrame=0;
let projectionChanged=false;
let readoutAnchor=null;
const orbitZoom={current:defaultZoom,target:defaultZoom};
const overheadZoom={current:defaultZoom,target:defaultZoom};
const desktopViews=createDesktopFraming(defaultZoom,GRID*T/2);
const inspection=createInspection();
let inspectionPointer=null;
const activeView=()=>cameraTop?desktopViews.top:desktopViews.orbit;
let boardFocus=false;
try{boardFocus=gameStorage().getItem('chromatron-board-focus')==='yes'}catch{}
let graphicsMode='auto',autoLevel='balanced',nextBoardQuality=null;
try{graphicsMode=normalizeQuality(gameStorage().getItem('chromatron-graphics-quality'))}catch{}
let video=displayOptions(),tune=autoTuner(),pendingVideo=false;
if(desktopGame)try{video=displayOptions(JSON.parse(gameStorage().getItem('chromatron-video')))}catch{}
const undoVideoKey='chromatron-video-before-auto';
let beforeAuto=null;
if(desktopGame)try{beforeAuto=videoUndo(graphicsMode,video,JSON.parse(gameStorage().getItem(undoVideoKey)))}catch{}
let graphicsProfile=videoProfile(graphicsMode,autoLevel,video);
// Install before creating any lighting programs, including those for the studio.
THREE.ShaderChunk.lights_fragment_begin=compactPointLights(THREE.ShaderChunk.lights_fragment_begin);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch(error){
 $('startup-status').textContent=t(normalizeLanguage(navigator.language),'webglUnavailable');
 throw error;
}
const adapter=desktopGame||debugEnabled?readAdapter(renderer.getContext()):null;
renderer.setPixelRatio(rasterScale(graphicsProfile,devicePixelRatio,innerWidth,innerHeight).output);renderer.outputColorSpace=THREE.SRGBColorSpace;
// Physically based studio reflections: low-roughness metals and mirror fronts
// need environment radiance to look like metal instead of unlit gray plastic.
const studioEnvironment=new RoomEnvironment();
const pmremGenerator=new THREE.PMREMGenerator(renderer);
const studioMap=pmremGenerator.fromScene(studioEnvironment,.04);
scene.environment=studioMap.texture;
scene.environmentIntensity=.48;
studioEnvironment.dispose();
pmremGenerator.dispose();
const composer=new EffectComposer(renderer);
composer.setPixelRatio(1);
composer.addPass(new RenderPass(scene,camera));
const bloomPass=new UnrealBloomPass(new THREE.Vector2(1,1),graphicsProfile.bloomStrength,.27,1.10);
composer.addPass(bloomPass);
// Cinematic color grading: per-biome tint, vignette, saturation, film grain
const cinematic=createCinematicPass(THREE,ShaderPass);
const relief=new SceneRelief(camera,cinematic.pass);
composer.addPass(relief);
composer.addPass(cinematic.pass);
// WebGL's canvas antialias flag does not smooth postprocessed render targets.
// Use native postprocessing AA: inexpensive FXAA for laptops, SMAA for HQ.
// The composer input has only level zero. FXAA stops searching each edge
// independently, so implicit texture derivatives in its loop are undefined.
const fxaaPass=new ShaderPass({...FXAAShader,fragmentShader:FXAAShader.fragmentShader
 .replace('texture( tex2D, uv )','textureLod( tex2D, uv, 0.0 )')
 // A single exit keeps the result defined on ANGLE's D3D11 backend, even
 // when the early-out and the edge search diverge across neighbouring pixels.
 .replace(/if \( ShouldSkipPixel\( luminance \) \) \{\s*return Sample\( tex2D, uv \);\s*\}([\s\S]*?)return Sample\( tex2D, uv \);/,
  'if (!ShouldSkipPixel(luminance)) { $1 } return Sample(tex2D, uv);')});
const smaaPass=new SMAAPass();
fxaaPass.enabled=graphicsProfile.antialias==='fxaa';
smaaPass.enabled=graphicsProfile.antialias==='smaa';
composer.addPass(fxaaPass);
composer.addPass(smaaPass);
composer.addPass(new OutputPass());

$('scene').appendChild(renderer.domElement);
renderer.domElement.tabIndex=0;
renderer.domElement.setAttribute('role','application');
renderer.domElement.setAttribute('aria-describedby','board-keyboard-help');
renderer.domElement.setAttribute('aria-keyshortcuts','G [ ] Z');
const ambient=new THREE.AmbientLight(0xc8d6e1,.70);scene.add(ambient);
const key=new THREE.DirectionalLight(0xffebce,1.67);key.position.set(-8,16,12);scene.add(key);
renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
key.castShadow=true;key.shadow.mapSize.set(1536,1536);
Object.assign(key.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.5,far:68});
key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.028;key.shadow.bias=-.00018;
const fill=new THREE.PointLight(0x2c6bff,25,35);fill.position.set(9,9,-9);scene.add(fill);
const world=new THREE.Group();scene.add(world);
function mesh(geo,mat,parent=world){const m=new THREE.Mesh(geo,mat);parent.add(m);return m;}
const setOverheadGrid=createOverheadGrid(THREE,world,{cells:GRID,tileSize:T});
const hemisphere=new THREE.HemisphereLight(0xc7efff,0x243448,.58);scene.add(hemisphere);
// A still frame remains on the canvas until the board, camera, guides
// or a resource changes. DOM-only operations do not need a continuous
// WebGL pass. The normal animated view always renders at display cadence.
let sceneDirty=true,drawnStill=false;
function invalidateScene(){sceneDirty=true}
const launch=trackLaunch(THREE.DefaultLoadingManager,desktopGame,invalidateScene);
document.addEventListener('visibilitychange',invalidateScene);
renderer.domElement.addEventListener('webglcontextrestored',invalidateScene);
const sceneryLoader=new GLTFLoader();
const pierModels=import.meta.glob('../assets/models/scenery/piers/*.glb',{eager:true,import:'default',query:'?url'});
const abutments=createAbutments(THREE,scene,groundSurvey,async id=>{
 const url=pierModels['../assets/models/scenery/piers/'+id+'.glb'];
 if(!url)throw Error('Missing pier for '+id);
 return (await sceneryLoader.loadAsync(url)).scene;
},invalidateScene);
Promise.all([sceneryLoader.loadAsync(new URL('../assets/models/scenery/abutments.glb',import.meta.url).href),
 loadSurfaceSample(THREE,'slate')]).then(([model,sample])=>{
 abutments.setSource(model.scene,sample);
 invalidateScene();
}).catch(error=>console.warn('Quay fittings unavailable',error));
const visitors=createVisitors(THREE,scene,GRID*T/2);
const vistaModels=import.meta.glob('../assets/models/scenery/vistas/*.glb',{eager:true,import:'default',query:'?url'});
const vistas=createVistas(THREE,scene,async id=>{
 const url=vistaModels['../assets/models/scenery/vistas/vista-'+id+'.glb'];
 if(!url)throw Error('Missing landscape landmark for '+id);
 return (await sceneryLoader.loadAsync(url)).scene;
},invalidateScene);
sceneryLoader.load(new URL('../assets/models/scenery/visitors.glb',import.meta.url).href,
 ({scene:model})=>{visitors.setSource(model);invalidateScene()});
const collectorField=createCollectorField(THREE,world,{cells:GRID,tileSize:T,palette:COLORS,
 loadDetail:async()=> (await sceneryLoader.loadAsync(new URL('../assets/models/scenery/collector-heads.glb',import.meta.url).href)).scene,
 invalidate:invalidateScene});
const {lightSupport}=collectorField;
const orbitalScene=createOrbitalBenchmark(THREE,scene,world,sceneryLoader,syncBoardPresentation,lightSupport);
const campaignArt=createCampaignArt(THREE,scene,world,{loader:sceneryLoader,onReady:syncBoardPresentation,lightSupport});
const shipyard=createShipyard(THREE,scene,world,{
 loader:sceneryLoader,lightSupport,
 assets:{
  platform:new URL('../assets/models/overhaul-platform-shipyard.glb',import.meta.url).href,
  dock:new URL('../assets/models/scenery/shipyard-graving-dock.glb',import.meta.url).href,
  craft:new URL('../assets/models/overhaul-service-skiff.glb',import.meta.url).href
 },
 onReady:syncBoardPresentation
});
sceneryLoader.load(new URL('../assets/models/scenery/collector-kit.glb',import.meta.url).href,
 ({scene:rail})=>{collectorField.setRail(rail);invalidateScene()});
let modelRefresh=0,trayProgramsPending=false,trayBindingsPending=false;
const detailModels=import.meta.glob('../assets/models/precision/*.glb',{eager:true,import:'default',query:'?url'});
const benchModels=import.meta.glob('../assets/models/optical-bench/*.glb',{eager:true,import:'default',query:'?url'});
const courtPortraits=import.meta.glob('../assets/models/workshops/portraits/*.webp',{eager:true,import:'default',query:'?url&no-inline'});
const benchPortraits=import.meta.glob('../assets/models/optical-bench/portraits/*.png',{eager:true,import:'default',query:'?url'});
const assetNames=files=>Object.fromEntries(Object.entries(files).map(([path,url])=>[path.split('/').pop().split('.')[0],url]));
const opticIllumination=createOpticIllumination(THREE,GRID,T);
let lab;
const opticModels=createOpticModelLoader(THREE,{
 baseUrl:import.meta.env.BASE_URL+'models/optics/',portraitUrl:import.meta.env.BASE_URL+'portraits/',
 modelUrls:assetNames(benchModels),detailUrls:assetNames(detailModels),portraitUrls:assetNames({...benchPortraits,...courtPortraits}),illumination:opticIllumination,
 onReady(type){
  lab?.ready(type);
  invalidateScene();
  if(pieces.some(p=>p.inTray&&p.type===type))trayProgramsPending=true;
  if(guidedStage===3)refreshHintGuide();
  if(previewPiece?.type===type){
   if(placementPreview.visible)previewInstrument(previewPiece);
   else if(keyboardPreview.visible)previewInstrument(previewPiece,keyboardTarget,keyboardPreview);
  }
  if(modelRefresh||!pieces.some(p=>p.type===type&&!p.inTray))return;
  modelRefresh=requestAnimationFrame(()=>{modelRefresh=0;rebuildPieces()});
 }
});
const environmentSessionSeed=debugEnabled?48129:Math.floor(Math.random()*0x7fffffff);
const skyMeteor=createSkyMeteor(THREE,scene,environmentSessionSeed);
const soundscape=createSoundscape();
let activeEnvironment=null;
function artForLevel(index,campaign=currentCampaign()){
 if(orbitalPilot&&levels===demoLevels)return orbitalArt;
 return (debugTheme?getCampaignWorld(debugTheme):campaignWorld(campaign,index))??getCampaignWorld('observatory');
}
const isKepler=()=>activeEnvironment?.scene==='kepler';
function usesNewArt(){return orbitalScene.isVisible()||shipyard.isVisible()||campaignArt.isVisible()}
function syncSceneShadows(){
 const edge=graphicsMode==='ultra'?Math.min(3072,renderer.capabilities.maxTextureSize):1536;
 if(key.shadow.mapSize.x!==edge){
  key.shadow.map?.dispose();key.shadow.map=null;
  key.shadow.mapSize.set(edge,edge);
  key.shadow.radius=graphicsMode==='ultra'?2.4:1;
 }
 renderer.shadowMap.enabled=Boolean(activeEnvironment)&&graphicsProfile.shadows;
 renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
}
function sceneryStatus(){
 return isKepler()?orbitalScene.getStatus():activeEnvironment?.id==='shipyard'?shipyard.getStatus():campaignArt.getStatus();
}
function syncBoardPresentation(){
 const preview=usesNewArt();
 const stage=$('scene');
 if(!preview){
  const failed=sceneryStatus()==='error';
  stage.dataset.pending=failed?'error':'loading';
  $('scene-message').textContent=failed
   ?(language==='pl'?'Nie udało się wczytać otoczenia.':'Could not load the environment.')
   :(language==='pl'?'Ładowanie otoczenia…':'Loading environment…');
  $('scene-retry').hidden=!failed;
  if(failed)launch.failed($('scene-message').textContent);
  $('scene-retry').textContent=language==='pl'?'Wczytaj ponownie':'Reload';
 }
 collectorField.group.visible=true;
 const mist=lightBench(activeEnvironment,key,fill,hemisphere,ambient);
 if(preview){
  scene.fog.color.setHex(activeEnvironment.fog);
  scene.fog.density=mist;
  if(levelTransition)levelTransition.fogTo=scene.fog.density;
 }
 if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
 updateCamera();
}
function applyLevelEnvironment(){
 const art=artForLevel(levelIndex);
 $('app').style.setProperty('--deck-accent',art?'#'+art.accent.toString(16).padStart(6,'0'):'');
 activeEnvironment=art;
 visitors.setWorld(art);
 vistas.setWorld(art);
 abutments.setWorld(art);
 const finish=art.finish??art.id;
 collectorField.setBiome(art.scene==='kepler'?'observatory':finish,art.region,art.dusk);
 scene.background.setHex(art.sky??art.fog);
 renderer.toneMapping=isKepler()?THREE.NeutralToneMapping:THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=isKepler()?1.06:1.23;
 syncSceneShadows();
 orbitalScene.setLevel(isKepler());
 shipyard.setLevel(art?.id==='shipyard',currentCampaign(),levelIndex);
 campaignArt.setLevel(isKepler()||art?.id==='shipyard'?null:art,currentPackId,levelIndex);
 syncBoardPresentation();
 soundscape.setBiome(isKepler()?'observatory':finish);
 cinematic.setBiome(isKepler()?orbitalArt.id:finish,art.rig?.sun,art.region,art.dusk);
}
$('scene-retry').onclick=()=>location.reload();
const componentGroup=new THREE.Group();world.add(componentGroup);
const opticDepth=opticShadowWindow(renderer,key,componentGroup);
const deckReflection=createDeckReflection(THREE,componentGroup,opticIllumination.map);
const opticShadows=createOpticContactShadows(THREE,world,{tileSize:T,half:HALF});
const picker=createInstrumentPicker(THREE);
let fixedOptics;
let componentRebuilds=0,deckMembership=0;
const opticTweens=[];
function queueMotion(tween){
 enqueueOpticTween(opticTweens,tween,setTimeout,finished=>{
  opticDepth.settle(finished);
  invalidateScene();
 });
}
const systemMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let pauseAnimation=false;
try{pauseAnimation=gameStorage().getItem('chromatron-still-board')==='on'}catch{}
const reducedMotion={get matches(){return pauseAnimation||systemMotion.matches}};
function syncMotion(){
 const toggle=$('menu-still');
 toggle.checked=reducedMotion.matches;
 toggle.disabled=systemMotion.matches;
 $('motion-note').dataset.i18n=systemMotion.matches?'motionSystem':'motionHint';
 $('motion-note').textContent=t(language,$('motion-note').dataset.i18n);
 invalidateScene();
}
systemMotion.addEventListener('change',syncMotion);
$('menu-still').onchange=event=>{
 pauseAnimation=event.target.checked;
 store('chromatron-still-board',pauseAnimation?'on':'off');
 syncMotion();
};
const beamGroup=new THREE.Group();world.add(beamGroup);
const beamBuffers=createBeamBuffers({fixedLightSlots:true});
const hintMarker=mesh(new THREE.TorusGeometry(.49,.05,8,36),new THREE.MeshBasicMaterial({
 color:0xc992ff,transparent:true,opacity:.9,depthWrite:false,depthTest:false
}));
hintMarker.rotation.x=Math.PI/2;hintMarker.renderOrder=20;hintMarker.visible=false;
const guideGroup=new THREE.Group();world.add(guideGroup);
const selectionReticle=createSelectionReticle(THREE,world,(x,y,height)=>new THREE.Vector3((x-HALF)*T,height,(y-HALF)*T),T);
const wheelRotation=createWheelRotation();
const hitObjects=[];
function choosePilotLevel(){
 let local=globalThis.chromatronLocalCampaigns?.find(pack=>pack.game===1)?.levels;
 if(!local&&!debugEnabled){try{local=JSON.parse(localStorage.getItem('chromatron-classic-1'))}catch{}}
 if(local?.length===50&&local[14]?.sourceGame===1){
  try{return validateLevels([localizeClassic(local)[14]])}catch{}
 }
 return validateLevels([PROTOTYPE_LEVELS[6]]);
}
const demoLevels=orbitalPilot?choosePilotLevel():validateLevels(PROTOTYPE_LEVELS);
let controlForecast=null;
let levels=demoLevels,levelIndex=0,pieces=[],selected=null,history=[],redoHistory=[],currentResult=null,won=false,audioEnabled=false;
let language='pl',hintCount=0,solved=[],skipped=[],analysisActive=false;
let wallet=normalizeWallet(null);
let currentPackId=campaignProgressId(levels);
const demoPackId=currentPackId;
const classicLibrary=new Map();
let archiveLevels=null;
for(let game=1;!orbitalPilot&&game<=4;game++){
 try{
  const json=gameStorage().getItem('chromatron-classic-'+game);
  if(json){
   const pack=validateLevels(JSON.parse(json));
   if(pack.length===50&&pack.every(l=>l.sourceGame===game))classicLibrary.set(game,localizeClassic(pack));
  }
 }catch{}
}
if(!orbitalPilot){
 try{
  const cached=JSON.parse(gameStorage().getItem('chromatron-classic-archive'));
  if(cached?.length===archiveStories.length)archiveLevels=prepareArchive(validateLevels(cached));
 }catch{}
 for(const {game,levels:pack,archive} of globalThis.chromatronLocalCampaigns||[]){
  classicLibrary.set(game,localizeClassic(pack));
  if(game===1&&archive?.length===archiveStories.length)archiveLevels=archive;
 }
}
delete globalThis.chromatronLocalCampaigns;
const portableAccess=new Map();
if(portable){
 for(const {game,levels:pack,archive} of portable.packs){
  if(!classicLibrary.has(game))classicLibrary.set(game,localizeClassic(pack));
  if(archive&&!archiveLevels)archiveLevels=archive;
 }
 // Free selection is scoped to this copy. Never write artificial progress,
 // skips, hint purchases or completion rewards to the player's profile.
 if(portable.freeSelect)for(const pack of [...classicLibrary.values(),archiveLevels,MASTER_LEVELS,PARADOX_LEVELS,COUPLED_LEVELS])
  portableAccess.set(campaignProgressId(pack),pack.length-1);
}
const firstOriginal=[...classicLibrary.keys()].sort((a,b)=>a-b)[0];
let campaignPreference=firstOriginal?'classic'+firstOriginal:'demo';
let hintBook;
let hintCache;
let offeredGuide=null,guidedStage=0,guidedFocus=null;
const hintControls=createHintControls($,pickGuidedPiece,aimGuidedPiece);
let coachDismissed=false;
let placementMode=false,relocation=false,draggedPiece=null;
let hasPlayed=false,winPending=false;
let winReward=0;
let wantsAudio=false,showBoardSymbols=true;
let saved=0;
try{
 saved=Number(gameStorage().getItem('chromatron-reborn-level-'+currentPackId)??
  gameStorage().getItem('chromatron-reborn-level')??0);
 language=normalizeLanguage(gameStorage().getItem('chromatron-reborn-language')||'pl');
 analysisActive=gameStorage().getItem('chromatron-reborn-analysis')==='on';
 const preference=gameStorage().getItem('chromatron-start-campaign');
 const previous=preference||gameStorage().getItem('chromatron-reborn-campaign');
 hasPlayed=gameStorage().getItem('chromatron-play-entered')==='yes'||Boolean(previous&&gameStorage().getItem('chromatron-reborn-level'));
 if(previous==='demo'&&preference)campaignPreference='demo';
 else if(['master','paradox','coupling'].includes(previous)&&!orbitalPilot)campaignPreference=previous;
 else if(previous==='archive'&&archiveLevels)campaignPreference='archive';
 else if(/^classic[1-4]$/.test(previous)&&classicLibrary.has(Number(previous.slice(7))))campaignPreference=previous;
 coachDismissed=gameStorage().getItem('chromatron-coach-dismissed')==='yes';
 wantsAudio=(gameStorage().getItem('chromatron-audio')??(portable?'on':'off'))==='on';
 showBoardSymbols=gameStorage().getItem('chromatron-board-symbols')!=='off';
 solved=JSON.parse(gameStorage().getItem('chromatron-reborn-solved')||'[]');
 skipped=JSON.parse(gameStorage().getItem('chromatron-reborn-skipped')||'[]');
 wallet=normalizeWallet(gameStorage().getItem('chromatron-reborn-credit-wallet'));
 if(!Array.isArray(solved))solved=[];
 if(!Array.isArray(skipped))skipped=[];
}catch{}
for(const level of solved){
 if(Number.isInteger(level)&&level>=0&&level<levels.length)
  wallet=rewardOnce(wallet,stageKey(currentPackId,level)).wallet;
}
try{gameStorage().setItem('chromatron-reborn-credit-wallet',JSON.stringify(wallet))}catch{}
// The old prototype allowed direct navigation to any level. Preserve the
// last previously visited level once, even if the new atlas locks later ones.
let accessFloor=0;
try{
 const key='chromatron-reborn-access-'+currentPackId;
 const previous=gameStorage().getItem(key);
 const value=previous===null?saved:Number(previous);
 accessFloor=Number.isFinite(value)?Math.min(levels.length-1,Math.max(0,Math.trunc(value))):0;
 if(previous===null)store(key,String(accessFloor));
}catch{}
let nextId=0;
const vec=(x,y,height=.3)=>new THREE.Vector3((x-HALF)*T,height,(y-HALF)*T);
const selectionGuides=createSelectionGuides(THREE,guideGroup,vec);
const receiverPath=createReceiverPath(THREE,world,vec,$('receiver-nav'),revealReceiver,
 (source,target,leg,choices,linked,solo)=>laserVisuals?.inspect(source,target,leg,choices,linked,solo));
const hintVisuals=createHintVisuals(THREE,world,vec,(piece,deck)=>
 opticModels.cloneOptic(piece.type,pieceColor(piece),{deck}));
function pieceColor({type,color}){
 return new THREE.Color(COLORS[type==='target'||type==='filter'?color:color||7]);
}
// Original premium optic meshes: luminous emitters, crystal targets and readable reflective mirrors.
// One parked body per actual instrument, scoped to this board and quality.
// The rack is detached from the scene and never holds reflection targets.
const parkedBodies=new THREE.Group();
const mirrorRack=createMirrorRack(THREE,opticIllumination);
// The PCF pass draws the back of single-sided glass (prisms and splitters).
// Its depth variant is absent when all mounted instruments are double-sided.
// Keep one reference for the lifetime of the renderer, across tray rebuilds.
const glassDepth=new THREE.MeshDepthMaterial({side:THREE.BackSide,depthPacking:THREE.RGBADepthPacking});
// The tray isn't part of the 3D scene. Queue its actual finishes against the
// board's lights and the composer's linear target before accepting a cold draw.
// The loader shares geometry and materials. Do not mount or dispose these copies.
function prepareTrayPrograms(){
 trayProgramsPending=false;
 trayBindingsPending=true;
 const deck=activeEnvironment?.region??activeEnvironment?.deck;
 const samples=new THREE.Group(),types=new Set();
 fixedOptics?.prepareReceivers(samples);
 for(const effect of beamBuffers.effects.values())if(!effect.parent)samples.add(effect);
 let mirror,glass;
 for(const p of pieces){
  if(!p.inTray||types.has(p.type))continue;
  types.add(p.type);
  const model=opticModels.cloneOptic(p.type,pieceColor(p),{deck});
  if(!model)continue;
  if(!glass&&renderer.shadowMap.enabled)model.traverse(part=>{
   if(part.isMesh&&part.material.side===THREE.FrontSide)glass=part;
  });
  if(p.type==='mirror'&&graphicsProfile.reflectorCount&&!pieces.some(p=>!p.inTray&&p.type==='mirror')){
   // Match the insert's transform on the real head. Keep this reflector in
   // the rack for the first placement rather than allocating its MSAA target twice.
   mirror=new THREE.Group();
   model.position.y=-(.24+.65);
   mirror.add(model);
   mirrorRack.mount(mirror,graphicsProfile.reflectionSize);
   samples.add(mirror);
  }else samples.add(model);
 }
 const previous=renderer.getRenderTarget();
 try{
  renderer.setRenderTarget(composer.readBuffer);
  if(glass){
   // WebGLShadowMap uses the current lights but a fogless depth pass.
   // A compile-only object shares geometry and never enters the scene.
   const fog=scene.fog;
   try{
    scene.fog=null;
    renderer.compile(new THREE.Mesh(glass.geometry,glassDepth),camera,scene);
   }finally{scene.fog=fog}
  }
  renderer.compile(samples,camera,scene);
  renderer.compile(placementLayer,camera,scene);
  renderer.compile(selectionReticle.root,camera,scene);
  if(pieces.some(p=>['mirror','bender','splitter'].includes(p.type))){
   renderer.compile(selectionGuides.sample(),camera,scene);
  }
 }finally{
  if(mirror)mirrorRack.release(mirror);
  samples.clear();
  renderer.setRenderTarget(previous);
 }
}
function mountInstrument(p,deck,reflectingIds){
 const parked=parkedBodies.children.find(g=>g.userData.piece===p);
 if(parked){
  componentGroup.add(parked);
  parked.position.copy(vec(p.x,p.y,.24));
  parked.scale.setScalar(1);
  const head=parked.children.find(c=>c.userData.motionHead);
  head.rotation.y=-p.rot*Math.PI/4;
  head.traverse(node=>{if(node.userData.piece===p)hitObjects.push(node)});
  return parked;
 }
 const g=new THREE.Group();g.position.copy(vec(p.x,p.y,.24));g.userData.piece=p;componentGroup.add(g);
 const color=pieceColor(p);
 const incident=p.type==='target'?currentResult?.received.get(p.id)||0:0;
 const energized=p.type==='target'&&incident===p.color;
 const model=opticModels.cloneOptic(p.type,color,{energized,deck,incident});
 if(model){
  const head=new THREE.Group();
  head.userData.motionHead=true;
  head.rotation.y=-p.rot*Math.PI/4;
  head.position.y=.65;
  model.position.y=-(g.position.y+head.position.y);
  head.add(model);g.add(head);
  if(reflectingIds?.has(p.id))mirrorRack.mount(head,graphicsProfile.reflectionSize);
  if(p.type==='target')g.userData.receiverSignal=incident;
  model.traverse(c=>{if(c.isMesh){c.castShadow=true;c.userData.piece=p;hitObjects.push(c)}});
 }else{
  // Keep the exact silhouette visible and selectable while the mesh arrives.
  // Slow or interrupted downloads use the matching Blender portrait.
  const portrait=opticModels.portrait(p.type,p.color,deck);
  portrait.position.y=.49;g.add(portrait);
  portrait.userData.piece=p;hitObjects.push(portrait);
 }
 return g;
}
function settleInstrument(g,old,frameTime){
 // Animate the model, not its logical placement. The ray tracer resolves
 // instantly; the optical hardware settles with an unobtrusive ease-out.
 if(!reducedMotion.matches){
  if(old){
   const target=g.position.clone(),distance=old.position.distanceTo(target);
   if(distance>.002){
    g.position.copy(old.position);
    queueMotion({object:g,kind:'move',from:old.position,to:target,
      start:frameTime,duration:travelDuration(distance/T)});
   }
   const rotHead=g.children.find(c=>c.userData.motionHead);
   if(rotHead&&Number.isFinite(old.rotation)){
    const final=rotHead.rotation.y,delta=shortestAngle(old.rotation,final);
    if(Math.abs(delta)>.001){
     rotHead.rotation.y=old.rotation;
     const footprint=g.children.find(c=>c.userData.motionFootprint);
     if(footprint)footprint.rotation.y=old.rotation;
     queueMotion({object:rotHead,footprint,kind:'rotate',from:old.rotation,
       to:old.rotation+delta,start:frameTime,duration:225});
    }
   }
  }else{
   g.position.y-=.18;g.scale.setScalar(.62);
   queueMotion({object:g,kind:'appear',start:frameTime,duration:245,
     toY:g.position.y+.18});
  }
 }
}
// Ordinary moves must not dispose the optics, instance buffers or mirror
// targets of the entire level. Keep the pick list in sync before the next frame.
function syncInstruments(changed){
 invalidateScene();
 picker.invalidate();
 opticShadows.update(pieces);
 const now=performance.now();
 const deck=activeEnvironment?.region??activeEnvironment?.deck;
 for(const p of changed){
  const g=componentGroup.children.find(obj=>obj.userData.piece===p);
  if(!g){
   if(!p.inTray){
    deckMembership++;
    const mounted=mountInstrument(p,deck);
    opticDepth.touch(mounted);
    settleInstrument(mounted,null,now);
    mounted.updateWorldMatrix(true,true);
   }
   continue;
  }
  opticDepth.touch(g);
  const head=g.children.find(c=>c.userData.motionHead);
  for(let i=opticTweens.length-1;i>=0;i--){
   const target=opticTweens[i].object;
   if(target===g||target===head)opticTweens.splice(i,1);
  }
  if(p.inTray){
   deckMembership++;
   for(let i=hitObjects.length-1;i>=0;i--)
    if(hitObjects[i].userData.piece===p)hitObjects.splice(i,1);
   if(head){
    mirrorRack.release(head);
    parkedBodies.add(g);
   }else{
    // A temporary portrait must not replace the real model on its return.
    disposeGroupChildren(g);
    componentGroup.remove(g);
   }
   continue;
  }
  const old={position:g.position.clone(),rotation:head?.rotation.y};
  g.position.copy(vec(p.x,p.y,.24));
  g.scale.setScalar(1);
  if(head)head.rotation.y=-p.rot*Math.PI/4;
  settleInstrument(g,old,now);
  g.updateWorldMatrix(true,true);
 }
 if(changed.length===2)separateExchange(opticTweens,now,T);
 syncTargetGlow();
 reconcileMirrorReflections();
 opticDepth.request();
}
function rebuildPieces(){
 trayProgramsPending=true;
 invalidateScene();
 picker.invalidate();
 deckMembership++;
 opticShadows.update(pieces);
 componentRebuilds++;
 // Capture current *visual* poses before rebuilding so interaction remains
 // responsive while optical hardware glides and rotates smoothly.
 const previous=new Map();
 for(const obj of componentGroup.children){
  if(!obj.userData.piece)continue;
  const head=obj.children.find(c=>c.userData.motionHead);
  previous.set(obj.userData.piece.id,{position:obj.position.clone(),rotation:head?.rotation.y});
 }
 opticTweens.length=0;
 const frameTime=performance.now();
 // Planar reflections own GPU render targets in addition to their meshes.
 mirrorRack.dispose();
 disposeReflectionTargets(componentGroup);
 disposeGroupChildren(componentGroup);
 disposeGroupChildren(parkedBodies);
 hitObjects.length=0;
 const reflectingIds=new Set(reflectionCandidates(pieces,selected,graphicsProfile.reflectorCount).map(p=>p.id));
 const walls=pieces.filter(p=>p.type==='wall'&&!p.inTray);
 const deck=activeEnvironment?.region??activeEnvironment?.deck;
 for(const type of new Set(pieces.map(p=>p.type)))opticModels.load(type,deck);
 const wallBatch=opticModels.instanceWalls(walls,p=>vec(p.x,p.y,0),deck);
 if(wallBatch){componentGroup.add(wallBatch);hitObjects.push(...wallBatch.children)}
 for(const p of pieces){
  if(p.inTray)continue;
  if(wallBatch&&p.type==='wall')continue;
  const g=mountInstrument(p,deck,reflectingIds);
  settleInstrument(g,previous.get(p.id),frameTime);
 }
 // Input may arrive between loading/rebuilding a mesh and the next draw.
 // Raycasters must already see the new board positions in that interval.
 componentGroup.updateWorldMatrix(true,true);
 fixedOptics=batchFixedOptics(THREE,componentGroup,movable,opticTweens.length>0);
 if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
}
let laserVisuals=null,victoryFX=null,victorySince=0;
const scorekeeper=createScorekeeper();
let victoryRun=null,celebrationZoom=1;
function checkpointRun(){
 if(!scorekeeper.base||won)return;
 try{scorekeeper.save(gameStorage().getItem(scorekeeper.base))}catch{}
}
function trackFocus(){
 scorekeeper.focus(!activeScreen()&&!document.hidden&&document.hasFocus());
}
window.addEventListener('focus',trackFocus);
window.addEventListener('blur',()=>{scorekeeper.focus(false);checkpointRun()});
document.addEventListener('visibilitychange',trackFocus);
window.addEventListener('pagehide',checkpointRun);
let levelTransition=null;
function draftKey(packId,index){return storageDraftKey(draftPackId(packId,index),index)}
function currentLevelKey(){return stageKey(currentPackId,levelIndex)}
function saveWallet(){
 store('chromatron-reborn-credit-wallet',JSON.stringify(wallet));
 syncWalletUI();
}
function syncWalletUI(){
 $('hint-credits').textContent=String(wallet.balance);
 $('modal-credits').textContent=String(wallet.balance);
}
// The book is local to one level attempt. Hidden hint cards never run
// forecasts, and an open guide reuses one verified solution across moves.
function hintForBoard(stage){
 const route=hintBook.current();
 // Opening, pinning and resizing can all ask for the same forecast.
 // A changed board always receives a fresh trace object in rebuildBeams.
 if(hintCache?.trace!==currentResult||hintCache?.route!==route||hintCache?.lang!==language)
  hintCache={trace:currentResult,route,lang:language,steps:[]};
 return hintCache.steps[stage]??=contextualHint(levels[levelIndex],pieces,stage,language,
  route?.moves,currentResult,!!route?.alternative,route?.check??null);
}
let contactTrace;
function lightContacts(result){
 if(result===contactTrace)return;
 contactTrace=result;
 opticIllumination.update(result.segments,result.boundaryHits);
 collectorField.updateHits(result.boundaryHits);
}
function rebuildBeams(){
 const prior=currentResult;
 if(laserVisuals)laserVisuals.dispose();
 if(!prior){
  beamBuffers.dispose();
  selectionGuides.dispose();
 }
 disposeGroupChildren(beamGroup);
 const links=new Map();
 currentResult=trace(pieces,links);
 $('variants').disabled=currentResult.won;
 if(readoutAnchor){
  const {part}=readoutAnchor;
  if(desktopOptics.matches&&!part.inTray&&pieces.includes(part))showOpticTooltip({}, {piece:part});
  else hideOpticTooltip();
 }
 collectorField.setCharge(currentResult.active,currentResult.total);
 boardOverlayDirty=true;
 soundscape.updateBoard(pieces,prior,currentResult,vec);
 lightContacts(currentResult);
 const lighting=activeEnvironment?.deck?{...graphicsProfile,opticScale:1.05,surfaceGlow:activeEnvironment.glow??.26,biome:activeEnvironment.id}:graphicsProfile;
 laserVisuals=renderLaserFX(THREE,beamGroup,currentResult.segments,pieces,currentResult.received,COLORS,vec,lighting,currentResult.boundaryHits,links,beamBuffers);
 $('counter').textContent=currentResult.active+' / '+currentResult.total;
 const channels=$('archive-channels');
 channels.hidden=!longArchive();
 if(!channels.hidden){
  colourCounts(pieces,currentResult).forEach((value,i)=>{
   channels.children[i].textContent='RGB'[i]+' '+value;
  });
 }
 $('progress').style.width=(currentResult.total?currentResult.active/currentResult.total*100:0)+'%';
 if(!currentResult.won&&won){won=false;winPending=false;closeScreen('win',false);updateStatus();if(victoryFX){victoryFX.dispose();victoryFX=null}}
 if(currentResult.won&&!won){
  won=true;
  if(victoryFX)victoryFX.dispose();
  victoryRun=scorekeeper.finish();
  victoryFX=reducedMotion.matches?null:createVictoryFX(THREE,world,pieces,COLORS,vec,currentResult.segments);
  victorySince=performance.now();
  if(!solved.includes(levelIndex)){
   solved.push(levelIndex);
   store('chromatron-reborn-solved-'+currentPackId,JSON.stringify(solved));
   if(currentPackId===demoPackId)store('chromatron-reborn-solved',JSON.stringify(solved));
  }
  const earned=rewardOnce(wallet,currentLevelKey());
  let recorded=false;
  try{recorded=archiveWin(gameStorage(),draftKey(currentPackId,levelIndex),levels[levelIndex],pieces,currentResult)}catch{}
  $('win-replay').hidden=!recorded||!desktopOptics.matches;
  $('win-archive-error').hidden=recorded;
  wallet=earned.wallet;saveWallet();
  winReward=earned.awarded;
  syncVictorySummary();
  updateStatus();syncLevelControls();renderLevelAtlas();
  const completedKey=currentLevelKey();
  winPending=true;
  setTimeout(()=>{
   if(won&&winPending&&currentLevelKey()===completedKey&&!screenVisible('main-menu')){
    openVictory();
   }
  },650);
 }
}
function store(key,value){try{gameStorage().setItem(key,value)}catch{}}
const screenOrder=['main-menu','win','hint-overlay','variant-overlay','help-overlay','settings-overlay','level-menu','shelf-overlay','transfer-overlay','history-overlay','light-overlay','lab-overlay','records-overlay','bench-overlay'];
const screenOpeners=new Map();
const screenVisible=id=>!$(id).classList.contains('hidden');
const activeScreen=()=>screenOrder.findLast(screenVisible);
let sceneBlocked=false;
function syncScreenFocus(){
 const top=activeScreen();
 // Only dialog transitions change this flag. Avoid polling all overlay
 // classes on every frame, including frames behind a paused screen.
 sceneBlocked=!!top&&!['main-menu','win','hint-overlay'].includes(top);
 trackFocus();
 $('play-surface').inert=Boolean(top);
 for(const id of screenOrder)$(id).inert=Boolean(top&&id!==top);
 return top;
}
function showScreen(id,focusId,opener=document.activeElement){
 if(['variant-overlay','history-overlay','light-overlay'].includes(id))$('toast').classList.remove('show');
 stopInspection();
 receiverLabels.release();
 clearControlPreview();
 closePhoneGoal();
 if(!activeScreen()){cancelBoardGesture();finishTrayGesture(null,false);hideOpticTooltip()}
 if(!screenVisible(id)){
  screenOpeners.set(id,opener);
  if(id!=='win'&&id!=='hint-overlay')playCue('panelOpen');
 }
 $(id).classList.remove('hidden');
 syncScreenFocus();
 if(focusId)$(focusId).focus();
}
function closeScreen(id,restore=true){
 invalidateScene();
 if(!screenVisible(id))return;
 if(id==='light-overlay')lightPanel.release();
 if(id==='lab-overlay')lab.release();
 if(id==='bench-overlay')bench.release();
 if(id==='shelf-overlay')shelf.release();
 if(id==='transfer-overlay')progressPanel.release();
 if(id==='history-overlay')historyPanel.release();
 if(restore&&['settings-overlay','help-overlay','variant-overlay','light-overlay','shelf-overlay','history-overlay'].includes(id))playCue('panelClose');
 $(id).classList.add('hidden');
 const opener=screenOpeners.get(id);
 screenOpeners.delete(id);
 const top=syncScreenFocus();
 if(!restore)return;
 if(opener?.isConnected&&opener.getClientRects().length&&!opener.closest('[inert]'))opener.focus();
 else if(!top)$('main-menu-toggle').focus();
 else $(top).querySelector('button:not(:disabled)')?.focus();
}
function keepScreenFocus(event,id){
 const controls=[...$(id).querySelectorAll('button:not(:disabled),select:not(:disabled),input[type=search],input[type=range],input[type=checkbox]:not(:disabled),canvas[tabindex],a[href],details > summary')]
  .filter(el=>el.tabIndex>=0&&el.getClientRects().length);
 if(!controls.length)return;
 const first=controls[0],last=controls.at(-1),active=document.activeElement;
 if(!controls.includes(active)||event.shiftKey&&active===first||!event.shiftKey&&active===last){
  event.preventDefault();(event.shiftKey?last:first).focus();
 }
}
function menuResumeIndex(){
 if(!hasPlayed||!solved.includes(levelIndex)||(!won&&encodePuzzleDraft(levels[levelIndex],pieces,movable)))
  return levelIndex;
 return getLevelAtlas().entries.find(entry=>entry.index>levelIndex&&entry.status==='available')?.index??null;
}
function syncMainMenu(){
 desktopGame?.sync(language);
 const index=menuResumeIndex();
 const label=!hasPlayed?'menuPlay':index===null?'menuReviewCampaign':index===levelIndex?'menuContinue':'menuNextPuzzle';
 $('menu-play-label').textContent=t(language,label);
 if(index===null){
  const {solvedCount,total}=getLevelAtlas();
  $('menu-destination').textContent=t(language,'menuCompletion',{solved:solvedCount,total});
 }else{
  $('menu-destination').textContent=t(language,'menuDestination',{
   level:String(index+1).padStart(3,'0'),title:loc(levels[index].title,language)
  });
 }
}
function playFromMainMenu(){
 const index=menuResumeIndex();
 if(index===null){openLevelAtlas($('menu-play'));return}
 if(index!==levelIndex&&!load(index,{silentIntro:true}))return;
 enterGame();
}
function openMainMenu(){
 if(orbitalPilot){location.assign(location.pathname);return}
 hideLevelIntro();
 syncMainMenu();showScreen('main-menu','menu-play');soundscape.setMenu(true);
}
function enterGame(showArrival=true){
 const opened=screenVisible('main-menu');
 hasPlayed=true;store('chromatron-play-entered','yes');
 closeScreen('main-menu');soundscape.setMenu(false);
 if(opened&&wantsAudio&&!audioEnabled)void applySound(true);
 if(winPending&&won)openVictory();
 else if(opened&&showArrival)showLevelIntro();
}
function updateStatus(){
 const el=$('level-status');
 el.textContent=solved.includes(levelIndex)?t(language,'statusSolved'):skipped.includes(levelIndex)?t(language,'statusSkipped'):'';
 el.classList.toggle('solved',solved.includes(levelIndex));
 $('hint').hidden=won;
 $('review-result').hidden=!won;
}
function getLevelAtlas(){
 return buildLevelAtlas(levels.length,solved,skipped,accessFloor);
}
function syncLevelControls(){
 const atlas=getLevelAtlas();
 $('prev').disabled=levelIndex===0;
 $('next').disabled=levelIndex>=levels.length-1||!atlas.entries[levelIndex+1]?.unlocked;
}
function atlasStage(index,campaign=currentCampaign(),packId=currentPackId){
 const stage=stagePresentation(artForLevel(index,campaign),language);
 const cover=['master','paradox','coupling'].includes(campaign)?`${campaign}-${index+1}.webp`:`${stage.biome}.jpg`;
 stage.image=getCampaignWorld(stage.biome)?`url('${import.meta.env.BASE_URL}art/sectors/${cover}')`:'none';
 return stage;
}
function syncVictorySummary(){
 if(!won)return;
 const stage=atlasStage(levelIndex),number=String(levelIndex+1).padStart(3,'0');
 const {solvedCount,total}=getLevelAtlas();
 const next=levels[levelIndex+1];
 $('win').style.setProperty('--victory-art',stage.image);
 $('win-stage').textContent=t(language,'atlasLevel',{number})+' · '+stage.biomeLabel;
 $('win-level').textContent=loc(levels[levelIndex].title,language);
 $('win-resonators').textContent=currentResult.active+' / '+currentResult.total;
 $('win-progress').textContent=solvedCount+' / '+total;
 $('win-action-label').textContent=t(language,next?'next':'viewCampaign');
 $('win-next').textContent=next?loc(next.title,language):'';
 $('levels-from-win').hidden=!next;
 $('win-reward').textContent=winReward?t(language,'earnedCredits',{amount:winReward}):t(language,'noRewardRepeat');
 const run=$('win-run');
 run.hidden=!victoryRun;
 if(victoryRun){
  const {moves,ms,assisted,ranked,newBest}=victoryRun;
  const status=ranked?(assisted?'runHelp':'runClean'):'runPartial';
  run.textContent=[t(language,'runMoves',{moves}),clockLabel(ms),t(language,status),
   newBest?t(language,'runBest'):''].filter(Boolean).join('   ·   ');
 }
}
function openVictory(){
 if(!won)return;
 // Also announce a win deferred by the main menu, but not a manual review.
 if(winPending){
  const finished=winReward>0&&levels.length>1&&getLevelAtlas().solvedCount===levels.length;
  playCue(finished?'campaignComplete':'complete');
 }
 winPending=false;
 showScreen('win','continue',$('review-result'));
}
function showAtlasStage(biome,title){
 const feature=$('atlas-feature');
 feature.style.setProperty('--atlas-art',biome.image);
 feature.style.setProperty('--level-accent',biome.accent);
 $('atlas-world-name').textContent=biome.biomeLabel;
 $('atlas-world-title').textContent=title;
}
function renderLevelAtlas(){
 if($('level-menu').classList.contains('hidden'))return;
 const campaign=atlasCampaign??currentCampaign();
 const pack=campaignPack(campaign)??levels;
 const packId=pack===levels?currentPackId:campaignProgressId(pack);
 const progress=pack===levels?null:readCampaignProgress(packId);
 const atlas=progress?buildLevelAtlas(pack.length,progress.solved,progress.skipped,progress.access):getLevelAtlas();
 const current=progress?(atlas.entries[progress.resume]?.unlocked?progress.resume:0):levelIndex;
 const stage=index=>atlasStage(index,campaign,packId);
 syncCampaignTabs();
 const grid=$('level-grid');
 const active=document.activeElement;
 const focused=grid.contains(active)?Number(active.dataset.levelIndex):null;
 const tabStop=atlas.entries[focused]?.unlocked?focused:(atlas.entries[current]?.unlocked?current:0);
 $('level-atlas-summary').textContent=t(language,'atlasSummary',{
  done:atlas.solvedCount,total:atlas.total,unlocked:atlas.unlockedCount
 });
 grid.replaceChildren();
 const sectors=/^classic[1-4]$/.test(campaign);
 grid.classList.toggle('sector-grid',sectors);
 const illustrated=campaign==='demo'||campaign==='master'||campaign==='paradox'||campaign==='coupling'||campaign==='archive';
 grid.classList.toggle('demo-grid',illustrated);
 grid.classList.toggle('master-grid',campaign==='master'||campaign==='paradox'||campaign==='coupling');
 showAtlasStage(stage(current),loc(pack[current].title,language));
 const fragment=document.createDocumentFragment();
 let sectorTiles=fragment;
 for(const entry of atlas.entries){
  const name=loc(pack[entry.index].title,language);
  const button=document.createElement('button');
  button.type='button';button.className='level-atlas-card';
  button.dataset.levelIndex=String(entry.index);
  button.dataset.status=entry.status;
  button.disabled=!entry.unlocked;
  button.tabIndex=entry.index===tabStop&&!button.disabled?0:-1;
  if(entry.index===current)button.setAttribute('aria-current','step');
  const number=String(entry.index+1).padStart(3,'0');
  const label=t(language,'atlasLevel',{number});
  const status=t(language,'atlas'+entry.status[0].toUpperCase()+entry.status.slice(1));
  const biome=stage(entry.index);
  if(sectors&&entry.index%25===0){
   const sector=document.createElement('section');sector.className='atlas-sector';
   sector.style.setProperty('--atlas-art',biome.image);
   const heading=document.createElement('h3');heading.textContent=biome.biomeLabel;
   sectorTiles=document.createElement('div');sectorTiles.className='atlas-sector-tiles';
   sector.append(heading,sectorTiles);fragment.append(sector);
  }
  button.dataset.biome=biome.biome;
  button.style.setProperty('--level-accent',biome.accent);
  if(illustrated)button.style.setProperty('--atlas-art',biome.image);
  let hasDraft=false;
  if(entry.unlocked&&entry.status!=='solved'){
   try{hasDraft=Boolean(gameStorage().getItem(draftKey(packId,entry.index)))}catch{}
  }
  if(hasDraft)button.dataset.draft='true';
  const showTitle=entry.unlocked||campaign==='master'||campaign==='paradox'||campaign==='coupling'||campaign==='archive';
  button.setAttribute('aria-label',label+': '+(showTitle?name+' · '+status+
   (hasDraft?' · '+t(language,'atlasInProgress'):''):status));
  button.title=entry.unlocked?name:t(language,'atlasLockedHint');
  const n=document.createElement('span');n.className='level-atlas-card-number';n.textContent=number;
  const title=document.createElement('strong');title.className='level-atlas-card-title';
  title.textContent=campaign==='archive'?archiveStories[entry.index].title[language]:name;
  const caption=document.createElement('span');caption.className='level-atlas-card-status';
  caption.textContent=(entry.index===current?t(language,'atlasNow')+' · ':'')+
   (hasDraft?t(language,'atlasInProgress')+' · ':'')+status;
  button.append(n);
  if(showTitle){
   button.append(title);
   const biomeLabel=document.createElement('span');
   biomeLabel.className='level-atlas-card-biome';
   biomeLabel.textContent=biome.biomeLabel;
   button.appendChild(biomeLabel);
  }
  button.appendChild(caption);
  if(entry.unlocked){
   const preview=()=>showAtlasStage(biome,name);
   button.addEventListener('pointerenter',preview);
   button.addEventListener('focus',preview);
   button.addEventListener('click',()=>playAtlasEntry(campaign,entry.index));
  }
  sectorTiles.appendChild(button);
 }
 grid.append(fragment);
 if(focused!==null)grid.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
}
function revealPhoneAtlasLevels(){
 if(!phonePortrait.matches)return;
 const grid=$('level-grid'),current=grid.querySelector('[aria-current="step"]');
 if(!current)return;
 const nextIndex=Number(current.dataset.levelIndex)+1;
 const next=grid.querySelector(`[data-level-index="${nextIndex}"]:not(:disabled)`);
 const viewport=grid.getBoundingClientRect(),start=current.getBoundingClientRect();
 const nextBottom=next?.getBoundingClientRect().bottom??start.bottom;
 const end=nextBottom-start.top<=viewport.height?nextBottom:start.bottom;
 grid.scrollTop+=(start.top+end-viewport.top-viewport.bottom)/2;
}
function openLevelAtlas(opener=document.activeElement){
 atlasCampaign=currentCampaign();
 showScreen('level-menu','levels-close',opener);
 renderLevelAtlas();
 ($('level-grid').querySelector('[tabindex="0"]')??$('levels-close')).focus({preventScroll:phonePortrait.matches});
 revealPhoneAtlasLevels();
}
function closeLevelAtlas(){
 closeScreen('level-menu');
}
function playAtlasEntry(campaign,index){
 const pack=campaignPack(campaign);
 if(!pack||!pack[index])return false;
 if(pack!==levels)switchCampaign(campaign,index);
 else if((index!==levelIndex||won)&&!load(index))return false;
 const fromMenu=screenVisible('main-menu');
 closeLevelAtlas();
 if(fromMenu)enterGame();
 return levels===pack&&levelIndex===index;
}
const shelf=createPuzzleShelf({
 stats:(entries,entry)=>{
  renderRecords($,gameStorage(),entries,entry,language);
  showScreen('records-overlay','records-close',$('records-open'));
 },
 replay:openSolution,
 $,storage:gameStorage,baseKey:draftKey,stage:atlasStage,initial:initialBoard,
 live:()=>({saved:pieces,result:currentResult}),sound:playCue,
 close:()=>closeScreen('shelf-overlay'),
 launch:(entry,review=false)=>{
  closeScreen('shelf-overlay');
  if(playAtlasEntry(entry.campaign,entry.index)&&review)openVariants();
 }
});
function openShelf(){
 const screen=activeScreen();
 if(orbitalPilot||!desktopOptics.matches||down||trayGesture||
    (screen&&screen!=='main-menu'&&screen!=='level-menu'))return;
 const sources=[];
 for(const button of $('campaign-tabs').querySelectorAll('[data-campaign]')){
  const campaign=button.dataset.campaign,pack=campaignPack(campaign);
  if(!pack)continue;
  const active=pack===levels,packId=active?currentPackId:campaignProgressId(pack);
  const progress=active?{solved,skipped,access:accessFloor}:readCampaignProgress(packId);
  const caption=button.textContent.split('·')[0].trim();
  sources.push({campaign,caption,pack,packId,progress,current:active?levelIndex:null});
 }
 const focused=screen==='level-menu'&&$('level-grid').querySelector('[tabindex="0"]');
 const preferred=focused?{campaign:atlasCampaign,index:Number(focused.dataset.levelIndex)}:null;
 shelf.open(sources,language,preferred);
 // After a canvas click the body cannot take focus back from a search input.
 const opener=document.activeElement===document.body?null:document.activeElement;
 showScreen('shelf-overlay','shelf-search',opener);
}
$('shelf-open').onclick=openShelf;
$('records-close').onclick=()=>closeScreen('records-overlay');
$('records-overlay').onclick=e=>{if(e.target===$('records-overlay'))closeScreen('records-overlay')};
$('shelf-open').hidden=orbitalPilot;
const progressPanel=createProgressPanel({
 $,show:()=>showScreen('transfer-overlay','transfer-export',$('transfer-open')),
 close:()=>closeScreen('transfer-overlay'),getLanguage:()=>language,
 context:()=>{
  const sources=[];
  for(const button of $('campaign-tabs').querySelectorAll('[data-campaign]')){
   const campaign=button.dataset.campaign,pack=campaignPack(campaign);
   if(pack&&campaign!=='imported')sources.push({campaign,pack,packId:campaignProgressId(pack)});
  }
  return {storage:gameStorage(),sources,initial:initialBoard,baseKey:draftKey};
 }
});
$('transfer-open').hidden=debugEnabled||orbitalPilot;
let currentStageEntry='new';
function syncLevelIntroText(){
 const l=levels[levelIndex];if(!l)return;
 $('level-intro-index').textContent=t(language,'atlasIntro',{
  number:String(levelIndex+1).padStart(3,'0'),total:String(levels.length).padStart(3,'0')
 });
 $('level-intro-title').textContent=loc(l.title,language);
 $('level-intro-pack').textContent=t(language,packLabelKey());
 if(activeEnvironment){
  const info=stagePresentation(activeEnvironment,language,currentStageEntry);
  $('level-intro-mode').textContent=t(language,info.statusKey);
  $('level-intro-biome').textContent=info.biomeLabel;
  for(const id of ['level-intro','level-arrival']){
   const element=$(id);
   element.dataset.biome=info.biome;
   element.style.setProperty('--level-accent',info.accent);
  }
 }
}
function hideLevelIntro(){
 $('level-intro').classList.remove('show');
 $('level-arrival').classList.remove('show');
}
function showLevelIntro(){
 playCue('arrival');
 syncLevelIntroText();
 const overlay=$('level-intro');
 const arrival=$('level-arrival');
 hideLevelIntro();
 // Restart all CSS keyframes even on rapid level changes. Neither surface
 // accepts mouse, touch, or keyboard input.
 void overlay.offsetWidth;
 arrival.classList.add('show');
 overlay.classList.add('show');
}

function syncDraftIndicator(){
 const el=$('draft-status');
 let hasDraft=false;
 try{hasDraft=Boolean(gameStorage().getItem(draftKey(currentPackId,levelIndex)))}catch{}
 el.textContent=hasDraft&&!won?t(language,'draftSaved'):'';
}
const considerBest=createBestAttempt();
function persistDraft(){
 if(!pieces.length)return;
 const value=won?null:encodePuzzleDraft(levels[levelIndex],pieces,movable);
 try{
  const key=draftKey(currentPackId,levelIndex);
  if(value)gameStorage().setItem(key,value);
  else gameStorage().removeItem(key);
  if(considerBest(gameStorage(),key,levels[levelIndex],pieces,value,currentResult))variants.mark();
 }catch{}
 syncDraftIndicator();
 if(!$('level-menu').classList.contains('hidden'))renderLevelAtlas();
}
function packLabelKey(){
 if(levels===COUPLED_LEVELS)return 'couplingPack';
 if(levels===PARADOX_LEVELS)return 'paradoxPack';
 if(levels===MASTER_LEVELS)return 'masterPack';
 if(levels===archiveLevels)return 'archivePack';
 return levels[levelIndex]?.sourceGame?'originalPack':currentPackId===demoPackId?'prototype':'classicPack';
}
function currentCampaign(){
 if(levels===COUPLED_LEVELS)return 'coupling';
 if(levels===PARADOX_LEVELS)return 'paradox';
 if(levels===MASTER_LEVELS)return 'master';
 if(levels===archiveLevels)return 'archive';
 for(const [game,pack] of classicLibrary)if(pack===levels)return 'classic'+game;
 return currentPackId===demoPackId?'demo':'imported';
}
let atlasCampaign=null;
function campaignPack(key){
 if(key==='coupling')return COUPLED_LEVELS;
 if(key==='paradox')return PARADOX_LEVELS;
 if(key==='master')return MASTER_LEVELS;
 if(key==='archive')return archiveLevels;
 if(key==='imported')return currentCampaign()==='imported'?levels:null;
 return key==='demo'?demoLevels:/^classic[1-4]$/.test(key)?classicLibrary.get(Number(key.slice(7))):null;
}
function syncCampaignTabs(){
 const campaign=(screenVisible('level-menu')&&atlasCampaign)||currentCampaign();
 const importTip=archiveLevels?'':t(language,classicLibrary.has(1)?'archiveReimport':'archiveImport');
 $('atlas-import').hidden=Boolean(portable);
 $('atlas-import').title=importTip;
 $('import-classic').title=importTip;
 document.querySelector('.level-atlas-note').textContent=t(language,
  portable?.freeSelect&&['classic1','classic2','classic3','classic4','archive','master','paradox','coupling'].includes(campaign)
   ?'atlasFreeSelect':campaign==='classic1'&&!archiveLevels?'archiveReimport':'atlasHelp');
 for(const tab of document.querySelectorAll('.campaign-tab')){
  const key=tab.dataset.campaign;
  if(key==='archive')tab.hidden=!archiveLevels;
  if(key.startsWith('classic'))tab.hidden=!classicLibrary.has(Number(key.slice(7)));
  if(key==='imported')tab.hidden=currentCampaign()!=='imported';
  const active=key===campaign;
  tab.classList.toggle('active',active);
  tab.setAttribute('aria-selected',String(active));
  tab.tabIndex=active?0:-1;
  if(active)$('atlas-content').setAttribute('aria-labelledby',tab.id);
 }
}
function switchCampaign(next,requestedIndex){
 const pack=campaignPack(next);
 if(!pack)return currentCampaign();
 if(levels!==pack)switchLevelPack(pack,requestedIndex);
 campaignPreference=next;
 store('chromatron-start-campaign',next);
 syncCampaignTabs();
 updateLocalizedLevel();
 return currentCampaign();
}
function updateLocalizedLevel(){
 const l=levels[levelIndex];if(!l)return;
 const heading=$('level-title'),title=loc(l.title,language);
 const classic=/^(CHROMATRON [1-4] — \d{2})( · )(.+)$/u.exec(title);
 heading.classList.toggle('classic-number',/^CHROMATRON [1-4] — \d{2}$/u.test(title));
 if(classic){
  // Keep the campaign and level number together. Text nodes preserve the
  // full accessible name, including for the compact inspection heading.
  const code=document.createElement('span'),separator=document.createElement('span');
  code.className='level-code';code.textContent=classic[1];
  separator.className='level-separator';separator.textContent=classic[2];
  heading.replaceChildren(code,separator,classic[3]);
 }else heading.textContent=title;
 $('level-desc').textContent=loc(l.description,language);
 const packLabel=$('level-pack-label');
 packLabel.removeAttribute('data-i18n');
 packLabel.textContent=t(language,packLabelKey());
 $('mission-world').textContent=atlasStage(levelIndex).biomeLabel;
 if(orbitalPilot)$('level-pack-label').textContent=t(language,'orbitalDemo');
 $('prev').setAttribute('aria-label',language==='pl'?'Poprzednia zagadka':'Previous puzzle');
 $('next').setAttribute('aria-label',language==='pl'?'Następna zagadka':'Next puzzle');
 syncVictorySummary();
 updateStatus();renderInventory();
 if(!$('hint-overlay').classList.contains('hidden'))renderHints();
 else if(guidedStage)refreshHintGuide();
 renderAnalyzer();syncCameraLabel();updateCoach();
 syncLevelIntroText();renderLevelAtlas();syncDraftIndicator();syncCampaignTabs();syncMainMenu();syncMenuSettings();
}
function setLanguage(next){
 language=normalizeLanguage(next);
 store('chromatron-reborn-language',language);
 applyLanguage(language);
 syncFullscreenButton();syncBoardFocus();
 $('language').textContent=language.toUpperCase();
 $('menu-language').value=language;
 desktopGame?.syncControls();
 renderer.domElement.setAttribute('aria-label',t(language,'boardKeyboardLabel'));
 updateLocalizedLevel();
 refreshKeyboardCursor();
}
function readCampaignProgress(packId){
 const read=(key,fallback)=>{
  try{return JSON.parse(gameStorage().getItem('chromatron-reborn-'+key+'-'+packId))??fallback}
  catch{return fallback}
 };
 const readList=key=>{
  const value=read(key,[]);
  return Array.isArray(value)?value:[];
 };
 return {solved:readList('solved'),skipped:readList('skipped'),access:portableAccess.get(packId)??read('access',0),resume:read('level',0)};
}
function switchLevelPack(nextLevels,requestedIndex){
 if(!Array.isArray(nextLevels)||!nextLevels.length||nextLevels.length>250)
  throw new Error('Expected 1–250 validated puzzles');
 // Preserve earlier progress separately; a user's privately imported pack
 // must not overwrite achievements from the eight bundled demonstrations.
 store('chromatron-reborn-solved-'+currentPackId,JSON.stringify(solved));
 store('chromatron-reborn-skipped-'+currentPackId,JSON.stringify(skipped));
 levels=nextLevels;currentPackId=campaignProgressId(levels);
 levelIndex=0;
 const progress=readCampaignProgress(currentPackId);
 ({solved,skipped,access:accessFloor}=progress);
 const atlas=getLevelAtlas();
 const resume=requestedIndex??progress.resume;
 load(Number.isInteger(resume)&&atlas.entries[resume]?.unlocked?resume:0);
 return levels.length;
}
function initialBoard(level,previous=[]){
 return level.pieces.map(([type,x,y,rot,color],index)=>{
  const inTray=movable.has(type)&&Boolean(level.startMovablesInTray||level.trayIndices?.includes(index));
  return {id:previous[index]?.id??++nextId,type,x,y,color,rot:level.sourceGame&&inTray?0:rot,sourceGame:level.sourceGame,inTray,...attachment(level,index)};
 });
}
function load(i,{silentIntro=false,allowLocked=false}={}){
 checkpointRun();
 frameLog?.clear();
 if(!Number.isInteger(i))return false;
 const requested=(i%levels.length+levels.length)%levels.length;
 if(!allowLocked&&!getLevelAtlas().entries[requested].unlocked){
  toast(t(language,'atlasLockedHint'));
  return false;
 }
 inspection.release();inspectionPointer=null;
 cancelBoardGesture();finishTrayGesture(null,false);
 if(phoneBoard.matches)resetPhoneFraming();
 else{
  // A new puzzle starts with all its rows in view, even after inspecting a corner.
  desktopViews.clear();
  for(const zoom of [orbitZoom,overheadZoom])zoom.current=zoom.target=defaultZoom;
 }
 guidedStage=0;offeredGuide=null;
 if(victoryFX){victoryFX.dispose();victoryFX=null}
 // ── Level transition animation: fog-in → swap → fog-out ──
 const prevBiome=activeEnvironment?.id;
 levelIndex=requested;
 closePhoneGoal();
 closeReceiver();
 // Changing the shadow or point-light budget invalidates programs across
 // the entire scene. Commit automatic choices only between puzzles.
 if(nextBoardQuality){
  autoLevel=nextBoardQuality;
  nextBoardQuality=null;
  applyGraphicsQuality({entering:true});
  if(desktopGame)launch.beginBoard();
 }
 fpsFrames=fpsMark=0;
 applyLevelEnvironment();
 const newBiome=activeEnvironment?.id;
 if(prevBiome&&prevBiome!==newBiome&&!reducedMotion.matches){
  levelTransition={start:performance.now(),duration:800,
   fogFrom:scene.fog.density,fogPeak:0.035,fogTo:scene.fog.density,
   exposureFrom:cinematic.pass.uniforms.uExposure.value,phase:'in'};
 }

 const l=levels[levelIndex];pieces=initialBoard(l);
 hintBook=createHintBook(l,currentCampaign(),levelIndex);
 hintCache=null;
 receiverLabels.newBoard();
 keyboardCell={x:HALF,y:HALF};
 let restoredDraft=false;
 // Restore a private, validated per-level draft. Invalid or old versions
 // cannot modify the board and are discarded without losing the puzzle.
 try{
  const key=draftKey(currentPackId,levelIndex);
  const raw=gameStorage().getItem(key);
  if(raw){
   const restored=restorePuzzleDraft(l,pieces,raw,movable);
   if(restored){pieces=restored;restoredDraft=true}
   else gameStorage().removeItem(key);
  }
 }catch{}
 selected=null;wheelRotation.reset();placementMode=false;relocation=false;draggedPiece=null;history=[];redoHistory=[];won=false;winPending=false;
 closeScreen('variant-overlay',false);
 closeScreen('light-overlay',false);
 closeScreen('history-overlay',false);
 variants.mark();
 closeScreen('win',false);closeScreen('hint-overlay',false);
 let legacyHints=0;
 if(currentPackId===demoPackId){
  try{legacyHints=clampHints(gameStorage().getItem(progressKey(levelIndex)))}catch{}
 }
 wallet=ensurePreviousHints(wallet,currentLevelKey(),legacyHints);
 hintCount=wallet.unlocked[currentLevelKey()]||0;
 saveWallet();
 $('level-index').textContent=String(levelIndex+1).padStart(3,'0');
 $('total-levels').textContent=String(levels.length).padStart(3,'0');
 syncLevelControls();
 currentStageEntry=stageEntryMode({
  restored:restoredDraft,completed:solved.includes(levelIndex)
 });
 currentResult=null;
 victoryRun=null;
 const statsBase=draftKey(currentPackId,levelIndex);
 let db;
 try{db=gameStorage()}catch{}
 scorekeeper.resume(db,statsBase,restoredDraft?encodePuzzleDraft(l,pieces,movable):null);
 trackFocus();
 update();updateLocalizedLevel();syncUndoButtons();
 store('chromatron-reborn-level-'+currentPackId,String(levelIndex));
 if(currentPackId===demoPackId)store('chromatron-reborn-level',String(levelIndex));
 if(silentIntro||screenVisible('main-menu'))hideLevelIntro();
 else showLevelIntro();
 return true;
}
function rebuildSelectionGuides(){
 selectionGuides.show(selected,currentResult?.segments||[]);
}
function reconcileMirrorReflections(){
 const activeIds=new Set(reflectionCandidates(pieces,selected,graphicsProfile.reflectorCount).map(p=>p.id));
 const waiting=[];
 for(const group of componentGroup.children){
  const piece=group.userData.piece;
  if(!piece||piece.type!=='mirror')continue;
  const head=group.children.find(c=>c.userData.motionHead);
  if(!head)continue;
  const reflector=head.children.find(c=>c.isReflector);
  if(activeIds.has(piece.id)&&!reflector){
   waiting.push(head);
  }else if(!activeIds.has(piece.id)&&reflector){
   mirrorRack.release(head);
  }
 }
 for(const head of waiting)mirrorRack.mount(head,graphicsProfile.reflectionSize);
}
function refreshSelection(){
 // Never reconstruct the optics meshes and their GPU reflection targets just
 // to select or deselect a piece. This was the main source of interaction hitching.
 selectionReticle.setPiece(selected);
 reconcileMirrorReflections();
 rebuildSelectionGuides();renderInventory({selectionOnly:true});updateCoach();syncTransformTools();
 placementPreview.visible=false;
 boardOverlayDirty=true;
 refreshOverheadLayout();
}
function update(changed){
 rebuildBeams();
 if(changed)syncInstruments(changed);
 else rebuildPieces();
 selectionReticle.setPiece(selected);
 rebuildSelectionGuides();renderInventory({selectionOnly:false});renderAnalyzer();updateCoach();syncTransformTools();
 placementPreview.visible=false;
 boardOverlayDirty=true;
 refreshHintGuide();
 persistDraft();
}
function syncEquipmentScroll(){
 const slots=$('equipment-slots');
 if(!slots)return;
 const width=phoneBoard.matches?slots.closest('.equipment-bay').clientWidth:slots.clientWidth;
 // On phones the arrows flank the strip. Compare against the width without
 // arrows so they can disappear again when the remaining cards fit.
 $('equipment-scroll').hidden=!width||slots.scrollWidth<=width+1;
 const end=slots.scrollWidth-slots.clientWidth;
 $('equipment-prev').setAttribute('aria-disabled',String(slots.scrollLeft<=1));
 $('equipment-next').setAttribute('aria-disabled',String(slots.scrollLeft>=end-1));
}
function scrollEquipment(direction){
 const slots=$('equipment-slots');
 const [first,second]=slots.children;
 if(!second)return;
 const step=second.offsetLeft-first.offsetLeft;
 const columns=Math.max(1,Math.floor(slots.clientWidth/step)-1);
 slots.scrollBy({left:direction*columns*step,behavior:reducedMotion.matches?'instant':'smooth'});
}
$('equipment-prev').onclick=()=>scrollEquipment(-1);
$('equipment-next').onclick=()=>scrollEquipment(1);
new ResizeObserver(syncEquipmentScroll).observe($('inventory'));
const desktopOptics=matchMedia('(min-width:961px) and (orientation:landscape)');
const compactTrayLabels={multiFilter:'trayMultiFilter',dualReflector:'trayDualReflector',
 quadBender:'trayQuadBender',spectralSwitch:'traySpectralSwitch',primaryLogicGate:'trayPrimaryLogicGate'};
let trayView=null,trayLayoutPending=false;
function markStockButton(item,candidates){
 const pressed=candidates.includes(selected);
 item.classList.toggle('selected',pressed);
 if(item.getAttribute('aria-pressed')!==String(pressed))item.setAttribute('aria-pressed',String(pressed));
 item.classList.toggle('coach-focus',isMirrorTutorial()&&!selected&&item.dataset.opticType==='mirror');
}
function renderStock(selectionOnly){
 const el=$('inventory'),desktop=desktopOptics.matches;
 if(trayView?.pieces!==pieces||trayView.language!==language||trayView.desktop!==desktop||
    trayView.region!==activeEnvironment?.region){
  const slots=document.createElement('div');
  slots.id='equipment-slots';slots.className='equipment-slots';
  slots.addEventListener('scroll',syncEquipmentScroll,{passive:true});
  el.replaceChildren(slots);
  trayView={pieces,language,desktop,region:activeEnvironment?.region,slots,items:new Map()};
 }else if(selectionOnly){
  // Selection changes neither stock nor its order. Avoid rebuilding the
  // index for every piece and walking layout-dependent child collections.
  for(const {item,candidates} of trayView.items.values()){
   if(candidates.length)markStockButton(item,candidates);
  }
  syncPhoneInstruction();
  return;
 }
 const {slots,items}=trayView;
 // Assign by level order including placed pieces. Taking the last mirror
 // must not change the shortcut for the filter next to it.
 const groups=new Map(),shortcuts=new Map();
 for(const piece of pieces){
  if(!movable.has(piece.type))continue;
  const key=slotKey(piece);
  if(!shortcuts.has(key)&&shortcuts.size<10)shortcuts.set(key,String((shortcuts.size+1)%10));
  if(!piece.inTray)continue;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(piece);
 }
 // Keep buttons and images alive when a piece moves. A button's callbacks
 // always see the current list, even after undo changes the next tray item.
 for(const [key,entry] of items)if(!groups.has(key)){
  entry.candidates.length=0;
  entry.item.remove();
 }
 let position=0;
 for(const [key,stock] of groups){
  const existing=items.get(key);
  if(existing){
   const {item,candidates,count}=existing;
   candidates.splice(0,candidates.length,...stock);
   markStockButton(item,candidates);
   const amount='×'+stock.length;
   if(count.textContent!==amount)count.textContent=amount;
   if(slots.children[position]!==item)slots.insertBefore(item,slots.children[position]??null);
   position++;
   continue;
  }
  const candidates=stock;
  const {type,color}=candidates[0];
  const typeLabel=t(language,'type'+type[0].toUpperCase()+type.slice(1));
  const label=type==='filter'?typeLabel+' · '+colorName(color,language):typeLabel;
  const item=document.createElement('button');
  item.className='inventory-item selectable';
  if(isMirrorTutorial()&&!selected&&type==='mirror')item.classList.add('coach-focus');
  item.type='button';
  item.dataset.opticType=type;
  item.dataset.slot=slotKey(candidates[0]);
  const shortcut=shortcuts.get(item.dataset.slot);
  if(shortcut)item.setAttribute('aria-keyshortcuts',shortcut);
  if(!desktopOptics.matches)item.title=label+' — '+opticDescription(type,language);
  item.setAttribute('aria-description',opticDescription(type,language));
  item.addEventListener('mouseenter',e=>showInventoryMechanics(type,e.clientX,e.clientY));
  item.addEventListener('mouseleave',hideOpticTooltip);
  item.addEventListener('focus',()=>{
   // A desktop pointer click also focuses the hovered slot. Its tooltip
   // is docked with CSS, so it needs neither new content nor a layout read.
   if(desktopOptics.matches){
    return showInventoryMechanics(type);
   }
   const b=item.getBoundingClientRect();
   showInventoryMechanics(type,b.left,b.top+b.height/2);
  });
  item.addEventListener('blur',hideOpticTooltip);
  item.setAttribute('aria-label',label);
  if(selected?.inTray&&candidates.includes(selected))item.classList.add('selected');
  item.addEventListener('click',()=>selectFromTray(nextTrayPiece(candidates,type)));
  item.setAttribute('aria-pressed',String(selected?.inTray&&candidates.includes(selected)||false));
  item.addEventListener('contextmenu',e=>e.preventDefault());
  item.addEventListener('auxclick',e=>{
   if(e.button!==2||e.pointerType==='touch')return;
   const part=candidates.includes(selected)?selected:nextTrayPiece(candidates,type);
   if(!part?.inTray)return;
   if(part!==selected)selectFromTray(part);
   rotate(mousePrefs.right);
  });
  item.addEventListener('pointerdown',e=>{
   if(e.isPrimary&&e.button===0)trayGesture={id:e.pointerId,x:e.clientX,y:e.clientY,
    piece:nextTrayPiece(candidates,type),active:false};
  });
  const icon=document.createElement('span');icon.className='component-icon';
  const portrait=document.createElement('img');
  portrait.src=opticModels.portraitPath(type,color,activeEnvironment?.region);
  portrait.alt='';portrait.draggable=false;icon.append(portrait);
  const name=document.createElement('span');
  name.className='equipment-name';
  name.textContent=compactTrayLabels[type]?t(language,compactTrayLabels[type]):label;
  const count=document.createElement('strong');
  count.textContent='×'+candidates.length;
  item.append(icon,name,count);
  items.set(key,{item,candidates,count});
  slots.insertBefore(item,slots.children[position++]??null);
 }
 syncPhoneInstruction();
 if(trayView.size!==groups.size){
  trayView.size=groups.size;
  el.closest('.game-dock').style.setProperty('--stock-types',groups.size);
  if(!trayLayoutPending){
   trayLayoutPending=true;
   requestAnimationFrame(()=>{trayLayoutPending=false;syncEquipmentScroll()});
  }
 }
}
function renderInventory(update){
 renderStock(update?.selectionOnly);
 // Selection and placement also update the workbench, which syncs cues
 // once the controls have their final visibility.
 if(!update)hintControls.sync(selected,relocation,language);
 const details=$('optic-info');
 const note=$('phone-optic-note');
 const selectedId=String(selected?.id??'');
 if(note.dataset.piece!==selectedId){note.dataset.piece=selectedId;note.setAttribute('aria-expanded','false')}
 details.classList.toggle('hidden',!selected);
 if(selected){
  const heading=t(language,'type'+selected.type[0].toUpperCase()+selected.type.slice(1));
  note.textContent=selected.type==='filter'?heading+' · '+colorName(selected.color,language):heading;
  note.setAttribute('aria-label',t(language,'phoneOpticInfo',{name:note.textContent}));
  details.textContent=heading+' — '+opticDescription(selected.type,language)+
   (opticExample(selected.type,language)?' '+opticExample(selected.type,language):'');
  if(selected.coupling){
   const {letter,peer}=selected.coupling;
   note.textContent=t(language,'linkedMirror')+' '+letter;
   details.textContent=note.textContent+' — '+t(language,'linkedPeer')+' ('+cellAddress(pieces[peer])+').';
  }
 }
 $('return-tray').disabled=!(selected&&!selected.coupling&&!selected.inTray&&movable.has(selected.type));
}
let inspectedReceiver=null;
function closeReceiver(restoreFocus=false){
 if(inspectedReceiver!==null){
  boardOverlayDirty=true;
  receiverPath.show(null);
 }
 inspectedReceiver=null;
 $('receiver-card').hidden=true;
 $('receiver-toggle').setAttribute('aria-expanded','false');
 if(restoreFocus){
  const button=$('receiver-toggle');
  (button.closest('details:not([open])')?.querySelector('summary')??button).focus();
 }
}
$('receiver-card').addEventListener('click',invalidateScene);
function refreshReceiver(){
 if(inspectedReceiver===null)return;
 const part=pieces.find(piece=>piece.id===inspectedReceiver);
 if(!part){closeReceiver();return}
 $('receiver-name').textContent=t(language,'spectralTarget')+' · '+cellAddress(part);
 const targets=receiverOrder(pieces,currentResult);
 $('receiver-nav').hidden=targets.length<2;
 $('receiver-index').textContent=(targets.indexOf(part)+1)+' / '+targets.length;
 const {required,received,correct,missing,unexpected}=compareSpectrum(part.color,currentResult?.received.get(part.id));
 for(const [id,mask] of [['receiver-required',required],['receiver-actual',received]]){
  $(id).textContent=mask?colorName(mask,language):t(language,'analysisNoLight');
  $(id).style.setProperty('--signal',mask?COLORS[mask]:'#516075');
 }
 const diagnosis=$('receiver-diagnosis');
 const differences=[];
 if(missing)differences.push(t(language,'receiverMissing',{channels:channels(missing).join(' + ')}));
 if(unexpected)differences.push(t(language,'receiverExtra',{channels:channels(unexpected).join(' + ')}));
 const message=correct?t(language,'receiverMatched'):differences.join(' · ');
 if(diagnosis.textContent!==message)diagnosis.textContent=message;
 diagnosis.classList.toggle('matched',correct);
 $('receiver-card').classList.toggle('matched',correct);
 receiverPath.show(part,pieces,currentResult,language);
}
function inspectReceiver(part){
 if(!part)return;
 hideLevelIntro();
 boardOverlayDirty=true;
 // Pick the spare margin once on open. Do not move the navigation
 // buttons under the pointer while cycling through receivers.
 if(inspectedReceiver===null){
  const rightFramed=projectSymbol(HALF,HALF).x>innerWidth*.54;
  const nearRight=projectSymbol(part.x,part.y,.8).x>innerWidth*.75;
  $('receiver-card').classList.toggle('left-margin',!selected&&(rightFramed||nearRight));
 }
 inspectedReceiver=part.id;playCue('inspect',null,1,part);
 $('toast').classList.remove('show');
 hideOpticTooltip();
 $('receiver-card').hidden=false;
 $('receiver-toggle').setAttribute('aria-expanded','true');
 refreshReceiver();
 if(phoneBoard.matches)refreshOverheadLayout(part);
 else revealReceiver(part);
}
function syncAnalyzer(){
 $('analysis-panel').classList.toggle('hidden',!analysisActive);
 $('analysis-toggle').setAttribute('aria-pressed',String(analysisActive));
 $('analysis-panel').setAttribute('aria-label',t(language,'analysisHeading'));
}
function toggleAnalyzer(){
 analysisActive=!analysisActive;store('chromatron-reborn-analysis',analysisActive?'on':'off');
 renderAnalyzer();
}
function renderAnalyzer(){
 refreshReceiver();
 syncAnalyzer();
 if(!analysisActive||!currentResult)return;
 const data=inspectLight(pieces,currentResult),targetRoot=$('analysis-targets'),blocked=$('analysis-collisions');
 $('analysis-sources').textContent=String(data.lasers);
 $('analysis-segments').textContent=String(data.segments);
 targetRoot.replaceChildren();blocked.replaceChildren();
 for(const target of data.targets){
  const tile=document.createElement('article');tile.className='analysis-target';
  const header=document.createElement('div');header.className='analysis-target-header';
  const title=document.createElement('strong');title.textContent=cellAddress(target);
  const status=document.createElement('span');status.className='analysis-target-state'+(target.correct?' ok':'');
  status.textContent=t(language,target.correct?'analysisCorrect':target.received?'analysisWrong':'analysisNoLight');
  header.append(title,status);tile.appendChild(header);
  for(const [label,mask] of [[t(language,'analysisNeed'),target.required],[t(language,'analysisReceived'),target.received]]){
   const line=document.createElement('div');line.className='analysis-target-detail';
   const caption=document.createElement('span');caption.textContent=label;
   const value=document.createElement('span');
   const dot=document.createElement('span');dot.className='color-swatch';dot.style.background=COLORS[mask];
   const color=document.createElement('span');color.textContent=colorName(mask,language)+(mask?' ['+channels(mask).join('+')+']':'');
   value.append(dot,color);line.append(caption,value);tile.appendChild(line);
  }
  targetRoot.appendChild(tile);
 }
 if(!data.collisions.length){const empty=document.createElement('p');empty.textContent=t(language,'analysisNone');blocked.append(empty)}
 for(const hit of data.collisions.slice(0,12)){
  const line=document.createElement('div');line.className='analysis-collision';
  const type='type'+hit.type[0].toUpperCase()+hit.type.slice(1);
  line.textContent=t(language,type)+' · '+cellAddress(hit)+' · '+colorName(hit.color,language);
  blocked.append(line);
 }
 const warning=$('analysis-warning');warning.classList.toggle('hidden',!data.unsupported.length&&!data.truncated);
 warning.textContent=t(language,'analysisWarning');
}
function isMirrorTutorial(){
 return !orbitalPilot&&levels===demoLevels&&levelIndex===0&&!coachDismissed;
}
function updateCoach(){
 const coach=$('coach');
 const show=isMirrorTutorial()&&!currentResult?.won;
 coach.classList.toggle('hidden',!show);
 if(!show)return;
 const mirror=pieces.find(piece=>piece.type==='mirror');
 const touch=phoneBoard.matches;
 const step=mirror?.inTray?Number(selected===mirror):touch&&relocation?1:2;
 const target=levels[levelIndex].hintFocus;
 let label=['coachChoose','coachPlace','coachRotate'][step];
 if(touch&&step===2){
  if(!selected)label='coachSelectPlaced';
  else if(mirror&&target&&(mirror.x!==target.x||mirror.y!==target.y))label='coachReposition';
 }
 coach.dataset.step=label;
 $('coach-number').innerHTML=String(step+1).padStart(2,'0')+' <span>/ 03</span>';
 $('coach-title').textContent=t(language,label);
 $('coach-detail').textContent=t(language,label+(touch?'TouchDetail':'Detail'));
 $('coach').setAttribute('aria-label',t(language,label));
}
// A drag suppresses the hover tooltip. Keep its prediction in the workbench
// and rebuild the text only when the tile, forecast or interaction changes.
let captionTile,captionForecast,captionLanguage;
const placementPrompt=document.createElement('span');
placementPrompt.id='placement-prompt';
$('transform-caption').after(placementPrompt);
function updatePlacementCaption(cell,forecast){
 const reading=cell&&!phoneBoard.matches;
 if(reading&&cell===captionTile&&forecast===captionForecast&&language===captionLanguage)return;
 captionTile=reading?cell:null;
 captionForecast=forecast;
 captionLanguage=language;
 const caption=$('transform-caption');
 const text=reading?cellAddress(cell)+' · '+(cell.swap?t(language,cell.source.inTray?'exchangeTray':'exchangeBoard'):
  cell.occupied?t(language,'tipOccupied'):
  previewLabel(forecast,language)||t(language,'boardEmpty')):
  selected?.coupling?t(language,'linkedMirror')+' '+selected.coupling.letter+' · '+t(language,'oppositeTurn'):
  t(language,relocation?'relocateCaption':placementMode?'placementCaption':'selectedCaption');
 if(caption.textContent!==text)caption.textContent=text;
 const status=reading?(cell.swap?'swap':cell.occupied?'blocked':'free'):'';
 if(caption.dataset.destination!==status)caption.dataset.destination=status;
 // Keep the destination and forecast in the workbench, clear of the board.
 let prompt='';
 if(reading&&cell.partner){
  const p=cell.partner;
  const name=t(language,'type'+p.type[0].toUpperCase()+p.type.slice(1))+
   (p.type==='filter'?' · '+colorName(p.color,language):'');
  prompt=cell.swap?name+' → '+(cell.source.inTray?t(language,'historyTray'):cellAddress(cell.source))+
   '\n'+exchangeForecast(forecast):t(language,'exchangeOffer',{name});
 }else if(reading&&desktopOptics.matches&&!cell.occupied){
  const piece=draggedPiece??selected;
  prompt=isPortal(piece)?portalLabel(portalExits(pieces,piece,cell,forecast?.portalSegments),language):
   !draggedPiece?t(language,relocation?'tipRelocate':'tipPlace'):'';
 }
 if(placementPrompt.textContent!==prompt)placementPrompt.textContent=prompt;
}
function syncTransformTools(){
 anglePicker.close();
 clearControlPreview();
 const tools=$('transform-tools');
 tools.classList.toggle('hidden',!selected);
 tools.classList.toggle('portal-tools',isPortal(selected));
 $('relocate').hidden=!selected||selected.inTray||!!selected.coupling;
 $('relocate').setAttribute('aria-pressed',String(relocation));
 if(selected){
  updatePlacementCaption(null);
  $('rotation-angle').textContent=String(selected.rot*45).padStart(3,'0')+'°';
 }
 const showGuides=Boolean(selected && !selected.inTray && ['mirror','bender','splitter'].includes(selected.type));
 $('beam-guide-legend').classList.toggle('hidden',!showGuides);
 $('guide-incoming').textContent=t(language,'guideIncoming');
 $('guide-outgoing').textContent=t(language,'guideOutgoing');
 hintControls.sync(selected,relocation,language);
 refreshKeyboardCursor();
}
function clearSelection(){wheelRotation.reset();selected=null;placementMode=false;relocation=false;draggedPiece=null;refreshSelection()}
function selectFromTray(p){
 if(!p?.inTray||!movable.has(p.type))return;
 selected=p;placementMode=true;relocation=false;wheelRotation.reset();closeFocusDrawers();refreshSelection();playCue('select',p.type)
}
function snapshot(){return captureFrame(pieces,currentResult)}
function syncUndoButtons(){
 $('undo').disabled=history.length===0;
 $('redo').disabled=redoHistory.length===0;
}
function saveHistory(){
 scorekeeper.move();
 history.push(snapshot());if(history.length>100)history.shift();redoHistory=[];syncUndoButtons();
}
function restoreHistory(source,destination,cue,steps=1){
 if(!source.length)return;
 const next=takeSteps(source,destination,snapshot(),steps);
 if(!next)return;
 scorekeeper.move(source!==history&&source!==redoHistory);
 wheelRotation.reset();
 const previous=selected&&{...selected};
 // Keep references held by pick meshes and wall instances. History stores
 // snapshots, so editing the live pieces cannot mutate the undo stack.
 let changed;
 if(next.length===pieces.length&&next.every((p,i)=>p.id===pieces[i].id)){
  changed=[];
  next.forEach((state,i)=>{
   const p=pieces[i];
   if(p.x!==state.x||p.y!==state.y||p.rot!==state.rot||p.inTray!==state.inTray){
    Object.assign(p,state);
    changed.push(p);
   }
  });
 }else pieces=next;
 selected=pieces.find(p=>p.id===previous?.id)||null;
 placementMode=Boolean(selected?.inTray);
 relocation=false;
 const restoredPosition=previous&&selected&&!selected.inTray&&(previous.inTray||previous.x!==selected.x||previous.y!==selected.y);
 // Undo a nudge with the cursor still on its instrument. Preserve a cursor
 // the player has independently moved to inspect a different cell.
 if(restoredPosition&&desktopOptics.matches&&keyboardCursor.visible&&
    (previous.inTray||(keyboardCell.x===previous.x&&keyboardCell.y===previous.y)))
  keyboardCell={x:selected.x,y:selected.y};
 update(changed);
 if(restoredPosition&&!keyboardCursor.visible)revealBoardCell(selected);
 if(restoredPosition&&phoneBoard.matches&&cameraTop&&inspectedReceiver===null&&!guidedFocus)
  refreshOverheadLayout(selected);
 syncUndoButtons();playCue(cue);
}
function undo(){restoreHistory(history,redoHistory,'undo')}
function redo(){restoreHistory(redoHistory,history,'redo')}
function select(p){
 if(p.type==='target'){inspectReceiver(p);return}
 closeReceiver();
 if(!movable.has(p.type)){toast(t(language,'selectLocked'));return}
 // Clicking the same optic again is intentionally inert: rotation is explicit.
 if(selected===p && !placementMode&&!relocation)return;
 selected=p;placementMode=Boolean(p.inTray);relocation=false;wheelRotation.reset();refreshSelection();playCue('select',p.type)
}
function animateRotationTo(piece,previousRotation,dir){
 picker.invalidate();
 const group=componentGroup.children.find(g=>g.userData.piece?.id===piece.id);
 const head=group?.children.find(c=>c.userData.motionHead);
 if(!head)return;
 const footprint=group.children.find(c=>c.userData.motionFootprint);
 const active=opticTweens.find(a=>a.kind==='rotate'&&a.object===head);
 const currentAngle=head.rotation.y;
 // Work in an UNWRAPPED angle space. Repeated wheel steps always continue
 // in the requested direction, even past 360° or while another tween runs.
 const priorTarget=active?.to??currentAngle+shortestAngle(currentAngle,-previousRotation*Math.PI/4);
 const newTarget=priorTarget-dir*Math.PI/4;
 for(let i=opticTweens.length-1;i>=0;i--)
  if(opticTweens[i].kind==='rotate'&&opticTweens[i].object===head)opticTweens.splice(i,1);
 if(reducedMotion.matches){
  head.rotation.y=newTarget;if(footprint)footprint.rotation.y=newTarget;
  group.updateWorldMatrix(true,true);
  opticDepth.touch(group);
  opticDepth.request();
  return;
 }
 // Longer bursts are eased in one continuous motion, without destroying the
 // mirror mesh, allocating GPU reflector targets or restarting from a snapped angle.
 const degrees=Math.abs(newTarget-currentAngle)/(Math.PI/4);
 queueMotion({object:head,footprint,kind:'rotate',from:currentAngle,
  to:newTarget,start:performance.now(),duration:Math.min(490,155+degrees*68)});
}
function syncTargetGlow(){
 let retinted=false;
 for(const group of componentGroup.children){
  const piece=group.userData.piece;
  if(piece?.type!=='target'||group.userData.receiverSignal===undefined)continue;
  const incident=currentResult?.received.get(piece.id)||0;
  const active=incident===piece.color;
  if(group.userData.receiverSignal!==incident){
   opticDepth.touch(group);
   opticModels.tint(group,new THREE.Color(COLORS[piece.color]),active,piece.type,incident);
   group.userData.receiverSignal=incident;
   retinted=true;
  }
 }
 if(retinted&&fixedOptics){
  fixedOptics.arrange();
  deckMembership++;
 }
}
function rotate(dir){
 if(!selected)return toast(t(language,'selectFirst'));
 if(!Number.isInteger(dir)||dir===0||desktopOptics.matches&&isPortal(selected))return;
 const previousRotation=selected.rot;
 saveHistory();
 selected.rot=(selected.rot+dir+8)%8;
 if(selected.coupling){
  const peer=pieces[selected.coupling.peer],previous=peer.rot;
  peer.rot=otherAngle(selected,selected.rot);
  animateRotationTo(peer,previous,-dir);
 }
 if(selected.inTray){
  // Preview the new angle immediately without rebuilding board meshes.
  refreshTurnPreview();
  syncTransformTools();
  persistDraft();
  playCue('turn',selected.type,dir);
  return;
 }
 animateRotationTo(selected,previousRotation,dir);
 // Only recompute *light*, not the entire lab and mirror hardware.
 // The shader ribbons follow logical physics immediately while the visual
 // optic smoothly settles into its next 45-degree detent.
 rebuildBeams();
 refreshTurnPreview();
 syncTargetGlow();
 rebuildSelectionGuides();
 renderAnalyzer();updateCoach();syncTransformTools();
 refreshHintGuide();
 persistDraft();
 playCue('turn',selected.type,dir);
}
function move(x,y,reposition=false,rotation=selected?.rot,exchange=false){
 if(!selected||selected.coupling)return false;
 wheelRotation.reset();
 // An existing optic moves through a drag or the explicit move action.
 if(!selected.inTray&&!reposition)return false;
 if(exchange){
  // Recheck the release tile. Hover predictions can be stale after a
  // camera gesture or a last-moment key release.
  const partner=cellOccupant({x,y});
  const positions=exchangePositions(selected,partner);
  if(positions){
   saveHistory();
   Object.assign(selected,positions[0]);
   Object.assign(partner,positions[1]);
   placementMode=false;relocation=false;draggedPiece=null;
   update([selected,partner]);
   playCue('move',selected.type);
   return true;
  }
 }
 if(!isFreeCell(pieces,selected,x,y)){toast(t(language,'cellOccupied'));return false}
 if(!selected.inTray&&selected.x===x&&selected.y===y)return false;
 const cue=selected.inTray?'place':'move',type=selected.type;
 saveHistory();selected.x=x;selected.y=y;selected.rot=rotation;selected.inTray=false;
 placementMode=false;relocation=false;draggedPiece=null;update([selected]);playCue(cue,type);
 return true;
}
function returnToTray(){
 if(!selected||selected.coupling||selected.inTray||!movable.has(selected.type))return;
 wheelRotation.reset();
 const {type,x,y}=selected;
 const returned=selected;
 saveHistory();selected.inTray=true;placementMode=false;relocation=false;selected=null;update([returned]);playCue('stow',type,1,{x,y});
}
let toastTimeout;
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),2600)}
function playCue(event,type,dir,point=type?selected:null){
 const at=point&&!point.inTray?vec(point.x,point.y):undefined;
 soundscape.effect(event,type,dir,at);
}

let cameraTween=null,cameraTop=phoneBoard.matches,overheadBlend=Number(cameraTop),overheadFrame=null;
let phoneOrbitFrame=null;
const phonePan={x:0,z:0};
let manualCamera=false;
let boardOverlayDirty=true;
const symbolPoint=new THREE.Vector3();
function projectSymbol(x,y,height=0){
 symbolPoint.set((x-HALF)*T,height,(y-HALF)*T).project(camera);
 return {x:(symbolPoint.x+1)*innerWidth/2,y:(1-symbolPoint.y)*innerHeight/2};
}
const pairMarkers=createPairMarkers($('pair-markers'),projectSymbol);
const boardSymbols=createBoardSymbols($('board-symbols'),projectSymbol);
const receiverLabels=createReceiverLabels({
 button:$('toggle-labels'),layer:$('receiver-labels'),desktop:desktopOptics,
 inGame:()=>!activeScreen(),refresh:()=>{boardOverlayDirty=true},jump:jumpToStop
});
const drawPhoneOverview=createPhoneOverview($('phone-overview'),GRID,COLORS,(x,z)=>{
 phonePan.x=x*T;phonePan.z=z*T;updateCamera();
});
function phoneMapSpan(){
 const tile=overheadFrame.size*defaultZoom/(GRID*overheadZoom.current);
 return {across:overheadFrame.width/tile,down:overheadFrame.height/tile};
}
function includePhoneMapCell(piece,{across,down}){
 const x=(piece.x-HALF)*T,z=(piece.y-HALF)*T;
 // Leave the neighbouring cells visible around a guided destination. The
 // camera still clamps to the actual edge for targets on the outer row.
 const span=piece===guidedFocus||piece.id===inspectedReceiver?3:1;
 const roomX=Math.max(0,(across-span)*T/2),roomZ=Math.max(0,(down-span)*T/2);
 phonePan.x=THREE.MathUtils.clamp(phonePan.x,x-roomX,x+roomX);
 phonePan.z=THREE.MathUtils.clamp(phonePan.z,z-roomZ,z+roomZ);
}
function syncBoardOverlay(){
 if(!boardOverlayDirty)return;
 boardOverlayDirty=false;
 const marked=inspectedReceiver!==null?pieces.find(piece=>piece.id===inspectedReceiver):selected;
 pairMarkers(pieces,marked);
 boardSymbols.update(showBoardSymbols&&overheadBlend===1,pieces,marked);
 receiverLabels.update(pieces,currentResult,projectSymbol);
 if(phoneBoard.matches&&cameraTop&&overheadFrame&&overheadZoom.current<defaultZoom-.1){
  const {across,down}=phoneMapSpan();
  drawPhoneOverview(pieces,currentResult?.segments??[],GRID/2+phonePan.x/T,GRID/2+phonePan.z/T,across,down);
 }
}
let orbitAngles={yaw,pitch};
if(cameraTop){yaw=0;pitch=Math.PI/2}
const activeZoom=()=>cameraTop?overheadZoom:orbitZoom;
function resetPhoneFraming(){
 desktopViews.top.clear();
 phonePan.x=phonePan.z=0;
 overheadZoom.current=overheadZoom.target=defaultZoom;
 syncPhoneZoomLabel();
}
function syncPhoneZoomLabel(){
 const button=$('phone-magnify');
 const enlarged=cameraTop&&overheadZoom.target<defaultZoom-.1;
 $('app').classList.toggle('phone-working',phoneBoard.matches&&enlarged);
 button.setAttribute('aria-pressed',String(enlarged));
 button.lastElementChild.textContent=t(language,enlarged?'phoneFit':'phoneEnlarge');
 syncPhoneInstruction();
}
function syncPhoneInstruction(){
 if(!phoneBoard.matches)return;
 const placing=selected&&(placementMode||relocation);
 const enlarged=cameraTop&&overheadZoom.target<defaultZoom-.1;
 const hasStock=$('equipment-slots')?.childElementCount;
 const copy=selected&&!placing?'':t(language,placing?'phonePlace':enlarged?'phonePan':hasStock?'phonePick':'phoneBoard');
 if($('phone-instruction').textContent!==copy)$('phone-instruction').textContent=copy;
}
function syncCameraLabel(){
 $('app').classList.toggle('board-overhead',cameraTop);
 $('camera-preset').setAttribute('aria-pressed',String(cameraTop));
 $('camera-preset-label').textContent=t(language,cameraTop?'analysisCameraIso':'analysisCameraTop');
 $('phone-camera-map').setAttribute('aria-pressed',String(cameraTop));
 $('phone-camera-orbit').setAttribute('aria-pressed',String(!cameraTop));
 syncPhoneZoomLabel();
}
const overheadObstacles=[...document.querySelectorAll('.optic-workbench,#analysis-panel,#coach,#receiver-toggle,#receiver-card')];
const overheadHeader=document.querySelector('.header'),overheadMission=document.querySelector('.mission');
const overheadDock=document.querySelector('.game-dock');
function measureBoardFrame(){
 if(!cameraTop&&!phoneBoard.matches)return;
 const portrait=innerHeight>innerWidth;
 const headerEnd=overheadHeader.getBoundingClientRect().bottom;
 const top=(portrait?Math.max(headerEnd,overheadMission.getBoundingClientRect().bottom):headerEnd)+8;
 let bottom=overheadDock.getBoundingClientRect().top-8;
 const center=innerWidth/2;
 const rail=phoneLandscape.matches?overheadMission.getBoundingClientRect().right+8:10;
 let halfWidth=center-rail;
 for(const element of overheadObstacles){
  if(overheadHeader.contains(element)||(element.id==='receiver-card'&&!phoneBoard.matches))continue;
  const bounds=element.getBoundingClientRect();
  if(!bounds.height||getComputedStyle(element).visibility==='hidden')continue;
  if(bounds.left<=center&&bounds.right>=center)bottom=Math.min(bottom,bounds.top-8);
  else halfWidth=Math.min(halfWidth,Math.max(bounds.left-center,center-bounds.right)-8);
 }
 const height=Math.max(32,bottom-top);
 const offset=innerHeight/2-top-height/2;
 if(!cameraTop){
  phoneOrbitFrame={halfWidth:Math.max(16,halfWidth),halfHeight:height/2,offset};
  return;
 }
 const size=Math.max(32,Math.min(height,halfWidth*2));
 const focus=inspectedReceiver!==null?pieces.find(piece=>piece.id===inspectedReceiver):selected&&!selected.inTray?selected:null;
 const guide=inspectedReceiver===null?guidedFocus:null;
 const previousSpan=phoneBoard.matches&&overheadFrame&&(focus||guide)&&overheadZoom.current<defaultZoom-.1?phoneMapSpan():null;
 if(phoneBoard.matches&&overheadFrame&&overheadZoom.target<defaultZoom-.1){
  // Keep the physical touch target stable when selection tools occupy a row.
  const target=Math.min(defaultZoom,overheadZoom.target*size/overheadFrame.size);
  overheadZoom.current=overheadZoom.target=target;
  syncPhoneZoomLabel();
 }
 const width=phoneLandscape.matches?Math.max(32,halfWidth*2):innerWidth;
 if(phoneBoard.matches){
  $('app').style.setProperty('--phone-map-top',Math.ceil(top)+'px');
  $('app').style.setProperty('--phone-map-bottom',Math.ceil(innerHeight-bottom)+'px');
  $('app').style.setProperty('--phone-map-side',Math.floor((innerWidth-width)/2)+'px');
 }
 overheadFrame={size,width,height,distance:GRID*T*innerHeight/(2*size*Math.tan(camera.fov*Math.PI/360)),offset};
 if(previousSpan){
  const span=phoneMapSpan();
  if(span.down<previousSpan.down||span.across<previousSpan.across){
   // Preserve the visible selection and then the guide destination when the
   // workbench opens. Already hidden cells stay out of the player's way.
   const visible=[focus,guide].filter(cell=>cell&&
    Math.abs((cell.x-HALF)*T-phonePan.x)<(previousSpan.across+1)*T/2&&
    Math.abs((cell.y-HALF)*T-phonePan.z)<(previousSpan.down+1)*T/2);
   for(const cell of visible)includePhoneMapCell(cell,span);
  }
 }
}
function toggleCameraPreset(manual=true){
 stopInspection();
 if(manual)manualCamera=true;
 if(!cameraTop&&!cameraTween)orbitAngles={yaw,pitch};
 cameraTop=!cameraTop;
 syncCameraLabel();
 if(cameraTop)resetPhoneFraming();
 else phonePan.x=phonePan.z=0;
 measureBoardFrame();
 const nextYaw=cameraTop?0:orbitAngles.yaw,nextPitch=cameraTop?Math.PI/2:orbitAngles.pitch;
 const endBlend=cameraTop?1:0;
 if(reducedMotion.matches||phoneBoard.matches){
  cameraTween=null;yaw=nextYaw;pitch=nextPitch;overheadBlend=endBlend;updateCamera();
 }else cameraTween={yaw0:yaw,pitch0:pitch,yaw1:nextYaw,pitch1:nextPitch,
  blend0:overheadBlend,blend1:endBlend,time:performance.now()};
}
const framePoint=new THREE.Vector3();
let safeTop=0,safeBottom=0;
function updateCamera(previousZoom){
 const viewportWidth=innerWidth;
 // Frame the selected level immediately. Scenery streams in behind the playable
 // board and must never move a tile out from under a press or an active drag.
 const pilot=Boolean(activeEnvironment);
 const mobile=compactBoard.matches;
 const closeup=pilot&&!mobile?(desktopGame?1:Math.max(0,Math.min(1,(viewportWidth-1040)/300,(innerHeight-575)/160))):0;
 $('app').classList.toggle('stage-closeup',closeup>.4);
 $('app').classList.toggle('inspecting-board',inspection.active||!phoneBoard.matches&&activeZoom().current<defaultZoom-.1);
 // Portrait mode: fit a 15×15 board into the usable central viewport.
 const pilotMargin=pilot?2.13*(390/viewportWidth)*(innerHeight/844):1;
 const portraitScale=mobile?Math.max(1.55,720/Math.max(380,viewportWidth),pilotMargin):Math.max(1,pilotMargin);
 // With both HUD drawers folded away the board can occupy more of the viewport.
 const focusScale=boardFocus&&!mobile?(innerHeight<650 ? .93 : .86):1;
 const kepler=isKepler();
 const phoneFrame=phoneBoard.matches&&!cameraTop?phoneOrbitFrame:null;
 const portraitOrbit=phoneFrame&&phonePortrait.matches?activeEnvironment?.portraitOrbit:null;
 const landscapeOrbit=mobile?null:activeEnvironment?.landscapeOrbit;
 // Taper the elevation offset towards both limits so touch orbit keeps its range.
 const orbitPitch=portraitOrbit
  ?pitch+portraitOrbit.pitchOffset*Math.max(0,Math.min((pitch-.35)/.51,(1.49-pitch)/.63))
  :pitch;
 const framing=pilot?Math.min(1,Math.max(0,(1.49-orbitPitch)/.63)):0;
 const framingWeight=landscapeOrbit?.focus
  ?(1-overheadBlend)*Math.max(0,Math.cos(yaw-defaultYaw))*THREE.MathUtils.clamp((orbitZoom.current-22)/(defaultZoom-22),0,1):0;
 const lift=(landscapeOrbit?.pitchOffset??0)*framingWeight*Math.max(0,Math.min((pitch-.35)/.51,(1.49-pitch)/.63));
 const viewPitch=Math.max(.27,orbitPitch+lift-(mobile?.22:activeEnvironment?.id==='shipyard'?.32:.25)*framing-.08*closeup*framing);
 const galleryYaw=(landscapeOrbit?.yawOffset??0)*(1-overheadBlend);
 const viewYaw=yaw+(portraitOrbit?.yawOffset??0)+galleryYaw+.23*framing*(1-closeup)+(kepler?.24*(1-overheadBlend):0);
 const orbitDistance=phoneFrame?fitPhoneOrbit(phoneFrame,{yaw:viewYaw,pitch:viewPitch,halfBoard:GRID*T/2,
  objectHeight:1.10,fov:camera.fov,viewportHeight:innerHeight})*orbitZoom.current/defaultZoom:
  orbitZoom.current*portraitScale*focusScale*(pilot&&!mobile?.94-.19*closeup:1)*(kepler&&!mobile?.94:1)*(landscapeOrbit?.distanceScale??1);
 const overheadDistance=overheadFrame?overheadFrame.distance*overheadZoom.current/defaultZoom:orbitDistance;
 const cameraDistance=THREE.MathUtils.lerp(orbitDistance,overheadDistance,overheadBlend);
 const mapSpan=phoneBoard.matches&&cameraTop&&overheadFrame?phoneMapSpan():null;
 const panLimitX=mapSpan?Math.max(0,(GRID-mapSpan.across)*T/2):0;
 const panLimitZ=mapSpan?Math.max(0,(GRID-mapSpan.down)*T/2):0;
 phonePan.x=THREE.MathUtils.clamp(phonePan.x,-panLimitX,panLimitX);
 phonePan.z=THREE.MathUtils.clamp(phonePan.z,-panLimitZ,panLimitZ);
 cameraTarget.x=phonePan.x;cameraTarget.z=phonePan.z;
 cameraTarget.y=(pilot&&!phoneFrame?(mobile?1.15:-.65):0)*(1-overheadBlend);
 if(framingWeight){
  const [x,y,z]=landscapeOrbit.focus;
  cameraTarget.x+=x*framingWeight;
  cameraTarget.y+=y*framingWeight;
  cameraTarget.z+=z*framingWeight;
 }
 camera.up.set(0,overheadBlend===1?0:1,overheadBlend===1?-1:0);
 camera.position.set(Math.sin(viewYaw)*Math.cos(viewPitch)*cameraDistance,Math.sin(viewPitch)*cameraDistance,Math.cos(viewYaw)*Math.cos(viewPitch)*cameraDistance);
 camera.position.x+=cameraTarget.x;camera.position.z+=cameraTarget.z;
 if(framingWeight)camera.position.y+=landscapeOrbit.focus[1]*framingWeight;
 camera.lookAt(cameraTarget);
 camera.updateMatrixWorld();
 const portraitOffset=pilot&&viewportWidth<innerHeight?Math.min(88,Math.max(0,(innerHeight-600)*.35)):0;
 const orbitOffset=phoneFrame?.offset??(mobile?portraitOffset:innerHeight<470?42:30+innerHeight*(kepler?.045:.075)*closeup);
 let offset=THREE.MathUtils.lerp(orbitOffset,overheadFrame?.offset??orbitOffset,overheadBlend);
 if(desktopGame){
  let zoom=1;
  if(!mobile&&overheadBlend<1&&safeBottom>safeTop){
   const fit=fitOrbit(camera,framePoint,GRID*T/2,innerWidth,innerHeight,safeTop,safeBottom,
    orbitDistance*(defaultZoom/orbitZoom.current-1)*(1-overheadBlend));
   zoom=THREE.MathUtils.lerp(fit.zoom,1,overheadBlend);
   offset=THREE.MathUtils.lerp(fit.offset,overheadFrame?.offset??fit.offset,overheadBlend);
  }
  zoom*=celebrationZoom;
  if(zoom!==camera.zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
 }
 inspection.project(camera,innerWidth,innerHeight,offset);
 if(!phoneBoard.matches){
  const orbit=desktopViews.orbit,top=desktopViews.top;
  if(previousZoom!==undefined&&!cameraTween)activeView().zoom(previousZoom,activeZoom().current,boardPoint);
  const x=THREE.MathUtils.lerp(orbit.x,top.x,overheadBlend);
  const z=THREE.MathUtils.lerp(orbit.z,top.z,overheadBlend);
  if(x||z){
   camera.position.x+=x;camera.position.z+=z;
   cameraTarget.x+=x;cameraTarget.z+=z;
   camera.updateMatrixWorld();
  }
 }
 clearForeground(camera,phoneBoard.matches?defaultZoom:THREE.MathUtils.lerp(orbitZoom.current,defaultZoom,overheadBlend),defaultZoom,GRID*T/2);
 const overhead=overheadBlend===1;
 setOverheadGrid(overhead,renderer.getPixelRatio(),pilot?activeEnvironment.fog:undefined);
 projectionChanged=true;
 readoutAnchor=null;
 boardOverlayDirty=true;
}
function refreshOverheadLayout(reveal){
 if(compactBoard.matches){
  const height=document.querySelector('.optic-workbench').getBoundingClientRect().height;
  $('app').style.setProperty('--workbench-height',height+'px');
  if(phoneBoard.matches)$('app').style.setProperty('--phone-dock-height',overheadDock.offsetHeight+'px');
 }
 // Selecting a piece can open controls under a drag. Keep its projected
 // start position stable until the gesture ends.
 if((!cameraTop&&!phoneBoard.matches)||down||touchPinch||trayGesture?.active)return;
 measureBoardFrame();
 if(reveal&&phoneBoard.matches&&cameraTop&&overheadZoom.current<defaultZoom-.1)includePhoneMapCell(reveal,phoneMapSpan());
 updateCamera();
}
const overheadObserver=new ResizeObserver(()=>refreshOverheadLayout());
for(const element of [overheadHeader,overheadMission,overheadDock,...overheadObstacles])overheadObserver.observe(element);
function syncBoardFocus(){
 const enabled=boardFocus&&!compactBoard.matches;
 const app=$('app'),btn=$('board-focus');
 app.classList.toggle('board-focus',enabled);
 btn.setAttribute('aria-pressed',String(enabled));
 btn.title=t(language,enabled?'focusExit':'focusEnter');
 btn.setAttribute('aria-label',btn.title);
 for(const [pane,handle,key] of [
  ['.mission','mission-drawer','missionDrawer'],
  ['.tool-panel','tool-drawer','toolDrawer']
 ]){
  const panel=app.querySelector(pane),button=$(handle);
  if(!enabled)panel.classList.remove('drawer-open');
  button.setAttribute('aria-expanded',String(enabled&&panel.classList.contains('drawer-open')));
  button.setAttribute('aria-label',t(language,key));
  button.title=t(language,key);
 }
}
function closeFocusDrawers(){
 if(!boardFocus)return;
 $('app').querySelector('.mission').classList.remove('drawer-open');
 $('app').querySelector('.tool-panel').classList.remove('drawer-open');
 syncBoardFocus();
}
function toggleBoardFocus(){
 if(compactBoard.matches)return;
 boardFocus=!boardFocus;
 store('chromatron-board-focus',boardFocus?'yes':'no');
 closeFocusDrawers();
 syncBoardFocus();
 updateCamera();
}
function toggleBoardDrawer(selector){
 const panel=$('app').querySelector(selector);
 if(!boardFocus||compactBoard.matches)return;
 const wasOpen=panel.classList.contains('drawer-open');
 $('app').querySelector('.mission').classList.remove('drawer-open');
 $('app').querySelector('.tool-panel').classList.remove('drawer-open');
 if(!wasOpen)panel.classList.add('drawer-open');
 syncBoardFocus();
}
function syncFullscreenButton(){
 const full=desktopGame?.fullscreen??Boolean(document.fullscreenElement);
 const btn=$('fullscreen');
 btn.setAttribute('aria-pressed',String(full));
 btn.title=t(language,full?'fullscreenExit':'fullscreenEnter');
 btn.setAttribute('aria-label',btn.title);
}
async function toggleFullscreen(){
 try{
  if(desktopGame)await desktopGame.toggle();
  else if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{
  toast(t(language,'fullscreenUnavailable'));
 }
 syncFullscreenButton();
}
document.addEventListener('fullscreenchange',()=>{
 syncFullscreenButton();
 syncMenuSettings();
 resize();
});
let canvasWidth=0,canvasHeight=0,resizePending=false;
renderer.domElement.style.width=renderer.domElement.style.height='100%';
function bufferSize(profile){
 return renderSize(profile,video.resolution,devicePixelRatio,Math.max(1,innerWidth),Math.max(1,innerHeight),renderer.capabilities.maxTextureSize);
}
function resize(){
 resizePending=false;
 const w=innerWidth,h=innerHeight;
 if(!w||!h)return;
 const {width,height,output}=bufferSize(graphicsProfile);
 if(canvasWidth!==w||canvasHeight!==h||renderer.getPixelRatio()!==output){
  inspection.release();
  renderer.setDrawingBufferSize(w,h,output);
  canvasWidth=w;canvasHeight=h;
 }
 if(composer.renderTarget1.width!==width||composer.renderTarget1.height!==height)composer.setSize(width,height);
 fxaaPass.uniforms.resolution.value.set(1/width,1/height);
 syncBoardFocus();
 if(desktopGame){
  safeTop=Math.max(h*.064,overheadHeader.getBoundingClientRect().bottom,52)+6;
  safeBottom=h-Math.max(h*.09,overheadDock.getBoundingClientRect().height,78)-Math.max(18,h*.025);
 }
 measureBoardFrame();updateCamera();
 invalidateScene();
}
function sceneryQuality(){
 return graphicsMode==='ultra'?'cinematic':graphicsMode==='auto'?autoLevel:graphicsMode;
}
function applyGraphicsQuality({entering=false}={}){
 pendingVideo=false;
 graphicsProfile=videoProfile(graphicsMode,autoLevel,video);
 opticModels.setPrecision(graphicsProfile.models);
 opticShadows.setPrecision(graphicsProfile.models);
 abutments.setPrecision(graphicsProfile.models);
 collectorField.setPrecision(graphicsProfile.models);
 deckReflection.setQuality(graphicsProfile.deck);
 syncSceneShadows();
 cinematic.setQuality(sceneryQuality());
 cinematic.pass.enabled=graphicsProfile.post;
 relief.setQuality(graphicsProfile.post?(graphicsMode==='auto'?autoLevel:graphicsMode):'performance',composer.renderTarget2);
 bloomPass.strength=graphicsProfile.bloomStrength*.48;
 bloomPass.enabled=graphicsProfile.bloom;
 fxaaPass.enabled=graphicsProfile.antialias==='fxaa';
 smaaPass.enabled=graphicsProfile.antialias==='smaa';
 resize();
 if(!entering&&pieces.length){
  // Performance presets limit both the expensive mirror reflections AND
  // the number of real point lights along the laser's route.
  rebuildBeams();
  rebuildPieces();
 }
 $('graphics-quality').value=graphicsMode;
}
window.addEventListener('resize',()=>{
 if(!desktopGame)return resize();
 // Keep the last complete frame under dialogs. Resize GPU targets only
 // once, at the beginning of the next frame that can actually paint.
 resizePending=true;
 desktopGame.video.refresh();
});
resize();
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function setPointerRay(clientX,clientY){
 mouse.set(clientX/innerWidth*2-1,-clientY/innerHeight*2+1);
 ray.setFromCamera(mouse,camera);
}
function boardPoint(clientX,clientY){
 setPointerRay(clientX,clientY);
 return ray.ray.intersectPlane(plane,new THREE.Vector3());
}
function cellAt(clientX,clientY,offset){
 const point=boardPoint(clientX,clientY);
 if(!point)return null;
 if(offset)point.sub(offset);
 const x=Math.round(point.x/T+HALF),y=Math.round(point.z/T+HALF);
 return x>=0&&x<GRID&&y>=0&&y<GRID?{x,y}:null;
}
function cellOccupant(cell){
 return cell&&pieces.find(p=>!p.inTray&&p.x===cell.x&&p.y===cell.y);
}
function laserLine(source){
 if(!source.color)return t(language,'analysisNoLight');
 const next=firstInBeam(source,pieces,GRID);
 if(!next)return language==='pl'?'Wiązka biegnie do bariery':'Beam runs to the barrier';
 const name=t(language,'type'+next.type[0].toUpperCase()+next.type.slice(1));
 return (language==='pl'?'Na drodze wiązki · ':'First in path · ')+name+' ('+cellAddress(next)+')';
}
function frontPiece(){
 return picker.pick(ray,hitObjects,opticTweens.length>0);
}
function hit(clientX,clientY){
 const cell=cellAt(clientX,clientY);
 // The overhead view is a precise tile map even if an optic's model overhangs.
 if(overheadBlend===1){const part=cellOccupant(cell);return part?{piece:part}:cell}
 // A tall head can cover a neighbouring cell from this camera angle. Resolve
 // the foremost visible surface first, including instanced barrier panels.
 const piece=frontPiece();
 if(piece)return {piece};
 // The full tile is still an easy target in the gaps around a small optic.
 const occupant=cellOccupant(cell);
 return occupant?{piece:occupant}:cell;
}
function nearbyTouchPiece(clientX,clientY){
 // Sample visible surfaces within a few CSS pixels of a missed tap. The
 // closer ring wins, but two different instruments in that ring are ambiguous.
 for(const radius of [4,8]){
  let candidate=null;
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   setPointerRay(clientX+radius*Math.cos(angle),clientY+radius*Math.sin(angle));
   const piece=frontPiece();
   if(!piece)continue;
   if(candidate&&piece!==candidate)return null;
   candidate=piece;
  }
  if(candidate)return candidate;
 }
 return null;
}
const placementLayer=new THREE.Group();
world.add(placementLayer);
const placementGuide=createPlacementGuide(THREE,placementLayer,GRID,T);
const portals=createPortalGuide(THREE,placementLayer,GRID,T);
let pointedPortal=null;
const previewMove=createMovePreview();
const showProjectedPath=createForecastRibbons(placementLayer,vec,COLORS);
const showReceiverBadges=createReceiverBadges(placementLayer,vec,T);
let placementForecast=null,keyboardForecast=null,guideForecast=null,previewCell=null;
const activeForecast=()=>controlForecast??(placementPreview.visible?placementForecast:
 keyboardCursor.visible&&placingByCell()?keyboardForecast:guideForecast);
const placementPreview=new THREE.Group(),keyboardPreview=new THREE.Group();
keyboardPreview.visible=false;
world.add(keyboardPreview);
placementPreview.visible=false;
world.add(placementPreview);
let keyboardTarget=null;
const placementTarget=()=>placementPreview.visible?previewCell:keyboardCursor.visible?keyboardTarget:null;
let previewModel=null,previewPiece=null;
// Both inputs borrow the same catalogue model. Only the pointer preview
// is reprojected from client coordinates while zooming.
function previewInstrument(piece,cell=previewCell,holder=placementPreview){
 if(previewPiece!==piece||!previewModel){
  previewModel?.removeFromParent();
  previewPiece=piece;
  previewModel=opticModels.cloneOptic(piece.type,pieceColor(piece),{deck:activeEnvironment?.region??activeEnvironment?.deck});
  if(previewModel)previewModel.position.y=0;
 }
 if(previewModel){
  if(previewModel.parent!==holder)holder.add(previewModel);
  previewModel.rotation.y=-piece.rot*Math.PI/4;
  // Leave the actual instrument visible on blocked cells and at the pickup point.
  previewModel.visible=!cell.occupied&&(piece.inTray||piece.x!==cell.x||piece.y!==cell.y);
 }
}

const placingByCell=()=>Boolean(selected&&(selected.inTray?placementMode:relocation));
let exchangeHeld=false;
const exchangeRequested=e=>desktopOptics.matches&&e.pointerType!=='touch'&&
 !!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
function dropCell(e,piece,offset){
 // In orbit view the lens can project into the next tile. Only an explicit
 // exchange targets a visible instrument. Regular moves still use the deck.
 if(e===previewCell?exchangeHeld:exchangeRequested(e)){
  const other=hit(e.clientX,e.clientY)?.piece;
  if(other&&other!==piece)return other;
 }
 return cellAt(e.clientX,e.clientY,offset);
}
function placeAt(cell,event,reposition=false){
 return move(cell.x,cell.y,reposition,selected?.rot,exchangeRequested(event));
}
function destination(piece,cell,shift){
 const other=cellOccupant(cell);
 const partner=desktopOptics.matches&&canExchange(piece,other)?other:null;
 return {x:cell.x,y:cell.y,occupied:!!other&&other!==piece,source:piece,partner,swap:!!partner&&shift};
}
function forecastAt(cell){
 if(cell.occupied&&!cell.swap)return null;
 const {source,x,y}=cell;
 return previewMove(pieces,currentResult,source,x,y,source.rot,cell.swap?cell.partner:null);
}
function exchangeForecast(forecast){
 if(!forecast)return t(language,'analysisWarning');
 return previewLabel(forecast,language)||t(language,forecast.path?'pathPreview':'pathUnchanged');
}
function updatePlacementPreview(e){
 const piece=draggedPiece??(placingByCell()?selected:null);
 if(!piece){placementPreview.visible=false;return}
 const dest=dropCell(e,piece,draggedPiece?down?.offset:null);
 if(!dest){placementPreview.visible=false;return}
 const {x,y}=dest;
 const shift=e===previewCell?exchangeHeld:exchangeRequested(e);
 const next=destination(piece,dest,shift);
 // Sub-tile motion changes the pointer anchor for the next zoom,
 // but leaves the projected placement and active laser path intact.
 if(placementPreview.visible&&previewPiece===piece&&previewCell.x===x&&previewCell.y===y&&
    previewCell.occupied===next.occupied&&previewCell.partner===next.partner&&previewCell.swap===next.swap){
  previewCell.clientX=e.clientX;previewCell.clientY=e.clientY;
 }else previewCell={...next,clientX:e.clientX,clientY:e.clientY};
 placementForecast=forecastAt(previewCell);
 placementPreview.position.copy(vec(x,y,.075));
 previewInstrument(piece);
 placementPreview.visible=true;
}
// Reproject the last pointer after a zoom, resize or view change, before
// drawing the forecast. Keyboard focus stays attached to its logical tile.
function refreshPointerProjection(){
 if(!projectionChanged)return;
 if(keyboardCursor.visible)revealBoardCell(keyboardCell);
 projectionChanged=false;
 if(!placementPreview.visible)return;
 const pointer=previewCell;
 updatePlacementPreview(pointer);
 if(!down&&!trayGesture&&!$('optic-tooltip').classList.contains('hidden'))showOpticTooltip(pointer);
}
function refreshTurnPreview(){
 if(!placementPreview.visible||previewPiece!==selected)return;
 updatePlacementPreview(previewCell);
 if(!down&&!$('optic-tooltip').classList.contains('hidden'))showOpticTooltip(previewCell);
}
const readoutObstacles=[...overheadObstacles,...document.querySelectorAll('.mission-copy,.mission-progress,#toggle-labels')];
function hideOpticTooltip(){readoutAnchor=null;pointedPortal=null;$('optic-tooltip').classList.add('hidden')}
function positionOpticTooltip(x,y,inventory=false,part=null){
 const tooltip=$('optic-tooltip');
 readoutAnchor=null;
 tooltip.classList.toggle('portal-info',Boolean(pointedPortal));
 tooltip.classList.toggle('inventory-info',inventory);
 if(pointedPortal||inventory){tooltip.style.left='';tooltip.style.top='';return}
 tooltip.style.left='0px';tooltip.style.top='0px';
 const b=tooltip.getBoundingClientRect();
 const width=Math.min(innerWidth-18,b.width||320);
 const height=Math.min(innerHeight-18,b.height||140);
 if(part&&desktopOptics.matches){
  const top=overheadHeader.getBoundingClientRect().bottom+8;
  const bottom=overheadDock.getBoundingClientRect().top-8;
  const hud=readoutObstacles.map(el=>el.getBoundingClientRect());
  const layout=positionReadout({part,pieces,segments:currentResult?.segments??[],project:projectSymbol,
   hud,frame:{left:9,right:innerWidth-9,top,bottom},width,height});
  tooltip.style.left=layout.left+'px';
  tooltip.style.top=layout.top+'px';
  readoutAnchor={part,result:currentResult,language};
  return;
 }
 const nextX=x>innerWidth*.62?x-width-12:x+15;
 tooltip.style.left=Math.max(9,Math.min(innerWidth-width-9,nextX))+'px';
 tooltip.style.top=Math.max(9,Math.min(innerHeight-height-9,y+9))+'px';
}
function showInventoryMechanics(type,x,y){
 pointedPortal=null;
 const name=t(language,'type'+type[0].toUpperCase()+type.slice(1));
 const message=name+'\n'+opticDescription(type,language)+
  (opticExample(type,language)?'\n'+opticExample(type,language):'');
 const tip=$('optic-tooltip');
 // Blurring a different button can hide the tip between hover and focus.
 // Restore its visibility without replacing the live region's text node.
 if(tip.textContent!==message)tip.textContent=message;
 if(tip.dataset.optic!==type)tip.dataset.optic=type;
 tip.classList.remove('hidden','blocked');
 positionOpticTooltip(x,y,desktopOptics.matches);
}
function showOpticTooltip(e,hovered){
 const tooltip=$('optic-tooltip');
 if(desktopOptics.matches&&placingByCell()){hideOpticTooltip();return}
 let message='',blocked=false;
 pointedPortal=desktopOptics.matches&&!placingByCell()&&isPortal(hovered?.piece)?hovered.piece:null;
 if(placingByCell()){
  const cell=cellAt(e.clientX,e.clientY);
  if(cell){
   blocked=!isFreeCell(pieces,selected,cell.x,cell.y);
   message=t(language,blocked?'tipOccupied':relocation?'tipRelocate':'tipPlace');
   const label=!blocked&&placementPreview.visible&&previewLabel(placementForecast,language);
   if(label)message+='\n'+label;
  }
 }else if(hovered?.piece){
  const p=hovered.piece;
  if(readoutAnchor?.part===p&&readoutAnchor.result===currentResult&&readoutAnchor.language===language)return;
  const key='type'+p.type[0].toUpperCase()+p.type.slice(1);
  // Keep the full manual in the equipment tray. The board label reports
  // the state of this particular device rather than covering the light path.
  message=t(language,key)+' · '+cellAddress(p);
  if(p.type==='target'){
   const {required,received,correct}=compareSpectrum(p.color,currentResult?.received.get(p.id));
   const colour=mask=>mask?colorName(mask,language):t(language,'analysisNoLight');
   message+='\n'+(correct?'✓ '+t(language,'receiverMatched')+' · '+colour(required):
    t(language,'spectralNeed')+' '+colour(required)+' · '+t(language,'spectralReceived')+' '+colour(received));
  }else{
   if(p.type==='filter'||p.type==='laser')message+=' · '+colorName(p.color,language);
   if(p.type==='laser')message+='\n'+laserLine(p);
   const reading=desktopOptics.matches&&instrumentReading(p,currentResult,language);
   if(reading)message+='\n'+reading;
   if(pointedPortal)message+='\n'+portalLabel(portalExits(pieces,p,p,currentResult?.segments),language);
   message+='\n'+t(language,movable.has(p.type)?'tipSelect':'tipFixed');
  }
 }
 tooltip.classList.toggle('hidden',!message);
 tooltip.classList.toggle('blocked',blocked);
 if(message){
  if(tooltip.textContent!==message)tooltip.textContent=message;
  positionOpticTooltip(e.clientX,e.clientY,false,hovered?.piece);
 }else readoutAnchor=null;
}
let down=null,touchPinch=null;
const boardTouches=new Map();
function touchSpan(){
 const [a,b]=boardTouches.values();
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
function beginTouchPinch(){
 resetBoardPointer();
 const [a,b]=boardTouches.values();
 touchPinch={span:touchSpan(),zoom:activeZoom().target,
  anchor:phoneBoard.matches&&cameraTop?boardPoint((a.x+b.x)/2,(a.y+b.y)/2):null};
}
function endBoardTouch(e){
 if(!boardTouches.delete(e.pointerId)||!touchPinch)return false;
 // After a pinch, suppress the remaining finger until it also lifts.
 if(boardTouches.size===0)touchPinch=null;
 else if(boardTouches.size>=2)beginTouchPinch();
 if(!touchPinch&&phoneBoard.matches)refreshOverheadLayout();
 return true;
}
function setBoardZoom(value,pointer){
 stopInspection();
 const zoom=activeZoom();
 const phoneMap=cameraTop&&phoneBoard.matches;
 const minZoom=phoneMap?Math.min(14,defaultZoom*(overheadFrame?.size??innerWidth)/(GRID*48)):22;
 zoom.target=THREE.MathUtils.clamp(value,minZoom,phoneMap?defaultZoom:60);
 if(!phoneBoard.matches){
  const point=pointer&&boardPoint(pointer.clientX,pointer.clientY);
  activeView().focus(point,pointer?.clientX,pointer?.clientY);
 }
 if(phoneMap||reducedMotion.matches){
  const previous=zoom.current;
  zoom.current=zoom.target;
  updateCamera(previous);
 }
 if(phoneMap)syncPhoneZoomLabel();
}
function panToAnchor(anchor,x,y){
 const point=boardPoint(x,y);
 if(!point||!anchor)return;
 phonePan.x+=anchor.x-point.x;phonePan.z+=anchor.z-point.z;
 updateCamera();
}
// The board handles touch through pointer events. Prevent a synthesized
// click from landing on controls that open under the finger after selection.
renderer.domElement.addEventListener('touchstart',e=>{
 if(phoneBoard.matches&&e.cancelable)e.preventDefault();
},{passive:false});
renderer.domElement.addEventListener('pointerdown',e=>{
 if(cameraTween)return;
 clearControlPreview();
 setKeyboardCursor(false);
 const touch=e.pointerType==='touch';
 if(touch){
  boardTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  renderer.domElement.setPointerCapture(e.pointerId);
  if(boardTouches.size>=2){beginTouchPinch();return}
 }
 // Tapping the board closes open focus drawers without swallowing the click.
 if(!e.isPrimary||down)return;
 if(boardFocus)closeFocusDrawers();
 hideOpticTooltip();setHoverGlow(null);
 if(e.button===1&&!touch&&!phoneBoard.matches){
  e.preventDefault();
  const zoom=activeZoom();
  if(zoom.current>=defaultZoom)return;
  zoom.target=zoom.current;
  placementPreview.visible=false;
  down={id:e.pointerId,mode:'pan',anchor:boardPoint(e.clientX,e.clientY)};
  renderer.domElement.setPointerCapture(e.pointerId);
  renderer.domElement.style.cursor='grabbing';
  return;
 }
 if(e.button!==0&&e.button!==2)return;
 // Placement always uses the board's world-space cell, not a raycast mesh:
 // raised optics and glass can otherwise steal a click on an empty tile.
 const placing=e.button===0&&placingByCell();
 const commitOnRelease=placing&&(touch||relocation);
 if(placing&&!commitOnRelease){
  const trayCell=dropCell(e,selected);
  if(trayCell){placeAt(trayCell,e);return}
 }
 const origin=commitOnRelease?null:hit(e.clientX,e.clientY);
 const draggingCandidate=e.button===0&&origin?.piece&&!origin.piece.coupling&&movable.has(origin.piece.type);
 const offset=draggingCandidate?boardPoint(e.clientX,e.clientY)?.sub(vec(origin.piece.x,origin.piece.y,0)):null;
 down={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,button:e.button,moved:false,offset,
       mode:commitOnRelease?'place-cell':draggingCandidate?'piece':'orbit',origin,
       slidePlacement:touch&&commitOnRelease&&phoneBoard.matches&&!cameraTop,
       panAnchor:touch&&cameraTop&&phoneBoard.matches?boardPoint(e.clientX,e.clientY):null};
 if(draggingCandidate&&!touch)select(origin.piece);
 if(commitOnRelease)updatePlacementPreview(e);
 if(!touch)renderer.domElement.setPointerCapture(e.pointerId);
});
// One outline follows the candidate. Catalog materials are shared between
// copies of an instrument, so highlighting their material would mark its peers.
const hoverOutline=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
 [[-.46,-.46],[.46,-.46],[.46,.46],[-.46,.46]].map(([x,z])=>new THREE.Vector3(x*T,0,z*T))),
 new THREE.LineBasicMaterial({color:0xffdd95,toneMapped:false,depthTest:false}));
hoverOutline.visible=false;hoverOutline.renderOrder=17;world.add(hoverOutline);
const keyboardCursor=new THREE.LineLoop(hoverOutline.geometry,
 new THREE.LineBasicMaterial({color:0xffc65d,toneMapped:false,depthTest:false}));
keyboardCursor.visible=false;keyboardCursor.renderOrder=19;world.add(keyboardCursor);
let keyboardCell={x:HALF,y:HALF};
function setKeyboardCursor(visible){
 invalidateScene();
 if(visible){placementPreview.visible=false;hideOpticTooltip();setHoverGlow(null)}
 keyboardCursor.visible=visible;
 $('board-keyboard').classList.toggle('active',visible);
 refreshKeyboardCursor();
}
function keyboardOccupant(){
 return cellOccupant(keyboardCell);
}
function refreshKeyboardCursor(){
 keyboardPreview.visible=false;
 if(!keyboardCursor.visible)return;
 const {x,y}=keyboardCell;
 keyboardCursor.position.copy(vec(x,y,.062));
 const part=keyboardOccupant();
 let content=part?t(language,'type'+part.type[0].toUpperCase()+part.type.slice(1)):t(language,'boardEmpty');
 if(part&&['laser','target','filter'].includes(part.type))content+=' · '+colorName(part.color,language);
 if(part?.type==='laser'&&!placingByCell())content+=' · '+laserLine(part);
 const action=placingByCell()?(relocation?'boardMoving':'boardCarrying'):null;
 if(part&&!action&&desktopOptics.matches){
  const reading=instrumentReading(part,currentResult,language);
  if(reading)content+=' · '+reading;
 }
 const onSelection=desktopOptics.matches&&part&&part===selected&&!action&&!isPortal(part);
 if(onSelection)content+=' · '+part.rot*45+'°';
 keyboardTarget=action?destination(selected,keyboardCell,exchangeHeld):null;
 if(desktopOptics.matches&&keyboardTarget&&!keyboardTarget.occupied){
  keyboardPreview.position.copy(vec(x,y,.075));
  previewInstrument(selected,keyboardTarget,keyboardPreview);
  keyboardPreview.visible=true;
 }
 keyboardForecast=action?forecastAt(keyboardTarget):null;
 const gate=action?selected:part;
 const portalFocus=desktopOptics.matches&&isPortal(gate);
 const help=keyboardTarget?.partner?t(language,'exchangeKeys'):portalFocus?(language==='pl'?'Strzałki zmieniają pole. Enter zatwierdza. Miętowe strzałki wskazują kierunek światła, fioletowe kreski pozostałe połączenia.':
  'Use arrows to move and Enter to confirm. Mint arrows show light flow. Violet dashes mark other connections.'):t(language,onSelection?'boardSelectionHelp':'boardKeyboardHelp');
 if($('board-keyboard-help').textContent!==help)$('board-keyboard-help').textContent=help;
 const status=[t(language,'boardCell',{x,y,content}),action&&t(language,action),
  portalFocus&&!keyboardTarget?.occupied&&portalLabel(portalExits(pieces,gate,keyboardCell,action?keyboardForecast?.portalSegments:currentResult?.segments),language),
  keyboardTarget?.swap?[t(language,selected.inTray?'exchangeTray':'exchangeBoard'),exchangeForecast(keyboardForecast)].join(' · '):
   keyboardTarget?.occupied?t(language,'cellOccupied'):previewLabel(keyboardForecast,language)].filter(Boolean).join(' · ');
 if($('board-cell-status').textContent!==status)$('board-cell-status').textContent=status;
 revealBoardCell(keyboardCell);
}
function frameReceiverLeg(){
 if(!inspection.active||down||trayGesture||cameraTween)return false;
 const leg=receiverPath.currentLeg();
 if(!leg)return false;
 const card=$('receiver-card').getBoundingClientRect();
 const pad=Math.max(10,innerHeight*.019);
 const onLeft=card.width>0&&card.left+card.width/2<innerWidth/2;
 const rect={left:(onLeft?card.right:0)+pad,right:(card.width&&!onLeft?card.left:innerWidth)-pad,
  top:Math.max(overheadHeader.getBoundingClientRect().bottom,
   $('level-title').getBoundingClientRect().bottom)+pad,
  bottom:overheadDock.getBoundingClientRect().top-pad};
 // Include the entire 3D silhouette, even at the near edge in perspective.
 const bounds=[];
 const twin=receiverPath.linked();
 for(const p of [leg.source,leg.target,receiverPath.partner(),twin?.source,twin?.target]){
  if(!p)continue;
  for(const dx of [-.53,.53])for(const dy of [-.53,.53])for(const h of [0,1.58])
   bounds.push(projectSymbol(p.x+dx,p.y+dy,h));
 }
 if(!inspection.frame(bounds,rect,innerWidth))return false;
 updateCamera();
 invalidateScene();
 return true;
}
function revealReceiver(point){
 if(!frameReceiverLeg()&&point)revealBoardCell(point);
}
function revealBoardCell({x,y}){
 if(!desktopOptics.matches||cameraTween||down||trayGesture||(!inspection.active&&activeZoom().current>=defaultZoom-.1))return;
 const foot=projectSymbol(x,y);
 const destination=revealDestination(foot,projectSymbol(x,y,1.52),innerWidth,
  overheadHeader.getBoundingClientRect().bottom,overheadDock.getBoundingClientRect().top);
 if(!destination)return;
 if(inspection.active){
  inspection.move(destination.x-foot.x,destination.y-foot.y);
  updateCamera();
  return;
 }
 // Use the same plane intersection as middle-button panning. This works
 // for each biome's oblique composition and the separate overhead view.
 activeView().drag(vec(x,y,0),boardPoint(destination.x,destination.y));
 updateCamera();
}
function focusKeyboardBoard(){
 if(!keyboardCursor.visible&&selected&&!selected.inTray)keyboardCell={x:selected.x,y:selected.y};
 renderer.domElement.focus({preventScroll:true});
 setKeyboardCursor(true);
}
let lastStopCell=null;
function jumpToStop(){
 if(!desktopOptics.matches||activeScreen()||down||trayGesture||won||placingByCell()||cameraTween)return;
 if(currentResult?.truncated)return toast(t(language,'analysisWarning'));
 const hits=stoppedCells(currentResult);
 if(!hits.length)return toast(t(language,'analysisNone'));
 // Shift-click briefly gives the RGB button focus between successive stops.
 const index=keyboardCursor.visible||lastStopCell===keyboardCell?
  hits.findIndex(p=>p.x===keyboardCell.x&&p.y===keyboardCell.y):-1;
 const {x,y}=hits[(index+1)%hits.length];
 closeReceiver();
 keyboardCell=lastStopCell={x,y};
 renderer.domElement.focus({preventScroll:true});
 setKeyboardCursor(true);
}
// The grid order is stable while orbiting or zooming. Use the same
// selection and visibility rules as clicking a movable optical head.
function stepPlacedOptic(direction){
 const placed=pieces.filter(p=>!p.inTray&&movable.has(p.type))
  .sort((a,b)=>a.y-b.y||a.x-b.x);
 if(!placed.length)return;
 const current=placed.indexOf(selected);
 const next=current<0?(direction>0?0:placed.length-1):(current+direction+placed.length)%placed.length;
 const part=placed[next];
 keyboardCell={x:part.x,y:part.y};
 select(part);
 focusKeyboardBoard();
}
function handleBoardKeyboard(event){
 if(event.target!==renderer.domElement||event.ctrlKey||event.metaKey||event.altKey)return false;
 const offset=boardArrowOffset(event.code,camera.matrixWorld.elements);
 if(!offset&&!['Enter','Space'].includes(event.code))return false;
 event.preventDefault();
 if(offset){
  keyboardCell={x:THREE.MathUtils.clamp(keyboardCell.x+offset.x,0,GRID-1),
   y:THREE.MathUtils.clamp(keyboardCell.y+offset.y,0,GRID-1)};
 }else if(!event.repeat){
  const {x,y}=keyboardCell;
  if(placingByCell())placeAt(keyboardCell,event,relocation);
  else if(event.code==='Space'&&selected&&!selected.inTray)toggleRelocation();
  else{
   const part=keyboardOccupant();
   if(part)select(part);
   else if(selected)clearSelection();
  }
 }
 setKeyboardCursor(true);
 return true;
}
renderer.domElement.addEventListener('focus',()=>{
 if(renderer.domElement.matches(':focus-visible'))setKeyboardCursor(true);
});
renderer.domElement.addEventListener('blur',()=>setKeyboardCursor(false));
// Losing canvas focus also removes the cursor and resizes the placement
// controls. Keep the pressed button under the mouse through click. Tab
// navigation and controls that explicitly move focus are unaffected.
document.querySelector('.optic-workbench').addEventListener('mousedown',event=>{
 if(desktopOptics.matches&&event.button===0&&keyboardCursor.visible&&
    document.activeElement===renderer.domElement&&event.target.closest('button'))event.preventDefault();
});
function setHoverGlow(piece){
 const visible=Boolean(piece&&!piece.inTray&&movable.has(piece.type)&&!placingByCell()&&!keyboardCursor.visible);
 if(visible!==hoverOutline.visible)invalidateScene();
 hoverOutline.visible=visible;
 if(visible){
  const next=vec(piece.x,piece.y,.045);
  if(!hoverOutline.position.equals(next))invalidateScene();
  hoverOutline.position.copy(next);
 }
}
renderer.domElement.addEventListener('pointermove',e=>{
 if(boardTouches.has(e.pointerId)){
  boardTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touchPinch){
   if(boardTouches.size>=2){
    setBoardZoom(touchPinch.zoom*touchPinch.span/touchSpan());
    if(touchPinch.anchor){
     const [a,b]=boardTouches.values();
     panToAnchor(touchPinch.anchor,(a.x+b.x)/2,(a.y+b.y)/2);
    }
   }
   return;
  }
 }
 if(!e.isPrimary||down&&e.pointerId!==down.id)return;
 if(!down){
  if(e.pointerType!=='touch')inspectionPointer={x:e.clientX,y:e.clientY};
  if(keyboardCursor.visible)setKeyboardCursor(false);
  updatePlacementPreview(e);
  const placing=placingByCell();
  const hovered=placing?null:hit(e.clientX,e.clientY);
  renderer.domElement.style.cursor=placing?'crosshair':hovered?.piece&&movable.has(hovered.piece.type)?'grab':'default';
  setHoverGlow(hovered?.piece&&movable.has(hovered.piece.type)?hovered.piece:null);
  showOpticTooltip(e,hovered);
  return;
 }
 if(down.mode==='pan'){
  activeView().drag(down.anchor,boardPoint(e.clientX,e.clientY));
  updateCamera();
  return;
 }
 const dx=e.clientX-down.x,dy=e.clientY-down.y;
 if(Math.abs(dx)+Math.abs(dy)>(e.pointerType==='touch'?12:7))down.moved=true;
 if(!down.moved){
  if(down.mode==='place-cell')updatePlacementPreview(e);
  return;
 }
 if(down.mode==='piece'){
  draggedPiece=down.origin.piece;
  renderer.domElement.style.cursor='grabbing';
  updatePlacementPreview(e);
  return;
 }
 if(down.slidePlacement){
  updatePlacementPreview(e);
  return;
 }
 if(down.panAnchor&&overheadZoom.target<defaultZoom-.1){
  placementPreview.visible=false;
  panToAnchor(down.panAnchor,e.clientX,e.clientY);
  return;
 }
 // Orbiting requires a drag on the empty board, not on an optic.
 if(down.button===0){
  placementPreview.visible=false;
  if(cameraTop)return;
  yaw=down.yaw-dx*.0045;pitch=Math.max(.35,Math.min(1.49,down.pitch+dy*.004));
  updateCamera();
 }
});
renderer.domElement.addEventListener('pointerup',e=>{
 if(endBoardTouch(e))return;
 if(e.pointerId!==down?.id)return;
 const state=down;down=null;
 if(state.mode==='pan'){
  renderer.domElement.style.cursor='default';
  updatePlacementPreview(e);
  return;
 }
 if(state.button===2){
  if(e.button!==2||state.moved||document.elementFromPoint(e.clientX,e.clientY)!==renderer.domElement)return;
  const part=state.origin?.piece;
  if(part&&movable.has(part.type)){
   select(part);rotate(mousePrefs.right);
  }else if(!part&&state.origin&&selected?.inTray&&placementMode){
   rotate(mousePrefs.right);updatePlacementPreview(e);
  }else if(!part&&selected)clearSelection();
  return;
 }
 if(state.mode==='place-cell'&&(!state.moved||state.slidePlacement)){
  const dest=document.elementFromPoint(e.clientX,e.clientY)===renderer.domElement&&dropCell(e,selected);
  placementPreview.visible=false;
  if(dest)placeAt(dest,e,relocation);
  return;
 }
 if(state.moved){
  if(state.mode==='piece'){
   const dest=document.elementFromPoint(e.clientX,e.clientY)===renderer.domElement&&dropCell(e,state.origin.piece,state.offset);
   if(dest){
    // On touch, opening the workbench during a drag can cover its destination.
    const touch=e.pointerType==='touch';
    if(touch)select(state.origin.piece);
    else selected=state.origin.piece;
    if(placeAt(dest,e,true)&&touch&&phoneBoard.matches&&cameraTop&&!guidedFocus)
     refreshOverheadLayout(dest);
   }
  }
  draggedPiece=null;placementPreview.visible=false;
  renderer.domElement.style.cursor='default';
  return;
 }
 // Clicking an optic only selects it. Clicking elsewhere only places a
 // tray optic, otherwise it cancels selection (never warps an existing optic).
 const touchNearOptic=e.pointerType==='touch'&&!cameraTop&&state.mode==='orbit'&&state.origin&&!state.origin.piece&&
  document.elementFromPoint(e.clientX,e.clientY)===renderer.domElement&&nearbyTouchPiece(state.x,state.y);
 const intent=classifyClick(touchNearOptic?{piece:touchNearOptic}:state.origin,selected,placementMode);
 if(intent.piece?.type!=='target')closeReceiver();
 if(intent.action==='select')select(intent.piece);
 else if(intent.action==='place')move(intent.x,intent.y);
 else if(selected)clearSelection();
});
function resetBoardPointer(){
 pointedPortal=null;
 down=null;draggedPiece=null;placementPreview.visible=false;
 setHoverGlow(null);renderer.domElement.style.cursor='default';
}
function cancelBoardGesture(e){
 if(e){
  if(endBoardTouch(e)||e.pointerId!==down?.id)return;
 }else{boardTouches.clear();touchPinch=null}
 resetBoardPointer();
}
renderer.domElement.addEventListener('pointercancel',cancelBoardGesture);
renderer.domElement.addEventListener('lostpointercapture',cancelBoardGesture);
window.addEventListener('blur',()=>cancelBoardGesture());
renderer.domElement.addEventListener('pointerleave',()=>{
 inspectionPointer=null;
 if(!down)placementPreview.visible=false;
 setHoverGlow(null);hideOpticTooltip();
});
// Capture on the stable inventory container: selecting an optic redraws its button.
let trayGesture=null;
const carriedPortrait=document.createElement('img');
carriedPortrait.className='carried-portrait';carriedPortrait.alt='';
carriedPortrait.hidden=true;document.body.append(carriedPortrait);
function finishTrayGesture(e,commit){
 const drag=trayGesture;
 if(!drag||e&&drag.id!==e.pointerId)return;
 trayGesture=null;
 if(!drag.active)return;
 const inventory=$('inventory');
 if(inventory.hasPointerCapture(drag.id))inventory.releasePointerCapture(drag.id);
 carriedPortrait.hidden=true;
 document.body.classList.remove('carrying-optic');
 placementPreview.visible=false;
 if(commit&&document.elementFromPoint(e.clientX,e.clientY)===renderer.domElement){
  const dest=dropCell(e,selected);
  if(dest&&placeAt(dest,e))return;
 }
 clearSelection();
}
window.addEventListener('pointermove',e=>{
 const drag=trayGesture;
 if(!drag||e.pointerId!==drag.id)return;
 if(!drag.active){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(e.pointerType==='touch'){
   if(Math.hypot(dx,dy)<12)return;
   // Horizontal touch movement belongs to the native scrolling strip.
   if(-dy<=Math.abs(dx)){trayGesture=null;return}
  }else if(Math.hypot(dx,dy)<6)return;
  if(!drag.piece?.inTray){trayGesture=null;return}
  drag.active=true;
  $('inventory').setPointerCapture(e.pointerId);
  carriedPortrait.src=opticModels.portraitPath(drag.piece.type,drag.piece.color,activeEnvironment?.region);
  hideOpticTooltip();selectFromTray(drag.piece);
  document.body.classList.add('carrying-optic');
 }
 if(document.elementFromPoint(e.clientX,e.clientY)===renderer.domElement)updatePlacementPreview(e);
 else placementPreview.visible=false;
 carriedPortrait.hidden=placementPreview.visible&&Boolean(previewModel);
 if(!carriedPortrait.hidden)carriedPortrait.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
});
window.addEventListener('pointerup',e=>{finishTrayGesture(e,true);refreshOverheadLayout()});
window.addEventListener('pointercancel',e=>{finishTrayGesture(e,false);refreshOverheadLayout()});
$('inventory').addEventListener('lostpointercapture',e=>{
 if(e.target===$('inventory'))finishTrayGesture(e,false);
});
window.addEventListener('blur',()=>finishTrayGesture(null,false));
// A stationary pointer must switch between the blocked tile and a genuine
// two-optic prediction as soon as Shift is pressed or released.
function syncExchangeKey(event){
 const held=!!event&&exchangeRequested(event);
 if(held===exchangeHeld)return;
 exchangeHeld=held;
 if(placementPreview.visible)updatePlacementPreview(previewCell);
 if(keyboardCursor.visible&&keyboardTarget?.partner)refreshKeyboardCursor();
}
window.addEventListener('keydown',syncExchangeKey,true);
window.addEventListener('keyup',syncExchangeKey,true);
window.addEventListener('blur',()=>syncExchangeKey(null));
// Hold Z to enlarge the actual 3D scene, including the picking projection.
// A release during a drag must not change its destination before the drop.
function refreshInspection(){
 hideOpticTooltip();setHoverGlow(null);
 updateCamera();invalidateScene();
}
function stopInspection(defer=false){
 if(inspection.release(defer))refreshInspection();
}
function finishInspectionGesture(){
 if(!down&&!trayGesture&&inspection.finishGesture())refreshInspection();
}
window.addEventListener('keyup',event=>{
 if(event.code==='KeyZ')stopInspection(Boolean(down||trayGesture));
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])
 window.addEventListener(event,finishInspectionGesture);
window.addEventListener('blur',()=>{inspectionPointer=null;stopInspection()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInspection()});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('wheel',e=>{
 e.preventDefault();
 if(down?.mode==='pan'||cameraTween)return;
 if(selected&&!e.shiftKey&&!e.ctrlKey&&!(desktopOptics.matches&&isPortal(selected))){
  // Mouse wheel detents and high-resolution touchpad ticks have different
  // magnitudes and may report deltaY in pixels, lines or pages.
  const steps=wheelRotation.consume(e.deltaY,e.deltaMode,performance.now(),innerHeight);
  if(steps)rotate(steps*mousePrefs.wheel);
 }else{
  wheelRotation.reset();
  const delta=toWheelPixels(e.deltaY,e.deltaMode,innerHeight);
  if(!placingByCell()){hideOpticTooltip();setHoverGlow(null)}
  setBoardZoom(activeZoom().target+delta*.021,e);
 }
},{passive:false});
document.addEventListener('keydown',e=>{
 const screen=activeScreen();
 if(screen==='shelf-overlay'&&shelf.key(e))return;
 if(screen==='lab-overlay'&&lab.key(e))return;
 if(screen==='bench-overlay'&&bench.key(e))return;
 if(screen==='history-overlay'&&historyPanel.key(e))return;
 if(e.code==='KeyU'&&desktopOptics.matches&&!e.defaultPrevented&&!e.isComposing&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.target.isContentEditable&&
    !e.target.matches?.('input,textarea,select')&&(!screen||screen==='variant-overlay'||screen==='history-overlay')){
  e.preventDefault();
  if(!e.repeat){
   if(screen==='history-overlay')closeScreen(screen);
   else if(!screen||!variants.cancel())openHistory();
  }
  return;
 }
 if(e.code==='KeyP'&&desktopOptics.matches&&!orbitalPilot&&!e.defaultPrevented&&!e.isComposing&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!e.target.isContentEditable&&
    !e.target.matches?.('input,textarea,select')&&!down&&!trayGesture){
  if(!e.shiftKey&&(!screen||screen==='main-menu'||screen==='level-menu')){
   e.preventDefault();openShelf();return;
  }
  if(e.shiftKey&&!screen){
   e.preventDefault();
   try{
    const pinned=togglePin(gameStorage(),pinKey(currentPackId,levelIndex));
    toast(t(language,pinned?'shelfPinOn':'shelfPinOff'));playCue('tab');
   }catch{toast(t(language,'variantStorage'))}
   return;
  }
 }
 if(screen){
  if(screen==='light-overlay'&&lightPanel.key(e))return;
  if(screen==='variant-overlay'&&e.code==='KeyT'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   e.preventDefault();
   if(!e.repeat&&!variants.cancel()){
    const thumb=e.target.closest?.('.layout-card')?.querySelector('button.layout-position');
    if(thumb)thumb.click();
    else if(e.target.closest?.('#variant-best'))$('best-map').click();
    else openLightMap();
   }
   return;
  }
  if(screen==='variant-overlay'&&(e.code==='Escape'||e.code==='KeyK'&&!e.altKey&&!e.ctrlKey&&!e.metaKey)){
   e.preventDefault();
   if(!e.repeat&&!variants.cancel())closeScreen(screen);
   return;
  }
  if(e.code==='Escape'){
   e.preventDefault();
   if(screen!=='main-menu')closeScreen(screen);
   else if(hasPlayed)enterGame();
  }else if(e.code==='Tab')keepScreenFocus(e,screen);
  return;
 }
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
 if(inspectedReceiver!==null&&e.code==='KeyY'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&
    !down&&!trayGesture&&receiverPath.isolateLeg()){
  e.preventDefault();invalidateScene();return;
 }
 if(inspectedReceiver!==null&&desktopOptics.matches&&(e.key==='PageUp'||e.key==='PageDown')&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!down&&!trayGesture&&!cameraTween&&
    receiverPath.follow(e.key==='PageUp'?1:-1)){
  e.preventDefault();invalidateScene();return;
 }
 if(e.code==='Escape'&&closePhoneGoal(true)){e.preventDefault();return}
 if((e.code==='KeyK'||e.code==='KeyT')&&desktopOptics.matches&&!e.defaultPrevented&&!e.isComposing&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.repeat&&!e.target.isContentEditable){
  e.preventDefault();
  if(e.code==='KeyT')openLightMap();
  else openVariants();
  return;
 }
 if(e.code==='KeyZ'&&desktopOptics.matches&&!e.defaultPrevented&&!e.isComposing&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.repeat&&!e.target.isContentEditable&&
    !cameraTween&&!down&&!trayGesture&&!won&&activeZoom().target===activeZoom().current){
  const focus=receiverPath.focus()??(keyboardCursor.visible?keyboardCell:null);
  const anchor=focus?projectSymbol(focus.x,focus.y,.65):inspectionPointer??
   (selected&&!selected.inTray?projectSymbol(selected.x,selected.y,.65):projectSymbol(HALF,HALF));
  e.preventDefault();
  if(inspection.begin(anchor.x,anchor.y)){
   refreshInspection();
   if(inspectedReceiver!==null)frameReceiverLeg();
  }
  return;
 }
 const zoomStep=zoomDirection(e);
 if(zoomStep&&desktopOptics.matches&&!e.target.isContentEditable&&!down&&!trayGesture&&!cameraTween&&!won){
  e.preventDefault();
  stopInspection();
  const focus=receiverPath.focus()??(keyboardCursor.visible?keyboardCell:
   placementPreview.visible?previewCell:selected&&!selected.inTray?selected:
   zoomStep<0&&inspectionPointer?hit(inspectionPointer.x,inspectionPointer.y)?.piece:null);
  // Hold the foot on the deck even when the pointer hits a tall crown
  // that projects beyond the last row of the board.
  const anchor=focus?projectSymbol(focus.x,focus.y):null;
  hideOpticTooltip();
  setBoardZoom(activeZoom().target+zoomStep*5.5,anchor&&{clientX:anchor.x,clientY:anchor.y});
  return;
 }
 if(e.code==='Home'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!phoneBoard.matches&&
    !down&&!trayGesture&&!cameraTween){
  e.preventDefault();
  inspection.release();
  const zoom=activeZoom();
  zoom.target=zoom.current=defaultZoom;
  activeView().clear();
  if(!cameraTop){yaw=defaultYaw;pitch=.86}
  if(!placingByCell()){hideOpticTooltip();setHoverGlow(null)}
  updateCamera();
  return;
 }
 if(e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&selected&&!selected.inTray&&!down&&!trayGesture&&!won&&
    !(relocation&&keyboardCursor.visible)){
  const step=boardArrowOffset(e.code,camera.matrixWorld.elements);
  if(step){
   e.preventDefault();
   const x=selected.x+step.x,y=selected.y+step.y;
   if(!e.repeat&&isFreeCell(pieces,selected,x,y)&&move(x,y,true)){
    keyboardCell={x,y};
    refreshKeyboardCursor();
    if(!keyboardCursor.visible)revealBoardCell(selected);
    if(phoneBoard.matches&&cameraTop)refreshOverheadLayout(selected);
   }
   return;
  }
 }
 if(desktopOptics.matches&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&/^[0-9]$/.test(e.key)&&
    !e.repeat&&!e.isComposing&&!e.target.isContentEditable&&!down&&!trayGesture&&!won){
  const slot=$('equipment-slots').querySelector('[aria-keyshortcuts="'+e.key+'"]');
  if(slot){
   e.preventDefault();
   slot.click();
   focusKeyboardBoard();
   $('equipment-slots').querySelector('.selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  return;
 }
 if(e.code==='KeyX'&&e.shiftKey&&desktopOptics.matches&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
    !e.repeat&&!e.isComposing&&!e.defaultPrevented&&!e.target.isContentEditable){
  e.preventDefault();
  jumpToStop();
  return;
 }
 if(e.code==='KeyI'&&desktopOptics.matches&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
    !e.repeat&&!e.isComposing&&!e.target.isContentEditable&&!down&&!trayGesture&&!won){
  e.preventDefault();
  if(e.shiftKey)inspectReceiver(nextUnmatched(pieces,currentResult,inspectedReceiver));
  else{
   if(inspectedReceiver!==null){closeReceiver(true);return}
   const underCursor=keyboardCursor.visible&&keyboardOccupant();
   inspectReceiver(underCursor?.type==='target'?underCursor:receiverOrder(pieces,currentResult)[0]);
  }
  if(inspectedReceiver!==null)$($('receiver-nav').hidden?'receiver-close':'receiver-next').focus({preventScroll:true});
  return;
 }
 if((e.key==='['||e.key===']')&&desktopOptics.matches&&!e.defaultPrevented&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.repeat&&!e.isComposing&&
    !e.target.isContentEditable&&!down&&!trayGesture&&!won&&!placingByCell()){
  e.preventDefault();
  stepPlacedOptic(e.key===']'?1:-1);
  return;
 }
 if(e.code==='KeyJ'&&desktopOptics.matches&&!e.defaultPrevented&&!e.isComposing&&
    !e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&!e.target.isContentEditable&&
    !e.repeat&&hintControls.aim())e.preventDefault();
 if(handleBoardKeyboard(e))return;
 if(e.code==='Escape'){
  if(inspectedReceiver!==null){closeReceiver(true);return}
  if(selected||down||trayGesture){cancelBoardGesture();finishTrayGesture(null,false);clearSelection()}
  else openMainMenu();
  return;
 }
 if(e.code==='KeyM'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();openLevelAtlas();return}
 if(e.code==='KeyG'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();focusKeyboardBoard();return}
 if(e.code==='KeyQ')rotate(-1);if(e.code==='KeyE'||e.code==='KeyR')rotate(1);
 if(e.code==='Backspace'||e.code==='Delete'){e.preventDefault();returnToTray()}
 if(e.code==='KeyV' && !e.ctrlKey){toggleAnalyzer();return}
 if(e.code==='KeyC' && !e.ctrlKey){toggleCameraPreset();return}
 if(e.code==='KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey){e.preventDefault();void toggleFullscreen();return}
 if(e.code==='KeyB' && !e.ctrlKey && !e.metaKey && !e.altKey){e.preventDefault();toggleBoardFocus();return}
 if(e.code==='KeyH' && !e.ctrlKey){openHint()}
 if(e.code==='KeyL' && !e.ctrlKey){setLanguage(language==='pl'?'en':'pl')}
 if((e.code==='KeyZ'&&e.ctrlKey&&e.shiftKey)||(e.code==='KeyY'&&e.ctrlKey)){e.preventDefault();redo()}
 else if(e.code==='KeyZ'&&e.ctrlKey){e.preventDefault();undo()}
});
$('levels-button').onclick=()=>openLevelAtlas($('levels-button'));
$('levels-from-win').onclick=()=>openLevelAtlas($('levels-from-win'));
$('levels-close').onclick=closeLevelAtlas;
$('main-menu-toggle').onclick=openMainMenu;
$('menu-orbital').onclick=()=>location.assign('?benchmark=orbital');
function openSettings({currentTarget:button}){
 desktopGame?.video.resetTab();
 showScreen('settings-overlay',desktopGame?'menu-language-cycle':'menu-language',button.closest('details')?.querySelector('summary')??button);
 $('settings-content').scrollTop=0;
}
$('orbital-settings').onclick=openSettings;
$('receiver-toggle').setAttribute('aria-keyshortcuts','I Shift+I');
$('receiver-toggle').onclick=event=>{
 if(event.shiftKey&&desktopOptics.matches){
  inspectReceiver(nextUnmatched(pieces,currentResult,inspectedReceiver));
  return;
 }
 if(inspectedReceiver!==null){closeReceiver(true);return}
  inspectReceiver(receiverOrder(pieces,currentResult)[0]);
};
function stepReceiver(delta){
 const targets=receiverOrder(pieces,currentResult);
 if(targets.length<2)return;
 const i=targets.findIndex(p=>p.id===inspectedReceiver);
 inspectReceiver(targets[(i+delta+targets.length)%targets.length]);
}
$('receiver-next').onclick=()=>stepReceiver(1);
$('receiver-prev').onclick=()=>stepReceiver(-1);
$('receiver-card').addEventListener('keydown',event=>{
 if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if(desktopOptics.matches&&(event.key==='ArrowUp'||event.key==='ArrowDown')){
  if(receiverPath.step(event.key==='ArrowUp'?-1:1)){
   event.preventDefault();
   event.stopPropagation();
   invalidateScene();
  }
  return;
 }
 if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
 event.preventDefault();
 event.stopPropagation();
 stepReceiver(event.key==='ArrowLeft'?-1:1);
});
$('receiver-close').onclick=()=>closeReceiver(true);
$('menu-play').onclick=playFromMainMenu;
$('menu-campaign').onclick=()=>openLevelAtlas($('menu-campaign'));
$('menu-settings').onclick=openSettings;
$('menu-guide').onclick=openHelp;
$('menu-from-win').onclick=()=>{closeScreen('win',false);openMainMenu()};
$('review-result').onclick=openVictory;
$('win-close').onclick=()=>closeScreen('win');
for(const tab of document.querySelectorAll('.campaign-tab')){
 tab.addEventListener('click',()=>{
  if(atlasCampaign!==tab.dataset.campaign)playCue('tab');
  atlasCampaign=tab.dataset.campaign;
  $('level-grid').scrollTop=0;
  renderLevelAtlas();
  revealPhoneAtlasLevels();
 });
}
$('campaign-tabs').addEventListener('keydown',event=>{
 const tabs=[...$('campaign-tabs').querySelectorAll('button:not([hidden])')];
 const index=tabs.indexOf(event.target);
 if(index<0)return;
 const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,
  Home:0,End:tabs.length-1}[event.key];
 if(next===undefined)return;
 event.preventDefault();
 tabs[next].click();tabs[next].focus();
});
function verticalAtlasCard(cards,current,direction){
 const origin=current.getBoundingClientRect();
 const center=origin.x+origin.width/2;
 let nearest=null,rowDistance=Infinity,horizontalDistance=Infinity;
 for(const card of cards){
  const rect=card.getBoundingClientRect();
  const row=(rect.y-origin.y)*direction;
  if(row<2)continue;
  const horizontal=Math.abs(rect.x+rect.width/2-center);
  if(row<rowDistance-1||(Math.abs(row-rowDistance)<1&&horizontal<horizontalDistance)){
   nearest=card;rowDistance=row;horizontalDistance=horizontal;
  }
 }
 return nearest;
}
$('level-grid').addEventListener('focusin',event=>{
 const card=event.target.closest('.level-atlas-card');
 if(!card||card.disabled)return;
 const old=$('level-grid').querySelector('[tabindex="0"]');
 if(old)old.tabIndex=-1;
 card.tabIndex=0;
});
$('level-grid').addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
 const cards=[...$('level-grid').querySelectorAll('button:not(:disabled)')];
 const index=cards.indexOf(event.target);
 if(index<0)return;
 event.preventDefault();
 const shortcuts={ArrowLeft:cards[index-1],ArrowRight:cards[index+1],Home:cards[0],End:cards.at(-1)};
 const target=event.key in shortcuts?shortcuts[event.key]:verticalAtlasCard(cards,cards[index],event.key==='ArrowUp'?-1:1);
 target?.focus();
});
$('level-menu').addEventListener('click',event=>{
 if(event.target===$('level-menu'))closeLevelAtlas();
});
$('prev').onclick=()=>load(levelIndex-1);$('next').onclick=()=>load(levelIndex+1);
function resetLevel(allowLocked=false){
 if(!allowLocked&&!getLevelAtlas().entries[levelIndex].unlocked)return false;
 const level=levels[levelIndex];
 const changed=Boolean(encodePuzzleDraft(level,pieces,movable));
 cancelBoardGesture();finishTrayGesture(null,false);
 if(changed)saveHistory();
 if(changed)scorekeeper.reset();
 pieces=initialBoard(level,pieces);
 selected=null;placementMode=false;relocation=false;wheelRotation.reset();
 closeScreen('win',false);closeScreen('hint-overlay',false);hideLevelIntro();
 update();
 if(changed){toast(t(language,'resetUndo'));playCue('reset')}
 return true;
}
$('reset').onclick=()=>resetLevel();
$('undo').onclick=undo;$('redo').onclick=redo;
function toggleRelocation(){
 if(!selected||selected.coupling||selected.inTray)return;
 relocation=!relocation;
 placementPreview.visible=false;
 syncTransformTools();
 syncPhoneInstruction();
 // The placement instruction changes the height of the phone dock. Keep
 // the projection in sync before the next tap can choose a destination.
 if(phoneBoard.matches){updateCoach();refreshOverheadLayout()}
}
$('relocate').onclick=toggleRelocation;
$('phone-optic-note').onclick=event=>{
 const button=event.currentTarget;
 button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
};
function clearControlPreview(){
 if(!controlForecast)return;
 controlForecast=null;
 $('control-preview').textContent='';
}
function previewControl(dir){
 if(!selected||!dir&&selected.coupling||selected.inTray||!movable.has(selected.type)||activeScreen()||down||trayGesture)return;
 const rot=(selected.rot+dir+8)%8;
 const result=dir?previewMove(pieces,currentResult,selected,selected.x,selected.y,rot):
  moveForecast(pieces,currentResult,trace(pieces.map(p=>p===selected?{...p,inTray:true}:p)));
 if(!result)return;
 controlForecast=result;
 const action=dir?String(rot*45).padStart(3,'0')+'°':t(language,'phoneStow');
 const summary=previewLabel(result,language);
 $('control-preview').textContent=action+' · '+(summary||t(language,result.path?'pathPreview':'pathUnchanged'));
 return true;
}
const anglePicker=createAnglePicker($('rotation-angle'),{
 desktop:desktopOptics,current:()=>selected,preview:previewControl,clear:clearControlPreview,commit:rotate
});
for(const [id,dir] of [['turn-left',-1],['turn-right',1],['return-tray',0]]){
 bindPreviewControl($(id),()=>previewControl(dir),clearControlPreview,dir?()=>rotate(dir):returnToTray);
}
$('cancel-selection').onclick=clearSelection;
$('analysis-toggle').onclick=toggleAnalyzer;
$('analysis-close').onclick=toggleAnalyzer;
$('camera-preset').onclick=toggleCameraPreset;
$('phone-camera-map').onclick=()=>{if(!cameraTop)toggleCameraPreset()};
$('phone-camera-orbit').onclick=()=>{if(cameraTop)toggleCameraPreset()};
$('phone-magnify').onclick=()=>{
 if(!cameraTop)toggleCameraPreset();
 if(overheadZoom.target<defaultZoom-.1){resetPhoneFraming();updateCamera()}
 else{
  if(selected&&!selected.inTray){
   phonePan.x=(selected.x-HALF)*T;phonePan.z=(selected.y-HALF)*T;
  }
  setBoardZoom(defaultZoom*overheadFrame.size/(GRID*48));
 }
 renderInventory();
 refreshOverheadLayout();
};
phoneBoard.addEventListener('change',()=>{
 if(!manualCamera&&phoneBoard.matches!==cameraTop)toggleCameraPreset(false);
 updateCoach();renderInventory();resize();
});
$('keyboard-board-button').onclick=focusKeyboardBoard;
$('continue').onclick=()=>{
 if(levelIndex<levels.length-1){if(load(levelIndex+1))$('main-menu-toggle').focus()}
 else openLevelAtlas($('continue'));
};
$('language').onclick=()=>setLanguage(language==='pl'?'en':'pl');
// User-owned classic data stays local; neither source binaries nor extracted
// levels are included in the shipped bundle or uploaded to any server.
$('import-classic').onclick=$('atlas-import').onclick=()=>$('classic-files').click();
let importing=false;
async function handleDroppedFiles(fileList){
 const files=[...fileList].filter(f=>/\.(json|exe)$/i.test(f.name));
 if(!files.length||importing)return;
 importing=true;
 let worker;
 try{
  if(files.length>4)throw Error(language==='pl'?'Wybierz maksymalnie cztery pliki.':'Choose up to four files.');
  worker=new Worker(new URL('./classic-import-worker.js',import.meta.url),{type:'module'});
  const packs=await new Promise((resolve,reject)=>{
   worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.packs);
   worker.onerror=event=>reject(Error(event.message));
   worker.postMessage(files);
  });
  const games=packs.flatMap(({levels})=>levels.map(l=>l.sourceGame));
  if(games.every(Boolean)){
   const groups=new Map();
   for(const level of packs.flatMap(p=>p.levels)){
    if(!groups.has(level.sourceGame))groups.set(level.sourceGame,[]);
    groups.get(level.sourceGame).push(level);
   }
   if([...groups.values()].some(pack=>pack.length!==50))throw Error(language==='pl'?'Wybierz jeden plik na część.':'Choose one file per game.');
   for(const [game,pack] of groups){
    classicLibrary.set(game,localizeClassic(pack));
    store('chromatron-classic-'+game,JSON.stringify(pack));
   }
   const archive=packs.find(pack=>pack.archive)?.archive;
   if(archive){
    archiveLevels=archive;
    store('chromatron-classic-archive',JSON.stringify(archive));
   }
   switchCampaign('classic'+Math.min(...groups.keys()));
  }else switchLevelPack(packs.flatMap(p=>p.levels));
  atlasCampaign=currentCampaign();renderLevelAtlas();
  closeScreen('help-overlay');
  const message=t(language,packs.some(p=>p.archive)?'archiveSuccess':'classicImportSuccess',{count:games.length});
  $('classic-import-status').textContent=message;toast(message);
 }catch(error){
  const message=t(language,'classicImportError',{message:String(error.message||error).slice(0,180)});
  $('classic-import-status').textContent=message;toast(message);
 }finally{worker?.terminate();importing=false}
}
$('classic-files').addEventListener('change',event=>{
 handleDroppedFiles(event.target.files);
 event.target.value='';
});
const carriesFiles=e=>e.dataTransfer?.types.includes('Files');
let dragCounter=0;
document.addEventListener('dragenter',e=>{
 if(!carriesFiles(e))return;
 e.preventDefault();
 if(++dragCounter===1)$('drop-zone').classList.remove('hidden');
});
document.addEventListener('dragover',e=>{
 if(carriesFiles(e)){e.preventDefault();e.dataTransfer.dropEffect='copy'}
});
document.addEventListener('dragleave',e=>{
 if(!dragCounter)return;
 if(--dragCounter===0)$('drop-zone').classList.add('hidden');
});
document.addEventListener('drop',e=>{
 if(!carriesFiles(e))return;
 e.preventDefault();dragCounter=0;$('drop-zone').classList.add('hidden');
 handleDroppedFiles(e.dataTransfer.files);
});
function longArchive(){
 return levels===archiveLevels&&archiveStories[levelIndex]?.long;
}
// A manual checkpoint survives closing the game and is independent of the
// continuously saved draft. Restoring is one undoable board edit.
const variants=createVariantPanel({
 $,storage:gameStorage,sound:playCue,openMap:openLightMap,
 state:()=>({base:draftKey(currentPackId,levelIndex),level:levels[levelIndex],pieces,result:currentResult,language}),
 restore:(saved,slot)=>{
  closeScreen('variant-overlay');
  restoreLayout(saved);
  toast(t(language,slot==='best'?'bestLoaded':'variantLoaded',{slot}));
 },
 close:()=>closeScreen('variant-overlay')
});
function openVariants(){
 if(won||down||trayGesture||activeScreen()||!desktopOptics.matches)return;
 hideLevelIntro();
 showScreen('variant-overlay','variant-close');
 variants.display();
}
$('variants').onclick=openVariants;
const historyPanel=createHistoryPanel({
 $,close:()=>closeScreen('history-overlay'),
 jump:offset=>{
  closeScreen('history-overlay');
  closeScreen('variant-overlay');
  if(offset<0)restoreHistory(history,redoHistory,'undo',-offset);
  else restoreHistory(redoHistory,history,'redo',offset);
 }
});
function openHistory(){
 const screen=activeScreen();
 if(down||trayGesture||!desktopOptics.matches||(screen&&screen!=='variant-overlay'))return;
 hideLevelIntro();
 historyPanel.display(timeline(history,snapshot(),redoHistory),currentResult,language,inspectedReceiver);
 showScreen('history-overlay','history-track',document.activeElement===document.body?null:document.activeElement);
}
$('variant-history').onclick=()=>{variants.cancel();openHistory()};
const lightPanel=createLightPanel({
 $,close:()=>closeScreen('light-overlay'),
 compare:()=>{
  closeScreen('light-overlay');
  if(!activeScreen())openVariants();
 },
 locate:id=>{
  const crystal=pieces.find(p=>p.type==='target'&&p.id===id);
  if(!crystal)return;
  closeScreen('light-overlay');
  closeScreen('variant-overlay');
  if(analysisActive)toggleAnalyzer();
  inspectReceiver(crystal);
  $('receiver-close').focus({preventScroll:true});
 }
});
function openSolution(records,title){
 lightPanel.display(records,0,language,null,{title,still:reducedMotion.matches});
 showScreen('light-overlay','replay-toggle');
}
$('win-replay').onclick=()=>{
 let records;
 try{
  const key=solutionKey(draftKey(currentPackId,levelIndex));
  records=readSolutions(levels[levelIndex],pieces,gameStorage().getItem(key));
 }catch{}
 if(records?.length)openSolution(records,$('level-title').textContent);
 else $('win-archive-error').hidden=false;
};
function openLightMap(index=0,layouts){
 const top=activeScreen();
 if(won||down||trayGesture||!desktopOptics.matches||(top&&top!=='variant-overlay'))return;
 hideLevelIntro();
 lightPanel.display(layouts??variants.readLayouts().layouts,index,language,inspectedReceiver);
 showScreen('light-overlay','light-close');
}
$('analysis-map').onclick=()=>openLightMap();
$('receiver-map').onclick=()=>openLightMap();
function restoreLayout(saved){
 clearSelection();
 closeReceiver();
 redoHistory=[];
 if(history.length>=100)history.shift();
 restoreHistory([{pieces:saved}],history,'undo');
}
function checkpointKey(){return variantKey(draftKey(currentPackId,levelIndex),'A')}
function readCheckpoint(){
 try{
  const raw=gameStorage().getItem(checkpointKey());
  const record=readVariant(levels[levelIndex],pieces,raw);
  if(record?.saved)return record;
 }catch{}
 return null;
}
let pendingCheckpoint=null;
function syncCheckpoint(){
 pendingCheckpoint=null;
 const box=$('archive-checkpoint');
 box.hidden=!longArchive()||won;
 if(box.hidden)return;
 const saved=readCheckpoint(),draft=encodePuzzleDraft(levels[levelIndex],pieces,movable);
 const same=saved&&compareLayouts(pieces,saved.saved).changed===0;
 $('archive-save').textContent=t(language,'archiveSave');
 $('archive-save').disabled=!draft||Boolean(same)||currentResult.truncated;
 $('archive-restore').disabled=!saved||Boolean(same);
 if(saved){
  const tools=saved.saved.filter(p=>movable.has(p.type));
  const placed=tools.filter(p=>!p.inTray).length;
  $('archive-saved').textContent=t(language,'archiveSaved',{
   placed:placed+'/'+tools.length,lit:saved.result.active+'/'+saved.result.total
  });
 }else $('archive-saved').textContent=language==='pl'?'Brak punktu powrotu':'No checkpoint';
}
$('archive-save').onclick=()=>{
 if(!longArchive()||won||currentResult.truncated)return;
 const raw=encodePuzzleDraft(levels[levelIndex],pieces,movable);
 if(!raw)return;
 try{
  const storage=gameStorage(),key=checkpointKey();
  const previous=storage.getItem(key);
  if(previous!==null&&!pendingCheckpoint){
   pendingCheckpoint={key,previous};
   $('archive-saved').textContent=t(language,'variantAskReplace',{slot:'A'});
   $('archive-save').textContent=t(language,'variantReplace');
   return;
  }
  if((pendingCheckpoint&&pendingCheckpoint.key!==key)||
     !writeVariant(storage,key,pendingCheckpoint?.previous??null,raw)){
   syncCheckpoint();
   $('archive-saved').textContent=t(language,'variantConflict');
   return;
  }
 }catch{
  syncCheckpoint();
  $('archive-saved').textContent=t(language,'variantStorage');
  return;
 }
 variants.mark();
 syncCheckpoint();
};
$('archive-restore').onclick=()=>{
 if(!longArchive()||won)return;
 const saved=readCheckpoint();
 if(!saved){syncCheckpoint();return}
 closeScreen('hint-overlay');
 restoreLayout(saved.saved);
};
function openHint(){
 if(hintCount>0)scorekeeper.hint();
 hideLevelIntro();
 hintBook.select(pieces);
 renderHints();
 const focus=offeredGuide?'hint-show-move':$('reveal-hint').disabled?'close-hint':'reveal-hint';
 showScreen('hint-overlay',focus);
 playCue('hintOpen');
}
$('hint').onclick=openHint;
$('close-hint').onclick=()=>closeScreen('hint-overlay');
function pinHint(stage){
 if(stage>hintCount||stage===3&&!offeredGuide)return;
 guidedStage=stage;
 if(phoneBoard.matches)closeReceiver();
 refreshHintGuide(true);
 closeScreen('hint-overlay');
 playCue('hintPin');
}
$('hint-show-move').onclick=()=>pinHint(3);
$('hint-dismiss-guide').onclick=()=>{
 guidedStage=0;
 refreshHintGuide();
 $('hint').focus({preventScroll:true});
};
$('reveal-hint').onclick=()=>{
 if(hintCount>=3)return toast(t(language,'allHints'));
 if(hintCount===2&&!hintBook.current())
  return toast(t(language,'hintNeedVerified'));
 const purchased=buyNextHint(wallet,currentLevelKey());
 if(!purchased.unlocked)
  return toast(t(language,purchased.reason==='credits'?'creditsRequired':'allHints'));
 wallet=purchased.wallet;hintCount=purchased.stage;
 scorekeeper.hint();
 saveWallet();
 if(currentPackId===demoPackId)store(progressKey(levelIndex),String(hintCount));
 renderHints();playCue('hint'+hintCount);
 if($('reveal-hint').disabled)$(offeredGuide?'hint-show-move':'close-hint').focus();
};
$('skip-level').onclick=()=>{
 if(levelIndex>=levels.length-1){toast(t(language,'lastLevel'));return}
 if(!solved.includes(levelIndex)&&!skipped.includes(levelIndex)){
  skipped.push(levelIndex);
  store('chromatron-reborn-skipped-'+currentPackId,JSON.stringify(skipped));
  if(currentPackId===demoPackId)store('chromatron-reborn-skipped',JSON.stringify(skipped));
 }
 load(levelIndex+1);toast(t(language,'skipNotice'))
};
$('coach-dismiss').onclick=()=>{
 coachDismissed=true;store('chromatron-coach-dismissed','yes');updateCoach();renderInventory();
 if(phoneBoard.matches)refreshOverheadLayout();
};
$('board-focus').onclick=toggleBoardFocus;
$('mission-drawer').onclick=()=>toggleBoardDrawer('.mission');
$('tool-drawer').onclick=()=>toggleBoardDrawer('.tool-panel');
$('fullscreen').onclick=toggleFullscreen;
function openLab(){
 lab??=createLabPanel({$,THREE,renderer,models:opticModels,pieceColor,close:()=>closeScreen('lab-overlay'),sound:playCue});
 lab.open(language,selected?.coupling?'linkedMirror':selected?.type,activeEnvironment?.region??activeEnvironment?.deck,levels[levelIndex]?.sourceGame);
 showScreen('lab-overlay','lab-instrument',$('lab-open'));
}
$('lab-open').onclick=openLab;
const bench=createWorkbench({$,storage:gameStorage,close:()=>closeScreen('bench-overlay')});
$('bench-open').onclick=()=>{
 bench.open(language);
 showScreen('bench-overlay','bench-type',$('bench-open'));
};
function openHelp(event){
 $('help-keyboard').open=!phoneBoard.matches;
 showScreen('help-overlay','close-help',event.currentTarget);
 $('help-content').scrollTop=0;
}
$('help').onclick=openHelp;
$('close-help').onclick=()=>closeScreen('help-overlay');
$('close-settings').onclick=()=>closeScreen('settings-overlay');
$('menu-language').onchange=event=>setLanguage(event.target.value);
$('settings-fullscreen').onclick=toggleFullscreen;
$('menu-symbols').onclick=()=>{
 showBoardSymbols=!showBoardSymbols;
 store('chromatron-board-symbols',showBoardSymbols?'on':'off');
 syncMenuSettings();boardOverlayDirty=true;
};
function syncMenuSettings(){
 syncMotion();
 $('menu-symbols').textContent=t(language,showBoardSymbols?'symbolsOn':'symbolsOff');
 $('menu-symbols').setAttribute('aria-pressed',String(showBoardSymbols));
 $('menu-audio').textContent=t(language,wantsAudio?'soundOn':'soundOff');
 $('sound-mix').hidden=!desktopGame&&!wantsAudio;
 $('menu-audio').setAttribute('aria-pressed',String(wantsAudio));
 $('audio').setAttribute('aria-pressed',String(wantsAudio));
 $('audio').classList.toggle('enabled',wantsAudio);
 $('menu-quality').value=graphicsMode;
 desktopGame?.syncControls();
 const full=desktopGame?.fullscreen??Boolean(document.fullscreenElement);
 $('settings-fullscreen').textContent=t(language,full?'settingsFullExit':'settingsFullEnter');
 $('settings-fullscreen').setAttribute('aria-pressed',String(full));
}
let soundRequest=0;
async function applySound(enabled){
 const request=++soundRequest;
 audioEnabled=enabled;
 try{await soundscape.setEnabled(enabled)}
 catch{
  if(request!==soundRequest)return;
  audioEnabled=wantsAudio=false;
  syncMenuSettings();
  toast(t(language,'audioUnavailable'));
 }
}
for(const channel of Object.keys(defaultMix)){
 const input=$('mix-'+channel),key='chromatron-volume-'+channel;
 let value=defaultMix[channel];
 try{
  const storage=gameStorage();
  const saved=storage.getItem(key);
  // Respect an existing mute when migrating the old two-channel mixer.
  if(saved===null&&channel==='instruments')value=mixValue(storage.getItem('chromatron-volume-effects'),value);
  if(saved===null&&(channel==='air'||channel==='lasers')&&storage.getItem('chromatron-volume-effects')==='0')value=0;
  value=mixValue(saved,value);
 }catch{}
 function adjust(){
  const level=Number(input.value);
  if(desktopGame)input.style.setProperty('--gain',level+'%');
  $('value-'+channel).textContent=level+'%';
  input.setAttribute('aria-valuetext',level+'%');
  soundscape.setMix(channel,level);
 }
 input.value=String(value);
 adjust();
 input.oninput=adjust;
 input.onchange=()=>{
  store(key,input.value);
  if(channel==='effects'){
   // A change to Actions must not change the other sliders on reload.
   for(const name of ['air','instruments','lasers'])store('chromatron-volume-'+name,$('mix-'+name).value);
  }
  if(channel==='effects')playCue('place');
  if(channel==='instruments')playCue('inspect');
  if(channel==='lasers')playCue('previewLaser');
 };
}
// Direct board links bypass the main menu. Unlock saved audio only on a real gesture.
function unlockAudio(){
 if(wantsAudio&&!audioEnabled)void applySound(true);
}
document.addEventListener('pointerdown',unlockAudio,{capture:true,once:true});
document.addEventListener('keydown',unlockAudio,{capture:true,once:true});
async function toggleAudio(){
 wantsAudio=!wantsAudio;
 store('chromatron-audio',wantsAudio?'on':'off');
 syncMenuSettings();
 await applySound(wantsAudio);
}
$('audio').onclick=$('menu-audio').onclick=toggleAudio;
$('graphics-quality').value=graphicsMode;
$('menu-quality').replaceChildren(...[...$('graphics-quality').options].map(option=>option.cloneNode(true)));
function videoState(){
 const level=graphicsMode==='auto'?autoLevel:graphicsMode;
 const profile=videoProfile(graphicsMode,autoLevel,video);
 return {options:video,level,profile,size:bufferSize(profile),still:reducedMotion.matches,fps:measuredFps,adapter,canRestore:Boolean(beforeAuto),
  get diagnostics(){return {...renderer.info.memory,samples:frameLog?.summary()}}};
}
function changeVideo(key,value){
 nextBoardQuality=null;
 if(key==='auto'){
  const defaults=displayOptions();
  beforeAuto=videoUndo('auto',defaults,{mode:graphicsMode,options:video});
  video=defaults;
 }else{
  if(key==='restore'){
   if(!beforeAuto)return;
   video=beforeAuto.options;
   value=beforeAuto.mode;
   key='quality';
  }else if(key!=='quality')video=displayOptions({...video,[key]:value});
  beforeAuto=null;
 }
 if(desktopGame)store(undoVideoKey,JSON.stringify(beforeAuto));
 if(key==='auto'||key==='quality'){
  graphicsMode=normalizeQuality(value);autoLevel='balanced';
  store('chromatron-graphics-quality',graphicsMode);
 }
 if(desktopGame)store('chromatron-video',JSON.stringify(video));
 tune=autoTuner();
 measuredFps=null;
 slowWindows=fastWindows=fpsMark=fpsFrames=0;
 if(desktopGame&&screenVisible('settings-overlay'))pendingVideo=true;
 else applyGraphicsQuality();
 syncMenuSettings();
}
function changeQuality(event){changeVideo('quality',event.target.value)}
$('graphics-quality').onchange=$('menu-quality').onchange=changeQuality;
const start=performance.now();
let fpsMark=0,fpsFrames=0,slowWindows=0,fastWindows=0,measuredFps=null,debugFrames=0;
function trackFrameRate(time){
 frameLog?.sample(time);
 if(!fpsMark){fpsMark=time;return}
 fpsFrames++;
 const windowMs=time-fpsMark;
 if(windowMs<1500)return;
 const fps=Math.round(fpsFrames*1000/windowMs);
 measuredFps=fps;
 $('graphics-fps').textContent=fps+' FPS';
 $('graphics-fps').classList.toggle('low',fps<42);
 if(graphicsMode==='auto'&&!nextBoardQuality&&!document.hidden){
  // Only sustained low frame rate degrades quality; recovery is deliberately
  // much slower so the render target does not flap on individual frames.
  if(fps<42){slowWindows++;fastWindows=0}
  else if(fps>57){fastWindows++;slowWindows=0}
  else {slowWindows=0;fastWindows=0}
  const next=desktopGame?tune(autoLevel,fps,video.fps):nextAutoProfile(autoLevel,slowWindows,fastWindows);
  if(next!==autoLevel){
   nextBoardQuality=next;slowWindows=0;fastWindows=0;
  }
 }
 fpsFrames=0;fpsMark=time;
}
let lastSceneryFrame;
let drawnForecast=null,drawnTarget=null,drawnPortal=null;
function needsStillFrame(){
 return sceneDirty||projectionChanged||boardOverlayDirty||cameraTween||opticTweens.length||
  levelTransition||victoryFX||activeZoom().current!==activeZoom().target||
  drawnForecast!==activeForecast()||drawnTarget!==placementTarget()||drawnPortal!==pointedPortal;
}
function animate(time){
 requestAnimationFrame(animate);
 if(!manualFrames)renderFrame(time);
}
let lastMenuFrame=-Infinity,nextPlayFrame=0;
function renderFrame(time){
 const menu=screenVisible('main-menu');
 if(launch.waiting()||($('app').hasAttribute('data-booting')&&modelRefresh))return;
 if(document.hidden||(menu&&!desktopGame)||sceneBlocked){
  if(audioEnabled)soundscape.pauseScene();
  frameLog?.pause();
  lastSceneryFrame=undefined;fpsMark=fpsFrames=nextPlayFrame=0;return;
 }
 if(pendingVideo)applyGraphicsQuality();
 else if(resizePending)resize();
 // Once the last pulse settles, the opaque result dialog needs no
 // continuous Ultra frames. Resize and camera transitions still redraw.
 if(won&&!menu&&!manualFrames&&screenVisible('win')&&!needsStillFrame()&&celebrationZoom===1){
  frameLog?.pause();lastSceneryFrame=undefined;fpsMark=fpsFrames=0;
  return;
 }
 if(!manualFrames&&!menu&&!reducedMotion.matches&&video.fps!=='off'){
  const period=1000/Number(video.fps);
  if(time<nextPlayFrame-1)return;
  nextPlayFrame=(time-nextPlayFrame>=period?time:nextPlayFrame)+period;
 }
 if(trayProgramsPending&&usesNewArt())prepareTrayPrograms();
 if(desktopGame&&$('scene').hasAttribute('data-pending')&&usesNewArt()&&
    launch.preparing(renderer,scene,camera,composer.readBuffer))return;
 // Three links in compile() but defers driver log and attribute/uniform
 // queries until the first draw. Resolve them before queuing scene frames,
 // otherwise first use waits for the entire outstanding GPU command queue.
 if(trayBindingsPending){
  trayBindingsPending=false;
  for(const program of renderer.info.programs)program.getUniforms();
  fpsFrames=fpsMark=0;
 }
 // Use the player's existing scene as the backdrop. The menu never counts
 // towards automatic quality decisions and idles when unfocused.
 if(menu){
  frameLog?.pause();
  if(!manualFrames&&!sceneDirty&&(!document.hasFocus()||time-lastMenuFrame<1000/24))return;
  lastMenuFrame=time;fpsMark=fpsFrames=0;
  if(audioEnabled)soundscape.pauseScene();
 }
 const still=debugFrozen||reducedMotion.matches;
 if(!manualFrames&&still){
  frameLog?.pause();
  // Idle intervals are intentional. Never count them as slow GPU frames.
  fpsMark=fpsFrames=0;
  // A fast preference toggle can be coalesced into a single media event.
  // Park the last moving frame before idling, even without an invalidation.
  if(drawnStill&&!needsStillFrame())return;
 }else if(!manualFrames&&!menu)trackFrameRate(time);
 const animationTime=still?0:time;
 const sceneryDelta=Math.min(.25,Math.max(0,(time-(lastSceneryFrame??time))*.001));
 lastSceneryFrame=time;
 const openSky=isKepler()||activeEnvironment?.id==='shipyard';
 skyMeteor.update(sceneryDelta,openSky&&!still&&usesNewArt()&&!cameraTop,camera);
 if(usesNewArt()){
  orbitalScene.update(sceneryDelta,still,camera.position);
  shipyard.update(animationTime*.001,still,camera.position);
  campaignArt.update(animationTime*.001,still,camera.position);
 }else return;
 cinematic.update(still?0:time*.001);
 // Damped camera dolly, independent of mouse/trackpad event granularity.
 const zoomDt=Math.min(70,Math.max(0,time-(zoomLastFrame||time-16)));
 zoomLastFrame=time;
 const zoom=activeZoom();
 if(zoom.target!==zoom.current){
  const previous=zoom.current;
  const amount=still||Math.abs(zoom.target-previous)<=.015?1:1-Math.exp(-zoomDt/115);
  zoom.current=THREE.MathUtils.lerp(previous,zoom.target,amount);
  updateCamera(previous);
 }
 for(let i=opticTweens.length-1;i>=0;i--){
  const a=opticTweens[i];
  const fraction=Math.min(1,Math.max(0,(time-a.start)/a.duration));
  const e=easeOutCubic(fraction);
  applyOpticTween(a,still?1:e);
  if(still||fraction===1){
   opticTweens.splice(i,1);
   opticDepth.settle(a);
  }
 }
 if(cameraTween){
  const f=still?1:Math.max(0,Math.min(1,(time-cameraTween.time)/520)),ease=f*f*(3-2*f);
  yaw=cameraTween.yaw0+(cameraTween.yaw1-cameraTween.yaw0)*ease;
  pitch=cameraTween.pitch0+(cameraTween.pitch1-cameraTween.pitch0)*ease;
  overheadBlend=THREE.MathUtils.lerp(cameraTween.blend0,cameraTween.blend1,ease);
  if(f===1)cameraTween=null;
  updateCamera();
 }
 for(const p of componentGroup.children)for(const c of p.children)if(c.userData.spin)c.rotation.y=still?0:(time-start)*.001;
 if(hintMarker.visible)hintMarker.scale.setScalar(still?1:1+.07*Math.sin(animationTime*.006));
 hintVisuals.update(animationTime,still);
 refreshPointerProjection();
 const forecast=activeForecast();
 const path=forecast?.path??null;
 lightContacts(path??currentResult);
 showReceiverBadges(forecast,placementTarget());
 showProjectedPath(path,still?0:time*.001);
 laserVisuals?.preview(path);
 guideGroup.visible=!path;
 const alignment=placementTarget();
 const gate=alignment?draggedPiece??selected:keyboardCursor.visible?keyboardOccupant():pointedPortal;
 portals.show(currentResult,pieces,desktopOptics.matches?gate:null,alignment??gate,
  alignment?forecast?.portalSegments??null:currentResult?.segments);
 placementGuide.setCell(portals.count?null:alignment);
 const staticLighting=still||(graphicsMode==='auto'?autoLevel:graphicsMode)==='performance';
 collectorField.align(alignment,staticLighting?-1:time*.001);
 visitors.update(sceneryDelta,camera.position,staticLighting||menu);
  vistas.update(sceneryDelta,staticLighting||menu);
 abutments.update(sceneryDelta,staticLighting||menu,currentResult?.active,currentResult?.total);
 opticIllumination.setTime(staticLighting?0:time*.001);
 if(captionTile||alignment&&(placingByCell()||draggedPiece))updatePlacementCaption(alignment,forecast);
 selectionReticle.update(animationTime,still);
 laserVisuals?.update(still?0:time*.001);
 if(audioEnabled&&!menu){
  const sceneAudio=orbitalScene.isVisible()?orbitalScene.acoustics:
   shipyard.isVisible()?shipyard.acoustics:campaignArt.acoustics;
  soundscape.frame(camera,cameraTarget,sceneAudio,skyMeteor.mesh,still);
 }
 const elapsedWin=(time-victorySince)*.001;
 const easeOut=winPending&&victoryFX&&!still&&desktopGame&&!cameraTop&&!cameraTween&&!inspection.active&&
  !down&&!trayGesture&&elapsedWin>0&&elapsedWin<.62?
  1-.017*Math.sin(Math.PI*elapsedWin/.62)**2:1;
 if(celebrationZoom!==easeOut){
  celebrationZoom=easeOut;updateCamera();
 }
 if(victoryFX && (still||!victoryFX.update(elapsedWin))){
  victoryFX.dispose();victoryFX=null;
 }
 // ── Level transition fog+exposure animation ──
 if(levelTransition){
  const lt=levelTransition;
  const elapsed=still?lt.duration:time-lt.start;
  const half=lt.duration/2;
  if(elapsed<half){
   // Phase 1: fog in, exposure down
   const f=elapsed/half;
   const ease=f*f;
   scene.fog.density=lt.fogFrom+(lt.fogPeak-lt.fogFrom)*ease;
   cinematic.pass.uniforms.uExposure.value=1.0-0.35*ease;
  }else if(elapsed<lt.duration){
   // Phase 2: fog out, exposure up
   const f=(elapsed-half)/half;
   const ease=1-Math.pow(1-f,2);
   scene.fog.density=lt.fogPeak+(lt.fogTo-lt.fogPeak)*ease;
   cinematic.pass.uniforms.uExposure.value=0.65+0.35*ease;
  }else{
   scene.fog.density=lt.fogTo;
   cinematic.pass.uniforms.uExposure.value=1.0;
   levelTransition=null;
  }
 }
 if(debugEnabled)renderer.info.reset();
 fixedOptics?.settle(opticTweens.length>0);
 deckReflection.prepare(renderer,camera,deckMembership,currentResult,opticTweens.length>0,
  pieces,laserVisuals?.highlightedRoute,laserVisuals?.contrast);
 relief.prepare(composer);
 const clippedDepth=opticDepth.prepare(opticTweens);
 try{composer.render()}
 finally{
  if(clippedDepth){
   clippedDepth.scissorTest=false;
   clippedDepth.scissor.set(0,0,clippedDepth.width,clippedDepth.height);
  }
 }
 drawnStill=still;
 sceneDirty=false;
 drawnForecast=still?forecast:null;
 drawnTarget=still?alignment:null;
 drawnPortal=still?pointedPortal:null;
 if($('scene').hasAttribute('data-pending')){
  delete $('scene').dataset.pending;
  launch.firstFrame();
 }
 // The DOM overlay and WebGL frame must publish the same camera projection.
 syncBoardOverlay();
 if(debugEnabled)debugFrames++;
}
function setHintMarker(focus){
 hintMarker.visible=Boolean(focus);
 if(focus)hintMarker.position.copy(vec(focus.x,focus.y,.055));
}
function pickGuidedPiece({kind,pieceId},focus){
 if(guidedStage!==3||currentResult?.won)return;
 const part=pieces.find(p=>p.id===pieceId);
 if(!part||Boolean(part.inTray)!==(kind==='place'))return;
 if(part.inTray)selectFromTray(part);
 else select(part);
 if(kind==='move'&&!relocation)toggleRelocation();
 if(phoneBoard.matches&&cameraTop)refreshOverheadLayout(focus);
}
// Put the keyboard cursor on the verified tile. Never move or turn an
// optic here. Enter / Q / E remain explicit, undoable player gestures.
function aimGuidedPiece(hint){
 if(!desktopOptics.matches||guidedStage!==3||activeScreen()||down||trayGesture||
    cameraTween||won)return false;
 const target=guideTarget(hint,pieces,selected);
 if(!target)return false;
 const {part,x,y}=target;
 closeReceiver();
 if(part.inTray){
  if(selected!==part)selectFromTray(part);
 }else{
  const moving=hint.action.kind==='move';
  if(selected!==part||(!moving&&relocation))select(part);
  if(moving&&!relocation)toggleRelocation();
 }
 keyboardCell={x,y};
 renderer.domElement.focus({preventScroll:true});
 setKeyboardCursor(true);
 return true;
}
desktopOptics.addEventListener('change',()=>{if(guidedStage)refreshHintGuide()});
function showHintGuide(hint,reveal=false){
 invalidateScene();
 const guide=$('hint-guide'),copy=$('hint-guide-copy');
 const exact=guidedStage===3&&hint?.verified&&hint.instruction;
 const compact=!!exact&&desktopOptics.matches;
 guideForecast=exact?hint.forecast:null;
 const outcome=previewLabel(guideForecast,language);
 const body=compact?hint.instruction:guidedStage===3?(exact?[hint.instruction,hint.reason,outcome]
   .filter(Boolean).join(' '):''):(hint?.body??'');
 guide.classList.toggle('guided-action',compact);
 const focus=body&&hint?(hint.focus??hint.area??hint.crystal):null;
 const changed=focus&&(focus.x!==guidedFocus?.x||focus.y!==guidedFocus?.y);
 guidedFocus=focus;
 guide.hidden=!body;
 $('hint-guide-title').textContent=hint?.alternative?(language==='pl'?'TWÓJ WARIANT':'YOUR ROUTE'):t(language,guidedStage===3||!guidedStage?'hintGuideTitle':'hintType'+guidedStage);
 if(copy.textContent!==body){
  // Keep the two coordinates on one line even on a narrow phone.
  copy.replaceChildren(...body.split(/(\(\d+, \d+\))/).map((text,index)=>{
   if(index%2===0)return text;
   const pair=document.createElement('span');
   pair.textContent=text;
   return pair;
  }));
 }
 hintControls.show(exact?hint:null,selected,relocation,language,reveal,compact,outcome);
 setHintMarker(body&&guidedStage>1?hint?.focus:null);
 hintVisuals.show(body?hint:null,activeEnvironment?.region??activeEnvironment?.deck);
 // Follow a new verified destination. Ordinary redraws leave manual panning alone.
 if(focus&&(reveal||changed)&&phoneBoard.matches&&cameraTop&&overheadZoom.current<defaultZoom-.1)
  refreshOverheadLayout(focus);
}
function refreshHintGuide(reveal=false){
 const hint=guidedStage&&!currentResult?.won?hintForBoard(guidedStage):null;
 showHintGuide(hint,reveal);
}
function renderHints(){
 const root=$('hint-steps');
 if(!root)return;
 syncCheckpoint();
 root.replaceChildren();
 const level=levels[levelIndex];
 const known=hintBook.current();
 let exactHint=null,experimentFocus=null,adapted=false;
 for(let step=1;step<=hintCount;step++){
  // Built-in prose sets up a puzzle; a state-aware verified plan then reveals
  // one concrete next action, never a fabricated move.
  const authored=step<3&&level.hints?.[step-1]?
   hintFor(level,language,step):null;
  const dynamic=hintForBoard(step);
  const hint=dynamic.verified?dynamic:(authored||dynamic);
  if(hint.alternative)adapted=true;
  if(!hint)continue;
  if(step===2&&hint.verified)experimentFocus=hint.focus;
  if(step===3&&hint.instruction)exactHint=hint;
  const block=document.createElement('section');block.className='hint-step';
  const header=document.createElement('div');
  header.className='eyebrow';
  const stageTitle=step===3?t(language,'hintGuideTitle'):t(language,'hintType'+step);
  header.textContent=t(language,'hintStep',{step})+' · '+(step===3&&hint.alternative?(language==='pl'?'TWÓJ WARIANT':'YOUR ROUTE'):stageTitle);
  if(step<3){
   const pin=document.createElement('button');
   pin.type='button';pin.className='pin-clue';
   pin.textContent=language==='pl'?'Przypnij':'Pin';
   pin.setAttribute('aria-label',pin.textContent+' · '+t(language,'hintStep',{step}));
   pin.onclick=()=>pinHint(step);
   header.append(pin);
  }
  const copy=document.createElement('p');copy.textContent=hint.body;
  block.append(header,copy);root.appendChild(block);
 }
 offeredGuide=exactHint?known:null;
 $('hint-show-move').hidden=!offeredGuide;
 if(guidedStage)refreshHintGuide();
 else setHintMarker(exactHint?.focus??experimentFocus);
 $('hint-badge').textContent=hintCount+'/3';
 syncWalletUI();
 const next=hintCount;
 const cost=HINT_COSTS[next]??0;
 const needsVerified=next===2&&!known;
 const canBuy=next<3&&wallet.balance>=cost&&!needsVerified;
 const button=$('reveal-hint');
 button.textContent=t(language,hintCount===0?'hintReveal':'hintAgain');
 button.hidden=next===3;
 button.disabled=!canBuy;
 const help=$('hint-cost');
 help.textContent=next===3?'':needsVerified?t(language,'hintNeedVerified'):
  cost===0?t(language,'hintCostFree'):
  wallet.balance<cost?t(language,'creditsRequired'):t(language,'hintCostPaid',{cost});
 const status=$('hint-analysis-status');
 status.textContent=adapted?(language==='pl'?'Zapisany wariant dla Twojego układu.':'A prepared route for your layout.'):
  known&&hintCount?(language==='pl'?'Pokazuję sprawdzoną trasę. Inne rozwiązania też są możliwe.':'Showing a verified route. Other solutions may exist.'):'';
 const skip=$('skip-level');
 skip.classList.toggle('hidden',levelIndex>=levels.length-1);
 skip.textContent=language==='pl'?'Pomiń bez opłat →':'Skip for free →';
 $('hint-title').nextElementSibling.textContent=language==='pl'?
  'Przypnij radę do planszy. Będzie się zmieniać razem z Twoim układem.':
  'Pin a clue to the board. It updates as you play.';
}
if(startsInGame){closeScreen('main-menu',false);enterGame(false)}
setLanguage(language);
// Apply the persisted GPU preset before loading the first puzzle or any GLB.
// Previously only interactive quality changes updated the environment.
applyGraphicsQuality();
if(campaignPreference!=='demo'&&campaignPack(campaignPreference))switchCampaign(campaignPreference);
else load(Number.isFinite(saved)?Math.min(Math.max(Math.trunc(saved),0),levels.length-1):0);
syncCampaignTabs();
syncWalletUI();
requestAnimationFrame(animate);
for(const button of $('main-menu').querySelectorAll('button'))button.disabled=false;
if(!startsInGame)openMainMenu();
// For QA / external validation, expose read-only state and import API.
window.chromatron={
 getLayoutState:()=>({boardFocus:$('app').classList.contains('board-focus'),missionOpen:$('app').querySelector('.mission').classList.contains('drawer-open'),toolOpen:$('app').querySelector('.tool-panel').classList.contains('drawer-open')}),
 getState:()=>({level:levelIndex,pieces:pieces.map(p=>({...p})),selectedId:selected?.id??null,placementMode,result:{...currentResult,received:[...currentResult.received]}}),
 getVisualStats:()=>({reducedMotion:reducedMotion.matches,nextBoardQuality,portalLinks:portals.count,projectedSpans:activeForecast()?.path?.spans.length??0,
  canvasWidth,canvasHeight,visitors:visitors.stats(),vista:vistas.name(),abutments:abutments.name(),pierDetail:abutments.detail(),
  sceneHeight:composer.renderTarget1.height,shadowsEnabled:renderer.shadowMap.enabled,bloomEnabled:bloomPass.enabled,
  postEnabled:cinematic.pass.enabled,frameLimit:Number(video.fps)||0,
  placementCell:placementTarget()&&{x:placementTarget().x,y:placementTarget().y,occupied:placementTarget().occupied,
   modelVisible:Boolean(previewModel?.parent.visible&&previewModel.visible)},
  incidentColors:laserVisuals?.incidentColors??[],incidentLegs:laserVisuals?.incidentLegs??0,
  dimmedEdges:activeForecast()?.path?.dim.size??0,receiverChanges:activeForecast()?.changes.length??0,reliefSamples:relief.samples,deckReflectionSize:deckReflection.size,deckCaptures:deckReflection.captures,shadowResolution:key.shadow.mapSize.x,sceneWidth:composer.renderTarget1.width,courtModels:componentGroup.children.filter(g=>g.children[0]?.children[0]?.userData.court).length,precisionModels:componentGroup.children.filter(g=>g.children[0]?.children[0]?.userData.precision).length,
 environment:{biome:activeEnvironment.id,status:sceneryStatus(),visible:usesNewArt()},activeOpticTweens:opticTweens.length,componentRebuilds,selectionVisible:selectionReticle.root.visible,selectionPieceId:selectionReticle.root.userData.pieceId??null,selectedVisualAngle:componentGroup.children.find(g=>g.userData.piece?.id===selected?.id)?.children.find(c=>c.userData.motionHead)?.rotation.y??null,qualityMode:graphicsMode,effectiveQuality:graphicsMode==='auto'?autoLevel:graphicsMode,antialiasing:graphicsProfile.antialias,planarReflections:componentGroup.children.flatMap(c=>{const out=[];c.traverse(obj=>{if(obj.isReflector)out.push(obj)});return out}).length,pixelRatio:renderer.getPixelRatio(),beamSegments:currentResult?.segments?.length||0,absorberHits:currentResult?.boundaryHits?.length||0,absorberStructure:collectorField.getStats(),beamGeometryDrawCalls:laserVisuals?.geometryStats?.drawCalls??0,beamDynamicLights:laserVisuals?.dynamicLightCount??0,photonSystems:beamGroup.children.filter(c=>c.isPoints).length,guideObjects:guideGroup.children.length,contactShadowInstances:opticShadows.mesh.count,blossomActive:Boolean(victoryFX),selectedType:selected?.type||null}),
 projectCell(x,y,height=0){const v=vec(x,y,height).project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2}},
 inspectPointer(clientX,clientY){
  const cell=cellAt(clientX,clientY);
  const h=placementMode&&selected?.inTray&&cell?cell:hit(clientX,clientY);
  const c=classifyClick(h,selected,placementMode);
  return {cell,hit:h?.piece?{pieceId:h.piece.id,pieceType:h.piece.type}:h,intent:c.action,selectedId:selected?.id??null,placementMode}
 },
 loadLevels(json){const next=loadLevelBundle(json);const count=switchLevelPack(next);toast(t(language,'imported',{count}));return count},
 getPuzzleTools:()=>({packId:currentPackId,levelKey:currentLevelKey(),credits:wallet.balance,unlocked:hintCount,verifiedSolution:!!hintBook?.current(),checkingLayout:false,alternative:!!hintBook?.current()?.alternative,solverStatus:'offline'}),
 getLevelAtlas:()=>getLevelAtlas(),
 getCampaign:()=>currentCampaign(),switchCampaign,
 getCampaignInfo:()=>({campaign:currentCampaign(),total:levels.length,chapters:[]}),
 setLanguage,getLanguage:()=>language,getHints:()=>hintCount
};

if(debugEnabled){
 renderer.info.autoReset=false;
 const backend=adapter.raw;
 window.__debug=Object.freeze({
  loadLevel(n){
   return Number.isInteger(n)&&n>=1&&n<=levels.length&&load(n-1,{silentIntro:true,allowLocked:true});
  },
  getLevelCount:()=>levels.length,
  getLevelState:()=>({...window.chromatron.getState(),number:levelIndex+1,campaign:currentCampaign(),
   theme:activeEnvironment.id,artScene:activeEnvironment.scene??activeEnvironment.id,
   pilotStatus:sceneryStatus(),
   completed:solved.includes(levelIndex)}),
  setTheme(name){
   if(name!==null&&!getCampaignWorld(name))return false;
   debugTheme=name;
   levelTransition=null;
   cinematic.pass.uniforms.uExposure.value=1;
   applyLevelEnvironment();
   rebuildPieces();
   return true;
  },
  freezeAnimations(freeze,{onDemand=false}={}){
   invalidateScene();
   debugFrozen=Boolean(freeze);
   manualFrames=debugFrozen&&onDemand;
   if(debugFrozen)hideLevelIntro();
  },
  renderStill(){if(manualFrames)renderFrame(performance.now())},
  renderPreviewAt(seconds){
   if(!Number.isFinite(seconds)||seconds<0)throw new RangeError('Expected non-negative preview time');
   manualFrames=true;
   debugFrozen=false;
   renderFrame(seconds*1000);
  },
  applyMove({index,x,y,rot,inTray=false}={}){
   const part=pieces[index];
   if(!Number.isInteger(index)||!part||!movable.has(part.type))return false;
   if(inTray){
    if(part.inTray)return false;
    select(part);
    returnToTray();
    return true;
   }
   if(!Number.isInteger(rot)||rot<0||rot>7||!isFreeCell(pieces,part,x,y))return false;
   select(part);
   if(part.inTray||part.x!==x||part.y!==y)return move(x,y,true,rot);
   if(part.rot===rot||desktopOptics.matches&&isPortal(part))return false;
   rotate(rot-part.rot);
   return true;
  },
  isSolved:()=>Boolean(currentResult?.won),
  getAmbientMotion(){
   const tender=world.getObjectByName('Survey_tender');
   const dish=world.getObjectByName('Tracking_reflector');
   const tracker=world.getObjectByName('Sun_tracker');
   const rotor=world.getObjectByName('Habitat_rotor');
   const calibration=activeEnvironment?.id==='sanctuary'?world.getObjectByName('Calibration_Pivot'):null;
   const pivot=tracker?.getWorldPosition(new THREE.Vector3()).project(camera);
   const meteor=skyMeteor.mesh;
   const head=meteor.visible?meteor.material.uniforms.head.value.clone().multiplyScalar(100)
    .add(camera.position).project(camera):null;
   return {tender:tender?.position.toArray(),dish:dish?.quaternion.toArray(),calibrationAngle:calibration?.rotation.x??null,
    ...campaignArt.getMotionTimes(),
    cargoGantryTravel:shipyard.getGantryTravel(),
    relay:tracker&&rotor?{angle:rotor.rotation.y,tilt:tracker.rotation.x,
     x:(pivot.x+1)*innerWidth/2,y:(1-pivot.y)*innerHeight/2}:null,
    meteor:head?{x:(head.x+1)*innerWidth/2,y:(1-head.y)*innerHeight/2,
     intensity:meteor.material.uniforms.intensity.value}:null};
  },
  getSceneryOcclusion(){
   const name=isKepler()?orbitalArt.en:activeEnvironment?.en;
   const scenery=world.children.find(node=>node.visible&&node.name===name);
   if(!scenery)return [];
   scene.updateMatrixWorld(true);
   const meshes=[];
   scenery.traverseVisible(node=>{if(node.isMesh)meshes.push(node)});
   collectorField.group.traverseVisible(node=>{if(node.isInstancedMesh)meshes.push(node)});
   // A sphere around a harbour floor can surround the entire camera.
   // Reject only world bounds outside each finite segment, then keep the
   // exact Three.js triangle test, including rays starting inside a box.
   const bounds=meshes.map(node=>{
    if(node.isSkinnedMesh||node.morphTargetInfluences)return null;
    const shape=node.isInstancedMesh?node:node.geometry;
    if(node.isInstancedMesh||!shape.boundingBox)shape.computeBoundingBox();
    return shape.boundingBox.clone().applyMatrix4(node.matrixWorld).expandByScalar(.001);
   });
   const edge=new THREE.Vector3(),candidates=[];
   const sight=new THREE.Raycaster();
   const hits=[];
   for(let y=0;y<GRID;y++)for(let x=0;x<GRID;x++){
    const delta=vec(x,y,.11).sub(camera.position);
    sight.far=delta.length()-.04;
    sight.set(camera.position,delta.normalize());
    candidates.length=0;
    for(let i=0;i<meshes.length;i++){
     const box=bounds[i];
     if(!box||box.containsPoint(camera.position)||
        (sight.ray.intersectBox(box,edge)&&edge.distanceTo(camera.position)<=sight.far))
      candidates.push(meshes[i]);
    }
    const blocker=sight.intersectObjects(candidates,false)[0];
    if(blocker)hits.push({x,y,object:blocker.object.name});
   }
   return hits;
  },
  getStats:()=>({fps:measuredFps,frames:debugFrames,drawCalls:renderer.info.render.calls,
   triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,
   geometries:renderer.info.memory.geometries,pixelRatio:renderer.getPixelRatio(),backend,
   quality:graphicsMode==='auto'?autoLevel:graphicsMode}),
  resetLevel:()=>resetLevel(true),undo,redo,
  switchCampaign
 });
}
launch.menuReady();
