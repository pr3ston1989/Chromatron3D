import {InstancedMesh,InstancedBufferAttribute,Matrix4,PlaneGeometry,ShaderMaterial} from 'three';

// Camera-facing plus and minus marks stay upright in both views. One shared
// batch for the exact guide and the player's own placement, never both.
export function createReceiverBadges(world,vec,tile){
 const capacity=15*15;
 const geometry=new PlaneGeometry(1,1);
 const gain=new InstancedBufferAttribute(new Float32Array(capacity),1);
 geometry.setAttribute('gain',gain);
 const material=new ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{tile:{value:tile}},
  vertexShader:`
   attribute float gain;
   uniform float tile;
   varying float positive;
   varying vec2 coord;
   void main(){
    positive=gain;
    coord=position.xy*2.;
    vec4 anchor=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    anchor.xy+=tile*(vec2(.41,.32)+position.xy*.60);
    gl_Position=projectionMatrix*anchor;
   }
  `,
  fragmentShader:`
   varying float positive;
   varying vec2 coord;
   void main(){
    vec2 p=abs(coord);
    float d=length(p);
    float aa=max(.02,fwidth(d)*.7);
    vec3 ink=vec3(.002,.011,.035);
    vec3 color=mix(vec3(1.,.51,.075),vec3(.08,1.,.61),positive);
    float bar=max(p.x-.49,p.y-.135);
    if(positive>.5)bar=min(bar,max(p.y-.49,p.x-.135));
    float face=1.-smoothstep(.76-aa,.76+aa,d);
    vec3 fill=mix(ink,color,face*smoothstep(-aa,aa,bar));
    gl_FragColor=vec4(fill,1.-smoothstep(.97-aa,.97+aa,d));
    #include <colorspace_fragment>
   }
  `
 });
 const mesh=new InstancedMesh(geometry,material,capacity);
 mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=42;
 mesh.name='Receiver changes';
 world.add(mesh);
 const matrix=new Matrix4();
 let previous;
 return forecast=>{
  if(previous===forecast)return;
  previous=forecast;
  mesh.count=forecast?.changes.length??0;
  mesh.visible=mesh.count>0;
  if(!mesh.visible)return;
  forecast.changes.forEach(({x,y,gain:positive},i)=>{
   mesh.setMatrixAt(i,matrix.makeTranslation(vec(x,y,tile*.39)));
   gain.setX(i,Number(positive));
  });
  mesh.instanceMatrix.needsUpdate=gain.needsUpdate=true;
 };
}
