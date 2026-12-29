import {reflectedLimb} from './orbital-rocks.js';
import {galleryBounce,galleryLamp} from './gallery-light.js';

// All distances are in metres in the station frame. These additions share
// Three's lit pass, shadow map, normal maps and final tone mapping.
export function finishSatinDeck(material){
 material.color.setHex(0x93a4c1);
 material.roughness=.54;
 material.onBeforeCompile=shader=>{
  // applyPanelSurface supplies panelXZ and the brushed alloy sample.
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 joint=abs(fract(panelXZ/1.30)-.5)*1.30;
   vec2 pixels=joint/max(fwidth(panelXZ),vec2(.0001));
   float line=min(pixels.x,pixels.y);
   float edge=max(abs(panelXZ.x),abs(panelXZ.y));
   float occlusion=smoothstep(8.64,9.78,edge);
   float falloff=smoothstep(3.,13.3,length(panelXZ));
   diffuseColor.rgb*=1.-.16*occlusion-.17*falloff;
   diffuseColor.rgb*=mix(.28,1.,smoothstep(.10,1.08,line));
   diffuseColor.rgb+=vec3(.039,.052,.072)*(1.-smoothstep(.15,.83,abs(line-1.30)));
   // A broad reflection from the planet across the satin surface. Keep
   // the centre neutral for red, green and blue beam comparisons.
   float offset=panelXZ.y+.29*panelXZ.x+6.6;
   float glancing=exp(-.060*offset*offset);
   float dawn=exp(-.047*dot(panelXZ+vec2(4.,8.),panelXZ+vec2(4.,8.)));
   diffuseColor.rgb+=vec3(.015,.037,.081)*glancing+vec3(.166,.076,.034)*dawn;
  `);
 };
}

const surfaces=`
 vec3 n=normal*mat3(viewMatrix);
 vec3 toEye=normalize(vViewPosition)*mat3(viewMatrix);
 vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
 vec3 reflection=reflect(-toEye,n);
 float edge=1.-clamp(dot(n,toEye),0.,1.);
 float skyLight=smoothstep(-.4,.91,dot(n,vec3(-.18,.54,-.82)));
 float rim=pow(edge,3.);
 float planet=dot(reflection,vec3(-.089,-.654,-.751));
 float horizon=1.-smoothstep(.01,.08+.18*roughnessFactor,abs(planet-.883));
 vec3 bounce=vec3(.098,.30,.62)*(horizon+.28*smoothstep(.72,.93,planet));
 vec3 sunrise=vec3(.56,.245,.096)*pow(max(0.,dot(reflection,normalize(vec3(.27,-.36,-.89)))),12.);
 outgoingLight*=mix(vec3(.64,.74,.92),vec3(1.05,1.02,1.0),skyLight);
 outgoingLight+=(bounce+sunrise)*(.13+.64*rim)*metalnessFactor;
 outgoingLight+=reflectedLimb(reflection,vec3(-.12,-.88,-1.01),vec3(.27,-.36,-.89),roughnessFactor)
                *(.23+.62*metalnessFactor)*(.44+.74*rim);
 outgoingLight+=vec3(.074,.16,.32)*rim*(.28+skyLight);
 // A soft warm key catches the bevels facing the sun, leaving the
 // underside in blue reflected light.
 float incidence=max(0.,dot(n,normalize(vec3(.27,-.36,-.89))));
 outgoingLight+=vec3(.32,.147,.059)*incidence*incidence*(.16+rim);
 outgoingLight=dockShade(outgoingLight,totalEmissiveRadiance,p,n,vec2(-1.125,-.75));
`;

const accents={
 reflector:`
  // The moving dish samples a broad limb and a much narrower solar glint.
  float lobe=dot(reflection,normalize(vec3(.29,.57,-.82)));
  float band=exp(-11.*abs(reflection.y-.27*reflection.x-.23));
  outgoingLight*=vec3(.69,.81,.94);
  outgoingLight+=vec3(.085,.29,.46)*band+vec3(.84,.47,.21)*pow(max(0.,lobe),34.);
 `,
 hull:`
  // Light leaking from five 1.06 m navigation windows on each fascia.
  float u=min(abs(p.x),abs(p.z));
  float dx=max(0.,abs(mod(u+1.80,3.60)-1.80)-.47);
  vec2 opening=vec2(dx,p.y+.456);
  float glow=exp(-dot(opening,opening)*16.)*smoothstep(9.42,10.06,max(abs(p.x),abs(p.z)));
  outgoingLight+=vec3(.55,.17,.035)*glow;
 `,
 pier:`
  outgoingLight+=.32*galleryBounce(p,n,${galleryLamp('observatory')});
  // Cool spill from the underside of the radiator, confined to its annulus.
  float recess=smoothstep(3.8,7.6,-p.y);
  vec2 vent=vec2(length(p.xz)-12.46,p.y+6.11);
  outgoingLight*=mix(vec3(1.),vec3(.55,.65,.79),recess);
  outgoingLight+=vec3(.006,.077,.139)*exp(-1.22*dot(vent,vent));
  // The tender pivot is in the dock's local frame, 6.80 below the grid.
  // Contact follows departure and vanishes before the patrol begins.
  float lift=clamp((tender.y-3.95)/1.12,0.,1.);
  vec2 delta=p.xz-tender.xz-vec2(.24,.16);
  vec2 local=mat2(.982,-.191,.191,.982)*delta;
  float hull=length(local/vec2(1.24,2.81));
  float wings=length((local+vec2(0.,1.16))/vec2(2.15,1.32));
  float contact=1.-smoothstep(.32,1.10,min(hull,wings));
  outgoingLight*=1.-.78*contact*(1.-lift)*(1.-smoothstep(.04,.18,abs(p.y+3.79)));
  // Reflected engine wash on the launch pad. The engine axes are 2.42 m
  // apart. The maxima follow the two feet of the pilot's lifting pods.
  vec2 foot=local+vec2(.266,.111);
  vec2 jet=vec2(abs(foot.x)-1.21,foot.y+1.23);
  float ignition=4.*lift*(1.-lift)*smoothstep(.65,.94,n.y);
  outgoingLight+=vec3(.058,.54,.93)*ignition*exp(-dot(jet,jet)*2.1-9.*abs(p.y+3.79));
 `,
 glass:`
  float polar=reflection.y-.32*reflection.x+.14*reflection.z;
  float glaze=smoothstep(-.44,.68,polar);
  outgoingLight=outgoingLight*.71+mix(vec3(.006,.021,.051),vec3(.031,.172,.31),glaze);
  outgoingLight+=vec3(.05,.29,.45)*(.17+rim)*skyLight;
  outgoingLight+=vec3(.25,.55,.72)*exp(-abs(polar-.32)*15.);
  outgoingLight+=vec3(.57,.33,.15)*exp(-abs(polar-.54)*30.)*glaze;
 `,
 gate:`
  // The cut-out guide lamps are inset at radius 3.52 in the Blender arch.
  vec2 arc=gatePoint.xy-vec2(0.,2.06);
  float band=abs(length(arc)-3.52);
  float side=abs(arc.x);
  float lamps=1.-smoothstep(1.19,1.52,side)+smoothstep(2.85,3.14,side);
  float spill=lamps*smoothstep(.72,1.27,arc.y)*smoothstep(.42,.64,gatePoint.z);
  outgoingLight+=vec3(.49,.164,.035)*spill*exp(-band*8.);
 `,
 relay:`
  float air=smoothstep(14.,32.,length(p.xz));
  float away=smoothstep(40.,73.,length(vViewPosition));
  outgoingLight=mix(outgoingLight,vec3(.035,.084,.193),(.12+.46*away)*air);
 `,
 wafer:`
  // Foreshortened silicon should keep its indigo tint at specular angles.
  float coating=smoothstep(-.85,.88,reflection.x);
  vec3 indigo=mix(vec3(.031,.057,.16),vec3(.098,.17,.32),coating);
  outgoingLight=indigo*(.46+.47*skyLight)+min(outgoingLight,vec3(.9))*.26+bounce*.24;
 `,
 belt:`
  float distanceFade=smoothstep(58.,91.,length(vViewPosition));
  float sunward=max(0.,dot(n,normalize(vec3(-.90,.38,.03))));
  float cleft=sin(5.*p.y+2.2*p.x+.8*sin(2.4*p.z));
  outgoingLight=outgoingLight*(.49+.15*cleft)+vec3(.38,.24,.17)*pow(sunward,4.);
  outgoingLight+=vec3(.049,.113,.223)*rim*(1.-distanceFade);
  outgoingLight=mix(outgoingLight,vec3(.025,.056,.123),.035+.49*distanceFade);
 `
};

function lightSurface(material,role,tender){
 material.customProgramCacheKey=()=> 'kepler-'+role;
 material.onBeforeCompile=shader=>{
  if(role==='pier'){
   shader.uniforms.tender={value:tender};
   shader.fragmentShader='uniform vec3 tender;\n'+shader.fragmentShader;
  }
  if(role==='gate'){
   shader.vertexShader='varying vec3 gatePoint;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n gatePoint=position;');
   shader.fragmentShader='varying vec3 gatePoint;\n'+shader.fragmentShader;
  }
  shader.fragmentShader=reflectedLimb+(role==='pier'?galleryBounce:'')+shader.fragmentShader.replace('#include <opaque_fragment>',
   surfaces+(accents[role]??'')+'\n#include <opaque_fragment>');
 };
}

export function finishObservatory({deck,dock,gate,station,beltGroup,dish}){
 const tender=dock.getObjectByName('Survey_tender').position;
 const seen=new Set();
 for(const [assembly,group] of [[deck,'hull'],[dock,'pier'],[gate,'gate'],[station,'relay'],
  [beltGroup,'belt'],[dish,'metal']]){
  assembly.traverse(node=>{
   const m=node.material;
   if(!node.isMesh||seen.has(m)||m.name==='Satin deck')return;
   seen.add(m);
   if(/navigation glass|guide lamps|Amber guides/.test(m.name)){
    m.emissiveIntensity*=1.24;
    return;
   }
   if(/^(Reflector enamel|Reflector facets|Dish polariser|Dish rhodium)$/.test(m.name)){
    lightSurface(m,'reflector');
   }else if(/silicon|photovoltaic/.test(m.name)){
    m.roughness=.39;
    m.metalness=.42;
    if(m.isMeshPhysicalMaterial)m.clearcoat=.20;
    lightSurface(m,'wafer');
   }else if(/canopy|glazing|sapphire/.test(m.name)){
    lightSurface(m,'glass');
   }else lightSurface(m,group,tender);
  });
 }
}
