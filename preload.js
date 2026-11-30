// Ponte segura entre a página do app e o Windows (só impressão).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rvDesktop', {
  impressoras: () => ipcRenderer.invoke('rv-impressoras'),
  imprimir: (opcoes) => ipcRenderer.invoke('rv-imprimir', opcoes)
});
