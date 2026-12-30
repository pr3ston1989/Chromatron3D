import {washFor} from './sky-wash.js';
import {galleryProfile} from './gallery-light.js';
import {deckUniforms,signalLight} from './deck-reflection.js';

// Blender's linear sample packs tone, roughness and the two surface slopes.
// A piece cut from the sheet covers one logical cell. Projecting it in metres
// also works on the campaign GLBs, which ship without UVs on their top faces.
const samples=new Map(), surfaces=new WeakMap();
const finishes={
 slate:    {contrast:.50,metal:.12},
 limestone:{contrast:.43,metal:.06},
 alloy:    {contrast:.30,metal:.48},
 frost:    {contrast:.38,metal:.11},
 ceramic:  {contrast:.31,metal:.08}
};
const families={
 observatory:'ceramic',heliostat:'limestone',grotto:'slate',frost:'frost',
 forge:'alloy',abyss:'ceramic',sanctuary:'slate',shipyard:'alloy',kepler:'alloy',
 scrap:'alloy',moss:'limestone',ice:'frost',crystal:'slate'
};

export function loadSurfaceSample(THREE,kind){
 if(!samples.has(kind)){
  const url=new URL(`../assets/materials/deck/${kind}.png`,import.meta.url);
  samples.set(kind,new THREE.TextureLoader().loadAsync(url.href).then(texture=>{
   texture.colorSpace=THREE.NoColorSpace;
   texture.minFilter=THREE.LinearMipmapLinearFilter;
   texture.anisotropy=4;
   return texture;
  }).catch(()=>{samples.delete(kind);return null}));
 }
 return samples.get(kind);
}

const surfaceSample=`
 vec2 grid=panelXZ/1.30;
 vec2 cell=floor(grid+.5);
 vec2 local=grid-cell;
 vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973)+.127);
 seed+=dot(seed,seed.yzx+33.33);
 seed=fract((seed.xxy+seed.yzz)*seed.zyx);
 float turn=step(.68,seed.z);
 vec2 cut=mix(local,local.yx,turn)*.40;
 vec2 sheetUV=.21+seed.xy*.58+cut;
 // Compute derivatives before the discontinuity between independently cut
 // panels. Otherwise the mip sampler blurs a strip along every joint.
 vec2 dx=dFdx(grid)*.40,dy=dFdy(grid)*.40;
 vec4 sheet=textureGrad(panelSample,sheetUV,mix(dx,dx.yx,turn),mix(dy,dy.yx,turn));
 float field=1.-step(9.75,max(abs(panelXZ.x),abs(panelXZ.y)));
 float strength=field*panelReady;
 // Let the glaze turn satin in busy areas. Do not touch the actual
 // colour filaments, tile boundaries, selection or placement rings.
 float traffic=0.;
 if(crowding>.001 && field>0.){
  float localLoad=texture2D(beamDensity,(grid+7.5)/15.).r;
  traffic=crowding*(.28+.72*localLoad);
 }
 vec2 fromJoint=(.5-abs(local))*1.30;
 vec2 footprint=max(fwidth(panelXZ),vec2(.0001));
 vec2 bevel=1.-smoothstep(vec2(panelInset+.012)-footprint*.5,
                           vec2(panelInset+.068)+footprint*.5,fromJoint);
 vec2 slope=mix(sheet.ba,sheet.ab,turn)*2.-1.;
 float detail=1.-.55*smoothstep(.052,.135,max(footprint.x,footprint.y));
 vec2 relief=strength*(slope*detail*panelRelief*(1.-.7*traffic)+sign(local)*bevel*.37);
 float lip=max(bevel.x,bevel.y);
 // Mipmaps already average the stone pigment. Attenuate its subpixel relief
 // separately so the broad mineral pattern survives in the full-board view.
 // A burnished bevel returns the key light. Darken the opposite edge
 // slightly so that a joint reads as a cut, even with shadows disabled.
 float facingLip=dot(bevel*sign(local),vec2(.65,-.35));
 diffuseColor.rgb*=1.+strength*((sheet.r-.5)*panelContrast+(seed.z-.5)*.10+
                     .065*lip+.37*facingLip*detail);
 // When the cut in the Blender mesh projects to less than one render pixel,
 // carry its remaining coverage onto the tile lip. The station already draws
 // its own antialiased joint (zero inset).
 vec2 jointPixels=fromJoint/footprint;
 vec2 missing=1.-smoothstep(vec2(.35),vec2(1.35),jointPixels);
 missing*=smoothstep(vec2(panelInset),vec2(panelInset*2.+.001),footprint);
 float seamInk=max(missing.x,missing.y)*step(.001,panelInset);
 diffuseColor.rgb*=1.-field*.32*seamInk;
 // Four recessed alignment sockets at the junctions of the five-cell
 // sections. Their centres stay off the playable centres of all 225 tiles.
 float aaPanel=max(.009,.55*max(footprint.x,footprint.y));
 float datum=length(abs(panelXZ)-vec2(3.25));
 float socket=1.-smoothstep(.186-aaPanel,.186+aaPanel,datum);
 float ring=1.-smoothstep(.025,.025+aaPanel,abs(datum-.138));
 // A ruler on the outside edge of each tile. The longer middle tick
 // provides an axis reference even while the player orbits the board.
 vec2 rimDist=9.75-abs(panelXZ);
 vec2 tickWidth=mix(vec2(.038),vec2(.073),1.-step(vec2(.5),abs(cell.yx)));
 vec2 ticks=(1.-smoothstep(tickWidth-aaPanel,tickWidth+aaPanel,abs(local.yx)*1.3))
    *(1.-smoothstep(vec2(.204)+tickWidth-aaPanel,vec2(.204)+tickWidth+aaPanel,rimDist))
    *smoothstep(vec2(.090-aaPanel),vec2(.090+aaPanel),rimDist);
 float tick=max(ticks.x,ticks.y);
 // Scribe a fine channel along every fifth joint, with paired shallow
 // landings at the outer rail. Screen-space coverage keeps the partitions
 // visible under foreshortening without drawing lines through the cells.
 vec2 fifth=abs(abs(panelXZ)-vec2(3.25));
 vec2 division=1.-smoothstep(vec2(.022)+.20*footprint,vec2(.062)+.96*footprint,fifth);
 vec2 bracket=abs(fifth.yx+.38*rimDist-vec2(.22));
 vec2 land=(1.-smoothstep(vec2(.02),vec2(.065)+footprint.yx,bracket))
         *(1.-smoothstep(vec2(.34),vec2(.43),rimDist));
 float rule=max(division.x,division.y);
 diffuseColor.rgb*=1.-strength*.34*rule;
 float insetMetal=strength*max(max(socket,tick),max(land.x,land.y))*detail;
 diffuseColor.rgb*=1.-.63*insetMetal;
 diffuseColor.rgb+=strength*detail*ring*vec3(.18,.19,.20);
 // The sides of the tray occlude progressively more of the sky at the rim.
 float railDistance=min(rimDist.x,rimDist.y);
 diffuseColor.rgb*=1.-strength*(.21*(1.-smoothstep(.02,.7,railDistance))
                    +.13*(1.-smoothstep(.25,3.8,railDistance)));
`;

