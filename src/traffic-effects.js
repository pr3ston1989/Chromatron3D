// Small optical effects at actual fittings on the travelling GLBs. Points
// are in the model's Y-up frame, after the Blender origin adjustment.
// No extra texture, shadow pass, particle history or per-frame CPU upload.
const paired=(x,y,z)=>[[-x,y,z],[x,y,z]];
const amber=0xffac47,ice=0x70deff;
const fittings={
 'ambient-relay-probe':{points:paired(2.66,.875,0),hues:[amber,ice],size:.48},
 'ambient-quay-courier':{points:paired(2.38,.808,-1.44),hues:[amber,ice],size:.53},
 'ambient-survey-glider':{points:paired(3.24,1.015,-.59),hues:[0xff9136,0xffe289],size:.52},
 'ambient-polar-mapper':{points:paired(3.72,1.51,-.72),hues:[amber,ice],size:.47,mode:'vapour'},
 'ambient-meridian-aerostat':{points:[[0,3.65,.32]],hues:[amber],size:.87,mode:'lantern'},
 'ambient-cavern-moth':{points:paired(.58,.42,.32),hues:[0x8de4ff,0xa7c6ff],size:.39,mode:'moth'},
 'ambient-pelagic-fish':{points:[[0,.99,1.03]],hues:[0x53ffed],size:.43,mode:'fish'},
 'ambient-forge-hauler':{points:[[.067,2.082,-.291]],hues:[0xff7b19],size:.74,mode:'coal'}
};

// The material, its normal and the eyespot flare all use this articulation.
// The phase comes from the order of the four instances, including after a
// level restart or a change of quality.
export const mothHinge=`
 mat2 mothHinge(vec3 rest,float clock){
  float beat=clock*8.6+float(gl_InstanceID)*2.39996+.58*rest.z;
  float angle=sign(rest.x)*smoothstep(.06,.32,abs(rest.x))*
              (.55*sin(beat)+.12*sin(2.*beat));
  return mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
 }
`;

const movement={
 beacon:`
  float phase=fract(seconds*.49+.45*step(0.,source.x));
  float flash=1.-smoothstep(.02,.18,abs(phase-.5));
  light*=.27+.66*flash;
 `,
 lantern:`
  light*=.56+.18*sin(seconds*1.68)+.09*sin(3.3*seconds);
 `,
 fish:`
  light*=.50+.32*sin(2.2*seconds+float(gl_InstanceID)*1.12);
 `,
 moth:`
  vec2 pivot=vec2(sign(source.x)*.06,.14);
  centre.xy=pivot+mothHinge(source,seconds)*(source.xy-pivot);
  light*=.48+.23*cos(4.3*seconds+float(gl_InstanceID)*2.39996);
 `,
 vapour:`
  if(sampleId==0.){
   light*=.49+.26*sin(seconds*2.85+1.57*sign(source.x));
  }else{
   // Short, wind-sheared vortices thin out behind the two cold wingtips.
   float age=sampleId/16.;
   float twist=seconds*3.1-9.*age;
   centre.z-=age*3.45;
   centre.x+=sign(source.x)*age*(.13*sin(twist)-.29*age);
   centre.y+=age*(.15*cos(twist)-.33);
   size=.232+.34*age;
   light=vec3(.58,.79,1.)*.37*(1.-age)*smoothstep(.0,.18,age);
  }
 `,
 coal:`
  if(sampleId==0.)light*=.35+.09*sin(seconds*5.13);
  else{
   float seed=sampleId*2.39996;
   float age=fract(sampleId*.61+seconds*(.52+.13*sin(seed)));
   centre.x+=.71*sin(seed)+age*(.6*cos(seed)+.58);
   centre.z+=.49*cos(seed)-.33*age;
   centre.y+=age*(2.25+.52*cos(seed))-.21;
   size=.142+.048*cos(seed);
   light*=vec3(1.63,1.38-.84*age,.67)*(1.-age*age)*smoothstep(.0,.14,age);
  }
 `
};

export function attachTrafficLights(THREE,model,root,body,clock){
 const spec=fittings[model];
 if(!spec)return null;
 const {mode='beacon',points,hues}=spec;
 const quads=mode==='coal'?14:mode==='vapour'?16:1;
 const geometry=new THREE.InstancedBufferGeometry();
 const indices=[],squares=[],centres=[],colours=[];
 for(const [i,p] of points.entries()){
  const rgb=new THREE.Color(hues[i]);
  for(let k=0;k<quads;k++){
   const j=squares.length/3;
   indices.push(j,j+1,j+2,j,j+2,j+3);
   for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    squares.push(x,y,k);
    centres.push(...p);
    colours.push(rgb.r,rgb.g,rgb.b);
   }
  }
 }
 geometry.setIndex(indices);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(squares,3));
 geometry.setAttribute('source',new THREE.Float32BufferAttribute(centres,3));
 geometry.setAttribute('tint',new THREE.Float32BufferAttribute(colours,3));
 // The non-rotating body is always the original GLB root. Reading its
 // instance matrices keeps all lights in a single draw for the whole group.
 geometry.setAttribute('transport',body.instanceMatrix);
 geometry.instanceCount=body.count;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{seconds:clock},
  vertexShader:`
   attribute mat4 transport;
   attribute vec3 source;
   attribute vec3 tint;
   uniform float seconds;
   varying vec2 uvLight;
   varying vec3 energy;
   ${mode==='moth'?mothHinge:''}
   void main(){
    float sampleId=position.z;
    vec3 centre=source,light=tint;
    float size=${spec.size};
    ${movement[mode]}
    vec4 point=modelViewMatrix*transport*vec4(centre,1.);
    float scale=length(transport[0].xyz);
    vec2 spread=position.xy;
    ${mode==='coal'?'if(sampleId>0.)spread*=vec2(.78,1.52);':''}
    point.xy+=size*scale*spread;
    point.z+=min(.055,size*.18)*scale;
    uvLight=position.xy;
    energy=light;
    gl_Position=projectionMatrix*point;
   }`,
  fragmentShader:`
   varying vec2 uvLight;
   varying vec3 energy;
   void main(){
    float r=dot(uvLight,uvLight);
    float falloff=(.48*exp(-4.9*r)+.65*exp(-49.*r))*(1.-smoothstep(.6,1.,r));
    gl_FragColor=vec4(energy,falloff);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const lights=new THREE.Mesh(geometry,material);
 lights.name='Traffic lights';
 lights.raycast=()=>{};
 lights.frustumCulled=false;
 lights.visible=false;
 root.add(lights);
 return lights;
}
