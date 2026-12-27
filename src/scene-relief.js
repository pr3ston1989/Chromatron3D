import {DepthTexture,HalfFloatType,NearestFilter,ShaderMaterial,Vector4,WebGLRenderTarget} from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

// Use the same non-linear depth as the scene. The coefficients also work
// when the phone or the overhead view uses an off-centre projection.
const depthGLSL=`
 uniform sampler2D sceneDepth;
 uniform vec4 clipRange;
 float eyeDistance(vec2 uv){
  return clipRange.x / (clipRange.y - textureLod(sceneDepth,uv,0.).r * clipRange.z);
 }
`;

const gather=`
 ${depthGLSL}
 uniform sampler2D radiance;
 uniform vec4 frustum;
 varying vec2 vUv;
 vec3 positionAt(vec2 uv){
  return vec3(uv*frustum.xy+frustum.zw,-1.)*eyeDistance(uv);
 }
 // Recover a local tangent from the side that stays on the same surface.
 vec3 differential(vec3 p,vec2 stepUV){
  vec3 a=p-positionAt(vUv-stepUV), b=positionAt(vUv+stepUV)-p;
  return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
  vec3 p=positionAt(vUv);
  float z=-p.z;
  gl_FragColor=vec4(0.,0.,0.,z);
  if(z>min(106.,clipRange.y*.985))return;
  vec2 texel=1./vec2(textureSize(sceneDepth,0));
  vec3 n=normalize(cross(differential(p,vec2(texel.x,0.)),differential(p,vec2(0.,texel.y))));
  float pitch=texel.y*frustum.y*z;
  float bias=max(.012,.44*pitch);
  // Fixed interleaving avoids crawling noise when animation is paused.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float phi=6.2831853*jitter;
  vec2 direction=vec2(cos(phi),sin(phi));
  vec3 shade=vec3(0.);
  for(int i=0;i<TAPS;i++){
   float t=(float(i)+.5+.45*jitter)/float(TAPS);
   float radius=max(1.7*pitch,.063+2.6*t*t);
   vec2 q=vUv+direction*(radius/z)/frustum.xy;
   direction=mat2(-.73737,.67549,-.67549,-.73737)*direction;
   vec3 delta=positionAt(q)-p;
   float d2=dot(delta,delta);
   float horizon=max(0.,(dot(n,delta)-bias)*inversesqrt(d2+.0001)-.047);
   float weight=horizon*max(0.,1.-d2*.104);
   // Limited colour bleed from illuminated neighbours into the recess.
   // Screen edges do not repeat or mirror silhouettes.
   vec2 edge=min(q,1.-q);
   weight*=smoothstep(0.,.008,min(edge.x,edge.y));
   vec3 lit=textureLod(radiance,q,0.).rgb;
   vec3 bounce=lit/(lit+.55);
   shade+=weight*(vec3(1.,.98,.93)-.77*bounce);
  }
  float fade=1.-smoothstep(42.,86.,z);
  gl_FragColor=vec4(min(vec3(.58),shade*(2.85*fade/float(TAPS))),z);
 }
`;

// Joint bilateral upsample in the existing grade. Reject neighbours on
// other depth layers so cliffs cannot darken the sky or the puzzle edge.
export const resolveRelief=`
 #ifdef SCENE_RELIEF
 ${depthGLSL}
 uniform sampler2D relief;
 vec3 shadeRecesses(vec3 light,vec2 uv){
  float z=eyeDistance(uv);
  float peak=max(light.r,max(light.g,light.b));
  if(z>106.||peak>=1.15)return light;
  vec2 size=vec2(textureSize(relief,0));
  vec2 base=floor(uv*size)+.5;
  float tolerance=.045+z*clipRange.w/size.y;
  vec4 sum=vec4(0.,0.,0.,.12);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 point=base+vec2(float(x),float(y));
   vec4 tap=textureLod(relief,point/size,0.);
   vec2 d=point-uv*size;
   float gap=(z-tap.a)/tolerance;
   float weight=1./((1.+dot(d,d))*(1.+gap*gap));
   sum+=vec4(tap.rgb,1.)*weight;
  }
  return light*(1.-sum.rgb/sum.a*(1.-smoothstep(.42,1.15,peak)));
 }
 #endif
`;

export class SceneRelief extends Pass{
 constructor(camera,grade){
  super();
  this.camera=camera;
  this.grade=grade;
  this.enabled=false;
  this.needsSwap=false;
  this.samples=0;
  this.sheet=new WebGLRenderTarget(1,1,{depthBuffer:false,type:HalfFloatType,
   minFilter:NearestFilter,magFilter:NearestFilter});
  this.sheet.texture.name='Recess lighting';
  this.uniforms={sceneDepth:{value:null},clipRange:{value:new Vector4()},
   frustum:{value:new Vector4()},radiance:{value:null}};
  Object.assign(grade.uniforms,{sceneDepth:this.uniforms.sceneDepth,clipRange:this.uniforms.clipRange,
   relief:{value:this.sheet.texture}});
  this.quad=new FullScreenQuad(new ShaderMaterial({
   name:'Scene relief',uniforms:this.uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:gather
  }));
 }
 setQuality(mode,target){
  const samples=mode==='ultra'?28:mode==='cinematic'?16:0;
  if(this.samples===samples)return;
  this.samples=samples;
  if(this.enabled!==Boolean(samples)){
   // Only the scene target needs sampleable depth. Changing attachment
   // requires rebuilding its framebuffer, never a second geometry pass.
   target.dispose();
   target.depthTexture=samples?new DepthTexture(target.width,target.height):null;
   this.enabled=Boolean(samples);
   if(samples)this.grade.material.defines.SCENE_RELIEF=1;
   else{
    delete this.grade.material.defines.SCENE_RELIEF;
    this.sheet.dispose();
    this.uniforms.sceneDepth.value=this.uniforms.radiance.value=null;
   }
   this.grade.material.needsUpdate=true;
  }
  this.quad.material.defines.TAPS=samples;
  this.quad.material.needsUpdate=true;
 }
 prepare(composer){
  // EffectComposer swaps the two targets after its screen pass as well.
  if(this.enabled&&composer.readBuffer!==composer.renderTarget2)composer.swapBuffers();
 }
 setSize(w,h){
  this.sheet.setSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)));
 }
 render(renderer,writeBuffer,readBuffer){
  const {near,far,projectionMatrix:{elements:m}}=this.camera;
  this.uniforms.sceneDepth.value=readBuffer.depthTexture;
  this.uniforms.radiance.value=readBuffer.texture;
  this.uniforms.frustum.value.set(2/m[0],2/m[5],(m[8]-1)/m[0],(m[9]-1)/m[5]);
  this.uniforms.clipRange.value.set(near*far,far,far-near,2/m[5]);
  renderer.setRenderTarget(this.sheet);
  this.quad.render(renderer);
 }
 dispose(){
  this.sheet.dispose();
  this.quad.material.dispose();
  this.quad.dispose();
 }
}
