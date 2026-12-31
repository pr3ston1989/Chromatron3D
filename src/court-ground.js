// Both light rigs of a region share one terrain survey. It contains the
// elevation, shelter, land coverage and open sky below overhangs.
const terrain=new Map();
// Rock shelves pick up material from above. Linear RGB and minimum
// upward slope. Lower thresholds let snow collect in steep gullies.
const deposits={
 japan:[.125,.205,.048,.61], greece:[.327,.351,.104,.57],
 rome:[.39,.191,.078,.63], nordic:[.692,.809,.95,.45],
 cyber:[.037,.091,.19,.68], steam:[.315,.114,.05,.6],
 springs:[.312,.541,.058,.57], ink:[.12,.111,.279,.68]
};
export function groundField(THREE,region){
 if(!terrain.has(region)){
  const state={survey:{value:null},surveyReady:{value:0},
   ledgeTint:{value:new THREE.Vector4(...deposits[region])}};
  const url=new URL(`../assets/materials/${region}-terrain.png`,import.meta.url);
  terrain.set(region,state);
  new THREE.TextureLoader().load(url.href,tex=>{
   tex.flipY=false;
   tex.generateMipmaps=false;
   tex.minFilter=THREE.LinearFilter;
   state.survey.value=tex;
   state.surveyReady.value=1;
  },undefined,()=>terrain.delete(region));
 }
 return terrain.get(region);
}

// One program for all the solid floor types. Only upward-facing surfaces
// receive paving. The tile joints follow the local streets on each side.
export function courses(region,name){
 if(name==='Strata')return 7;
 if(name==='Moss')return ['springs','japan','greece','rome'].includes(region)?1:0;
 if(name==='Snow')return 2;
 if(name==='Basalt'||name==='Masonry')return 3;
 if(name!=='Terrace')return 0;
 return {greece:4,rome:4,japan:5,nordic:5,cyber:6,steam:6,ink:6,springs:5}[region];
}

export const shoreField=`
 uniform sampler2D survey;
 uniform float surveyReady;
 uniform float course;
 uniform vec4 ledgeTint;
`;

export const shallows=`
 // Land coverage also captures the narrow channels between columns.
 vec4 bank=texture2D(survey,coast+slope*.0025);
 float nearBank=smoothstep(.04,.55,bank.b)*surveyReady;
 diffuseColor.rgb*=1.-(.56*bank.g+.44*(1.-bank.a))*surveyReady;
 diffuseColor.rgb+=vec3(.048,.22,.21)*nearBank*(.86+.44*wash);
`;

