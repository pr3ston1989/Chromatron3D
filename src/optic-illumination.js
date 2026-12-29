import {DX,DY} from './optics.js';

// Two RGBA texels per cell hold the RGB masks of its eight half-rays.
// Entry and exit colours can differ across the same filter. The optical
// surfaces sample this shared map in the ordinary material pass.
export function createOpticIllumination(THREE,cells,pitch){
 const bytes=new Uint8Array(cells*cells*8);
 const map=new THREE.DataTexture(bytes,cells*2,cells);
 map.magFilter=map.minFilter=THREE.NearestFilter;
 map.needsUpdate=true;
 const uniforms={opticRays:{value:map},opticGrid:{value:new THREE.Vector2(cells,pitch)}};
 const phaseAngle={value:0};
 const treated=new WeakSet();
 function update(segments,boundary){
  bytes.fill(0);
  function record(x,y,dir,mask){bytes[(y*cells+x)*8+dir]|=mask}
  for(const group of [segments,boundary]){
   for(const s of group){
    const x=Math.sign(s.nx-s.x),y=Math.sign(s.ny-s.y);
    const dir=DX.findIndex((dx,i)=>dx===x&&DY[i]===y);
    if(dir<0)continue;
    record(s.x,s.y,dir,s.color);
    if(group===segments)record(s.nx,s.ny,(dir+4)%8,s.color);
   }
  }
  map.needsUpdate=true;
 }
 function apply(material,{prism=false,trim=false,well=false,absorber=false,socket=false,drive=false}={}){
  if(treated.has(material))return;
  treated.add(material);
  const previous=material.onBeforeCompile;
  const cacheKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>cacheKey+'|optic-entry-exit'+(drive?'|drive':prism?'|prism':trim?'|trim':well?'|well':absorber?'|absorber':socket?'|socket':'');
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   if(well)shader.uniforms.phaseAngle=phaseAngle;
   const varyings='varying vec3 beamSurface;\n'+(prism?'varying vec2 prismAxis;\n':'');
   shader.vertexShader=varyings+shader.vertexShader
    .replace('void main() {',`void main() {
     vec4 opticPoint=vec4(position,1.);
     #ifdef USE_INSTANCING
      opticPoint=instanceMatrix*opticPoint;
     #endif
     beamSurface=(modelMatrix*opticPoint).xyz;`+
     (prism?'\n prismAxis=modelMatrix[0].xz;':''));
   shader.fragmentShader=varyings+`
    uniform sampler2D opticRays;
    uniform vec2 opticGrid;
    ${well?'uniform float phaseAngle;':''}
    vec3 lightAt(vec2 local,float height,vec4 lo,vec4 hi){
     vec4 axis=vec4(-local.y,(local.x-local.y)*.707107,local.x,(local.x+local.y)*.707107);
     vec4 side=axis.zwxy;
     vec4 mask=mix(hi,lo,step(vec4(0.),axis));
     vec4 d=side*side+height*height;
     // Broad, dim bounce on machined edges, tight focus on optical faces.
     vec4 light=${trim?'.27*exp(-d*23.)':'.95*exp(-d*500.)+.23*exp(-d*65.)'};
     return vec3(dot(light,mod(mask,2.)),dot(light,mod(floor(mask*.5),2.)),
                 dot(light,mod(floor(mask*.25),2.)));
    }
    vec3 surfaceContact(${drive?'float slot':''}){
     vec2 cell=floor(beamSurface.xz/opticGrid.y+.5);
     vec2 local=beamSurface.xz-cell*opticGrid.y;
     vec2 texel=cell+floor(opticGrid.x*.5);
     vec4 lo=floor(texture2D(opticRays,(texel+vec2(.25,.5))/opticGrid.x)*255.+.5);
     vec4 hi=floor(texture2D(opticRays,(texel+vec2(.75,.5))/opticGrid.x)*255.+.5);
     float height=beamSurface.y-.78;
     ${drive?`
     // Short light pipes lead down from the objective. Read the actual
     // ray on this side of the glass, including any wavelength change.
     float reach=smoothstep(.22,.39,length(local));
     vec3 spill=lightAt(local,0.,lo,hi);
     return spill*reach*(.16+.86*step(3.5,slot));
     `:''}
     ${socket?`
     // Every witness window sits directly above its own port. Use the
     // incident half-ray at that port, never the union of the gate inputs.
     // Fade through the midpoint during rotation instead of displaying
     // a neighbouring channel on the way to the new detent.
     float bearing=atan(local.x,-local.y)*1.273239545;
     float nearest=floor(bearing+.5);
     int index=int(nearest+8.)&7;
     int bits=int(index<4?lo[index]:hi[index-4]);
     vec3 signal=vec3(bits&1,(bits>>1)&1,(bits>>2)&1);
     float aligned=1.-smoothstep(.26,.45,abs(bearing-nearest));
     if(height>.145)return signal*(1.15*aligned);
     return lightAt(local,height,lo,hi)+signal*(.21*aligned);
     `:''}
     ${absorber?`
     // Carry only the struck port's light up the bevel into its crown.
     // The mouth is hot in the centre and the outer rim catches a second
     // narrow reflection. Never blend across the insulated radial ribs.
     float bearing=atan(local.x,-local.y)*1.273239545;
     float centre=floor(bearing+.5);
     int face=int(centre+8.)&7;
     int rgb=int(face<4?lo[face]:hi[face-4]);
     vec3 signal=vec3(rgb&1,(rgb>>1)&1,(rgb>>2)&1);
     float dx=bearing-centre;
     float throat=exp(-19.*dx*dx);
     float lip=length(local)-.346;
     float crown=smoothstep(.094,.177,height);
     float heat=mix(.22+throat*(.38+1.65*exp(-245.*height*height)),
                    .48+.72*throat+.69*exp(-1350.*lip*lip),crown);
     return signal*heat;`:''}
     ${well?`
     // Carry the actual spectrum into the recessed centre, even when the
     // entrance is hidden by a pole shoe. The three lobes follow the scrolls.
     ivec4 paired=ivec4(lo)|ivec4(hi);
     int mask=paired.x|paired.y|paired.z|paired.w;
     vec3 signal=vec3(mask&1,(mask>>1)&1,(mask>>2)&1);
     float power=max(signal.r,max(signal.g,signal.b));
     float radius=length(local);
     vec2 unit=local/max(radius,.001);
     float theta=3.*atan(unit.y,unit.x+.0001)+29.*radius;
     float spoke=.5+.5*cos(theta+phaseAngle*power);
     float ring=1.-smoothstep(.012,.012+max(.012,fwidth(radius)),abs(radius-.184));
     float centre=1.-smoothstep(.043,.144,radius);
     vec3 idle=vec3(.095,.035,.23)*(.35+ring+.32*spoke);
     return mix(idle,signal*(.16+.84*centre+.5*ring+.41*spoke*spoke),power);
     `:''}
     vec3 contact=lightAt(local,height,lo,hi);
     ${trim?`
     // Indirect reflection on the upper rails. Each ridge borrows only
     // the colour on its own side of the glass, including after filtering.
     if(height>.09){
      float falloff=smoothstep(.09,.26,height)*(1.-smoothstep(.38,.72,height));
      float aperture=smoothstep(.08,.27,length(local));
      contact+=lightAt(local,0.,lo,hi)*(.53*aperture*falloff);
     }`:''}
     ${prism?`
     // Follow the refracted viewing ray to the actual beam plane. Restrict
     // scattering to the interior of the three polished windows at that height.
     vec3 incident=normalize(beamSurface-cameraPosition);
     vec3 facet=normalize(cross(dFdx(beamSurface),dFdy(beamSurface)));
     vec3 inside=refract(incident,faceforward(facet,incident,facet),.65);
     if(abs(inside.y)<.001)return contact;
     float travel=-height/inside.y;
     if(travel<=0.||travel>1.)return contact;
     vec2 probe=local+inside.xz*travel;
     vec2 p=vec2(dot(probe,prismAxis),dot(probe,vec2(-prismAxis.y,prismAxis.x)))/dot(prismAxis,prismAxis);
     float margin=min(min(p.x+.329,.474-p.x),.2212-dot(vec2(p.x,abs(p.y)),vec2(.385,.743)));
     margin=min(margin,.496-dot(vec2(p.x,abs(p.y)),vec2(-.724,.690)));
     contact+=lightAt(probe,0.,lo,hi)*smoothstep(0.,.034,margin)*(.78*exp(-travel*1.45));
     `:''}
     return contact;
    }
   `+shader.fragmentShader.replace('#include <tonemapping_fragment>',
     `gl_FragColor.rgb+=surfaceContact(${drive?'driveSlot':''});\n #include <tonemapping_fragment>`);
  };
 }
 return {update,apply,map,setTime(seconds){phaseAngle.value=seconds*2.35}};
}
