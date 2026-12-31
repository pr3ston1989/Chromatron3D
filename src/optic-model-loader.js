import {COLORS} from './optics.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CLASSIC_TYPE_NAMES} from './classic-pieces.js';
import {applyOpticFinish} from './optic-textures.js';
import {createWorkshopFittings,workshopPaint} from './optical-workshops.js';
import {createHousings} from './drive-housings.js';

// The glass and signal materials keep their physical names in every kit.
// These four silhouettes are complete replacements. All other mechanisms
// sit in the dedicated bearings and collars supplied by the same file.
const complete=new Set(['mirror','target','laser','wall']);
const courtPaint=Object.fromEntries(Object.entries({
 cyber:[0x272d74,0x182043,0x1af7fc,0xdfdaff,0xff60d1],
 steam:[0x105551,0x833b16,0xffad42,0xffe8b7,0xffebad],
 springs:[0x0069d6,0xef392c,0xffc718,0xfff4ca,0xfff7ba],
 ink:[0x2344b9,0x0b0d1b,0xffe322,0xf83f43,0x96dcff],
 japan:[0x951d16,0x382334,0xf5a639,0xffdb94,0xfff0cc],
 greece:[0x134283,0xdaa463,0xffbf4f,0xfff0d7,0xd5ebff],
 rome:[0x8e111d,0x904725,0xffbd53,0xffe6aa,0xffdb8b],
 nordic:[0x14293d,0x507491,0xbc692e,0xd3f5ff,0xa9eeff]
}).map(([id,[body,metal,lip,pale,edge]])=>[id,{
 'Naval enamel':body,'Titanium chamfers':metal,'Copper fittings':lip,
 'Porcelain':pale,'Diamond cut edges':edge
}]));
const housings={
 ...courtPaint,
 ...workshopPaint,
 drydock:{'Naval enamel':0x0c2343,'Titanium chamfers':0x486788,'Copper fittings':0xff7617,
  'Diamond cut edges':0xb1cff1,'Porcelain':0xe1e7ed,'Splitter crown glass':0x159abe},
 sanctuary:{...workshopPaint.sanctuary,'Ground flint bevel':0xb1f1ff,'Dispersive flint':0x397d9c},
 shipyard:{'Naval enamel':0x2b3e54,'Titanium chamfers':0xa0b5cc,'Copper fittings':0x6f869c,'Porcelain':0xc3d5e3}
};
const finishNames={'Anodized cobalt':'Naval enamel','Brushed titanium':'Titanium chamfers',
 'Copper ferrule':'Copper fittings','Satin porcelain':'Porcelain'};

// One opaque casing per regional device. The UV pair is authored per
// face in Blender, so the lacquer, porcelain and trim share one program.
function courtMetal(shader){
 lacquer.call(this,shader);
 const response='varying vec2 casingFinish;\n';
 shader.vertexShader=response+shader.vertexShader.replace(
  '#include <begin_vertex>','#include <begin_vertex>\n casingFinish=uv;');
 shader.fragmentShader=response+shader.fragmentShader
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=casingFinish.x;')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=casingFinish.y;')
  .replace('#include <opaque_fragment>',`
   // Keep the fill in unglazed recesses low. A broad reflected strip
   // along polished edges separates adjacent tools at board distance.
   float polish=1.-smoothstep(.21,.56,casingFinish.x);
   float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   float facingUp=dot(normal,vec3(viewMatrix[1]));
   float ribbon=smoothstep(.15,.83,facingUp)*(.33+.67*grazing);
   outgoingLight*=mix(.72,1.05,polish);
   outgoingLight+=mix(skyTint,diffuseColor.rgb,casingFinish.y)*
     (.29*ribbon+.16*grazing*grazing)*polish;
   #include <opaque_fragment>`);
}

// A broad reflection from the local sky and a narrower return from the rail.
// World-space directions keep both fixed in the scene when the camera orbits.
function lacquer(shader){
 shader.uniforms.skyTint={value:this.userData.skyTint};
 shader.uniforms.sillTint={value:this.userData.sillTint};
 shader.vertexShader='varying float standHeight;\n'+shader.vertexShader.replace(
  '#include <begin_vertex>','#include <begin_vertex>\n standHeight=position.y;');
 shader.fragmentShader='varying float standHeight;\nuniform vec3 skyTint,sillTint;\n'+shader.fragmentShader
  .replace('#include <opaque_fragment>',`
   {
    vec3 eye=normalize(vViewPosition);
    vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float ridge=reflected.y-.24*reflected.x+.13*reflected.z;
    // At full board scale a whole machined corner can cover less than
    // a pixel. Widen the return and conserve its energy as the eye moves.
    float spread=smoothstep(.055,.54,fwidth(ridge));
    float sky=smoothstep(.15,.83,ridge);
    float rail=1.-smoothstep(.015,.14+min(.19,fwidth(ridge)),abs(ridge+.29));
    float rim=1.-clamp(dot(eye,normal),0.,1.);
    float foot=smoothstep(.005,.36,standHeight);
    outgoingLight*=mix(.53,1.,foot)*(.85+.21*sky);
    outgoingLight+=skyTint*(.42+.58*foot)*(.084*sky+mix(.15,.044,spread)*rail+.28*rim*rim*rim);
    // A soft return from the coloured bench below the neutral key light.
    float sill=1.-smoothstep(.04,.31+min(.21,fwidth(ridge)),abs(ridge+.66));
    outgoingLight+=sillTint*foot*(.11*sill+.035*(1.-sky));
    // A ribbon of skylight resolves the shoulder against adjacent tools.
    float fold=abs(ridge-.52+.11*reflected.z);
    float lobe=1.-smoothstep(.012,.10+min(.19,fwidth(fold)),fold);
    float facing=smoothstep(-.81,.49,reflected.x-.28*reflected.z);
    outgoingLight+=skyTint*lobe*foot*(.043+.185*facing)*(.55+rim)*(1.-.62*spread);
    float white=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    outgoingLight/=1.+.38*max(white-.68,0.);
    outgoingLight*=.92+.08*smoothstep(-.17,.23,ridge);
   }
   #include <opaque_fragment>`);
}

