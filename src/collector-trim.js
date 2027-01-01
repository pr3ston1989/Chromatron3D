import {volumeSwitch} from './scenic-light.js';
import {collectorDrive} from './collector-drive.js';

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

// The original deck still sets the rail profile. A challenge district
// replaces the intake, metals and local lantern colour independently.
const crests={
 japan:  [0x291327,0x522231,0xffc36d,0xc93228,0xffb751],
 greece: [0x183961,0x236f96,0xffdb94,0xde9534,0x98faff],
 rome:   [0x401b25,0x953025,0xffcb65,0xaf3519,0xffdf7c],
 nordic: [0x142436,0x255074,0xd1e8f4,0xc88448,0x50eaff],
 cyber:  [0x0d102c,0x303d72,0x759cdf,0xe931a8,0x27edff],
 steam:  [0x281b23,0x17606a,0xffb95a,0xb65a26,0xff8224],
 springs:[0x163850,0x189978,0xffdf84,0xff5264,0xffec6b],
 ink:    [0x100e23,0x1e4282,0xf4b52f,0xe3263a,0xffdb53]
};

// Travel is measured along the rail, then down into the exchange. A stopped
// clock preserves the steady light without leaving a frozen bright packet.
const railWave=`
 float railWave(float seconds,float travel){
  if(seconds<0.)return 0.;
  return 1.-smoothstep(.0,.93,abs(mod(seconds*3.1-travel+2.,12.)-2.));
 }
`;

// Shade the structure behind each bay. Use the same linear RGB values and
// phase as the physical light pipe. No point lights or per-ray scene nodes.
function bindExchange(material,links,station,linkTime,enabled,charge,bayTint,corners){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'|exchange';
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  if(shader.uniforms.lampCharge)shader.uniforms.lampCharge=charge;
  Object.assign(shader.uniforms,{bayLinks:links,bayStation:station,bayClock:linkTime,bayEnabled:enabled,collectorCharge:charge,bayTint,cornerRGB:corners});
  const header='varying vec3 bayPosition; uniform bool bayEnabled;\n';
  shader.vertexShader=header+shader.vertexShader.replace('#include <project_vertex>',`
   bayPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>`);
  shader.fragmentShader=header+railWave+`
   uniform vec4 bayLinks[8];
   uniform vec3 cornerRGB[4];
   uniform vec3 bayTint;
   uniform float bayStation,bayClock,collectorCharge;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(bayEnabled && bayPosition.y<-.4){
    bool eastWest=abs(bayPosition.x)>abs(bayPosition.z);
    vec2 face=eastWest?bayPosition.zx:bayPosition.xz;
    // Let the lamp at the centre of each sill warm its housing when
    // the receivers lock. The reflected pool stays below the optics.
    float reach=abs(face.y)-11.47;
    float pool=1./(1.+.47*face.x*face.x+.72*reach*reach);
    float lateral=abs(face.x)-bayStation;
    // The sill casts a short contact shadow. Its central lamp and the two
    // lateral housings cast widening pools onto the ribs below it.
    float fall=max(0.,-bayPosition.y-.52);
    float inset=abs(face.y)-10.53;
    float width=.69+.28*fall;
    float shade=1./(1.+6.*inset*inset+4.*fall*fall);
    float sidePool=1./(1.+3.*lateral*lateral/(width*width)+1.4*inset*inset+.35*fall*fall);
    float centerPool=pool/(1.+.26*fall*fall);
    outgoingLight*=1.-.32*shade+.32*collectorCharge*centerPool;
    outgoingLight+=bayTint*(.085*sidePool+(.093+.096*collectorCharge)*centerPool);
    // Both adjacent sills see the same dome. Light leaves the paired ribs
    // at the elbow and falls off across the attached corner support.
    if(abs(face.x)>8.4){
     vec2 foot=abs(bayPosition.xz)-vec2(10.49);
     float along=(foot.x+foot.y)*.7071;
     float across=(foot.x-foot.y)*.7071;
     float drop=max(0.,-bayPosition.y-.62);
     float spread=.38+.25*drop;
     float poolWidth=across*across/(spread*spread)+1.4*along*along;
     float returnLight=exp(-poolWidth)/(1.+.39*drop*drop);
     int corner=(bayPosition.x>0.?1:0)+(bayPosition.z>0.?2:0);
     vec3 signal=cornerRGB[corner];
     vec3 wash=mix(bayTint*.14,signal*(.31+.19*railWave(bayClock,1.3+drop)),step(.001,dot(signal,signal)));
     outgoingLight+=wash*returnLight;
    }
    // Outside the cone the normal gallery shading remains untouched.
    if(abs(lateral)<2.65){
     int index=(eastWest?4:0)+(face.y>0.?2:0)+(face.x>0.?1:0);
     vec4 lead=bayLinks[index];
     float drop=-bayPosition.y-.65;
     float range=abs(face.y)-11.40;
     vec3 toStrip=vec3(-sign(face.x)*lateral,drop,-sign(face.y)*range);
     vec3 facing=mat3(viewMatrix)*(eastWest?toStrip.zyx:toStrip);
     float cosine=max(0.,dot(normal,facing)*inversesqrt(.06+dot(facing,facing)));
     float spread=.42+.22*max(0.,drop);
     float lobe=exp(-lateral*lateral/(spread*spread)-.61*range*range);
     float beam=lobe*(1.-smoothstep(2.,2.65,abs(lateral)))/(1.+.26*drop*drop);
     float wave=railWave(bayClock,abs(lead.w-bayStation)+1.58+drop);
     outgoingLight+=lead.rgb*beam*(.17+.59*cosine)*(.48+.52*wave);
    }
   }
   #include <opaque_fragment>`);
 };
}

