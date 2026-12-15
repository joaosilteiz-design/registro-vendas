// Registro de Vendas — app de computador (Electron)
const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');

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
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js') }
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
  // F10 = nova venda (no Windows o F10 normalmente ativa o menu; aqui ele é capturado antes)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F10' && !input.alt && !input.control && !input.meta) {
      e.preventDefault();
      cmd('novaVenda');
    }
  });
  win.on('closed', () => { win = null; });
}

// ===== Impressão da notinha =====
ipcMain.handle('rv-impressoras', async (e) => {
  try { return (await e.sender.getPrintersAsync()).map(p => ({ name: p.name, displayName: p.displayName, isDefault: !!p.isDefault })); }
  catch { return []; }
});
ipcMain.handle('rv-imprimir', (e, o) => new Promise((resolve) => {
  o = o || {};
  const papel = ['80', '58', 'a4'].includes(o.papel) ? o.papel : '80';
  const alturaPx = Math.min(Math.max(Number(o.alturaPx) || 400, 100), 20000);
  const opts = {
    silent: !!o.silent,
    printBackground: true,
    deviceName: typeof o.impressora === 'string' ? o.impressora : '',
    margins: { marginType: papel === 'a4' ? 'default' : 'none' },
    pageSize: papel === 'a4' ? 'A4' : { width: Math.round((Number(o.larguraMm) >= 40 && Number(o.larguraMm) <= 80 ? Number(o.larguraMm) : (papel === '58' ? 48 : 72)) * 1000), height: Math.round(alturaPx * 25400 / 96) + 2000 }
  };
  if (!opts.deviceName) delete opts.deviceName;
  e.sender.print(opts, (ok, erro) => resolve({ ok, erro: erro || '' }));
}));

// ===== Impressão rápida: texto ESC/POS direto no spooler do Windows (modo RAW) =====
const { spawn } = require('child_process');
const RV_CS = 'using System;using System.Runtime.InteropServices;public class RvRaw{[StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]public class DI{[MarshalAs(UnmanagedType.LPWStr)]public string n;[MarshalAs(UnmanagedType.LPWStr)]public string o;[MarshalAs(UnmanagedType.LPWStr)]public string t;}[DllImport("winspool.drv",CharSet=CharSet.Unicode,SetLastError=true)]static extern bool OpenPrinter(string p,out IntPtr h,IntPtr d);[DllImport("winspool.drv",SetLastError=true)]static extern bool ClosePrinter(IntPtr h);[DllImport("winspool.drv",CharSet=CharSet.Unicode,SetLastError=true)]static extern int StartDocPrinter(IntPtr h,int l,[In,MarshalAs(UnmanagedType.LPStruct)] DI di);[DllImport("winspool.drv",SetLastError=true)]static extern bool EndDocPrinter(IntPtr h);[DllImport("winspool.drv",SetLastError=true)]static extern bool StartPagePrinter(IntPtr h);[DllImport("winspool.drv",SetLastError=true)]static extern bool EndPagePrinter(IntPtr h);[DllImport("winspool.drv",SetLastError=true)]static extern bool WritePrinter(IntPtr h,byte[] b,int c,out int w);public static string Send(string p,string b64){byte[] d=Convert.FromBase64String(b64);IntPtr h;if(!OpenPrinter(p,out h,IntPtr.Zero))return "RVERR impressora nao encontrada ("+Marshal.GetLastWin32Error()+")";try{DI di=new DI();di.n="Registro de Vendas";di.o=null;di.t="RAW";if(StartDocPrinter(h,1,di)==0)return "RVERR StartDoc "+Marshal.GetLastWin32Error();StartPagePrinter(h);int w;bool ok=WritePrinter(h,d,d.Length,out w);EndPagePrinter(h);EndDocPrinter(h);return ok?"RVOK":"RVERR WritePrinter "+Marshal.GetLastWin32Error();}finally{ClosePrinter(h);}}}';
let rvPs = null, rvBuf = '', rvFila = [], rvErro = '';
function rvPsIniciar() {
  if (process.platform !== 'win32' || rvPs) return;
  try {
    rvPs = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-NoExit', '-Command', '-'], { windowsHide: true });
  } catch (e) { rvPs = null; rvErro = String(e && e.message || e); return; }
  rvBuf = ''; rvErro = '';
  rvPs.stdout.setEncoding('utf8');
  rvPs.stdout.on('data', (d) => {
    rvBuf += d; let i;
    while ((i = rvBuf.indexOf('\n')) >= 0) {
      const l = rvBuf.slice(0, i).trim(); rvBuf = rvBuf.slice(i + 1);
      if (/^RV(OK|ERR)/.test(l)) { const j = rvFila.shift(); if (j) { clearTimeout(j.t); j.cb(l); } }
    }
  });
  rvPs.stderr.on('data', (d) => { rvErro = String(d).slice(0, 300); });
  rvPs.on('error', (e) => { rvErro = String(e && e.message || e); });
  rvPs.on('exit', () => { rvPs = null; rvFila.splice(0).forEach((j) => { clearTimeout(j.t); j.cb('RVERR ' + (rvErro || 'PowerShell fechou')); }); });
  rvEnviar("try{Add-Type -TypeDefinition '" + RV_CS + "';[Console]::Out.WriteLine('RVOK pronto')}catch{[Console]::Out.WriteLine('RVERR '+$_.Exception.Message)};[Console]::Out.Flush()", 30000, () => {});
}
function rvEnviar(cmd, ms, cb) {
  const job = { cb, t: setTimeout(() => {
    const k = rvFila.indexOf(job); if (k >= 0) rvFila.splice(k, 1);
    cb('RVERR a impressora nao respondeu');
    try { rvPs && rvPs.kill(); } catch (e) {}
  }, ms) };
  rvFila.push(job);
  rvPs.stdin.write(cmd + '\n');
}
ipcMain.handle('rv-raw', async (e, o) => {
  o = o || {};
  if (process.platform !== 'win32') return { ok: false, erro: 'so funciona no Windows' };
  let nome = typeof o.impressora === 'string' ? o.impressora : '';
  if (!nome) { try { const L = await e.sender.getPrintersAsync(); const d = L.find((p) => p.isDefault); nome = d ? d.name : ''; } catch (err) {} }
  if (!nome) return { ok: false, erro: 'nenhuma impressora padrao' };
  rvPsIniciar();
  if (!rvPs) return { ok: false, erro: rvErro || 'PowerShell indisponivel' };
  const b64 = Buffer.from(String(o.texto || ''), 'latin1').toString('base64');
  return new Promise((resolve) => {
    rvEnviar("try{[Console]::Out.WriteLine([RvRaw]::Send('" + nome.replace(/'/g, "''") + "','" + b64 + "'))}catch{[Console]::Out.WriteLine('RVERR '+$_.Exception.Message)};[Console]::Out.Flush()", 20000,
      (l) => resolve(l.startsWith('RVOK') ? { ok: true } : { ok: false, erro: l.replace(/^RVERR\s*/, '') }));
  });
});
app.on('will-quit', () => { try { rvPs && rvPs.kill(); } catch (e) {} });

