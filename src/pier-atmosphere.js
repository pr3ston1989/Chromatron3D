import {lampAnchor} from './gallery-light.js';
import {volumeSwitch} from './scenic-light.js';

// Positions are in the lamp's local frame: X along the face of the deck,
// Y up, Z outwards. A single instanced pass covers all four elevations.
// Each effect starts at a moving part or its outlet, never on a playing tile.
const paths={
 observatory:`
  float scan=.82*sin(.31*t);
  float spread=.073*side;
  float reach=.68+2.35*age;
  offset=vec3(sin(scan)*reach+spread,.04-.22*age+spread,cos(scan)*reach);
  size=vec2(.042+.041*age);
  energy*=.35+.65*pow(max(0.,cos(age*6.28-t*2.1)),4.);
 `,
 shipyard:`
  // Guidance lamps along the two feed drums flash in sequence.
  float lane=mod(i,2.)<.5?-1.:1.;
  float u=floor((i-1.)*.5)/5.;
  offset=vec3(lane*.61,.21+.23*sin(3.14*u),.47+u*1.72);
  energy=.2+.8*pow(max(0.,cos(t*2.8+lane*1.85-u*4.1)),4.);
  size=vec2(.107,.047);
 `,
 heliostat:`
  float a=seed*6.283+.76*age;
  offset=vec3(cos(a)*(.54+age)+age*.82,.23+age*.91,sin(a)*.67+.27*age);
  size=vec2(.066,.041)*(.71+.34*cos(t*2.+i));
  energy*=.8;
 `,
 grotto:`
  float a=seed*6.283;
  offset=vec3(sin(a)*(.48+.84*age),.21+.53*age,cos(a)*.79+.18);
  energy*=pow(max(0.,cos(t*1.8+i*1.33)),4.);
  size=vec2(.15);
 `,
 frost:`
  offset=vec3(side*1.34+.87*age,1.02-2.24*age,.46+seed*.91);
  size=vec2(.044,.094);
  energy*=.52+.46*cos(2.35*t+i);
 `,
 forge:`
  // Ejected scale traces a short ballistic arc outside the brazier.
  offset=vec3(side*(.23+1.14*age),.17+2.83*age-4.28*age*age,.31+age*(.57+seed));
  size=vec2(.037,.077+.036*age);
  energy*=1.33;
 `,
 abyss:`
  offset=vec3(.59*side+.13*sin(i+4.1*age),-.74+1.43*age,.83+.27*cos(i+age*2.));
  size=vec2(.047+.096*seed)*(.74+.26*age);
 `,
 sanctuary:`
  float pivot=cos(i*3.141593);
  float swing=.183*sin(1.8*t+.53*pivot)+.077*sin(2.7*t+3.141593*i);
  offset=vec3(.92*pivot+sin(swing)*(.5+age)+.17*side,.31-.92*age,.17+.75*age);
  size=vec2(.05,.074);
  energy*=.78;
 `
};
const rates={observatory:.28,shipyard:.33,heliostat:.25,grotto:.24,frost:.52,forge:.88,abyss:.37,sanctuary:.29};

// Two soft fans per support. The local emitter origins below are on
// corner-corbels.py meshes (x along the chamfer, y from the heel, z out).
// Use the very same clock, draw and depth buffer as the pier particles.
const shafts={
 observatory:['.14,.64,1.',`
  source=vec3(.91*lane,2.18,1.29);
  travel=vec3(.65*sin(.54*t)+lane*.45,-1.45,3.8);
  spread=.50;
 `],
 shipyard:['1.,.51,.15',`
  source=vec3(.98*lane,2.15,.85);
  travel=vec3(.87*lane,-.64,2.34);
  spread=.36;
  power*=.66+.34*cos(t*2.7+lane);
 `],
 frost:['.39,.75,1.',`
  source=vec3(.44*lane,2.56,1.41);
  travel=vec3(1.09*lane+.59*sin(.71*t),-1.6,2.25);
  spread=1.36;
 `],
 grotto:['.28,.6,1.',`
  source=vec3(.37*lane,2.18,1.);
  travel=vec3(lane*1.41,-.49,2.31);
  spread=.72;
  power*=.7+.3*sin(t*.99+lane*2.);
 `],
 forge:['1.,.235,.035',`
  source=vec3(.60*lane,3.09,.35);
  travel=vec3(.57*lane+.23*sin(t*2.7),.28,1.91);
  spread=.88;
  power*=1.+.26*sin(2.7*t+lane*2.4)+.09*cos(6.8*t-.35);
 `],
 abyss:['.03,.96,.78',`
  source=vec3(lane*.53,2.08,1.4);
  travel=vec3(.86*lane+.53*sin(t*.55),1.26,2.53);
  spread=1.;
 `],
 heliostat:['1.,.76,.18',`
  source=vec3(.56*lane,2.83,.88);
  travel=vec3(.3+lane*.8,-1.67,2.7);
  spread=1.21;
 `],
 sanctuary:['1.,.46,.13',`
  source=vec3(.5*lane,2.38,1.02);
  travel=vec3(lane*1.11,-2.36,1.62);
  spread=.91;
 `]
};

