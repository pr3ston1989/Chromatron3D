import {loadSurfaceSample} from './panel-surface.js';

// The same change of scale and orientation that breaks up the grain also
// bends the boundaries between damp ground, exposed sediment and cover.
const sediment={
 heliostat:`vec3(.31,.22,.102)`,
 grotto:`vec3(.142,.104,.21)`,
 frost:`vec3(.38,.613,.739)`,
 forge:`vec3(.162,.091,.056)`,
 abyss:`vec3(.34,.345,.216)`,
 sanctuary:`vec3(.26,.177,.155)`
};

// Each landscape reads one shared Blender height/roughness/slope sample.
// The large pattern follows the local geology, the fine cut breaks up its edges.
const surfaces={
 heliostat:['limestone',`float contour=.105*p.x+.076*p.y+.72*sin(.102*p.y)+1.85*(field-.5);
  float turf=smoothstep(-.70,.57,sin(contour)+.41*sin(2.16*contour+.093*p.x));
  float chalk=smoothstep(.47,.88,.64*field+.24*cos(.29*p.x-.15*p.y)+.22*(1.-turf));
  vec3 meadow=mix(vec3(.235,.169,.078),vec3(.084,.145,.066),turf);
  meadow=mix(meadow,vec3(.282,.247,.155),chalk*.67);
  float seedHeads=smoothstep(.57,.84,reliefSample.r+.16*bankSample.r)*turf*(1.-chalk);
  meadow+=vec3(.078,.055,.014)*seedHeads;
  diffuseColor.rgb=mix(diffuseColor.rgb,meadow,.70);`],
 grotto:['slate',`float strike=.072*p.x-.115*p.y+.17*landmarkPoint.y+.58*sin(.14*p.x);
  float shelf=smoothstep(-.46,.86,sin(strike)+.83*(field-.5));
  float apron=min(length((p-vec2(-28.2,5.3))/vec2(8.7,5.9)),
              min(length((p-vec2(5.8,-27.))/vec2(8.,5.4)),length((p-vec2(18.5,17.2))/vec2(6.7,4.7))));
  float rubble=1.-smoothstep(.71,1.51,apron+.54*(field-.5));
  vec3 rock=mix(vec3(.060,.068,.103),vec3(.125,.124,.159),shelf);
  rock=mix(rock,vec3(.193,.157,.194),rubble*.70);
  float vein=1.-smoothstep(.03,.15+fwidth(strike),abs(sin(strike*3.4+.68*field)));
  vec3 inclusion=mix(vec3(.028,.017,.041),vec3(.025,.092,.146),smoothstep(.42,.73,bankSample.r));
  diffuseColor.rgb=mix(diffuseColor.rgb,rock,.70)+inclusion*vein*shelf;`],
 frost:['frost',`float snowDrift=.27*p.x+.12*p.y+.73*sin(.17*p.y)+.41*(field-.5);
  float snow=smoothstep(-.65,.85,sin(snowDrift));
  float ribbon=abs(fract(snowDrift*.47)-.5);
  float split=1.-smoothstep(.012,.036+fwidth(snowDrift),ribbon);
  float firn=smoothstep(.31,.77,field+.115*sin(p.x*.095-p.y*.16));
  vec3 bed=mix(vec3(.218,.324,.400),vec3(.305,.422,.505),firn);
  float wind=.5+.5*cos(.94*p.x+1.33*p.y+.91*sin(.32*p.x)+.44*sin(.49*p.y));
  diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.88,.96,1.04),bed,.28+.37*snow);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.234,.365),.48*split*firn*(1.-snow));
  diffuseColor.rgb*=(1.-.13*split*(1.-snow*.7))*(.96+.071*wind*wind*firn);`],
 forge:['slate',`vec2 quarry=(p-vec2(-17.,-25.))/vec2(16.,10.);
  float spoil=1.-smoothstep(.24,1.15,length(quarry)+.48*(field-.5));
  vec2 spur=p-vec2(24.5,-6.5);
  vec2 track=vec2(dot(spur,vec2(.858,.515)),dot(spur,vec2(-.515,.858)));
  float ballast=1.-smoothstep(.66,1.16,length(track/vec2(9.,3.8))+.27*(field-.5));
  float cooling=.10*p.x-.065*p.y+.11*landmarkPoint.y+.74*sin(.12*p.y)+.65*(field-.5);
  float ash=smoothstep(-.68,.74,cos(cooling));
  vec3 bank=mix(vec3(.066,.065,.077),vec3(.139,.102,.088),ash);
  bank=mix(bank,vec3(.205,.139,.108),spoil*.80);
  bank=mix(bank,vec3(.094,.106,.114),ballast*.93);
  float clinker=smoothstep(.68,.92,reliefSample.r+.11*sin(cooling*6.));
  bank+=vec3(.094,.028,.009)*clinker*ash*(1.-ballast);
  diffuseColor.rgb=mix(diffuseColor.rgb,bank,.77);`],
 abyss:['limestone',`float channel=p.y+19.+3.7*sin(.105*p.x)+.16*p.x;
  float drift=1.-smoothstep(3.,11.,abs(channel)+2.5*(field-.5));
  float sand=smoothstep(.26,.69,field+.11*sin(.17*p.x-.13*p.y));
  float shoal=1.-smoothstep(1.,6.,abs(p.x+21.+3.6*sin(.29*p.y))+2.6*(field-.5));
  float silt=max(drift,shoal);
  vec3 substrate=mix(vec3(.022,.067,.088),vec3(.106,.182,.172),sand);
  substrate=mix(substrate,vec3(.279,.305,.237),silt*(.54+.35*sand));
  float wave=p.x*3.1+p.y*1.52+1.6*sin(.64*p.y+.26*p.x)+2.25*stratum.r;
  float ridge=cos(wave)*(1.-smoothstep(.42,2.4,fwidth(wave)));
  substrate*=1.+.135*ridge*silt*sand;
  diffuseColor.rgb=mix(diffuseColor.rgb,substrate,.88);`],
 sanctuary:['limestone',`float terrace=.115*p.x-.074*p.y+.68*sin(.12*p.y)+.94*(field-.5);
  float cover=smoothstep(-.45,.81,sin(terrace)+.34*cos(.23*p.x+.17*p.y));
  float westCourt=length((p-vec2(-19.3,3.8))/vec2(9.8,8.3));
  float northCourt=length((p-vec2(2.9,-17.8))/vec2(7.5,8.6));
  float worn=1.-smoothstep(.72,1.36,min(westCourt,northCourt)+.33*(field-.5));
  // The cut bank around the clock gives way to thyme, with pale gravel
  // walked into the turn between the stair and the prism terrace.
  float clockBank=length(p-vec2(20.52,2.46));
  float bend=length(vec2(p.x-27.62-.38*p.y,p.y-clamp(p.y,-2.8,6.1)));
  float garden=1.-smoothstep(8.,16.,clockBank);
  float edgeNoise=.87*(field-.5)+.19*sin(p.x*3.4+.68*sin(p.y*4.));
  float lane=1.-smoothstep(.87,2.17,bend+edgeNoise);
  float foot=1.-smoothstep(3.92,5.12,clockBank+edgeNoise);
  worn=max(worn,max(foot,lane));
  float herb=smoothstep(.15,.83,field+.23*sin(p.x*1.41)+.15*cos(1.71*p.y));
  vec3 hillside=mix(vec3(.152,.091,.092),vec3(.068,.119,.067),cover);
  hillside=mix(hillside,mix(vec3(.034,.079,.063),vec3(.134,.197,.077),herb),garden*.83);
  vec3 fines=mix(vec3(.180,.139,.118),vec3(.296,.239,.181),field);
  float fluting=.18*p.x-.21*p.y+.19*landmarkPoint.y+.38*sin(.31*p.x)+.85*(field-.5);
  float ledge=smoothstep(.72,.97,cos(fluting*2.7));
  hillside+=vec3(.034,.025,.014)*ledge*(1.-cover*.77);
  hillside+=vec3(.057,.039,.017)*smoothstep(.56,.78,reliefSample.r)*herb*garden;
  float contact=1.-smoothstep(3.85,4.52,clockBank);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(hillside,fines,worn),.87)*(1.-.53*contact);`]
};