// The opaque faceted mesh owns depth, so beams disappear into its entry face
// and emerge on the far side. A refracted view vector models colour depth
// inside each cut without transmission buffers or a second render of the scene.
function shadeCrystal(shader,finish,{powered,stray}){
 shader.uniforms.strayLight={value:stray};
 shader.uniforms.receiverPowered={value:powered?1:0};
 const varyings='varying vec3 jewelPosition;\nvarying vec3 jewelCamera;\nvarying vec2 jewelImage;\n';
 shader.vertexShader=varyings+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   jewelPosition=position-vec3(0.,.78,0.);
   jewelImage=(mat3(modelViewMatrix)*(jewelPosition-vec3(0.,.128,0.))).xy;
   jewelCamera=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-vec3(0.,.78,0.);`);
 shader.fragmentShader=varyings+'uniform vec3 strayLight; uniform float receiverPowered;\n'+shader.fragmentShader
 .replace('#include <opaque_fragment>',`
  vec3 incoming=normalize(jewelPosition-jewelCamera);
  vec3 face=normalize(cross(dFdx(jewelPosition),dFdy(jewelPosition)));
  if(dot(incoming,face)>0.)face=-face;
  vec3 inside=refract(incoming,face,.625);
  // The pavilion opens from a narrow culet to the square, clipped girdle
  // at Y=.78. Its eight supporting planes give the first interior bounce.
  float distanceToExit=8.;
  vec3 returnNormal=vec3(0.,-1.,0.);
  for(int i=0;i<8;i++){
   float angle=float(i)*.78539816;
   float support=mix(1.,1.0041,mod(float(i),2.));
   vec3 plane=vec3(cos(angle),-.79*support,sin(angle));
   float rate=dot(plane,inside);
   float distanceToPlane=(.398*support-dot(plane,jewelPosition))/max(.001,rate);
   if(rate>.001&&distanceToPlane>.004&&distanceToPlane<distanceToExit){
    distanceToExit=distanceToPlane;
    returnNormal=normalize(plane);
   }
  }
  vec3 back=jewelPosition+inside*distanceToExit;
  vec3 bounce=reflect(inside,returnNormal);
  // Reflect one broad key and a narrow rim across the pavilion. Repeating
  // the stepped crown inside each of the eight facets produces stripes
  // when the entire stone fits into a few dozen pixels on a laptop.
  float key=dot(bounce,normalize(vec3(-.53,.72,.39)));
  float feather=clamp(fwidth(key),.015,.15);
  float gleam=smoothstep(.86-feather,.996,key);
  float bevel=smoothstep(.75,.99,dot(face,normalize(vec3(.64,.55,.49))));
  float skylight=smoothstep(.04,.88,bounce.y);
  float facet=smoothstep(.28,.91,key);
  float path=clamp(distanceToExit,0.,.95);
  float neutral=min(diffuse.r,min(diffuse.g,diffuse.b));
  vec3 body=diffuseColor.rgb*(.08+.73*facet+.23*skylight)+
            diffuse*diffuse*(.025+.32*facet+.36*neutral)*(1.-.67*path);
  vec3 reflected=reflect(incoming,face);
  float rim=pow(1.-clamp(dot(-incoming,face),0.,1.),3.);
  float strip=smoothstep(.82,.985,dot(reflected,normalize(vec3(-.42,.84,.34))));
  float fill=smoothstep(.90,.996,dot(reflected,normalize(vec3(.58,.55,-.6))));
  float caustic=exp(-6.*abs(back.y+.20))*skylight;
  // Light entering the girdle concentrates below the crown. The table keeps
  // its own reflections even when the lower facets light up.
  float girdleLight=exp(-8.*abs(jewelPosition.y+.026))*(.37+.63*facet);
  vec3 flash=mix(diffuse,vec3(1.),.77);
  outgoingLight=body+totalEmissiveRadiance*(.06+.65*caustic+.62*girdleLight)+
    mix(diffuse,vec3(1.),.27)*gleam*.53+
    flash*(.16*rim+.68*strip+.34*fill+.15*bevel)+min(outgoingLight,vec3(1.))*.023;
  ${finish==='faceted'?`
  // The collet reflects a broken band into the pavilion. Keep its tint
  // tied to the target, even on a deck with complementary lighting.
  float band=exp(-19.*abs(reflected.z-.43*reflected.x+.22));
  outgoingLight+=diffuse*(.16+.29*facet+.29*caustic)+flash*(.26*band+.07*rim);
  outgoingLight=mix(outgoingLight,outgoingLight*(.12+diffuse),.74*(1.-neutral));`:''}
  ${finish==='sanctuary'?`
  // Pick up the bright rim of the dome without tinting the RGB channels.
  float arc=exp(-19.*abs(reflected.y+.24*reflected.x-.54));
  outgoingLight+=diffuse*(.24+.32*skylight+.22*caustic)+flash*(.31*arc+.10*rim);`:''}
  ${finish==='drydock'?`
  float horizon=exp(-23.*abs(reflected.z-.31*reflected.x-.45));
  outgoingLight+=diffuse*(.19+.23*facet+.25*caustic)+flash*(.29*horizon+.07*rim);
  outgoingLight=mix(outgoingLight,outgoingLight*(.08+diffuse),.88*(1.-neutral));`:''}
  // The cut remains coloured when unpowered. Only an exact match lights
  // the four-point reflection through the table and the whole equator.
  vec2 crown=abs(jewelImage);
  float star=max(crown.x,crown.y)+2.95*min(crown.x,crown.y);
  float aa=clamp(fwidth(star)*.43,.018,.137);
  float spark=1.-smoothstep(.295-aa,.295+aa,star);
  float heart=exp(-23.*dot(crown,crown));
  float belt=exp(-34.*abs(jewelPosition.y-.026));
  float crownLight=smoothstep(-.83,.81,dot(face,normalize(vec3(-.56,.54,.63))));
  // An oblique reflection broken by the individual facet normals. Keep
  // this below the confirmation star and off the middle of the table.
  float keyLine=jewelImage.y-.42*jewelImage.x+.071*reflected.x-.036*reflected.y;
  float soft=clamp(fwidth(keyLine)*.56,.008,.075);
  float ribbon=1.-smoothstep(.007,.026+soft,abs(keyLine-.257));
  float shoulder=smoothstep(.15,.35,length(jewelImage));
  float arcLight=ribbon*shoulder*(.14+.59*crownLight);
  float lower=smoothstep(.085,.35,-jewelImage.y+.26*jewelImage.x);
  vec3 unlit=outgoingLight*(.18+.16*skylight+.22*crownLight)
    +diffuse*(.035+.055*facet+.34*lower*skylight)
    +flash*(rim*.115+.08*bevel+.13*gleam+arcLight);
  // Preserve a saturated, darker centre for idle receivers. Even when
  // the camera catches the key light on a cyan facet, a white highlight
  // here must mean that the player supplied the exact colour.
  // A pair of narrow softboxes is reflected in the crown facets. Keep
  // their images away from the confirmation mark and the primary hue
  // visible through the table, also from directly overhead.
  float radius=length(jewelImage);
  float centre=1.-smoothstep(.085,.254,radius);
  float slash=abs(reflected.x+.48*reflected.y-.31);
  float cut=1.-smoothstep(.018,.085+min(.14,fwidth(slash)),slash);
  float crownEdge=smoothstep(.04,.31,jewelPosition.y);
  float foil=pow(clamp(dot(bounce,normalize(vec3(.33,.87,-.47))),0.,1.),9.);
  float window=(cut*.33+fill*.31+rim*.11)*crownEdge;
  float spoke=.42*foil+.25*gleam+.14*girdleLight;
  // The reflected ground and sky are separated at a horizon. Its
  // orientation changes at every facet instead of darkening a circular
  // patch in screen space. Thin white reflections stay off the centre.
  float sunward=dot(reflected,normalize(vec3(-.25,.84,-.47)));
  float horizonLight=smoothstep(-.30,.64,sunward);
  float pavilion=dot(bounce,normalize(vec3(.79,.24,.56)));
  float split=1.-smoothstep(.10,.31,abs(pavilion-.18));
  float brilliance=.46+.64*horizonLight+.27*split;
  float ribbonEdge=(1.-smoothstep(.025,.12,abs(sunward-.63)))*crownEdge;
  unlit=unlit*brilliance+diffuse*(.027+spoke+.057*skylight+.12*split)
    +flash*(window+.24*ribbonEdge)*(1.-centre);
  unlit*=mix(vec3(1.),.31+.69*diffuse,.63*centre);
  // The new shoulder can reflect a long strip of sky across a small
  // crystal. Attenuate it through the deepest part of the unlit glass,
  // leaving the outer faces clear and the confirmation star untouched.
  float innerPath=1.-smoothstep(.085,.29,radius);
  vec3 core=diffuse*(.038+.072*facet+.033*skylight+.024*split);
  unlit=mix(unlit,core,.96*innerPath);
  // Keep the jewel's own hue around the white star. Compress the energy
  // in the coloured facets before bloom so even a yellow or cyan crown has
  // room for the highlight, including under the warmer ACES key.
  float surround=1.-smoothstep(.39,.66+aa,star);
  vec3 stone=outgoingLight*(.49+.21*facet)*(.08+.92*diffuse)
    +diffuse*(.18+.26*heart+.14*belt);
  stone/=1.+.62*max(stone.r,max(stone.g,stone.b));
  vec3 lit=(stone+diffuse*spoke*.38)*(1.-.39*surround)
    +flash*(.12*belt+.045*strip+.36*arcLight+.53*window*(1.-centre)+2.55*spark);
  // White on white loses the confirmation mark. Let the cut beside the
  // reflection return the dark interior of the collet, even in a white ray.
  float white=smoothstep(.86,.99,neutral);
  vec3 silver=vec3(.86,.93,1.)*(.09+.19*facet+.10*skylight+.22*strip+.36*belt);
  lit=mix(lit,silver*(1.-.72*surround)+vec3(2.85*spark),white);
  // A zero-channel target is satisfied by darkness. Keep its silhouette
  // obsidian and confirm the match with a hollow ring instead of a star.
  if(max(diffuse.r,max(diffuse.g,diffuse.b))<.001){
   float r=length(crown);
   float edge=clamp(fwidth(r)*.57,.009,.071);
   float ring=1.-smoothstep(.021,.021+edge,abs(r-.168));
   // A narrow internal reflection shows which light enters an obsidian
   // receiver even in a dense bank that hides the rays between crystals.
   float glint=(.23*window+.13*foil+.25*ribbonEdge+.065*split)*(1.-centre);
   vec3 obsidian=vec3(.003,.007,.015)+vec3(.064,.102,.165)*(.36*facet+strip+.64*rim);
   obsidian+=vec3(.54,.78,1.)*glint;
   float waist=jewelPosition.y;
   float width=clamp(.65*fwidth(waist),.008,.060);
   float leak=1.-smoothstep(.017,.041+width,abs(waist));
   unlit=obsidian+strayLight*(.87*leak+.094*belt+.09*rim);
   lit=obsidian*(1.-.55*centre)+vec3(.53,.82,1.)*(ring+.23*belt);
  }
  outgoingLight=mix(unlit,lit,receiverPowered);
  #include <opaque_fragment>`);
}

