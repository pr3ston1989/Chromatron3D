import {createIncidentStrip,incidentChain,tracePath,linkedLegs} from './incident-light.js';
import {lightField} from './analysis.js';
import {createBeamBatcher} from './beam-batching.js';
import {boardContrast} from './board-contrast.js';
import {beamMaterial,beamSpans} from './beam-profile.js';
import {edgeId,spanCoverage} from './beam-forecast.js';
import {DX,DY} from './optics.js';
import ports from './optic-ports.json' with {type:'json'};
const flareTextureCache=new WeakMap();

// A pool of refracted light below each live crystal. Batch all wavelengths
// in one transparent pass, even when the point-light budget is zero.
function receiverPools(THREE,parent,targets,palette,point,crowding){
 if(!targets.length)return;
 const vertices=[],uv=[],colors=[];
 for(const {x,y,color} of targets){
  const c=new THREE.Color(palette[color]),p=point(x,y,.032);
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){
   vertices.push(p.x+u*1.14,p.y,p.z+v*1.14);
   uv.push(u,v);
   colors.push(c.r,c.g,c.b);
  }
 }
 const geometry=new THREE.BufferGeometry();
 for(const [name,array,size] of [['position',vertices,3],['uv',uv,2],['spectrum',colors,3]])
  geometry.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
 const material=new THREE.ShaderMaterial({
  depthWrite:false,transparent:true,toneMapped:false,blending:THREE.AdditiveBlending,
  uniforms:{uPool:{value:1-.51*crowding}},
  vertexShader:`
   attribute vec3 spectrum;
   varying vec3 hue;
   varying vec2 offset;
   void main(){
    hue=spectrum;offset=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 hue;
   varying vec2 offset;
   uniform float uPool;
   void main(){
    float r=length(offset);
    vec2 dir=offset/max(r,.001);
    // The projected cut of the gemstone: eight narrow faces return
    // a broken arc of light with a broader, soft coloured footprint.
    float fold=abs(2.*pow(abs(dir.x*dir.x-dir.y*dir.y),2.)-1.);
    float facet=pow(fold,5.);
    float spread=max(r-.45,0.);
    float halo=exp(-17.*spread*spread)*(.36+.32*facet);
    float focus=r-.545-.047*fold;
    float rim=exp(-420.*focus*focus);
    float ray=facet*exp(-43.*(r-.65)*(r-.65));
    vec3 caustic=hue*(.46*halo+.46*rim+.25*ray)+vec3(.16)*rim*facet;
    gl_FragColor=vec4(caustic,uPool*(1.-smoothstep(.76,1.,r)));
   }`
 });
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='receiver-caustics';mesh.renderOrder=6;parent.add(mesh);
 return material.uniforms.uPool;
}

/**
 * One reusable GPU lens-flare texture for the lifetime of the renderer.
 * A wheel turn updates beam geometry, not an entire new GPU texture upload.
 */
export function getLaserFlareTexture(THREE){
 const cached=flareTextureCache.get(THREE);
 if(cached)return cached;
 const flareData=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const r=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);
  const i=(y*64+x)*4;
  const center=Math.exp(-r*r*22),outer=Math.exp(-r*r*4.5);
  flareData[i]=255;flareData[i+1]=255;flareData[i+2]=255;
  flareData[i+3]=Math.round(255*Math.min(1,center*.75+outer*.35));
 }
 const flareTexture=new THREE.DataTexture(flareData,64,64,THREE.RGBAFormat);
 flareTexture.minFilter=flareTexture.magFilter=THREE.LinearFilter;
 flareTexture.needsUpdate=true;
 flareTexture.colorSpace=THREE.SRGBColorSpace;

 flareTextureCache.set(THREE,flareTexture);
 return flareTexture;
}

/**
 * Cinematic additive laser renderer. Physical ray routing still comes exclusively
 * from src/optics.js; this module never affects puzzle mechanics.
 *
 * A camera-facing filament, optical halo and diffuse deck reflection
 * separate the beam from its environment. Glows at interactions
 * and carefully budgeted dynamic point lights connect the beam to the world.
 */
