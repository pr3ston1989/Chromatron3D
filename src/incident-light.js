// The normal beam mesh merges colours travelling in either direction.
// Reconstruct just the incoming side for inspection. Use the actual mask
// of each edge, including a mid-flight change of an entangled photon.
export function incomingBand(segments,source,target){
 const dx=Math.sign(target.x-source.x),dy=Math.sign(target.y-source.y);
 const length=Math.max(Math.abs(target.x-source.x),Math.abs(target.y-source.y));
 if(!length||length>14||source.x+dx*length!==target.x||source.y+dy*length!==target.y)return [];
 const bands=new Array(length).fill(0);
 for(const {x,y,nx,ny,color} of segments){
  if(nx-x!==dx||ny-y!==dy)continue;
  const i=dx?(x-source.x)*dx:(y-source.y)*dy;
  if(i>=0&&i<length&&source.x+i*dx===x&&source.y+i*dy===y)bands[i]|=color;
 }
 return bands.includes(0)?[]:bands;
}

// One camera-facing, depth-tested strip. The slightly darker edge separates
// white from ice and saturated blue from the sea. No extra post-process pass.
export function createIncidentStrip(THREE,parent,point,palette){
 const geometry=new THREE.BufferGeometry();
 function attribute(name,size){
  const buffer=new THREE.BufferAttribute(new Float32Array(14*6*size),size);
  buffer.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute(name,buffer);
  return buffer;
 }
 const position=attribute('position',3),coord=attribute('uv',2),tint=attribute('tint',3);
 const axis=new THREE.Vector3(),color=new THREE.Color();
 const material=new THREE.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,
  forceSinglePass:true,toneMapped:false,
  uniforms:{axis:{value:axis},clock:{value:0}},
  vertexShader:`
   uniform vec3 axis;
   attribute vec3 tint;
   varying vec3 hue;
   varying vec2 route;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    vec3 side=cross(mat3(modelViewMatrix)*axis,normalize(eye.xyz));
    eye.xyz+=side/max(length(side),.0001)*uv.y*.30;
    route=uv;
    hue=tint;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform float clock;
   varying vec3 hue;
   varying vec2 route;
   void main(){
    float r=abs(route.y);
    float aa=clamp(.53*fwidth(route.y),.012,.23);
    float edge=1.-smoothstep(.54-aa,.54+aa,r);
    float beam=1.-smoothstep(.31-aa,.31+aa,r);
    float fog=exp(-3.8*r*r)*(1.-smoothstep(.78,1.,r));
    float wave=fract(route.x*.37-clock*.64);
    float pulse=smoothstep(.48,.94,wave)*(1.-smoothstep(.94,1.,wave));
    float hot=exp(-r*r/(.012+aa*aa));
    vec3 energy=hue*(1.19+.44*pulse)+vec3(.68+.87*pulse)*hot;
    vec3 rim=mix(hue,vec3(.004,.012,.034),edge);
    gl_FragColor=vec4(mix(rim,energy,beam),max(edge*.94,.73*fog));
   }`
 });
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='incident-spectrum';
 mesh.visible=false;
 mesh.frustumCulled=false;
 mesh.renderOrder=13;
 parent.add(mesh);
 function set(source,target,bands){
  const a=point(source.x,source.y,.78),b=point(target.x,target.y,.78);
  const length=a.distanceTo(b),step=length/bands.length;
  axis.subVectors(b,a).normalize();
  let n=0;
  for(const [i,mask] of bands.entries()){
   color.set(palette[mask]);
   for(const k of [0,1,2,0,2,3]){
    const along=Math.min(length-.31,Math.max(.38,(i+Number(k>=2))*step));
    position.setXYZ(n,a.x+axis.x*along,a.y+axis.y*along,a.z+axis.z*along);
    coord.setXY(n,along,k===1||k===2?1:-1);
    tint.setXYZ(n++,color.r,color.g,color.b);
   }
  }
  geometry.setDrawRange(0,n);
  position.needsUpdate=coord.needsUpdate=tint.needsUpdate=true;
 }
 return {mesh,set,update(seconds){material.uniforms.clock.value=seconds}};
}
