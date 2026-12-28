const {app,BrowserWindow,Menu,protocol,session,dialog}=require('electron');
const {join,extname}=require('node:path');
const {readFile,readdir}=require('node:fs/promises');
const windowZoom=require('./scale.cjs');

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
 win=new BrowserWindow({
  width:1440,height:900,minWidth:800,minHeight:560,show:false,
  backgroundColor:'#080d1b',icon:join(root,'icon.png'),
  webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}
 });
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',(e,destination)=>{
  const url=new URL(destination);
  if(url.protocol!=='chromatron:'||url.host!=='game'||url.pathname!=='/index.html')e.preventDefault();
 });
 win.webContents.on('before-input-event',(event,key)=>{
  if(key.type==='keyDown'&&key.key==='F11'&&!key.isAutoRepeat){
   event.preventDefault();
   win.setFullScreen(!win.isFullScreen());
  }
 });
 function fitInterface(){
  const factor=windowZoom(...win.getContentSize());
  if(Math.abs(win.webContents.getZoomFactor()-factor)>.001)win.webContents.setZoomFactor(factor);
 }
 win.on('resize',fitInterface);
 win.webContents.on('did-finish-load',fitInterface);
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
