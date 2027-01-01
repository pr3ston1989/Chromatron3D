// The axis of a foot is also the centre of its contact shadow. y is the
// receiving surface (quay, rock shelf or docking rack), not the game grid.
const feet={
 observatory:[4.11,11.46,-3.39], shipyard:[4.11,11.46,-3.39],
 heliostat:[7.24,10.94,-8.88], grotto:[7.24,10.94,-8.88],
 frost:[7.24,10.94,-8.88], forge:[7.24,10.94,-10.14],
 abyss:[7.24,10.94,-8.88], sanctuary:[7.24,10.94,-9.43]
};
const quay=[4.42,11.46,-4.26];
export function bearingSeat(id){return feet[id==='kepler'?'observatory':id]??quay}

// Blender's third UV set is a joint id and its local anchor. This is the
// only moving mesh on the footing. The baked cavity, normals and finish
// remain attached to each blade as it moves.
const articulation=`
 #ifndef USE_UV2
  attribute vec2 uv2;
 #endif
 uniform vec4 spindle;
 uniform vec3 quayCycle;
 vec3 turnPier(vec3 v,vec3 axis,float angle){
  float c=cos(angle);
  return v*c+cross(axis,v)*sin(angle)+axis*dot(axis,v)*(1.-c);
 }
 void dressPier(inout vec3 p,inout vec3 n){
  float t=quayCycle.x,energy=quayCycle.y;
  float phase=float(gl_InstanceID)*2.39996;
  float anchor=uv2.y;
  int joint=int(uv2.x+.5);
  pierLight=vec2(0.,1.);
  if(joint==7 || joint==9){
   bool fan=joint==7;
   vec3 axis=fan?vec3(0.,spindle.z,sqrt(max(0.,1.-spindle.z*spindle.z))):vec3(0.,0.,1.);
   vec3 centre=fan?vec3(anchor,spindle.xy):vec3(anchor,-2.21-.25*abs(anchor),11.61);
   float angle=fan?spindle.w*quayCycle.z:.62*t+.29*sin(t+anchor);
   angle*=anchor<-.01?-1.:1.;
   angle+=phase;
   p=centre+turnPier(p-centre,axis,angle);
   n=turnPier(n,axis,angle);
   pierLight.y=.84+.26*energy+.08*cos(phase+2.7*t);
  }else if(joint>=1&&joint<=4){
   float reach=p.y-anchor;
   float wind=sin(1.38*t+phase-.67*reach)+.31*sin(2.56*t+phase*.6);
   float tilt=joint==3?.22*sin(phase+.91*t-.85*reach+p.x*.78):.106*wind;
   if(joint==2)tilt=.084*wind+.047*sin(2.03*t+1.6*reach+phase);
   if(joint==4)tilt=.155*wind;
   vec3 axis=joint==4?vec3(1.,0.,0.):vec3(.6,0.,.8);
   vec3 offset=vec3(0.,reach,0.);
   p+=turnPier(offset,axis,tilt)-offset;
   n=turnPier(n,axis,tilt);
   pierLight.x=.045*abs(reach);
  }else if(joint==5){
   float streak=max(0.,cos(.83*t+phase-1.6*anchor+1.21*p.y));
   pierLight.x=streak*streak*streak*smoothstep(-3.94,-2.96,p.y);
  }else if(joint==6){
   // Hot flecks rise from the two runnels and cool back into the glow.
   float age=fract(.56*t+.126*phase+anchor*.213);
   float scale=t>0.?sin(3.141593*age):0.;
   vec3 pivot=vec3(sign(p.x)*.407+.091*sin(2.4*round(anchor)),
                   -3.68+.253*round(anchor),11.74+.117*cos(round(anchor)));
   p=pivot+(p-pivot)*scale;
   p.y+=-3.85+1.61*age+.07*scale-pivot.y;
   p.x+=.145*sin(5.*age+anchor)*scale;
   pierLight.y=1.86*scale;
  }
  // Soft reflected local light under the coping. No additional light passes.
  float falloff=smoothstep(-5.43,-3.25,p.y)*smoothstep(10.21,11.8,p.z);
  pierLight.x+=falloff*(.048+.12*energy)*(.93+.07*cos(phase+1.64*t));
 }
`;

