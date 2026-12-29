import {applyOpticFinish} from './optic-textures.js';
import {volumeSwitch} from './scenic-light.js';
import {coatLandscapeGlass} from './landscape-glass.js';

// Positions in the parent landmark's GLB frame. The gantry and relay are
// supplied directly by the two orbital scenes. Lengths are metres.
export const mounts={
 observatory:{position:[0,6.15,0],scale:.87,pivot:'Bearing'},
 shipyard:{position:[0,0,0],pivot:'Carriage'},
 frost:{host:'frost-optical-lab',position:[-1.49,5.38,-5.25],pivot:'Bearing'},
 forge:{host:'forge-casting-line',position:[-4.22,4.77,0],pivot:'Trunnions'},
 heliostat:{host:'heliostat-waterworks',position:[0,.86,0]},
 grotto:{host:'grotto-resonance',position:[-19.42,9.6192,-3.3],yaw:-.53},
 sanctuary:{host:'sanctuary-clepsydra',position:[0,4.42511,0]},
 abyss:{host:'abyss-terrain',position:[0,22,0]}
};

export async function loadAtelier(loader,id){
 const url=new URL(`../assets/models/scenery/${id}-atelier.glb`,import.meta.url);
 const detail=new URL(`../assets/models/scenery/${id}-fitting.glb`,import.meta.url);
 const margin=new URL(`../assets/models/scenery/${id}-shore.glb`,import.meta.url);
 const ridge=new URL(`../assets/models/scenery/${id}-horizon.glb`,import.meta.url);
 const [main,fitting,shore,horizon]=await Promise.all([url,detail,margin,ridge].map(path=>loader.loadAsync(path.href)));
 return {main:main.scene,fitting:fitting.scene,shore:shore.scene,horizon:horizon.scene};
}

// One draw for the whole wake. All motion is analytic in the same absolute
// clock as the parent. There are no frame-rate-dependent particle lifetimes.
const wakes={
 forge:[58,`
  float wave=floor(k/10.);
  u=fract(.71*seconds+wave*.213-.164*seed);
  vec2 stepOut=vec2(cos(angle),sin(angle))*(.36+1.6*seed);
  p=vec3(1.87,-1.24,0.);
  p.xz+=u*stepOut;
  p.y+=u*(5.3+2.86*noise-8.8*u);
  velocity=vec3(stepOut.x,5.3+2.86*noise-17.6*u,stepOut.y);
  hue=mix(vec3(1.,.84,.27),vec3(1.,.145,.009),u);
  extent=vec2(.082,.24)*(.55+.55*seed);
 `],
 heliostat:[54,`
  u=fract(seconds*1.41+seed);
  p=vec3(-1.28-1.44*noise,.02,.36+.92*sin(angle));
  p.x-=u*(.68+seed);
  p.y+=u*(1.-u)*(1.36+2.42*noise);
  p.z+=u*.37*sin(angle);
  velocity=vec3(-1.,(1.-2.*u)*3.3,.24*sin(angle));
  hue=vec3(.57,.94,1.);
 `],
 grotto:[12,`
  u=fract(.46*seconds+seed);
  p=mod(k,2.)<.5?vec3(-1.77,.27,-.14):vec3(.95,.9,.46);
  p.y-=6.9*u*u;
  velocity=vec3(0.,-1.,0.);
  extent=vec2(.068,.095+.13*u);
  hue=vec3(.19,.79,1.);
 `],
 sanctuary:[48,`
  u=fract(seconds*1.18+seed);
  float a=mod(k,4.)*1.57079633;
  vec2 axis=vec2(cos(a),sin(a));
  p=vec3(0.,.04,0.);
  p.xz=axis*(1.47-.43*u*noise)+vec2(-axis.y,axis.x)*u*.42*sin(angle);
  p.y+=u*(1.-u)*(1.+1.68*noise);
  velocity=vec3(-axis.x,3.2*(1.-2.*u),-axis.y);
  hue=vec3(.51,1.,.93);
 `]
};

