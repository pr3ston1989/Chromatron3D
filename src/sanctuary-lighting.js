import {scenicLight,weatherField,volumeSwitch} from './scenic-light.js';

// The last sunlight comes from the gallery above the water clock. All
// distances and the projection here match tools/bake-sanctuary-light.mjs.
const twilight=`
 uniform sampler2D courtSurvey;
 uniform float courtReady, courtTime;
 const vec2 azimuth=vec2(1.04,.48);
 float lateSun(vec3 p,vec3 n){
  vec3 q=p+.16*n;
  vec2 uv=.5+(q.xz-azimuth*(q.y+8.))/96.;
  return 1.-courtReady*surveyShadow(courtSurvey,uv,q.y,.62,p);
 }
`;

const finishes={
 ground:`
  float path=smoothstep(.025,.69,survey.a+.25*(field-.5))*inside;
  float shelter=survey.g*inside;
  float clumps=.34*sin(.73*p.x+.38*p.z)+.24*sin(.97*p.z-.4*p.x)+.31*field;
  float lawn=smoothstep(-.3,.52,clumps);
  float thyme=smoothstep(.36,.78,.62*field+.19+.14*sin(.24*p.z+.38*p.x)+.07*cos(.81*p.z));
  vec3 herbs=mix(vec3(.012,.058,.070),vec3(.109,.201,.105),lawn);
  herbs=mix(herbs,vec3(.25,.14,.205),thyme*.69);
  vec3 gravel=vec3(.314,.223,.171)*(.59+.82*field);
  // The two dry beds are raked around the groups of mossy schist. Damp
  // moss at the perimeter softens the transition to the paving.
  vec2 outer=p.xz-vec2(11.65,-12.35);
  vec2 inner=p.xz-vec2(23.9,-1.84);
  float contours=min(length(outer*vec2(.86,1.)),length(inner*vec2(.82,1.26)));
  float pocket=min(length(outer*vec2(.82,1.12))*.29,length(inner*vec2(.80,1.32))*.395);
  float shore=pocket+.36*(field-.5)+.047*cos(p.x*3.1-p.z*1.59);
  float gravelBed=1.-smoothstep(.85,1.03,shore);
  float rings=sin(contours*18.+1.9*field)*(1.-smoothstep(.066,.19,fwidth(contours)));
  vec3 rake=vec3(.38,.327,.32)*(.71+.57*field+.083*rings);
  vec3 soil=mix(herbs,gravel,path);
  soil=mix(soil,vec3(.044,.109,.066),.81*(1.-smoothstep(1.,1.32,shore)));
  soil=mix(soil,rake,gravelBed);
  // A circular pavement at the foot of the arcade. Alternating courses
  // follow the instrument axis, with bronze fillets at the outer edges.
  float radius=length(p.xz);
  float course=(radius-8.5)*1.48;
  float phase=atan(p.z,p.x+.0001)/6.2831853;
  float joint=phase*56.+.5*mod(floor(course),2.);
  float jointWidth=max(.006,fwidth(phase)*56.);
  vec2 flutes=abs(fract(vec2(course,joint)+.5)-.5);
  vec2 groove=1.-smoothstep(vec2(.012),vec2(.036+fwidth(course),.025+jointWidth),flutes);
  float flag=fract(floor(joint)*.382+floor(course)*.57);
  float edge=min(abs(course-.11),abs(course-4.89));
  vec3 slabs=mix(vec3(.099,.073,.112),vec3(.27,.196,.183),flag);
  slabs*=1.-.52*max(groove.x,groove.y);
  slabs+=vec3(.29,.145,.036)*(1.-smoothstep(.026,.075+fwidth(course),edge));
  float paving=smoothstep(-.12,.03,course)*(1.-smoothstep(4.93,5.08,course));
  soil=mix(soil,slabs,paving);
  outgoingLight=mix(outgoingLight,soil*lightTint,.86+.11*paving);
  outgoingLight*=1.-.68*shelter;
  outgoingLight+=vec3(.47,.153,.036)*spill;
 `,
 ashlar:`
  float along=abs(n.x)>abs(n.z)?p.z:p.x;
  vec2 tile=vec2(.69*along,p.y*1.83);
  vec2 width=max(fwidth(tile),vec2(.002));
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 cut=1.-smoothstep(vec2(.006),.021+width,abs(fract(tile+.5)-.5));
  float brick=fract(dot(floor(tile),vec2(.61,.39)));
  float mask=(1.-smoothstep(.35,.76,abs(n.y)))*(1.-smoothstep(.15,.43,max(width.x,width.y)));
  outgoingLight*=1.+mask*(.17*(brick-.5)-.38*max(cut.x,cut.y));
  outgoingLight+=vec3(.39,.125,.027)*spill*(.18+.82*mask);
 `,
 metal:`
  float glaze=smoothstep(-.43,.67,ray.y);
  float glint=pow(max(0.,dot(ray,sun)),27.);
  float wear=.5+.5*cos(p.x*3.1-p.y*4.2)*sin(p.z*4.3+p.x*.78);
  outgoingLight*=.79+.29*wear;
  outgoingLight+=vec3(.025,.091,.119)*rim*glaze+vec3(.43,.218,.057)*(glint*direct+.33*rim+.26*spill);
 `,
 crystal:`
  float sky=smoothstep(-.38,.49,ray.y);
  float streak=exp(-19.*abs(ray.y-.28*ray.x-.06));
  float sunline=pow(max(0.,dot(ray,sun)),9.);
  outgoingLight*=vec3(.39,.71,.83);
  outgoingLight+=mix(vec3(.013,.031,.087),vec3(.04,.34,.38),sky)
                +vec3(.35,.78,.92)*(streak*.56+rim)+vec3(.83,.38,.16)*sunline;
 `,
 scope:`
  float crescent=exp(-12.*abs(ray.y-.28*ray.x-.4));
  outgoingLight+=vec3(.047,.48,.69)*(.31+rim)+vec3(.57,.74,.91)*crescent;
 `,
 lens:`
  // Both glass shells share the collimator's optical axis in local space.
  vec2 disk=(glassPoint.xy-vec2(0.,4.09))/1.9;
  float radius2=dot(disk,disk);
  float curve=disk.y-.38*disk.x+.36*radius2+.14*eye.x;
  float sky=smoothstep(-.35,.67,curve);
  float glint=exp(-19.*abs(curve-.54))+.4*exp(-23.*abs(curve-.37));
  float edge=smoothstep(.72,.93,radius2);
  outgoingLight=mix(vec3(.009,.021,.063),vec3(.023,.27,.39),sky)*(1.-.74*edge);
  outgoingLight+=vec3(.35,.68,.94)*(glint+.29*rim)+vec3(.15,.55,.49)*exp(-20.*abs(radius2-.79));
 `,
 bloom:`
  float bud=.52+.48*sin(p.x*6.4+p.y*5.2)*cos(p.z*5.8-p.x*2.7);
  outgoingLight*=vec3(1.07,.77,.94)*(.71+.34*bud);
  float translucent=pow(max(0.,dot(-eye,sun)),2.)*max(0.,dot(-n,sun));
  outgoingLight+=vec3(.42,.132,.118)*direct*(rim+.24*bud+.76*translucent);
  outgoingLight=canopy(outgoingLight,p,n,vec3(.48,.157,.125)*(.21+.79*direct));
 `,
 leaves:`
  float tufts=.5+.5*sin(p.z*2.8-p.y*3.7)*cos(.78*p.x+2.9*p.y);
  outgoingLight*=vec3(.53,.74,.51)*(.7+.46*tufts);
  outgoingLight+=vec3(.17,.14,.032)*direct*rim*(.28+tufts);
  outgoingLight=canopy(outgoingLight,p,n,vec3(.106,.098,.017)*(.28+.72*direct));
 `,
 cliff:`
  float strata=sin(2.04*p.y+.63*p.x-.21*p.z+.46*cos(p.x*.8));
  outgoingLight*=.52+.11*strata+.17*smoothstep(.23,.71,n.y);
 `,
 opal:`
  // The moonstone sits above the moving pointer, inside its gold cage.
  float halo=pow(max(0.,dot(ray,normalize(vec3(.24,.76,.53)))),9.);
  float phase=.5+.5*cos(courtTime*.42+ray.x*3.2);
  outgoingLight*=mix(vec3(.48,.64,.92),vec3(.39,.92,.78),phase);
  outgoingLight+=vec3(.17,.48,.64)*rim+vec3(.97,.61,.41)*halo;
 `,
 pool:`
  float wave=sin(p.x*9.2+1.6*sin(p.z*5.7+courtTime)+courtTime*.48);
  outgoingLight*=vec3(.51,.89,1.05);
  outgoingLight+=vec3(.009,.111,.14)+vec3(.39,.196,.093)*direct*smoothstep(.66,1.,wave);
 `,
 lamp:`
  outgoingLight+=vec3(1.,.32,.055)*1.2;
 `,
 other:''
};

