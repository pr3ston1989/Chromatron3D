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

// The shoulder shares one indexed mesh, material and eight transforms.
// The machining UV and cavity colour are baked into the Blender model.
function stone(THREE,grain,sky,bed){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true});
 mat.customProgramCacheKey=()=>'quay-bearing';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.stratum=grain;
  shader.uniforms.heelLight=sky;
  Object.assign(shader.uniforms,bed);
  const io='varying vec4 footing; varying float bedding;\n';
  shader.vertexShader=io+`
   #ifndef USE_UV1
    attribute vec2 uv1;
   #endif
   uniform sampler2D bankHeight;
   uniform float seatLevel;
  `+shader.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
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
  shader.fragmentShader=io+'uniform sampler2D stratum; uniform vec3 heelLight,driftTint;\n'+shader.fragmentShader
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
    outgoingLight+=heelLight*(.011+.12*alloy)*rim*rim+diffuseColor.rgb*lamp*1.35;
    #include <opaque_fragment>`);
 };
 return mat;
}

export function createAbutments(THREE,scene,survey=()=>null){
 let library,art,batch;
 const grain={value:null},sky={value:new THREE.Color()};
 const bed={bankHeight:{value:null},seatLevel:{value:0},driftTint:{value:new THREE.Vector3()}};
 const material=stone(THREE,grain,sky,bed);
 const pose=new THREE.Matrix4();
 let field,level;
 // A survey can finish after the first frame or a rapid level switch.
 // Read only the current field, without recompiling the material.
 material.onBeforeRender=()=>{
  bed.bankHeight.value=field?.sheet.value??null;
  bed.seatLevel.value=field?.ready.value?level:0;
 };
 function mount(){
  if(!art||!library)return;
  const id=art.region??(art.scene==='kepler'?'observatory':art.id);
  const model=library.getObjectByName('bank_'+id);
  if(batch)batch.visible=false;
  if(!model)return;
  if(!batch){
   batch=new THREE.InstancedMesh(model.geometry,material,8);
   batch.userData.scenicOnly=true;
   batch.receiveShadow=true;
   scene.add(batch);
  }
  batch.name=model.name;
  batch.geometry=model.geometry;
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
  batch.computeBoundingSphere();
  if(field)batch.boundingSphere.radius+=8;
  sky.value.setHex(art.rig?.sky??art.edge??0xc5deff);
  batch.visible=true;
 }
 return {
  setWorld(next){art=next;mount()},
  setSource(source,sample){library=source;grain.value=sample;mount()},
  name:()=>batch?.visible?batch.name:null
 };
}
