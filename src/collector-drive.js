// Blender exports the moving parts in UV1. x selects the mechanism, y is
// the signed hinge coordinate, phase or mounting angle of this particular
// piece. All dimensions below are in metres in the unrotated intake frame.
export const collectorDrive=`
 attribute vec2 coupling;
 uniform vec4 links[8];
 uniform float linkTime,station;

 void pivot(inout vec2 p,inout vec2 n,vec2 origin,float angle){
  float c=cos(angle),s=sin(angle);
  mat2 r=mat2(c,s,-s,c);
  p=origin+r*(p-origin);
  n=r*n;
 }

 float runBay(inout vec3 p,inout vec3 n){
  int mechanism=int(coupling.x+.5);
  if(mechanism==0||linkTime<0.)return 0.;
  // The centres are outside the rim at two fixed stations on each face.
  vec2 mount=instanceMatrix[3].xz;
  vec2 side=abs(mount.x)>abs(mount.y)?mount.yx:mount;
  int row=(abs(mount.x)>abs(mount.y)?4:0)+(side.y>0.?2:0)+(side.x>0.?1:0);
  vec4 signal=links[row];
  if(dot(signal.rgb,signal.rgb)<.001)return 0.;
  float phase=coupling.y;
  float travel=abs(station-signal.w)+1.08;
  float pressure=railWave(linkTime,travel);
  float cycle=linkTime*1.67-.54*travel;
  // Rotate normals and positions together. The foot, retaining rings
  // and cabling remain fixed even at maximum stroke.
  if(mechanism==1){
   pivot(p.xz,n.xz,vec2(0.,-1.082),.39*linkTime+.4*pressure);
  }else if(mechanism==2){
   pivot(p.yz,n.yz,vec2(1.25,-1.09),.12*sin(cycle)+.19*pressure);
  }else if(mechanism==3){
   p.y+=.018*(1.+cos(cycle+phase*3.))+.046*pressure;
  }else if(mechanism==4){
   pivot(p.yz,n.yz,vec2(1.51,-phase+.09),.14+.09*sin(cycle-3.*phase)+.39*pressure);
  }else if(mechanism==5){
   // Fold a bank of solar leaves about the tangent at each stem.
   vec2 axis=vec2(cos(phase),-sin(phase));
   vec2 origin=vec2(0.,-.58)+axis*.12;
   vec2 stem=vec2(dot(p.xz-origin,axis),p.y);
   vec2 slope=vec2(dot(n.xz,axis),n.y);
   vec2 before=vec2(stem.x,slope.x);
   pivot(stem,slope,vec2(0.,1.51),.056+.05*sin(cycle+phase)+.15*pressure);
   p.xz+=axis*(stem.x-before.x);
   n.xz+=axis*(slope.x-before.y);
   p.y=stem.y;
   n.y=slope.y;
  }else if(mechanism==6){
   // Only the light moves through the fixed row of facets.
   float glint=max(0.,cos(cycle-phase*2.7));
   return .92*glint*glint*smoothstep(1.46,1.71,p.y);
  }else if(mechanism==7){
   pivot(p.xz,n.xz,vec2(phase,-1.09),sign(phase)*(.44+.28*sin(cycle)+.56*pressure));
  }else if(mechanism==8){
   pivot(p.xz,n.xz,vec2(0.,-1.073),.44*sin(.66*cycle)+.33*pressure);
  }
  return 0.;
 }
`;
