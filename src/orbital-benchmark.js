import {chondriteURL,mountOuterTrail} from './orbital-rocks.js';
import {loadKeel,mountKeel} from './orbital-keel.js';
import {weatherField,volumeSwitch} from './scenic-light.js';
import {applyOpticFinish} from './optic-textures.js';
import {coatLandscapeGlass} from './landscape-glass.js';
import {applyPanelSurface} from './panel-surface.js';
import {loadWorkshop,mountVerge} from './optical-workshops.js';
import {createDockPatrol,createRelayMotion,placeBeltFragment} from './kepler-traffic.js';
import {createCampaignTraffic,stationFlights} from './campaign-traffic.js';
import {mountExhibit} from './kinetic-stations.js';
import {loadAtelier,mountAtelier} from './atelier.js';
import {mountFitting} from './landmark-fittings.js';
import {mountShore} from './shorelines.js';
import {mountHorizon} from './horizons.js';
import {finishObservatory,finishSatinDeck} from './kepler-lighting.js';
import {lightGallery} from './gallery-light.js';
import {mountPierAtmosphere} from './pier-atmosphere.js';
import {dishUrl,galleryBase,loadPierGallery,loadStationGallery,mountEdgeMachine,mountServiceRing,placeStationGallery,radiatorUrl} from './station-gallery.js';

export const orbitalArt={
 id:'kepler',scene:'kepler',pl:'Stacja orbitalna',en:'Orbital Station',legacyId:'orbital',deck:'kepler',
 key:0xe4eeff,fog:0x192e4f,accent:0x82d7ff,edge:0x82d7ff,glow:.18
};

