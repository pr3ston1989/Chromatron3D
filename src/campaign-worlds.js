import {COUPLED_WORLDS} from './coupling.js';
import {PARADOX_WORLDS} from './paradox.js';
import {MASTER_WORLDS} from './master-trials.js';
import {COURTS} from './heritage-courts.js';
import {archiveStories} from './archive-stories.js';

const world=(id,pl,en,legacyId,sky,haze,fog,key,edge,deck,art)=>Object.freeze({
 id,pl,en,legacyId,sky,haze,fog,key,edge,tileA:sky,accent:edge,deck,...art
});

export const CAMPAIGN_FOOTING_Y=-8.88;

export const CAMPAIGN_WORLDS=Object.freeze([
 world('observatory','Obserwatorium pryzmatyczne','Prism Observatory','orbital',
  0x101a32,0x395272,0x192e4f,0xe4eeff,0x82d7ff,'kepler',{scene:'kepler'}),
 world('heliostat','Ogród heliostatów','Heliostat Garden','verdant',
  0x212a30,0xa37856,0x515d60,0xffdfb3,0xd3b471,'garden',{
   portraitOrbit:{yawOffset:.32,pitchOffset:.20},
   landscapeOrbit:{yawOffset:-2.80,distanceScale:1.245,pitchOffset:.107,focus:[4.3,-.88,.5]},
   face:.48,groove:.65,dust:0xc5ac82,air:'sunset',masonry:true,surface:'limestone',footing:{body:0x766044,bevel:0x9a8059,substructure:0x554940},
   traffic:{model:'ambient-survey-glider',period:30,duration:10,offset:2.6,
    // Descend towards the orchard instead of disappearing behind the
    // receiver count. The wing clears the canopy even at full bank.
    from:[-24,-3.68,-5.85],to:[-20.55,-5.8,11.86],scale:.92,glint:0xffdb89,bank:.10,
    shadow:{sun:[.75,-.666667],span:3.26,length:1.55}},
   models:[
    ['heliostat-terrain',[0,-40,0],[1,1,1],0,'ground'],
    ['heliostat-citron',[0,-17.61286,0],1,0],
    ['heliostat-range',[0,-18.10970,0],1,0],
    ['heliostat-bedding',[0,-18.25700,0],1,0],
    ['heliostat-scree',[0,-16.05676,0],1,0],
    ['heliostat-relief',[0,-17.10745,0],1,0],
    ['heliostat-plantings',[0,-16.04924,0],1,0],
    ['heliostat-orangery',[0,-19.4353,0],1,0],
    ['heliostat-pine-banks',[0,-19.6318,0],1,0],
    ['heliostat-belvedere',[0,-19.71012,0],1,0],
    ['heliostat-ground-detail',[0,-15.6351,0],1,0],
    ['heliostat-irrigation',[0,-15.7709,0],1,0],
    ['heliostat-approaches',[0,-13.7482,0],1,0,'outlet'],
    ['heliostat-service-link',[0,-8.8014,0],1,0],
    ['heliostat-outcrops',[0,-18.4915,0],1,0],
    ['heliostat-optical-collector',[-10.5,-9.1,-13.4],1.25,Math.PI-.26],
    ['heliostat-waterworks',[22.55,-8.98,6.65],1.17,-.51,'waterwheel'],
    ['heliostat-millrace',[0,-13.39160,0],1,0],
    ['heliostat-orchard',[-16.4,-14.9532,3.1],[1.04,1.02,1.10],-.38],
    ['heliostat-garden-spring',[9.7,-9.65,15.8],1.27,-.68],
    ['heliostat-ravine',[21.5,-14.7,-16.0],1.34,-.43]
   ]
  }),
 world('grotto','Kryształowa grota','Crystal Grotto','nebula',
  0x0f1428,0x4e6582,0x171632,0xedeaff,0xbb9ee1,'grotto',{
   portraitOrbit:{yawOffset:.82,pitchOffset:.35},
   landscapeOrbit:{yawOffset:.28,distanceScale:1.28},
   face:.66,groove:.55,dust:0xaba4db,air:'cavern',masonry:true,footing:{body:0x493a5b,bevel:0x6b5985},
   traffic:{model:'ambient-cavern-moth',motion:'flutter',period:24,duration:13,offset:3.5,count:4,
     from:[29,-4.05,4],to:[12,-3.8,18],scale:1.18,glint:0xdb93ff},
   currents:[{count:22,origin:[30.38,-15.2,10.62],spread:[1.24,.41,1.02],travel:[1.30,.94,1.49],
    tint:0x689faf,size:.89,length:1.38,opacity:.21,rate:.29},
    {count:16,origin:[37,-14.3,-15.6],spread:[5.2,.55,3.2],travel:[4.7,.61,.62],
     tint:0x788ca9,size:1.15,length:2.7,opacity:.16,rate:.18}],
   models:[
    ['grotto-terrain',[0,-40,0],[1,1,1],0,'ground'],
    ['grotto-rimstone',[0,-12.48448,0],1,0],
    ['grotto-range',[0,-20.98811,0],1,0],
    ['grotto-bedding',[0,-21.53510,0],1,0],
    ['grotto-scree',[0,-19.87138,0],1,0],
    ['grotto-relief',[0,-25.68624,0],1,0],
    ['grotto-foothills',[0,-19.93708,0],1,0],
    ['grotto-geode-banks',[0,-20.3750,0],1,0],
    ['grotto-colonnade',[0,-20.36406,0],1,0],
    ['grotto-ground-detail',[0,-16.1700,0],1,0],
    ['grotto-approaches',[0,-15.1917,0],1,0,'outlet'],
    ['grotto-outcrops',[0,-18.3762,0],1,0],
    ['grotto-buttress',[-17.9,-24.65,-17.9],1.34,-.16],
    ['grotto-survey',[12.8,-8.62,10.5],1.47,-.54],
    ['grotto-resonance',[0,-17.91920,0],1,0],
    ['grotto-pump-causeway',[-19,-21.35,-9.1],1.28,0],
    ['grotto-calcite-spring',[30.85,-20.22,6.16],1.19,-.29],
    ['grotto-crystal-seam',[-13.8,-8.7,-15.7],1.17,-.41],
    ['grotto-crystal-fan',[27.5,-15.055,-1.5],1.13,-.48],
    ['grotto-vault',[38,-19.85,-15.6],1.08,-.57],
    ['grotto-fault-shelf',[-22.8,-25.7,20.3],1.32,.47],
    ['grotto-escarpment',[48,-34.8,-35],[1.62,1.03,1.63],-.48,'horizon']
   ]
  }),
 world('shipyard','Stocznia orbitalna','Orbital Shipyard','orbital',
  0x0d2039,0x203f62,0x233c57,0xffeee0,0x65c6ce,'drydock',{
   portraitOrbit:{yawOffset:-.68,pitchOffset:.10},face:.59,glow:.23,
   landscapeOrbit:{yawOffset:.084,pitchOffset:-.038,distanceScale:1.074,focus:[.7,.45,-.08]}
  }),
 world('frost','Laboratorium polarne','Polar Laboratory','polar',
  0x0b162c,0x365c78,0x385067,0xffedde,0x94e6ff,'polar',{platform:'shipyard',
   portraitOrbit:{yawOffset:1.73,pitchOffset:.28},
   landscapeOrbit:{yawOffset:-2.825,distanceScale:1.36,pitchOffset:.08,focus:[-1.05,-1.92,.50]},
   face:.49,groove:.41,dust:0xa7c3d5,deckTint:0xb8d2ea,air:'aurora',surface:'frost',
   footing:{body:0x24394c,bevel:0x485b70},
   traffic:{model:'ambient-polar-mapper',swayRate:.53,rotorSpeed:10,period:37,duration:12,offset:4.8,
    from:[17,-3.9,-11],to:[25,-3.44,2.1],scale:.89,glint:0xd9f3ff,bank:.21,
    shadow:{sun:[-.5,.75],span:3.73,length:2.18}},
   currents:[{count:27,origin:[22.6,-12.37,6.7],spread:[4.91,.48,2.38],travel:[6.82,.47,1.63],
    tint:0xa5cede,size:.44,length:2.44,opacity:.19,rate:.42},
    {count:18,origin:[-19.1,-6.87,-1.75],spread:[3.7,.38,1.13],travel:[2.45,.27,1.05],
     tint:0xc6ddf1,size:.30,length:1.56,opacity:.18,rate:.36},
    {count:26,origin:[-27,-6.7,14],spread:[5,.82,4.4],travel:[7.8,.53,1.81],
     tint:0xbde9ff,size:.66,length:3.74,opacity:.12,rate:.22},
    {count:23,origin:[13.6,-9.6,24],spread:[5,.91,4],travel:[8.4,.51,1.46],
     tint:0xc8e9ff,size:.70,length:3.54,opacity:.11,rate:.2}],
   models:[
    ['frost-terrain',[0,-40,0],[1,1,1],0,'ground'],
    ['frost-pressure-ridge',[0,-23.29016,0],1,0],
    ['frost-range',[0,-21.16643,0],1,0],
    ['frost-bedding',[0,-19.65207,0],1,0],
    ['frost-scree',[0,-17.76619,0],1,0],
    ['frost-relief',[0,-18.47104,0],1,0],
    ['frost-foothills',[0,-19.25309,0],1,0],
    ['frost-divide',[0,-20.30108,0],1,0],
    ['frost-cirque',[0,-22.8659,0],1,0],
    ['frost-ground-detail',[0,-20.0098,0],1,0],
    ['frost-core-survey',[0,-16.2183,0],1,0,'corer'],
    ['frost-approaches',[0,-15.0020,0],1,0,'outlet'],
    ['frost-service-link',[0,-14.2678,0],1,0],
    ['frost-outcrops',[0,-18.0913,0],1,0],
    ['frost-optical-lab',[-10.5,-10.62,-13.9],1.20,-.41],
    ['frost-radome',[0,-17.39684,0],1,0],
    ['frost-icefall',[-15.1,-13.5,-16.1],[1.06,.84,1.01],-.58],
    ['frost-radiometer',[8.7,-10.42,13.95],1.27,-.59,'radiometer'],
    ['frost-core-bridge',[28.75,-15.08,6.9],1,1.32],
    ['frost-calved-shelf',[-15.95,-17.25,-3.20],[1.06,1.02,1.02],.29]
   ]
  }),
 world('forge','Kuźnia widmowa','Spectral Forge','nebula',
  0x171526,0x884433,0x453440,0xffe6d3,0xf3a85d,'forge',{platform:'deck',
   portraitOrbit:{yawOffset:-1.12,pitchOffset:.22},
   landscapeOrbit:{yawOffset:.155,distanceScale:1.325,pitchOffset:.135,focus:[5.55,-1.32,1.15]},
   face:.53,groove:.36,dust:0xe98b45,deckTint:0xc2ccdc,air:'embers',surface:'slate',
   footing:{body:0x363749,bevel:0x956348,substructure:0x272735},
   traffic:{model:'ambient-forge-hauler',period:17,shuttle:true,offset:2.7,heading:-.54,
    from:[21.2,-10.5,-8.5],to:[27.8,-10.5,-4.5],scale:.68,glint:0xff7926},
   currents:[{count:34,origin:[11.1,-4.7,14.5],spread:[4.6,.4,2.1],travel:[2.9,2.65,-.65],
    tint:0xffa557,size:.065,length:.29,opacity:.82,rate:.61},
   // Smoke exits the two raised flues, clear of the casting pans and the press.
   {count:13,origin:[-14.92,-1.02,-16.30],spread:[.41,.12,.41],travel:[2.9,2.5,.56],
    tint:0x92716a,size:.86,length:1.58,opacity:.21,rate:.28},
   {count:10,origin:[12.74,-.69,14.43],spread:[.32,.11,.32],travel:[2.74,2.27,.41],
    tint:0xb09183,size:.79,length:1.31,opacity:.19,rate:.34},
   {count:22,origin:[29.7,-15.8,9.2],spread:[1.58,.52,1.63],travel:[2.65,5.1,1.74],
    tint:0xd6956f,size:.88,length:1.72,opacity:.19,rate:.34},
   {count:24,origin:[30.38,-16.31,7.77],spread:[1.58,.44,.74],travel:[.87,2.52,1.49],
    tint:0xffbb60,size:.075,length:.21,opacity:.90,rate:.76},
   {count:27,origin:[14.6,-14.8,-33],spread:[3.94,.83,8.06],travel:[4.1,5.72,1.47],
    tint:0xca8374,size:2.7,length:4.7,opacity:.12,rate:.135},
   {count:19,origin:[-10.15,-7.35,-6.74],spread:[.73,.20,1.05],travel:[-.91,3.05,1.46],
    tint:0xa28b86,size:.54,length:1.74,opacity:.25,rate:.32}],
   models:[
    ['forge-terrain',[0,-40,0],[1,1,1],0,'ground'],
    ['forge-runoff',[0,-18.57260,0],1,0],
    ['forge-range',[0,-20.56513,0],1,0],
    ['forge-bedding',[0,-20.48180,0],1,0],
    ['forge-scree',[0,-17.46411,0],1,0],
    ['forge-relief',[0,-22.53085,0],1,0],
    ['forge-foothills',[0,-17.69607,0],1,0],
    ['forge-caldera',[0,-19.31189,0],1,0],
    ['forge-ground-detail',[0,-14.4134,0],1,0],
    ['forge-draught-plant',[0,-15.3511,0],1,0,'blastFan'],
    ['forge-ore-ropeway',[0,-24,0],1,0,'ropeway'],
    ['forge-approaches',[0,-16.2388,0],1,0,'outlet'],
    ['forge-service-link',[0,-19.1809,0],1,0],
    ['forge-outcrops',[0,-19.4674,0],1,0],
    ['forge-lava-runs',[0,-23,0],1,0],
    ['forge-furnace-bank',[-10.9,-8.8,-13.6],1.31,-.41],
    ['forge-casting-line',[9.8,-9.29,15.1],1.23,-.51],
    ['forge-recuperator',[0,-8.31530,0],1,0],
    ['forge-finishing-press',[9.8,-14.97841,15.1],1.23,-.51,'press'],
    ['forge-service-rail',[24.5,-13.8,-6.5],1.16,-.54],
    ['forge-slag-sump',[-15,-16.55,-6],[.94,1.32,.89],.15],
    ['forge-spillway',[31.8,-17.13,5.5],1,-.51],
    ['forge-tapping-furnace',[31.8,-17.13,5.5],1,-.51]
   ]
  }),
 world('abyss','Optyka głębinowa','Abyssal Optics','verdant',
  0x021127,0x087794,0x064462,0xcaedff,0x73c9c4,'abyss',{platform:'deck',
   face:.55,groove:.32,dust:0x99f4ec,deckTint:0xb6d5e0,air:'current',
   footing:{body:0x1d3d50,bevel:0x407687,substructure:0x152636},
   portraitOrbit:{yawOffset:-1.48,pitchOffset:.26},
   landscapeOrbit:{yawOffset:.11,distanceScale:1.36,pitchOffset:.14,focus:[-4.9,-1.46,-2.1]},
   traffic:{model:'ambient-pelagic-fish',motion:'swim',period:25,duration:20,offset:4.5,count:9,
    from:[-28.2,-8.7,-10.9],to:[-17.2,-6.9,-5.7],scale:.94,glint:0x4afad8,
    palette:{'Bathyal lanternfish body':0x246775,'Lanternfish silver side':0xf6c776}},
   currents:[{count:24,origin:[26.5,-11.0,1.4],spread:[4.86,2.21,4.9],travel:[5.1,.78,2.95],
    tint:0x83aeab,size:.056,length:.12,opacity:.32,rate:.23},
    {count:40,origin:[17,-6,7],spread:[9,7,17],travel:[3.8,1.14,1.55],
     tint:0xb8f7f5,size:.09,length:.113,opacity:.53,rate:.108},
    {count:84,origin:[-23,-6.7,-5.1],spread:[14,8,19],travel:[3.5,1.35,1.76],
     tint:0xc2fff2,size:.084,length:.111,opacity:.63,rate:.096}],
   models:[
    ['abyss-terrain',[0,-40,0],[1,1,1],0,'ground'],
    ['abyss-mantle',[0,-16.19992,0],1,0],
    ['abyss-range',[0,-21.32515,0],1,0],
    ['abyss-bedding',[0,-21.09064,0],1,0],
    ['abyss-scree',[0,-18.92033,0],1,0],
    ['abyss-relief',[0,-18.02751,0],1,0],
    ['abyss-foothills',[0,-18.34154,0],1,0],
    ['abyss-current-scarp',[0,-20.5224,0],1,0],
    ['abyss-dropoff',[0,-22.42871,0],1,0],
    ['abyss-table-corals',[-27.1,-16.43,-3.45],1.09,.36],
    ['abyss-table-corals',[-25.05,-12.46,2.48],.91,-1.29],
    ['abyss-table-corals',[16.8,-13.06,-5.3],1.19,2.46],
    ['abyss-eelgrass',[-29,-16.15,-5.2],1.28,-.42,'grass'],
    ['abyss-eelgrass',[-25,-16.09,-4.5],.88,-.16,'grass'],
    ['abyss-eelgrass',[-27,-12.89,2],1.18,-.58,'grass'],
    ['abyss-eelgrass',[-13.6,-11.16,3],.82,-.24,'grass'],
    ['abyss-eelgrass',[14,-11.28,-4],.93,-.33,'grass'],
    ['abyss-eelgrass',[20,-14.25,-6],1.41,-.54,'grass'],
    ['abyss-eelgrass',[-29,-17.17,-12],1.25,-.72,'grass'],
    ['abyss-manta',[-21.45,-3.56,1.75],1.10,0,'manta'],
    ['abyss-moon-jelly',[-14.05,-5.56,-5.84],1.18,-.34,'jelly'],
    ['abyss-moon-jelly',[-20.2,-6.5,-1.2],.70,1.12,'jelly'],
    ['abyss-moon-jelly',[18.4,-6.5,1.58],1.02,2.1,'jelly'],
    ['abyss-moon-jelly',[17.68,-6.53,5.48],.62,.83,'jelly'],
    ['abyss-ground-detail',[0,-15.6894,0],1,0],
    ['abyss-approaches',[0,-14.9688,0],1,0,'outlet'],
    ['abyss-service-link',[0,-13.5835,0],1,0],
    ['abyss-outcrops',[0,-18.3460,0],1,0],
    ['abyss-observatory',[-9.7,-7.85,-13.4],1.27,-.36],
    ['abyss-diving-lock',[0,-13.89974,0],1,0],
    ['abyss-fan-slope',[20.95,-12.38,9.05],1.20,-.55],
    ['abyss-vent-reef',[9.3,-10.28,16.4],1.31,-.33,'vent'],
    ['abyss-sponge-ledge',[-14.3,-12.0,-9.8],.98,.28],
    ['abyss-rov-berth',[31,-13.48,6.8],1.10,-.37],
    ['abyss-survey-rov',[24.8,-7.26,4.6],1.48,-.59,'survey']
   ]
  }),
 world('sanctuary','Sanktuarium soczewek','Lens Sanctuary','polar',
  0x171932,0xb36a78,0x3d3c60,0xffe6d6,0xbdb7ee,'sanctuary',{
   portraitOrbit:{yawOffset:1.36,pitchOffset:.32},
   landscapeOrbit:{yawOffset:-2.165,distanceScale:1.29,pitchOffset:.138,focus:[7,-1.85,1.3]},
   traffic:{model:'ambient-meridian-aerostat',swayRate:.22,rotorSpeed:12,period:41,duration:27,offset:6,
    from:[21,-5.9,-13],to:[32,-5.8,5.2],scale:1.04,glint:0xffc984,bank:.065,
    shadow:{sun:[1.04,.48],span:1.4,length:3.5}},
   face:.55,groove:.47,dust:0xffddaa,deckTint:0xffedde,air:'twilight',masonry:true,
   footing:{body:0x64526b,bevel:0xa48676,substructure:0x433652},
   currents:[{count:20,origin:[29.6,-12.16,-4.2],spread:[6.4,.41,2.31],travel:[10.4,.72,1.4],
    tint:0x9195ad,size:1.02,length:2.48,opacity:.17,rate:.19},
    {count:30,origin:[18.6,-7.95,7.6],spread:[3.8,1.15,2.1],travel:[4.22,-3.85,-2.36],
     tint:0xffccd5,size:.16,length:.25,opacity:.86,rate:.135},
    {count:37,origin:[30,-13.6,-5.7],spread:[4.5,1.34,3.8],travel:[4.86,-3.26,-1.89],
     tint:0xffcede,size:.19,length:.29,opacity:.85,rate:.119}],
   models:[
    ['sanctuary-terrain',[0,-40,0],[1,1,1],0,'ground'],
    ['sanctuary-lotus',[0,-19.57446,0],1,0],
    ['sanctuary-range',[0,-18.41015,0],1,0],
    ['sanctuary-bedding',[0,-18.54628,0],1,0],
    ['sanctuary-scree',[0,-17.25372,0],1,0],
    ['sanctuary-relief',[0,-16.58904,0],1,0],
    ['sanctuary-plantings',[0,-16.92244,0],1,0],
    ['sanctuary-clepsydra',[20.52,-16.33511,2.46],1,0,'clepsydra'],
    ['sanctuary-terraced-beds',[0,-17.72469,0],1,0],
    ['sanctuary-plum',[18.6,-12.13,7.6],.97,.45],
    ['sanctuary-plum',[30,-18.48,-5.7],1.22,-.65],
    ['sanctuary-plum',[-14.90,-12.13,.30],.83,-.18],
    ['sanctuary-observation-courts',[0,-18.8722,0],1,0],
    ['sanctuary-ground-detail',[0,-15.3533,0],1,0],
    ['sanctuary-orrery',[-19.3,-15.4490,3.8],1.12,-.32,'orrery'],
    ['sanctuary-orrery',[2.9,-14.3334,-17.8],.92,1.08,'orrery'],
    ['sanctuary-approaches',[0,-14.8499,0],1,0,'outlet'],
    ['sanctuary-service-link',[0,-16.8362,0],1,0],
    ['sanctuary-verges',[0,-17.540,0],1,0],
    ['sanctuary-meridian',[-10.4,-15.64,-15.4],[1.00,1.19,1.10],-.43,'left'],
    ['sanctuary-collimator',[12.8,-9.02,12.25],1.28,-.54],
    ['sanctuary-broken-span',[17,-12.6,-24.4],1.45,-.53],
    ['sanctuary-calibration',[36.4,-14.83,2.8],1.24,-.62,'calibration'],
    ['sanctuary-terrace',[-12.75,-13.03,-10.8],.92,-.82],
    ['sanctuary-leaf-court',[-12.6,-13.43,-7.4],1.02,1.60],
    ['sanctuary-leaf-court',[43,-20.49,-8],1.55,-.40],
    ['sanctuary-highlands',[0,-19.88867,0],1,0],
    ['sanctuary-zenith',[0,-13.78,0],1,0]
   ]
  })
]);