function finishFor(name){
 if(name.startsWith('Talus '))return 'cliff';
 if(name==='Terrain · sanctuary')return 'ground';
 if(name==='Sanctuary lantern glass')return 'lamp';
 if(name==='Transit scope sapphire')return 'scope';
 if(name==='Clepsydra moonstone')return 'opal';
 if(/Clepsydra (streams|pool)|Lotus pool/.test(name))return 'pool';
 if(/active lens|edge glass/.test(name))return 'lens';
 if(/prism facets|fractured filter/.test(name))return 'crystal';
 if(name==='Meridian warm index')return 'lamp';
 if(/gold|brass|bronze|copper|patina|verdigris|enamel|inlay|sighting|fittings/i.test(name))return 'metal';
 if(/Plum (blossom|blush|petals|burgundy)|salvia bloom|flower heads/.test(name))return 'bloom';
 if(/Cypress|myrtle|thyme|salvia|sedge|Ginkgo|foliage|moss/.test(name))return 'leaves';
 if(/Highland|marl beds|bedding joints|rose limestone/.test(name))return 'cliff';
 if(/ashlar|body|substructure|casing|stone|risers|mortar|wearing edge|travertine/.test(name))return 'ashlar';
 return 'other';
}

export function createSanctuaryLighting(THREE,time){
 const sheet={value:null},ready={value:0};
 new THREE.TextureLoader().load(new URL('../assets/materials/sanctuary-light.png',import.meta.url).href,texture=>{
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.flipY=false;
  sheet.value=texture;
  ready.value=1;
 });
 return function light(material,kind=finishFor(material.name)){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-twilight-'+kind;
  material.fog=false;
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.weatherMap=weatherField(THREE);
   shader.uniforms.cinematicVolume=volumeSwitch(THREE);
   if(kind==='lens'){
    shader.vertexShader='varying vec3 glassPoint;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\n glassPoint=position;');
    shader.fragmentShader='varying vec3 glassPoint;\n'+shader.fragmentShader;
   }
   Object.assign(shader.uniforms,{courtTime:time,courtSurvey:sheet,courtReady:ready});
   shader.fragmentShader=scenicLight+twilight+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
     ${kind==='deck'?`
     outgoingLight*=mix(vec3(.72,.84,1.06),vec3(1.22,1.12,.86),smoothstep(-13.,13.,p.x+.48*p.z));`:`
     vec3 n=normal*mat3(viewMatrix);
     vec3 eye=normalize(cameraPosition-p);
     vec3 sun=normalize(vec3(azimuth.x,1.,azimuth.y));
     vec3 ray=reflect(-eye,n);
     float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
     float span=max(abs(p.x),abs(p.z));
     float inside=courtReady*(1.-smoothstep(41.,47.,span));
     vec4 survey=texture2D(courtSurvey,.5+p.xz/96.);
     float direct=lateSun(p,n);
     float daylight=direct*(.13+.87*smoothstep(-.23,.81,dot(n,sun)));
     vec3 lightTint=mix(vec3(.19,.254,.45),vec3(1.33,.89,.62),daylight);
     float spill=survey.b*inside*(1.-smoothstep(-6.,-3.,p.y));
     outgoingLight=outgoingLight*lightTint+vec3(.006,.006,.014);
     ${finishes[kind]}
     ${kind==='cliff'?'outgoingLight=weathered(outgoingLight,p,n,vec3(.041,.022,.038));':''}
     outgoingLight=groundEdge(outgoingLight,p,n);
     float range=length(p.xz);
     float haze=smoothstep(23.,64.,range);
     float sunward=smoothstep(-.14,.91,dot(-eye.xz,normalize(azimuth)));
     float ribbons=sin(.22*p.x+.19*p.z+courtTime*.113)+.56*sin(.48*p.z-.34*p.x+courtTime*.19);
     float valley=smoothstep(6.,16.,-p.y+1.3*ribbons);
     vec3 air=mix(vec3(.078,.082,.195),vec3(.32,.132,.163),sunward);
     air+=vec3(.095,.073,.085)*valley;
     float mist=(.019+.57*haze+.36*valley*smoothstep(24.,48.,range))
                 *smoothstep(31.,79.,length(vViewPosition));
     float valleyVeil=bankMist(p,length(vViewPosition),courtTime*.053);
     air+=vec3(.115,.058,.094)*valleyVeil;
     mist=mix(mist,.94,valleyVeil*.52*smoothstep(15.,34.,range));
     outgoingLight=mix(outgoingLight,air,mist);
     outgoingLight=mix(outgoingLight,air+vec3(.062,.043,.039),smoothstep(51.,89.,range));
     outgoingLight=lightVolume(outgoingLight,p,courtSurvey,courtReady,azimuth,vec3(.94,.49,.59),courtTime);
     `}
    }
    #include <opaque_fragment>`);
  };
 };
}
