// Registro de Vendas — app de computador (Electron)
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;

function cmd(c) {
  if (win) win.webContents.executeJavaScript(`window.__cmd && window.__cmd(${JSON.stringify(c)})`).catch(() => {});
}

function criarJanela() {
  win = new BrowserWindow({
    width: 1280, height: 840, minWidth: 760, minHeight: 560,
    title: 'Registro de Vendas',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#151312',
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.once('ready-to-show', () => { win.maximize(); win.show(); });

  // Links (WhatsApp etc.) abrem no navegador padrão
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//i.test(url)) shell.openExternal(url); }
  });
  win.on('closed', () => { win = null; });
}

const telas = [
  ['Início', 'inicio'], ['Vendas', 'vendas'], ['Estoque', 'estoque'], ['Clientes', 'clientes'],
  ['A receber', 'receber'], ['Despesas', 'despesas'], ['Relatórios', 'relatorios'], ['Ajustes', 'ajustes']
];

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Arquivo', submenu: [
    { label: 'Nova venda', accelerator: 'CmdOrCtrl+N', click: () => cmd('novaVenda') },
    { label: 'Nova peça', accelerator: 'CmdOrCtrl+Shift+N', click: () => cmd('novaPeca') },
    { label: 'Novo cliente', click: () => cmd('novoCli') },
    { label: 'Nova despesa', click: () => cmd('novaDesp') },
    { type: 'separator' },
    { label: 'Baixar backup', click: () => cmd('backup') },
    { type: 'separator' },
    { role: 'quit', label: 'Sair' }
  ]},
  { label: 'Editar', submenu: [
    { role: 'undo', label: 'Desfazer' }, { role: 'redo', label: 'Refazer' }, { type: 'separator' },
    { role: 'cut', label: 'Recortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' },
    { role: 'selectAll', label: 'Selecionar tudo' }
  ]},
  { label: 'Ir para', submenu: telas.map(([label, k], i) => ({ label, accelerator: 'CmdOrCtrl+' + (i + 1), click: () => cmd(k) })) },
  { label: 'Exibir', submenu: [
    { role: 'reload', label: 'Recarregar' },
    { role: 'togglefullscreen', label: 'Tela cheia' },
    { type: 'separator' },
    { role: 'zoomIn', label: 'Aumentar zoom' }, { role: 'zoomOut', label: 'Diminuir zoom' }, { role: 'resetZoom', label: 'Zoom normal' },
    { type: 'separator' },
    { role: 'toggleDevTools', label: 'Ferramentas de desenvolvedor' }
  ]}
]));

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(criarJanela);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) criarJanela(); });
