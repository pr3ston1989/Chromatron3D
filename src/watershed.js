// The two folded ridges in each Blender mesh share a draw, with the pass
// and snowline fixed in the world as the camera travels around the board.
// Linear-light palette derived from the shade, rock, mist and skyline.
const colours={
 heliostat:[0x485754,0x848765,0xb8ac8f,0xffcb87],
 grotto:[0x252044,0x564178,0x515591,0x7d86d7],
 frost:[0x475f7d,0x96bad1,0xc0d6df,0xc2eaff],
 forge:[0x472e38,0x91544a,0xc27d60,0xff9f58],
 abyss:[0x063249,0x0e6572,0x127c90,0x36b7bd],
 sanctuary:[0x443f65,0x896e93,0xbb92ae,0xffc7aa]
};

// Evaluate the same scattering band on both sides of the skyline. At the
// lowest playable camera angle the far ridge used to end against dark sky.
export function skylineTint(id){return colours[id]?.[2]}
export const skylineAir=`
 vec3 skylineAir(vec3 light,vec3 ray,vec3 haze,float time,float distanceWeight){
  if(ray.y<-.31||distanceWeight<.001)return light;
  float drift=.032*time;
  float cloud=sin(9.*ray.x+6.*ray.z+drift+.57*sin(17.*ray.z-7.*ray.x));
  float ripple=cos(27.*ray.x-19.*ray.z+3.*cloud-drift);
  float alt=ray.y+.021*cloud+.009*ripple;
  float mist=smoothstep(-.30,-.028,alt)*(1.-smoothstep(.0,.12,alt));
  float sunward=.5+.5*dot(ray.xz,vec2(.8,-.6));
  vec3 horizon=haze*(.63+.32*sunward+.052*cloud+.023*ripple);
  return mix(light,horizon,.87*distanceWeight*mist);
 }
`;

export function mountWatershed(THREE,model,id,clock){
 const [shade,rock,mist,sun]=colours[id].map(hex=>({value:new THREE.Color(hex)}));
 const material=new THREE.ShaderMaterial({
  name:'Distant ridges',side:THREE.DoubleSide,
  uniforms:{shade,rock,mist,sun,clock,ice:{value:Number(id==='frost')}},
  vertexShader:`
   varying vec3 ridge;
   varying float aspect;
   void main(){
    ridge=(modelMatrix*vec4(position,1.)).xyz;
    vec3 n=normal*sign(dot(normal.xz,-position.xz));
    aspect=dot(n,vec3(-.72,.52,.45));
    gl_Position=projectionMatrix*viewMatrix*vec4(ridge,1.);
   }`,
  fragmentShader:`
   ${skylineAir}
   varying vec3 ridge;
   varying float aspect;
   uniform vec3 shade,rock,mist,sun;
   uniform float clock,ice;
   void main(){
    float range=length(ridge.xz);
    float farBank=smoothstep(78.,90.,range);
    float h=ridge.y-4.*farBank;
    float crest=smoothstep(-3.,9.,h);
    float ridgeSun=smoothstep(-.17,.92,aspect);
    vec3 stone=mix(shade,rock,.13+.37*ridgeSun+.22*crest);
    stone=mix(stone,sun,crest*(.08+.25*ridgeSun));
    stone=mix(stone,sun,.55*ice*smoothstep(1.7,4.7,h+2.6*aspect));
    float drift=.12*clock;
    float cloud=1.6*sin(.12*ridge.x+.086*ridge.z+drift)
                +.76*cos(.31*ridge.z-.18*ridge.x-drift);
    float pass=1.-smoothstep(-15.,.8,h+cloud);
    float air=.12+.35*farBank+.11*smoothstep(48.,123.,distance(cameraPosition,ridge));
    vec3 outcrop=mix(stone,mist,mix(air,.90,pass));
    vec3 ray=normalize(ridge-cameraPosition);
    outcrop=skylineAir(outcrop,ray,mist,clock,.23+.77*farBank);
    gl_FragColor=vec4(outcrop,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 model.position.y=-30;
 model.traverse(node=>{
  if(node.isMesh){
   node.material=material;
   node.renderOrder=90;
  }
 });
 return model;
}
