// The second UV layer stores a real pivot in the local XY plane of the
// exported wall. A zero height marks fixed vertices. One clock drives all
// four sides, with no scene nodes or per-frame CPU uploads for these joints.
const movements={
 greece:{Inlay:'tide*.18'},
 rome:{Inlay:'swing',Radiant:'swing'},
 springs:{Housing:'tide*.43+.14*sin(tide*1.27+uv1.x)'},
 steam:{Radiant:'.42*sin(1.38*tide+uv1.x)+.051*sin(4.81*tide+uv1.x)'}
};

export function turnDial(shader,region,finish){
 const motion=movements[region]?.[finish];
 if(!motion)return;
 shader.vertexShader=`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
 `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
  #include <beginnormal_vertex>
  float swing=.107*sin(tide*1.51+uv1.x*.58)+.028*sin(tide*2.35);
  float angle=uv1.y>.01?${motion}:0.;
  mat2 axle=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  objectNormal.xy=axle*objectNormal.xy;
 `).replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.xy=uv1+axle*(transformed.xy-uv1);
 `);
}

const rhythm={
 japan:`
  float paper=sin(along*1.3-.76*tide+sin(shore.y*3.58+tide*.66));
  float shade=smoothstep(.15,.83,paper+.23*cos(4.1*along+tide*.9));
  totalEmissiveRadiance*=vec3(1.,.87,.69)*(.88-.41*shade);
 `,
 greece:'totalEmissiveRadiance*=.56+.31*breath;',
 rome:'totalEmissiveRadiance*=.85+.08*cos(4.3*tide+along)+.07*sin(8.7*tide+shore.y);',
 nordic:`
  float frost=sin(along*.71-.64*tide+.61*sin(.52*tide));
  totalEmissiveRadiance*=mix(vec3(.21,.41,.69),vec3(.39,1.08,.93),smoothstep(.0,.93,frost));
 `,
 cyber:`
  float train=fract(along*.053-tide*.113);
  float sweep=1.-smoothstep(.0,.17,abs(train-.47));
  totalEmissiveRadiance*=.29+.88*sweep+.18*breath;
 `,
 steam:'totalEmissiveRadiance*=.78+.18*breath;',
 springs:'totalEmissiveRadiance*=.47+.63*breath*breath;',
 ink:`
  float pulse=.5+.5*sin(2.87*tide+along*.74-shore.y*3.1);
  totalEmissiveRadiance*=.23+.82*smoothstep(.39,.87,pulse);
 `
};

export function sillGlow(region){
 return `
  float along=abs(shore.x)>abs(shore.z)?shore.z:shore.x;
  float breath=.5+.5*sin(tide*1.52+along*1.056);
  ${rhythm[region]}
 `;
}
