import atlas from '../assets/models/optical-bench/floor-visibility.json' with {type:'json'};

// Baked in Blender, one single-channel strip shared by the entire board.
const rows=Object.keys(atlas.tiles);
const pixels=Uint8Array.from(Object.values(atlas.tiles).map(tile=>atob(tile)).join(''),c=>c.charCodeAt(0));

function sampleFootprint(shader){
 shader.uniforms.contactRows={value:rows.length};
 shader.vertexShader='attribute float contactRow;\nuniform float contactRows;\n'+shader.vertexShader
  .replace('#include <uv_vertex>',`#include <uv_vertex>
    vMapUv.y=(vMapUv.y+contactRow)/contactRows;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
  'diffuseColor.a*=texture2D(map,vMapUv).r;');
}

export function createOpticContactShadows(THREE,parent,{
  maxPieces=256,tileSize=1.3,half=7
}={}){
 const texture=new THREE.DataTexture(pixels,atlas.size,atlas.size*rows.length,THREE.RedFormat);
 texture.needsUpdate=true;
 texture.magFilter=THREE.LinearFilter;
 texture.minFilter=THREE.LinearFilter;
 texture.generateMipmaps=false;
 const material=new THREE.MeshBasicMaterial({
  map:texture,color:0x071429,transparent:true,opacity:.82,
  depthWrite:false,depthTest:true,polygonOffset:true,polygonOffsetFactor:-1,
  side:THREE.DoubleSide
 });
 material.onBeforeCompile=sampleFootprint;
 const geometry=new THREE.PlaneGeometry(atlas.width,atlas.width);
 const row=new THREE.InstancedBufferAttribute(new Float32Array(maxPieces),1);
 geometry.setAttribute('contactRow',row);
 const mesh=new THREE.InstancedMesh(geometry,material,maxPieces);
 mesh.name='instanced-optic-contact-shadows';
 mesh.frustumCulled=false;
 mesh.count=0;
 mesh.renderOrder=2;
 parent.add(mesh);
 const matrix=new THREE.Object3D();
 matrix.position.y=.018;
 function update(pieces){
  const visible=pieces.filter(p=>!p.inTray);
  const count=Math.min(visible.length,maxPieces);
  mesh.count=count;
  for(let i=0;i<count;i++){
   const p=visible[i];
   matrix.position.x=(p.x-half)*tileSize;
   matrix.position.z=(p.y-half)*tileSize;
   row.setX(i,Math.max(0,rows.indexOf(p.type)));
   // Batched bulkheads only translate. Heads rotate about the vertical axis
   // after the bake plane has been laid flat on the deck.
   const turn=p.type==='wall'?0:p.rot??0;
   matrix.rotation.set(-Math.PI/2,-turn*Math.PI/4,0,'YXZ');
   matrix.updateMatrix();
   mesh.setMatrixAt(i,matrix.matrix);
  }
  row.needsUpdate=true;
  mesh.instanceMatrix.needsUpdate=true;
  return count;
 }
 function dispose(){
  parent.remove(mesh);
  geometry.dispose();material.dispose();texture.dispose();
 }
 return {mesh,texture,update,dispose,setPrecision(on){
  material.opacity=on?.89:.82;
  texture.anisotropy=on?4:1;
  texture.needsUpdate=true;
 }};
}
