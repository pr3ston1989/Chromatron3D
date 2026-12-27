// Run after changing @fontsource in desktop/package.json. Both the browser
// and the desktop client use the same local Polish and English subsets.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const assets=join(here,'../public/fonts');
mkdirSync(assets,{recursive:true});
let css='/* Local Fontsource subsets. Rebuild with node desktop/sync-fonts.mjs */\n';
for(const [family,weights] of Object.entries({
 'barlow-condensed':[500,600,700,800],rajdhani:[500,600,700],'space-grotesk':[400,500,600,700]
})){
 const directory=join(here,'node_modules','@fontsource',family);
 copyFileSync(join(directory,'LICENSE'),join(assets,family+'-LICENSE.txt'));
 for(const weight of weights){
  const rules=readFileSync(join(directory,weight+'.css'),'utf8').match(/@font-face\s*\{[^}]+\}/g);
  for(const subset of ['latin-ext','latin']){
   const name=family+'-'+subset+'-'+weight+'-normal.woff2';
   const rule=rules.find(s=>s.includes(name));
   if(!rule)throw Error('Missing local typeface '+name);
   copyFileSync(join(directory,'files',name),join(assets,name));
   css+=rule.replace(/src:[^;]+;/,"src: url("+name+") format('woff2');")+'\n';
  }
 }
}
writeFileSync(join(assets,'local.css'),css);
