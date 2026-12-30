// The directional shadow frustum spans 46 m and 67.5 m of depth. At the
// smaller 1536 preset the stock PCF kernel already covers twice the area.
// Keep the larger penumbra local to the scenery, off the optical bench.
const penumbra=`
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 0
float courtSun(sampler2D depths,vec2 size,float strength,float bias,float radius,vec4 projected){
 vec3 at=projected.xyz/projected.w;
 vec2 edge=min(at.xy,1.-at.xy);
 float visibility=1.;
 if(size.x<2048.){
  visibility=getShadow(depths,size,strength,bias,radius,projected);
 }else if(min(edge.x,edge.y)>0.&&at.z<=1.&&at.z>=0.){
  vec2 px=1./size;
  // Estimate blocker separation from five depths, rejecting the receiver.
  float distanceSum=0.,blockers=0.;
  vec2 offset=vec2(4.,2.);
  for(int i=0;i<5;i++){
   vec2 uv=at.xy+(i==0?vec2(0.):offset*px);
   float separation=(at.z-unpackRGBAToDepth(textureLod(depths,uv,0.)))*67.5;
   float weight=smoothstep(.094,.27,separation);
   distanceSum+=weight*max(0.,separation);
   blockers+=weight;
   offset=vec2(-offset.y,offset.x);
  }
  float spread=distanceSum/max(blockers,1.);
  float width=1.38+min(11.,spread*.038*size.x/46.);
  // Sunflower disk aligned to light space. No per-frame jitter at rest.
  vec2 axis=vec2(1.,0.);
  float shade=0.;
  for(int i=0;i<16;i++){
   float r=sqrt((float(i)+.33)/16.);
   float compare=at.z+bias-.000086*width*r;
   shade+=step(compare,unpackRGBAToDepth(textureLod(depths,at.xy+axis*r*px*width,0.)));
   axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
  }
  float border=smoothstep(.0,.019,min(edge.x,edge.y));
  visibility=mix(1.,shade/16.,border*strength);
 }
 return visibility;
}
#define getShadow courtSun
#endif`;

export function softenCourtSun(fragment){
 return fragment.replace('#include <shadowmap_pars_fragment>',
  '#include <shadowmap_pars_fragment>\n'+penumbra)
  .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n#undef getShadow');
}

// Use distance from the quay and from the viewer separately. The far bank
// fades first, then the foothills. Low mist stays down in the channels.
export const perspective=`
 #ifdef USE_FOG
  float extent=max(abs(shore.x),abs(shore.z));
  float beyond=smoothstep(18.5,35.,extent);
  float ridge=smoothstep(25.,49.,length(shore.xz));
  float farSide=smoothstep(-12.,20.,-dot(shore.xz,normalize(cameraPosition.xz+vec2(.0001))));
  float mist=(.5+.5*sin(dot(shore.xz,vec2(.28,.164))+.082*tide+sin(.46*shore.z)));
  float valley=(1.-smoothstep(-6.9,-1.7,shore.y))*(.065+.085*mist);
  float opticalDepth=clamp(ridge*.64+beyond*(.135+.18*farSide)+
     valley*smoothstep(11.,24.,extent),0.,.92);
  float warm=pow(max(0.,dot(normalize(shore-cameraPosition),hazeSun)),3.);
  vec3 air=mix(fogColor,skyTint,.115+.29*warm+.067*mist);
  outgoingLight=mix(outgoingLight,air,opticalDepth);
  outgoingLight*=mix(.53,1.,smoothstep(9.4,11.3,extent));
 #endif`;

export const foliage=`
 vec3 axis=normal*mat3(viewMatrix);
 float rim=pow(1.-clamp(dot(axis,normalize(cameraPosition-shore)),0.,1.),2.);
 float through=max(dot(-axis,hazeSun),0.);
 float crown=.5+.5*sin(shore.x*3.4+shore.z*2.7+sin(shore.y*4.3));
 outgoingLight*=.79+.24*crown+.18*smoothstep(-4.6,-.4,shore.y);
 outgoingLight+=diffuseColor.rgb*(vec3(.39,.45,.17)*through+.28*rim);
`;

// Stagger the joints of dressed blocks in local world metres. Do not
// paint a flat lattice on the horizontal faces or distant cliffs.
export const ashlar=`
 vec3 n=abs(normalize(cross(dFdx(shore),dFdy(shore))));
 vec2 st=vec2(n.x>n.z?shore.z:shore.x,shore.y)*vec2(.81,2.1);
 vec2 delta=max(fwidth(st),vec2(.0001));
 st.x+=mod(floor(st.y),2.)*.5;
 vec2 seams=abs(fract(st+.5)-.5);
 float grout=1.-min(smoothstep(.0,.018+delta.x,seams.x),smoothstep(.0,.037+delta.y,seams.y));
 float fade=(1.-smoothstep(.11,.41,n.y))*(1.-smoothstep(.18,.58,max(delta.x,delta.y)));
 diffuseColor.rgb*=1.-.39*grout*fade;`;