function makeWake(THREE,id,clock){
 const [count,path]=wakes[id];
 const g=new THREE.InstancedBufferGeometry();
 g.instanceCount=count;
 g.setIndex([0,1,2,0,2,3]);
 g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const material=new THREE.ShaderMaterial({
  uniforms:{seconds:clock},blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float seconds;
   varying vec2 uv0;
   varying vec4 tint;
   void main(){
    float k=float(gl_InstanceID);
    float seed=fract(.618034*k+.182);
    float noise=fract(.3137*k+.721);
    float angle=6.283185*fract(k*.4568);
    float u;
    vec3 p,velocity,hue;
    vec2 extent=vec2(.073,.123)*(.64+.54*seed);
    ${path}
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec2 dir=(mat3(modelViewMatrix)*velocity).xy;
    dir=length(dir)>.001?normalize(dir):vec2(0.,1.);
    eye.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*(position.xy*extent);
    gl_Position=projectionMatrix*eye;
    tint=vec4(hue,smoothstep(0.,.09,u)*(1.-smoothstep(.64,.99,u)));
    uv0=position.xy;
   }`,
  fragmentShader:`
   varying vec2 uv0;
   varying vec4 tint;
   void main(){
    float d=dot(uv0,uv0);
    gl_FragColor=vec4(tint.rgb,tint.a*(.38*exp(-3.9*d)+.62*exp(-16.*d)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new THREE.Mesh(g,material);
 mesh.name=id+'-wake';
 mesh.frustumCulled=false;
 mesh.raycast=()=>{};
 return mesh;
}

// Raking reflections, with a different source for each installation. The ice
// lab sweep and the carriage light use the actual bearing and rail positions.
const lighting={
 observatory:`
  float feed=1.-smoothstep(.0,.56,length(vec2(abs(q.x)-1.57,q.y-1.28)));
  outgoingLight+=vec3(.05,.46,.74)*feed*(.62+.31*sin(3.*atelierTime));
 `,
 shipyard:`
  vec3 offset=q-vec3(.11,1.52,.95*sin(.9*atelierTime));
  float scan=exp(-19.*offset.z*offset.z)*smoothstep(-2.,-.22,offset.y);
  outgoingLight+=vec3(.012,.47,.86)*scan;
 `,
 frost:`
  vec2 axis=vec2(cos(1.35*atelierTime),-sin(1.35*atelierTime));
  float sweep=pow(abs(dot(normalize(q.xz+vec2(.001)),axis)),25.);
  float drift=.5+.3*sin(6.7*q.x+4.*q.z)+.2*cos(11.*q.z-3.*q.x);
  float rime=smoothstep(1.16,1.94,q.y+.31*drift);
  outgoingLight=mix(outgoingLight,vec3(.57,.74,.92),.54*rime);
  outgoingLight+=vec3(.028,.31,.54)*sweep*smoothstep(.15,.83,q.y);
  outgoingLight+=vec3(.13,.25,.32)*exp(-12.*abs(ray.y-.28*ray.x-.35))*metalnessFactor;
 `,
 forge:`
  float flux=.85+.09*sin(atelierTime*6.2)+.06*sin(atelierTime*9.8);
  float lip=exp(-2.7*abs(q.y+.44*q.x-.63));
  outgoingLight+=vec3(1.,.238,.034)*flux*(lip*.86+.18)/(1.+.62*q.z*q.z);
 `,
 grotto:`
  float vein=.5+.5*cos(q.y*3.1+q.x*.64+atelierTime*2.7);
  outgoingLight+=vec3(.043,.39,.61)*(.12+.88*vein*vein)*smoothstep(.1,1.,rim);
 `,
 sanctuary:`
  float r=length(q.xz);
  float pearl=pow(.5+.5*cos(r*24.+atelierTime*18.),6.);
  outgoingLight+=vec3(.13,.74,.91)*(pearl*.71+.24)*(1.-smoothstep(2.27,2.52,r));
  outgoingLight+=vec3(1.,.47,.19)*.19*rim;
 `,
 heliostat:`
  float bounce=.5+.5*sin(q.z*2.4+q.x*2.1+atelierTime*2.31);
  outgoingLight+=diffuseColor.rgb*(.18+rim*.45)*vec3(1.,.86,.42);
  outgoingLight+=vec3(.063,.135,.11)*bounce*max(0.,-face.y);
 `,
 abyss:`
  float wave=.5+.5*sin(q.z*1.81+q.x*1.31+1.52*atelierTime);
  outgoingLight+=wave*wave*vec3(.052,.15,.24)+rim*diffuseColor.rgb*.29;
 `
};

function coat(THREE,actor,id,clock){
 const seen=new Set();
 actor.traverse(node=>{
  if(!node.isMesh)return;
  node.receiveShadow=true;
  node.castShadow=false; // A cached shadow cannot follow a rotating bearing.
  const m=node.material;
  if(seen.has(m))return;
  seen.add(m);
  const flexible=node.parent.name==='Tentacles'||node.parent.name==='Irises';
  if(!flexible&&m.metalness>.38)applyOpticFinish(THREE,m,m.roughness<.25?'polished':'brushed');
  const bend=flexible?`
   float phase=atelierTime*1.57+uv.x+.28*position.x;
   float flex=max(0.,1.-uv.y)*${id==='abyss'?'.19':'.105'};
   transformed.xz+=vec2(sin(phase)+.39*sin(phase*1.83),.54*cos(phase))*flex;
  `:'';
  m.customProgramCacheKey=()=>`atelier-${id}-${flexible}`;
  m.onBeforeCompile=shader=>{
   shader.uniforms.atelierTime=clock;
   const prefix='uniform float atelierTime; varying vec3 workshopPoint;\n';
   shader.vertexShader=prefix+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    ${bend}
    workshopPoint=transformed;
   `);
   shader.fragmentShader=prefix+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     vec3 q=workshopPoint;
     vec3 face=normal*mat3(viewMatrix);
     vec3 viewDir=normalize(vViewPosition);
     float rim=1.-clamp(dot(viewDir,normal),0.,1.);
     vec3 ray=reflect(-viewDir,normal)*mat3(viewMatrix);
     float glint=exp(-16.*abs(ray.y-.36))+.43*max(ray.y,0.);
     outgoingLight+=metalnessFactor*vec3(.44,.67,.91)*(.18+.54*rim*rim)*glint;
     ${lighting[id]}
    }
    #include <opaque_fragment>
   `);
  };
 });
}

export function mountAtelier(THREE,id,actor,host,clock){
 const spec=mounts[id];
 actor.name=id+'-atelier';
 actor.position.fromArray(spec.position);
 actor.rotation.y=spec.yaw??0;
 actor.scale.setScalar(spec.scale??1);
 host.add(actor);
 coat(THREE,actor,id,clock);
 if(id==='frost')actor.traverse(node=>{
  if(node.isMesh&&node.material.name==='Weather cells')coatLandscapeGlass(THREE,node.material,clock);
 });
 const pivot=spec.pivot&&actor.getObjectByName(spec.pivot);
 const wake=wakes[id]&&makeWake(THREE,id,clock);
 if(wake)actor.add(wake);
 const enabled=volumeSwitch(THREE);
 function update(t){
  if(wake)wake.visible=enabled.value;
  switch(id){
   case 'shipyard':pivot.position.z=Math.sin(t*.9)*.95;break;
   case 'observatory':pivot.rotation.y=.37*Math.sin(t*.36)-.71;break;
   case 'frost':pivot.rotation.y=t*1.35;break;
   case 'forge':pivot.rotation.z=.51*Math.sin(t*1.37);break;
  }
 }
 update(0);
 return update;
}
