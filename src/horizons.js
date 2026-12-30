import {washFor} from './sky-wash.js';
import {volumeSwitch} from './scenic-light.js';

// Start x/elevation/z, then the x/z of the far attachment. Blender +X
// follows this line. All supports extend into the host, not into open air.
export const horizons={
 observatory:[25,-7.85,-5,33,-1],
 shipyard:[37,-4.4,1,41,6],
 heliostat:[28.2,-16.03,10.45,17.7,27.95],
 grotto:[31,-14.5,-24,47,-12],
 frost:[22,-16.22,20,11,31],
 forge:[36,-16,-1,42,6],
 abyss:[-27,-12.24,-20,-22,-23],
 sanctuary:[28.51,-16.95,-2.83,25.19,-1.63]
};

// Air light is in linear space. Keep the distant silhouettes readable
// against the landscape without competing with the optical instruments.
const air={
 observatory:[.014,.055,.14,.18],
 shipyard:[.045,.082,.173,.25],
 heliostat:[.42,.321,.171,.29],
 grotto:[.048,.101,.26,.33],
 frost:[.367,.559,.714,.37],
 forge:[.261,.062,.032,.31],
 abyss:[.004,.145,.206,.36],
 sanctuary:[.337,.138,.166,.29]
};

const ripple={
 heliostat:'float flux=.88+.16*sin(4.5*p.x+2.6*t+.65*sin(7.*p.z+.82*t));',
 grotto:'float flux=.78+.23*sin(1.7*p.y+sin(p.x)+1.08*t);',
 forge:'float flux=.85+.12*sin(2.8*t+p.z)+.09*sin(5.2*t+.8*p.y);',
 abyss:'float flux=.77+.24*sin(.84*t+.9*p.x-.52*p.y);',
 sanctuary:'float flux=.89+.12*sin(2.21*t+p.x)+.05*sin(5.21*t+p.x);',
 observatory:'float flux=.27+1.2*pow(max(0.,cos(p.x*.65-2.65*t)),5.);',
 shipyard:'float flux=.74+.42*sin(2.8*t);',
 frost:'float flux=.87+.38*sin(2.21*t);'
};

export function mountHorizon(THREE,id,root,model,clock){
 const [x,y,z,endX,endZ]=horizons[id];
 model.name=id+'-horizon';
 model.position.set(x,y,z);
 model.rotation.y=-Math.atan2(endZ-z,endX-x);
 root.add(model);
 const [r,g,b,density]=air[id];
 const moving=volumeSwitch(THREE);
 const seen=new Set();
 model.traverse(part=>{
  if(!part.isMesh)return;
  part.castShadow=false;
  part.receiveShadow=false;
  const m=part.material;
  if(seen.has(m))return;
  seen.add(m);
  const lit=m.name==='Vista lamp';
  m.customProgramCacheKey=()=>'vista-'+id+'-'+lit;
  m.onBeforeCompile=shader=>{
   const header='uniform float vistaTime; uniform bool movingVista; varying vec3 vistaPosition;\n';
   shader.uniforms.vistaTime=clock;
   shader.uniforms.movingVista=moving;
   shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vistaPosition=position;
    ${id==='abyss'?`
     if(movingVista){
      float wave=1.03*vistaTime+.33*position.x-.49*position.y;
      float gain=smoothstep(3.,9.,position.y);
      transformed.xz+=gain*vec2(.55*sin(wave)+.12*sin(2.3*wave),.32*cos(wave));
     }`:''}
   `);
   shader.fragmentShader=washFor(id)+header+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     float t=movingVista?vistaTime:0.;
     vec3 p=vistaPosition;
     float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     vec3 landscape=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 roofNormal=normal*mat3(viewMatrix);
     float sunlit=smoothstep(-.28,.94,dot(roofNormal,vec3(-.39,.81,.43)));
     float crest=smoothstep(-13.,-2.,landscape.y);
     float backlight=pow(rim,2.)*(.22+.78*sunlit);
     outgoingLight=skyWash(outgoingLight,landscape,t,.32+.44*sunlit);
     outgoingLight*=.79+.14*crest+.14*sunlit;
     outgoingLight+=metalnessFactor*rim*rim*vec3(.09,.15,.23);
     outgoingLight+=backlight*mix(vec3(${r},${g},${b}),vec3(.79,.87,1.),.24)*(.11+.26*crest);
     ${lit?ripple[id]+'outgoingLight*=flux;':''}
     ${id==='abyss'?`
      outgoingLight*=vec3(.48,.78,.85)*(.35+.71*smoothstep(1.,8.,p.y));
      outgoingLight+=vec3(.019,.12,.099)*pow(.5+.5*sin(p.y*3.1+t+sin(2.1*p.x+t)),6.);
     `:''}
     float veil=${density}*smoothstep(12.,56.,length(vViewPosition))*(1.34-.50*crest);
     outgoingLight=mix(outgoingLight,vec3(${r},${g},${b}),veil);
    }
    #include <opaque_fragment>
   `);
  };
 });
 if(id!=='frost')return;
 const car=model.getObjectByName('Gondola');
 const span=Math.hypot(endX-x,endZ-z);
 // The cabin travels on the near cable. Interpolate the actual 24
 // straight sections, including at a standstill and after a time jump.
 return t=>{
  const u=.5+.4*Math.sin(.28*t);
  const i=Math.floor(24*u);
  const sag=THREE.MathUtils.lerp(Math.sin(Math.PI*i/24),Math.sin(Math.PI*(i+1)/24),24*u-i);
  car.position.set(span*u,11.37-.43*sag,.57);
 };
}
