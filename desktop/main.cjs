const {app,BrowserWindow,Menu,protocol,session,dialog,ipcMain,screen,shell}=require('electron');
const {cpus,totalmem}=require('node:os');
const {join,extname,dirname}=require('node:path');
const {writeFileSync}=require('node:fs');
const {readFile,readdir,open}=require('node:fs/promises');
const windowZoom=require('./scale.cjs');
const {windowBounds}=require('./display.cjs');

protocol.registerSchemesAsPrivileged([{
 scheme:'chromatron',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}
}]);
const root=join(__dirname,'game');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
 '.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp',
 '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg',
 '.woff2':'font/woff2','.woff':'font/woff','.json':'application/json','.svg':'image/svg+xml'};
async function mountGame(){
 // Only serve the packaged assets, never a path supplied by the renderer.
 const files=new Map();
 for(const path of await readdir(root,{recursive:true})){
  const mime=types[extname(path)];
  if(mime)files.set('/'+path.replaceAll('\\','/'),{file:join(root,path),mime});
 }
 protocol.handle('chromatron',async request=>{
  const url=new URL(request.url);
  const entry=url.host==='game'&&request.method==='GET'&&files.get(url.pathname);
  if(!entry)return new Response('Not found',{status:404});
  return new Response(await readFile(entry.file),{headers:{
   'Content-Type':entry.mime,
   'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-src 'none'"
  }});
 });
}
let win;
async function start(){
 await app.whenReady();
 app.setAppUserModelId('io.github.pr3ston1989.chromatron');
 Menu.setApplicationMenu(null);
 await mountGame();
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},
  (_details,done)=>done({cancel:true}));
 session.defaultSession.setPermissionRequestHandler((_contents,permission,done)=>done(permission==='fullscreen'));
 const settings=join(app.getPath('userData'),'display.json');
 let saved;
 try{saved=JSON.parse(await readFile(settings,'utf8'))}catch{/* First run. */}
 const display=Number.isSafeInteger(saved?.x)&&Number.isSafeInteger(saved?.y)?
  screen.getDisplayNearestPoint({x:saved.x,y:saved.y}):screen.getPrimaryDisplay();
 const {fullscreen,...bounds}=windowBounds(saved,display.workArea);
 const initial=fullscreen?display.bounds:saved?.maximized?display.workArea:bounds;
 const scales=[90,100,110,120,125];
 let scale=scales.includes(saved?.scale)?saved.scale:100;
 win=new BrowserWindow({
  ...bounds,minWidth:Math.min(display.workArea.width,980),minHeight:Math.min(display.workArea.height,560),show:false,
  backgroundColor:'#080d1b',icon:join(root,'icon.png'),
  webPreferences:{preload:join(__dirname,'preload.cjs'),zoomFactor:windowZoom(initial.width,initial.height,scale),
   contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}
 });
 let normal=bounds,maximized=saved?.maximized===true;
 function rememberWindow(){
  if(win.isMinimized()||win.isFullScreen())return;
  maximized=win.isMaximized();
  if(!maximized)normal=win.getNormalBounds();
 }
 function toggle(){
  rememberWindow();
  win.setFullScreen(!win.isFullScreen());
  return win.isFullScreen();
 }
 function trusted(event){
  return !win.isDestroyed()&&event.sender===win.webContents&&event.senderFrame===win.webContents.mainFrame&&
   event.senderFrame?.url.split('?')[0]==='chromatron://game/index.html';
 }
 // A portable copy can carry a separate private data file. No renderer
 // filenames, executable code or directories outside this fixed location.
 ipcMain.handle('game:library',async e=>{
  if(!trusted(e)||!app.isPackaged)return null;
  let file;
  try{
   file=await open(join(dirname(process.execPath),'Library','chromatron-private.json'),'r');
   const stat=await file.stat();
   if(!stat.isFile()||stat.size>2*1024*1024)return null;
   const data=JSON.parse(await file.readFile('utf8'));
   return data?.format==='chromatron-private-v1'?data:null;
  }catch{return null}
  finally{await file?.close().catch(()=>{})}
 });
 ipcMain.handle('game:display',e=>trusted(e)?{full:win.isFullScreen(),version:app.getVersion(),scale,
  cpu:cpus()[0]?.model?.trim(),ram:Math.round(totalmem()/1073741824)}:null);
 ipcMain.on('game:scale',(e,value)=>{
  if(!trusted(e)||!scales.includes(value))return;
  scale=value;fitInterface();
 });
 ipcMain.on('game:show-file',e=>{if(trusted(e))shell.showItemInFolder(process.execPath)});
 ipcMain.handle('game:toggle',e=>trusted(e)&&toggle());
 ipcMain.on('game:progress',(event,value)=>{
  if(trusted(event)&&Number.isInteger(value)&&value>=0&&value<=100)
   win.setProgressBar(value===100?-1:value/100);
 });
 ipcMain.on('game:exit',e=>{if(trusted(e))win.close()});
 win.on('close',()=>{
  rememberWindow();
  try{writeFileSync(settings,JSON.stringify({...normal,maximized,scale,fullscreen:win.isFullScreen()}))}
  catch(error){console.warn('Could not save display settings',error.message)}
 });
 for(const change of ['enter-full-screen','leave-full-screen']){
  win.on(change,()=>{
   fitInterface();
   win.webContents.send('game:mode',win.isFullScreen());
  });
 }
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',(e,destination)=>{
  const url=new URL(destination);
  if(url.protocol!=='chromatron:'||url.host!=='game'||url.pathname!=='/index.html')e.preventDefault();
 });
 function fitInterface(){
  if(win.isMinimized())return;
  const factor=windowZoom(...win.getContentSize(),scale);
  if(Math.abs(win.webContents.getZoomFactor()-factor)>.001)win.webContents.setZoomFactor(factor);
 }
 // Lay out the first document at the target bounds. Showing the normal
 // window first would briefly expose a smaller splash and resize the GPU.
 if(maximized)win.maximize();
 if(fullscreen)win.setFullScreen(true);
 fitInterface();
 win.on('resize',fitInterface);
 win.once('ready-to-show',()=>win.show());
 await win.loadURL('chromatron://game/index.html');
}
if(!app.requestSingleInstanceLock())app.quit();
else{
 app.on('second-instance',()=>{
  if(!win||win.isDestroyed())return;
  if(win.isMinimized())win.restore();
  win.show();win.focus();
 });
 app.on('window-all-closed',()=>app.quit());
 start().catch(error=>{
  dialog.showErrorBox('Chromatron Reborn',error.message);
  app.exit(1);
 });
}