function casting(THREE,model){
 const vertices=[],normals=[],finish=[],coupling=[],indices=[];
 model.traverse(part=>{
  if(!part.isMesh)return;
  const {attributes:{position,normal,color,uv1},index}=part.geometry;
  const role=roles.indexOf(part.material.name.slice('Collector '.length));
  if(role<0)throw Error('Unknown collector coating '+part.material.name);
  const base=vertices.length/3;
  for(let i=0;i<position.count;i++){
   vertices.push(position.getX(i),position.getY(i),position.getZ(i));
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   finish.push(role,color?.getX(i)??1);
   coupling.push(uv1?.getX(i)??0,uv1?.getY(i)??0);
  }
  for(let i=0;i<(index?.count??position.count);i++)indices.push(base+(index?index.getX(i):i));
 });
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geo.setAttribute('finish',new THREE.Float32BufferAttribute(finish,2));
 geo.setAttribute('coupling',new THREE.Float32BufferAttribute(coupling,2));
 geo.setIndex(indices);
 return geo;
}

function collectorPaint(THREE,uniforms){
 const paint=new THREE.MeshStandardMaterial();
 paint.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  const header='varying vec3 coating, response, bezel; varying vec2 relief;\n';
  shader.vertexShader=header+railWave+collectorDrive+'attribute vec2 finish; uniform vec3 samplesRGB[5];\n'+
   shader.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    vec3 partPosition=position;
    float glow=runBay(partPosition,objectNormal);
   `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed=partPosition;
    int layer=int(finish.x);
    relief=vec2(2.*fract(finish.x),finish.y);
    coating=samplesRGB[layer]*finish.y;
    // roughness, metalness and internal light
    response=layer==4?vec3(.27,.09,1.):layer==3?vec3(.38,.29,0.):
     layer==2?vec3(.28,.53,0.):layer==1?vec3(.39,.43,0.):vec3(.62,.19,0.);
    // Polish the outer fillet and keep the shaded recesses satin.
    response.x+=.23*(1.-finish.y);
    response.z+=glow;
    bezel=(instanceMatrix*vec4(transformed,1.)).xyz;
   `);
  shader.fragmentShader=header+railWave+`
   uniform sampler2D contacts;
   uniform float slots,pitch,linkTime,station,collectorCharge;
   uniform vec4 links[8];
   uniform vec3 cornerRGB[4];
   uniform vec3 address;
   uniform vec3 crestLight;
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
     vec3 axis=normal*mat3(viewMatrix);
     float stripe=smoothstep(.22,.96,axis.y);
     outgoingLight+=coating*(response.z*.84+.34*rim*rim+.17*stripe);
     // Four matching inlays fill continuously from the central lantern
     // outwards. Preserve incoming beam colours and placement highlights.
     float progress=1.-smoothstep(-.19,.19,abs(along)-halfSpan*pitch*collectorCharge);
     float power=progress*step(.0001,collectorCharge);
     float track=1.-smoothstep(.33,.51,offset);
     outgoingLight+=coating*response.z*track*(1.55*power-.47);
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
     float pulse=railWave(linkTime,travel);
     float window=response.z*(1.-smoothstep(.32,.43,offset));
     float receiver=smoothstep(.35,.52,offset)*exp(-1.45*alongBay*alongBay);
     float transfer=railWave(linkTime,route+max(0.,offset-.35)+max(0.,-bezel.y)*.45);
     // Raking sky reflection and local light from the boss on the metal
     // shoulders. Fade the local lamp as the actual signal takes over.
     bool crest=offset>.36&&abs(alongBay)<1.42&&bezel.y>-.51;
     float powered=step(.001,dot(link.rgb,link.rgb));
     vec3 nearby=mix(crestLight,link.rgb*(.62+.42*transfer),powered);
     outgoingLight+=nearby*relief.x*(.25+.58*coating);
     if(crest){
      vec3 r=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
      float strip=max(0.,1.-abs(r.y-.43)*2.65);
      float radial=1.-smoothstep(.15,.98,length(vec2(alongBay,offset-1.08)));
      // Narrow sky reflection on the bevel and a broader lamp reflection
      // on the face. Both follow camera and moving normals.
      float sheen=1.-smoothstep(.0,.123,abs(r.y-.61));
      float polish=relief.y*relief.y;
      float lobe=dot(axis,normalize(vec3(.48,.97,-.25)));
      // Roll off bright metal before adding the drive lights. One scalar
      // preserves hue, including the blue tint of the glacier enamel.
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float glass=min(1.,response.z);
      float compress=max(0.,peak-.31)*mix(.91,.28,glass);
      outgoingLight*=(.73+.24*polish)/(1.+compress);
      vec3 sky=mix(vec3(.56,.73,1.),coating,.51);
      outgoingLight+=sky*response.y*polish*(strip*strip*.23+sheen*.47);
      outgoingLight+=nearby*(radial*(.018+.12*coating)*(.75+.25*lobe)+.13*glass*(1.-powered));
     }
     float pipe=response.z*smoothstep(.78,1.36,offset)*(1.-smoothstep(-.65,-.48,bezel.y));
     vec3 signal=link.rgb*(guide*(.18+.82*pulse)*window+receiver*(.21+1.05*response.z+.41*transfer));
     // Keep a white strike legible on a gilt wheel. Concentrate the
     // bright core in the glazing instead of bleaching opaque metal.
     if(crest)signal*=mix(.24,1.,min(1.,response.z));
     outgoingLight*=1.-.86*pipe*step(.01,dot(link.rgb,link.rgb));
     signal+=link.rgb*pipe*(.58+transfer);
     outgoingLight+=signal;
     if(abs(along)>halfSpan*pitch){
      int corner=(bezel.x>0.?1:0)+(bezel.z>0.?2:0);
      vec3 strike=cornerRGB[corner];
      float d=max(0.,.26-bezel.y);
      float lit=step(.001,dot(strike,strike));
      outgoingLight*=1.-.86*lit*step(.5,response.z);
      outgoingLight+=strike*(.12+response.z*(.7+.61*railWave(linkTime,d)))/(1.+.45*d*d);
     }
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

export function createCollectorTrim(THREE,group,cells,tileSize,uniforms,loadDetail,invalidate=()=>{}){
 const samplesRGB={value:roles.map(()=>new THREE.Color())};
 const bayTint={value:samplesRGB.value[4]};
 uniforms.glassTint={value:samplesRGB.value[3]};
 const address={value:new THREE.Vector3()};
 const charge={value:0};
 const stationSlot=10; // half-cell intervals from the centre
 const station={value:stationSlot*uniforms.pitch.value},linkTime={value:-1};
 const links={value:Array.from({length:8},()=>new THREE.Vector4(0,0,0,0))};
 const strokes={value:new Float32Array(16)};
 const corners={value:Array.from({length:4},()=>new THREE.Color(0))};
 const crestLight={value:new THREE.Color(0)};
 const paint=collectorPaint(THREE,{...uniforms,samplesRGB,address,station,linkTime,links,strokes,collectorCharge:charge,cornerRGB:corners,crestLight});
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
 let world,district,dusk,kit,bays,ruler,mitres;
 let precision=false,loading=false,heads;
 const forms=new Map();
 function setPrecision(enabled){
  if(precision!==enabled){
   precision=enabled;
   intake();
  }
  if(!enabled||heads||loading||!loadDetail)return;
  loading=true;
  loadDetail().then(model=>{
   // UV0 and UV1 are already packed in Blender. Keep the GLB arrays and
   // the same instanced material, even when switching quality in mid-flight.
   const next=new Map();
   for(const id of [...Object.keys(finishes),...Object.keys(crests)]){
    const g=model.getObjectByName('intake_'+id)?.geometry;
    if(!g?.attributes.uv1||!g.attributes.uv)throw Error('Missing collector head '+id);
    g.setAttribute('finish',g.attributes.uv);
    g.setAttribute('coupling',g.attributes.uv1);
    next.set(id,g);
   }
   heads=next;
   if(precision){intake();invalidate()}
  }).catch(error=>console.warn('Using standard collector heads',error))
   .finally(()=>{loading=false});
 }
 function intake(){
  if(!kit||!world)return;
  function form(name){
   if(!forms.has(name))forms.set(name,casting(THREE,kit.getObjectByName(name)));
   return forms.get(name);
  }
  const rail=form('ruler_'+world),corner=form('mitre_'+world);
  const id=district??world;
  const geo=(precision&&heads?.get(id))||form('intake_'+id);
  if(!bays){
   ruler=batch(rail,4*cells,'collector-cassettes',i=>{
    const a=Math.floor(i/cells)*Math.PI/2;
    const d=(i%cells-(cells-1)/2)*tileSize;
    return [d*Math.cos(a)-half*Math.sin(a),0,-d*Math.sin(a)-half*Math.cos(a),a];
   });
   mitres=batch(corner,4,'collector-mitres',i=>{
    const a=i*Math.PI/2;
    return [half*(Math.cos(a)-Math.sin(a)),-1.40,-half*(Math.cos(a)+Math.sin(a)),a];
   });
   bays=batch(geo,8,'collector-bays',i=>{
    const a=Math.floor(i/2)*Math.PI/2;
    const d=(i%2?1:-1)*station.value;
    return [d*Math.cos(a)-half*Math.sin(a),-1.42,-d*Math.sin(a)-half*Math.cos(a),a];
   });
  }else{
   for(const [part,geometry] of [[ruler,rail],[mitres,corner],[bays,geo]]){
    if(part.geometry===geometry)continue;
    part.geometry=geometry;
    part.computeBoundingSphere();
    part.boundingBox=null;
   }
  }
 }
 function setRail(source){
  if(kit)return;
  kit=source;
  intake();
 }
 function setBiome(id,region,evening=false){
  const next=Object.hasOwn(crests,region)?region:undefined;
  if(id===world&&next===district&&dusk===evening)return;
  world=id;
  district=next;
  dusk=evening;
  strokes.value.fill(0);
  (crests[district]??finishes[id]).forEach((value,i)=>samplesRGB.value[i].setHex(value));
  crestLight.value.copy(bayTint.value).multiplyScalar(dusk?1.12:district?.71:.55);
  intake();
 }
 // Scan the four 31-texel rows only when the simulated path changes.
 // A central strike can feed either half. Break ties towards the centre.
 function contactsChanged(){
  const data=uniforms.contacts.value.image.data;
  // Diagonal hits are already combined on both faces by updateHits.
  // Read just the two endpoints of the north and south rows, once each.
  for(let i=0;i<4;i++){
   const offset=4*((i>>1)*uniforms.slots.value+(i&1)*(uniforms.slots.value-1));
   corners.value[i].setRGB(data[offset]/255,data[offset+1]/255,data[offset+2]/255);
  }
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
  // Only eight motors, regardless of board complexity. Ease into load and
  // integrate the rotor speed so a new ray cannot jump the wheel backwards.
  const dt=linkTime.value<0?0:Math.min(.2,Math.max(0,seconds-linkTime.value));
  if(seconds<0){
   if(linkTime.value>=0)strokes.value.fill(0);
  }else if(dt>0){
   const ease=1-Math.exp(-dt*5.2);
   const data=strokes.value;
   for(let i=0;i<8;i++){
    const link=links.value[i],j=i*2;
    const target=link.x||link.y||link.z?1:0;
    data[j]+=(target-data[j])*ease;
    data[j+1]=(data[j+1]+dt*(.31+.095*(i%3)+1.08*data[j]))%(2*Math.PI);
   }
  }
  linkTime.value=seconds;
  const center=(cells-1)/2;
  if(cell)address.value.set((cell.x-center)*tileSize,(cell.y-center)*tileSize,cell.occupied&&!cell.swap?-1:1);
  else address.value.set(0,0,0);
 }
 const lightSupport=material=>bindExchange(material,links,station,linkTime,volumeSwitch(THREE),charge,bayTint,corners);
 function setCharge(active,total){charge.value=total?Math.min(1,Math.max(0,active/total)):0}
 return {setRail,setPrecision,setBiome,align,contactsChanged,lightSupport,setCharge,
  stats:()=>({world,bays:bays?.count??0,detail:precision&&heads&&bays?'ultra':'standard'})};
}