export function finishTerrain(THREE,material,world){
 const [kind,pigment]=surfaces[world];
 // Powder snow and fine silt carry broad wind/current marks. Suppress the
 // tiny high-contrast grains that suit cut rock at the same camera height.
 const grain=({frost:.27,abyss:.11,heliostat:.46,forge:.32,sanctuary:.49,grotto:.44})[world]??1;
 const sample={value:null},ready={value:0};
 loadSurfaceSample(THREE,kind).then(texture=>{
  if(texture){sample.value=texture;ready.value=1}
 });
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-ground-relief';
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.groundSheet=sample;shader.uniforms.groundReady=ready;
  shader.fragmentShader='uniform sampler2D groundSheet; uniform float groundReady;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 p=landmarkPoint.xz;
   vec2 wide=mat2(.91,.42,-.42,.91)*p*.047+.017*landmarkPoint.y;
   vec2 u=1.-abs(mod(wide,2.)-1.);
   vec4 stratum=textureGrad(groundSheet,u,dFdx(wide),dFdy(wide));
   vec2 cut=mat2(.76,-.65,.65,.76)*p*.17+.26+.35*(stratum.rg-.5);
   vec2 v=1.-abs(mod(cut,2.)-1.);
   vec4 reliefSample=textureGrad(groundSheet,v,dFdx(cut),dFdy(cut));
   vec2 bankCoord=mat2(.48,.88,-.88,.48)*p*.064+stratum.r*.24;
   vec2 bankUV=1.-abs(mod(bankCoord,2.)-1.);
   vec4 bankSample=textureGrad(groundSheet,bankUV,dFdx(bankCoord),dFdy(bankCoord));
   float field=clamp(.65*stratum.r+.31*bankSample.r+.32*reliefSample.r-.14,0.,1.);
   float dampGround=smoothstep(.22,.70,1.-field+.16*(bankSample.g-.5));
   vec3 basePigment=diffuseColor.rgb;
   { ${pigment} }
   float bedEdge=smoothstep(.45,.86,field+.36*(bankSample.r-.5));
   float chip=smoothstep(.57,.81,reliefSample.r)*(.31+.69*bedEdge);
   diffuseColor.rgb=mix(diffuseColor.rgb,${sediment[world]},.34*chip+.17*bedEdge);
   diffuseColor.rgb*=mix(vec3(1.05,1.02,.98),vec3(.68,.76,.83),dampGround);
   diffuseColor.rgb*=1.+${grain.toFixed(2)}*(.56*(field-.5)+.47*(reliefSample.r-.5));
   // The landslip spreads outwards from each pair of masonry feet.
   // Break the edge with the same fault and chip fields as the hillside.
   {
   vec2 folded=abs(p);
   vec2 away=vec2(min(folded.x,folded.y)-7.24,max(folded.x,folded.y)-11.35);
   float fanWidth=1.48+.21*clamp(away.y,0.,4.);
   float toeDistance=length(away/vec2(fanWidth,2.77))+.51*(field-.5)+.31*(reliefSample.b-.5);
   float talus=1.-smoothstep(.41,1.71,toeDistance);
   float gravel=smoothstep(.15,.83,field+.46*(reliefSample.r-.5));
   vec3 toeTint=${sediment[world]}*(.61+.62*gravel);
   diffuseColor.rgb=mix(diffuseColor.rgb,toeTint,talus*(.73-.24*dampGround));
   diffuseColor.rgb*=1.-.39*(1.-smoothstep(.41,1.03,toeDistance));
   diffuseColor.rgb=mix(basePigment,diffuseColor.rgb,groundReady);
   roughnessFactor=mix(roughnessFactor,clamp(.65+.37*reliefSample.g-.31*dampGround+.21*talus*(gravel-.54),.33,.99),groundReady*.73);
   }
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 slope=(reliefSample.ba-.5)*sign(1.-mod(cut,2.));
   vec2 lean=mat2(.76,.65,-.65,.76)*slope;
   lean+=.54*mat2(.48,-.88,.88,.48)*((bankSample.ba-.5)*sign(1.-mod(bankCoord,2.)));
   normal=normalize(normal+mat3(viewMatrix)*vec3(lean.x,0.,lean.y)*${(.58*grain).toFixed(2)}*groundReady);
  `);
 };
}
