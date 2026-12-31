// The complete set is one Blender asset. Each head takes a single mesh with
// a baked cavity channel and a per-face finish index in TEXCOORD_1.
const kinds=new Set(['bender','dualReflector','prism','tangler','conduit','doppler',
 'logicGate','primaryLogicGate','multiFilter','teleporter','mobileTeleporter',
 'starburst','quadBender','twister','complementor']);
const roles=['Naval enamel','Titanium chamfers','Copper fittings','Porcelain'];

function enamel(shader){
 shader.uniforms.driveCoats={value:this.userData.coats};
 shader.vertexShader=`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
  uniform vec3 driveCoats[5];
  varying vec3 driveFinish;
  varying float driveSlot;
 `+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  driveSlot=uv1.x;
  driveFinish=driveCoats[int(uv1.x+.5)];
 `);
 shader.fragmentShader='varying vec3 driveFinish; varying float driveSlot;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb*=driveFinish;
  `)
  .replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   float polished=step(.5,driveSlot)*(1.-step(2.5,driveSlot));
   metalnessFactor=mix(.26,.64,polished);
   roughnessFactor=mix(.36,.245,polished);
  `)
  .replace('#include <opaque_fragment>',`
   vec3 viewDir=normalize(vViewPosition);
   float graze=1.-clamp(dot(viewDir,normal),0.,1.);
   outgoingLight+=driveFinish*(.045+.32*graze*graze);
   #include <opaque_fragment>
  `);
}

export function createHousings(THREE,loader,onReady,illumination){
 let kit,pending;
 const coats=new Map();
 return (type,deck,paint,preload=false)=>{
  if(!paint||!kinds.has(type)||!loader.loadAsync)return;
  if(!pending){
   pending=new Set();
   loader.loadAsync(new URL('../assets/models/workshops/drive-housings.glb',import.meta.url).href)
    .then(({scene})=>{
     kit=scene;
     for(const name of pending)onReady?.(name);
     pending.clear();
    },()=>{kit=null;pending.clear()});
  }
  if(kit===undefined)pending.add(type);
  if(preload)return;
  const part=kit?.getObjectByName('Drive_'+type);
  if(!part?.isMesh)return;
  if(!coats.has(deck)){
   const m=part.material.clone();
   m.envMapIntensity=.49;
   m.userData.coats=roles.map(role=>new THREE.Color(paint[role]));
   m.userData.coats.push(new THREE.Color(0x102239));
   m.onBeforeCompile=enamel;
   illumination?.apply(m,{drive:true});
   coats.set(deck,m);
  }
  const fitted=part.clone(false);
  fitted.material=coats.get(deck);
  fitted.receiveShadow=true;
  fitted.userData.catalogMesh=true;
  return fitted;
 };
}
