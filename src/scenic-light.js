import {terrainWash} from './sky-wash.js';
import {galleryBounce} from './gallery-light.js';

// One linear, mipmapped field per Three instance. Sample in world space so
// neighbouring meshes share joints and the haze stays put when orbiting.
const weatherFields=new WeakMap();
// The quality selector and all resident campaign scenes share this switch.
// Changing presets does not recompile the materials or rebuild the scenes.
const volumeSwitches=new WeakMap();
export function volumeSwitch(THREE){
 if(!volumeSwitches.has(THREE))volumeSwitches.set(THREE,{value:false});
 return volumeSwitches.get(THREE);
}
export function weatherField(THREE){
 if(!weatherFields.has(THREE)){
  const url=new URL('../assets/materials/weather-field.png',import.meta.url);
  const texture=new THREE.TextureLoader().load(url.href);
  texture.colorSpace=THREE.NoColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  weatherFields.set(THREE,{value:texture});
 }
 return weatherFields.get(THREE);
}

// The survey is a 96 m orthographic light-space depth map. A leaf touching
// the soil should cast a tighter shadow than a high branch or a gallery.
export const scenicLight=`
 #if defined(CONTACT_WASH) && CONTACT_WASH > 0
 ${terrainWash}
 #endif
 uniform sampler2D weatherMap;
 uniform bool cinematicVolume;
 // Integrate single scattering from the receiver towards the eye, stopping
 // at the top of the surveyed valley. Use the same light-space coordinates
 // as the opaque shadow receiver. Only exterior scenery calls this function.
 vec3 lightVolume(vec3 rgb,vec3 p,sampler2D sheet,float ready,vec2 slope,vec3 tint,float clock){
  if(!cinematicVolume || ready<.5 || p.y>=4.)return rgb;
  vec3 ray=cameraPosition-p;
  float range=max(.01,length(ray));
  ray/=range;
  float path=min(min(28.,range),(4.-p.y)/max(.01,ray.y));
  float ds=path/10.;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float phase=max(0.,dot(-ray,normalize(vec3(slope.x,1.,slope.y))));
  vec2 drift=vec2(.0031,-.0022)*clock;
  float transmission=1.,scatter=0.,pool=0.,shafts=0.;
  // The gaps between clouds, rocks or waves have the same light-space
  // footprint on the ground as in the air column directly above it.
  for(int i=0;i<10;i++){
   vec3 q=p+ray*((float(i)+.29+.42*jitter)*ds);
   vec2 axis=q.xz-slope*(q.y+8.);
   vec2 uv=axis/96.+.5;
   float roof=textureLod(sheet,uv,0.).r*31.875-27.;
   float sun=smoothstep(-.18,1.08,q.y-roof);
   float margin=1.-smoothstep(.41,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
   vec3 gaps=textureLod(weatherMap,axis*vec2(.031,.019)+drift,1.6).rgb;
   float slit=smoothstep(.435,.72,.69*gaps.r+.31*gaps.b);
   float opening=slit*(.52+.48*smoothstep(.28,.65,gaps.g));
   if(i==0)pool=opening*margin*sun;
   float density=margin*smoothstep(9.,17.,length(q.xz))*(1.-smoothstep(-2.,4.,q.y));
   float tau=exp(-ds*density*(.0028+.015*opening));
   scatter=scatter*tau+(1.-tau)*sun*(.105+1.81*opening);
   // A narrow sunlit core within the wider opening. Use the same
   // occluders and wind as the diffuse light without another texture read.
   float clear=smoothstep(.53,.73,gaps.b*.63+gaps.r*.37);
   shafts=shafts*tau+ds*density*sun*opening*clear*.019;
   transmission*=tau;
  }
  // Keep the sheltered foreground cool. A peak that breaks the cloud
  // catches a rim of coloured light while the valley below retains its haze.
  float radius=length(p.xz);
  float nearBank=smoothstep(8.,14.,radius)*(1.-smoothstep(24.,46.,radius));
  float peak=smoothstep(-14.,-3.,p.y)*smoothstep(18.,36.,radius);
  #if defined(CONTACT_WASH) && CONTACT_WASH > 0
   // The ground, adjoining rocks and the gallery share the same light
   // projection. Ease it away behind the distant silhouettes.
   rgb=skyWash(rgb,p,clock,(.42+1.12*pool)*nearBank);
  #endif
  float exposure=pool*(nearBank+.51*peak);
  vec3 bounced=rgb*(1.-vec3(.18,.14,.088)*nearBank+(.31+.45*tint)*exposure);
  bounced+=tint*exposure*(.026+.061*peak);
  float distant=smoothstep(16.,38.,radius);
  float valley=distant*(1.-smoothstep(-18.,-4.,p.y));
  // Separate silhouettes from the valley without bleaching the foreground.
  vec3 air=mix(vec3(.19,.28,.42),tint,.46);
  vec3 lit=mix(bounced*transmission,air,.13*valley);
  return lit+tint*(scatter*(.93+phase*phase)+shafts*(.47+.41*distant));
 }
 #ifdef TERRAIN_CONTACT
 ${galleryBounce}
 uniform sampler2D toeSheet;
 uniform float toeReady;
 uniform vec3 depositTint;
 #ifdef FLIGHT_SHADOW
  uniform vec4 flightCentre;
  uniform vec4 flightAxis;
  uniform vec2 flightSun;
 #endif
 #endif
 vec3 groundEdge(vec3 rgb,vec3 p,vec3 n){
  #ifdef TERRAIN_CONTACT
   vec4 bed=texture2D(toeSheet,.5+p.xz/96.);
   float inside=toeReady*(1.-smoothstep(42.,47.,max(abs(p.x),abs(p.z))));
   float rise=max(0.,p.y+27.-bed.r*31.875);
   float grain=sin(5.1*p.x+2.7*p.z+.8*sin(p.z*6.))*sin(p.x*3.1-p.z*7.7);
   float grit=grain*(1.-smoothstep(.06,.32,length(fwidth(p))));
   float ripple=.19*sin(p.z*1.67+.94*p.x)+.11*grit;
   #ifdef SOIL_RECEIVER
    float wash=smoothstep(.09,.50,bed.g*(1.+ripple));
    float contact=smoothstep(.024,.62,bed.b);
   #else
    float wash=1.-smoothstep(.06,1.26+ripple+.33*n.y,rise);
    float contact=1.-smoothstep(.04,.53,rise);
   #endif
   // Share the deposit at the junction, preserving local light and crevices.
   float luma=dot(rgb,vec3(.21,.72,.07));
   float depositLight=dot(depositTint,vec3(.21,.72,.07));
   vec3 tint=depositTint*(.09+.91*sqrt(max(luma,0.)/depositLight))*(1.+.13*grit);
   rgb=mix(rgb,tint,.55*wash*inside);
   rgb*=1.-inside*(.38*contact+.09*wash);
   // Project an elongated body and its crossbar down the survey light
   // vector. Only the three large aircraft reach the terrain. No depth pass.
   #ifdef FLIGHT_SHADOW
    float drop=flightCentre.y-p.y;
    if(cinematicVolume && flightCentre.w>.0 && drop>.0){
     vec2 offset=p.xz+drop*flightSun-flightCentre.xz;
     vec2 d=vec2(dot(offset,vec2(flightAxis.y,-flightAxis.x)),dot(offset,flightAxis.xy));
     vec2 size=flightAxis.zw;
     float blur=.35+.095*drop;
     vec2 wing=d/(size*vec2(1.,.34)+blur);
     vec2 hull=d/(size*vec2(.33,1.)+blur);
     float shade=1.-smoothstep(.05,1.,min(dot(hull,hull),dot(wing,wing)));
     rgb*=1.-.39*flightCentre.w*shade*max(n.y,0.)/(1.+.085*drop);
    }
   #endif
   vec3 gallery=galleryBounce(p,n,GALLERY_LAMP);
   rgb+=gallery*(.14+.24*min(luma,1.))*(1.-.52*contact);
   #ifdef SOIL_RECEIVER
    // Reflection from the lowest open bay, clipped by rock contact.
    // Follows the eye during orbit, unlike the colour baked into the soil.
    if(cinematicVolume){
     vec2 wall=abs(p.xz);
     vec2 lip=min(wall,vec2(9.96))*sign(p.xz);
     vec3 toLamp=normalize(vec3(lip.x-p.x,-3.15-p.y,lip.y-p.z));
     vec3 reflected=reflect(normalize(p-cameraPosition),n);
     float streak=pow(max(0.,dot(reflected,toLamp)),9.);
     rgb+=gallery*(.16+.94*streak)*max(0.,n.y)*(1.-contact);
    }
   #endif
  #endif
  return rgb;
 }
 float surveyShadow(sampler2D sheet,vec2 uv,float y,float softness,vec3 point){
  #ifdef SOIL_RECEIVER
   // On the floor the offline 48-sample penumbra replaces the live filter.
   float span=max(abs(point.x),abs(point.z));
   if(toeReady>.5 && span<47.){
    float shadow=(1.-texture2D(toeSheet,.5+point.xz/96.).a)*1.59375;
    return shadow*(1.-smoothstep(42.,47.,span));
   }
  #endif
  vec2 stepUV=vec2(.73,-.73)/1024.;
  vec4 dz=vec4(texture2D(sheet,uv+stepUV.xx).r,texture2D(sheet,uv+stepUV.yx).r,
               texture2D(sheet,uv+stepUV.xy).r,texture2D(sheet,uv+stepUV.yy).r)*31.875-(27.+y);
  vec4 mask=smoothstep(.04,softness,dz);
  float core=dot(mask,vec4(.25));
  #ifdef USE_SHADOWMAP
   // Leave the four-tap path intact when dynamic shadows are disabled.
   float gap=dot(mask,dz)/max(.001,4.*core);
   float penumbra=smoothstep(.23,4.7,gap);
   float r=(1.46+3.68*penumbra)/1024.;
   vec4 wide=vec4(texture2D(sheet,uv+r*vec2(.96,.27)).r,
                  texture2D(sheet,uv+r*vec2(-.27,.96)).r,
                  texture2D(sheet,uv-r*vec2(.96,.27)).r,
                  texture2D(sheet,uv-r*vec2(-.27,.96)).r);
   float fringe=dot(smoothstep(.06,softness+.22,wide*31.875-(27.+y)),vec4(.25));
   vec4 mid=vec4(texture2D(sheet,uv+vec2(.55*r,0.)).r,
                 texture2D(sheet,uv-vec2(.55*r,0.)).r,
                 texture2D(sheet,uv+vec2(0.,.55*r)).r,
                 texture2D(sheet,uv-vec2(0.,.55*r)).r);
   float inner=dot(smoothstep(.06,softness+.11,mid*31.875-(27.+y)),vec4(.25));
   core=mix(core,.54*inner+.46*fringe,.54+.23*penumbra);
  #endif
  return core*(1.-smoothstep(.415,.49,max(abs(uv.x-.5),abs(uv.y-.5))));
 }

 // Sample low clouds along the sightline. Peaks break through the first
 // layer, while deeper valleys pick up a second, more distant veil.
 float bankMist(vec3 p,float distanceToEye,float phase){
  float away=smoothstep(25.,57.,distanceToEye)*smoothstep(12.,32.,length(p.xz));
  vec3 ray=(cameraPosition-p)/max(1.,distanceToEye);
  vec3 a=p+ray*3.1,b=p+ray*10.4;
  vec2 wind=vec2(.068,-.037)*phase;
  vec3 w=texture2D(weatherMap,a.xz*.023+wind).rgb;
  float layer=a.y+8.8+5.9*(w.r-.5)+1.4*(w.b-.5);
  float low=(1.-smoothstep(.42,4.7,abs(layer)))*(.31+.69*w.r);
  float high=texture2D(weatherMap,b.zx*vec2(.042,.017)-wind*.47).r;
  float ledge=1.-smoothstep(.5,3.8,abs(b.y+4.1+high*4.));
  // Valleys collect haze. Lift the silhouette of the nearer crest clear
  // of the second layer, particularly on the ice shelf and orchard wall.
  float crest=smoothstep(-14.,-4.,p.y+2.*w.g)*(1.-smoothstep(28.,53.,length(p.xz)));
  return away*clamp(.04+.23*w.r+.81*low+.65*high*ledge,0.,1.)*(1.-.65*crest);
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
  vec2 uv=vec2(.73*p.x+.68*p.z,.83*p.y+.45*p.x-.50*p.z);
  vec3 spray=texture2D(weatherMap,uv*vec2(.26,.32)).rgb;
  vec3 branch=texture2D(weatherMap,uv*.087+.17).rgb;
  float dapple=smoothstep(.22,.80,.52*spray.b+.48*spray.r);
  float open=smoothstep(.21,.72,.44*cover+.56*branch.r);
  float sky=smoothstep(-.6,.74,n.y+.49*(spray.r-.5));
  float pocket=(1.-smoothstep(.04,.31,spray.g))*visible;
  // Cool shadows at the junctions, warmer new growth on the exposed
  // shoulders. Low-frequency pigment variation is continuous between
  // crown facets and the small shoots rooted in them.
  float flush=smoothstep(.19,.76,.53*branch.g+.27*branch.b+.20*spray.r);
  float exposed=clamp(.19*branch.b+.29*flush+.52*sky,0.,1.);
  rgb*=.62+.37*open+.31*dapple-.26*pocket;
  rgb*=mix(vec3(.56,.74,.90),vec3(1.18,1.08,.88),exposed);
  rgb+=lightTint*(.21*flush+.20*dapple)*sky*(1.-pocket);
  return rgb+lightTint*(.57*sunfleck*visible+.54*dapple*dapple)*(.17+.83*sky);
 }

 // Strata share an uninterrupted seam across adjoining faces. Fade the
 // fine fracture and its lighter rim before the pair becomes sub-pixel.
 vec3 weathered(vec3 rgb,vec3 p,vec3 n,vec3 tint){
  vec2 uv=vec2(.71*p.x+.69*p.z,p.y+.13*p.x-.19*p.z);
  vec3 bedding=texture2D(weatherMap,uv*vec2(.039,.088)).rgb;
  vec3 cut=texture2D(weatherMap,vec2(.67*p.x-.74*p.z+.43*p.y,.72*p.y+.51*p.z+.25*p.x)*.081).rgb;
  float warp=2.15*(bedding.r-.5)+.57*(cut.r-.5);
  float bed=2.14*p.y+.48*p.x-.36*p.z+warp+.27*(bedding.b-.5);
  float phase=bed+.08*sin(4.5*bed+.84*p.z);
  float w=fwidth(phase);
  float vein=abs(fract(phase*.31831+.5)-.5);
  float seam=(1.-smoothstep(.006,.036+.17*w,vein))*(1.-smoothstep(.27,1.35,w));
  float shelf=smoothstep(.46,.93,sin(phase+.73*warp));
  float grain=2.*cut.b-1.;
  float exposure=smoothstep(-.5,.9,n.y+.25*warp);
  float split=min(bedding.g,cut.g+.08);
  float wear=smoothstep(.21,.74,.62*bedding.b+.38*cut.r);
  float crack=(1.-smoothstep(.015,.096+.65*fwidth(split),split))*wear;
  float bevel=smoothstep(.05,.13,split)*(1.-smoothstep(.14,.28,split))*wear;
  float ledge=.68+.34*bedding.r+.18*shelf+.13*exposure;
  rgb*=ledge-.21*seam+.20*grain*(1.-smoothstep(.21,.76,w))-.36*crack+.16*bevel;
  return rgb+tint*(.11+.89*exposure)*(.57*shelf+.43*bevel+.25*wear);
 }
`;
