// The belt curves behind the relay. Vary orbital radius, not just apparent
// size, so the closest rocks move against the far band during camera orbits.
export function placeBeltFragment(dummy,i,count){
 const a=i*2.39996,u=i/(count-1);
 const radius=1.09+.23*Math.sin(1.81*a);
 dummy.position.set(10+40*u+1.25*Math.sin(a),-7+7*u-13*u**3+1.62*Math.cos(a),
  -34+20*u+Math.sin(a*.72)*2.1).multiplyScalar(radius);
 dummy.rotation.set(a*.9,a*.37,a*1.12);
 const size=(.20+.73*(.5+.5*Math.cos(a*.67))**3)/radius;
 dummy.scale.set(size*(1+.30*Math.cos(a)),size*(.88+.2*Math.sin(a*1.9)),size);
 dummy.updateMatrix();
}

// The tender and antenna have their pivots at the fuselage and elevation
// bearing in the Blender file. The rest of the dock remains a static batch.
export function createDockPatrol(THREE,dock,belt){
 const tender=dock.getObjectByName('Survey_tender');
 const dish=dock.getObjectByName('Tracking_reflector');
 const berth=tender.position.clone();
 const radius=Math.hypot(berth.x,berth.z);
 const bearing=Math.atan2(-berth.z,berth.x);
 const axle=new THREE.Vector3(dish.position.z,0,-dish.position.x).normalize();
 const ease=THREE.MathUtils.smootherstep;

 return function update(seconds){
  const t=seconds%57;
  const lift=ease(t,2,5)*(1-ease(t,50,54));
  const clearance=ease(t,4,11)*(1-ease(t,43,50));
  const turn=2*Math.PI*ease(t,8,47);
  const lane=radius+8.2*clearance;
  tender.position.set(lane*Math.cos(bearing+turn),berth.y+1.12*lift,-lane*Math.sin(bearing+turn));
  tender.rotation.y=turn;
  dish.quaternion.setFromAxisAngle(axle,.34*Math.sin(seconds*.29));
  belt.position.set(1.25*Math.sin(seconds*.068),.45*Math.sin(seconds*.085),0);
  belt.rotation.y=.018*Math.sin(seconds*.043);
 };
}

// The mast is fixed to the orbital frame. Only the two bearing assemblies
// turn, each about the local axis exported from Blender.
export function createRelayMotion(station){
 const rotor=station.getObjectByName('Habitat_rotor');
 const tracker=station.getObjectByName('Sun_tracker');
 for(const assembly of [rotor,tracker]){
  assembly.traverse(node=>{if(node.isMesh)node.castShadow=false});
 }
 return function update(seconds){
  rotor.rotation.y=(seconds%72)*Math.PI/36;
  tracker.rotation.x=.40+.31*Math.sin(seconds*.14);
 };
}
