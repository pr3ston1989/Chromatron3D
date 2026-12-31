// Blender's second UV pair carries a light weight and the freedom of each
// vertex. A sewn edge has zero travel. Two negative IDs select rigid axles.
// All eight quays use the same GPU program and existing (pausable) tide clock.
export function animateCanopy(shader){
 const io='varying float lampPower;\n';
 shader.vertexShader=io+`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
  mat2 bearing(float t){
   float c=cos(t),s=sin(t);
   return mat2(c,s,-s,c);
  }
 `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
  #include <beginnormal_vertex>
  vec3 local=position;
  float travel=uv1.y;
  if(travel < -1.5){
   // The press globe's pen follows the tilted rail in the XZ plane.
   vec3 axle=vec3(17.92,14.23,0.);
   local-=axle;
   mat2 incline=bearing(.379);
   mat2 spin=bearing(-.67*tide);
   local.yz=transpose(incline)*local.yz;
   local.xz=spin*local.xz;
   local.yz=incline*local.yz;
   local+=axle;
   objectNormal.yz=transpose(incline)*objectNormal.yz;
   objectNormal.xz=spin*objectNormal.xz;
   objectNormal.yz=incline*objectNormal.yz;
  }else if(travel < -.5){
   // Same angular rate as the steam press cam in court-workshops.
   vec2 axle=vec2(14.38,0.);
   mat2 crank=bearing(2.15*tide);
   local.yz=axle+crank*(local.yz-axle);
   objectNormal.yz=crank*objectNormal.yz;
  }else if(travel>0.){
   float phase=dot(position,vec3(.88,-1.47,.56));
   float roll=sin(phase+tide*2.15)+.37*sin(phase*1.83+tide*3.47);
   local+=vec3(.124*roll,.054*sin(phase+tide*2.04),-.198*roll)*travel;
   objectNormal.xz=bearing(.149*roll*travel)*objectNormal.xz;
  }
  float pulse=.77+.23*sin(2.51*tide+dot(local,vec3(1.37,2.01,-1.42)));
  lampPower=uv1.x*pulse;
 `).replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=local;');
 shader.fragmentShader=io+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  totalEmissiveRadiance+=lampPower*diffuseColor.rgb;
 `);
}
