const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('locker',{send:(op,data)=>ipcRenderer.invoke('action',op,data),update:fn=>ipcRenderer.on('update',(_,s)=>fn(s))})
ipcRenderer.on('reset',()=>document.querySelector('form')?.reset())
