import {volumeSwitch} from './scenic-light.js';

// Both GLBs have the same material name. The observatory cap was modelled
// at the origin. The lock has a baked 1.27 scale, -.36 yaw and a larger
// collar (1.62 m). Return metres in the smaller cap's local coordinates
// for both layers, so that one bearing and echo radius fit both housings.
export const sonarLocal=`(position.x < -9.
 ? mat3(.935897,0.,-.352274, 0.,1.,0., .352274,0.,.935897)
   *(position-vec3(-17.58021,10.97734,-16.47469))*(1.07/(1.27*1.62))
 : position-vec3(0.,4.54,0.))`;

// Keep the low-frequency landscape lighting and its baked shadows. Add the
// clear outer interface only to the material slots that actually carry it.
// The glTF names are checked against the assets, including both shuttles.
const profiles={
 'Dock | Polarised canopy':'canopy',
 'Shuttle canopy':'canopy',
 'Heliostat coated glass':'sun',
 'Heliostat shadowed panes':'sun',
 'Spectrometer objective':'lens',
 'Radome pearl laminate':'frost',
 'Radome slate laminate':'frost',
 'Weather cells':'shutter',
 'Foundry flowing metal':'metal',
 'Bathyal sonar dome':'sonar',
 'Dome verdigris':'patina',
 'Transit scope sapphire':'sapphire'
};

