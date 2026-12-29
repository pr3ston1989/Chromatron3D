// A sandboxed renderer can request just these window operations.
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('chromatronDesktop',{
 display:()=>ipcRenderer.invoke('game:display'),
 toggle:()=>ipcRenderer.invoke('game:toggle'),
 onDisplay:callback=>{ipcRenderer.on('game:mode',(_event,full)=>callback(full))},
 exit:()=>ipcRenderer.send('game:exit')
});