// Reflectance and blur radius in metres. Honed stone spreads the image
// further than sealed ice or the glazed panels of the undersea habitat.
export const polishByWorld={
 kepler:[.34,.075], observatory:[.34,.075], shipyard:[.42,.090],
 heliostat:[.26,.124], sanctuary:[.33,.092], grotto:[.39,.079],
 frost:[.46,.057], forge:[.31,.119], abyss:[.44,.065]
};
function attach(material,THREE){
 const state={kind:null,tex:{value:null},ready:{value:0},contrast:{value:0},inset:{value:0},relief:{value:1}};
 state.polish={value:null};
 state.centres={value:null};
 state.tint={value:null};
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'|cut-panel-'+state.world;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  Object.assign(shader.uniforms,deckUniforms(THREE),{galleryCentres:state.centres,galleryTint:state.tint,panelPolish:state.polish,panelSample:state.tex,panelReady:state.ready,
   panelContrast:state.contrast,panelInset:state.inset,panelRelief:state.relief});
  shader.vertexShader='varying vec2 panelXZ;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
   #include <worldpos_vertex>
   vec4 panelVertex=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   panelVertex=instanceMatrix*panelVertex;
   #endif
   panelXZ=(modelMatrix*panelVertex).xz;`);
  shader.fragmentShader=washFor(state.world)+signalLight+`
   varying vec2 panelXZ;
   uniform sampler2D panelSample;
   uniform sampler2D reflectedInstruments;
   uniform vec2 panelPolish;
   uniform vec3 galleryCentres,galleryTint;
   uniform float reflectionScale,crowding;
   uniform sampler2D beamDensity;
   uniform float panelReady, panelContrast, panelInset, panelRelief;
  `+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surfaceSample)
   .replace('#include <roughnessmap_fragment>',
    `#include <roughnessmap_fragment>
     float plateRoughness=max(sheet.g,(1.-panelRelief)*.87);
     plateRoughness=mix(plateRoughness,max(plateRoughness,.85),traffic);
     float polish=max(lip*detail*.72,insetMetal);
     roughnessFactor=mix(roughnessFactor,mix(plateRoughness,.27,polish),strength);`)
   .replace('#include <normal_fragment_maps>',
    '#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*vec3(relief.x,0.,relief.y));')
   .replace('#include <opaque_fragment>',`
    #if NUM_DIR_LIGHTS > 0
    {
     // Broad grazing return from the same key that lights the instruments.
     // Vary the width by polish and distance, never by animation time.
     vec3 keyWorld=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
     vec3 toEye=normalize(cameraPosition-vec3(panelXZ.x,0.,panelXZ.y));
     vec2 axis=normalize(keyWorld.xz+vec2(.0001));
     float band=dot(panelXZ,axis)+dot(toEye.xz,axis)*4.0-1.6;
     float gloss=1.-clamp(roughnessFactor,0.,1.);
     float aperture=exp(-mix(.025,.079,gloss)*band*band);
     float edgeLight=dot(sign(local)*bevel,axis);
     vec3 source=directionalLights[0].color;
     source/=max(.01,max(source.r,max(source.g,source.b)));
     float glint=detail*max(0.,edgeLight)*(.032+.086*aperture);
     outgoingLight*=1.-.14*strength*(1.-aperture);
     outgoingLight+=strength*source*(glint+aperture*(.018+.056*gloss));
    }
    #endif
    // Coloured spill at the rim, aligned with the actual light bays.
    // The tight reflection shifts with the eye, the diffuse pool stays put.
    if(railDistance<2.1 && strength>0.){
     bool side=rimDist.x<rimDist.y;
     float along=side?panelXZ.y:panelXZ.x;
     float eyeShift=(side?cameraPosition.z:cameraPosition.x)-along;
     float tilt=clamp(eyeShift/max(1.,cameraPosition.y),-1.,1.);
     vec3 dist=abs(abs(along-tilt*railDistance*.55)-galleryCentres);
     float nearest=min(dist.x,min(dist.y,dist.z));
     float apron=1.-smoothstep(.0,2.1,railDistance);
     float pool=exp(-1.27*nearest*nearest);
     float gloss=1.-clamp(roughnessFactor,0.,1.);
     float shine=exp(-6.3*nearest*nearest)*(.48+lip)*gloss;
     outgoingLight+=strength*apron*apron*(1.-insetMetal)*galleryTint*(.085*pool+.22*shine);
    }
    if(reflectionScale>0. && field>0.){
     // The return of the environment stays broad, faint and stationary.
     // Keep the central working area free of moving projections.
     float outer=smoothstep(4.2,9.7,max(abs(panelXZ.x),abs(panelXZ.y)));
     outgoingLight=skyWash(outgoingLight,vec3(panelXZ.x,0.,panelXZ.y),0.,outer*.37);
     vec3 sight=normalize(cameraPosition-vec3(panelXZ.x,0.,panelXZ.y));
     float grazing=1.-clamp(sight.y,0.,1.);
     float blur=panelPolish.y*(.72+roughnessFactor)*reflectionScale;
     float lod=log2(max(1.,blur));
     vec2 uv=.5+(panelXZ+relief*.066)*.05;
     vec4 image=textureLod(reflectedInstruments,uv,lod);
     // Keep the cut edges and inlays legible. Colour is premultiplied
     // before mip generation, including the transparent border.
     float gloss=panelPolish.x*(.47+grazing)*(1.-.77*lip)*(1.-insetMetal);
     outgoingLight+=gloss*(1.-.79*traffic)*(image.rgb-outgoingLight*image.a);
     // A short soft fan on the metal below each lit lens. Neither the
     // straight laser core nor an unlit crossing stains the adjacent tile.
     vec2 offset=local*1.30;
     float polishWidth=clamp((panelPolish.y-.05)*13.,0.,1.);
     vec3 signal=portLight(cell,offset+.024*relief,mix(33.,14.,polishWidth));
     float seat=length(offset);
     float fan=exp(-18.*(seat-.49)*(seat-.49));
     float edgeFade=1.-smoothstep(.505,.65,max(abs(offset.x),abs(offset.y)));
     outgoingLight+=signal*fan*edgeFade*(.21+.26*panelPolish.x)*(1.-insetMetal);
    }
    outgoingLight*=1.-traffic*(.48-.12*lip);
    #include <opaque_fragment>`);
 };
 material.needsUpdate=true;
 surfaces.set(material,state);
 return state;
}

export function applyPanelSurface(THREE,material,world,inset=.043){
 const kind=families[world]??'ceramic';
 const state=surfaces.get(material)??attach(material,THREE);
 if(state.world!==world){
  state.world=world;
  material.needsUpdate=true;
 }
 const {centres,tint}=galleryProfile(world);
 state.centres.value=centres;
 state.tint.value=tint;
 state.polish.value=polishByWorld[world]??polishByWorld.observatory;
 state.inset.value=inset;
 state.relief.value=({frost:.28,forge:.32,abyss:.32,sanctuary:.23,shipyard:.38})[world]??1;
 state.contrast.value=world==='frost'?.25:world==='sanctuary'?.20:finishes[kind].contrast;
 material.metalness=world==='forge'?.21:finishes[kind].metal;
 if(state.kind===kind)return;
 state.kind=kind;
 state.ready.value=0;
 loadSurfaceSample(THREE,kind).then(texture=>{
  if(state.kind!==kind)return;
  if(!texture){state.kind=null;return}
  state.tex.value=texture;state.ready.value=1;
 });
}
