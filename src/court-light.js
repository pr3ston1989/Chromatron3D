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

// The roof ridges catch a strip of sky. The baked exposure keeps it off
// the undersides of porticoes and their eaves. Both times share the mesh.
export function lightHall(shader){
 const io='varying vec2 hallFinish;\n';
 shader.vertexShader=io+`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
 `+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n hallFinish=uv1;');
 shader.fragmentShader=io+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  totalEmissiveRadiance+=diffuseColor.rgb*hallFinish.x;
  vec3 facet=normal*mat3(viewMatrix);
  float silver=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float bevel=silver*silver*(.26+.74*max(0.,facet.y));
  float glitter=max(0.,dot(facet,hazeSun));
  totalEmissiveRadiance+=hallFinish.y*(.15+.62*response.y)*
   (bevel*(skyTint+.22)+daylight*glitter*glitter*.19);
 `);
}

// Use distance from the quay and from the viewer separately. The far bank
// fades first, then the foothills. Low mist stays down in the channels.
export const perspective=`
 #ifdef USE_FOG
  float extent=max(abs(shore.x),abs(shore.z));
  float beyond=smoothstep(18.5,35.,extent);
  float radiusOfBank=length(shore.xz);
  float ridge=smoothstep(32.,65.,radiusOfBank);
  float farSide=smoothstep(-12.,20.,-dot(shore.xz,normalize(cameraPosition.xz+vec2(.0001))));
  float mist=(.5+.5*sin(dot(shore.xz,vec2(.28,.164))+.082*tide+sin(.46*shore.z)));
  float valley=(1.-smoothstep(-6.9,-.34,shore.y+.89*mist))*(.043+.114*mist);
  float layers=smoothstep(22.,30.,extent)*(1.-smoothstep(32.,43.,extent));
  float pools=layers*(1.-smoothstep(-5.3,1.67,shore.y+1.23*mist));
  // Separate low-lying spray from long paths through the dry upper air.
  // Keep the near bank clear and let the high summits break through.
  float pass=sin(shore.x*.127+shore.z*.096+mist*.83+.028*tide);
  float wetAir=1.-smoothstep(-2.,8.,shore.y+2.35*pass+2.12*mist);
  float foothills=smoothstep(25.,44.,radiusOfBank);
  float opticalDepth=clamp(ridge*.55+beyond*(.045+.09*farSide)+.1*pools+
     valley*smoothstep(13.,25.,extent)+wetAir*foothills*.23,0.,.87);
  vec3 sight=normalize(shore-cameraPosition);
  float forward=max(0.,dot(sight,hazeSun));
  float warm=forward*forward*forward;
  float horizon=1.-smoothstep(.0,.68,abs(sight.y));
  vec3 air=mix(fogColor,skyTint,.17+.25*warm+.077*pass);
  air=mix(air,daylight,.22*warm+.067*horizon*wetAir);
  air*=.84+.19*ridge+.09*warm+.079*horizon;
  // A cool half-tone behind the sunlit roofs preserves separation at noon.
  float backdrop=smoothstep(21.,33.,extent)*(1.-smoothstep(36.,49.,extent));
  outgoingLight*=mix(vec3(1.),vec3(.67,.78,.92),backdrop);
  air*=1.-.24*backdrop;
  // A second bank of low cloud behind the viaducts, with breaks where
  // peaks face the light. Leave clear air between here and the far quay.
  float saddle=foothills*farSide*(1.-smoothstep(3.,16.,shore.y+pass*4.));
  opticalDepth+=saddle*(1.-opticalDepth)*(.22+.16*mist);
  air+=saddle*(.13*skyTint+.075*daylight*(.28+warm));
  float crest=ridge*(1.-wetAir)*max(0.,dot(normal*mat3(viewMatrix),hazeSun));
  outgoingLight+=daylight*(.067+.077*warm)*crest*crest;
  outgoingLight=mix(outgoingLight,air,opticalDepth);
  outgoingLight*=mix(.53,1.,smoothstep(9.4,11.3,extent));
 #endif`;

export const foliage=`
 vec3 axis=normal*mat3(viewMatrix);
 float rim=pow(1.-clamp(dot(axis,normalize(cameraPosition-shore)),0.,1.),2.);
 float through=max(dot(-axis,hazeSun),0.);
 // Let the same leaf clusters darken the inner crown and catch light on
 // its outer lobes. Use the existing grain and relief, without new maps.
 float clusters=.5+.5*sin(shore.x*2.4+shore.z*2.7+sin(shore.y*4.3)+1.4*axis.y);
 float crown=smoothstep(.04,.91,clusters*.72+.16+patina.g*.95+grain.b*.6);
 float sunward=max(0.,dot(axis,hazeSun));
 float scatter=.42+.58*crown;
 float skyView=smoothstep(-.65,.86,axis.y);
 float backlit=max(0.,dot(hazeSun,normalize(shore-cameraPosition)));
 float outerLeaf=smoothstep(.26,.9,skyView*.6+.34*sunward+.38*crown);
 vec3 pigment=mix(vec3(.64,.77,.83),vec3(1.11,1.05,.94),outerLeaf);
 outgoingLight*=pigment*(.47+.28*crown+.18*smoothstep(-4.6,-.4,shore.y)+.17*sunward+.19*skyView);
 outgoingLight+=diffuseColor.rgb*scatter*(daylight*vec3(.48,.63,.24)*through*(.67+backlit)
    +.39*rim*daylight+.13*skyTint*skyView);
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

// Keep light pools in metres. Only the local scene samples them, so adding
// a fixture doesn't add four shadowed lights to every glass or beam shader.
export const lampLight=`
 vec3 surfaceAxis=normal*mat3(viewMatrix);
 vec3 toEye=normalize(cameraPosition-shore);
 float pool=0.;
 for(int j=0;j<4;j++){
  vec3 delta=lampSite[j].xyz-shore;
  float sq=dot(delta,delta);
  float energy=lampSite[j].w*max(0.,1.-sq/24.)/(.59+sq);
  vec3 toBulb=delta*inversesqrt(sq+.035);
  float bounce=max(0.,dot(surfaceAxis,toBulb));
  float spec=max(0.,dot(reflect(-toBulb,surfaceAxis),toEye));
  pool+=energy*(.18+1.23*bounce+pow(spec,12.)*.96);
 }
 outgoingLight+=lampTint*pool*(vec3(.11)+1.62*diffuseColor.rgb);`;

// A broad sky reflection above a narrow warm bounce from the ground.
// Avoid adding a separate cube map to the inventory of each landscape.
export const brushed=`
 vec3 reflectedAxis=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
 float streak=pow(max(0.,1.-abs(reflectedAxis.y-.28)),8.);
 float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
 float gleam=(streak*.56+edge*.29+.12*smoothstep(.22,.91,reflectedAxis.y));
 outgoingLight+=gleam*(.48+.52*skyTint)*mix(vec3(.32),diffuseColor.rgb,.71);`;

// A board foot, a roof beam and the side of a pier follow their own
// grain directions. Screen derivatives fade hairlines before they alias.
export const timber=`
 vec3 plane=abs(normalize(cross(dFdx(shore),dFdy(shore))));
 float crosscut=plane.y>.6?shore.z:shore.y;
 float along=plane.x>.7?shore.z:shore.x;
 float rings=31.*crosscut+sin(2.4*along)+sin(5.*crosscut+along*1.3)+patina.b*1.38;
 float line=sin(rings)*.115+sin(rings*2.08)*.052;
 diffuseColor.rgb*=1.+line*(1.-smoothstep(.76,2.4,fwidth(rings)));`;
