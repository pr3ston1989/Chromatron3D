// The renderer has no direct filesystem access.
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('chromatronDesktop',{
 library:()=>ipcRenderer.invoke('game:library'),
 display:()=>ipcRenderer.invoke('game:display'),
 scale:value=>ipcRenderer.send('game:scale',value),
 showGame:()=>ipcRenderer.send('game:show-file'),
 progress:value=>ipcRenderer.send('game:progress',value),
 toggle:()=>ipcRenderer.invoke('game:toggle'),
 onDisplay:callback=>{ipcRenderer.on('game:mode',(_event,full)=>callback(full))},
 exit:()=>ipcRenderer.send('game:exit')
});