export const ground=`
 float apronWear=0.;
 {
 vec4 land=texture2D(survey,shore.xz/96.+.5);
 float mapped=surveyReady*(1.-smoothstep(41.,47.,max(abs(shore.x),abs(shore.z))));
 float clearanceY=land.r*31.875-10.-shore.y;
 float shelter=land.g*mapped*(1.-smoothstep(.15,.83,abs(clearanceY)));
 vec3 face=normalize(cross(dFdx(shore),dFdy(shore)));
 vec3 bankNormal=abs(face);
 float cap=smoothstep(.67,.96,bankNormal.y);
 float wet=(1.-smoothstep(-6.71,-5.51,shore.y+patina.g*.62))*(1.-land.b)*mapped;
 // The height comparison keeps sunlit roofs out of their own footprint.
 // Cool indirect light fills the spaces below eaves, arches and trees.
 float cover=mapped*(1.-land.a)*smoothstep(.15,1.22,clearanceY);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.29,.45,.67),cover*(.69+.31*cap));
 diffuseColor.rgb*=1.-.65*shelter-.32*wet;
 // Short reflected bands run back up the quay, strongest at the waterline.
 // Reuse the mineral relief and shared clock, with no animated light objects.
 float tideZone=1.-smoothstep(.03,1.91,abs(shore.y+6.6));
 float ripple=dot(shore.xz,vec2(1.73,2.1))+shore.y*6.7+grain.r*4.8;
 float caustic=sin(ripple+tide*1.72)+sin(1.42*ripple+patina.g*8.6-tide*1.07);
 float bounce=smoothstep(1.16,2.,caustic)*tideZone*(1.-cap)*(.24+.76*(1.-land.b))*mapped;
 diffuseColor.rgb+=vec3(.035,.12,.145)*bounce;
 // At the sheltered edge of the ledge, snow, fallen leaves or oxide
 // break up the regular paving. Keep the central stair and door swept.
 vec2 folded=abs(shore.xz);
 vec2 seat=vec2(abs(min(folded.x,folded.y)-4.42),max(folded.x,folded.y)-11.47);
 vec2 radial=max(abs(seat)-vec2(1.34,.66),vec2(0.));
 float scatter=.68*patina.r+.43*grain.g;
 float verge=(1.-smoothstep(.04,1.38,length(radial)+scatter))*
             (1.-smoothstep(.2,1.93,abs(shore.y+4.38)));
 float silt=verge*(.29+.48*smoothstep(-.19,.24,scatter));
 diffuseColor.rgb=mix(diffuseColor.rgb,ledgeTint.rgb*(.65+.54*cap+.32*grain.r),silt);
 diffuseColor.rgb*=1.-.34*verge;
 apronWear=cap*smoothstep(-.25,.25,patina.r+.6*grain.g)*(.91*verge+.42*cover+.51*wet);
 if(course==1.){
  float tuft=smoothstep(-.21,.19,patina.r+.78*grain.g+.063*sin(shore.x*6.+shore.z*3.+grain.r*9.));
  diffuseColor.rgb*=mix(vec3(.64,.77,.71),vec3(1.25,1.18,.92),tuft);
 }else if(course==2.){
  float drift=.5+.5*sin(shore.z*3.1+patina.r*6.7+.51*shore.x);
  diffuseColor.rgb*=mix(vec3(.52,.67,.91),vec3(1.06,1.04,1.),.66*cap+.28*drift);
 }else if(course==3.){
  float strata=shore.y*1.93+.27*shore.z+.21*shore.x+patina.g*2.08;
  float split=1.-smoothstep(.013,.072+fwidth(strata),abs(fract(strata)-.5));
  diffuseColor.rgb*=1.-.27*split*(1.-cap)*(1.-smoothstep(.12,.48,fwidth(strata)));
  float bank=smoothstep(19.,26.,max(abs(shore.x),abs(shore.z)));
  vec2 rockFace=vec2(shore.x+.83*shore.z,shore.y)*vec2(.058,.136);
  vec2 veins=relief(rockFace+grain.rg*.049).rg-.5;
  float ravine=smoothstep(.03,.24,veins.x+.42*patina.r+.31*grain.b);
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.17,1.12,1.1),vec3(.43,.48,.56),ravine),bank);
 }else if(course==7.){
  // Only the sculpted outcrops get fault lines. Project bedding across
  // neighbouring faces in metres, keeping their own broken silhouette.
  vec2 section=vec2(shore.x-.71*shore.z,shore.y+.15*shore.x+.11*shore.z);
  vec3 seam=relief(section*vec2(.045,.147)+.095*patina.rg).rgb-.5;
  float band=section.y*1.28+seam.r*2.15+.53*grain.r;
  float fissure=1.-smoothstep(.012,.077+.7*fwidth(band),abs(fract(band)-.5));
  float shear=smoothstep(.011,.29,grain.b+.68*patina.r+seam.g);
  vec3 mineral=mix(vec3(.46,.51,.63),vec3(1.37,1.31,1.17),smoothstep(-.28,.29,seam.r+grain.g*.65));
  float crack=fissure*(1.-smoothstep(.14,.46,fwidth(band)));
  // Wind and run-off follow the slope. Let the individual fractures fade
  // into large deposits of scree before they shrink to subpixel stripes.
  float exposure=smoothstep(21.,43.,length(shore.xz));
  float colluvium=smoothstep(.18,.8,bankNormal.y+.31*seam.g+.22*patina.b);
  float wash=smoothstep(-.18,.34,patina.r+.47*seam.b-.41*grain.g);
  float bed=1.-.35*shear-.44*crack;
  vec3 sediment=mix(vec3(.57,.61,.68),vec3(1.17,1.12,.97),wash);
  diffuseColor.rgb*=mix(mineral*bed,sediment,.19*colluvium+.53*exposure*colluvium);
  diffuseColor.rgb*=.72+.35*smoothstep(-6.51,-3.47,shore.y+patina.r);
  // Carry the cap down fractured ledges. Keep the undersides, wet foot
  // and deep cracks exposed. Reuse the rock samples and the survey.
  float lip=face.y-ledgeTint.w+.79*seam.g+.56*grain.g+.47*patina.r-.23*shear;
  float spread=max(.105,.62*fwidth(lip));
  float deposit=smoothstep(-spread,spread,lip)*smoothstep(-6.43,-4.24,shore.y+seam.r);
  vec3 mantle=ledgeTint.rgb*(.62+.52*wash+.13*exposure)*bed;
  mantle*=1.-.49*shelter-.32*cover;
  diffuseColor.rgb=mix(diffuseColor.rgb,mantle,.78*deposit);
 }else if(course>=4.){
  // Dressed limestone, narrow wooden boards and ribbed steel plates.
  vec2 uv=abs(shore.z)>abs(shore.x)?shore.xz:shore.zx;
  uv*=course==4.?vec2(.76,1.34):course==5.?vec2(.37,2.52):vec2(.63,1.03);
  vec2 fw=max(fwidth(uv),vec2(.0001));
  uv.x+=course==6.?0.:.5*mod(floor(uv.y),2.);
  vec2 d=abs(fract(uv+.5)-.5);
  vec2 edge=1.-smoothstep(vec2(.006),vec2(.023)+.68*fw,d);
  float mask=cap*(1.-smoothstep(.16,.47,max(fw.x,fw.y)));
  float seam=max(edge.x,edge.y);
  float stone=fract(sin(dot(mod(floor(uv),32.),vec2(65.7,31.2)))*318.3);
  float etch=course==6.?1.-smoothstep(.019,.046+fw.x,abs(d.x-.12)):0.;
  float tint=.17*(stone-.5)-.47*seam-.25*etch;
  if(course==5.)tint+=.084*sin(44.*uv.y+patina.b*7.)*(1.-smoothstep(.025,.088,fw.y));
  diffuseColor.rgb*=1.+mask*tint;
 }
 }
`;
