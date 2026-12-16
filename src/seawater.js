/** Water light on scenery only. Optics and the playable grid keep their own lighting. */
export function applySeawater(material,time,rayShadow=null){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+(rayShadow?'|seabed':'|seawater');
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.seaTime=time;
  if(rayShadow){
   shader.uniforms.mantaCentre=rayShadow;
   shader.fragmentShader='uniform vec3 mantaCentre;\n'+shader.fragmentShader;
  }
  shader.vertexShader='varying vec3 seabedPoint;\n'+shader.vertexShader.replace(
   '#include <project_vertex>','#include <project_vertex>\n seabedPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=`
   varying vec3 seabedPoint;
   uniform float seaTime;
   // Concentrate two crossing swell trains into irregular ribbons of light.
   float caustic(vec2 p,float t){
    vec2 q=p+.61*vec2(sin(.77*p.y+.48*t)+.46*cos(.83*p.x+p.y-.39*t),
                       cos(.74*p.x-.47*t)+.36*sin(.64*p.y-p.x+.34*t));
    float fold=sin(q.x+.86*sin(q.y*.91+.53*t))+.58*cos(q.y*1.14-.42*t)
              +.32*sin(q.y-q.x*.79+t*.37);
    float d=abs(fold);
    return 1.-smoothstep(.014,.103+min(.12,fwidth(fold)),d);
   }
   // Integrate light through a finite section of water on the viewing ray.
   // An elliptical cross-section gives soft edges even when seen from above.
   float lightColumn(vec2 bottom,vec2 ray,vec2 centre,vec2 radii,float path){
    vec2 p=(bottom-centre)/radii, d=ray/radii;
    float span=max(.0001,dot(d,d));
    float u=clamp(-dot(p,d)/span,0.,1.);
    vec2 closest=p+d*u;
    float width=inversesqrt(span+.001);
    float coverage=min(1.,min(u+.54*width,1.-u+.54*width)+.54*width);
    return exp(-1.6*dot(closest,closest))*min(1.,path*.066)*coverage;
   }
  `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
   vec3 seabed=seabedPoint;
   vec2 slope=vec2(-.53,.28);
   vec2 projected=seabed.xz-slope*seabed.y;
   float t=seaTime*.41;
   vec2 waves=projected*1.17;
   float crest=caustic(waves,t);
   float second=caustic(mat2(.86,.5,-.5,.86)*waves*1.41+4.8,t*.79);
   float shallow=smoothstep(-29.,-6.,seabed.y);
   float sunlight=.24+.76*smoothstep(-.68,.93,sin(projected.x*.17)+.72*cos(projected.y*.23));
   float sparkle=sunlight*shallow*(.78*crest+.19*second+.72*crest*second);
   vec3 rayToEye=cameraPosition-seabed;
   float viewDistance=length(rayToEye);
   vec3 wetRay=rayToEye*clamp((12.-seabed.y)/max(rayToEye.y,.001),0.,1.);
   vec2 projectedRay=wetRay.xz-slope*wetRay.y;
   float path=length(wetRay);
   float shafts=lightColumn(projected,projectedRay,vec2(-20.,-13.),vec2(2.2,9.),path)
         +.53*lightColumn(projected,projectedRay,vec2(-14.,-16.),vec2(1.15,7.),path)
         +.76*lightColumn(projected,projectedRay,vec2(15.,14.),vec2(2.3,9.),path);
   // Light breaks through the surface above the western reef. Narrower
   // shafts drift inside the broad patch of sun as the swell rolls over it.
   float sway=.64*sin(t*.31);
   shafts+=lightColumn(projected,projectedRay,vec2(-27.+sway,-7.),vec2(1.45,8.),path)
          +.49*lightColumn(projected,projectedRay,vec2(-30.+sway,-6.),vec2(.58,7.),path);
   float depth=smoothstep(32.,82.,viewDistance);
   vec3 immersed=outgoingLight*vec3(.73,.92,1.02);
   immersed+=vec3(.116,.38,.37)*sparkle;
   ${rayShadow?`
    // Broad penumbra on the sand, independent of the static shadow map.
    vec2 offset=seabed.xz-mantaCentre.xz-.25*slope*(seabed.y-mantaCentre.y);
    immersed*=1.-.48*exp(-.30*dot(offset,offset));
   `:''}
   outgoingLight=mix(immersed,vec3(.003,.051,.113),.075+.61*depth);
   outgoingLight+=vec3(.043,.212,.233)*shafts*(.84+.16*sin(.68*t));
   }
   #include <opaque_fragment>
  `);
 };
}

// Blender +Y becomes local -Z. Follow the tangent of an ellipse between
// the intake and the scarp, banking slightly on the tighter turns.
export function swimManta(mesh,[x,y,z],seconds){
 const phase=seconds*Math.PI/18+.98;
 const u=Math.sin(phase),v=Math.cos(phase);
 mesh.position.set(x+5.55*u,y+.21*Math.sin(phase*3),z+4.1*v);
 mesh.rotation.set(.062*Math.cos(3*phase),Math.atan2(-5.55*v,4.1*u),-.13*u*u,'YXZ');
}