export function createOrbitalSky(THREE,{planet=[-.12,-.88,-1.01],sun=[.27,-.36,-.89],moon=[.238,-.306,-.925],dawn=false}={}){
 const material=new THREE.ShaderMaterial({
  defines:dawn?{KEPLER_DAWN:1}:{},
  side:THREE.BackSide,depthWrite:false,
  uniforms:{weatherMap:weatherField(THREE),cinematicVolume:volumeSwitch(THREE),planet:{value:new THREE.Vector3(...planet).normalize()},
   sun:{value:new THREE.Vector3(...sun).normalize()},
   moonPosition:{value:new THREE.Vector3(...moon)}},
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    gl_Position.z=gl_Position.w;
   }`,
  fragmentShader:`
   varying vec3 direction;
   uniform vec3 planet,sun,moonPosition;
   uniform sampler2D weatherMap;
   uniform bool cinematicVolume;
   float hash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float noise3(vec3 v){
    vec3 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
                   mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                   mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);
   }
   float terrain(vec3 p){
    return .54*noise3(p)+.27*noise3(p*2.04+9.)+.13*noise3(p*4.13-7.)+.06*noise3(p*8.39);
   }
   void main(){
    vec3 ray=normalize(direction);
    vec2 uv=vec2(atan(ray.z,ray.x)/6.28318,asin(ray.y)/3.14159);
    vec2 field=uv*vec2(1750.,875.);
    vec3 cell=vec3(floor(field),2.);
    vec2 sub=fract(field)-vec2(hash(cell+3.),hash(cell-4.))*.7-.15;
    float stars=step(.979,hash(cell))*exp(-dot(sub,sub)*22.);
    float band=exp(-10.*abs(ray.y+.39+.13*ray.x));
    vec3 sky=mix(vec3(.002,.006,.019),vec3(.022,.052,.115),band*(.29+.71*noise3(ray*12.)));
    sky+=mix(vec3(.17,.27,.42),vec3(.35,.30,.29),hash(cell+1.))*stars;
    vec3 center=planet;
    float facing=dot(ray,center),limb=.883;
    float haze=exp(-abs(facing-limb)*115.);
    vec3 light=normalize(vec3(.77,.29,-.50));
    #ifdef KEPLER_DAWN
    // A broad dust lane behind the near belt. Both it and the moon are
    // fixed on the celestial sphere, independent of orbit distance and pan.
    float ridge=ray.y+.36+.14*ray.z-.08*ray.x;
    float veil=exp(-21.*ridge*ridge);
    float dust=noise3(ray*9.+17.);
    // Fine dust crosses the broad galactic plane behind the asteroids.
    // Project on the celestial sphere, so the belt stays fixed during zoom.
    vec2 lane=vec2(dot(ray,vec3(.74,.11,.62)),ridge);
    vec3 cloud=texture2D(weatherMap,lane*vec2(1.7,3.8)+dust*.11).rgb;
    float rift=ridge+.065*(dust-.55)+.046*(cloud.r-.5);
    float glow=exp(-134.*rift*rift);
    float filaments=smoothstep(.35,.8,.68*cloud.r+.32*cloud.b);
    sky+=mix(vec3(.021,.048,.125),vec3(.133,.06,.098),cloud.r)*glow*filaments;
    sky*=1.-.49*glow*(1.-smoothstep(.19,.59,cloud.r));
    sky+=vec3(.026,.056,.145)*veil*(.12+dust*dust);
    sky+=vec3(.062,.042,.087)*veil*pow(dust,4.);
    vec3 moon=normalize(moonPosition);
    vec3 offset=(ray-moon)/.030;
    float radius=length(offset);
    float aa=max(fwidth(radius),.001);
    if(radius<1.+aa){
     vec3 n=normalize(offset-moon*sqrt(max(0.,1.-radius*radius)));
     // Raking light across crater rims. Work in the tangent frame so the
     // same basins remain visible when the player rotates the view.
     vec3 east=normalize(cross(moon,vec3(0.,1.,0.)));
     vec3 north=cross(east,moon);
     vec2 groundUV=vec2(dot(n,east),dot(n,north));
     vec3 rockNormal=n;
     float mare=.42+.61*smoothstep(.24,.81,noise3(n*5.)+.21*noise3(n*17.));
     for(int i=0;i<2;i++){
      vec2 patchUV=groundUV*(i==0?2.45:5.48)+vec2(.17,.61);
      vec3 seed=vec3(floor(patchUV),float(i));
      vec2 crater=fract(patchUV)-.34-.32*vec2(hash(seed),hash(seed+2.));
      float r=.11+.20*hash(seed+8.);
      float d=length(crater)/r;
      float slope=smoothstep(.14,.81,d)-1.5*smoothstep(.81,1.08,d)+.5*smoothstep(1.08,1.37,d);
      rockNormal-=.46*slope*(east*crater.x+north*crater.y)/max(.001,length(crater));
      mare*=.79+.21*smoothstep(.52,.98,d)+.19*exp(-48.*(d-1.)*(d-1.));
     }
     vec3 key=normalize(.86*east+.43*north+.18*moon);
     float lit=max(dot(normalize(rockNormal),key),0.)*smoothstep(-.13,.14,dot(n,key));
     vec3 rock=vec3(.014,.028,.066)*(.28+mare)+vec3(.59,.62,.71)*lit*mare;
     vec3 regolith=texture2D(weatherMap,groundUV*.74).rgb;
     rock*=.71+.44*regolith.b+.16*regolith.g;
     rock+=vec3(.13,.21,.37)*pow(min(radius,1.),12.)*(.25+lit);
     sky=mix(sky,rock,1.-smoothstep(1.-aa,1.+aa,radius));
    }
    #endif
    if(facing>limb){
     float distanceToFace=facing-sqrt(max(0.,facing*facing-limb*limb));
     vec3 normal=normalize(ray*distanceToFace-center);
     float day=smoothstep(-.39,.78,dot(normal,light));
     float continent=terrain(normal*5.7+12.);
     float coast=smoothstep(.503,.546,continent);
     vec3 ground=mix(vec3(.013,.049,.129),vec3(.068,.118,.145),coast);
     vec3 wind=normal*31.+vec3(3.4*sin(normal.z*12.+normal.y*5.),1.8*cos(normal.x*14.),0.);
     vec2 storm=wind.xy-vec2(-10.,13.);
     float turn=1.7*exp(-dot(storm,storm)*.019);
     wind.xy+=mat2(cos(turn)-1.,sin(turn),-sin(turn),cos(turn)-1.)*storm;
     float clouds=smoothstep(.46,.73,terrain(wind));
     // Offset the lower shadow toward night. The warm cloud rim falls
     // away at the limb, where the atmosphere takes over.
     vec3 across=light-normal*dot(light,normal);
     float under=smoothstep(.41,.72,terrain(wind+.29*across));
     float crest=max(0.,clouds-under);
     ground*=1.-.50*under;
     float cirrus=smoothstep(.52,.74,noise3(wind*vec3(1.1,3.7,1.6)+4.));
     vec3 wisps=texture2D(weatherMap,wind.xy*vec2(.14,.28)+wind.z*.045).rgb;
     float front=smoothstep(.47,.69,.66*wisps.r+.34*wisps.b);
     float highCloud=front*(.35+.65*cirrus);
     clouds=mix(clouds,.97,.56*highCloud);
     float oceanGlint=pow(max(0.,dot(reflect(ray,normal),light)),22.)*(1.-coast);
     ground+=vec3(.15,.17,.19)*oceanGlint;
     sky=mix(ground,vec3(.25,.36,.49),clouds*(.56+.19*cirrus))*(.12+.68*day);
     sky+=vec3(.032,.080,.14)*pow(1.-max(0.,dot(normal,-ray)),3.)*(.15+.85*day);
     #ifdef KEPLER_DAWN
     // Raking light catches the tops of clouds. City lights follow the
     // coast on the night side and are masked by the cloud layer.
     float twilight=smoothstep(-.4,.33,dot(normal,light));
     float shelf=1.-smoothstep(.0,.11,abs(continent-.56));
     float ports=smoothstep(.52,.81,noise3(normal*118.))*shelf*coast;
     float towns=smoothstep(.54,.87,noise3(normal*684.));
     sky*=vec3(.64,.76,1.04);
     sky+=vec3(.92,.47,.16)*ports*(.054+towns)*(1.-clouds)*(1.-twilight);
     sky+=vec3(.13,.20,.31)*clouds*(.17+cirrus)*day;
     sky+=vec3(.40,.32,.28)*crest*(.21+.79*day)*smoothstep(.883,.904,facing);
     sky+=vec3(.19,.23,.28)*highCloud*(.13+.87*day);
     sky+=vec3(.042,.122,.25)*exp(-abs(facing-limb)*17.)*(.44+.56*day);
     #endif
    }
    sky+=haze*vec3(.045,.17,.43)+exp(-abs(facing-limb)*660.)*vec3(.07,.22,.48);
    float dawn=max(0.,1.-dot(ray,sun));
    // Clip the view ray to the atmosphere and the first ground hit. Keep
    // empty space clear and put the warm aerosol layer below the blue limb.
    if(cinematicVolume && facing>.856){
     float rim=sqrt(facing*facing-.856*.856);
     float exitT=facing>limb?-sqrt(max(0.,facing*facing-limb*limb)):rim;
     float ds=(rim+exitT)/8.;
     vec3 dust=vec3(0.);
     for(int i=0;i<8;i++){
      vec3 q=ray*(facing+exitT-(float(i)+.5)*ds)-center;
      float h=max(0.,length(q)-sqrt(1.-limb*limb));
      float density=exp(-h*72.);
      float day=smoothstep(-.24,.12,dot(q,sun));
      float optical=ds*density;
      dust=dust*exp(-optical*4.)+optical*(vec3(.11,.57,1.72)*(.3+.7*day)
                  +vec3(2.4,1.09,.45)*density*exp(-72.*dawn));
     }
     sky+=dust;
    }
    #ifdef KEPLER_DAWN
    vec3 tangent=normalize(cross(planet,sun));
    float height=dot(ray-sun,cross(sun,tangent));
    float along=dot(ray,tangent);
    sky+=vec3(.95,.50,.23)*exp(-abs(height)*270.-abs(along)*20.);
    sky+=vec3(3.1,1.94,.97)*exp(-dawn*23000.);
    sky+=vec3(.043,.089,.19)*exp(-abs(facing-limb)*36.);
    #endif
    sky+=vec3(.26,.13,.071)*exp(-dawn*360.)+vec3(1.4,.84,.52)*exp(-dawn*11500.);
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1,28,16),material);
 // Let the opaque deck reject hidden sky fragments before evaluating clouds.
 sky.frustumCulled=false;sky.renderOrder=dawn?100:-100;
 return sky;
}

