import {applyOpticFinish} from './optic-textures.js';

// Parent-space seats in metres. The three shafts already have a moving
// transform in the host GLB. Keep the fittings as children of those shafts.
export const seats={
 observatory:{pivot:'Tracking_reflector',pitch:Math.atan2(.46,.89),yaw:Math.PI/10},
 shipyard:{pivot:'Cargo_Gantry'},
 heliostat:{host:'heliostat-waterworks',pivot:'Sluice_Wheel',pitch:-Math.PI/2},
 grotto:{host:'grotto-resonance',position:[-19.42,17.9192,-3.3],yaw:-.53},
 frost:{host:'frost-optical-lab',position:[-1.38,7.605,1.6],yaw:-.225},
 forge:{host:'forge-spillway',position:[0,9.08,-1]},
 abyss:{host:'abyss-observatory',position:[-6.66,0,-.08]},
 sanctuary:{host:'sanctuary-highlands',position:[33.65,11.10867,12.733],yaw:Math.atan2(3,8.8)}
};

// Transform the normal along with the material. The first hoop of the
// windsock stays fixed. The displacement and its derivative vanish there.
const articulation={
 frost:{
  prepare:`
   float reach=max(0.,position.x-.988);
   float phase=4.4*detailTime-3.05*reach;
   float flap=sin(phase)+.36*sin(phase*1.72);
   float wind=sin(1.81*detailTime)+.31*cos(phase);
   float slope=.042*reach*(2.*flap-reach*3.05*(cos(phase)+.6192*cos(phase*1.72)));
   float twist=.077*reach*(2.*wind+reach*.9455*sin(phase));
   objectNormal.x-=dot(objectNormal.yz,vec2(slope,twist));`,
  move:'transformed.yz+=reach*reach*vec2(.042*flap,.077*wind);'
 },
 forge:{
  prepare:`
   float side=sign(position.x);
   float a=side*(1.46*sin(.56*detailTime)+.22*sin(1.12*detailTime));
   mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
   objectNormal.xz=turn*objectNormal.xz;`,
  move:`
   vec2 pivot=vec2(1.78*side,0.);
   transformed.xz=pivot+turn*(position.xz-pivot);`
 },
 sanctuary:{
  prepare:`
   // Only the two suspended bells have vertices below the eaves this far out.
   bool bell=abs(position.x)>1.77 && position.y<2.22;
   float a=bell?.152*sin(1.83*detailTime+sign(position.x)*.43):0.;
   mat2 swing=mat2(cos(a),sin(a),-sin(a),cos(a));
   objectNormal.yz=swing*objectNormal.yz;`,
  move:`
   vec2 pivot=vec2(2.52,0.);
   transformed.yz=pivot+swing*(position.yz-pivot);`
 }
};

const reflection={
 observatory:`
  float sweep=pow(max(0.,dot(normalize(p.xz+vec2(.001)),vec2(cos(t),sin(t)))),12.);
  outgoingLight+=vec3(.076,.47,.86)*(.065+.63*sweep)*smoothstep(1.25,1.48,length(p.xz));
  outgoingLight+=vec3(.07,.38,.72)*smoothstep(1.12,1.53,p.y)*(.74+.26*sin(t*3.1));`,
 shipyard:`
  float scan=exp(-15.*pow(abs(p.z-.95*sin(.9*t)),2.));
  outgoingLight+=vec3(.034,.49,.79)*scan*(.19+.44*smoothstep(-.6,.47,p.y));`,
 heliostat:`
  float shimmer=.5+.5*cos(p.x*3.+p.z*2.8+t*2.31);
  outgoingLight+=vec3(.16,.27,.25)*shimmer*max(0.,-face.y)+diffuseColor.rgb*rim*.26;`,
 grotto:`
  float wave=.5+.5*cos(p.x*2.1-p.y*2.93+p.z*.7-1.42*t);
  float caustic=pow(wave,6.)*smoothstep(.06,.68,rim);
  outgoingLight+=vec3(.056,.265,.47)*caustic+vec3(.24,.09,.38)*rim*rim;`,
 frost:`
  float fold=cos(p.x*11.+sin(p.x*4.-4.4*t)*.78);
  outgoingLight+=diffuseColor.rgb*smoothstep(.988,1.134,p.x)*(.13+.09*fold+.32*rim);`,
 forge:`
  float fire=.82+.11*cos(5.1*t)+.07*sin(8.3*t+p.x);
  outgoingLight+=vec3(1.,.207,.018)*fire*(.22+.61*max(0.,-face.y))*max(0.,1.14-p.y);`,
 abyss:`
  vec2 fan=vec2(sin(t*.83),cos(t*.83));
  float scan=pow(max(0.,dot(normalize(p.xz+vec2(.001)),fan)),11.);
  outgoingLight+=vec3(.086,.46,.556)*(.23+.82*scan)*(.4+rim);
  outgoingLight+=vec3(1.,.61,.14)*scan*smoothstep(4.48,5.92,p.y);`,
 sanctuary:`
  float sun=.5+.5*sin(p.z*3.5+p.x*1.6+t*.43);
  outgoingLight+=vec3(.95,.41,.13)*exp(-1.3*abs(p.y-1.59))*(.21+.21*sun)+
                 vec3(.56,.19,.076)*rim*rim;`
};

export function mountFitting(THREE,id,model,host,clock){
 const seat=seats[id];
 const anchor=seat.pivot?host.getObjectByName(seat.pivot):host;
 if(!anchor)throw new Error('Missing mount for '+id+' fitting');
 model.name=id+'-fitting';
 if(seat.position)model.position.fromArray(seat.position);
 model.rotation.set(seat.pitch??0,seat.yaw??0,0,'YXZ');
 anchor.add(model);
 const motion=articulation[id];
 const seen=new Set();
 model.traverse(part=>{
  if(!part.isMesh)return;
  part.receiveShadow=true;
  part.castShadow=false;
  const mat=part.material;
  if(seen.has(mat))return;
  seen.add(mat);
  if(mat.metalness>.38)applyOpticFinish(THREE,mat,'brushed');
  mat.customProgramCacheKey=()=>'landmark-fitting-'+id;
  mat.onBeforeCompile=shader=>{
   const prefix='uniform float detailTime; varying vec3 fittingPoint;\n';
   shader.uniforms.detailTime=clock;
   shader.vertexShader=prefix+shader.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(motion?.prepare??''))
    .replace('#include <begin_vertex>',`
     #include <begin_vertex>
     ${motion?.move??''}
     fittingPoint=transformed;
    `);
   shader.fragmentShader=prefix+shader.fragmentShader.replace('#include <opaque_fragment>',`
    {
     float t=detailTime;
     vec3 p=fittingPoint;
     vec3 face=normal*mat3(viewMatrix);
     vec3 viewDir=normalize(vViewPosition);
     float rim=1.-clamp(dot(viewDir,normal),0.,1.);
     vec3 ray=reflect(-viewDir,normal)*mat3(viewMatrix);
     float horizon=exp(-13.*abs(ray.y-.36));
     outgoingLight+=vec3(.47,.68,.87)*metalnessFactor*horizon*(.26+.54*rim);
     ${reflection[id]}
    }
    #include <opaque_fragment>
   `);
  };
 });
}