const byId=new Map([...CAMPAIGN_WORLDS,...COURTS].map(world=>[world.id,world]));
const worldOrder=['observatory','heliostat','grotto','frost','forge','abyss','sanctuary','shipyard'];

export function campaignWorld(campaign,index){
 if(!Number.isInteger(index)||index<0)return null;
 if(campaign==='demo')return byId.get(worldOrder[index])??null;
 if(campaign==='coupling')return byId.get(COUPLED_WORLDS[index])??null;
 if(campaign==='paradox')return byId.get(PARADOX_WORLDS[index])??null;
 if(campaign==='master')return byId.get(MASTER_WORLDS[index])??null;
 if(campaign==='archive')return byId.get(archiveStories[index]?.world)??null;
 // Standalone imports have no campaign chapter. Keep their atlas and
 // gameplay on the same authored scenes, including packs over eight maps.
 if(campaign==='imported')return byId.get(worldOrder[index%worldOrder.length]);
 if(/^classic[1-4]$/.test(campaign)&&index<50)
  return CAMPAIGN_WORLDS[(Number(campaign.at(-1))-1)*2+Math.floor(index/25)];
 return null;
}

export function getCampaignWorld(id){return byId.get(id)??null}

export function scenerySeed(campaign,index){
 let hash=2166136261;
 for(const char of campaign+':'+index)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return hash>>>0;
}