export function applyReefMotion(material,time,role){
 material.customProgramCacheKey=()=>'reef-'+role;
 material.onBeforeCompile=shader=>{
  shader.uniforms.strokeTime=time;
  shader.vertexShader='uniform float strokeTime;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>`+(role==='grass'?`
    float phase=dot(modelMatrix[3].xz,vec2(.81,.43))+.48*position.z;
    float swell=sin(1.13*strokeTime+phase-.73*position.y);
    float flexibility=smoothstep(.35,2.96,position.y);
    transformed.x+=flexibility*(.44*swell+.11*sin(phase+2.7*strokeTime));
    transformed.y-=flexibility*.19*swell;
    transformed.z+=flexibility*.15*cos(1.13*strokeTime+phase);
   `:`
    float reach=clamp((abs(position.x)-.36)/2.45,0.,1.);
    float stroke=sin(strokeTime*1.52-1.24*reach-.61*position.z+.92);
    transformed.y+=.75*reach*reach*stroke;
    transformed.x*=1.-.067*reach*stroke*stroke;
    float trail=smoothstep(1.18,3.40,position.z);
    transformed.x+=.43*trail*sin(strokeTime*1.19-position.z*1.42);
    transformed.y+=.13*trail*cos(strokeTime*1.19-position.z);
   `));
 };
}

export function applyJellyPulse(material,time){
 const bell=material.name==='Jelly mesoglea';
 if(bell){
  material.depthWrite=false;
  material.forceSinglePass=true;
 }
 material.customProgramCacheKey=()=>bell?'moon-jelly-bell':'moon-jelly-tissue';
 material.onBeforeCompile=shader=>{
  shader.uniforms.seaTime=time;
  shader.vertexShader='uniform float seaTime;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
    float phase=dot(modelMatrix[3].xz,vec2(.51,.32));
    float pulse=sin(seaTime*1.67+phase)-sin(phase);
    float margin=smoothstep(.22,1.,length(position.xz));
    float bell=smoothstep(1.16,1.59,position.y);
    transformed.xz*=1.-.113*pulse*margin*bell;
    transformed.y+=.13*pulse*margin*bell+.19*(cos(seaTime*1.67+phase)-cos(phase));
    float drift=sin(seaTime*.39+phase)-sin(phase);
    transformed.x+=.77*drift+.14*(1.-bell)*pulse;
    transformed.z+=.31*(cos(.43*seaTime+phase)-cos(phase));
   `);
  if(bell)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float pearl=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
   outgoingLight+=vec3(.113,.24,.31)*pearl;
   diffuseColor.a=.23+.38*pearl;
   #include <opaque_fragment>
  `);
 };
}

/** A single instanced draw per fixture, with Fresnel rims and paired reflections. */
export function createBubbleStream(THREE,time,outlets,rise){
 const offsets=[],seeds=[];
 for(const [index,point] of outlets.entries()){
  for(let i=0;i<15;i++){
   offsets.push(...point);
   seeds.push((i+.31*index)/15,(.27+i*.618034+index*.417)%1);
  }
 }
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
 geometry.setAttribute('outlet',new THREE.InstancedBufferAttribute(new Float32Array(offsets),3));
 geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(seeds),2));
 geometry.instanceCount=seeds.length/2;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{seconds:time,rise:{value:rise}},
  vertexShader:`
   attribute vec3 outlet;
   attribute vec2 seed;
   uniform float seconds,rise;
   varying vec2 disc;
   varying float opacity;
   void main(){
    float age=fract(seed.x+seconds*(.089+.035*seed.y));
    float twist=age*8.+seed.y*20.;
    float spread=.14+.36*age;
    vec3 bubble=outlet+vec3(spread*sin(twist)+.70*age*age,rise*age,spread*cos(twist*.91));
    vec4 centre=modelViewMatrix*vec4(bubble,1.);
    float diameter=(.14+.27*seed.y*seed.y)*(1.+age*.39)*length(modelMatrix[0].xyz);
    centre.xy+=position.xy*diameter*vec2(1.+.08*sin(twist),.95);
    gl_Position=projectionMatrix*centre;
    disc=position.xy*2.;
    opacity=smoothstep(0.,.07,age)*(1.-smoothstep(.77,1.,age));
    vec3 worldBubble=(modelMatrix*vec4(bubble,1.)).xyz;
    vec2 deck=worldBubble.xz+(worldBubble.xz-cameraPosition.xz)
              *max(0.,worldBubble.y-.10)/max(.1,cameraPosition.y-worldBubble.y);
    opacity*=smoothstep(9.,10.4,max(abs(deck.x),abs(deck.y)));
   }`,
  fragmentShader:`
   varying vec2 disc;
   varying float opacity;
   void main(){
    float r=length(disc),aa=clamp(fwidth(r),.018,.35);
    float mask=1.-smoothstep(1.-aa,1.+aa,r);
    float rim=smoothstep(.57,.93,r);
    float flash=exp(-19.*dot(disc-vec2(-.40,.49),disc-vec2(-.40,.49)));
    float lower=exp(-12.*dot(disc-vec2(.37,-.59),disc-vec2(.37,-.59)));
    vec3 color=mix(vec3(.028,.22,.30),vec3(.61,.95,1.),rim*.72+flash*.28);
    color+=vec3(.56,.67,.68)*flash+vec3(.11,.35,.34)*lower;
    gl_FragColor=vec4(color,mask*opacity*(.10+.59*rim+.64*flash+.26*lower));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const bubbles=new THREE.Mesh(geometry,material);
 bubbles.name='Rising gas bubbles';
 bubbles.frustumCulled=false;
 bubbles.raycast=()=>{};
 return bubbles;
}
