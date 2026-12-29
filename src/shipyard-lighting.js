import {reflectedLimb} from './orbital-rocks.js';
import {galleryBounce,galleryLamp} from './gallery-light.js';

// Hull lighting in station space. All distances in metres, with Y=0 at the tiles.
// Preserve the moving scan, material maps and Three's shadow sampling.
export function lightShipyard(material,clock,torch){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const name=material.name;
 const face=name==='Uniform playing surface';
 const canopy=/canopy|windows|glazing/i.test(name);
 const solar=name==='Photovoltaic wafers';
 const finish=face?'tile':canopy?'glass':solar?'solar':'hull';
 material.customProgramCacheKey=()=>key+'|yard-'+finish;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.yardTime=clock;
  shader.uniforms.torchPoint=torch;
  shader.fragmentShader=reflectedLimb+(face?'':galleryBounce)+'uniform float yardTime; uniform vec3 torchPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    vec3 n=normal*mat3(viewMatrix);
    vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec3 reflection=reflect(-eye,n);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 star=normalize(vec3(.74,.26,-.56));
    float light=max(0.,dot(n,star));
    float extent=max(abs(p.x),abs(p.z));
    float limb=dot(reflection,normalize(vec3(.62,-.762,-.54)));
    float horizon=exp(-19.*abs(limb-.883));
    ${face?`
    // Satin grain and a narrow milled bevel. Keep the centre desaturated.
    vec2 dist=abs(fract(p.xz/1.30)-.5)*1.30;
    vec2 rim=abs(dist-.054)/max(fwidth(p.xz),vec2(.0001));
    float lip=(1.-smoothstep(.0,.92,min(rim.x,rim.y)))*step(extent,9.75);
    float inset=smoothstep(8.65,9.84,extent);
    float centre=1.-smoothstep(2.,14.,length(p.xz));
    outgoingLight*=vec3(.72,.74,.80)*(.73+.32*centre-.17*inset);
    outgoingLight+=vec3(.049,.067,.102)*lip;
    vec2 flare=p.xz-vec2(7.5,-6.);
    outgoingLight+=vec3(.093,.053,.025)*exp(-.043*dot(flare,flare));
    outgoingLight+=vec3(.014,.038,.071)*exp(-.046*pow(abs(p.z+.51*p.x+6.),2.));
    `:`
    float facing=dot(n,normalize(vec3(.71,.81,-.52)));
    float sun=smoothstep(-.31,.91,facing);
    float height=smoothstep(-5.83,-.5,p.y);
    vec3 cold=vec3(.32,.44,.69);
    vec3 tint=mix(cold,vec3(1.16,1.03,.96),sun)*(.62+.38*height);
    outgoingLight=outgoingLight*tint+totalEmissiveRadiance*(1.-tint)*.84;
    outgoingLight+=vec3(.046,.146,.36)*(.06+edge)*(.28+sun);
    outgoingLight+=vec3(.082,.216,.52)*horizon*metalnessFactor*(.18+edge);
    outgoingLight+=vec3(.45,.168,.044)*light*light*(.10+edge);
    outgoingLight=dockShade(outgoingLight,totalEmissiveRadiance,p,n,vec2(-.5,.75));
    // Warm work lights sit in the three wells of each fascia.
    float u=min(abs(p.x),abs(p.z));
    float strip=max(0.,abs(mod(u+3.0425,6.085)-3.0425)-.69);
    vec3 d=vec3(strip,p.y+.60,extent-10.63);
    outgoingLight+=vec3(.49,.118,.008)*exp(-9.*dot(d,d));
    // A slowly advancing guidance sequence travels around the transfer ring.
    float radial=length(p.xz);
    vec2 feed=vec2(radial-12.72,p.y+6.15);
    outgoingLight*=mix(vec3(1.),vec3(.53,.60,.77),smoothstep(4.,7.8,-p.y));
    outgoingLight+=vec3(.21,.046,.006)*exp(-1.17*dot(feed,feed));
    outgoingLight+=.27*galleryBounce(p,n,${galleryLamp('shipyard')});
    if(abs(radial-16.62)<2. && p.y< -3.){
     float angle=atan(p.z,p.x);
     float sweep=pow(max(0.,cos(3.*angle-yardTime*1.12)),14.);
     float belt=exp(-2.2*abs(radial-16.62)-3.*abs(p.y+4.49));
     outgoingLight+=vec3(.15,.55,1.)*sweep*belt;
    }
    if(p.x>26.){
     // Four pairs of lamps on the freighter's keel clamps in dock space.
     vec3 berth=(p-vec3(33.2,-4.08,-2.4))/1.10;
     float row=abs(berth.x);
     float clampDist=min(abs(row-1.87),abs(row-5.50));
     vec3 wash=vec3(clampDist,berth.y-1.84,abs(berth.z)-2.41);
     outgoingLight+=vec3(.047,.23,.47)*exp(-1.37*dot(wash,wash));
    }
    if(p.x>28.){
     vec3 arc=p-torchPoint;
     float power=abs(sin(yardTime*.62831853));
     outgoingLight+=vec3(.09,.55,1.)*power*(.4+3.*exp(-3.*dot(arc,arc)))*exp(-.51*dot(arc,arc));
    }
    ${canopy?`
    float incidence=reflection.y+.24*reflection.x-.18*reflection.z;
    outgoingLight=outgoingLight*.46+vec3(.009,.046,.09)+vec3(.04,.28,.59)*edge;
    outgoingLight+=vec3(.016,.11,.21)*smoothstep(-.18,.81,incidence);
    outgoingLight+=vec3(.36,.72,.92)*exp(-16.*abs(incidence-.38));
    outgoingLight+=vec3(.62,.31,.095)*exp(-27.*abs(incidence-.54))*light;
    `:''}
    ${solar?`
    vec2 grid=abs(fract(p.xz*2.7)-.5);
    float line=smoothstep(.435,.49,max(grid.x,grid.y));
    outgoingLight=outgoingLight*.34+vec3(.047,.091,.26)*(.15+.22*line+.42*edge);
    `:''}
    outgoingLight+=reflectedLimb(reflection,vec3(.62,-.762,-.54),vec3(.76,-.245,-.55),roughnessFactor)
                   *(.22+.68*metalnessFactor)*(.52+.84*edge);
    float distant=smoothstep(17.,41.,radial)*smoothstep(36.,68.,length(vViewPosition));
    outgoingLight=mix(outgoingLight,vec3(.038,.085,.189)+.32*totalEmissiveRadiance,.48*distant);
    `}
   }
   #include <opaque_fragment>`);
 };
}
