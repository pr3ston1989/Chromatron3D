import {volumeSwitch} from './scenic-light.js';

// Model pivots surveyed at the actual support in the landscape frame.
// Each Blender assembly has roots sunk into the terrain or pad below it.
export const sites={
 observatory:[-15.85,-3.79,-1.02],
 shipyard:[-14.90,-2.35,3.54],
 heliostat:[14.40,-9.44,-2.16],
 sanctuary:[7.18,-8.47,-10.78],
 grotto:[2.70,-9.50,11.47],
 frost:[5.25,-8.94,-11.19],
 forge:[-11.53,-9.57,0],
 abyss:[-2.,-10.,12.98]
};

// Same seconds as createDockPatrol and mountSlipway. Signal the lift and
// final approach, then dim the threshold while the pad is unoccupied.
const approach=`
 float cycle=mod(t,57.);
 float depart=smoothstep(.15,1.8,cycle)*(1.-smoothstep(4.,7.,cycle));
 float arrive=smoothstep(46.,50.,cycle)*(1.-smoothstep(54.,56.7,cycle));
 float activity=depart+arrive;
`;
const inspection=`
 float activity=smoothstep(.25,1.,-cos(t*3.14159265/7.));
`;
const glass=`
 float flash=.5+.5*cos(t*5.03+sign(p.x)*1.57);
 float signal=activity*(.25+.75*pow(flash,3.));
 vec3 beacon=vec3(.11,.68,1.);
 float ring=exp(-19.*abs(p.y-.68));
 outgoingLight+=beacon*(.16+.84*signal)*(ring*.56+lit*.96);
 outgoingLight+=vec3(.32,.54,.79)*metalnessFactor*exp(-7.*abs(r.y-.42));
`;

const blossom=`
 float fill=smoothstep(-.21,1.,p.y);
 float back=pow(1.-abs(n.y),2.);
 outgoingLight*=mix(vec3(.39,.53,.42),vec3(1.,.96,.79),fill);
 outgoingLight+=diffuseColor.rgb*(.25+.84*back)*fill;
 outgoingLight+=vec3(.37,.14,.026)*lit;
`;

const shading={
 observatory:approach+glass,shipyard:inspection+glass,heliostat:blossom,sanctuary:blossom,
 grotto:`
  float wave=.5+.5*sin(p.x*3.1-t*1.27+.3*p.z);
  outgoingLight*=mix(vec3(.29,.26,.54),vec3(.61,.71,.99),rise);
  outgoingLight+=vec3(.081,.57,.72)*(lit*(.24+.85*wave)+.49*edge*rise);
  outgoingLight+=vec3(.18,.05,.31)*max(n.y,0.)*rise;
 `,
 frost:`
  float band=sin(14.*p.y+sin(p.x*2.86)+.82*p.z);
  float white=smoothstep(1.07,1.98,p.y+.13*band+.36*n.y);
  float sun=pow(max(0.,dot(r,normalize(vec3(-.25,.78,.62)))),9.);
  outgoingLight*=mix(vec3(.29,.58,.82),vec3(.84,.9,.95),rise);
  outgoingLight+=vec3(.083,.32,.49)*(.42*edge+.086*band+.13);
  outgoingLight=mix(outgoingLight,vec3(.69,.86,.97),white*.6);
  outgoingLight+=vec3(.67,.88,1.)*sun*.62;
 `,
 forge:`
  float flux=.66+.22*sin(3.21*t+p.x+p.z*2.)+.12*cos(t*6.71-p.y-p.z);
  float reflected=max(0.,-n.y)+.56*max(0.,-n.x);
  outgoingLight*=vec3(.9,.64,.59)*(.45+.54*rise);
  outgoingLight+=vec3(1.,.19,.018)*flux*(lit*1.18+.28*reflected+.095*(1.-rise));
 `,
 abyss:`
  float wave=sin(p.x*4.+p.y*4.8+.98*t+sin(p.z*4.7-t));
  float shaft=pow(.5+.5*wave,5.);
  outgoingLight*=mix(vec3(.27,.44,.61),vec3(.87,.86,.92),rise);
  outgoingLight+=vec3(.016,.14,.16)*(.31+shaft*rise);
  outgoingLight+=vec3(.51,.21,.059)*lit*(1.+shaft)+diffuseColor.rgb*rise*edge*.56;
 `
};

const wind=`
 float h=max(position.y+.05,0.);
 float phase=1.44*shoreTime-position.x*.72-position.z*.39;
 float breeze=sin(phase)+.24*sin(phase*2.12+.51*h);
 transformed.xz+=h*h*vec2(.058*breeze,.022*cos(phase));
`;
const tide=`
 float h=max(position.y+.26,0.);
 float phase=1.82*shoreTime+position.z+position.x-.98*h;
 float current=.064*sin(phase)+.032*sin(.67*phase);
 transformed.xz+=h*h*vec2(current,.051*cos(phase));
`;

// One clock shared with the host. A dormant vertex path on slower GPUs
// keeps stems still at their authored pose without rebuilding the scene.
export function mountShore(THREE,id,root,model,clock){
 model.name=id+'-shore';
 model.position.fromArray(sites[id]);
 root.add(model);
 const mobile=id==='abyss'?tide:['heliostat','sanctuary'].includes(id)?wind:'';
 const seen=new Set(),enabled=volumeSwitch(THREE);
 model.traverse(part=>{
  if(!part.isMesh)return;
  part.receiveShadow=true;
  part.castShadow=false;
  const m=part.material;
  if(seen.has(m))return;
  seen.add(m);
  const lit=m.name==='Shore heart';
  m.customProgramCacheKey=()=>'shore-'+id+(lit?'-lit':'');
  m.onBeforeCompile=shader=>{
   const header='uniform float shoreTime; uniform bool movingShore; varying vec3 shoreLocal;\n';
   shader.uniforms.shoreTime=clock;
   shader.uniforms.movingShore=enabled;
   shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    shoreLocal=position;
    ${mobile?'if(movingShore){'+mobile+'}':''}
   `);
   shader.fragmentShader=header+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     float t=shoreTime;
     const float lit=${lit?'1.':'0.'};
     vec3 p=shoreLocal;
     vec3 n=normal*mat3(viewMatrix);
     vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
     vec3 r=reflect(-eye,n);
     float edge=pow(1.-clamp(dot(n,eye),0.,1.),2.);
     float rise=smoothstep(-.29,1.43,p.y);
     ${shading[id]}
    }
    #include <opaque_fragment>`);
  };
 });
}
