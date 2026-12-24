const { app, BrowserWindow, protocol, net, shell } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
const www = path.join(__dirname, 'www');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const outside = url => { if (/^(https?|mailto):/.test(url)) shell.openExternal(url); };
app.whenReady().then(() => {
  protocol.handle('app', req => {
    let file = path.join(www, decodeURIComponent(new URL(req.url).pathname));
    if (file.endsWith(path.sep)) file += 'index.html';
    if (path.relative(www, file).startsWith('..')) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  const win = new BrowserWindow({ width: 1100, height: 760, autoHideMenuBar: true });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('app:') || url.startsWith('blob:')) return { action: 'allow' };
    outside(url); return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app:')) { e.preventDefault(); outside(url); } });
  win.loadURL('app://site/app/index.html');
});
app.on('window-all-closed', () => app.quit());
