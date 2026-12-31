// Silhouettes are shaded in the existing shoreline particle batch. All
// movement uses the scene clock. No per-particle tasks or extra lights.
const shapes={
 japan:`
  float notch=.18*exp(-19.*p.x*p.x);
  float petal=length(vec2(p.x*1.12,p.y+notch));
  alpha=1.-smoothstep(.68,.87,petal);
  hue*=vec3(1.48,1.18,1.36)*(.86+.38*p.y);
 `,
 nordic:`
  float star=.48+.20*cos(6.*atan(p.y,p.x));
  alpha=.34*glow+.76*(1.-smoothstep(star-.09,star+.18,r));
  hue*=1.53;
 `,
 greece:`
  float blade=abs(p.x)*1.6+p.y*p.y;
  alpha=1.-smoothstep(.74,1.,blade);
  hue*=mix(vec3(.48,.69,.36),vec3(1.22,1.13,.77),shine);
 `,
 rome:`
  alpha=glow*(.4+.6*shine)+.58*(1.-smoothstep(.14,.28,r));
  hue=vec3(.59,1.23,1.62)*(.72+shine);
 `,
 cyber:`
  float bar=(1.-smoothstep(.27,.8,abs(p.x)))*(1.-smoothstep(.57,.98,abs(p.y)));
  alpha=bar*(.28+.67*abs(p.y));
  hue=mix(vec3(.04,1.38,1.94),vec3(1.35,.052,.78),step(.79,tone));
 `,
 steam:`
  alpha=.35*glow+.65*(1.-smoothstep(.12,.43,r));
  hue=vec3(2.15,.47+.51*shine,.074)*(1.+shine);
 `,
 springs:`
  float star=.25+.52*pow(abs(cos(2.*atan(p.y,p.x))),4.);
  alpha=.37*glow+.81*(1.-smoothstep(star-.08,star+.12,r));
  hue=1.57+.89*cos(vec3(.0,2.1,4.2)+6.28*tone);
 `,
 ink:`
  float kite=abs(p.y)+abs(p.x-.23*p.y)*2.;
  alpha=1.-smoothstep(.76,1.,kite);
  hue=mix(vec3(.07,.67,1.36),vec3(1.62,.76,.08),step(.46,tone));
 `
};
export function courtDrift(region){
 const falling=region==='cyber'||region==='ink';
 return {
  vertex:`
   float pulse=seed.y*14.1+seconds*(.75+.42*seed.x);
   float swing=sin(pulse);
   tone=seed.y;
   shine=.5+.5*cos(pulse*1.67);
   ${region==='rome'?`
    positionLocal.y=origin.y+travel.y*age*(1.-.56*age);
    positionLocal.xz+=vec2(.65*swing,.73*cos(pulse*.87))*age;
   `:falling?'':`
    positionLocal.xz+=vec2(.68*swing,.53*cos(pulse*.71));
    positionLocal.y+=.21*swing;
    float spin=.95*swing+.68*sin(pulse*.72);
    along=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*along;
    extent.x*=.42+.86*shine;
   `}
   extent*=1.34;
  `,
  fragment:`
   vec2 p=point;
   float r=length(p);
   float alpha=glow;
   vec3 hue=tint;
   ${shapes[region]}
   gl_FragColor=vec4(hue,min(1.,alpha)*life*opacity);
  `
 };
}
