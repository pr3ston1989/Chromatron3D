// Blender uses the same five finishes on the ruler, mitre and outboard units.
// Keep the original baked cavity and vertex normals, but submit each repeating
// module in one draw instead of a separate pass for every coating.
const roles=['lining','shell','fillet','inlay','window'];
const finishes={
 observatory:[0x13263e,0x446184,0xacc7dc,0x588fbb,0x80eaff],
 shipyard:   [0x121f32,0x33557e,0xc3dfee,0xef722c,0xffbb60],
 frost:      [0x15344a,0x447497,0xdaefff,0x8acded,0xffbd66],
 forge:      [0x271b20,0x553836,0xbc845c,0xd3652c,0xff8929],
 heliostat:  [0x392a23,0x926137,0xf2cc87,0x288e84,0xffdf83],
 grotto:     [0x221939,0x52457d,0xc3a3ec,0x9459ca,0x95edff],
 abyss:      [0x112c3c,0x23606b,0xf4a678,0x468caf,0x68ffe6],
 sanctuary:  [0x382334,0x784c50,0xeda873,0x297979,0xffd68d]
};

function casting(THREE,model){
 const vertices=[],normals=[],finish=[],indices=[];
 model.traverse(part=>{
  if(!part.isMesh)return;
  const {attributes:{position,normal,color},index}=part.geometry;
  const role=roles.indexOf(part.material.name.slice('Collector '.length));
  if(role<0)throw Error('Unknown collector coating '+part.material.name);
  const base=vertices.length/3;
  for(let i=0;i<position.count;i++){
   vertices.push(position.getX(i),position.getY(i),position.getZ(i));
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   finish.push(role,color?.getX(i)??1);
  }
  for(let i=0;i<(index?.count??position.count);i++)indices.push(base+(index?index.getX(i):i));
 });
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geo.setAttribute('finish',new THREE.Float32BufferAttribute(finish,2));
 geo.setIndex(indices);
 return geo;
}

function collectorPaint(THREE,uniforms){
 const paint=new THREE.MeshStandardMaterial();
 paint.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  const header='varying vec3 coating, response, bezel;\n';
  shader.vertexShader=header+'attribute vec2 finish; uniform vec3 samplesRGB[5];\n'+
   shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    int layer=int(finish.x);
    coating=samplesRGB[layer]*finish.y;
    // roughness, metalness and internal light
    response=layer==4?vec3(.27,.09,1.):layer==3?vec3(.38,.29,0.):
     layer==2?vec3(.28,.53,0.):layer==1?vec3(.39,.43,0.):vec3(.62,.19,0.);
    bezel=(instanceMatrix*vec4(position,1.)).xyz;
   `);
  shader.fragmentShader=header+`
   uniform sampler2D contacts;
   uniform float slots,pitch,linkTime,station;
   uniform vec4 links[8];
   uniform vec3 address;
   vec3 incidence(float u,float channel,float at){
    float delta=(at-u)*pitch;
    return texture2D(contacts,vec2((u+.5)/slots,(channel+.5)/4.)).rgb*exp(-8.*delta*delta);
   }
  `+shader.fragmentShader
   .replace('#include <color_fragment>','diffuseColor.rgb*=coating;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=response.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=response.y;')
   .replace('#include <opaque_fragment>',`
    {
     bool horizontal=abs(bezel.z)>abs(bezel.x);
     float across=horizontal?bezel.z:bezel.x;
     float along=horizontal?bezel.x:bezel.z;
     float side=(horizontal?0.:2.)+step(0.,across);
     float halfSpan=(slots-1.)*.5;
     float offset=abs(across)-halfSpan*pitch;
     float u=clamp(along/pitch+halfSpan,0.,slots-1.);
     float ix=floor(u);
     vec3 spill=incidence(ix,side,u)+incidence(ix+1.,side,u);
     float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     float stripe=smoothstep(.22,.96,normal.y);
     outgoingLight+=coating*(response.z*.84+.34*rim*rim+.17*stripe);
     outgoingLight+=spill*exp(-1.9*max(0.,offset))*(.4+stripe);
     // Carry the closest strike down the inlaid guide to its outboard bay.
     // No light crosses the play surface or wraps around a corner.
     vec4 link=links[int(side)*2+int(step(0.,along))];
     float source=link.w;
     float alongBay=abs(along)-station;
     float route=abs(station-source);
     float travel=abs(abs(along)-source);
     float excess=travel+abs(alongBay)-route;
     float guide=1.-smoothstep(.0,.22,excess);
     float pulse=linkTime<0.?0.:1.-smoothstep(.0,.93,
      abs(mod(linkTime*3.1-travel+2.,12.)-2.));
     float window=response.z*(1.-smoothstep(.32,.43,offset));
     float receiver=smoothstep(.35,.52,offset)*exp(-1.45*alongBay*alongBay);
     vec3 signal=link.rgb*(guide*(.18+.82*pulse)*window+receiver*(.21+1.05*response.z));
     outgoingLight+=signal;
     // Four short confirmation bars, one at either end of each guide.
     float d=abs(along-(horizontal?address.x:address.y));
     float mark=(1.-smoothstep(.24,.30+fwidth(d),d))*(1.-smoothstep(.35,.42,offset));
     vec3 indicator=address.z>0.?vec3(.11,1.,.73):vec3(1.,.092,.14);
     outgoingLight=mix(outgoingLight,indicator*(.83+1.6*response.z),mark*abs(address.z)*.89);
    }
    #include <opaque_fragment>`);
 };
 return paint;
}

