import {defineConfig,normalizePath} from 'vite';
import {fileURLToPath} from 'node:url';
import {localCampaignPlugin} from './scripts/local-campaigns.mjs';

// Anchor exclusions to this checkout. A checkout can itself live inside
// another project's screenshots/ folder when testing a release candidate.
const ignored=['screenshots','original','remake','release','desktop/game','desktop/build','playwright-report']
 .map(dir=>normalizePath(fileURLToPath(new URL('./'+dir,import.meta.url)))+'/**');

// The development server runs inside sandboxed preview environments whose
// hostname is assigned at runtime. Vite 7 otherwise rejects that Host header.
// This only affects `vite dev` / `vite preview`; the production build and the
// static bundle are unchanged.
export default defineConfig({
 plugins:[localCampaignPlugin(fileURLToPath(new URL('./original/',import.meta.url)))],
 // Archived reports and packaged copies also contain HTML. Only the game
 // should be crawled on a cold start, and QA output must not trigger HMR.
 optimizeDeps:{entries:['index.html']},
 server:{
  allowedHosts:true,watch:{ignored},
  fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/original/**','**/remake/**']}
 },
 preview:{allowedHosts:true}
});
