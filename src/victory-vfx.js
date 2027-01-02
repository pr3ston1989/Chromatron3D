// One instanced draw for all receivers. Stagger the two expanding rings
// by the last contributing beam in the actual trace, including dark goals.
export function waveTiming(pieces,segments){
 const last=new Map();
 for(let i=0;i<segments.length;i++){
  const {nx,ny}=segments[i];
  last.set(ny*15+nx,(i+1)/segments.length);
 }
 return pieces.filter(p=>p.type==='target'&&!p.inTray).map(p=>({
  p,delay:.32*(last.get(p.y*15+p.x)??1)
 }));
}

export function createVictoryFX(THREE,world,pieces,palette,point,segments=[]){
 const timings=waveTiming(pieces,segments);
 const plate=new THREE.InstancedBufferGeometry();
 const base=new THREE.PlaneGeometry(1,1);
 plate.setIndex(base.index);
 plate.setAttribute('position',base.attributes.position);
 const offsets=[],tints=[];
 for(const {p,delay} of timings){
  const pos=point(p.x,p.y,.1);
  const c=new THREE.Color(p.color?palette[p.color]:0xa7c3ec);
  offsets.push(pos.x,pos.z,delay);
  tints.push(c.r,c.g,c.b);
 }
 plate.instanceCount=timings.length;
 plate.setAttribute('seat',new THREE.InstancedBufferAttribute(new Float32Array(offsets),3));
 plate.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array(tints),3));
 const material=new THREE.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{clock:{value:0}},
  vertexShader:`
   attribute vec3 seat,tint;
   varying vec2 spot;
   varying vec3 hue;
   varying float age;
   uniform float clock;
   void main(){
    spot=position.xy*2.;
    age=clock-seat.z;
    hue=tint;
    vec2 pos=seat.xy+spot*vec2(1.52,-1.52);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos.x,.16,pos.y,1.);
   }`,
  fragmentShader:`
   varying vec2 spot;
   varying vec3 hue;
   varying float age;
   float ring(float t,float r,float aa){
    float life=clamp(t/.78,0.,1.);
    float d=abs(r-(.19+.72*life));
    return smoothstep(0.,.04,t)*(1.-life)*(1.-smoothstep(.0,.038+aa,d));
   }
   void main(){
    float r=length(spot);
    float aa=fwidth(r);
    float power=ring(age,r,aa)+.58*ring(age-.15,r,aa);
    gl_FragColor=vec4(mix(hue,vec3(1.),.24),power*.94);
   }`
 });
 const mesh=new THREE.Mesh(plate,material);
 mesh.name='Victory wave';mesh.frustumCulled=false;mesh.renderOrder=21;
 world.add(mesh);
 return {
  update(t){material.uniforms.clock.value=t;return t<1.26},
  dispose(){world.remove(mesh);plate.dispose();material.dispose()}
 };
}