export function createCollectorTrim(THREE,group,cells,tileSize,uniforms){
 const samplesRGB={value:roles.map(()=>new THREE.Color())};
 const address={value:new THREE.Vector3()};
 const stationSlot=10; // half-cell intervals from the centre
 const station={value:stationSlot*uniforms.pitch.value},linkTime={value:-1};
 const links={value:Array.from({length:8},()=>new THREE.Vector4(0,0,0,0))};
 const paint=collectorPaint(THREE,{...uniforms,samplesRGB,address,station,linkTime,links});
 const half=cells*tileSize/2;
 const pose=new THREE.Object3D();
 const batch=(geometry,count,name,arrange)=>{
  const mesh=new THREE.InstancedMesh(geometry,paint,count);
  mesh.name=name;
  for(let i=0;i<count;i++){
   const [x,y,z,angle]=arrange(i);
   pose.rotation.y=angle;
   pose.position.set(x,y,z);
   pose.scale.set(tileSize/1.3,1,1);
   pose.updateMatrix();
   mesh.setMatrixAt(i,pose.matrix);
  }
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
 };
 let world,kit,bays;
 const forms=new Map();
 function intake(){
  if(!kit||!world)return;
  if(!forms.has(world))forms.set(world,casting(THREE,kit.getObjectByName('intake_'+world)));
  const geo=forms.get(world);
  if(!bays){
   bays=batch(geo,8,'collector-bays',i=>{
    const a=Math.floor(i/2)*Math.PI/2;
    const d=(i%2?1:-1)*station.value;
    return [d*Math.cos(a)-half*Math.sin(a),-1.42,-d*Math.sin(a)-half*Math.cos(a),a];
   });
  }else{
   bays.geometry=geo;
   bays.computeBoundingSphere();
  }
 }
 function setRail(source){
  if(kit)return;
  kit=source;
  batch(casting(THREE,kit.getObjectByName('ruler')),4*cells,'collector-cassettes',i=>{
   const a=Math.floor(i/cells)*Math.PI/2;
   const d=(i%cells-(cells-1)/2)*tileSize;
   return [d*Math.cos(a)-half*Math.sin(a),0,-d*Math.sin(a)-half*Math.cos(a),a];
  });
  batch(casting(THREE,kit.getObjectByName('mitre')),4,'collector-mitres',i=>{
   const a=i*Math.PI/2;
   return [half*(Math.cos(a)-Math.sin(a)),0,-half*(Math.cos(a)+Math.sin(a)),a];
  });
  intake();
 }
 function setBiome(id){
  if(id===world)return;
  world=id;
  finishes[id].forEach((value,i)=>samplesRGB.value[i].setHex(value));
  intake();
 }
 // Scan the four 31-texel rows only when the simulated path changes.
 // A central strike can feed either half. Break ties towards the centre.
 function contactsChanged(){
  const data=uniforms.contacts.value.image.data;
  for(let i=0;i<8;i++){
   const out=links.value[i],start=Math.floor(i/2)*uniforms.slots.value+cells;
   out.set(0,0,0,0);
   let best=Infinity;
   for(let j=0;j<=cells;j++){
    const p=(start+(i%2?j:-j))*4;
    if(!(data[p]||data[p+1]||data[p+2]))continue;
    const distance=Math.abs(j-stationSlot);
    if(distance>=best)continue;
    best=distance;
    out.set(data[p]/255,data[p+1]/255,data[p+2]/255,j*uniforms.pitch.value);
   }
  }
 }
 function align(cell,seconds=-1){
  linkTime.value=seconds;
  const center=(cells-1)/2;
  if(cell)address.value.set((cell.x-center)*tileSize,(cell.y-center)*tileSize,cell.occupied?-1:1);
  else address.value.set(0,0,0);
 }
 return {setRail,setBiome,align,contactsChanged,stats:()=>({world,bays:bays?.count??0})};
}