export function renderLaserFX(THREE, parent, segments, pieces, received, palette, point, lightingProfile={}, boundaryHits=[], links=null) {
 let read;
 const drawnSegments=boundaryHits.length?segments.concat(boundaryHits):segments;
 const materials=new Map(), flicker=[];
 const snowLight=mask=>mask===7&&lightingProfile.biome==='frost';
 const beamBatcher=createBeamBatcher(THREE,parent);
 const activePieces=pieces.filter(p=>!p.inTray);
 const positions=new Map(activePieces.map(p=>[p.x+','+p.y,p]));
 const spans=beamSpans(drawnSegments,positions);
 // A bank of white lasers can illuminate most of the board twice (direct
 // scatter and post bloom). Meter unique lit edges after additive mixing.
 // Ease off just the surplus radiance from three to eight full white rows.
 // Count illuminated *physical* intervals, not repeated paths of a loop.
 // Densely packed crystals also reflect light, even on a short laser run.
 const contrast=boardContrast(spans,activePieces,received.size);
 const {crowding}=contrast;
 const whiteLength=spans.reduce((sum,s)=>s.color===7?
  sum+Math.max(Math.abs(s.nx-s.x),Math.abs(s.ny-s.y)):sum,0);
 const load=Math.max(0,Math.min(1,(whiteLength-45)/75));
 const whiteExposure=1-.78*load*load*(3-2*load);
 function material(mask,layer){
  const key=mask+':'+layer;
  if(!materials.has(key))materials.set(key,beamMaterial(THREE,palette[mask],layer,
   lightingProfile.surfaceGlow??.22,mask===7?whiteExposure:1,crowding,snowLight(mask)));
  return materials.get(key);
 }
 const flareTexture=getLaserFlareTexture(THREE);
 function flare(x,y,color,scale,opacity=.48,at=point(x,y,.78),impact=null){
  const m=new THREE.SpriteMaterial({
   map:flareTexture,color:new THREE.Color(palette[color]),transparent:true,
   depthWrite:false,depthTest:true,toneMapped:false,opacity,blending:THREE.AdditiveBlending
  });
  const sprite=new THREE.Sprite(m);
  sprite.position.copy(at);
  sprite.scale.setScalar(scale);sprite.renderOrder=12;parent.add(sprite);
  flicker.push({sprite,scale,impact,opacity:opacity*(1-.38*crowding)});
  m.opacity=opacity*(1-.38*crowding);
 }
 // Shader ribbons are assembled in shared GPU buffers instead of
 // allocating one mesh per ray segment. Color/layer still define materials.
 function contact(x,y,dir){
  const p=positions.get(x+','+y);
  if(!p||!ports[p.type])return null;
  const depth=ports[p.type][(dir-(p.rot??0)+8)%8];
  // Open through-bores have no glass surface. Their metal collars still
  // scatter light onto the board beyond the edge of the mounting foot.
  const scale=lightingProfile.opticScale??1;
  return {glass:depth==null?null:depth*scale,foot:.58*scale};
 }
 function trimAperture(x,y,nx,ny,a,b){
  const source=positions.get(x+','+y);
  if(source?.type!=='laser'||DX[source.rot]!==Math.sign(nx-x)||DY[source.rot]!==Math.sign(ny-y))return;
  const distance=a.distanceTo(b);
  if(distance>0)a.lerp(b,Math.min(1,.427*(lightingProfile.opticScale??1)/distance));
 }
 function ends(s){
  const a=point(s.x,s.y,.78),b=point(s.nx,s.ny,.78);
  trimAperture(s.x,s.y,s.nx,s.ny,a,b);
  trimAperture(s.nx,s.ny,s.x,s.y,b,a);
  return [a,b];
 }
 for(const s of spans){
  const [a,b]=ends(s);
  const dir=DX.findIndex((dx,i)=>dx===Math.sign(s.nx-s.x)&&DY[i]===Math.sign(s.ny-s.y));
  const first=contact(s.x,s.y,dir),last=contact(s.nx,s.ny,(dir+4)%8);
  const glass=[first?.glass,last?.glass];
  const start=point(s.x,s.y,.78),end=point(s.nx,s.ny,.78);
  const tile=start.distanceTo(end)/Math.max(Math.abs(s.nx-s.x),Math.abs(s.ny-s.y));
  const coverage=spanCoverage(s,start.distanceTo(a)/tile,end.distanceTo(b)/tile);
  beamBatcher.addRibbon(a,b,snowLight(s.color)?.36:.246,'camera',material(s.color,'filament'),9,glass,coverage);
  beamBatcher.addRibbon(a,b,.89,'camera',material(s.color,'halo'),8,glass,coverage);
  // This light is on the deck plane. Parallax separates it from the
  // suspended filament as the player lowers the camera.
  a.y=b.y=.037;
  beamBatcher.addRibbon(a,b,1.33,'horizontal',material(s.color,'floor'),5,[first?.foot,last?.foot],coverage);
 }
 const laserGeometryStats=beamBatcher.flush();

 // Directional moving photons reveal how the light travels, especially with
 // several mirrors. A single GPU points draw call handles the entire board.
 const photonStarts=[],photonEnds=[],photonColors=[],photonPhases=[],photonSizes=[];
 const usedSegments=beamSpans(drawnSegments,positions,true).slice(0,120);
 for(let i=0;i<usedSegments.length;i++){
  const seg=usedSegments[i];
  const [a,b]=ends(seg);
  for(let n=0;n<2;n++){
   photonStarts.push(...a.toArray());
   photonEnds.push(...b.toArray());
   const c=new THREE.Color(palette[seg.color]);
   photonColors.push(c.r,c.g,c.b);
   photonPhases.push(((i*0.61803398875+n*.47)%1+1)%1);
   photonSizes.push(n===0?2.8:1.8);
  }
 }
 let photons=null;
 if(photonPhases.length){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(photonStarts,3));
  geo.setAttribute('aDestination',new THREE.Float32BufferAttribute(photonEnds,3));
  geo.setAttribute('aColor',new THREE.Float32BufferAttribute(photonColors,3));
  geo.setAttribute('aPhase',new THREE.Float32BufferAttribute(photonPhases,1));
  geo.setAttribute('aSize',new THREE.Float32BufferAttribute(photonSizes,1));
  const mat=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
   blending:THREE.AdditiveBlending,
   uniforms:{uTime:{value:0}},
   vertexShader:`
    attribute vec3 aDestination;
    attribute vec3 aColor;
    attribute float aPhase;
    attribute float aSize;
    uniform float uTime;
    varying vec3 vColor;
    void main(){
     float progress=fract(uTime*2.8/max(length(aDestination-position),.5)+aPhase);
     vec3 p=mix(position,aDestination,progress);
     vec4 eye=modelViewMatrix*vec4(p,1.0);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(aSize*90.0/max(1.0,-eye.z),1.5,9.5);
     vColor=aColor;
    }
   `,
   fragmentShader:`
    varying vec3 vColor;
    void main(){
     float d=length(gl_PointCoord-vec2(.5))*2.0;
     float hot=exp(-d*d*13.0);
     float haze=exp(-d*d*3.3);
     float alpha=min(1.0,.88*hot+.26*haze);
     gl_FragColor=vec4(vColor*(.61*hot+.29*haze)+vec3(.035)*hot,alpha);
    }
   `
  });
  photons=new THREE.Points(geo,mat);
  photons.renderOrder=11;
  photons.frustumCulled=false;
  parent.add(photons);
 }
 // A handful of real point lights let surrounding metallic tiles respond to
 // the laser wavelength. Bound the cost for integrated laptop GPUs.
 const maxBeamLights=Math.max(0,Math.min(4,Number.isFinite(lightingProfile.maxBeamLights)?lightingProfile.maxBeamLights:4));
 const maxOpticLights=Math.max(0,Math.min(9,Number.isFinite(lightingProfile.maxOpticLights)?lightingProfile.maxOpticLights:9));
 // Route lights illuminate empty tiles. A lamp over an instrument is close
 // enough to wash out its colour index, and contacts already have their own FX.
 const lightPath=segments.filter(({nx,ny})=>!positions.has(nx+','+ny));
 const glowLights=Math.min(maxBeamLights,lightPath.length);
 const stride=Math.max(1,Math.floor(lightPath.length/Math.max(1,glowLights)));
 for(let i=0;i<glowLights;i++){
  const s=lightPath[i*stride];
  const l=new THREE.PointLight(new THREE.Color(palette[s.color]),s.color===7?5.5*Math.sqrt(whiteExposure):5.5,4.3,2);
  l.position.copy(point(s.nx,s.ny,1.65));
  parent.add(l);
 }
 let lightBudget=0;
 for(const piece of activePieces){
  if(piece.type==='laser'){
   const muzzle=point(piece.x,piece.y,.78);
   const forward=point(piece.x+DX[piece.rot],piece.y+DY[piece.rot],.78).sub(muzzle).normalize();
   muzzle.addScaledVector(forward,.515*(lightingProfile.opticScale??1));
   flare(piece.x,piece.y,piece.color,.86,.69,muzzle);
   if(lightBudget<Math.min(5,maxOpticLights)){
    lightBudget++;
    const light=new THREE.PointLight(new THREE.Color(palette[piece.color]),3.2,4,2);
    light.position.copy(point(piece.x,piece.y,.85));parent.add(light);
   }
  }
 }
 // ── Wall-impact VFX: glow halos, point lights & GPU spark particles ──
 // Collect all wall-impact points (board edges + wall pieces)
 const impactPoints=[];
 for(const hit of boundaryHits){
  const impactPos=point(hit.nx,hit.ny,.78);
  const beamDir=new THREE.Vector3(hit.nx-hit.x,0,hit.ny-hit.y).normalize();
  impactPoints.push({pos:impactPos,dir:beamDir,color:hit.color});
  // Keep the contact on the collector legible; the field itself lights up.
  flare(hit.nx,hit.ny,hit.color,.55,.37,impactPos,edgeId(hit.x,hit.y,hit.nx,hit.ny));
  // Budget-limited point light per impact
  if(lightBudget<maxOpticLights){
   lightBudget++;
   const l=new THREE.PointLight(new THREE.Color(palette[hit.color]),4,3.4,2);
   l.position.copy(impactPos);parent.add(l);
  }
 }
 // Wall-piece impacts get the same treatment
 const litTargets=new Set(),wallContacts=new Map();
 for(const s of segments){
  const piece=positions.get(s.nx+','+s.ny);
  if(!piece||piece.type==='laser')continue;
  if(piece.type==='target'){
   if(received.get(piece.id)!==piece.color||litTargets.has(piece.id))continue;
   litTargets.add(piece.id);
   flare(piece.x,piece.y,piece.color,1.65,.23,point(piece.x,piece.y,1.214));
   if(lightBudget<maxOpticLights){
    lightBudget++;
    const l=new THREE.PointLight(new THREE.Color(palette[piece.color]),5.4,5,2);
    l.position.copy(point(piece.x,piece.y,1));parent.add(l);
   }
  }else if(piece.type==='wall'){
   const key=[s.x,s.y,s.nx,s.ny].join(',');
   const contact=wallContacts.get(key);
   if(contact)contact.color|=s.color;
   else wallContacts.set(key,{...s});
  }
 }
 for(const {x,y,nx,ny,color} of wallContacts.values()){
  // All eight throats have the same radius at the optical axis. Keep the
  // flash just in front of the glass, including on the four diagonals.
  const dir=new THREE.Vector3(nx-x,0,ny-y).normalize();
  const reach=.404;
  const pos=point(nx,ny,.78).addScaledVector(dir,-reach);
  impactPoints.push({pos,dir,color});
  const key=edgeId(x,y,nx,ny);
  flare(nx,ny,color,.82,.76,pos,key);
  flare(nx,ny,color,1.82,.21,pos,key);
  if(lightBudget<maxOpticLights){
   lightBudget++;
   const l=new THREE.PointLight(new THREE.Color(palette[color]),3.4,3.2,2);
   l.position.copy(pos).addScaledVector(dir,-.23);l.position.y=1.13;parent.add(l);
  }
 }
 // ── GPU spark particle system for all impacts ──
 let sparks=null;
 if(impactPoints.length){
  const SPARKS_PER_IMPACT=20;
  const totalSparks=impactPoints.length*SPARKS_PER_IMPACT;
  const sparkOrigins=new Float32Array(totalSparks*3);
  const sparkVelocities=new Float32Array(totalSparks*3);
  const sparkColors=new Float32Array(totalSparks*3);
  const sparkPhases=new Float32Array(totalSparks);
  const sparkLifetimes=new Float32Array(totalSparks);
  let si=0;
  for(const imp of impactPoints){
   const c=new THREE.Color(palette[imp.color]);
   // Reflect direction: sparks fly back from the wall
   const reflect=imp.dir.clone().negate();
   for(let n=0;n<SPARKS_PER_IMPACT;n++){
    const idx=si*3;
    sparkOrigins[idx]=imp.pos.x;
    sparkOrigins[idx+1]=imp.pos.y;
    sparkOrigins[idx+2]=imp.pos.z;
    // Random spray around reflected direction
    const spread=0.7+Math.random()*1.3;
    const angle=(Math.random()-.5)*Math.PI*.85;
    const upKick=0.5+Math.random()*2.0;
    sparkVelocities[idx]=reflect.x*spread+Math.sin(angle)*0.9;
    sparkVelocities[idx+1]=upKick;
    sparkVelocities[idx+2]=reflect.z*spread+Math.cos(angle)*0.9;
    sparkColors[si*3]=c.r;
    sparkColors[si*3+1]=c.g;
    sparkColors[si*3+2]=c.b;
    sparkPhases[si]=Math.random();
    sparkLifetimes[si]=0.35+Math.random()*0.55;
    si++;
   }
  }
  const sparkGeo=new THREE.BufferGeometry();
  sparkGeo.setAttribute('position',new THREE.Float32BufferAttribute(sparkOrigins,3));
  sparkGeo.setAttribute('aVelocity',new THREE.Float32BufferAttribute(sparkVelocities,3));
  sparkGeo.setAttribute('aColor',new THREE.Float32BufferAttribute(sparkColors,3));
  sparkGeo.setAttribute('aPhase',new THREE.Float32BufferAttribute(sparkPhases,1));
  sparkGeo.setAttribute('aLifetime',new THREE.Float32BufferAttribute(sparkLifetimes,1));
  const sparkMat=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
   blending:THREE.AdditiveBlending,
   uniforms:{uTime:{value:0}},
   vertexShader:`
    attribute vec3 aVelocity;
    attribute vec3 aColor;
    attribute float aPhase;
    attribute float aLifetime;
    uniform float uTime;
    varying vec3 vColor;
    varying float vAlpha;
    void main(){
     float cycle=aLifetime*1.3;
     float t=mod(uTime*0.9+aPhase*cycle,cycle);
     float life=clamp(t/aLifetime,0.0,1.0);
     // Ballistic trajectory: pos + vel*t + 0.5*gravity*t^2
     vec3 p=position+aVelocity*t+vec3(0.0,-3.8,0.0)*0.5*t*t;
     // Dampen lateral velocity over time
     p.xz=position.xz+aVelocity.xz*t*(1.0-life*0.4);
     p.y=position.y+aVelocity.y*t-3.8*0.5*t*t;
     vec4 eye=modelViewMatrix*vec4(p,1.0);
     gl_Position=projectionMatrix*eye;
     // Sparks start bright and small, grow slightly, then fade
     float sizePulse=mix(2.5,4.5,life*0.3)*smoothstep(0.0,0.05,life);
     gl_PointSize=clamp(sizePulse*65.0/max(1.0,-eye.z),1.0,8.0);
     // Hot white core fading to beam color
     vColor=mix(vec3(1.0),aColor,smoothstep(0.0,0.35,life));
     vAlpha=(1.-smoothstep(.7,1.,life))*smoothstep(0.0,0.04,life);
    }
   `,
   fragmentShader:`
    varying vec3 vColor;
    varying float vAlpha;
    void main(){
     float d=length(gl_PointCoord-vec2(0.5))*2.0;
     float core=exp(-d*d*16.0);
     float glow=exp(-d*d*4.0);
     float alpha=vAlpha*(0.9*core+0.35*glow);
     if(alpha<0.01)discard;
     gl_FragColor=vec4(vColor*(2.2*core+0.7*glow),alpha);
    }
   `
  });
  sparks=new THREE.Points(sparkGeo,sparkMat);
  sparks.renderOrder=13;
  sparks.frustumCulled=false;
  parent.add(sparks);
 }
 const pool=receiverPools(THREE,parent,activePieces.filter(p=>p.type==='target'&&litTargets.has(p.id)),palette,point,crowding);
 if(pool)laserGeometryStats.drawCalls++;
 const lamps=parent.children.filter(x=>x.isPointLight).map(light=>[light,light.intensity*(1-.35*crowding)]);
 let activePath=null,strip=null,legs=[],litRoute=[];
 const baseCalls=laserGeometryStats.drawCalls;
 function syncExposure(){
  // Move previews compare against the real, unisolated field. Restore
  // inspection after the preview ends, without changing tracer state.
  const inspecting=!activePath&&legs.length>0;
  if(strip)strip.mesh.visible=inspecting;
  laserGeometryStats.drawCalls=baseCalls+Number(inspecting);
  for(const [key,mat] of materials){
   mat.uniforms.uVisibility.value=inspecting?(key.endsWith(':filament')?.115:.045):1;
  }
  if(pool)pool.value=(1-.51*crowding)*(inspecting?.26:1);
  for(const [light,base] of lamps)light.intensity=base*(inspecting?.27:1);
  if(photons)photons.visible=!activePath&&!inspecting;
  if(sparks)sparks.visible=!activePath&&!inspecting;
  for(const {sprite,opacity,impact} of flicker){
   sprite.material.opacity=opacity*(inspecting?.19:1);
   if(impact!==null)sprite.visible=!activePath?.dim.has(impact);
  }
 }
 syncExposure();
 return {
  geometryStats:laserGeometryStats,contrast,
  get highlightedRoute(){return strip?.mesh.visible?litRoute:null},
  get incidentColors(){return strip?.mesh.visible?legs[0].bands.slice():[]},
  get incidentLegs(){return strip?.mesh.visible?legs.length:0},
  inspect(source,target,leg=0,choices=[],linked=-1){
   if(source&&links)read??=lightField(activePieces,segments);
   legs=links?tracePath(read,links,source,target,choices):incidentChain(segments,activePieces,source,target);
   if(legs.length){
    strip??=createIncidentStrip(THREE,parent,point,palette);
    const current=legs[leg]??legs[0];
    if(links&&current.bands.some(c=>c!==current.bands[0])){
     current.twins=linkedLegs(read,links,current);
    }
    litRoute=strip.set(legs,leg,current.twins?.[linked]);
   }
   syncExposure();
   return legs;
  },
  preview(path){
   if(activePath===path)return;
   activePath=path;
   beamBatcher.dimEdges(path?.dim);
   syncExposure();
  },
  dynamicLightCount:parent.children.filter(x=>x.isPointLight).length,
  update(seconds){
   if(strip?.mesh.visible)strip.update(seconds);
   if(photons)photons.material.uniforms.uTime.value=seconds;
   if(sparks)sparks.material.uniforms.uTime.value=seconds;
   for(const f of flicker){
    const pulse=1+.055*Math.sin(seconds*7+f.sprite.position.x*.4);
    f.sprite.scale.setScalar(f.scale*pulse);
   }
  },
  dispose(){
   // The small flare DataTexture is intentionally reused between wheel turns.
   // Temporary materials and geometries are owned/disposed by the beam group.
  }
 };
}
