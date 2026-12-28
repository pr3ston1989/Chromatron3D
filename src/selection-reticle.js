/**
 * One reusable, restrained selection affordance for the entire board.
 * Precision corner brackets on the occupied tile replace large glowing
 * rings around the optical hardware. It never participates in picking,
 * collision detection, reflection or the puzzle solver.
 */
export function createSelectionReticle(THREE,parent,point,tileSize){
 const root=new THREE.Group();
 root.name='selection-precision-brackets';
 root.visible=false;
 parent.add(root);
 // One shared quad per corner. A dark keyline keeps the mint trim visible
 // on snow and polished marble. Measure the stroke in framebuffer pixels
 // so that the far edge stays readable on a scaled laptop screen.
 const quad=new THREE.PlaneGeometry(tileSize*.32,tileSize*.32);
 const trim=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
  uniforms:{intensity:{value:1}},
  vertexShader:`
   varying vec2 corner;
   void main(){
    corner=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 corner;
   uniform float intensity;
   void main(){
    vec2 p=corner-.28;
    vec2 pixel=max(fwidth(p),vec2(.0001));
    // Two capped arms, with the origin facing the outer corner.
    vec2 d=abs(p-clamp(p,vec2(0.),vec2(.55)))/pixel;
    vec2 delta=abs(p)/pixel;
    float dist=min(length(vec2(d.x,delta.y)),length(vec2(delta.x,d.y)));
    float w=clamp(.095/max(pixel.x,pixel.y),1.14,3.);
    float core=1.-smoothstep(w-.48,w+.48,dist);
    float edge=1.-smoothstep(w+.84,w+1.95,dist);
    vec3 color=mix(vec3(.001,.008,.021),vec3(.016,1.,.76)*intensity,core);
    gl_FragColor=vec4(color,edge*.96);
    #include <colorspace_fragment>
   }`
 });
 const floorMat=new THREE.MeshBasicMaterial({
  color:0x57bcd0,transparent:true,opacity:.055,depthWrite:false,
  depthTest:false,side:THREE.DoubleSide
 });
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(tileSize*.91,tileSize*.91),floorMat);
 floor.name='selected-cell-fill';
 floor.rotation.x=-Math.PI/2;
 floor.position.y=.004;
 floor.renderOrder=16;root.add(floor);
 const inset=tileSize*.34;
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const corner=new THREE.Mesh(quad,trim);
  corner.name='selection-corner';
  corner.position.set(sx*inset,.035,sz*inset);
  corner.rotation.x=-Math.PI/2;
  corner.scale.set(-sx,sz,1);
  corner.renderOrder=17;
  root.add(corner);
 }
 function setPiece(piece){
  root.visible=Boolean(piece&&!piece.inTray);
  if(root.visible){
   root.position.copy(point(piece.x,piece.y,.045));
   root.userData.pieceId=piece.id;
  }else root.userData.pieceId=null;
 }
 function update(time,reducedMotion=false){
  if(!root.visible)return;
  const phase=reducedMotion?0:time*.0024;
  const breathe=reducedMotion?0:.035*Math.sin(phase);
  floorMat.opacity=.060+breathe*.5;
  trim.uniforms.intensity.value=1+breathe;
 }
 return {root,setPiece,update,
  dispose(){
   parent.remove(root);
   quad.dispose();floor.geometry.dispose();
   trim.dispose();floorMat.dispose();
  }};
}
