import {doorLight,thresholdLight,lightEntry} from './court-entries.js';
import {mountCourtLife} from './court-life.js';
import {courtRadiance,storeys,bouncedLight} from './court-radiance.js';
import {turnDial,sillGlow} from './court-dials.js';
import {primeShore,frameBank} from './court-depth.js';
import {articulate,staticShadow} from './scenic-joints.js';
import {mountCorners,cornerLight,lightCorner,penumbra,pulse} from './court-corners.js';
import {animateCanopy} from './court-canopies.js';
import {roofCut,roofing} from './court-roofs.js';
import {mountBeacons} from './court-beacons.js';
import {mountWorkshop,stageLight,shafts} from './court-workshops.js';
import {flight,wisps} from './court-weather.js';
import {groundField,courses,ground,shoreField,shallows} from './court-ground.js';
import {softenCourtSun,perspective,foliage,ashlar,timber,brushed,lampLight,lightHall} from './court-light.js';
import {createVentPlumes} from './landmark-surfaces.js';
import {loadSurfaceSample} from './panel-surface.js';
import {createScenicProbe,reflectedSurvey} from './scenic-probe.js';

// The camera and water use world metres. Read the actual coastline (not a
// circular approximation) from the same colour/height field as the reflection.
const water=`
 vec2 flow=shore.xz*vec2(.068,.102);
 vec2 chop=relief(flow+vec2(.012,-.014)*tide).rg-.5;
 vec2 wave=relief(flow*2.7+chop*.22+vec2(.019,.024)*tide).rg-.5;
 vec2 slope=chop*.24+wave*.105;
 vec2 coast=shore.xz/96.+.5;
 float shoal=0.;
 for(int i=0;i<4;i++){
  vec2 stepUV=vec2(i<2?1.:-1.,i%2==0?1.:-1.)*.007;
  float floorY=texture2D(scenicProbe,coast+stepUV+slope*.023).a*31.875-27.;
  shoal+=.25*smoothstep(-6.67,-6.11,floorY)*probeReady;
 }
 float curl=sin(dot(shore.xz,vec2(2.4,-3.3))+wave.y*3.1+tide*1.41);
 float foam=shoal*(.21+smoothstep(.09,.32,wave.r+.085*curl));
 diffuseColor.rgb*=clamp(.84+chop.r*.83+wave.g*.55,.39,1.52);
 float wash=sin(shore.x*3.1+shore.z*5.7+wave.g*5.+tide*1.6);
 diffuseColor.rgb+=vec3(.27,.47,.44)*foam*(.83+.39*wash);
 float glint=smoothstep(.77,1.,wash)*smoothstep(.18,.37,chop.r+wave.g);
 diffuseColor.rgb+=vec3(.27,.52,.62)*glint;
 diffuseColor.rgb+=vec3(.09,.15,.18)*smoothstep(.24,.45,wave.g+chop.r*.58);`;

// The wake samples the actual hull poses, including the sign of the yaw.
// Distances follow a tapered hull instead of an expanding circle.
const wakes=`
 for(int boat=0;boat<2;boat++){
  vec4 hull=moorings[boat];
  vec2 axis=vec2(cos(hull.z),-sin(hull.z));
  vec2 relative=(shore.xz-hull.xy)/hull.w;
  vec2 local=vec2(dot(relative,axis),dot(relative,vec2(-axis.y,axis.x)));
  float abeam=abs(local.y);
  float taper=1.-smoothstep(.15,3.8,abs(local.x));
  float d=abeam-.62*taper;
  float width=.23+wave.g*.23;
  float crest=sin(d*18.-tide*3.7+chop.r*2.7);
  float froth=(1.-smoothstep(.0,width,abs(d-.18)*.40))*(.6+.4*crest);
  diffuseColor.rgb*=1.-.49*taper*(1.-smoothstep(0.,1.16,abeam));
  diffuseColor.rgb+=vec3(.39,.61,.62)*froth*(1.-smoothstep(1.7,3.64,abs(local.x)));
 }`;

