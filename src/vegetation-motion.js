// Flex is measured on the undeformed plant. Use the same world-space
// displacement on either side of a material seam, regardless of mesh yaw.
function profile(name){
 if(/^Laminaria /.test(name))return ['uv.x*uv.x',.55,true];
 if(/^Eelgrass /.test(name))return ['smoothstep(.35,2.96,position.y)',.46,true];
 if(/^Kelp .* blade$/.test(name))return ['smoothstep(.035,1.,uv.x)',.32,true];
 if(/^Kelp (bent blades|thin margins)|^Sea fan (twigs|ivory tips)/.test(name))
  return ['smoothstep(.0,1.,uv.x)',.182,true];
 if(/^(Saffron foliage|Crocus petals)$/.test(name))return ['smoothstep(.035,1.,uv.x)',.088,false];
 if(name==='Fallen copper leaves')return ['1.',.08,false];
 if(/^(Evergreen foliage|Citron |Ripe oranges)/.test(name))return ['1.',.068,false];
 if(/^Mill (climbing foliage|foliage tips|trumpet flowers)$/.test(name))return ['1.',.055,false];
 // The surveyed foliage inherits some sway from its parent bough.
 // Every tip and every petal on the shoot uses the same bend curve.
 if(/^(Plum (blossom sprays|petals at dawn)|Deep myrtle foliage|Olive tips foliage|Sunlit tips foliage)$/.test(name))
  return ['.49+.51*smoothstep(.04,1.,uv.x)',.164,false];
 if(/^Plum /.test(name))return ['smoothstep(1.54,5.68,position.y)',.16,false];
 if(/^Ginkgo |^Twisted olive bark$|^Olive (crown|mid canopy)/.test(name))
  return ['smoothstep(1.42,6.2,position.y)',.15,false];
 if(/^(Cypress (inner|outer|dusk|sunlit)|Belvedere cypress foliage|Stone pine needle pads|Ravine cypress foliage)/.test(name))
  return ['1.',.082,false];
 if(/^(Olive canopy|Silver olive tips|Citrus sunlit tips|Bitter orange foliage)/.test(name))
  return ['1.',.128,false];
 return null;
}

export function animateVegetation(material,time){
 const params=profile(material.name);
 if(!params)return false;
 const [flex,gain,wet]=params;
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'|gust-'+params.join('/');
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.flowSeconds=time;
  shader.vertexShader='uniform float flowSeconds;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
   {
    mat3 basis=mat3(modelMatrix);
    vec3 anchor=(modelMatrix*vec4(position,1.)).xyz;
    float bend=${flex};
    float t=flowSeconds*${wet?'.64':'1.'};
    float front=dot(anchor.xz,vec2(.31,.17))-.095*anchor.y;
    float crossWind=.23*anchor.z-.16*anchor.x;
    float lag=front+${wet?'1.45*bend':'0.'};
    // Wide gusts move through a group of trees before the lamina
    // flutters. Older stems follow the low frequencies only.
    float pulse=.5+.5*sin(.66*t-.51*front+.29*sin(crossWind));
    float gust=.29+.71*pulse*pulse;
    float heave=sin(1.43*t-lag)+.38*sin(2.33*t-.65*lag+crossWind);
    float flutter=sin(5.72*t-2.7*front+1.23*anchor.y+.7*heave);
    float drift=.38*sin(1.12*t-crossWind)+.19*heave;
    flutter*=bend*bend;
    vec3 flow=vec3(heave+.13*flutter,.092*flutter-.12*heave*heave,drift);
    // Inverse rotation and non-uniform scale for the planted GLB roots.
    vec3 norm2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    transformed+=(flow*basis)/norm2*(${gain}*gust*bend*smoothstep(0.,.85,t));
   }`);
 };
 return true;
}
