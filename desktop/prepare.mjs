import './icon.mjs';
import {build} from 'vite';
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(process.env.CHROMATRON_SOURCE||join(here,'..'));
const output=join(here,'game');
const assets=join(output,'fonts');
await build({root,configFile:false,build:{outDir:output,emptyOutDir:true},logLevel:'warn'});
const css=readFileSync(join(assets,'local.css'),'utf8');
copyFileSync(join(here,'build/icon.png'),join(output,'icon.png'));
const index=join(output,'index.html');
const html=readFileSync(index,'utf8')
 .replace(/<script>([\s\S]*?)<\/script>/,(_,boot)=>{
  writeFileSync(join(output,'startup.js'),boot);
  return '<script src="/startup.js"></script>';
 })
 .replace('/portraits/prism.png','/icon.png');
if(!css||html.includes('<script>')||html.includes('https://fonts.')||readFileSync(join(output,'local-campaigns.js'),'utf8').includes('chromatronLocalCampaigns'))
 throw Error('Expected offline fonts and an empty classic library');
writeFileSync(index,html);
copyFileSync(join(root,'LICENSE'),join(output,'LICENSE.txt'));
copyFileSync(join(here,'../node_modules/three/LICENSE'),join(output,'three-LICENSE.txt'));
