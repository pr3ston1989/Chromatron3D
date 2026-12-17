// Short height-field reflections. One static survey per landscape, indexed
// in world metres. Do not render a second scene or reflect the puzzle beams.
const finishes={
 heliostat:/Heliostat .*glass|shadowed panes|running water|Irrigation current|Runnel water|patinated bronze/,
 grotto:/Amethyst growth faces|Zoned iris quartz|Drip basin surface|Wet basalt recess/,
 frost:/Calved ice|Serac |blue ice|old glacier ice|clear fracture|Heated polar glazing|observation windows/,
 forge:/roller steel|Cast iron moulds|Ladle oxidised steel|spillway copper|press iron|Tapping furnace body|Kiln enamel/,
 abyss:/Bathyal coated glass|Blue mussel valves|Shell nacre|abyss Inlay|Bathyal wet coupling/,
 sanctuary:/Clepsydra (pool|moonstone|aged bronze)|active lens|Smoked edge glass|engraved bronze|gold leaf/
};

export const reflectedSurvey=`
 uniform sampler2D scenicProbe;
 uniform float probeReady;
 vec3 localReflection(vec3 origin,vec3 direction,vec3 sky){
  vec3 colour=sky;
  float openRay=0.;
  float transmittance=1.;
  // Leave the holder before testing the reflected ray. The survey stores
  // only the topmost static surface, so soften intersections near ledges.
  for(int i=0;i<8;i++){
   float t=float(i+1);
   vec3 q=origin+direction*(.22*t*t+.24*t);
   vec2 uv=q.xz/96.+.5;
   vec4 hit=textureLod(scenicProbe,uv,0.);
   float delta=hit.a*31.875-27.-q.y;
   float coverage=1.-smoothstep(.45,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
   float opacity=coverage*openRay*smoothstep(-.23,.43,delta)*transmittance;
   vec3 rock=2.*hit.rgb*hit.rgb;
   colour+=opacity*(rock-sky);
   transmittance-=opacity;
   openRay=max(openRay,1.-smoothstep(-.36,.06,delta));
  }
  return mix(sky,colour,probeReady);
 }
`;

export function createScenicProbe(THREE,id){
 const uniforms={scenicProbe:{value:null},probeReady:{value:0}};
 const url=new URL(`../assets/materials/${id}-probe.png`,import.meta.url);
 new THREE.TextureLoader().load(url.href,tex=>{
  tex.flipY=false;
  tex.generateMipmaps=false;
  tex.minFilter=THREE.LinearFilter;
  uniforms.scenicProbe.value=tex;
  uniforms.probeReady.value=1;
 });
 function apply(material){
  if(!finishes[id].test(material.name))return;
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-survey-reflection';
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   shader.fragmentShader=reflectedSurvey+shader.fragmentShader.replace('#include <opaque_fragment>',`
    #ifdef USE_SHADOWMAP
    {
     vec3 toCamera=normalize(vViewPosition)*mat3(viewMatrix);
     vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 axis=normal*mat3(viewMatrix);
     vec3 dir=reflect(-toCamera,axis);
     float fresnel=pow(1.-clamp(dot(axis,toCamera),0.,1.),3.);
     vec3 sky=mix(vec3(.021,.048,.095),vec3(.29,.48,.62),smoothstep(.02,.91,dir.y));
     vec3 reflected=localReflection(at+.14*axis,dir,sky);
     float strength=(.22+.44*fresnel)*(1.-.77*roughnessFactor)*probeReady;
     outgoingLight=mix(outgoingLight,reflected*(.58+.42*diffuseColor.rgb),strength);
    }
    #endif
    #include <opaque_fragment>`);
  };
 }
 return {apply,uniforms};
}