const reflection=`
 #ifdef USE_SHADOWMAP
 vec3 eye=normalize(cameraPosition-shore);
 vec3 ray=reflect(-eye,normalize(vec3(slope.x,1.,slope.y)));
 vec3 reflected=localReflection(shore+vec3(0.,.21,0.),ray,fogColor*.45);
 float fresnel=1.-clamp(abs(eye.y),0.,1.);
 outgoingLight=mix(outgoingLight,reflected,probeReady*(.43+.34*fresnel*fresnel));
 // A long broken path toward the sun rather than uniformly bright glitter.
 vec3 halfSun=normalize(eye+hazeSun);
 float facet=clamp(dot(halfSun,normalize(vec3(slope.x,1.,slope.y))),0.,1.);
 float sheen=pow(facet,32.)*(.12+.76*smoothstep(.02,.25,chop.r+.5*wave.y));
 outgoingLight+=daylight*sheen*(.3+.38*glint)*(1.-.63*shoal);
 #endif`;

// The spill channels are several metres ABOVE sea level. Do not sample
// the sea-bed probe in them. Falling strands and eddies share one clock.
const runningWater=`
 vec2 run=shore.xz*vec2(.71,.32);
 run.y+=tide*.36;
 float fall=smoothstep(.02,.5,abs(dFdy(shore.y))+abs(dFdx(shore.y)));
 float caustic=relief(run).r+relief(run.yx*1.67+vec2(.21*tide,0.)).g;
 float light=sin(shore.y*12.+tide*16.+shore.z*8.);
 diffuseColor.rgb*=.57+.48*caustic+.28*light*fall;
 diffuseColor.rgb+=vec3(.18,.37,.45)*smoothstep(1.19,1.52,caustic+fall*.23*light);`;

const weathering=`
 vec2 p=shore.xz+shore.y*vec2(.43,.58);
 vec3 patina=relief(p*.073).rgb-.5;
 vec3 grain=relief(p*.29+patina.rg*.18).rgb-.5;
 diffuseColor.rgb*=clamp(1.+patina.r*.59+grain.g*.51+grain.r*.44,.43,1.5);
 diffuseColor.rgb*=mix(vec3(.39,.61,.66),vec3(1.),smoothstep(-6.9,-5.64,shore.y));`;

// For a low, manually rotated camera, cut away only fragments in front
// of the projected playable square. Background and overhead views are intact.
const clearance=`
 if(shore.y>.02 && cameraPosition.y>shore.y){
  vec2 onTable=shore.xz+(shore.xz-cameraPosition.xz)*shore.y/(cameraPosition.y-shore.y);
  if(max(abs(onTable.x),abs(onTable.y))<10.15)discard;
 }`;

// The pivot is specified in the same frame as the exported quay. Changing
// the object transforms, rather than only vertex positions, also moves shadows.
function mechanics(THREE,group,region){
 const wheels=[],trains=[];
 group.traverse(part=>{
  if(!part.isMesh)return;
  const name=part.material.name;
  if(name.startsWith('Train ')||name==='Train'){
   trains.push(part);
   // A shadow baked at the station would stay on the tracks after departure.
   part.castShadow=false;
  }
  const motion=/^(Flywheel|Axle|Wing|Rib) (\d)$/.exec(name);
  if(!motion)return;
  const index=Number(motion[2]),a=index*Math.PI/2;
  const mill=region==='springs',exchanger=region==='steam'&&index===2;
  // The new south pump is driven from the canal side of its drum.
  const radius=17.92+(exchanger?1.52:mill?-2.24:-2.12);
  const pivot=new THREE.Vector3(-radius*Math.sin(a),7.78+(exchanger?2.504:mill?3.78:3.11),-radius*Math.cos(a));
  const axis=new THREE.Vector3(Math.sin(a),0,Math.cos(a));
  wheels.push({part,pivot,axis,rate:(mill?.53:exchanger?.64:.29)*(index%2?-1:1)});
  part.castShadow=false;
 });
 if(!trains.length&&!wheels.length)return;
 return seconds=>{
  for(const {part,pivot,axis,rate} of wheels){
   part.quaternion.setFromAxisAngle(axis,rate*seconds);
   part.position.copy(pivot).applyQuaternion(part.quaternion).negate().add(pivot);
  }
  for(const train of trains)train.position.x=26*Math.sin(.28*seconds-.72);
 };
}

