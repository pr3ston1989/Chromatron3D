// The survey is a 96 m orthographic light-space depth map. A leaf touching
// the soil should cast a tighter shadow than a high branch or a gallery.
export const scenicLight=`
 float surveyShadow(sampler2D sheet,vec2 uv,float y,float softness){
  vec2 stepUV=vec2(.73,-.73)/1024.;
  vec4 dz=vec4(texture2D(sheet,uv+stepUV.xx).r,texture2D(sheet,uv+stepUV.yx).r,
               texture2D(sheet,uv+stepUV.xy).r,texture2D(sheet,uv+stepUV.yy).r)*31.875-(27.+y);
  vec4 mask=smoothstep(.04,softness,dz);
  float core=dot(mask,vec4(.25));
  #ifdef USE_SHADOWMAP
   // Leave the four-tap path intact when dynamic shadows are disabled.
   float gap=dot(mask,dz)/max(.001,4.*core);
   float penumbra=smoothstep(.23,4.7,gap);
   float r=(1.34+2.35*penumbra)/1024.;
   vec4 wide=vec4(texture2D(sheet,uv+r*vec2(.96,.27)).r,
                  texture2D(sheet,uv+r*vec2(-.27,.96)).r,
                  texture2D(sheet,uv-r*vec2(.96,.27)).r,
                  texture2D(sheet,uv-r*vec2(-.27,.96)).r);
   float fringe=dot(smoothstep(.06,softness+.22,wide*31.875-(27.+y)),vec4(.25));
   core=mix(core,fringe,.26+.36*penumbra);
  #endif
  return core*(1.-smoothstep(.415,.49,max(abs(uv.x-.5),abs(uv.y-.5))));
 }

 // Blend air between the foreground and lower basins, independent of orbit yaw.
 float bankMist(vec3 p,float distanceToEye,float phase){
  float farSide=smoothstep(32.,74.,distanceToEye)*smoothstep(15.,36.,length(p.xz));
  float billow=sin(.22*p.x+.16*p.z+phase)+.47*sin(.35*p.z-.13*p.x-phase);
  float low=smoothstep(5.,16.,-p.y+2.1*billow);
  return farSide*(.34+.66*low);
 }

 // Overlapping leaf pads break up the large crowns between modelled shoots.
 // Project in world space so the painted highlights stay locked to the tree.
 vec3 canopy(vec3 rgb,vec3 p,vec3 n,vec3 lightTint){
  vec3 coord=vec3(.8*p.x+.6*p.z,p.y,.8*p.z-.6*p.x)*vec3(2.52,3.05,2.77);
  float cover=0.,sunfleck=0.;
  float footprint=length(fwidth(coord));
  for(int i=0;i<3;i++){
   vec3 shifted=coord+vec3(.52,.34,.61)*float(i);
   vec3 cell=floor(shifted);
   vec3 seed=fract(cell*vec3(.4871,.3149,.5193)+dot(cell,vec3(.169,.173,.337)));
   vec3 q=fract(shifted)-.5+.29*(seed-.5);
   float pad=1.-smoothstep(.21,.60,length(q));
   cover=max(cover,pad);
   sunfleck=max(sunfleck,pad*seed.x*smoothstep(-.4,.36,q.y));
  }
  float visible=1.-smoothstep(.49,1.48,footprint);
  return rgb*(1.+visible*(.43*cover-.24))+lightTint*sunfleck*visible*smoothstep(-.15,.88,n.y);
 }

 // Strata share an uninterrupted seam across adjoining faces. Fade the
 // fine fracture and its lighter rim before the pair becomes sub-pixel.
 vec3 weathered(vec3 rgb,vec3 p,vec3 n,vec3 tint){
  float warp=sin(.74*p.x+.39*p.z)+.42*cos(1.63*p.z-.51*p.y);
  float bed=2.14*p.y+.48*p.x-.36*p.z+warp+.14*sin(3.43*p.x+2.1*p.z+warp);
  float phase=bed+.08*sin(4.5*bed+.84*p.z);
  float w=fwidth(phase);
  float vein=abs(fract(phase*.31831+.5)-.5);
  float seam=(1.-smoothstep(.006,.036+.17*w,vein))*(1.-smoothstep(.27,1.35,w));
  float shelf=smoothstep(.46,.93,sin(phase+.73*warp));
  float grain=sin(4.1*p.x+5.73*p.z+bed)*sin(6.7*p.y+3.45*p.x+warp);
  float exposure=smoothstep(-.5,.9,n.y+.25*warp);
  return rgb*(.83+.18*shelf+.11*exposure-.31*seam+.086*grain*(1.-smoothstep(.21,.76,w)))
         +tint*(.08+.92*exposure)*shelf*(.27+.73*seam);
 }
`;
