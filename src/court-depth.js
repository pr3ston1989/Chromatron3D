// A depth-only pass over opaque, rigid, overlapping portions of the shore.
// It reuses the actual triangles, depth convention and playable-field cut.
// Keep the original depth test for every colour draw, including equal ties.
const solid=new Set(['Basalt','Masonry','Strata','Cornice','Terrace','Cedar','Moss','Roof','Snow']);

// At low grazing angles the near bank can fill the lens. Project it down
// behind the parapet, with the transition over the channel. The distant
// skyline, the pier at the board and the ordinary playing angle stay fixed.
// Apply exactly the same projection to the outline, depth and colour passes.
export function frameBank(vertex){
 return vertex.replace('#include <project_vertex>',`
  #include <project_vertex>
  float angleY=viewMatrix[1].z;
  if(angleY>.0 && angleY<.57){
   vec2 towards=normalize(vec2(viewMatrix[0].z,viewMatrix[2].z));
   float outside=smoothstep(19.2,22.6,max(abs(shore.x),abs(shore.z)));
   float nearBank=smoothstep(7.,18.,dot(shore.xz,towards));
   float drop=9.6*outside*nearBank*(1.-smoothstep(.26,.57,angleY));
   mvPosition.xyz-=viewMatrix[1].xyz*drop;
   gl_Position=projectionMatrix*mvPosition;
  }
 `);
}

// The heavy, mostly opaque masonry and trim are worth priming in the
// historic and industrial harbours. Keep the sparse toy and ink façades
// on the smaller pass, including the offset comic outlines.
const trim=new Set(['Gold','Light','Silk','Lacquer','Sign','Landmark','Framework','Skyline','Shadow','Windows']);
export function primeShore(THREE,group,clearance,region){
 const deep=region&&region!=='ink'&&region!=='springs';
 const materials=new Map(),parts=[];
 group.traverse(part=>{
  if(!part.isMesh||part.isInstancedMesh||part.isSkinnedMesh||part.morphTargetInfluences)return;
  const mat=part.material;
  if(!(solid.has(mat.name)||deep&&trim.has(mat.name))||mat.transparent||mat.alphaTest||mat.alphaHash||mat.polygonOffset||
     mat.displacementMap||!mat.depthWrite||!mat.depthTest||mat.depthFunc!==THREE.LessEqualDepth)return;
  parts.push(part);
 });
 for(const parent of parts){
  const {side}=parent.material;
  let depth=materials.get(side);
  if(!depth){
   depth=new THREE.MeshBasicMaterial({colorWrite:false,side});
   depth.name='Quay depth';
   depth.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 shore;\n'+frameBank(shader.vertexShader).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     shore=(modelMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader=`varying vec3 shore;
     void main(){
      ${clearance}
      gl_FragColor=vec4(0.);
     }`;
   };
   materials.set(side,depth);
  }
  const cover=new THREE.Mesh(parent.geometry,depth);
  cover.name='Depth · '+parent.material.name;
  cover.renderOrder=-80;
  cover.userData.shoreDepth=true;
  cover.matrixAutoUpdate=false;
  cover.raycast=()=>{};
  parent.add(cover);
 }
}
