import './icon.mjs';
import {build} from 'vite';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(process.env.CHROMATRON_SOURCE||join(here,'..'));
const output=join(here,'game');
const assets=join(output,'fonts');
await build({root,configFile:false,build:{outDir:output,emptyOutDir:true},logLevel:'warn'});
mkdirSync(assets,{recursive:true});
let css='';
for(const [family,weights] of Object.entries({
 'barlow-condensed':[500,600,700,800],rajdhani:[500,600,700],'space-grotesk':[400,500,600,700]
})){
 const directory=join(here,'node_modules','@fontsource',family);
 copyFileSync(join(directory,'LICENSE'),join(assets,family+'-LICENSE.txt'));
 for(const weight of weights){
  const rules=readFileSync(join(directory,weight+'.css'),'utf8').match(/@font-face\s*\{[^}]+\}/g);
  for(const rule of rules.filter(s=>s.includes('-latin-'))){
   css+=rule.replaceAll(/\.\/files\/([\w.-]+)/g,(_,name)=>{
    copyFileSync(join(directory,'files',name),join(assets,name));
    return name;
   })+'\n';
  }
 }
}
writeFileSync(join(assets,'local.css'),css);
copyFileSync(join(here,'build/icon.png'),join(output,'icon.png'));
const index=join(output,'index.html');
const html=readFileSync(index,'utf8')
 .replace(/<script>([\s\S]*?)<\/script>/,(_,boot)=>{
  writeFileSync(join(output,'startup.js'),boot);
  return '<script src="/startup.js"></script>';
 })
 .replace(/<link [^>]*https:\/\/fonts\.[^>]+>/g,'')
 .replace('/portraits/prism.png','/icon.png')
 .replace('</head>','<link rel="stylesheet" href="/fonts/local.css">\n</head>');
if(!css||html.includes('<script>')||html.includes('https://fonts.')||readFileSync(join(output,'local-campaigns.js'),'utf8').includes('chromatronLocalCampaigns'))
 throw Error('Expected offline fonts and an empty classic library');
writeFileSync(index,html);
copyFileSync(join(root,'LICENSE'),join(output,'LICENSE.txt'));
copyFileSync(join(here,'../node_modules/three/LICENSE'),join(output,'three-LICENSE.txt'));
