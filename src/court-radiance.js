// The static architecture of a region is shared by the two light rigs.
// Reuse that texture through level changes, independent of moving actors.
const surveys=new Map();
export function courtRadiance(THREE,region,dusk){
 let survey=surveys.get(region);
 if(!survey){
  survey={lightFloors:{value:null},floorsReady:{value:0}};
  surveys.set(region,survey);
  const url=new URL(`../assets/materials/${region}-radiance.png`,import.meta.url);
  new THREE.TextureLoader().load(url.href,tex=>{
   tex.flipY=false;
   tex.generateMipmaps=false;
   tex.minFilter=THREE.LinearFilter;
   survey.lightFloors.value=tex;
   survey.floorsReady.value=1;
  },undefined,()=>surveys.delete(region));
 }
 return {...survey,eveningWash:{value:dusk?1:.48}};
}

// Two bilinear lookups give a trilinear sample. Clamp each slice half a
// texel in from the atlas border before interpolation between storeys.
export const storeys=`
 uniform sampler2D lightFloors;
 uniform float floorsReady,eveningWash;
 vec4 floorSample(vec2 local,float level){
  vec2 tile=vec2(mod(level,6.),floor(level/6.));
  return texture2D(lightFloors,(local+tile)/vec2(6.,4.));
 }
 vec4 courtIrradiance(vec3 p){
  vec2 st=clamp(p.xz/64.+.5,.5/128.,127.5/128.);
  float y=clamp((p.y+8.)/.75-.5,0.,23.);
  vec4 light=mix(floorSample(st,floor(y)),floorSample(st,ceil(y)),fract(y));
  float reach=max(max(abs(p.x),abs(p.z))/32.,abs(p.y-1.)/9.);
  float weight=floorsReady*(1.-smoothstep(.85,1.,reach));
  return vec4(light.rgb*light.rgb*weight,clamp((1.-light.a)*1.335,0.,1.)*weight);
 }`;

// Step off the painted wall before sampling to avoid its own shadow.
// Only the scenery receives the wash, never the rays or optical devices.
export const bouncedLight=`
 {
  vec3 axis=normalize(normal*mat3(viewMatrix));
  vec4 incident=courtIrradiance(shore+.48*axis);
  vec3 recess=vec3(.37,.45,.61)+.15*max(axis.y,0.);
  outgoingLight*=mix(vec3(1.),recess,incident.a);
  // Grazing surfaces just outside a window catch more of its warm light.
  // Reuse the two sampled floors and the directional sky opening. Nothing
  // here adds a dynamic light or affects the logic board or its optics.
  float facing=clamp(dot(axis,normalize(cameraPosition-shore)),0.,1.);
  float returnLight=(1.-facing)*(1.-facing);
  vec3 wash=incident.rgb*(.19+1.28*diffuseColor.rgb);
  outgoingLight+=wash*eveningWash*(1.11+.45*returnLight);
  float silhouette=returnLight*(1.-incident.a)*max(0.,dot(axis,hazeSun));
  outgoingLight+=daylight*silhouette*(.13+.47*diffuseColor.rgb);
 }`;