// In the flint, project the refracted eye ray onto the three long sides
// and the seat. The first surface seen through the crown gives a moving
// internal reflection without another scene render or a screen texture.
function cutFlint(shader){
 shader.vertexShader='varying vec3 cutPosition, flintX, flintZ;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   cutPosition=position;
   flintX=modelViewMatrix[0].xyz;
   flintZ=modelViewMatrix[2].xyz;`);
 shader.fragmentShader='varying vec3 cutPosition, flintX, flintZ;\n'+shader.fragmentShader
  .replace('#include <opaque_fragment>',`
  {
   vec3 eye=normalize(vViewPosition);
   vec3 glassRay=refract(-eye,normal,.65);
   vec2 axisLen=vec2(dot(flintX,flintX),dot(flintZ,flintZ));
   vec2 advance=vec2(dot(flintX,glassRay),dot(flintZ,glassRay))/axisLen;
   float down=-dot(glassRay,normalize(cross(flintZ,flintX)));
   vec2 p=cutPosition.xz;
   vec3 walls=vec3(.385*p.x+.743*p.y,.385*p.x-.743*p.y,-p.x);
   vec3 speed=vec3(.385*advance.x+.743*advance.y,.385*advance.x-.743*advance.y,-advance.x);
   vec3 distanceToWall=(vec3(.2212,.2212,.329)-walls)/max(speed,vec3(.0001));
   float side=min(distanceToWall.x,min(distanceToWall.y,distanceToWall.z));
   float seat=(cutPosition.y-.433)/max(.0001,down);
   float travel=min(side,seat);
   vec2 foot=p+travel*advance;
   float seam=side-seat;
   float aa=clamp(fwidth(seam),.018,.16);
   float wall=smoothstep(-aa,aa,-seam);
   vec3 interior=mix(vec3(.016,.16,.28),vec3(.065,.55,.60),smoothstep(-.30,.26,foot.y+.34*foot.x));
   vec3 returnTint=mix(vec3(.09,.31,.64),vec3(.11,.84,.83),step(distanceToWall.y,distanceToWall.x));
   interior=mix(interior,returnTint,wall*.73);
   // Only the edge of the caustic has chromatic separation. The colour
   // and position of the signal itself come from the optical simulation.
   vec3 fringe=1.-smoothstep(vec3(.0),vec3(.034+aa),abs(vec3(seam)+vec3(.026,0.,-.026)));
   vec3 R=reflect(-eye,normal);
   float line=R.y+.28*R.x+.39*p.y+.71*(cutPosition.y-.78);
   float strip=exp(-19.*abs(line-.35))+.4*exp(-34.*abs(line-.49));
   float rim=pow(1.-clamp(abs(dot(normal,eye)),0.,1.),3.);
   outgoingLight=outgoingLight*.24+interior*(.91-.53*clamp(travel,0.,1.))
     +fringe*vec3(.26,.64,.92)+vec3(.58,.93,1.)*(strip*.75+rim*.36);
  }
  #include <opaque_fragment>`);
}

