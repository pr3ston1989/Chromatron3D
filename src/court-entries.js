// Each workshop light is centred on the physical door, just above the
// upper tread. Use the same light in the lintel glass and on the paving.
const lanterns={
 japan:0xff9a41,greece:0x79eeff,rome:0xffb33e,nordic:0xff942f,
 cyber:0x20e5ff,steam:0xff7c1d,springs:0xffde55,ink:0xffc634
};

export function doorLight(THREE,region){
 return {value:new THREE.Color(lanterns[region])};
}

// Project an opening across the steps and down the first two metres of
// each path. The lintel stops the light below deck. No shadow-map passes.
export const thresholdLight=`
 {
  vec2 folded=abs(shore.xz);
  float across=min(folded.x,folded.y);
  float outward=max(folded.x,folded.y)-10.88;
  if(across<2.66&&outward>-.45&&outward<3.51&&shore.y< -1.02){
   float doorPhase=sign(shore.x+shore.z)+(folded.x>folded.y?2.:0.);
   float glow=.94+.06*sin(1.69*tide+doorPhase);
   float pathWidth=.79+.35*outward;
   float footprint=1.-smoothstep(.42*pathWidth,pathWidth+.24,across);
   float fall=1.-smoothstep(.46,3.54,outward);
   float stepLight=max(0.,(normal*mat3(viewMatrix)).y);
   float pool=glow*footprint*fall*stepLight*smoothstep(-5.21,-4.32,shore.y);
   outgoingLight+=doorTint*pool*(.092+.74*diffuseColor.rgb)*eveningWash;
  }
 }`;

export function lightEntry(shader){
 const io='varying vec2 doorFinish;\n';
 shader.vertexShader=io+`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
 `+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n doorFinish=uv1;');
 shader.fragmentShader=io+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  vec2 doorSide=abs(shore.xz);
  float doorPhase=sign(shore.x+shore.z)+(doorSide.x>doorSide.y?2.:0.);
  float glow=.94+.06*sin(1.69*tide+doorPhase);
  float lamp=doorFinish.x*glow*(.48+.65*eveningWash);
  totalEmissiveRadiance+=lamp*diffuseColor.rgb;
  totalEmissiveRadiance+=doorTint*doorFinish.y*glow*eveningWash*(.039+.33*diffuseColor.rgb);
  // A cool sky strip in the chamfer above the warm door.
  vec3 reflected=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
  float rim=max(0.,1.-abs(reflected.y-.38));
  totalEmissiveRadiance+=response.y*rim*rim*rim*.29*(.26+skyTint);
 `);
}
