import {fixedStructure} from './scenic-joints.js';

// A depth-only pass over opaque, rigid, overlapping portions of the shore.
// It reuses the actual triangles, depth convention and playable-field cut.
// Keep the original depth test for every colour draw, including equal ties.
const solid=new Set(['Basalt','Masonry','Strata','Cornice','Terrace','Cedar','Moss','Roof','Snow']);

export const foregroundRamp=Object.freeze({start:17.25,end:27.05,drop:9.6});

// Bend the view only along the sightline. The previous narrow square
// falloff sheared crowns and arches sideways at the corners as the camera
// turned. The 9.8 m ramp limits its steepest gradient to 1.47 m/m.
// The far bank, deck, pier seats and ordinary playing angle stay fixed.
// Apply exactly the same projection to the outline, depth and colour passes.
export function frameBank(vertex){
 const {start,end,drop}=foregroundRamp;
 return vertex.replace('#include <project_vertex>',`
  #include <project_vertex>
  float angleY=viewMatrix[1].z;
  if(angleY>.0 && angleY<.57){
   vec2 towards=normalize(vec2(viewMatrix[0].z,viewMatrix[2].z));
   float foreground=smoothstep(${start},${end},dot(shore.xz,towards));
   float drop=${drop}*foreground*(1.-smoothstep(.26,.57,angleY));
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
  const articulated=!!parent.geometry.attributes._axis;
  const key=side+':'+articulated;
  let depth=materials.get(key);
  if(!depth){
   depth=new THREE.MeshBasicMaterial({colorWrite:false,side});
   depth.name='Quay depth';
   depth.customProgramCacheKey=()=>'quay-depth:'+articulated;
   depth.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 shore;\n'+frameBank(shader.vertexShader).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     shore=(modelMatrix*vec4(transformed,1.)).xyz;
    `);
    if(articulated)fixedStructure(shader);
    shader.fragmentShader=`varying vec3 shore;
     void main(){
      ${clearance}
      gl_FragColor=vec4(0.);
     }`;
   };
   materials.set(key,depth);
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