function reflectedGlass(shader){
 shader.vertexShader='varying vec3 cutPosition;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\n cutPosition=position;');
 shader.fragmentShader='varying vec3 cutPosition;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   vec3 eyeRay=normalize(vViewPosition);
   vec3 R=reflect(-eyeRay,normal);
   float line=R.y+.27*R.x+.39*cutPosition.z+.67*(cutPosition.y-.78);
   float rim=pow(1.-clamp(abs(dot(normal,eyeRay)),0.,1.),3.);
   float strip=exp(-21.*abs(line-.35))+.36*exp(-29.*abs(line-.48));
   vec3 sky=mix(vec3(.006,.026,.079),vec3(.084,.34,.43),smoothstep(-.8,.66,line));
   vec3 fringe=mix(vec3(.23,.41,.92),vec3(.31,.96,.91),smoothstep(.20,.42,line));
   outgoingLight=outgoingLight*.41+sky+fringe*(strip*.75+rim*.28);
  }
  #include <opaque_fragment>`);
}

// Bounce from the cut stone on the inward-facing surfaces of its seat.
// The smoked windows are separate geometry, powered by an exact match.
function seatReflection(shader){
 shader.uniforms.seatReturn={value:this.userData.seatReturn};
 const header='varying vec3 seatPosition;\n';
 shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n seatPosition=position;');
 shader.fragmentShader=header+'uniform vec3 seatReturn;\n'+shader.fragmentShader
  .replace('#include <opaque_fragment>',`
   {
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 incident=normalize(vec3(0.,.86,0.)-seatPosition);
    float inward=max(0.,dot(n,incident));
    float lip=smoothstep(.24,.56,seatPosition.y);
    float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float horizon=reflected.y+.38*reflected.z;
    float gloss=1.-smoothstep(.028,.15+min(.21,fwidth(horizon)),abs(horizon-.51));
    outgoingLight*=.79+.21*lip;
    outgoingLight+=mix(diffuseColor.rgb,vec3(.78,.89,1.),.48)*(.34*gloss+.13*edge*edge);
    outgoingLight+=seatReturn*(.068+lip*(.095+.58*inward)+.088*edge);
   }
   #include <opaque_fragment>`);
}