export function mountPierAtmosphere(THREE,parent,world,clock){
 // If a GLB failed to load, leave the bay empty rather than lighting air.
 if(!parent.children.some(m=>m.isInstancedMesh&&m.material.name.startsWith('Lantern ')))return;
 const {height,radius,colour}=lampAnchor(world);
 const enabled=volumeSwitch(THREE);
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([
  -1,-1,0,1,-1,0,1,1,0,-1,1,0
 ],3));
 const corners=parent.children.some(m=>m.isInstancedMesh&&m.material.name==='Corbel '+world+' 4');
 geometry.instanceCount=4*13+(corners?8:0);
 const [hue,direction]=shafts[world];
 const material=new THREE.ShaderMaterial({
  transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  side:THREE.DoubleSide,forceSinglePass:true,
  uniforms:{clock,origin:{value:new THREE.Vector3(0,height,radius)},tint:{value:new THREE.Color(...colour)}},
  vertexShader:`
   uniform float clock;
   uniform vec3 origin;
   varying vec2 uvLight;
   varying float strength,halo;
   void main(){
    if(gl_InstanceID>=52){
     float q=float((gl_InstanceID-52)/2);
     float lane=mod(float(gl_InstanceID),2.)*2.-1.;
     float t=clock+1.713*q;
     float depth=position.y*.5+.5;
     float spread,power=1.;
     vec3 source,travel;
     ${direction}
     float a=.78539816+1.57079633*q;
     vec3 outward=vec3(sin(a),0.,cos(a));
     vec3 along=vec3(outward.z,0.,-outward.x);
     vec3 p=source+depth*travel;
     p.x+=position.x*(.18+spread*depth);
     vec3 world=outward*(14.17042+p.z)+along*p.x;
     world.y=min(-.11,p.y-3.5);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
     uvLight=vec2(position.x,depth);
     halo=-1.;
     strength=power;
     return;
    }
    float quadrant=float(gl_InstanceID/13);
    float i=mod(float(gl_InstanceID),13.);
    float t=clock+1.713*quadrant;
    float seed=fract(i*.618034+quadrant*.17);
    float side=fract(i*.382+quadrant*.53)*2.-1.;
    float age=fract(t*${rates[world]}*(.8+.4*seed)+seed);
    float energy=sin(3.141593*age);
    vec3 offset;
    vec2 size;
    halo=1.-step(.5,i);
    if(i<.5){
     offset=vec3(0.,.34,.27);
     size=vec2(1.94,1.27);
     energy=.58+.08*cos(t*1.4);
    }else{
     ${paths[world]}
    }
    float a=quadrant*1.57079633;
    vec2 outward=vec2(sin(a),cos(a));
    vec3 p=origin+offset;
    p.xz=mat2(outward.y,-outward.x,outward.x,outward.y)*p.xz;
    // Keep the entire footprint below and outside the slab, even at
    // the lowest camera pitch. Opaque girders still occlude the light.
    p+=(vec4(position.xy*size,.38*halo,0.)*modelViewMatrix).xyz;
    p.xz+=outward*max(0.,9.99-dot(p.xz,outward));
    p.y=min(p.y,-.105);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    uvLight=position.xy;
    strength=energy;
   }`,
  fragmentShader:`
   uniform vec3 tint;
   uniform float clock;
   varying vec2 uvLight;
   varying float strength,halo;
   void main(){
    vec2 p=uvLight;
    if(halo<0.){
     float fan=exp(-4.3*p.x*p.x)*(1.-smoothstep(.74,1.,abs(p.x)));
     float haze=sin(10.*p.x-.83*clock+p.y)*cos(3.*p.x+clock*.41);
     float edge=smoothstep(.0,.076,p.y)*(1.-smoothstep(.09,1.,p.y));
     gl_FragColor=vec4(vec3(${hue}),strength*fan*edge*(.133+.039*haze));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     return;
    }
    float r=length(p);
    float aa=clamp(fwidth(r),.018,.33);
    float alpha;
    if(halo>.5){
     alpha=.49*exp(-4.65*r*r)+.36*exp(-19.*r*r);
     alpha*=1.-smoothstep(.76,1.,r);
    }else{
     ${world==='abyss'?`
      float rim=1.-smoothstep(.038,.085+aa,abs(r-.67));
      alpha=rim*(.57+.32*p.y)+.94*exp(-36.*dot(p-vec2(-.28,.41),p-vec2(-.28,.41)));
     `:world==='grotto'?`
      alpha=exp(-19.*min(abs(p.x),abs(p.y))-3.*r*r)+.66*exp(-11.*r*r);
     `:`
      alpha=exp(-3.7*r*r)*(1.-smoothstep(.62,1.,r));
     `}
    }
    vec3 colour=mix(tint,vec3(1.),.38*(1.-halo));
    gl_FragColor=vec4(colour*1.36,strength*alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const field=new THREE.Mesh(geometry,material);
 field.name='Pier light · '+world;
 field.frustumCulled=false;
 field.raycast=()=>{};
 field.userData.scenicOnly=true;
 parent.add(field);
 const sync=()=>{field.visible=enabled.value};
 sync();
 return sync;
}
