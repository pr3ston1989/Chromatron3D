import {defineConfig,devices} from '@playwright/test';
const port=Number(process.env.CHROMATRON_TEST_PORT||4173);
const baseURL='http://127.0.0.1:'+port;
export default defineConfig({
 testDir:'./e2e',
 // Browser tests still check real Three.js rendering. Allow CI's software
 // rasterizer a larger scheduling budget without changing local feedback.
 timeout:process.env.CI?150000:45000,
 expect:{timeout:process.env.CI?30000:10000},
 fullyParallel:false,
 // SwiftShader shares the runner's CPU across all browser processes.
 workers:process.env.CI?1:undefined,
 retries:process.env.CI?1:0,
 reporter:process.env.CI?[['list'],['html',{open:'never',outputFolder:'playwright-report'}]]:'list',
 use:{
  baseURL,
  // Avoid recording a second video stream on the software WebGL renderer.
  // Keep failed screenshots and a detailed retry trace with DOM snapshots.
  trace:process.env.CI?{mode:'on-first-retry',screenshots:false,snapshots:true}:'retain-on-failure',
  screenshot:'only-on-failure',
  launchOptions:{executablePath:process.env.CHROMATRON_CHROME_PATH,
   args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 },
 projects:[{name:'chromium',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}}}],
 webServer:{
  command:'npm run dev -- --host 127.0.0.1 --port '+port+' --strictPort',
  url:baseURL,
  reuseExistingServer:!process.env.CI,
  timeout:120000
 }
});