// The ink contours use the real hard edges, once per source geometry.
// Only the buildings get the screen print. Lines never cross the playing grid.
const borders=new WeakMap();
function outline(THREE,part){
 let edges=borders.get(part.geometry);
 if(!edges){
  edges=new THREE.EdgesGeometry(part.geometry,42);
  borders.set(part.geometry,edges);
 }
 const ink=new THREE.LineBasicMaterial({color:0x100a25,transparent:true,opacity:.77,depthWrite:false});
 ink.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 shore;\n'+frameBank(shader.vertexShader).replace(
   '#include <begin_vertex>','#include <begin_vertex>\n shore=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 shore;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',clearance+'\n#include <opaque_fragment>');
 };
 part.material.polygonOffset=true;
 part.material.polygonOffsetFactor=1;
 part.material.polygonOffsetUnits=1;
 part.add(new THREE.LineSegments(edges,ink));
}

const printed=`
 // Three bands of light, overprinted with a rotated dot screen.
 float luma=max(dot(outgoingLight,vec3(.2126,.7152,.0722)),.012);
 float stop=.053+.16*smoothstep(.094,.108,luma)+.35*smoothstep(.32,.35,luma);
 vec2 press=mat2(.866,.5,-.5,.866)*gl_FragCoord.xy/6.;
 float dots=1.-smoothstep(.17,.305,length(fract(press)-.5));
 float shade=1.-smoothstep(.11,.38,luma);
 outgoingLight*=mix(1.,clamp(stop/luma,.61,1.42),.81)* (1.-.56*dots*shade);
 outgoingLight=mix(vec3(.005,.002,.021),outgoingLight,smoothstep(.004,.036,luma));`;