// A narrow overhead softbox and a broader fill reflected in the two
// finishes. Both retain the deck's metal tint and Blender cavity shading.
function machinedEdge(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   vec3 eye=normalize(vViewPosition);
   vec3 R=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
   float line=R.y-.24*R.x+.13*R.z;
   float blur=min(.18,.65*fwidth(line));
   float strip=1.-smoothstep(.015,.14+blur,abs(line-.46));
   float sill=1.-smoothstep(.04,.31+blur,abs(line+.42));
   float rim=1.-clamp(dot(normal,eye),0.,1.);
   vec3 sky=mix(diffuseColor.rgb,vec3(.82,.92,1.),.41);
   outgoingLight+=sky*(.39*strip+.105*rim*rim+.019)+diffuseColor.rgb*.24*sill;
  }
  #include <opaque_fragment>`);
}

function polishedSilver(shader){
 shader.vertexShader='varying vec3 silverPoint;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\n silverPoint=position;');
 shader.fragmentShader='varying vec3 silverPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   vec3 R=reflect(-normalize(vViewPosition),normal);
   float u=R.y+.42*R.x+1.6*(silverPoint.y-.78)+.67*silverPoint.z;
   float band=exp(-12.*abs(u-.35))+.36*exp(-21.*abs(u-.52));
   vec3 silver=mix(vec3(.028,.092,.17),vec3(.29,.64,.83),smoothstep(-.35,.67,u));
   outgoingLight=.38*outgoingLight+silver+vec3(.83,.94,1.)*band;
  }
  #include <opaque_fragment>`);
}

function cutCrystal(shader){shadeCrystal(shader,null,this.userData)}
function sanctuaryCrystal(shader){shadeCrystal(shader,'sanctuary',this.userData)}
function yardCrystal(shader){shadeCrystal(shader,'drydock',this.userData)}
function facetedCrystal(shader){shadeCrystal(shader,'faceted',this.userData)}

// A coated doublet returns a bright grazing reflection and a coloured band
// through the thicker centre, including when a filter is seen from behind.
function coatedFilter(shader){
 shader.vertexShader='varying vec2 filterFace;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\n filterFace=vec2(position.z,position.y-.78)/.335;');
 shader.fragmentShader='varying vec2 filterFace;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 eye=normalize(vViewPosition);
  float facing=clamp(abs(dot(normal,eye)),0.,1.);
  float radius=length(filterFace);
  float rolloff=smoothstep(.48,1.,radius);
  // The path through the coloured doublet is longest at its crown.
  // The polished bevel returns a thin highlight inside the retaining ring.
  float depth=sqrt(max(0.,1.-min(1.,radius*radius)))/max(.47,facing);
  vec3 transmission=exp(-depth*(vec3(1.)-diffuse)*2.4);
  vec3 reflected=reflect(-eye,normal);
  float strip=smoothstep(.81,.975,dot(reflected,normalize(vec3(-.38,.74,.56))));
  float bevel=1.-smoothstep(.025,.025+max(.025,fwidth(radius)),abs(radius-.91));
  outgoingLight=diffuse*transmission*(.31+.27*facing)*(1.-.69*rolloff)
   +totalEmissiveRadiance*.17+outgoingLight*.095
   +mix(diffuse,vec3(1.),.56)*(.50*strip+.12*bevel+.11*pow(1.-facing,3.));
  #include <opaque_fragment>`);
}

// Every placement shares its geometry, metalwork and cached lens colours.
// Raking reflection from the chevron and the two halves of the focusing
// collar. Use unrotated GLB coordinates, so both lights follow the barrel.
function sightReflection(shader){
 shader.uniforms.sightColor={value:this.userData.sightColor};
 shader.vertexShader='varying vec3 jacketPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  jacketPos=position;
 `);
 shader.fragmentShader='varying vec3 jacketPos; uniform vec3 sightColor;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 p=vec2(abs(jacketPos.x),jacketPos.z+.106);
  vec2 arm=vec2(.195,.234);
  vec2 delta=p-arm*clamp(dot(p,arm)/dot(arm,arm),0.,1.);
  float roof=smoothstep(1.02,1.15,jacketPos.y)/(1.+154.*dot(delta,delta));
  vec2 lens=vec2(length(jacketPos.xy-vec2(0.,.78))-.21,jacketPos.z+.41);
  float spill=1./(1.+130.*dot(lens,lens));
  outgoingLight+=sightColor*(.33*roof+.38*spill);
  #include <opaque_fragment>`);
}

