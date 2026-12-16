// The same Blender file supplies a rail for the platform and fittings for
// all its optical heads. The two scene loaders can ask for it in either order.
const kits=new Map();
const styles={
 kepler:    [0x122747,0x7092b9,0xec924b,0xe5f2ff,0xb7dcff],
 garden:    [0x124b49,0x99713b,0xf7a341,0xffedb5,0xffd98d],
 grotto:    [0x2a1647,0x8460aa,0xe193ca,0xe5d6ff,0xc3b3ff],
 polar:     [0x0c244e,0x567ca2,0xff6611,0xe3f6ff,0xa7ebff],
 forge:     [0x241928,0x774538,0xff6419,0xffcc88,0xffb978],
 abyss:     [0x032e42,0x238486,0xe59a53,0xabfff1,0x68ffdc],
 sanctuary: [0x123947,0x385263,0xde873a,0xe9cc9e,0xffcb74]
};

export const workshopPaint=Object.fromEntries(Object.entries(styles).map(([id,[body,brushed,metal,ceramic,edge]])=>
 [id,{'Naval enamel':body,'Titanium chamfers':brushed,'Copper fittings':metal,
  'Porcelain':ceramic,'Diamond cut edges':edge}]));

// Reflected light is strongest near the rail. The centre remains a neutral
// reference for comparing the colour of the beam and receiving crystal.
const reflections={
 polar:`
  float drift=sin(tableP.x*.92+tableP.y*.36+sheet.r*.9);
  outgoingLight*=vec3(.87,.99,1.10);
  outgoingLight+=vec3(.052,.109,.17)*bank*(.7+.3*drift);
  outgoingLight+=vec3(.06,.099,.12)*smoothstep(.54,.83,sheet.r)*bank;`,
 forge:`
  float furnace=exp(-.30*pow(abs(along-6.5),2.))+.72*exp(-.40*along*along);
  outgoingLight*=mix(vec3(.94,.88,.86),vec3(.74,.67,.67),bank);
  outgoingLight+=vec3(.24,.054,.009)*bank*bank*furnace*(.95+.05*sin(2.*shopTime));`,
 abyss:`
  vec2 flow=tableP*1.41+sin(tableP.yx*.97+shopTime*.41);
  float crest=sin(flow.x+.43*shopTime)+cos(flow.y-.52*shopTime);
  float web=1.-smoothstep(.01,.29+fwidth(crest),abs(crest));
  outgoingLight*=mix(vec3(.77,.98,1.02),vec3(.33,.75,.91),bank);
  outgoingLight+=vec3(.047,.132,.135)*bank*web;`,
 garden:`
  outgoingLight*=mix(vec3(1.),vec3(.83,.79,.69),bank);
  outgoingLight+=vec3(.13,.066,.005)*bank*max(0.,.48+.52*sin(.54*along));`,
 grotto:`
  outgoingLight+=bank*mix(vec3(.003,.068,.11),vec3(.132,.012,.09),
    smoothstep(-3.,3.,tableP.x+.31*tableP.y));`,
 sanctuary:`
  outgoingLight*=mix(vec3(1.),vec3(.81,.75,.86),bank);
  outgoingLight+=vec3(.17,.089,.03)*bank*exp(-.19*along*along);`
};

// Installed after the panel sample so the edge shares its physical scale,
// mineral pattern and screen-space derivatives. No additional render pass.
export function finishTable(material,deck,time){
 const reflection=reflections[deck];
 if(!reflection)return;
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'|table-'+deck;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.shopTime=time;
  shader.fragmentShader='uniform float shopTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    vec2 tableP=panelXZ;
    float across=max(abs(tableP.x),abs(tableP.y));
    float along=min(abs(tableP.x),abs(tableP.y));
    float bank=smoothstep(5.3,9.78,across);
    outgoingLight*=1.-.14*bank-.10*smoothstep(8.7,9.78,across);
    ${reflection}
    // Narrow highlights on the illuminated side of the cut only.
    float glint=max(bevel.x*step(.0,local.x),bevel.y*step(.0,-local.y));
    outgoingLight+=vec3(.065)*glint*detail*field;
   }
   #include <opaque_fragment>`);
 };
}

export function loadWorkshop(deck,loader){
 if(!Object.hasOwn(styles,deck))return null;
 if(!kits.has(deck)){
  const url=new URL(`../assets/models/workshops/${deck}.glb`,import.meta.url);
  kits.set(deck,loader.loadAsync(url.href).then(({scene})=>{
   scene.traverse(n=>{
    if(!n.isMesh)return;
    n.receiveShadow=true;
    n.userData.catalogMesh=true;
    n.material.envMapIntensity=.53;
   });
   return scene;
  }).catch(()=>null)); // Keep the underlying table and optical heads playable.
 }
 return kits.get(deck);
}

export function mountVerge(THREE,root,kit){
 const rim=kit?.getObjectByName('Verge');
 if(!rim)return;
 rim.updateWorldMatrix(true,true);
 const rotation=new THREE.Matrix4();
 rim.traverse(node=>{
  if(!node.isMesh)return;
  const side=new THREE.InstancedMesh(node.geometry,node.material,4);
  side.name='Table rim · '+node.material.name;
  for(let i=0;i<4;i++)side.setMatrixAt(i,rotation.makeRotationY(Math.PI*.5*i).multiply(node.matrixWorld));
  side.receiveShadow=true;
  side.computeBoundingSphere();
  root.add(side);
 });
}

export function createWorkshopFittings(loader,onReady){
 const active=new Map();
 return (deck,type)=>{
  if(!workshopPaint[deck]||type==='wall'||!loader.loadAsync)return;
  if(!active.has(deck)){
   const pending={types:new Set()};
   active.set(deck,pending);
   loadWorkshop(deck,loader).then(kit=>{
    active.set(deck,{kit});
    if(kit)for(const name of pending.types)onReady?.(name);
   });
  }
  const {kit,types}=active.get(deck);
  types?.add(type);
  return kit?.getObjectByName(({laser:'Lamp',target:'Collet',mirror:'Pivot',filter:'Wheel',splitter:'Fork'})[type]??'Shoe');
 };
}
