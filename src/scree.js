import {washIndex} from './sky-wash.js';
import {galleryLamp} from './gallery-light.js';

// Shared by the offline terrain scan and the material hook. Keep vegetation,
// water, crystal tips and station parts out of the geological footprint.
export function isBedrock(id,name){
 return /-(range|outcrops|bedding)$/.test(id)||
  /^(Hillside (exposed|ochre)|Warm marl|Ravine olive|Wet basalt|Cleaved slate|Chalcedony|Calcite (lip|terrace|rim)|Banded flowstone|Vesicular host|Exposed tuff|Fractured slate|Banded chalcedony|Ochre cave|Calved|Serac|Cirque|Blue moraine|Polar (headwall|striated|windslab|dense)|Banded moraine|Fractured glacial|Glacier|Layered glacial|Shelf wind|Deep basalt|Fractured basalt|Oxide basalt|Hematite|Columnar basalt|Caldera (?!exposed)|Basalt clinker|Cinder fold|Reef wall|Reef encrusting|Scoured undercut|Bathyal marl|Settled foraminiferal|Carbonate bedding|Ferromanganese|Hydrothermal outcrop|Garden (dark basalt|manganese|mineral ledges|retaining stone)|Fallen lilac|Highland )/.test(name);
}

// Colours of loose deposits in linear light, before atmospheric attenuation.
const sediment={
 heliostat:[.215,.171,.067],grotto:[.099,.054,.148],frost:[.47,.69,.83],
 forge:[.109,.057,.046],abyss:[.086,.199,.179],sanctuary:[.167,.092,.098]
};

// The soil and the lowest vertices of the masonry need the same height
// at the same time. Share the survey even if the rocks load before the GLB.
const surveys=new WeakMap();
export function groundSurvey(THREE,world){
 if(!Object.hasOwn(sediment,world))return null;
 if(!surveys.has(THREE))surveys.set(THREE,new Map());
 const maps=surveys.get(THREE);
 if(maps.has(world))return maps.get(world);
 const sheet={value:null},ready={value:0},deposit={value:new THREE.Vector3(...sediment[world])};
 const field={sheet,ready,deposit};
 maps.set(world,field);
 const url=new URL(`../assets/materials/${world}-contact.png`,import.meta.url);
 new THREE.TextureLoader().load(url.href,t=>{
  t.flipY=false;
  t.generateMipmaps=false;
  t.minFilter=THREE.LinearFilter;
  sheet.value=t;
  ready.value=1;
 },undefined,()=>maps.delete(world));
 return field;
}

export function createGroundContact(THREE,world,flight){
 const {sheet,ready,deposit}=groundSurvey(THREE,world);
 return (material,id,role)=>{
  const ground=role==='ground';
  if(!ground&&!isBedrock(id,material.name)&&!id.endsWith('-scree'))return;
  material.defines={...material.defines,TERRAIN_CONTACT:1,CONTACT_WASH:washIndex(world),GALLERY_LAMP:galleryLamp(world)};
  if(ground)material.defines.SOIL_RECEIVER=1;
  if(flight)material.defines.FLIGHT_SHADOW=1;
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+(ground?'-soil':'-bedrock');
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   Object.assign(shader.uniforms,{toeSheet:sheet,toeReady:ready,depositTint:deposit});
   if(flight)Object.assign(shader.uniforms,flight);
  };
 };
}