function dress(material,kind,time,relief,probe,ink,wind=''){
 const boats=kind==='water'&&probe.moorings;
 const cut=kind==='stone'&&material.name==='Masonry'&&probe.blocks;
 const metal=probe.metals.has(material.name.replace(/^Moving \w+ /,''));
 const wood=material.name==='Cedar'&&!metal;
 const windows=material.name==='Windows';
 const enamel=kind==='actor'||kind==='cloth'||kind==='fixture'||kind==='canopy'||kind==='corner'||kind==='hall'||kind==='entry';
 const bulb=material.name==='Radiant'||material.name==='Guidance'||material.name.endsWith(' Prism')||windows;
 const illuminate=probe.lit&&!bulb;
 const byCorner=kind==='corner'||(kind==='sill'&&!bulb);
 const atEntry=kind==='entry'||kind==='sill'&&!bulb||kind==='stone'&&['Terrace','Masonry','Moss'].includes(material.name);
 const mapped=kind==='stone'||kind==='water';
 if(metal){
  material.roughness=material.name==='Gold'?.26:.37;
  material.metalness=material.name==='Gold'?.63:.36;
 }
 if(bulb)material.emissiveIntensity=probe.dusk?2.16:1.04;
 const holo=material.name==='Moving Koi Holo';
 const roof=material.name==='Roof';
 const finish=kind==='sill'?probe.region+'-'+material.name:'';
 material.customProgramCacheKey=()=>['courtyard',kind,ink,!!boats,!!cut,metal,wood,bulb,illuminate,holo,roof,windows,atEntry,finish].join(':');
 material.onBeforeCompile=shader=>{
  shader.uniforms.tide=time;
  if(atEntry)shader.uniforms.doorTint=probe.doorTint;
  if(byCorner)shader.uniforms.quayLight=probe.quayLight;
  shader.uniforms.coastSample=relief;
  shader.uniforms.skyTint=probe.skyTint;
  shader.uniforms.hazeSun=probe.hazeSun;
  shader.uniforms.stage=probe.stage;
  shader.uniforms.stageTint=probe.stageTint;
  shader.uniforms.daylight=probe.daylight;
  if(!bulb)Object.assign(shader.uniforms,probe.radiance);
  if(roof)Object.assign(shader.uniforms,probe.roof);
  if(illuminate)Object.assign(shader.uniforms,probe.lamps);
  if(mapped){
   Object.assign(shader.uniforms,probe.terrain);
   shader.uniforms.course={value:courses(probe.region,material.name)};
  }
  if(kind==='water'){
   shader.uniforms.scenicProbe=probe.scenicProbe;
   shader.uniforms.probeReady=probe.probeReady;
   if(boats)shader.uniforms.moorings=boats;
  }
  const header='uniform float tide; varying vec3 shore;\n'+(enamel?'varying vec2 response;\n':'');
  shader.vertexShader=header+frameBank(shader.vertexShader).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   ${enamel?'response=uv;':''}
   ${wind}
   #ifdef USE_INSTANCING
    shore=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #else
    shore=(modelMatrix*vec4(transformed,1.)).xyz;
   #endif
   ${kind==='sail'?`
    float belly=1.-abs(clamp((shore.y+1.34)*.38,-1.,1.));
    float wind=.15*sin(tide*1.82+shore.z*.51)+.058*sin(tide*3.11+shore.x*2.17);
    transformed.xz+=vec2(-.83,.56)*belly*wind;
   `:''}
   ${kind==='leaves'?`
    float breeze=sin(shore.z*1.7+tide*1.21+sin(shore.x*.62+tide*.54));
    transformed.x+=.052*breeze+.018*sin(shore.y*3.+tide*2.17);
    transformed.z+=.029*sin(shore.x*2.1+tide*.92);`:''}
  `);
  if(kind==='sill')turnDial(shader,probe.region,material.name);
  shader.fragmentShader=header+`
   uniform sampler2D coastSample;
   uniform vec3 skyTint,hazeSun,daylight,stageTint;
   uniform vec4 stage;
   ${atEntry?'uniform vec3 doorTint;':''}
   ${byCorner?'uniform vec4 quayLight;':''}
   ${bulb?'':storeys}
   ${roof?'uniform vec2 roofPitch; uniform vec3 roofProfile;':''}
   ${mapped?shoreField:''}
   ${illuminate?'uniform vec4 lampSite[4]; uniform vec3 lampTint;':''}
   vec4 relief(vec2 st){
    vec2 uv=1.-abs(mod(st,2.)-1.);
    return textureGrad(coastSample,uv,dFdx(st),dFdy(st));
   }
   ${kind==='water'?reflectedSurvey:''}
   ${boats?'uniform vec4 moorings[2];':''}
  `+softenCourtSun(shader.fragmentShader).replace('#include <color_fragment>',`
   #include <color_fragment>
   ${byCorner?pulse:''}
   ${kind==='water'?water+(boats?wakes:''):clearance+(kind==='runoff'?runningWater:kind==='detail'||kind==='sail'||enamel?'':weathering)}
   ${cut?ashlar:wood?timber:''}
   ${roof?roofing:''}
   ${kind==='stone'?ground:kind==='water'?shallows:''}
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   ${bulb?'totalEmissiveRadiance*=diffuseColor.rgb;':''}
   ${windows?`
    // One bank of windows brightens together. The clock continues to be
    // the same one used by the quay. No independent timers or point lights.
    float floorKey=floor(shore.y*0.67+0.28);
    float lit=sin(.36*tide+floorKey*5.6+dot(shore.xz,vec2(.042,.073)));
    totalEmissiveRadiance*=.13+.84*smoothstep(-.76,.08,lit);
   `:''}
   ${kind==='sill'&&bulb?sillGlow(probe.region):''}
  `).replace('#include <opaque_fragment>',`
   ${kind==='water'?reflection:''}
   ${kind==='leaves'?foliage:''}
   ${metal?brushed:''}
   ${bulb?'':bouncedLight}
   ${illuminate?lampLight:''}
   ${byCorner?penumbra:''}
   ${atEntry?thresholdLight:''}
   ${shafts}
   ${holo?'outgoingLight*=.79+.41*sin(shore.y*31.-tide*3.);':''}
   ${ink?printed:''}
   ${perspective}
   #include <opaque_fragment>
  `);
  // The moving miniatures carry per-face roughness and metalness in
  // TEXCOORD_0. Keep one instanced draw across sailcloth and fittings.
  if(kind==='stone')shader.fragmentShader=shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.31,min(.82,apronWear));`);
  if(enamel)shader.fragmentShader=shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=response.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=response.y;');
  if(kind==='canopy')animateCanopy(shader);
  if(kind==='entry')lightEntry(shader);
  if(kind==='hall'){
   lightHall(shader);
   articulate(shader,time);
  }
  if(kind==='corner')lightCorner(shader);
 };
}

