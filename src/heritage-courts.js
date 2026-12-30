// Each of the eight challenge regions pairs one landscape with two light rigs.
// The region selects optics. The finish selects audio and colour grading.
// Keep art IDs outside puzzle data, so a change of scene cannot reset a save.
const coasts={
 cyber:{pl:'Neonowy węzeł',en:'Neon Junction',deck:'grotto',platform:'deck',finish:'grotto',
  tint:0xafceff,air:'aurora',edge:0xff55e5,drift:[0x42dfff,.055,.59,-8.2]},
 steam:{pl:'Hala parowa',en:'Steamworks',deck:'forge',platform:'deck',finish:'forge',
  tint:0xe9d8b8,air:'sunset',edge:0xffbf5c,drift:[0xffd18a,.113,.23,4.76]},
 springs:{pl:'Archipelag sprężyn',en:'Spring Isles',deck:'garden',finish:'heliostat',
  tint:0xfff2d9,air:'sunset',edge:0xffbd30,drift:[0xfff28a,.16,.19,2.44]},
 ink:{pl:'Miasto w tuszu',en:'Ink City',deck:'kepler',platform:'shipyard',finish:'observatory',
  tint:0xbbdaff,air:'sunset',edge:0xffcb38,drift:[0xffe6a1,.114,.24,-3.3]},
 japan:{pl:'Ogród szoguna',en:"Shogun’s Garden",deck:'sanctuary',finish:'sanctuary',
  tint:0xffe6e3,air:'sunset',edge:0xffaaa2,drift:[0xffabbf,.21,.31,-4.6]},
 greece:{pl:'Akropol nad Morzem Egejskim',en:'Aegean Acropolis',deck:'garden',finish:'heliostat',
  tint:0xfff1d0,air:'sunset',edge:0xffdb90,drift:[0xffecb0,.088,.14,2.1]},
 rome:{pl:'Forum akweduktów',en:'Aqueduct Forum',deck:'forge',platform:'deck',finish:'forge',
  tint:0xb8c5d3,air:'sunset',edge:0xffae78,drift:[0xffb258,.081,.23,3.8]},
 nordic:{pl:'Przystań jarla',en:'Jarl’s Landing',deck:'polar',platform:'shipyard',finish:'frost',
  tint:0xc2e2f4,air:'aurora',edge:0x96edff,drift:[0xd9f4ff,.10,.14,-5.7]}
};

// Sun position, key, skylight, ambient bounce, mist, horizon, zenith, key strength.
const light={
 cyber:         [[12,14,9],0x97cbff,0xd7bfff,0x924799,0x28275c,0x5760ff,0x141d45,1.52],
 'cyber-dusk':  [[-10,9,7],0xff94d3,0xa6c5ff,0x6922a1,0x171237,0xb1227b,0x121133,1.23],
 steam:         [[-14,16,8],0xffd399,0xf6eaff,0x985446,0x876052,0xf5a954,0x5e4d59,2.07],
 'steam-dusk':  [[13,11,7],0xff9556,0xffd7b4,0xa85425,0x513348,0xdd7145,0x33243b,1.61],
 springs:       [[13,19,12],0xfff3ce,0xc8eeff,0xffb98a,0x7dbcf7,0xb5edff,0x158afa,1.96],
 'springs-dusk':[[-10,9,5],0xffab7e,0xffdcff,0xd57ba5,0xb27db2,0xffb4a1,0x59369e,1.72],
 ink:           [[-13,17,7],0xffefb5,0xbddfff,0x79388b,0x494999,0xffb824,0x203871,2.04],
 'ink-dusk':    [[11,10,7],0xff8c79,0xcab4ff,0x57207c,0x251854,0xff468f,0x1f1b58,1.73],
 japan:        [[12,16,8], 0xffddbe,0xffe7ff,0xa35858,0x846e80,0xffb78f,0x684866,1.86],
 'japan-dusk': [[-16,9,7], 0xffae86,0xcac1ff,0x80415c,0x433859,0xcc6a77,0x221f52,1.48],
 greece:       [[-8,19,10],0xffe6c6,0xc6f3ff,0x967649,0x79a8bc,0xffefc7,0x4583b5,1.91],
 'greece-dusk':[[14,9,8],  0xffb273,0xc5dfff,0x9c5e40,0x836974,0xffc190,0x515a9b,1.79],
 rome:         [[9,14,10], 0xffd7a5,0xffe6cd,0x975648,0x896856,0xf6bc88,0x576a89,2.11],
 'rome-dusk':  [[-12,9,-7],0xff925c,0xd4caff,0x963c3b,0x5a405a,0xff8553,0x33244b,1.68],
 nordic:       [[-9,15,12],0xe9f3ff,0xb7e6ff,0x456789,0x587a93,0x8dd3ec,0x22355a,1.79],
 'nordic-dusk':[[12,14,-9],0xa4cdff,0x9bbfff,0x345689,0x233d61,0x5ddaba,0x121c39,1.43]
};

export const COURTS=Object.freeze(Object.entries(light).map(([id,values])=>{
 const [region,evening]=id.split('-');
 const {pl,en,deck,platform,finish,tint,air,edge,drift}=coasts[region];
 const [sun,key,skyLight,ground,fog,haze,sky,power]=values;
 const dusk=Boolean(evening);
 const [dust,size,length,dy]=drift;
 const currents=[-1,1].map(side=>({
  count:region==='greece'?23:65,origin:[side*17,dy<0?-.3:-4.3,1],
  spread:[6.5,2.6,17],travel:[region==='nordic'?3:1.55,dy,.86],
  tint:dust,size,length,opacity:.73,rate:region==='rome'?.22:.108
 }));
 return Object.freeze({
  id,region,dusk,pl:pl+(dusk?' · Zmierzch':''),en:en+(dusk?' · Dusk':''),
  sky,haze,fog,key,edge,tileA:sky,accent:edge,air,deck,platform,finish,dust,currents,
  deckTint:tint,face:region==='rome'?.33:dusk?.51:.43,groove:.52,masonry:true,
  rig:{sun,power:power*1.12,sky:skyLight,ground,ambient:dusk?.29:.26,rim:edge,fill:[-sun[0],6,6,19],fog:dusk?.009:.006},
  landscapeOrbit:{yawOffset:dusk?1.16:.42,distanceScale:1.274,pitchOffset:.049,focus:[0,-1.23,0]},
  models:[['court-'+region,[0,-12,0]],['district-'+region,[0,-12,0]]]
 });
}));
