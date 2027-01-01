// Blender exports each hinge in mesh coordinates, so a whole district can
// articulate without a per-object timer, matrix palette or draw per joint.
const bearingAttributes=`
 #ifndef USE_UV2
  attribute vec2 uv2;
 #endif
 attribute vec3 _hinge;
 attribute vec3 _axis;
`;

// Both uv2 components are constant across each rigid piece. The sign of
// the second distinguishes a linear guide from an angular travel stop.
export function articulate(shader,clock){
 shader.uniforms.mechanismTime=clock;
 // One exact 24-bit integer per vertex. Decode before interpolation so
 // that light fades linearly across a facet, including on moving parts.
 const light='varying vec3 vLocalBounce;\n';
 shader.vertexShader=light+bearingAttributes+'attribute highp float _spill;\nuniform float mechanismTime;\n'+shader.vertexShader
 .replace('#include <beginnormal_vertex>',`
  #include <beginnormal_vertex>
  highp vec3 bytes=mod(floor(_spill*vec3(1.,1./256.,1./65536.)),256.)/255.;
  vLocalBounce=bytes*bytes;
  vec3 drivenPoint=position;
  if(uv2.x!=0. && mechanismTime!=0.){
   float phase=uv2.x*mechanismTime;
   if(uv2.y<0.){
    drivenPoint-=_axis*(uv2.y*sin(phase));
   }else{
    float angle=uv2.y==0.?phase:uv2.y*sin(phase);
    float c=cos(angle),s=sin(angle);
    vec3 arm=position-_hinge;
    drivenPoint=_hinge+c*arm+s*cross(_axis,arm)+(1.-c)*dot(_axis,arm)*_axis;
    objectNormal=c*normal+s*cross(_axis,normal)+(1.-c)*dot(_axis,normal)*_axis;
   }
  }
 `)
 .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=drivenPoint;');
 shader.fragmentShader=light+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  totalEmissiveRadiance+=vLocalBounce*(.14+.72*diffuseColor.rgb);
 `);
}

// The land depth prepass and cached shadow map must never leave the
// moving part's rest pose behind. Collapse its complete triangles only
// in these static passes. The colour draw writes true depth as usual.
export function fixedStructure(shader){
 shader.vertexShader=bearingAttributes+shader.vertexShader.replace(
  '#include <begin_vertex>', '#include <begin_vertex>\n if(uv2.x!=0.)transformed=_hinge;');
}

const shadows=new WeakMap();
export function staticShadow(THREE){
 if(!shadows.has(THREE)){
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  depth.onBeforeCompile=fixedStructure;
  shadows.set(THREE,depth);
 }
 return shadows.get(THREE);
}