// The shoulder shares one indexed mesh, material and eight transforms.
// The machining UV and cavity colour are baked into the Blender model.
function stone(THREE,grain,sky,bed){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true});
 mat.customProgramCacheKey=()=>'quay-bearing';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.stratum=grain;
  shader.uniforms.heelLight=sky;
  Object.assign(shader.uniforms,bed);
  const io='varying vec4 footing; varying float bedding; varying vec2 pierLight;\n';
  shader.vertexShader=io+articulation+`
   #ifndef USE_UV1
    attribute vec2 uv1;
   #endif
   uniform sampler2D bankHeight;
   uniform float seatLevel;
  `+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    vec3 pierPosition=position;
    dressPier(pierPosition,objectNormal);`)
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed=pierPosition;
    footing=vec4(uv,uv1);
    bedding=0.;
    // Lower the roots individually. Keep the capital and shelf locked
    // to the gallery. The map stores 1/8 m per step, starting at -27 m.
    if(seatLevel<0. && position.y<seatLevel+3.1){
     vec3 site=(instanceMatrix*vec4(position,1.)).xyz;
     float soil=textureLod(bankHeight,.5+site.xz/96.,0.).r*31.875-27.;
     float ankle=1.-smoothstep(.0,3.1,position.y-seatLevel);
     transformed.y-=max(0.,seatLevel-soil+.24)*ankle;
     bedding=1.-smoothstep(.05,1.71,transformed.y-soil);
    }
   `);
  shader.fragmentShader=io+'uniform sampler2D stratum; uniform vec3 heelLight,driftTint,pierTint; uniform vec3 quayCycle;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 sampleUV=footing.xy*.39;
    vec4 chip=textureGrad(stratum,1.-abs(mod(sampleUV,2.)-1.),dFdx(sampleUV),dFdy(sampleUV));
    float lamp=step(1.5,footing.w);
    float alloy=step(.5,footing.w)-lamp;
    float grain=(chip.r-.5)*(1.-lamp);
    diffuseColor.rgb*=1.+grain*mix(.63,.24,alloy);
    float wash=smoothstep(.04,.91,bedding+.36*grain);
    diffuseColor.rgb=mix(diffuseColor.rgb,driftTint*(.83+.58*grain),.72*wash);
   `)
   .replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=clamp(footing.z+.18*grain-.14*wash,.21,.97);`)
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=.06+.48*alloy;')
   .replace('#include <opaque_fragment>',`
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=heelLight*(.011+.12*alloy)*rim*rim;
    outgoingLight+=diffuseColor.rgb*lamp*(1.09+.84*quayCycle.y)*pierLight.y;
    outgoingLight+=pierTint*pierLight.x*(.085+.49*diffuseColor.rgb+.42*rim*rim);
    #include <opaque_fragment>`);
 };
 return mat;
}

export function createAbutments(THREE,scene,survey=()=>null,loadDetail,invalidate=()=>{}){
 let library,art,batch,precision=false,current,quality=null;
 const details=new Map();
 const grain={value:null},sky={value:new THREE.Color()};
 const cycle=new THREE.Vector3();
 const bed={bankHeight:{value:null},seatLevel:{value:0},driftTint:{value:new THREE.Vector3()},
  spindle:{value:new THREE.Vector4()},pierTint:{value:new THREE.Color()},quayCycle:{value:cycle}};
 const material=stone(THREE,grain,sky,bed);
 const pose=new THREE.Matrix4();
 let field,level;
 // A survey can finish after the first frame or a rapid level switch.
 // Read only the current field, without recompiling the material.
 material.onBeforeRender=()=>{
  bed.bankHeight.value=field?.sheet.value??null;
  bed.seatLevel.value=field?.ready.value?level:0;
 };
 // The base and high-detail castings have identical feet, pivots, UV
 // semantics and lights. Swap only the active geometry, retaining its phase.
 function fit(){
  if(!current)return;
  const detail=precision&&details.get(current.name);
  quality=detail?'ultra':'standard';
  batch.geometry=detail||current.geometry;
  batch.boundingBox=null;
  batch.computeBoundingSphere();
  batch.boundingSphere.radius+=field?8:.5;
  if(!precision||!loadDetail||details.has(current.name))return;
  const name=current.name;
  details.set(name,null);
  loadDetail(name.slice(5)).then(model=>{
   const geometry=model.getObjectByName(name)?.geometry;
   if(!geometry?.attributes.uv2)throw Error('Missing joints for '+name);
   details.set(name,geometry);
   if(current?.name===name&&precision){fit();invalidate()}
  }).catch(error=>{
   details.delete(name);
   console.warn('Using standard pier',name,error);
  });
 }
 function mount(){
  if(!art||!library)return;
  const id=art.region??(art.scene==='kepler'?'observatory':art.id);
  const model=library.getObjectByName('bank_'+id);
  current=model;
  if(batch)batch.visible=false;
  if(!model)return;
  bed.spindle.value.fromArray(model.userData.spindle??[0,0,0,0]);
  bed.pierTint.value.setHex(model.userData.lamp);
  cycle.set(0,0,0);
  if(!batch){
   batch=new THREE.InstancedMesh(model.geometry,material,8);
   batch.userData.scenicOnly=true;
   batch.receiveShadow=true;
   scene.add(batch);
  }
  batch.name=model.name;
  const [offset,,y]=bearingSeat(id);
  field=survey(THREE,id);
  level=y;
  if(field)bed.driftTint.value.copy(field.deposit.value);
  for(let i=0;i<8;i++){
   const yaw=Math.floor(i/2)*Math.PI/2;
   const x=i%2?offset:-offset;
   pose.makeRotationY(yaw).setPosition(x*Math.cos(yaw),0,-x*Math.sin(yaw));
   batch.setMatrixAt(i,pose);
  }
  batch.instanceMatrix.needsUpdate=true;
  fit();
  sky.value.setHex(art.rig?.sky??art.edge??0xc5deff);
  batch.visible=true;
 }
 return {
  update(dt,still,active,total){
   if(!batch?.visible)return;
   const target=total?Math.min(1,Math.max(0,active/total)):0;
   if(still){cycle.set(0,target,0);return}
   cycle.y+=(target-cycle.y)*Math.min(1,dt*3);
   cycle.x+=dt;
   // Integrate speed so adding/removing a laser never jumps a rotor.
   cycle.z+=dt*(.66+.86*cycle.y);
  },
  setWorld(next){art=next;mount()},
  setPrecision(enabled){
   if(enabled===precision)return;
   precision=enabled;
   fit();
  },
  detail:()=>batch?.visible?quality:null,
  setSource(source,sample){library=source;grain.value=sample;mount()},
  name:()=>batch?.visible?batch.name:null
 };
}
