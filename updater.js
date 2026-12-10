


const { app } = require('electron');
const { SITE_URL } = require('./config');

let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) { console.error('[updater] not available', e); }

let state = { stage: 'idle', current: app.getVersion() };
let emitFn = () => {};

function send(s) {
  state = { current: app.getVersion(), ...s };
  emitFn('upd:state', state);
}

function start(emit) {
  emitFn = emit;
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.setFeedURL({ provider: 'generic', url: SITE_URL + '/update' });
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => { if (state.stage !== 'downloading' && state.stage !== 'ready') send({ stage: 'checking' }); });
  autoUpdater.on('update-available', (i) => send({ stage: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('update-not-available', () => send({ stage: 'latest' }));
  autoUpdater.on('download-progress', (p) => send({ stage: 'downloading', version: state.version, percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (i) => send({ stage: 'ready', version: i.version }));
  autoUpdater.on('error', (e) => send({ stage: 'error', message: String((e && e.message) || e).slice(0, 200) }));
  const check = () => { if (state.stage !== 'downloading' && state.stage !== 'ready') autoUpdater.checkForUpdates().catch(() => {}); };
  setTimeout(check, 6000);
  setInterval(check, 30 * 60 * 1000);
}

function check() {
  if (!autoUpdater || !app.isPackaged) return { ok: false, code: 'dev' };
  autoUpdater.checkForUpdates().catch(() => {});
  return { ok: true };
}

function install(isGameRunning) {
  if (!autoUpdater || state.stage !== 'ready') return { ok: false, code: 'not_ready' };
  if (isGameRunning()) return { ok: false, code: 'game_running' };
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return { ok: true };
}

module.exports = { start, check, install, getState: () => state };