export function mountCourt(THREE,record,source,actors,beacons,district,bearings,ridge,canopy,hall){
 const {root,definition,scenicTime}=record;
 const group=source.clone(true);
 if(district)group.add(district.clone(true));
 if(ridge)group.add(ridge.clone(true));
 if(canopy)group.add(canopy.clone(true));
 if(hall)group.add(hall.clone(true));
 group.name=definition.en+' · court';
 group.position.set(...definition.models[0][1]);
 const probe=createScenicProbe(THREE,definition.id).uniforms;
 probe.region=definition.region;
 const [width,length,depth,rib,stagger]=roofCut(probe.region);
 probe.roof={
  roofPitch:{value:new THREE.Vector2(width,length)},
  roofProfile:{value:new THREE.Vector3(depth,rib,stagger)}
 };
 probe.doorTint=doorLight(THREE,definition.region);
 probe.terrain=groundField(THREE,definition.region);
 probe.radiance=courtRadiance(THREE,definition.region,definition.dusk);
 probe.skyTint={value:new THREE.Color(definition.haze)};
 probe.hazeSun={value:new THREE.Vector3(...definition.rig.sun).normalize()};
 Object.assign(probe,stageLight(THREE,definition));
 probe.blocks=['rome','japan','nordic','greece'].includes(definition.region);
 probe.lit=Boolean(beacons);
 probe.dusk=definition.dusk;
 probe.metals=new Set(['Gold','Inlay']);
 if(definition.region==='cyber'||definition.region==='steam'){
  for(const name of ['Cedar','Masonry','Roof','Lacquer','Cornice','Enamel','Train','Train dark'])
   probe.metals.add(name);
 }
 if(definition.region==='greece'){
  record.wakes=[new THREE.Vector4(0,0,0,1),new THREE.Vector4(0,0,0,1)];
  probe.moorings={value:record.wakes};
 }
 const relief={value:null};
 loadSurfaceSample(THREE,'slate').then(sheet=>{relief.value=sheet});
 group.traverse(part=>{
  if(!part.isMesh)return;
  const mat=part.material=part.material.clone();
  if(mat.name==='Landmark'){
   part.castShadow=part.receiveShadow=true;
   part.customDepthMaterial=staticShadow(THREE);
   dress(mat,'hall',scenicTime,relief,probe,definition.region==='ink');
   return;
  }
  if(mat.name==='Canopy'){
   // The textile panels and the moving machinery share a single draw.
   // Use their baked cavities, as the cached shadows stay fixed at rest.
   mat.side=THREE.DoubleSide;
   part.castShadow=false;
   part.receiveShadow=true;
   part.frustumCulled=false;
   dress(mat,'canopy',scenicTime,relief,probe,definition.region==='ink');
   return;
  }
  const leaf=/^(Foliage|Leaves|Petals|Flowers|Frond|Bud|Blossom|Sprays)$/.test(mat.name);
  const sea=mat.name==='Water';
  if(sea&&!mat.transparent&&mat.depthWrite){
   // The sea is the first opaque finish exported by the court. Defer its
   // reflection and foam until the board, quays and islands have depth.
   // With equal depth the shore used to win, so keep that tie-break.
   part.renderOrder=60;
   mat.depthFunc=THREE.LessDepth;
  }
  const stream=mat.name==='Surf'||mat.name==='Runoff';
  const sail=mat.name.startsWith('Sail ');
  part.castShadow=!sea&&!stream&&!['Light','Skyline','Windows'].includes(mat.name);
  part.receiveShadow=true;
  // The roof aprons, snow and woven sail panels are single sheets.
  if(sail||leaf||['Roof','Silk','Snow','Lacquer'].includes(mat.name))mat.side=THREE.DoubleSide;
  if(mat.name==='Light'&&definition.region!=='cyber')mat.emissiveIntensity*=definition.dusk?1.95:.57;
  const stone=['Terrace','Basalt','Masonry','Moss','Cedar','Snow','Strata'].includes(mat.name);
  const kind=sea?'water':stream?'runoff':sail?'sail':leaf?'leaves':stone?'stone':'detail';
  const ink=definition.region==='ink'&&!sea;
  if(ink&&['Ink','Lacquer','Gold','Roof','Masonry','Cornice'].includes(mat.name))outline(THREE,part);
  dress(mat,kind,scenicTime,relief,probe,ink);
 });
 primeShore(THREE,group,clearance,definition.region);
 if(definition.region==='steam'){
  // Two chimney flues per boiler, expressed in the same local quay frame.
  const scale=1.84,mouths=[];
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
   for(const u of [-4.2,4.2])mouths.push([(u*c-18.56*s)/scale,14.74/scale,-(u*s+18.56*c)/scale]);
  }
  const plumes=createVentPlumes(THREE,scenicTime,mouths,new THREE.Color(.83,.73,.68));
  plumes.material.defines.CLEAR_TABLE=1;
  plumes.name='Boiler steam';
  plumes.scale.setScalar(scale);
  group.add(plumes);
 }
 const workshop=mountWorkshop(THREE,group);
 const town=mechanics(THREE,group,definition.region);
 let lastPose;
 record.exhibit=seconds=>{
  if(seconds===lastPose)return;
  lastPose=seconds;
  town?.(seconds);
  workshop(seconds);
 };
 root.add(group);
 if(actors)mountCourtLife(THREE,record,actors,(mat,wind)=>
  dress(mat,wind?'cloth':mat.name==='Enamel'?'actor':'detail',scenicTime,relief,probe,definition.region==='ink',wind));
 if(beacons)probe.lamps=mountBeacons(THREE,record,beacons,
  mat=>dress(mat,'fixture',scenicTime,relief,probe,definition.region==='ink'),clearance);
 const wall=bearings?.getObjectByName('Sill_'+definition.region);
 if(wall){
  probe.quayLight=cornerLight(THREE,probe);
  mountCorners(THREE,record,bearings,mat=>dress(mat,'corner',scenicTime,relief,probe,definition.region==='ink'));
  // The foot rests on the same 8.30 m ledge as the bottom step.
  // All four sides use a single set of Blender buffers and baked cavities.
  const pose=new THREE.Matrix4();
  function install(part,kind){
   const mat=part.material.clone();
   dress(mat,kind,scenicTime,relief,probe,definition.region==='ink');
   const band=new THREE.InstancedMesh(part.geometry,mat,4);
   band.name=kind==='entry'?part.name:wall.name+' · '+mat.name;
   band.castShadow=mat.name!=='Radiant';
   band.receiveShadow=true;
   for(let i=0;i<4;i++){
    const yaw=i*Math.PI/2;
    pose.makeRotationY(yaw).setPosition(-10.405*Math.sin(yaw),-3.70,-10.405*Math.cos(yaw));
    band.setMatrixAt(i,pose.multiply(part.matrixWorld));
   }
   root.add(band);
  }
  wall.updateMatrixWorld(true);
  wall.traverse(part=>{if(part.isMesh)install(part,'sill')});
  const entry=bearings.getObjectByName('Entry_'+definition.region);
  if(entry?.isMesh){
   entry.updateMatrixWorld(true);
   install(entry,'entry');
  }
 }
 if(actors)flight(THREE,record,actors,mat=>dress(mat,'detail',scenicTime,relief,probe,false));
 if(district)wisps(THREE,record,clearance);
}
