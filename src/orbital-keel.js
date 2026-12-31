// The ceiling of each quadrant intersects the original circular track.
// Keep the two GLBs in their native 1:1 scale and reuse the dock clock.
import {mountServiceRing} from './station-gallery.js';

export const keelBase=-9.94;

export function loadKeel(loader,world){
 const url=new URL(`../assets/models/scenery/${world}-keel.glb`,import.meta.url);
 return loader.loadAsync(url.href).then(asset=>asset.scene);
}

export function mountKeel(THREE,parent,model,world,clock){
 mountServiceRing(THREE,parent,model,keelBase-parent.position.y);
 // The instanced sectors share the source materials. Finish them once,
 // after the normal shipyard or observatory hull shader has been applied.
 return ()=>{
  const seen=new Set(),yard=world==='shipyard';
  model.traverse(part=>{
   if(!part.isMesh||seen.has(part.material))return;
   const m=part.material;
   seen.add(m);
   const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'|keel-'+world;
   m.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.keelTime=clock;
    shader.fragmentShader='uniform float keelTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     {
      vec3 local=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 radial=normalize(vec3(local.x,0.,local.z));
      vec3 surface=normal*mat3(viewMatrix);
      float radius=length(local.xz);
      float phase=atan(local.z,local.x)*${yard?'4.':'3.'}+${yard?'-.91':'.56'}*keelTime;
      float sweep=pow(max(0.,cos(phase)),8.);
      vec2 axis=vec2(radius,local.y)-${yard?'vec2(10.04,-7.24)':'vec2(6.47,-7.32)'};
      float strip=exp(-2.2*dot(axis,axis));
      vec3 light=${yard?'vec3(1.,.232,.026)':'vec3(.024,.46,.88)'};
      float edge=abs(dot(surface,radial));
      vec3 window=totalEmissiveRadiance*(.37+.95*sweep);
      float metal=.41+.28*edge+.23*max(0.,surface.y);
      // Wide running tracks, scribed lips and polish from the bogies.
      // Filter the narrow groove before it becomes subpixel at the far dock.
      float lane=abs(axis.x);
      float fw=max(.002,fwidth(lane));
      float detail=1.-smoothstep(.05,.24,fw);
      float groove=(1.-smoothstep(.019,.052+fw,abs(lane-.87)))*detail;
      float track=(1.-smoothstep(.12,.23+fw,abs(lane-.55)))*max(0.,surface.y);
      metal*=1.-.49*groove+.17*track;
      float polish=pow(max(0.,dot(normalize(vViewPosition),normal)),6.)*track;
      outgoingLight=(outgoingLight-totalEmissiveRadiance)*metal+window;
      outgoingLight+=light*(.045+.14*sweep)*polish;
      outgoingLight+=light*(.21+.53*sweep)*strip*(.49+.51*edge);
      outgoingLight+=vec3(.006,.018,.052)*smoothstep(6.6,10.,-local.y);
     }
     #include <opaque_fragment>`);
   };
  });
 };
}
