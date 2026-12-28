import {volumeSwitch} from './scenic-light.js';

// Small lights scattering in air and water, drawn as one instanced pass per
// visible landscape. Coordinates are sockets of the supporting model (m).
const honey=0xffb459,blue=0x65eaff;
const sockets={
 heliostat:[[19.91,-2.28,8.98,2.4,honey,.34]],
 grotto:[[-22.44,-5.34,-4.47,3.8,0xda72ff,.38],[-16.01,-6.42,-.42,3.45,0x927aff,.44]],
 frost:[[-9.63,-1.47,-20.4,1.43,honey,.57]],
 forge:[],
 sanctuary:[[20.52,-9.36,2.46,2.5,blue,.36],[20.52,-6.8,2.46,1.82,blue,.27]],
 abyss:[[-17.63,-1.04,-16.46,2.4,honey,.56],[-17.63,-3.22,-16.46,4.4,blue,.34]],
 shipyard:[],
 observatory:[]
};

export function mountScatteredLight(THREE,host,id,primary,second,tint){
 const enabled=volumeSwitch(THREE);
 const lights=[...sockets[id]];
 function local(x,y,z,r,colour,strength){
  const at=host.localToWorld(new THREE.Vector3(x,y,z));
  lights.push([...at.toArray(),r,colour,strength]);
 }
 // A row of heated windows reads as a single luminous gallery at a distance.
 if(id==='frost')for(const x of [-2.7,-.9,.9,2.7])local(x,6.53,-2.17,1.85,honey,.23);
 if(id==='forge'){
  local(-4.22,4.86,0,3.46,0xff842a,.56);
  for(const x of [-2.02,-.08])local(x,3.83,0,2.32,0xff7d26,.39);
 }
 if(id==='shipyard')for(const x of [-5.59,-4.17])local(x,5.51,.05,1.68,blue,.39);
 if(id==='observatory')for(let i=0;i<5;i++){
  const t=(.5+i*2)*Math.PI/9;
  local(4.34*Math.cos(t),2.18+4.34*Math.sin(t),.89,1.52,blue,.33);
 }
 const centres=[],colours=[];
 if(id!=='abyss')lights.unshift([0,0,0,id==='grotto'?2.97:2.33,tint,.43]);
 if(id==='forge')lights.splice(1,0,[0,0,0,2.3,tint,.35]);
 for(const [x,y,z,r,colour,alpha] of lights){
  centres.push(x,y,z,r);
  colours.push(...new THREE.Color(colour).toArray(),alpha);
 }
 const clock={value:0};
 const g=new THREE.InstancedBufferGeometry();
 g.setIndex([0,1,2,0,2,3]);
 g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 g.setAttribute('socket',new THREE.InstancedBufferAttribute(new Float32Array(centres),4));
 g.setAttribute('dye',new THREE.InstancedBufferAttribute(new Float32Array(colours),4));
 g.instanceCount=lights.length;
 const material=new THREE.ShaderMaterial({
  uniforms:{clock,focusLight:{value:primary},secondLight:{value:second}},
  transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute vec4 socket,dye;
   uniform vec3 focusLight,secondLight;
   uniform float clock;
   varying vec2 offset;
   varying vec4 hue;
   void main(){
    vec3 p=socket.xyz;
    ${id==='abyss'?'':'if(gl_InstanceID==0)p=focusLight;'}
    ${id==='forge'?'if(gl_InstanceID==1)p=secondLight;':''}
    vec4 eye=viewMatrix*vec4(p,1.);
    // The light remains depth-tested against the grid and solid scenery.
    eye.xy+=socket.w*position.xy;
    eye.z+=min(.46,socket.w*.18);
    gl_Position=projectionMatrix*eye;
    hue=dye;
    hue.a*=.89+.11*sin(clock*1.48+float(gl_InstanceID)*1.12);
    offset=position.xy;
   }`,
  fragmentShader:`
   varying vec2 offset;
   varying vec4 hue;
   void main(){
    float d=dot(offset,offset);
    float veil=(.68*exp(-5.4*d)+.32*exp(-24.*d))*(1.-smoothstep(.48,1.,d));
    gl_FragColor=vec4(hue.rgb,hue.a*veil);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new THREE.Mesh(g,material);
 mesh.name='Scattered light / '+id;
 mesh.frustumCulled=false;
 mesh.raycast=()=>{};
 host.add(mesh);
 return t=>{clock.value=t;mesh.visible=enabled.value};
}
