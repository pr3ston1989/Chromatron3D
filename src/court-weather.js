// The shore is always outside the 15 x 15 table. Projected clearance also
// protects the grid from a high wing or plume when the camera drops low.
export function flight(THREE,record,source,coat){
 const {region}=record.definition;
 const count={greece:7,nordic:4,rome:5,japan:5,springs:4}[region];
 if(!count)return;
 const flock=new THREE.Group();
 flock.name='Thermal';
 record.root.add(flock);
 function part(name,mirror){
  const origin=source.getObjectByName(name);
  const surface=origin.material.clone();
  surface.side=THREE.DoubleSide;
  if(region==='greece'||region==='springs'){
   // Bleached upper wings catch the sun above the water.
   surface.vertexColors=false;
   surface.color.setHex(name==='eagle'?0xeac09c:0xfff9ec);
  }
  coat(surface);
  const geometry=mirror?origin.geometry.clone().scale(1,1,-1):origin.geometry;
  const batch=new THREE.InstancedMesh(geometry,surface,count);
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.frustumCulled=false;
  batch.raycast=()=>{};
  flock.add(batch);
  return batch;
 }
 const body=part('eagle',false),left=part('feather',false),right=part('feather',true);
 const wing=new THREE.Matrix4(),pose=new THREE.Object3D();
 const start={greece:.73,nordic:2.55,rome:3.74,japan:5.48,springs:1.04}[region];
 const previous=record.exhibit;
 let last;
 record.exhibit=seconds=>{
  previous?.(seconds);
  if(last===seconds)return;
  last=seconds;
  for(let i=0;i<count;i++){
   // A sloping V turns with the leading bird. Stagger the strokes and
   // alternate between gliding and flapping as the formation banks.
   const step=Math.ceil(i*.5),sign=i%2===0?1:-1;
   const a=start+seconds*.173-step*.079+.013*Math.cos(seconds+.83*i);
   const r=20.24+step*.81*sign+.46*Math.cos(.61*seconds+i);
   const lift=region==='nordic'?6.6:region==='japan'?5.24:4.71;
   pose.position.set(Math.sin(a)*r,lift+.28*sign+.59*Math.sin(2*a+.5*i),Math.cos(a)*r);
   pose.rotation.set(-.21+.18*Math.cos(3*a),a,.088*Math.cos(2*a+.5*i),'YXZ');
   pose.scale.setScalar((region==='nordic'?.43:.357)*(1-.05*step));
   pose.updateMatrix();
   body.setMatrixAt(i,pose.matrix);
   const angle=.13+.63*Math.sin(8.42*seconds+1.79*i)*Math.pow(.5+.5*Math.sin(4.5*a),2);
   left.setMatrixAt(i,wing.makeRotationX(angle).premultiply(pose.matrix));
   right.setMatrixAt(i,wing.makeRotationX(-angle).premultiply(pose.matrix));
  }
  for(const item of flock.children)item.instanceMatrix.needsUpdate=true;
 };
 record.exhibit(0);
}

// A light shaft has an actual source position. Render a soft shaft along the
// segment from the source to the ground using only one batch of billboards.
const settings={
 japan: {tint:0xff993a,sites:[[-16.72,-2.03,10.36],[16.72,-2.03,-10.36],[16.03,-3.7,10.51]]},
 nordic:{tint:0xffc478,sites:[[-15.78,-3.2,9.67],[-16.7,-2.6,3.55],[0,-3,14.4]]},
 greece:{tint:0xffdf8b,sites:[[17,4.11,0],[-16.52,-1.47,-16.3],[16.52,-1.47,16.3]]},
 rome: {tint:0x9fe5ff,sites:[[16.9,-4.17,0],[-16.4,-3.63,-7.52],[-16.4,-3.63,7.52]]},
 cyber:{tint:0x10b9ff,sites:[[17.92,-2.64,0],[-17,-2.7,0]]},
 steam:{tint:0xff8118,sites:[[17.92,-2.23,0],[-17.92,-2.4,0],[0,-2.4,-17.92]]},
 springs:{tint:0xffdb79,sites:[[17.92,.1,0],[-15,.1,15.3],[15,.1,-15.3]]},
 ink:{tint:0xffcf38,sites:[[17.92,2.1,0],[-17.92,1.71,0]]}
};

export function wisps(THREE,record,clearance){
 const {region}=record.definition,{sites,tint}=settings[region];
 const sparks=region==='steam',projection=region==='cyber';
 const water=region==='rome',snow=region==='nordic',light=region==='greece';
 const geometry=new THREE.PlaneGeometry(1,1);
 const sources=sites.map(site=>new THREE.Vector3(...site));
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{clock:record.scenicTime,sites:{value:sources},tone:{value:new THREE.Color(tint)}},
  vertexShader:`
   uniform float clock;
   uniform vec3 sites[${sites.length}];
   varying vec2 uv0;
   varying float opacity;
   varying vec3 shore;
   void main(){
    float n=float(gl_InstanceID);
    vec3 loc=sites[gl_InstanceID % ${sites.length}];
    float key=fract(n*.618);
    float phase=clock*${sparks?'.34218':water?'.55':'.167'}+key;
    float t=fract(phase);
    float a=n*2.39+clock*.79;
    vec2 spread=vec2(cos(a),sin(a));
    vec2 size=vec2(.17+.14*key);
    opacity=sin(t*3.14159);
    if(gl_InstanceID<${sites.length}){
     size=vec2(${projection?'6.,7.':sparks?'7.5,4.7':'4.6,4.6'});
     opacity=${sparks?'.57+.37*cos(clock*2.15)':projection?'.44':'.29'};
     ${projection?'loc.y+=1.38;':''}
    }else{
     ${sparks?`loc+=vec3(cos(a)*t*2.7,4.1*t-3.*t*t,sin(a)*t*2.51);
        size=vec2(.083,.32);opacity*=.63+.37*cos(clock*2.15);`:
       water?`loc.xz+=spread*(.43+.75*t);loc.y+=1.33*sin(t*3.14159);size=vec2(.109,.21);`:
       projection?`loc.xz+=spread*(.98+key);loc.y+=t*5.;size=vec2(.074,.41);`:
       light?`loc.xz+=spread*(1.55+t*.91);loc.y+=1.8*t-.91;size*=.75;`:
       `loc.xz+=spread*(1.34+2.17*key); loc.y+=${snow?'(1.-t)*4.7':'t*3.91'};opacity*=.68;`}
    }
    vec4 center=viewMatrix*vec4(loc,1.);
    center.xy+=position.xy*size;
    center.z+=.47;
    shore=cameraPosition+center.xyz*mat3(viewMatrix);
    gl_Position=projectionMatrix*center;
    uv0=position.xy*2.;
   }`,
  fragmentShader:`
   varying vec2 uv0;
   varying float opacity;
   varying vec3 shore;
   uniform vec3 tone;
   void main(){
    ${clearance}
    float d=length(uv0);
    float falloff=pow(max(0.,1.-d),2.6);
    gl_FragColor=vec4(tone,opacity*falloff);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const flares=new THREE.InstancedMesh(geometry,material,sites.length*(sparks?58:32));
 flares.name='Quay glow';
 flares.frustumCulled=false;
 flares.raycast=()=>{};
 record.root.add(flares);
}