// ===== Salvar PDF (orçamento / garantia) =====
// PDFs: salvos sozinhos numa pasta por cliente (ex.: Documentos\Registro de Vendas\FULANO\Orcamento 0012 - 15-12-2026.pdf)
const limpaNome = (t, max) => String(t || '').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, max || 80);
const pastaBase = (o) => { const b = o && o.base && fs.existsSync(String(o.base)) ? String(o.base) : path.join(app.getPath('documents'), 'Registro de Vendas'); return b; };
const pastaCliente = (o) => path.join(pastaBase(o), limpaNome(o && o.cliente, 80) || 'Sem cliente');
ipcMain.handle('rv-pdf', async (e, o) => {
  try {
    const w = BrowserWindow.fromWebContents(e.sender);
    let nome = limpaNome((o && o.nome) || 'documento', 120); if (!/\.pdf$/i.test(nome)) nome += '.pdf';
    const dados = await e.sender.printToPDF({ pageSize: 'A4', printBackground: true, preferCSSPageSize: true });
    let destino;
    if (o && o.cliente !== undefined && !o.perguntar) {
      const dir = pastaCliente(o); fs.mkdirSync(dir, { recursive: true });
      destino = path.join(dir, nome);
      if (fs.existsSync(destino)) { const b = nome.replace(/\.pdf$/i, ''); let n = 2; while (fs.existsSync(path.join(dir, b + ' (' + n + ').pdf'))) n++; destino = path.join(dir, b + ' (' + n + ').pdf'); }
    } else {
      const r = await dialog.showSaveDialog(w, { title: 'Salvar PDF', defaultPath: path.join(o && o.cliente !== undefined ? pastaCliente(o) : app.getPath('documents'), nome), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
      if (r.canceled || !r.filePath) return { ok: false, erro: '' };
      destino = r.filePath; fs.mkdirSync(path.dirname(destino), { recursive: true });
    }
    fs.writeFileSync(destino, dados);
    if (o && o.depois === 'pasta') shell.showItemInFolder(destino); else if (!(o && o.depois === 'nada')) shell.openPath(destino).catch(() => {});
    return { ok: true, caminho: destino };
  } catch (err) { return { ok: false, erro: String(err && err.message || err) }; }
});
ipcMain.handle('rv-abrir-pasta', async (e, o) => {
  try { const dir = o && o.cliente !== undefined ? pastaCliente(o) : pastaBase(o); fs.mkdirSync(dir, { recursive: true }); const er = await shell.openPath(dir); return er ? { ok: false, erro: er } : { ok: true, caminho: dir }; }
  catch (err) { return { ok: false, erro: String(err && err.message || err) }; }
});
ipcMain.handle('rv-escolher-pasta', async (e) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showOpenDialog(w, { title: 'Escolha a pasta onde os PDFs dos clientes vão ficar', properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths[0] ? { ok: false } : { ok: true, caminho: r.filePaths[0] };
});
ipcMain.handle('rv-pasta-padrao', async () => ({ caminho: path.join(app.getPath('documents'), 'Registro de Vendas') }));

const telas = [
  ['Início', 'inicio'], ['Vendas', 'vendas'], ['A receber', 'receber'], ['Caixa do dia', 'caixa'], ['Garantias', 'garantias'], ['Devoluções', 'devolucoes'],
  ['Orçamentos', 'orcamentos'], ['Clientes', 'clientes'], ['Produtos', 'produtos'], ['Relatório do mês', 'relatorio'], ['Ajustes', 'ajustes']
];

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Arquivo', submenu: [
    { label: 'Nova venda', accelerator: 'F10', registerAccelerator: false, click: () => cmd('novaVenda') },
    { label: 'Nova garantia', accelerator: 'CmdOrCtrl+G', click: () => cmd('novaGar') },
    { label: 'Novo orçamento', accelerator: 'CmdOrCtrl+O', click: () => cmd('novoOrc') },
    { label: 'Novo cliente', accelerator: 'CmdOrCtrl+K', click: () => cmd('novoCli') },
    { label: 'Novo produto', click: () => cmd('novoProd') },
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
  { label: 'Ir para', submenu: telas.map(([label, k], i) => (i < 9 ? { label, accelerator: 'CmdOrCtrl+' + (i + 1), click: () => cmd(k) } : { label, click: () => cmd(k) })) },
  { label: 'Ajuda', submenu: [
    { label: 'Verificar atualizações', click: () => verificar(true) },
    { label: 'Sobre', click: () => dialog.showMessageBox(win, { type: 'info', title: 'Registro de Vendas', message: 'Registro de Vendas', detail: 'Versão ' + app.getVersion() }) }
  ]},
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
// ===== Atualização automática (pelas Releases do GitHub) =====
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
let avisarSemNovidade = false;
function verificar(manual) {
  if (!app.isPackaged) { if (manual) dialog.showMessageBox(win, { message: 'A verificação de atualização só funciona no programa instalado.' }); return; }
  avisarSemNovidade = !!manual;
  autoUpdater.checkForUpdates().catch((err) => {
    if (manual) dialog.showMessageBox(win, { type: 'warning', title: 'Atualização', message: 'Não foi possível verificar atualizações agora.', detail: 'Detalhe técnico (mande um print para o suporte):\n' + String((err && (err.stack || err.message)) || err).slice(0, 700) });
  });
}
autoUpdater.on('error', (err) => { console.error('autoUpdater', err); });
autoUpdater.on('update-not-available', () => {
  if (avisarSemNovidade) dialog.showMessageBox(win, { type: 'info', message: 'Você já está na versão mais nova (' + app.getVersion() + ').' });
  avisarSemNovidade = false;
});
autoUpdater.on('update-available', (info) => {
  if (win) win.webContents.executeJavaScript(`window.__toast && window.__toast(${JSON.stringify('Baixando a versão ' + info.version + '…')})`).catch(() => {});
});
autoUpdater.on('update-downloaded', (info) => {
  dialog.showMessageBox(win, {
    type: 'info', buttons: ['Reiniciar agora', 'Depois'], defaultId: 0, cancelId: 1,
    title: 'Atualização pronta',
    message: 'A versão ' + info.version + ' do Registro de Vendas foi baixada.',
    detail: 'Reinicie para usar a versão nova. Se escolher "Depois", ela será instalada quando você fechar o programa.'
  }).then((r) => { if (r.response === 0) autoUpdater.quitAndInstall(); });
});

app.whenReady().then(() => {
  criarJanela();
  setTimeout(rvPsIniciar, 2500);
  setTimeout(() => verificar(false), 5000);
  setInterval(() => verificar(false), 4 * 60 * 60 * 1000);
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) criarJanela(); });
