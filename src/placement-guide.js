// The guide lives on the deck below the rays. A single instanced pass lights
// the two strips of tiles. Only the destination marks draw over an optic.
export function createPlacementGuide(THREE,parent,cells,tileSize){
 const root=new THREE.Group(),half=(cells-1)/2;
 root.name='placement-alignment';
 root.visible=false;
 parent.add(root);
 const ink={value:new THREE.Color()},blocked={value:0},exchange={value:0};
 const tile=new THREE.PlaneGeometry(tileSize,tileSize);
 tile.rotateX(-Math.PI/2);
 const strips=new THREE.InstancedMesh(tile,new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{ink},
  vertexShader:`
   varying vec2 cell;
   void main(){
    cell=uv-.5;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec3 ink;
   varying vec2 cell;
   void main(){
    vec2 d=abs(cell);
    vec2 aa=max(fwidth(cell),vec2(.0001));
    float face=1.-smoothstep(.42,.49,max(d.x,d.y));
    // Short registration ticks at each seam, separate from the light path.
    float tick=(1.-smoothstep(.052,.052+aa.x,d.x))*
     (1.-smoothstep(.034,.034+aa.y,abs(d.y-.395)));
    float lip=(1.-smoothstep(0.,aa.x,abs(d.x-.438)))*face;
    gl_FragColor=vec4(mix(ink,vec3(.95),.38*tick),.145*face+.65*tick+.29*lip);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }),2*(cells-1));
 strips.name='placement-row-and-column';
 strips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 strips.frustumCulled=false;
 strips.renderOrder=14;
 root.add(strips);
 const corners=new THREE.Mesh(tile,new THREE.ShaderMaterial({
  uniforms:{ink,blocked,exchange},transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`
   varying vec2 cell;
   void main(){
    cell=uv-.5;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec3 ink;
   uniform float blocked;
   uniform float exchange;
   varying vec2 cell;
   void main(){
    vec2 p=abs(cell);
    float edge=max(p.x,p.y);
    float aa=max(.008,fwidth(edge));
    float bar=abs(edge-.425);
    float corner=smoothstep(.22,.26,min(p.x,p.y));
    float width=max(.021,.68*aa);
    float line=1.-smoothstep(width,width+aa,bar);
    float outer=1.-smoothstep(width+aa,width+2.*aa,bar);
    // At small scales the brackets alone can be lost against a red beam.
    // Cross the foot of the occupied instrument, keeping its lens visible.
    float crossDist=max(abs(p.x-p.y)-max(.046,aa),edge-.19);
    float crossMark=blocked*(1.-smoothstep(0.,aa,crossDist));
    float border=blocked*(1.-smoothstep(aa,2.*aa,crossDist));
    float mark=max(line*corner,crossMark);
    float rim=max(border,outer*corner);
    // Link the gold corners with a fine outline. The upright arrows are
    // batched with the projected receiver badges above the instruments.
    mark=max(mark,exchange*line*.72);
    rim=max(rim,exchange*outer*.88);
    vec3 fill=mix(ink,vec3(1.,.86,.74),crossMark);
    gl_FragColor=vec4(mix(vec3(.006,.019,.042),fill,mark),rim*.96);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 corners.name='placement-corners';
 corners.renderOrder=19;
 root.add(corners);
 const origin=corners.clone();
 origin.name='exchange-origin';
 origin.visible=false;
 root.add(origin);
 const transform=new THREE.Matrix4();
 let lastX,lastY;
 function setCell(cell){
  root.visible=Boolean(cell);
  if(!cell)return;
  const {x,y,occupied,swap,source}=cell;
  ink.value.setHex(swap?0xffcb61:occupied?0xff5569:0x55ffe0);
  blocked.value=occupied&&!swap?1:0;
  exchange.value=swap?1:0;
  origin.visible=!!(swap&&source&&!source.inTray);
  if(origin.visible)origin.position.set((source.x-half)*tileSize,.078,(source.y-half)*tileSize);
  if(x===lastX&&y===lastY)return;
  lastX=x;lastY=y;
  const cx=(x-half)*tileSize,cz=(y-half)*tileSize;
  corners.position.set(cx,.078,cz);
  let index=0;
  for(let i=0;i<cells;i++){
   const pos=(i-half)*tileSize;
   if(i!==x)strips.setMatrixAt(index++,transform.makeRotationY(Math.PI/2).setPosition(pos,.046,cz));
   if(i!==y)strips.setMatrixAt(index++,transform.makeTranslation(cx,.046,pos));
  }
  strips.instanceMatrix.needsUpdate=true;
 }
 return {root,setCell,dispose(){
  parent.remove(root);
  strips.dispose();tile.dispose();
  strips.material.dispose();corners.material.dispose();
 }};
}
