// Local use only. Leave the installer, app.asar and shared ZIP unchanged.
import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readLocalCampaigns} from './local-campaigns.mjs';
import {portableLibrary} from '../src/portable-library.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const version=JSON.parse(readFileSync(join(root,'desktop/package.json'),'utf8')).version;
const source=join(root,'release','win-unpacked');
const originals=join(root,'original');
const destination=join(originals,'Chromatron-Reborn-'+version);
if(!existsSync(join(source,'Chromatron Reborn.exe')))throw Error('Build the Windows application first.');
if(existsSync(destination))throw Error('Private directory already exists. Existing files were left untouched.');
const data={format:'chromatron-private-v1',freeSelect:true,packs:readLocalCampaigns(originals)};
const json=JSON.stringify(data);
if(!portableLibrary(JSON.parse(json)))throw Error('Expected four complete local games with a verified Archive I.');
cpSync(source,destination,{recursive:true,force:false,errorOnExist:true});
mkdirSync(join(destination,'Library'));
writeFileSync(join(destination,'Library','chromatron-private.json'),json,{flag:'wx'});
console.log('Private copy ready. Keep the entire folder together and do not distribute it.',destination);
