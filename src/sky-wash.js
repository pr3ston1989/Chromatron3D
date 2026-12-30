// Analytic light projected in metres onto the scenery. Compile just the
// current world's pattern. The clock comes from the existing motion owner.
// A positive value opens the key, a negative value shades the surface.
const skies={
 observatory:['.26,.59,1.',`
  // A cool planetary limb separated by the shadows of the docking booms.
  float limb=abs(q.y+.034*q.x*q.x-4.1);
  float ribs=smoothstep(.23,.74,abs(sin(.41*q.x+.15*q.y)));
  float light=exp(-.10*limb*limb)*(.35+.65*ribs)-.42*(1.-ribs);`],
 shipyard:['1.,.51,.19',`
  // Warm work lights pass through a moving gantry in alternating banks.
  float bays=smoothstep(.09,.55,abs(sin(q.x*.64-.23*q.y)));
  float lamp=cos(.29*q.x+.36*q.y-.36*t);
  float light=bays*smoothstep(.2,.94,lamp)-.57*(1.-bays);`],
 heliostat:['1.,.78,.37',`
  // Dappled sunlight. A broad canopy shelters the small gaps between leaves.
  vec2 w=q+vec2(.31*sin(q.y*.91+.39*t),.17*sin(q.x*1.65+.43*t));
  float shade=.52*sin(w.x*1.26+w.y*.59)+.38*cos(w.y*1.33-w.x*.38);
  float leaves=.41*sin(w.x*3.23+w.y*3.51)*cos(3.21*w.y-.45*t);
  float light=1.38*smoothstep(-.07,.77,shade+leaves)-.51;`],
 grotto:['.35,.67,1.',`
  // Two families of reflected facets meet in angular splinters of light.
  float a=abs(fract(.18*q.x-.29*q.y+.025*sin(.53*t))-.5);
  float b=abs(fract(.32*q.x+.17*q.y)-.5);
  float wedge=smoothstep(-.055,.15,b-.77*a);
  float light=wedge*(.44+.78*exp(-19.*abs(a-.13)))-.33;`],
 frost:['.49,.86,1.',`
  // Cold light spreading through stratified ice and drifting spindrift.
  float bank=q.y+.37*q.x+.33*sin(.67*q.x)+.52*cos(.43*q.x+.27*t);
  float snow=.5+.5*cos(.38*bank+.23*t);
  float vein=abs(sin(1.59*bank-.13*t));
  float light=snow*(.72+.59*exp(-4.4*vein))-.42;`],
 forge:['1.,.28,.046',`
  // Heat reflected from the lower chambers, with a slow, uneven draft.
  float hot=.48*sin(.78*q.y+.82*t+1.16*sin(q.x*.57))+.34*cos(q.x*1.04-.45*t);
  float light=smoothstep(-.28,.64,hot)*(.62+.76*smoothstep(-3.,14.,-p.y))-.36;`],
 abyss:['.066,.95,.94',`
  // Refraction from crossing waves. Keep a broad penumbra so the
  // caustics cannot be mistaken for straight laser segments.
  vec2 w=q*.89+.66*sin(q.yx*1.12+vec2(.52,-.41)*t);
  float a=cos(1.6*w.x+.58*t)+sin(1.42*w.y-.43*t);
  float b=cos(w.x*1.07+w.y*1.61-.49*t)+sin(w.y*1.1-w.x*.74+.68*t);
  float light=.89*exp(-5.3*a*a)+.68*exp(-6.7*b*b)-.47;`],
 sanctuary:['1.,.57,.37',`
  // Concentric pools of light broken by the ribs of the lens colonnade.
  float r=length(q);
  float arc=abs(sin(.93*r+.31*sin(.32*t)));
  float ribs=smoothstep(.1,.48,abs(cos(.77*q.x-.41*q.y)));
  float light=ribs*(.46+.76*exp(-4.*arc*arc))-.37;`]
};

export function washFor(world){
 const [tint,form]=skies[world]??skies.observatory;
 return `
 vec3 skyWash(vec3 rgb,vec3 p,float t,float gain){
  vec2 q=p.xz+vec2(.38,-.46)*p.y;
  ${form}
  vec3 colour=vec3(${tint});
  float luma=dot(rgb,vec3(.21,.72,.07));
  float room=1./(1.+2.6*luma);
  vec3 spill=colour*(.055+.42*min(luma,.52))*max(0.,light);
  return rgb+gain*room*(spill+rgb*.35*min(light,0.));
 }
 `;
}

const ground=Object.keys(skies).slice(2);
export const washIndex=world=>ground.indexOf(world)+1;
export const terrainWash=ground.map(id=>
 `#if CONTACT_WASH == ${washIndex(id)}\n${washFor(id)}\n#endif\n`).join('');
