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
 springs:       [[13,17,9],0xffefbd,0xace2ff,0xd79473,0x529cdd,0x9fe5ff,0x168afa,2.12],
 'springs-dusk':[[-10,9,5],0xffb271,0xe3ceff,0xb0658e,0x8561a4,0xffae89,0x502893,1.84],
 ink:           [[-13,17,7],0xffefb5,0xbddfff,0x79388b,0x494999,0xffb824,0x203871,2.04],
 'ink-dusk':    [[11,10,7],0xff8c79,0xcab4ff,0x57207c,0x251854,0xff468f,0x1f1b58,1.73],
 japan:        [[12,16,8], 0xffddbe,0xffe7ff,0xa35858,0x846e80,0xffb78f,0x684866,1.86],
 'japan-dusk': [[-16,9,7], 0xffae86,0xcac1ff,0x80415c,0x433859,0xcc6a77,0x221f52,1.48],
 greece:       [[-12,16,7],0xffe9c2,0xa0defc,0x92633c,0x619cbb,0xffe4bd,0x377bb5,2.24],
 'greece-dusk':[[14,9,8],  0xffa45f,0x9ebdff,0x854054,0x815e7b,0xffb87d,0x394987,2.03],
 rome:         [[9,14,10], 0xffd7a5,0xffe6cd,0x975648,0x896856,0xf6bc88,0x576a89,2.11],
 'rome-dusk':  [[-12,9,-7],0xff925c,0xd4caff,0x963c3b,0x5a405a,0xff8553,0x33244b,1.68],
 nordic:       [[-13,12,6],0xffe3bd,0x9dd8fa,0x37486e,0x476988,0x90d1e6,0x243b62,2.28],
 'nordic-dusk':[[12,11,-9],0x91ceff,0x92adff,0x273b62,0x1f3760,0x4bdcb7,0x121c39,1.7]
};

export const COURTS=Object.freeze(Object.entries(light).map(([id,values])=>{
 const [region,evening]=id.split('-');
 const {pl,en,deck,platform,finish,tint,air,edge,drift}=coasts[region];
 const [sun,key,skyLight,ground,fog,haze,sky,power]=values;
 const dusk=Boolean(evening);
 const [dust,size,length,dy]=drift;
 const currents=[-1,1].map(side=>({
  region,count:region==='greece'?23:65,origin:[side*17,dy<0?-.3:-4.3,1],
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