const urls=import.meta.glob(['../assets/models/benchmark/kepler-service-dock.glb','../assets/models/benchmark/station/*.glb'],{eager:true,import:'default',query:'?url'});
export function createOrbitalBenchmark(THREE,scene,world,loader,onReady,lightSupport){
 const root=new THREE.Group();
 root.name=orbitalArt.en;
 root.visible=false;
 const sky=createOrbitalSky(THREE,{dawn:true});
 sky.visible=false;scene.add(sky);
 const galleryClock={value:0};
 const acoustics={seconds:0,extra:{position:new THREE.Vector3()}};
 let tender,inspection,antenna;
 let wanted=false,status='idle',carriage,patrol,relayMotion,galleryMotion,dishMotion,pierAtmosphere,probe,elapsed=0;
 function sync(){
  root.visible=sky.visible=wanted&&status==='ready';
  if(root.visible&&root.parent!==world)world.add(root);
  if(!root.visible&&root.parent===world)world.remove(root);
 }
 function setLevel(enabled){
  if(!enabled)elapsed=0;
  wanted=enabled;sync();
  if(!enabled||status!=='idle')return;
  status='loading';
  const load=name=>loader.loadAsync(urls['../assets/models/benchmark/'+name+'.glb']).then(gltf=>gltf.scene);
  const kit=['station/station-deck','kepler-service-dock','station/relay-crown','station/belt-fragment','station/transit-gate'].map(load);
  Promise.all([...kit,loadStationGallery(loader,'observatory'),loader.loadAsync(dishUrl),loadWorkshop('kepler',loader),
   loader.loadAsync(radiatorUrl),loadPierGallery(loader,'observatory'),loader.loadAsync(chondriteURL),
   loader.loadAsync(new URL('../assets/models/scenery/ambient-relay-probe.glb',import.meta.url).href),
   loader.loadAsync(new URL('../assets/models/scenery/observatory-downlink.glb',import.meta.url).href),
   loader.loadAsync(new URL('../assets/models/scenery/observatory-interlock.glb',import.meta.url).href),
   loader.loadAsync(new URL('../assets/models/scenery/observatory-sentry.glb',import.meta.url).href),loadKeel(loader,'observatory'),
   loadAtelier(loader,'observatory')])
   .then(([deck,dock,relay,fragment,gantry,gallery,dish,fittings,radiator,bays,rocks,craft,downlink,interlock,sentry,keel,atelier])=>{
   mountServiceRing(THREE,root,bays,galleryBase('observatory'));
   bays?.traverse(node=>{
    if(!node.isMesh)return;
    lightGallery(node.material,'observatory',galleryClock);
    lightSupport?.(node.material);
   });
   mountServiceRing(THREE,dock,radiator.scene,-.46);
   mountVerge(THREE,root,fittings);
   deck.traverse(mesh=>{
    if(mesh.material?.name!=='Satin deck')return;
    finishSatinDeck(mesh.material);
    applyPanelSurface(THREE,mesh.material,'kepler',0);
   });
   deck.position.y=-3.53;root.add(deck);
   function place(source,x,y,z,scale,yaw){
    const prop=source.clone();prop.position.set(x,y,z);prop.scale.setScalar(scale);prop.rotation.y=yaw;
    root.add(prop);return prop;
   }
   const station=place(relay,25,-7,-5,1.12,.10);
   const gate=place(gantry,-10.1,-4.75,-12.6,1.02,.06);
   // The feeds follow the habitat, independently of the pitching solar wings.
   downlink.scene.position.y=2.77;
   station.getObjectByName('Habitat_rotor').add(downlink.scene);
   interlock.scene.position.y=.12;
   gate.add(interlock.scene);
   gate.userData.clearSight=true;
   carriage=gate.getObjectByName('Inspection_carriage');
   // The Blender kit shares the centre of the logical deck. Its lowest
   // maintenance skid sits 6.80 m below the playing surface.
   dock.position.y=-6.80;root.add(dock);
   const finishKeel=mountKeel(THREE,dock,keel,'observatory',galleryClock);
   galleryMotion=placeStationGallery(THREE,root,gallery,[12.2,-4.85,7.1],[25,-5.80,-5]);
   station.attach(gallery);
   const beltGroup=new THREE.Group();
   root.add(beltGroup);
   const dummy=new THREE.Object3D(),matrix=new THREE.Matrix4();
   const count=37;
   fragment.updateMatrixWorld(true);
   fragment.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const belt=new THREE.InstancedMesh(mesh.geometry,mesh.material,count);
    for(let i=0;i<count;i++){
     placeBeltFragment(dummy,i,count);
     belt.setMatrixAt(i,matrix.multiplyMatrices(dummy.matrix,mesh.matrixWorld));
    }
    beltGroup.add(belt);
   });
   patrol=createDockPatrol(THREE,dock,beltGroup);
   tender=dock.getObjectByName('Survey_tender');
   const finished=new Set();
   root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.receiveShadow=true;mesh.castShadow=!mesh.isInstancedMesh;
    if(finished.has(mesh.material)||!mesh.geometry.getAttribute('uv'))return;
    finished.add(mesh.material);
    if(['Machined rim','Satellite blue','Midnight hull'].includes(mesh.material.name))
     applyOpticFinish(THREE,mesh.material,'brushed');
    if(['Dock | Cut titanium','Dock | Ceramic enamel','Dock | Blue grey alloy'].includes(mesh.material.name))
     applyOpticFinish(THREE,mesh.material,'polished');
   });
   station.userData.clearSight=true;
   relayMotion=createRelayMotion(station);
   dishMotion=mountEdgeMachine(root,dish.scene,'observatory');
   finishObservatory({deck,dock,gate,station,beltGroup,dish:dish.scene});
   tender.traverse(node=>{if(node.isMesh)coatLandscapeGlass(THREE,node.material,galleryClock)});
   // The dock installs its hull shader first. The moving strip wraps it.
   finishKeel();
   inspection=mountExhibit(THREE,'observatory',sentry.scene,gate);
   antenna=mountAtelier(THREE,'observatory',atelier.main,station,galleryClock);
   mountFitting(THREE,'observatory',atelier.fitting,dock,galleryClock);
   mountShore(THREE,'observatory',root,atelier.shore,galleryClock);
   // Keep the new boom on the static hub when the rotating ring and
   // the whole satellite are hidden on the near side of the board.
   mountHorizon(THREE,'observatory',root,atelier.horizon,galleryClock);
   station.attach(atelier.horizon);
   mountOuterTrail(THREE,root,rocks.scene,false);
   probe=createCampaignTraffic(THREE,craft.scene,stationFlights.observatory);
   root.add(probe.root);
   acoustics.traffic=probe;
   gallery.getObjectByName('Gallery_carriage').traverse(node=>{if(node.isMesh)node.castShadow=false});
   gallery.getObjectByName('Tracking_wings').traverse(node=>{if(node.isMesh)node.castShadow=false});
   relayMotion(0);
   // The benchmark caches its shadow map. Moving hardware already carries
   // baked cavity shading and must not leave a stationary shadow in its berth.
   for(const name of ['Survey_tender','Tracking_reflector'])
    dock.getObjectByName(name).traverse(node=>{node.castShadow=false});
   carriage.traverse(node=>{node.castShadow=false});
   pierAtmosphere=mountPierAtmosphere(THREE,root,'observatory',galleryClock);
   status='ready';sync();onReady();
  }).catch(error=>{status='error';console.error('Orbital station',error);sync();onReady()});
 }
 function update(delta,still,camera){
  if(!root.visible)return;
  elapsed=still?0:elapsed+delta;
  acoustics.seconds=elapsed;
  galleryClock.value=elapsed;
  pierAtmosphere?.();
  patrol(elapsed);
  inspection(elapsed);
  antenna(elapsed);
  tender.getWorldPosition(acoustics.extra.position);
  probe.update(elapsed,still);
  relayMotion(elapsed);
  galleryMotion(elapsed);
  dishMotion(elapsed);
  if(carriage)carriage.rotation.z=Math.PI*(.61+.31*Math.sin(elapsed*.19));
  for(const prop of root.children)if(prop.userData.clearSight)
   prop.visible=prop.position.x*camera.x+prop.position.z*camera.z<30;
 }
 return {setLevel,update,acoustics,isVisible:()=>root.visible,getStatus:()=>status};
}
