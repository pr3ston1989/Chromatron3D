// Three normally expands the entire BRDF once per point light. These lamps
// have a small range, so most fragments receive no light from most slots.
// Keep Three's attenuation and physical BRDF, but skip a black contribution
// before evaluating the BRDF. This also keeps the driver's shader small.
// Point shadows require constant sampler indices, hence the stock fallback.
export function compactPointLights(chunk){
 const begin=chunk.indexOf('#pragma unroll_loop_start');
 const end=chunk.indexOf('#pragma unroll_loop_end',begin);
 if(begin<0||end<0)return chunk;
 const stop=end+'#pragma unroll_loop_end'.length;
 const original=chunk.slice(begin,stop);
 if(!original.includes('i < NUM_POINT_LIGHTS')||!original.includes('getPointLightInfo('))return chunk;
 return chunk.slice(0,begin)+`
 #if NUM_POINT_LIGHT_SHADOWS > 0
 ${original}
 #else
 for(int slot=0;slot<NUM_POINT_LIGHTS;++slot){
  pointLight=pointLights[slot];
  if(pointLight.color==vec3(0.0))continue;
  // Most beam lights only reach one tile. Outside a finite range Three
  // clamps the falloff to zero. Leave a guard band for length rounding
  // and preserve the distance == 0 convention for infinite lights.
  vec3 offsetToLamp=pointLight.position-geometryPosition;
  float reach=pointLight.distance;
  if(reach>0.&&dot(offsetToLamp,offsetToLamp)>reach*reach*1.00001)continue;
  getPointLightInfo(pointLight,geometryPosition,directLight);
  if(directLight.visible){
   RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
 }
 #endif
 `+chunk.slice(stop);
}
