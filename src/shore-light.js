import {volumeSwitch} from './scenic-light.js';

// This is the receiving surface under each assembly. Other materials,
// including the board and the beams, keep their original shader.
const receivers={
 observatory:/^Dock \| (Blue grey alloy|Cut titanium|Ceramic enamel|Naval armour|Carbon seals)$/,
 shipyard:/^(Slipway (bevel|body|recess)|Rescue orange)$/,
 heliostat:/^Belvedere hedge foliage$/,
 sanctuary:/^Moon garden myrtle$/,
 grotto:/^Terrain · grotto$/,
 frost:/^(Slumped cornice|Rim windslab|Serac (compressed blue ice|clear fracture|deep blue ice))$/,
 forge:/^Terrain · forge$/,
 abyss:/^Terrain · abyss$/
};

// Beacon and reflection use the same local time, phase and envelope.
export const beaconCycles={
 observatory:`
  float cycle=mod(t,57.);
  float depart=smoothstep(.15,1.8,cycle)*(1.-smoothstep(4.,7.,cycle));
  float arrive=smoothstep(46.,50.,cycle)*(1.-smoothstep(54.,56.7,cycle));
  float activity=depart+arrive;
 `,
 shipyard:`
  float activity=smoothstep(.25,1.,-cos(t*3.14159265/7.));
 `
};
export const beaconLight=`
 float flash=.5+.5*cos(t*5.03+sign(p.x)*1.57);
 float signal=activity*(.25+.75*pow(flash,3.));
 vec3 beacon=vec3(.11,.68,1.);
`;

// Both emitters are symmetric about the centre. Fold coordinates to
// evaluate only the nearer lamp. The glint moves with the player's camera.
const dockLight=(id,offset)=>beaconCycles[id]+beaconLight+`
 vec2 d=p.xz-sign(p.x)*vec2(${offset});
 vec3 lamp=vec3(-d.x,.67-p.y,-d.y);
 float d2=dot(d,d);
 float seat=1.-smoothstep(.07,.31,d2);
 float pad=1.-smoothstep(.05,.46,abs(p.y));
 float spill=exp(-1.85*d2)*pad;
 vec3 n=normal*mat3(viewMatrix);
 vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
 vec3 l=normalize(lamp);
 float glint=pow(max(0.,dot(reflect(-eye,n),l)),12.);
 float cone=max(0.,dot(n,l));
 outgoingLight*=1.-.75*seat*pad;
 outgoingLight+=beacon*(.20+1.4*signal)*(.08+.45*cone+1.32*glint)*spill*(1.-.89*seat);
`;

const foliage=(width,rate)=>`
 float h=p.z+.16*sin(${rate}*p.x+t*.28)+.062*sin(9.*p.x-.62*t);
 float d=length(vec2(max(0.,abs(p.x)-${width}),h));
 float occlusion=(1.-smoothstep(.08,.72,d))*(1.-smoothstep(.17,.8,abs(p.y)));
 outgoingLight*=1.-vec3(.75,.60,.51)*occlusion;
`;

const bounce={
 observatory:dockLight('observatory','1.315,-.264'),
 shipyard:dockLight('shipyard','1.39,0.'),
 heliostat:foliage('2.16','4.1'),
 sanctuary:foliage('.80','5.76'),
 grotto:`
  float s=length(vec2(max(0.,abs(p.x-.12)-1.12),p.z-.14*sin(p.x*6.)));
  float band=exp(-2.2*s*s-1.6*p.y*p.y);
  float wave=.5+.5*sin(p.x*3.1-t*1.27+.3*p.z);
  outgoingLight*=1.-.73*band;
  outgoingLight+=mix(vec3(.034,.009,.12),vec3(.012,.21,.31),wave)*band*smoothstep(.07,.47,s);
 `,
 frost:`
  float s=length(vec2(max(0.,abs(p.x)-1.49),p.z+.05+.085*sin(7.*p.x)));
  float ice=exp(-1.79*s*s-1.6*p.y*p.y);
  outgoingLight*=1.-vec3(.8,.71,.46)*ice;
  outgoingLight+=vec3(.009,.058,.081)*ice*smoothstep(.16,.73,s);
 `,
 forge:`
  float s=length(vec2(p.x+.09*cos(p.z*7.),max(0.,abs(p.z-.29)-1.66)));
  float heated=exp(-1.9*s*s-1.86*p.y*p.y);
  float flux=.66+.22*sin(3.21*t+p.x+p.z*2.)+.12*cos(t*6.71-p.y-p.z);
  outgoingLight*=1.-.72*heated;
  outgoingLight+=vec3(.46,.064,.006)*heated*flux*smoothstep(.23,.59,s);
 `,
 abyss:`
  float s=min(length(p.xz+vec2(1.11,.41)),
              length(vec2(p.x-.75+.16*cos(p.z*4.-t),max(0.,abs(p.z+.17)-.76))));
  float tip=sin(p.x*4.+p.y*4.8+.98*t+sin(p.z*4.7-t));
  float ground=exp(-3.74*s*s-1.2*p.y*p.y);
  outgoingLight*=1.-.69*ground;
  outgoingLight+=vec3(.055,.016,.083)*(.74+.26*tip)*ground*smoothstep(.18,.44,s);
 `
};

export function lightShore(THREE,id,host,site,clock){
 const enabled=volumeSwitch(THREE),seen=new Set();
 const centre={value:site};
 host.traverse(part=>{
  if(!part.isMesh)return;
  const m=part.material;
  if(seen.has(m)||!receivers[id].test(m.name))return;
  seen.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-shore-receiver-'+id;
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.nearSite=centre;
   shader.uniforms.nearTime=clock;
   shader.uniforms.nearLight=enabled;
   shader.fragmentShader='uniform vec3 nearSite; uniform float nearTime; uniform bool nearLight;\n'+
    shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(nearLight){
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix)-nearSite;
     if(all(lessThan(abs(p),vec3(3.8,1.6,3.4)))){
      float t=nearTime;
      ${bounce[id]}
     }
    }
    #include <opaque_fragment>`);
  };
 });
}
