// The two grated bridges terminate at x = -9.94 on the hull uprights.
export function mountSlipway(bay){
 bay.position.set(-14.90,-3.27,0);
 bay.scale.setScalar(.80);
 const arch=bay.getObjectByName('Inspection_arch');
 const aft=arch.position.z;
 const scan={value:aft},origin={value:bay.position};
 const finishes=new Set();
 bay.traverse(node=>{
  if(!node.isMesh)return;
  node.receiveShadow=true;
  const m=node.material;
  if(finishes.has(m))return;
  finishes.add(m);
  // The moving gate shares materials with the floor. Measure in bay space
  // so its own lamps, the deck and the curved fuselage stay registered.
  m.onBeforeCompile=shader=>{
   shader.uniforms.scanZ=scan;
   shader.uniforms.bayOrigin=origin;
   shader.vertexShader='uniform vec3 bayOrigin; varying vec3 dockPoint;\n'+shader.vertexShader
    .replace('#include <project_vertex>',`
     #include <project_vertex>
     dockPoint=((modelMatrix*vec4(transformed,1.)).xyz-bayOrigin)/length(modelMatrix[0].xyz);`);
   shader.fragmentShader='uniform float scanZ; varying vec3 dockPoint;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float offsetZ=abs(dockPoint.z-scanZ);
     float spread=1.-smoothstep(.0,.56,offsetZ);
     float line=1.-smoothstep(.015,.095,offsetZ);
     float inside=(1.-smoothstep(2.19,2.50,abs(dockPoint.x)))*
                  smoothstep(1.09,1.15,dockPoint.y)*(1.-smoothstep(3.30,3.52,dockPoint.y));
     // Broad contact under the hull, narrower towards the nose. Also present
     // in Performance mode where the station casts no dynamic shadows.
     float keel=length(dockPoint.xz/vec2(1.22,4.84));
     float wings=length((dockPoint.xz+vec2(0.,1.77))/vec2(3.0,2.25));
     float shade=(1.-smoothstep(.48,1.,min(keel,wings)))*(1.-smoothstep(1.22,1.34,dockPoint.y));
     diffuseColor.rgb*=1.-.73*shade;
     float up=dot(normal,viewMatrix[1].xyz);
     totalEmissiveRadiance+=vec3(.028,.52,.79)*inside*(.25*spread+line)*max(up,0.);
     // Cyan spill onto the raised shoulders of the shuttle. This also
     // traces the cooling slots when the scanner glides over the intakes.
     float flank=1.-smoothstep(.0,.63,abs(abs(dockPoint.x)-1.04));
     totalEmissiveRadiance+=vec3(.012,.22,.46)*inside*flank*spread*
                           smoothstep(1.65,2.52,dockPoint.y)*(1.-max(up,0.));
    `);
  };
 });
 arch.traverse(node=>{if(node.isMesh)node.castShadow=false});
 return seconds=>{
  arch.position.z=scan.value=aft*Math.cos(seconds*Math.PI/7);
 };
}

// Back out from the berth before turning along the eastern gallery.
export function positionYardTug(tug,t,drift){
 const leg=.5-.5*Math.cos(t*.24);
 tug.scale.setScalar(.80);
 tug.position.set(8.35+(10+drift)*leg,-2.69+Math.sin(t*.42)*.23,12.65-2.7*leg**3);
 tug.rotation.set(.05*Math.sin(t*.63),-.37-.91*leg,.05*Math.sin(t*.48));
}

export function positionTankCradle(tank,t){
 tank.position.set(-4.18*Math.cos(t*Math.PI/12),1.22,0);
}

// The rail centreline is local X. The torch follows the seam between the
// two armour plates, cooling at each reversal. No extra dynamic light pass.
export function positionWelder(head,spot,t){
 head.position.x=-.96*Math.cos(t*Math.PI/5);
 spot.set(0,3.54,0);
 head.localToWorld(spot);
}