const coats={
 canopy:`
  // The planet curves across the windscreen. A second, offset edge is
  // reflected by the inner pane and the gold tint cuts across both layers.
  float limb=r.y+.22*r.x-.18*r.z+.16*r.x*r.x;
  float day=smoothstep(-.15,.42,limb);
  float reflection=coatLobe(limb-.42,.093)+.16*coatLobe(limb-.59,.037);
  float rail=r.x+.46*r.z+.18*r.y;
  vec3 cabin=mix(vec3(.002,.009,.029),vec3(.005,.072,.16),day);
  vec3 sky=vec3(.15,.55,.80)*reflection+vec3(.13,.48,.8)*edge;
  sky+=vec3(.68,.33,.13)*coatLobe(rail-.47,.052)*(.21+.50*day);
  sky+=vec3(.66,.93,1.)*coatLobe(limb-.42,.086)*coatLobe(rail-.47,.19)*1.32;
  outgoingLight=.23*outgoingLight+cabin+sky;
 `,
 sun:`
  // Axis and radius of the 12-sector reflector in its own Blender frame.
  vec3 q=p-vec3(0.,4.48,.79);
  vec2 panel=vec2(q.x,.82*q.y-.57*q.z);
  float radius=length(panel);
  float variation=sin(panel.x*7.+panel.y*4.)*.018;
  float horizon=r.y-.21*r.x+.32*panel.y+.13*panel.x+variation;
  float daylight=smoothstep(-.65,.43,horizon);
  float focal=coatLobe(horizon-.31,.21)+.41*coatLobe(horizon-.63,.046);
  float lip=coatLobe(radius-2.26,.044)+.46*coatLobe(radius-1.54,.034);
  vec2 sunspot=panel-vec2(-.76,.96)-r.xz*.78;
  outgoingLight*=vec3(.29,.55,.71)*(.57+.41*daylight);
  outgoingLight+=vec3(.007,.117,.13)*daylight+vec3(.75,.49,.21)*(.36*focal+.22*lip);
  outgoingLight+=vec3(1.,.68,.29)*exp(-2.87*dot(sunspot,sunspot));
 `,
 lens:`
  // Inset iris behind a curved front element. Use the existing radial UVs.
  vec2 st=vec2(uvGlass.x,1.-uvGlass.y);
  float radius=length(st);
  float arc=st.y+.48*radius*radius+.26*st.x+.24*r.x;
  float aperture=length(st+.13*r.xy);
  vec3 glass=vec3(.016,.043,.15)+vec3(.013,.18,.27)*smoothstep(.18,.89,aperture);
  glass+=vec3(.035,.65,.87)*coatLobe(aperture-.44,.043);
  glass+=vec3(.48,.32,.94)*coatLobe(radius-.85,.051);
  glass+=vec3(.48,.97,1.)*(.92*coatLobe(arc-.52,.11)+.24*coatLobe(arc-.28,.06));
  glass+=vec3(.51,.89,1.)*exp(-22.*dot(st+vec2(.34,-.16),st+vec2(.34,-.16)));
  outgoingLight=.16*outgoingLight+glass;
 `,
 frost:`
  vec3 shell=normalize(p-vec3(-9.63,13.50,-20.4));
  float band=shell.y+.32*r.x+.23*r.z+.17*shell.x;
  float ice=coatLobe(band-.46,.18)+.37*coatLobe(band-.69,.045);
  float frost=smoothstep(.70,1.,shell.y+.045*sin(p.x*11.+p.z*8.));
  outgoingLight*=mix(vec3(.52,.65,.81),vec3(1.),smoothstep(.12,1.,shell.y));
  outgoingLight+=vec3(.18,.55,.72)*ice+vec3(.47,.74,.92)*edge;
  outgoingLight=mix(outgoingLight,vec3(.89,.99,1.12),.36*frost);
 `,
 shutter:`
  // Heated windows between the ribs of the radome.
  vec3 shell=normalize(p-vec3(0.,.33,0.));
  float band=shell.y+.19*r.x+.11*r.z;
  float sky=coatLobe(band-.46,.08)+.36*coatLobe(band-.62,.042);
  outgoingLight*=vec3(.29,.55,.72);
  outgoingLight+=vec3(.07,.38,.55)*sky+vec3(.11,.38,.48)*edge;
 `,
 metal:`
  // Each casting cools from the rim. Thin rafts of darker scale reveal
  // a liquid surface under the bright emissive layer.
  vec2 q=vec2(mod(p.x+4.93,1.94)-.97,p.z);
  float curb=max(abs(q.x)*1.53,abs(q.y)*1.08);
  vec3 eddies=texture2D(weatherMap,p.xz*.19+.023*vec2(sin(t),cos(t*.73))).rgb;
  float wave=sin(p.x*9.+2.*sin(p.z*6.+t*.84))*.065+.15*(eddies.r-.5);
  float crust=smoothstep(.53,.87,curb+wave+.24*(eddies.b-.5));
  float line=coatLobe(q.y+.5*q.x+wave+.31*r.x-.27,.121);
  vec3 molten=outgoingLight*vec3(1.02,.56,.27)+vec3(.95,.65,.25)*line*eddies.r;
  molten=mix(molten,vec3(.23,.042,.014)+.17*molten,.94*crust);
  outgoingLight=mix(outgoingLight,molten,(1.-smoothstep(3.84,4.14,p.y))*max(n.y,0.));
 `,
 sonar:`
  vec3 q=normalize(p+vec3(0.,.11,0.));
  float beam=dot(q.xz,vec2(sin(t*.83),cos(t*.83)));
  float band=q.y+.23*r.z-.16*r.x;
  float surface=.81*coatLobe(band-.65,.072)+.18*coatLobe(band-.46,.043);
  vec3 tint=mix(vec3(.009,.058,.11),vec3(.016,.22,.29),q.y);
  float warm=pow(max(0.,beam),11.);
  outgoingLight=.46*outgoingLight+.66*tint+vec3(.13,.75,.93)*(.72*surface+.38*edge);
  outgoingLight+=vec3(.21,.62,.51)*warm;
 `,
 patina:`
  // Hammered lacquer catches a wide pink sky, interrupted by oxide grains.
  vec3 grain=texture2D(weatherMap,p.xz*.25+vec2(.17,.05)*p.y).rgb;
  float trace=r.y+.38*r.z+.18*(grain.b-.5);
  float glaze=coatLobe(trace-.33,.32)+.28*coatLobe(trace-.64,.081);
  float oxide=smoothstep(.16,.76,.53*grain.r+.47*grain.g);
  float sun=smoothstep(-.4,.84,.63*n.y-.57*n.x+.32*n.z);
  outgoingLight*=.69+.24*oxide;
  outgoingLight+=vec3(.008,.066,.077)*(.21+oxide)*(.51+.84*sun);
  outgoingLight+=vec3(.28,.11,.056)*glaze*sun*sun+vec3(.17,.076,.085)*edge;
 `,
 sapphire:`
  float band=coatLobe(r.y+.15*r.x-.32,.17);
  outgoingLight=.58*outgoingLight+vec3(.026,.16,.28)+vec3(.45,.84,.89)*(band+edge);
 `
};

export function coatLandscapeGlass(THREE,material,clock){
 const profile=profiles[material.name];
 if(!profile)return;
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const active=volumeSwitch(THREE);
 material.customProgramCacheKey=()=>key+'-outer-skin-'+profile;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.coatEnabled=active;
  shader.uniforms.coatTime=clock;
  const lens=profile==='lens';
  const varying='varying vec3 coatP;'+(lens?'varying vec2 uvGlass;':'')+'\n';
  const pos=profile==='sonar'?sonarLocal:'position';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ncoatP='+pos+';'+(lens?' uvGlass=uv;':''));
  shader.fragmentShader=varying+`
   uniform bool coatEnabled;
   uniform float coatTime;
   float coatLobe(float distanceToLine,float width){
    float spread=max(width,.72*fwidth(distanceToLine));
    float t=distanceToLine/spread;
    return exp(-t*t)*(width/spread);
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(coatEnabled){
    vec3 n=normal*mat3(viewMatrix);
    vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
    vec3 r=reflect(-eye,n);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),2.);
    vec3 p=coatP;
    float t=coatTime;
    ${coats[profile]}
   }
   #include <opaque_fragment>`);
 };
}
