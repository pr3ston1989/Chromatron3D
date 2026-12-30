import {loadSurfaceSample} from './panel-surface.js';
import {createScenicProbe,reflectedSurvey} from './scenic-probe.js';

// The camera and water use world metres. Read the actual coastline (not a
// circular approximation) from the same colour/height field as the reflection.
const water=`
 vec2 flow=shore.xz*vec2(.068,.102);
 vec2 chop=relief(flow+vec2(.012,-.014)*tide).rg-.5;
 vec2 wave=relief(flow*2.7+chop*.22+vec2(.019,.024)*tide).rg-.5;
 vec2 slope=chop*.28+wave*.14;
 vec2 coast=shore.xz/96.+.5;
 float shoal=0.;
 for(int i=0;i<4;i++){
  vec2 stepUV=vec2(i<2?1.:-1.,i%2==0?1.:-1.)*.007;
  float floorY=texture2D(scenicProbe,coast+stepUV+slope*.023).a*31.875-27.;
  shoal+=.25*smoothstep(-6.67,-6.11,floorY)*probeReady;
 }
 float foam=shoal*(.29+smoothstep(.06,.32,wave.r));
 diffuseColor.rgb*=clamp(.84+chop.r*.83+wave.g*.55,.39,1.52);
 diffuseColor.rgb+=vec3(.27,.47,.44)*foam;
 diffuseColor.rgb+=vec3(.09,.15,.18)*smoothstep(.24,.45,wave.g+chop.r*.58);`;

const reflection=`
 #ifdef USE_SHADOWMAP
 vec3 eye=normalize(cameraPosition-shore);
 vec3 ray=reflect(-eye,normalize(vec3(slope.x,1.,slope.y)));
 vec3 reflected=localReflection(shore+vec3(0.,.21,0.),ray,fogColor*.45);
 outgoingLight=mix(outgoingLight,reflected,probeReady*(.32+.34*pow(1.-abs(eye.y),2.)));
 #endif`;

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

function dress(material,kind,time,relief,probe){
 material.customProgramCacheKey=()=>'courtyard:'+kind;
 material.onBeforeCompile=shader=>{
  shader.uniforms.tide=time;
  shader.uniforms.coastSample=relief;
  if(kind==='water')Object.assign(shader.uniforms,probe);
  const header='uniform float tide; varying vec3 shore;\n';
  shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   shore=(modelMatrix*vec4(transformed,1.)).xyz;
   ${kind==='leaves'?`
    float breeze=sin(shore.z*1.7+tide*1.21+sin(shore.x*.62+tide*.54));
    transformed.x+=.052*breeze+.018*sin(shore.y*3.+tide*2.17);
    transformed.z+=.029*sin(shore.x*2.1+tide*.92);`:''}
  `);
  shader.fragmentShader=header+`
   uniform sampler2D coastSample;
   vec4 relief(vec2 st){
    vec2 uv=1.-abs(mod(st,2.)-1.);
    return textureGrad(coastSample,uv,dFdx(st),dFdy(st));
   }
   ${kind==='water'?reflectedSurvey:''}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   ${kind==='water'?water:clearance+(kind==='detail'?'':weathering)}
  `).replace('#include <opaque_fragment>',`
   ${kind==='water'?reflection:''}
   #ifdef USE_FOG
    float ridge=smoothstep(21.,47.,length(shore.xz));
    outgoingLight=mix(outgoingLight,fogColor,ridge*.77);
   #endif
   #include <opaque_fragment>
  `);
 };
}

export function mountCourt(THREE,record,source){
 const {root,definition,scenicTime}=record;
 const group=source.clone(true);
 group.name=definition.en+' · court';
 group.position.set(...definition.models[0][1]);
 const probe=createScenicProbe(THREE,definition.id).uniforms;
 const relief={value:null};
 loadSurfaceSample(THREE,'slate').then(sheet=>{relief.value=sheet});
 group.traverse(part=>{
  if(!part.isMesh)return;
  const mat=part.material=part.material.clone();
  const leaf=/^(Foliage|Leaves|Petals|Flowers)$/.test(mat.name);
  const sea=mat.name==='Water';
  part.castShadow=!sea&&mat.name!=='Light';
  part.receiveShadow=true;
  // The roof aprons, snow and woven sail panels are single sheets.
  if(['Roof','Silk','Snow','Lacquer'].includes(mat.name))mat.side=THREE.DoubleSide;
  if(mat.name==='Light')mat.emissiveIntensity*=definition.dusk?1.95:.57;
  const stone=['Terrace','Basalt','Masonry','Moss','Cedar','Snow'].includes(mat.name);
  dress(mat,sea?'water':leaf?'leaves':stone?'stone':'detail',scenicTime,relief,probe);
 });
 root.add(group);
}
