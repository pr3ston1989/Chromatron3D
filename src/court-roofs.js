// In world metres. Derive rows from the slope so ridgelines follow each
// roof, including curved eaves, instead of sliding when the camera orbits.
// Filtering is analytic. At a distance each roof resolves to its base finish.
const profiles={
 japan:[.43,.58,.35,.42,.0],
 greece:[.51,.72,.26,.4,.06],
 rome:[.42,.64,.34,.55,.09],
 nordic:[.44,.58,.43,.13,.5],
 cyber:[1.36,3.8,.18,.52,0],
 steam:[.85,2.4,.28,.48,.03],
 springs:[.72,.79,.25,.25,.5],
 ink:[1.48,1.55,.44,.47,.12]
};
export const roofCut=region=>profiles[region];

export const roofing=`
 {
  vec3 plane=cross(dFdx(shore),dFdy(shore));
  plane/=max(.000001,length(plane));
  vec3 up=plane.y<0.?-plane:plane;
  float gradient=length(up.xz);
  vec2 eave=gradient<.08?vec2(1.,0.):vec2(up.z,-up.x)/gradient;
  vec3 fall=vec3(-eave.y*up.y,-gradient,eave.x*up.y);
  vec2 tile=vec2(dot(eave,shore.xz),dot(fall,shore))/roofPitch;
  vec2 aa=clamp(fwidth(tile),.001,1.);
  tile.x+=mod(floor(tile.y),2.)*roofProfile.z;
  vec2 local=fract(tile);
  vec2 dist=min(local,1.-local);
  vec2 visible=1.-smoothstep(vec2(.12),vec2(.46),aa);
  float curve=cos(6.283185*local.x);
  float joinLine=1.-smoothstep(.0,.046+.65*aa.x,dist.x);
  float roll=.58*curve+.23*sin(6.283185*local.x)+.26;
  float row=1.-smoothstep(.012,.077+.74*aa.y,dist.y);
  float exposed=smoothstep(.04,.15,local.y)*(1.-smoothstep(.15,.24+aa.y,local.y));
  float shingle=fract(sin(dot(mod(floor(tile),64.),vec2(78.4,29.3)))*156.21)-.5;
  float reliefX=visible.x*(roofProfile.y*.58*roll-.32*joinLine);
  float reliefY=visible.y*roofProfile.x*(.52*exposed-1.42*row);
  float strength=smoothstep(.06,.38,up.y);
  diffuseColor.rgb*=1.+strength*(reliefX+reliefY+.23*shingle*visible.x*visible.y);
 }`;