export function createOpticModelLoader(THREE,{baseUrl,portraitUrl,modelUrls={},detailUrls={},portraitUrls={},illumination,onReady,loader=new GLTFLoader()}){
 const catalog=new Map(), precision=new Map(), lenses=new Map();
 const courts=new Map();
 function requestCourt(id,type){
  if(!Object.hasOwn(courtPaint,id)||!loader.loadAsync)return;
  if(!courts.has(id)){
   const pending=new Set();
   courts.set(id,{pending});
   loader.loadAsync(new URL(`../assets/models/workshops/court-${id}.glb`,import.meta.url).href)
    .then(({scene})=>{
     const coat=courtPaint[id];
     scene.traverse(node=>{
      if(!node.isMesh)return;
      node.userData.catalogMesh=true;
      node.receiveShadow=true;
      const mat=node.material;
      if(mat.name!=='Court metal'){polish(mat);return}
      if(polished.has(mat))return;
      polished.add(mat);
      mat.envMapIntensity=.46;
      mat.userData.skyTint=new THREE.Color(coat['Diamond cut edges']);
      mat.userData.sillTint=new THREE.Color(coat['Copper fittings']);
      mat.onBeforeCompile=courtMetal;
      illumination?.apply(mat,{trim:true});
     });
     courts.set(id,{scene});
    }).catch(()=>courts.set(id,{failed:true})).then(()=>{
     for(const name of pending)onReady?.(name);
    });
  }
  const state=courts.get(id);
  state.pending?.add(type);
  return state.scene?.getObjectByName('Court_'+type);
 }
 let detailed=false;
 const portraits=new Map();
 const finishes=new WeakMap();
 const sightCoatings=new WeakMap();
 const seatCoatings=new WeakMap();
 function mountTool(tool,type,color){
  const shell=tool.clone(true);
  if(type==='target')shell.traverse(node=>{
   if(!node.isMesh||node.material.name==='Receiver lock')return;
   if(!seatCoatings.has(node.material))seatCoatings.set(node.material,new Map());
  });
  if(type!=='laser')return shell;
  const mask=color.getHex();
  shell.traverse(node=>{
   if(!node.isMesh||node.material.name==='Emitter sight')return;
   const source=node.material;
   if(!sightCoatings.has(source))sightCoatings.set(source,new Map());
   const coatings=sightCoatings.get(source);
   if(!coatings.has(mask)){
    const mat=source.clone();
    mat.userData.sightColor=color.clone();
    mat.onBeforeCompile=sightReflection;
    coatings.set(mask,mat);
   }
   node.material=coatings.get(mask);
  });
  return shell;
 }
 const fittingFor=createWorkshopFittings(loader,onReady);
 const driveFor=createHousings(THREE,loader,onReady,illumination);
 // Load the small, shared set of mechanical fittings only on this deck.
 // The base optics remain playable if the optional GLB is still in transit.
 let tooling;
 function toolFor(type){
  if(!['laser','target','splitter'].includes(type))return;
  if(tooling===undefined){
   tooling=null;
   loader.load(new URL('../assets/models/scenery/shipyard-tooling.glb',import.meta.url).href,({scene})=>{
    tooling=scene;
    scene.traverse(n=>{
     if(!n.isMesh)return;
     n.userData.catalogMesh=true;
     n.receiveShadow=true;
     n.material.envMapIntensity=.46;
    });
    for(const name of ['laser','target','splitter'])onReady?.(name);
   },undefined,()=>{});
  }
  return tooling?.getObjectByName('Yard_'+type);
 }
 const polished=new WeakSet();
 function polish(mat){
  if(polished.has(mat))return;
  polished.add(mat);
  switch(mat.name){
   case 'Pass R':case 'Pass G':case 'Pass B':case 'Pass W':
    // The dial is read by axis, even from a low camera under a coloured sky.
    mat.color.setHex({'Pass R':0xf31c27,'Pass G':0x18e953,'Pass B':0x235bff,'Pass W':0xe1ecff}[mat.name]);
    mat.emissive.copy(mat.color);
    mat.emissiveIntensity=mat.name==='Pass W'?.22:.56;
    mat.roughness=.32;
    mat.metalness=.10;
    mat.envMapIntensity=.24;
    break;
   case 'Absorber cells':
    // Smoked ceramic under glass. Keep the untreated sectors dark enough
    // to read a blue hit even under the glacial sky.
    mat.roughness=.42;
    mat.envMapIntensity=.20;
    mat.metalness=.08;
    illumination?.apply(mat,{absorber:true});
    break;
   case 'Phase well':
    illumination?.apply(mat,{well:true});
    break;
   case 'Quartz filament':
    illumination?.apply(mat);
    break;
   case 'Diamond cut edges':case 'Copper ferrule':
    mat.onBeforeCompile=machinedEdge;
    illumination?.apply(mat,{trim:true});
    break;
   case 'Signal lens':
    mat.onBeforeCompile=reflectedGlass;
    illumination?.apply(mat,{socket:true});
    break;
   case 'Twin silver':case 'Silvered aperture':case 'Front silver':
    mat.onBeforeCompile=polishedSilver;
    illumination?.apply(mat);
    break;
   case 'Dispersive flint':
    mat.onBeforeCompile=cutFlint;
    illumination?.apply(mat,{prism:true});
    break;
   case 'Splitter crown glass':case 'Optical coating':
    mat.onBeforeCompile=reflectedGlass;
    illumination?.apply(mat);
    break;
  }
 }
 function finish(material,deck){
  const hex=housings[deck]?.[finishNames[material.name]??material.name];
  if(hex===undefined)return material;
  let variants=finishes.get(material);
  if(!variants)finishes.set(material,variants=new Map());
  if(!variants.has(deck)){
   const painted=material.clone();
   painted.color.setHex(hex);
   if(workshopPaint[deck]){
    painted.roughness=Math.max(.29,painted.roughness);
    painted.metalness=Math.min(.59,painted.metalness);
    painted.envMapIntensity=.54;
   }
   if(deck==='drydock'){
    painted.envMapIntensity=.43;
    painted.metalness=Math.min(.56,painted.metalness);
    if(material.name==='Splitter crown glass')painted.opacity=.79;
    else painted.roughness=Math.max(.31,painted.roughness);
   }
   if(deck==='sanctuary'&&material.name!=='Dispersive flint'){
     painted.roughness=Math.max(.33,painted.roughness);
     painted.metalness=Math.min(.57,painted.metalness);
     painted.envMapIntensity=.48;
   }
   // Material.clone drops onBeforeCompile and the program cache key.
   polish(painted);
   if(['Anodized cobalt','Brushed titanium','Satin porcelain'].includes(material.name)){
    painted.userData.skyTint=new THREE.Color(housings[deck]['Diamond cut edges']??0xb1cff1);
    painted.userData.sillTint=new THREE.Color(housings[deck]['Copper fittings']);
    painted.onBeforeCompile=lacquer;
    illumination?.apply(painted,{trim:true});
   }
   variants.set(deck,painted);
  }
  return variants.get(deck);
 }
 function portrait(type,mask,deck){
  const path=portraitPath(type,mask,deck);
  if(!portraits.has(path)){
   const tex=new THREE.TextureLoader().load(path);
   tex.colorSpace=THREE.SRGBColorSpace;
   portraits.set(path,new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  }
  const sprite=new THREE.Sprite(portraits.get(path));
  sprite.userData.catalogMesh=true;sprite.scale.setScalar(1.12);
  return sprite;
 }
 function load(type,deck){
  if(type!=='spectralSwitch'&&!CLASSIC_TYPE_NAMES.includes(type))return;
  // Tray-only parts would otherwise start a second GLB request during
  // shader preparation, sometimes completing just as the first move lands.
  if(modelUrls[type]&&!Object.hasOwn(courtPaint,deck)){
   driveFor(type,deck,housings[deck],true);
   if(deck==='drydock')toolFor(type);
   else fittingFor(deck,type);
  }
  if(Object.hasOwn(courtPaint,deck)&&loader.loadAsync){
   const part=requestCourt(deck,type);
   if(complete.has(type)&&(part||courts.get(deck).pending))return;
  }
  const high=detailUrls[type];
  if(detailed&&high)loadInto(precision,type,high);
  if(!detailed||!high)loadInto(catalog,type,modelUrls[type]??baseUrl+type+'.glb');
 }
 function loadInto(cache,type,url){
  if(cache.has(type))return;
  cache.set(type,null);
  loader.load(url,({scene})=>{
   scene.traverse(node=>{
    if(!node.isMesh)return;
    node.receiveShadow=true;
    node.userData.catalogMesh=true;
    polish(node.material);
    // Composite the polished glass over the filaments crossing its volume.
    // The optical contact is sampled from the same RGB paths as the lasers.
    if(node.material.name==='Dispersive flint'){
     node.renderOrder=10;
    }
    if(node.material.name==='Splitter crown glass')node.renderOrder=10;
    if(modelUrls[type]&&node.geometry.getAttribute('uv')&&['Brushed titanium','Anodized cobalt','Diamond cut edges'].includes(node.material.name)&&!node.material.normalMap)
     applyOpticFinish(THREE,node.material,node.material.name==='Diamond cut edges'?'polished':'brushed');
   });
   cache.set(type,scene);onReady?.(type);
  },undefined,()=>{
   if(cache===precision)loadInto(catalog,type,modelUrls[type]??baseUrl+type+'.glb');
  });
 }
 function tint(model,color,energized,type,incident=0){
  const leak=type==='target'&&!energized&&color.getHex()===0?incident:0;
  const isSignal=type==='laser'||type==='target'||Boolean(modelUrls[type]&&type==='filter');
  const intensity=type==='target'&&!energized?.43:1;
  model.traverse(node=>{
   if(!node.isMesh)return;
   const seats=type==='target'&&seatCoatings.get(node.material);
   if(seats){
    const key=color.getHex()+(energized?0x1000000:0);
    if(!seats.has(key)){
     const mat=node.material.clone();
     mat.userData.seatReturn=color.clone().multiplyScalar(energized?1.32:.29);
     mat.onBeforeCompile=seatReflection;
     seats.set(key,mat);
     seatCoatings.set(mat,seats);
    }
    node.material=seats.get(key);
    return;
   }
   const role=node.material.name;
   // The lower split windows sample the beam at this receiver. The cut
   // above always represents its requirement. Only the upper lock and
   // star confirm a match. Share the eight readings across all decks.
   if(role==='Incident meter'){
    const key='meter:'+incident;
    if(!lenses.has(key)){
     lenses.set(key,new THREE.MeshBasicMaterial({name:role,side:node.material.side,
      color:incident?COLORS[incident]:0x0b1622,toneMapped:false}));
    }
    node.material=lenses.get(key);
    return;
   }
   if(!['glow','Emitter sight','Filter doublet','Filter index glass','Resonance crystal','Receiver lock'].includes(role))return;
   const finish=node.userData.crystalFinish;
   const key=role+':'+(role==='Resonance crystal'?leak:0)+':'+color.getHex()+':'+energized+':'+(isSignal?type:'optic')+(finish?':'+finish:'');
   if(!lenses.has(key)){
    const mat=isSignal&&role==='glow'
     ?new THREE.MeshBasicMaterial({name:'glow',side:node.material.side,toneMapped:false})
     :node.material.clone();
    mat.color.copy(color).multiplyScalar(intensity);
    if(mat.emissive){
     mat.emissive.copy(color);
     mat.emissiveIntensity=energized?1.55:.64;
    }
    if(role==='Emitter sight'){
     mat.color.multiplyScalar(.16);
     mat.emissiveIntensity=1.5;
     mat.envMapIntensity=.15;
    }else if(role==='Resonance crystal'){
     mat.userData.powered=energized;
     mat.userData.stray=new THREE.Color(COLORS[leak]);
     mat.color.copy(color);
     mat.emissiveIntensity=energized?1.18:.035;
     mat.envMapIntensity=.78;
     mat.onBeforeCompile=({sanctuary:sanctuaryCrystal,drydock:yardCrystal,faceted:facetedCrystal})[finish]??cutCrystal;
    }else if(role==='Filter doublet'){
     mat.onBeforeCompile=coatedFilter;
     mat.emissiveIntensity=.28;
     illumination?.apply(mat);
    }else if(role==='Filter index glass'){
     // The grip identifies the loaded filter even when its lens is edge-on.
     // It keeps that colour while another wavelength hits the working glass.
     mat.color.multiplyScalar(.66);
     mat.emissiveIntensity=.16;
    }else if(role==='Receiver lock'){
     mat.color.setHex(energized?0x8eabc2:0x091426);
     if(energized)mat.emissive.copy(color).lerp(new THREE.Color(0xffffff),.085);
     else mat.emissive.setHex(0);
     mat.emissiveIntensity=energized?1.52:0;
    }
    lenses.set(key,mat);
   }
   node.material=lenses.get(key);
  });
 }
 function cloneOptic(type,color,{energized=false,deck,incident=0}={}){
  const assembly=requestCourt(deck,type);
  const local=Object.hasOwn(courtPaint,deck);
  const drive=!local&&modelUrls[type]&&driveFor(type,deck,housings[deck]);
  const tool=!local&&!drive&&modelUrls[type]&&(deck==='drydock'?toolFor(type):fittingFor(deck,type));
  // One shared cut in the same file as the collet. Substitute only the
  // crystal mesh, retaining the stock depth, hit testing and signal material.
  const cut=type==='target'&&tool?.parent?.getObjectByName('Jewel');
  const detail=detailed&&precision.get(type);
  const full=assembly&&complete.has(type);
  const model=(full?assembly:detail||catalog.get(type))?.clone(true);
  if(model){
   model.userData.precision=full?detailed:Boolean(detail);
   if(assembly)model.userData.court=deck;
   if(deck&&type!=='wall')model.scale.set(modelUrls[type]?1.05:1.16,1,modelUrls[type]?1.05:1.16);
   model.traverse(node=>{
    if(!node.isMesh)return;
    if(node.material.name==='Resonance crystal'){
     if(cut?.isMesh)node.geometry=cut.geometry;
     if(deck==='sanctuary'||deck==='drydock')node.userData.crystalFinish=deck;
     else if(local||workshopPaint[deck])node.userData.crystalFinish='faceted';
    }
    node.material=finish(node.material,deck);
   });
   if(assembly&&!full)model.add(assembly.clone(true));
   else if(drive)model.add(drive);
   else if(tool)model.add(mountTool(tool,type,color));
   tint(model,color,energized,type,incident);
  }
  return model;
 }
 function instanceWalls(walls,position,deck){
  if(!walls.length)return null;
  const scene=requestCourt(deck,'wall')??catalog.get('wall');
  if(!scene)return null;
  scene.updateMatrixWorld(true);
  const group=new THREE.Group(),translation=new THREE.Matrix4();
  scene.traverse(node=>{
   if(!node.isMesh)return;
   const batch=new THREE.InstancedMesh(node.geometry,finish(node.material,deck),walls.length);
   for(const [index,wall] of walls.entries()){
    translation.makeTranslation(...position(wall).toArray()).multiply(node.matrixWorld);
    batch.setMatrixAt(index,translation);
   }
   batch.computeBoundingSphere();batch.userData.catalogMesh=true;
   batch.userData.instances=walls;group.add(batch);
  });
  return group;
 }
 function portraitPath(type,mask,deck){
  const regional=deck+'-'+(type==='filter'?type+'-'+mask:type);
  if(portraitUrls[regional])return portraitUrls[regional];
  if(type==='filter'&&portraitUrls['filter-'+mask])return portraitUrls['filter-'+mask];
  return portraitUrls[type]??portraitUrl+type+'.png';
 }
 return {load,portrait,portraitPath,cloneOptic,tint,instanceWalls,
  setPrecision(enabled){detailed=Boolean(enabled)}};
}
