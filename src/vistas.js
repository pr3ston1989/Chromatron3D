import {articulate} from './scenic-joints.js';

// The eight survey meshes are saved in world coordinates. Each landmark
// shares the same finish and uses one draw, including all its running lights.

function finish(THREE,time,accent){
 const material=new THREE.MeshStandardMaterial({vertexColors:true});
 material.customProgramCacheKey=()=>'vista-castings';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{vistaTime:time,vistaSky:accent});
  const io='varying vec4 vCoat; varying vec3 vSite;\n';
  shader.vertexShader=io+`
   #ifndef USE_UV1
    attribute vec2 uv1;
   #endif
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vCoat=vec4(uv,uv1);
   vSite=transformed;
  `);
  articulate(shader,time);
  shader.fragmentShader=io+'uniform float vistaTime; uniform vec3 vistaSky;\n'+shader.fragmentShader
   .replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    // At grazing angles a skylight can cross the near edge of the
    // platform. Test in world space before sampling the shadow map.
    if(vSite.y>0. && cameraPosition.y>vSite.y){
     vec2 hit=vSite.xz+(vSite.xz-cameraPosition.xz)*vSite.y/(cameraPosition.y-vSite.y);
     if(max(abs(hit.x),abs(hit.y))<10.15) discard;
    }
   `)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vCoat.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vCoat.y;')
   .replace('#include <opaque_fragment>',`
    float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float sweep=.5+.5*cos(.57*vSite.x+.8*vSite.y-.42*vSite.z-vistaTime*1.52);
    float lamp=vCoat.z*(.68+.21*sweep*sweep);
    outgoingLight+=diffuseColor.rgb*lamp;
    outgoingLight+=vistaSky*vCoat.w*(.018+.25*vCoat.y)*edge*edge;
    #include <opaque_fragment>
   `);
 };
 return material;
}

export function createVistas(THREE,scene,request,invalidate){
 const time={value:0},accent={value:new THREE.Color()};
 const cache=new Map();
 const material=finish(THREE,time,accent);
 let active=null,visible=null;
 function show(id,model){
  if(active!==id)return;
  visible=model;
  scene.add(model);
  invalidate();
 }
 function setWorld(art){
  const id=art.region?null:art.scene==='kepler'?'observatory':art.id;
  if(visible)scene.remove(visible);
  visible=null;
  active=id;
  if(!id)return;
  accent.value.setHex(art.rig?.sky??art.edge);
  if(cache.has(id)){
   const mesh=cache.get(id);
   if(mesh)show(id,mesh);
   return;
  }
  cache.set(id,null);
  request(id).then(source=>{
   const geometry=source.getObjectByName('vista-'+id)?.geometry;
   if(!geometry?.attributes._axis)throw Error('Missing bearings on '+id);
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name='vista-'+id;
   mesh.userData.scenicOnly=true;
   mesh.receiveShadow=true;
   cache.set(id,mesh);
   show(id,mesh);
  }).catch(error=>{
   cache.delete(id);
   console.warn('Landscape landmark unavailable',id,error);
  });
 }
 return {setWorld,update(dt,still){
  if(visible)time.value=still?0:time.value+dt;
 },name:()=>visible?.name??null};
}
