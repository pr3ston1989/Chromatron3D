// The corner shelf projects out from the diagonal seam of each pier.
// The light hits the socket, bracket and adjacent courses. No point-light
// arrays, shadow maps or per-frame CPU updates are needed for four lamps.
const finishes={
 japan:0xff9b54, greece:0xffcf73, rome:0xff6821, nordic:0x61eaff,
 cyber:0xff379c, steam:0xffa43e, springs:0xffdb60, ink:0x58ddff
};
const offset=11.07;

export function cornerLight(THREE,probe){
 const color=new THREE.Color(finishes[probe.region]);
 return {value:new THREE.Vector4(color.r,color.g,color.b,offset)};
}

export function mountCorners(THREE,record,library,coat){
 const name='Crown_'+record.definition.region;
 const source=library?.getObjectByName(name);
 if(!source?.isMesh)return;
 const mat=source.material.clone();
 coat(mat);
 const batch=new THREE.InstancedMesh(source.geometry,mat,4);
 batch.name=name;
 batch.castShadow=batch.receiveShadow=true;
 const pose=new THREE.Matrix4();
 for(let side=0;side<4;side++){
  const yaw=side*Math.PI/2-Math.PI/4;
  pose.makeRotationY(yaw).setPosition(-Math.SQRT2*offset*Math.sin(yaw),0,-Math.SQRT2*offset*Math.cos(yaw));
  batch.setMatrixAt(side,pose);
 }
 record.root.add(batch);
}

// One draw across enamel, gilt, glass and the hearth flame. Each receives
// its own finish from UV0. Only the tips in the Roman brazier move.
export function lightCorner(shader){
 const io='varying float lantern;\n';
 shader.vertexShader=io+`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
 `+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  lantern=uv1.x;
  if(uv1.y>0.){
   float wind=tide*5.7+position.z*3.1;
   transformed.x+=uv1.y*(.121*sin(wind)+.073*sin(1.71*wind));
   transformed.y+=uv1.y*.15*cos(wind*1.25);
  }
 `);
 shader.fragmentShader=io+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  totalEmissiveRadiance+=lantern*lampPulse*diffuseColor.rgb*(.43+.4*eveningWash);
 `);
}

export const pulse=`
 float lampPulse=1.12+.105*sin(tide*2.7+dot(sign(shore.xz),vec2(1.5,.74)));`;

export const penumbra=`
 vec3 deltaLamp=vec3(sign(shore.xz)*quayLight.w-shore.xz,-.032-shore.y).xzy;
 float lampSq=dot(deltaLamp,deltaLamp);
 if(lampSq<12.25){
  vec3 axis=normal*mat3(viewMatrix);
  float incidence=max(dot(axis,deltaLamp)*inversesqrt(.015+lampSq),0.);
  float pool=lampPulse*(.15+.85*incidence)*(1.-smoothstep(.0,12.25,lampSq))/(.59+lampSq);
  outgoingLight+=quayLight.rgb*(.092+.69*diffuseColor.rgb)*pool*eveningWash;
 }`;
