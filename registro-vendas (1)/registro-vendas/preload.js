// Ponte segura entre a página do app e o Windows (impressão e PDF).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rvDesktop', {
  impressoras: () => ipcRenderer.invoke('rv-impressoras'),
  imprimir: (opcoes) => ipcRenderer.invoke('rv-imprimir', opcoes),
  pdf: (opcoes) => ipcRenderer.invoke('rv-pdf', opcoes),
  imprimirRaw: (opcoes) => ipcRenderer.invoke('rv-raw', opcoes),
  abrirPasta: (opcoes) => ipcRenderer.invoke('rv-abrir-pasta', opcoes),
  escolherPasta: () => ipcRenderer.invoke('rv-escolher-pasta'),
  pastaPadrao: () => ipcRenderer.invoke('rv-pasta-padrao')
});
