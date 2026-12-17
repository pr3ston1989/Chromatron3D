// The outer trail is much farther away than the moving Kepler debris.
// Every rock shares the same chipped Blender mesh and baked crevices.
export const chondriteURL=new URL('../assets/models/scenery/orbital-chondrite.glb',import.meta.url).href;

export function mountOuterTrail(THREE,parent,source,yard){
 const pose=new THREE.Object3D(),model=new THREE.Matrix4();
 const count=yard?33:29;
 const group=new THREE.Group();
 group.name='Outer chondrite trail';
 parent.add(group);
 source.updateMatrixWorld(true);
 source.traverse(part=>{
  if(!part.isMesh)return;
  const material=part.material.clone();
  material.customProgramCacheKey=()=> 'outer-chondrite';
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 outward=normal*mat3(viewMatrix);
    float rockSun=max(0.,dot(outward,normalize(vec3(.57,.33,-.74))));
    float rim=1.-abs(dot(normal,normalize(vViewPosition)));
    outgoingLight=outgoingLight*.34+vec3(.29,.194,.118)*pow(rockSun,4.)+vec3(.045,.127,.256)*rim*rim;
    outgoingLight=mix(outgoingLight,vec3(.019,.046,.109),.29*smoothstep(64.,122.,length(vViewPosition)));
    #include <opaque_fragment>`);
  };
  const stones=new THREE.InstancedMesh(part.geometry,material,count);
  for(let i=0;i<count;i++){
   const t=i/(count-1),angle=i*2.39996;
   const azimuth=yard?.36+.56*t:.73+.83*t;
   const radius=72+6*Math.cos(angle*.79)+3*Math.sin(angle);
   const y=yard?-17+10*t:-11-17*t*t;
   pose.position.set(Math.sin(azimuth)*radius,y+2.35*Math.cos(angle*1.7),-Math.cos(azimuth)*radius);
   const s=.16+.72*Math.pow(.5+.5*Math.cos(angle*.73),5);
   pose.scale.set(s*(1+.26*Math.sin(angle)),s*.87,s);
   pose.rotation.set(angle*.31,angle,angle*.83);
   pose.updateMatrix();
   stones.setMatrixAt(i,model.multiplyMatrices(pose.matrix,part.matrixWorld));
  }
  stones.computeBoundingSphere();
  group.add(stones);
 });
 return group;
}

// A wide, brushed reflection of the illuminated atmosphere and a narrower
// solar glint. Both use the same world directions as the sky shader.
export const reflectedLimb=`
 vec3 reflectedLimb(vec3 ray,vec3 planet,vec3 sun,float roughness){
  float horizon=dot(ray,normalize(planet))-.883;
  float width=.008+.084*roughness;
  float edge=exp(-abs(horizon)/width);
  float daylight=smoothstep(.43,1.,dot(ray,normalize(sun)));
  float disc=smoothstep(-width,width,horizon);
  float glint=pow(max(0.,dot(ray,normalize(sun))),mix(132.,18.,roughness));
  return (vec3(.023,.078,.164)*disc+vec3(.132,.34,.68)*edge)*(.28+.72*daylight)
         +vec3(.92,.56,.27)*glint;
 }
`;
