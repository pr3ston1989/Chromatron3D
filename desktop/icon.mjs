import {Resvg} from '@resvg/resvg-js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const source=readFileSync(new URL('../public/chromatron.svg',import.meta.url));
const sizes=[16,20,24,32,40,48,64,96,128,256];
const render=width=>new Resvg(source,{fitTo:{mode:'width',value:width}}).render().asPng();
const directory=new URL('build/',import.meta.url);
mkdirSync(directory,{recursive:true});
writeFileSync(new URL('icon.png',directory),render(512));
// ICO directory followed by one transparent PNG per Windows scale.
const header=Buffer.alloc(6+16*sizes.length);
header.writeUInt16LE(1,2);
header.writeUInt16LE(sizes.length,4);
let offset=header.length;
const images=sizes.map((size,i)=>{
 const bytes=render(size),pos=6+16*i;
 header[pos]=header[pos+1]=size%256;
 header.writeUInt16LE(1,pos+4);
 header.writeUInt16LE(32,pos+6);
 header.writeUInt32LE(bytes.length,pos+8);
 header.writeUInt32LE(offset,pos+12);
 offset+=bytes.length;
 return bytes;
});
writeFileSync(new URL('icon.ico',directory),Buffer.concat([header,...images]));
