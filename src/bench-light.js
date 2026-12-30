// Same four lights for every table. The sky lights upward faces, the ground
// tints the underside of the gallery and the point fill picks out the far rim.
// Ratios x/y and z/y of the key match the sun used for baked ground shadows.
const rigs={
 observatory:{sun:[-18,16,-12],power:2.48,sky:0xc9ebff,ground:0x274168,ambient:.33,rim:0x559cff,fill:[9,9,-9,16],fog:.007},
 heliostat:  {sun:[9,12,-8],power:2.04,sky:0xd9f4ff,ground:0x856445,ambient:.39,rim:0x75e6de,fill:[-11,6,6,13],fog:.007},
 grotto:     {sun:[-15,11,-9],power:1.94,sky:0xd9d3ff,ground:0x593975,ambient:.46,rim:0x65ceff,fill:[10,5,7,21],fog:.013},
 shipyard:   {sun:[-8,16,12],power:1.71,sky:0xbce7ff,ground:0x48435a,ambient:.40,rim:0xffae6b,fill:[9,6,-11,19],fog:.006},
 frost:      {sun:[-8,16,12],power:1.72,sky:0xd6f2ff,ground:0x568cb7,ambient:.36,rim:0x6adbff,fill:[10,4,-9,17],fog:.009},
 forge:      {sun:[-8,16,12],power:1.73,sky:0xc4d8ff,ground:0x9a3618,ambient:.37,rim:0xff6419,fill:[8,-2,-10,28],fog:.008},
 abyss:      {sun:[-8,16,12],power:1.72,sky:0x99f4ff,ground:0x146876,ambient:.41,rim:0x41ffe1,fill:[10,4,-7,22],fog:.011},
 sanctuary:  {sun:[13,12.5,6],power:1.89,sky:0xf1dbfc,ground:0x794652,ambient:.38,rim:0x8ccfff,fill:[-10,6,-8,17],fog:.008}
};

// The shafts in the background lean along the same axis as the shadows.
export function lightDirection(id){
 return (rigs[id]??rigs.observatory).sun;
}

export function lightBench(art,key,fill,hemisphere,ambient){
 const orbital=art.scene==='kepler';
 const rig=art.rig??rigs[orbital?'observatory':art.id];
 key.position.set(...rig.sun);
 key.color.setHex(orbital?0xffead2:art.key);
 key.intensity=rig.power;
 hemisphere.color.setHex(rig.sky);
 hemisphere.groundColor.setHex(rig.ground);
 ambient.intensity=rig.ambient;
 const [x,y,z,watts]=rig.fill;
 fill.position.set(x,y,z);
 fill.color.setHex(rig.rim);
 fill.intensity=watts;
 return rig.fog;
}
