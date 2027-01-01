// Blender exports the moving parts in UV1. x selects the mechanism, y is
// the signed hinge coordinate, phase or mounting angle of this particular
// piece. All dimensions below are in metres in the unrotated intake frame.
export const collectorDrive=`
 attribute vec2 coupling;
 uniform vec4 links[8];
 uniform vec2 strokes[8];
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
  float load=strokes[row].x;
  float drift=float(row)*2.39996;
  float phase=coupling.y;
  float travel=abs(station-signal.w)+1.08;
  float pressure=railWave(linkTime,travel)*load;
  float cycle=linkTime*(1.12+.05*float(row))+drift;
  float stroke=.48+.52*load;
  // Rotate normals and positions together. The foot, retaining rings
  // and cabling remain fixed even at maximum stroke.
  if(mechanism==1){
   pivot(p.xz,n.xz,vec2(0.,-1.082),drift+strokes[row].y+.09*pressure);
  }else if(mechanism==2){
   pivot(p.yz,n.yz,vec2(1.25,-1.09),.29*stroke*sin(cycle)+.14*pressure);
  }else if(mechanism==3){
   p.y+=.018*stroke*(1.+cos(cycle+phase*3.))+.046*pressure;
  }else if(mechanism==4){
   pivot(p.yz,n.yz,vec2(1.51,-phase+.09),.17+.16*stroke*sin(cycle-5.*phase)+.29*pressure);
  }else if(mechanism==5){
   // Fold a bank of solar leaves about the tangent at each stem.
   vec2 axis=vec2(cos(phase),-sin(phase));
   vec2 origin=vec2(0.,-.58)+axis*.12;
   vec2 stem=vec2(dot(p.xz-origin,axis),p.y);
   vec2 slope=vec2(dot(n.xz,axis),n.y);
   vec2 before=vec2(stem.x,slope.x);
   pivot(stem,slope,vec2(0.,1.51),.066+.093*stroke*sin(cycle+phase)+.108*pressure);
   p.xz+=axis*(stem.x-before.x);
   n.xz+=axis*(slope.x-before.y);
   p.y=stem.y;
   n.y=slope.y;
  }else if(mechanism==6){
   // Only the light moves through the fixed row of facets.
   float glint=max(0.,cos(cycle-phase*2.7));
   return (.32+.60*load)*glint*glint*smoothstep(1.46,1.71,p.y);
  }else if(mechanism==7){
   pivot(p.xz,n.xz,vec2(phase,-1.09),sign(phase)*(.44+.59*stroke*sin(cycle+phase)+.56*pressure));
  }else if(mechanism==8){
   pivot(p.xz,n.xz,vec2(0.,-1.073),.79*stroke*sin(.73*cycle)+.48*pressure);
  }else if(mechanism==9){
   // The vermilion fan folds toward the middle, leaving its pin in place.
   float fold=(.067+.053*sin(cycle))*(1.-.75*load);
   pivot(p.xz,n.xz,vec2(0.,-.50),phase*fold);
   p.y+=.014*abs(phase)*fold;
  }
  return 0.;
 }
`;
