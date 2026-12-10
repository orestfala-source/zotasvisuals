const { app, BrowserWindow, ipcMain, shell, dialog, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { Auth } = require('msmc');
const crypto = require('crypto');
const { Authenticator } = require('minecraft-launcher-core');
const api = require('./supabase');
const store = require('./store');
const game = require('./game');
const media = require('./media');
const { getHwid } = require('./hwid');
const workshop = require('./workshop');
const visuals = require('./visuals');
const zacc = require('./zaccount');
const servers = require('./servers');
const tools = require('./tools');
const updater = require('./updater');
const guard = require('./guard');



guard.checkStartup(app);
for (const k of ['_JAVA_OPTIONS', 'JAVA_TOOL_OPTIONS', 'JAVA_OPTS', 'JDK_JAVA_OPTIONS']) delete process.env[k];

let win = null;
let tray = null;
let mc = null;
let offline = null;


const fail = (code, detail) => ({ ok: false, code, detail: detail || null });

const bad = (r) => fail((r && (r.error || (r.code && String(r.code).toLowerCase()))) || 'unknown', r && r.message);
const fromError = (e) => {
  const m = String((e && e.message) || e || '');
  return /^[a-z_]+$/.test(m) ? fail(m) : fail('unknown', m);
};


function createTray() {
  try {
    const img = nativeImage.createFromPath(path.join(__dirname, 'tray.png'));
    tray = new Tray(img);
    tray.setToolTip('Zontas Visuals');
    const show = () => { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Zontas Visuals', enabled: false },
      { type: 'separator' },
      { label: 'Відкрити', click: show },
      { label: 'Вийти', click: () => app.quit() }
    ]));
    tray.on('click', show);
  } catch (e) {
    console.error('[tray]', e);
  }
}


function hardenWindow(w) {
  if (!app.isPackaged) return;
  const wc = w.webContents;

  wc.on('devtools-opened', () => { try { wc.closeDevTools(); } catch {} });

  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });

  wc.on('before-input-event', (e, input) => {
    const k = (input.key || '').toLowerCase();
    if (input.type !== 'keyDown') return;
    if (k === 'f12') return e.preventDefault();
    if (input.control && input.shift && (k === 'i' || k === 'j' || k === 'c')) return e.preventDefault();
    if (input.control && (k === 'r' || k === 'u' || k === 'w')) return e.preventDefault();
    if (k === 'f5') return e.preventDefault();
  });
  wc.on('context-menu', (e) => e.preventDefault());
}


function antiDebug() {
  if (!app.isPackaged) return;
  const dbg = guard.debuggerPresent();
  if (dbg) { try { app.quit(); } catch {} return; }
  guard.watch(app);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 720,
    minWidth: 980,
    minHeight: 620,
    frame: false,
    backgroundColor: '#0c0a14',
    show: false,
    title: 'Zontas Visuals',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
      spellcheck: false
    }
  });
  hardenWindow(win);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  const applyShape = () => {
    if (!win || win.isDestroyed()) return;
    const [w, h] = win.getSize();
    win.setShape(win.isMaximized() ? [{ x: 0, y: 0, width: w, height: h }] : roundedShape(w, h, CORNER));
  };
  win.on('resize', applyShape);

  win.on('minimize', () => emit('win:minimized', true));
  win.on('restore', () => emit('win:minimized', false));
  win.on('hide', () => emit('win:minimized', true));
  win.on('show', () => emit('win:minimized', false));
  win.once('ready-to-show', () => {
    applyShape();
    win.show();
  });
}


const CORNER = 16;
function roundedShape(w, h, r) {
  const rects = [];
  for (let y = 0; y < r; y++) {
    const dx = Math.ceil(r - Math.sqrt(r * r - (r - y - 0.5) ** 2));
    rects.push({ x: dx, y, width: w - 2 * dx, height: 1 });
    rects.push({ x: dx, y: h - 1 - y, width: w - 2 * dx, height: 1 });
  }
  rects.push({ x: 0, y: r, width: w, height: h - 2 * r });
  return rects;
}

const emit = (channel, payload) => win && !win.isDestroyed() && win.webContents.send(channel, payload);

function profile() {
  if (mc) return { name: mc.profile.name, uuid: mc.profile.id, offline: false };
  if (offline) return { name: offline.name, uuid: offline.uuid, offline: true };
  return null;
}
const currentAuth = () => (mc ? mc.mclc() : offline ? offline.auth : null);


function offlineUuid(name) {
  const b = crypto.createHash('md5').update('OfflinePlayer:' + name).digest();
  b[6] = (b[6] & 0x0f) | 0x30;
  b[8] = (b[8] & 0x3f) | 0x80;
  return b.toString('hex');
}
async function loginOffline(name) {
  const auth = await Authenticator.getAuth(name);
  const uuid = offlineUuid(name);
  auth.uuid = uuid;
  auth.name = name;
  offline = { name, uuid, auth };
  mc = null;
  store.set('authMode', 'offline');
  store.set('offlineNick', name);
}


function defaultLang() {
  const l = (app.getLocale() || '').slice(0, 2).toLowerCase();
  return ['uk', 'ru', 'en', 'pl'].includes(l) ? l : 'uk';
}




const WATCH_MS = 3000;

const TRANSIENT = new Set(['network', 'server_error', 'unknown']);

let watchTimer = null;
let watchToken = 0;
let revokedSeq = 0;
let session = null;

async function verifyLicense(key) {
  if (!key) return fail('no_key');
  try {
    const r = await api.check(key, getHwid());
    return r && r.ok ? r : bad(r);
  } catch (e) {
    return fromError(e);
  }
}

function stopWatch() {
  watchToken++;
  if (watchTimer) clearInterval(watchTimer);
  watchTimer = null;
}


function kick(code) {
  const reason = code || 'not_found';
  revokedSeq++;
  stopWatch();
  store.set('licenseKey', null);
  try { game.stop(); } catch (e) {                                  }

  try {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  } catch (e) {              }
  emit('license:revoked', { code: reason });
}

function startWatch() {
  stopWatch();
  const token = watchToken;
  watchTimer = setInterval(async () => {
    if (token !== watchToken) return;
    const key = store.get('licenseKey');
    if (!key) return kick('no_key');
    const r = await verifyLicense(key);
    if (token !== watchToken) return;
    if (r.ok) return;
    if (TRANSIENT.has(r.code)) return;
    kick(r.code || 'not_found');
  }, WATCH_MS);
}

ipcMain.handle('license:status', async () => {
  const key = store.get('licenseKey');
  if (!key) {
    stopWatch();
    return fail(null);
  }
  const r = await verifyLicense(key);
  if (!r.ok) {
    if (!TRANSIENT.has(r.code)) store.set('licenseKey', null);
    stopWatch();
    return r;
  }
  startWatch();
  return { ...r, key };
});

ipcMain.handle('license:activate', async (_e, key) => {
  key = String(key || '').trim().toUpperCase();
  if (!key) return fail('no_key');
  try {
    const r = await api.activate(key, getHwid());
    if (!r.ok) return bad(r);

    if (zacc.current()) {
      const b = await zacc.bindKey(key, getHwid(), (profile() || {}).name);
      if (!b.ok && b.code === 'key_other_account') return fail('key_other_account');
    }
    store.set('licenseKey', key);
    store.set('skippedKey', false);
    startWatch();
    return { ...r, key };
  } catch (e) {
    return fromError(e);
  }
});

ipcMain.handle('license:logout', () => {
  stopWatch();
  store.set('licenseKey', null);
  return true;
});




ipcMain.handle('auth:restore', async () => {
  const saved = store.get('msRefresh');
  if (saved && store.get('authMode') === 'microsoft') {
    try {
      const xbox = await new Auth('select_account').refresh(saved);
      mc = await xbox.getMinecraft();
      store.set('msRefresh', xbox.save());
      return profile();
    } catch {
      store.set('msRefresh', null);
    }
  }
  const nick = store.get('offlineNick');
  if (nick) {
    try {
      await loginOffline(nick);
      return profile();
    } catch {
      return null;
    }
  }
  return null;
});

ipcMain.handle('auth:login', async () => {
  try {
    const auth = new Auth('select_account');
    const xbox = await auth.launch('electron', {
      width: 500, height: 650, resizable: false, title: 'Microsoft', autoHideMenuBar: true
    });
    mc = await xbox.getMinecraft();
    offline = null;
    store.set('msRefresh', xbox.save());
    store.set('ownsGame', true);
    store.set('authMode', 'microsoft');
    return { ok: true, profile: profile() };
  } catch (e) {
    const msg = String(e && (e.message || e));
    if (/cancel|gui\.closed/i.test(msg)) return fail(null);
    if (/notOwned|NOT_OWNED|entitlement/i.test(msg)) return fail('not_owned');
    return fail('login_failed', msg);
  }
});

ipcMain.handle('auth:offline', async (_e, name) => {
  name = String(name || '').trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return fail('invalid_nickname');
  try {
    await loginOffline(name);
    return { ok: true, profile: profile() };
  } catch (e) {
    return fromError(e);
  }
});

ipcMain.handle('auth:logout', () => {
  mc = null;
  offline = null;
  store.set('msRefresh', null);
  store.set('authMode', null);
  return true;
});


ipcMain.handle('build:latest', async () => {
  const key = store.get('licenseKey');
  if (!key) return fail('no_key');
  try {
    const r = await api.latestBuild(key, getHwid());
    return r.ok ? r : bad(r);
  } catch (e) {
    return fromError(e);
  }
});


ipcMain.handle('cosmetics:list', async () => {
  try {
    const all = await api.listCosmetics();
    const p = profile();
    const mine = p ? await api.playerCosmetics(p.name) : [];
    return { ok: true, all, mine };
  } catch (e) {
    return fromError(e);
  }
});

ipcMain.handle('cosmetics:set', async (_e, slot, cosmeticId) => {
  const p = profile();
  if (!p) return fail('need_login');
  if (!store.get('licenseKey')) return fail('need_key');
  try {
    const r = await api.setCosmetic(
      store.get('licenseKey'), getHwid(), p.name, p.uuid, slot, cosmeticId || null
    );
    return r.ok ? r : bad(r);
  } catch (e) {
    return fromError(e);
  }
});



const PROFILES = {
  zontas: { mc: '1.21.11', kind: 'zontas' },
  'fabric-1.21.11': { mc: '1.21.11', kind: 'fabric' },
  'fabric-1.21.4': { mc: '1.21.4', kind: 'fabric' },
  'fabric-1.20.1': { mc: '1.20.1', kind: 'fabric' }
};
const profOf = (id) => {
  const key = PROFILES[id] ? id : String(id || '').replace(/^vanilla-/, 'fabric-');
  return PROFILES[key] ? { id: key, ...PROFILES[key] } : { id: 'zontas', ...PROFILES.zontas };
};
ipcMain.handle('game:play', async (_e, profileId, server) => {
  const auth = currentAuth();
  if (!auth) return fail('need_login');

  if (!zacc.current()) return fail('zacc_need_login');

  const key = store.get('licenseKey');
  require('./log').log('[play] start profile', profileId || 'zontas', '| key set:', !!key, '| userData:', app.getPath('userData'));
  if (!key) return fail('no_key');
  const lic = await verifyLicense(key);
  require('./log').log('[play] license check:', lic.ok ? 'ok' : (lic.code || 'fail'));
  if (lic.ok) {

    const b = await zacc.bindKey(key, getHwid(), (profile() || {}).name);
    if (!b.ok && (b.code === 'key_other_account' || b.code === 'zacc_need_login')) return fail(b.code);
  }
  if (!lic.ok) {
    if (!TRANSIENT.has(lic.code)) {
      emit('license:revoked', { code: lic.code || 'not_found' });
      store.set('licenseKey', null);
      stopWatch();
    }
    return lic;
  }
  startWatch();

  const prof = profOf(profileId);
  const send = (type, data) => {
    emit(`game:${type}`, data);

    if (type === 'state' && data && data.stage === 'closed' && session) {
      const ms = Math.max(0, Date.now() - session.t);
      if (ms > 15000) {
        const pt = store.get('playtime') || {};
        pt[session.id] = (pt[session.id] || 0) + ms;
        pt.__total = (pt.__total || 0) + ms;
        pt.__last = Date.now();
        store.set('playtime', pt);
      }
      session = null;
    }
  };


  if (store.get('autoBackup')) {
    try { tools.backupAllWorlds(prof); } catch (e) { console.error('[backup]', e); }
  }

  const srv = typeof server === 'string' && /^[A-Za-z0-9.\-:_]{3,120}$/.test(server) ? server : null;
  const seq = revokedSeq;
  const safeMode = !!store.get('safeMode');
  session = { id: prof.id, t: Date.now() };
  try {
    if (prof.kind === 'zontas') {
      const r = await api.latestBuild(key, getHwid());
      const build = r && r.ok ? r.build : null;
      await game.launch({ auth, build, key, hwid: getHwid(), channel: r && r.ok ? r.channel : null, modded: true, mcVersion: prof.mc, server: srv, profileId: prof.id, safeMode }, send);
    } else if (prof.kind === 'fabric') {
      await game.launch({ auth, build: null, fabric: true, profileId: prof.id, mcVersion: prof.mc, server: srv, safeMode }, send);
    } else {
      await game.launch({ auth, build: null, mcVersion: prof.mc, server: srv, profileId: prof.id, safeMode }, send);
    }
    require('./log').log('[play] launched profile', prof.id);
    if (store.get('closeOnLaunch')) setTimeout(() => win && win.minimize(), 4000);

    if (seq !== revokedSeq) {
      game.stop();
      return fail('not_found');
    }
    return { ok: true };
  } catch (e) {
    require('./log').log('[play] failed:', e);
    return fromError(e);
  }
});


const safe = (fn) => async (...a) => { try { return { ok: true, ...(await fn(...a)) }; } catch (e) { return fromError(e); } };
ipcMain.handle('workshop:search', safe((_e, q) => workshop.search({ ...(q || {}), profile: profOf(q && q.profile) })));
ipcMain.handle('workshop:install', safe(async (_e, id, prof, type) => ({ entry: await workshop.install(String(id), profOf(prof), type) })));
ipcMain.handle('workshop:list', safe(async (_e, prof, type) => ({ mods: workshop.list(profOf(prof), type) })));
ipcMain.handle('workshop:toggle', safe(async (_e, file, on, prof, type) => ({ done: workshop.toggle(String(file), !!on, profOf(prof), type) })));
ipcMain.handle('workshop:remove', safe(async (_e, file, prof, type) => ({ done: workshop.remove(String(file), profOf(prof), type) })));
ipcMain.handle('workshop:openDir', (_e, prof, type) => { const d = workshop.dirOf(profOf(prof), ['resourcepack', 'shader'].includes(type) ? type : 'mod'); require('fs').mkdirSync(d, { recursive: true }); return shell.openPath(d); });


ipcMain.handle('visuals:state', safe(async () => visuals.state()));
ipcMain.handle('visuals:setEnabled', safe(async (_e, name, on) => ({ done: visuals.setEnabled(String(name), !!on) })));
ipcMain.handle('visuals:setSettings', safe(async (_e, name, patch) => ({ settings: visuals.setSettings(String(name), patch) })));
ipcMain.handle('visuals:presets', safe(async () => ({ presets: visuals.listPresets() })));
ipcMain.handle('visuals:savePreset', safe(async (_e, name) => ({ name: visuals.savePreset(name) })));
ipcMain.handle('visuals:applyPreset', safe(async (_e, name) => ({ done: visuals.applyPreset(name) })));
ipcMain.handle('visuals:deletePreset', safe(async (_e, name) => ({ done: visuals.deletePreset(name) })));
ipcMain.handle('visuals:exportPreset', safe(async (_e, name) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: `${String(name).replace(/[\\/:*?"<>|]+/g, '')}.zontas.json`, filters: [{ name: 'Zontas preset', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return { done: false };
  return { done: visuals.exportPreset(name, r.filePath) };
}));
ipcMain.handle('visuals:importPreset', safe(async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Zontas preset', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return { name: null };
  return { name: visuals.importPreset(r.filePaths[0]) };
}));
ipcMain.handle('open:buy', () => shell.openExternal(require('./config').SITE_URL + '/#/pricing'));


ipcMain.handle('zacc:restore', safe(async () => ({ account: await zacc.restore() })));
ipcMain.handle('zacc:signIn', safe(async (_e, ident, pass) => ({ account: await zacc.signIn(ident, pass) })));
ipcMain.handle('zacc:signUp', safe(async (_e, email, login, pass) => ({ account: await zacc.signUp(email, login, pass) })));
ipcMain.handle('zacc:logout', safe(async () => ({ done: zacc.logout() })));
ipcMain.handle('zacc:keys', safe(async () => ({ keys: await zacc.myKeys() })));


ipcMain.handle('servers:list', () => servers.list(game.gameRoot()));
ipcMain.handle('servers:ping', (_e, ip) => servers.ping(String(ip || '')).catch(() => null));
ipcMain.handle('news:list', safe(async () => ({ items: (await api.news()) || [] })));


ipcMain.handle('tools:sysinfo', (_e, prof) => tools.systemInfo(profOf(prof)));
ipcMain.handle('tools:java', (_e, prof) => tools.javaInfo(profOf(prof).mc));
ipcMain.handle('tools:conflicts', (_e, prof) => tools.detectConflicts(profOf(prof)));
ipcMain.handle('tools:scan', (_e, prof) => tools.scanClean(profOf(prof)));
ipcMain.handle('tools:clean', (_e, prof, cats) => tools.runClean(profOf(prof), cats || {}));
ipcMain.handle('tools:worlds', (_e, prof) => tools.listWorlds(profOf(prof)));
ipcMain.handle('tools:backupWorld', (_e, prof, name) => tools.backupWorld(profOf(prof), name));
ipcMain.handle('tools:backupAll', (_e, prof) => tools.backupAllWorlds(profOf(prof)));
ipcMain.handle('tools:backups', (_e, prof) => tools.listBackups(profOf(prof)));
ipcMain.handle('tools:restoreBackup', (_e, prof, file) => tools.restoreBackup(profOf(prof), file));
ipcMain.handle('tools:crash', (_e, prof) => tools.analyzeCrash(profOf(prof)));
ipcMain.handle('tools:playtime', () => tools.playtimeStats());
ipcMain.handle('tools:shots', (_e, prof) => tools.listScreenshots(profOf(prof)));
ipcMain.handle('tools:copyShot', (_e, prof, f) => tools.copyScreenshot(profOf(prof), f));
ipcMain.handle('tools:deleteShot', (_e, prof, f) => tools.deleteScreenshot(profOf(prof), f));
ipcMain.handle('tools:rps', (_e, prof) => tools.listResourcePacks(profOf(prof)));
ipcMain.handle('tools:convertRp', (_e, prof, f, mc) => tools.convertResourcePack(profOf(prof), f, mc));
ipcMain.handle('tools:copyOptions', (_e, from, to, groups) => tools.copyOptions(profOf(from), profOf(to), groups || {}));


ipcMain.handle('tools:openPath', (_e, p) => {
  const s = path.resolve(String(p || ''));
  const root = path.resolve(game.gameRoot()) + path.sep;
  if (!s.toLowerCase().startsWith(root.toLowerCase())) return false;
  if (!/\.(png|jpe?g)$/i.test(s)) return false;
  if (!fs.existsSync(s)) return false;
  return shell.openPath(s);
});
ipcMain.handle('tools:exportPack', async (_e, prof) => {
  const p = profOf(prof);
  const r = await dialog.showSaveDialog(win, {
    title: 'Zontas pack',
    defaultPath: `zontas-${p.id}-${new Date().toISOString().slice(0, 10)}.zip`,
    filters: [{ name: 'ZIP', extensions: ['zip'] }]
  });
  if (r.canceled || !r.filePath) return { done: false };
  return { done: true, ...tools.exportModpack(p, r.filePath), path: r.filePath };
});
ipcMain.handle('tools:importPack', async (_e, prof) => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Zontas pack',
    properties: ['openFile'],
    filters: [{ name: 'ZIP', extensions: ['zip'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { done: false };
  return { done: true, ...tools.importModpack(profOf(prof), r.filePaths[0]) };
});


const SETTINGS = ['ram', 'javaPath', 'closeOnLaunch', 'accent', 'lang', 'skippedKey', 'reduceMotion', 'theme', 'profile',
  'jvmPreset', 'jvmCustom', 'processPriority', 'safeMode', 'autoBackup', 'customBg', 'compactMode', 'uiFont', 'cpuWorkers', 'multiCore'];
ipcMain.handle('settings:get', () => {
  const s = store.all();
  return {
    ram: s.ram, javaPath: s.javaPath, closeOnLaunch: s.closeOnLaunch, accent: s.accent,
    lang: s.lang || defaultLang(), gameDir: game.gameRoot(), version: app.getVersion(),
    modVersion: require('./config').MOD_VERSION,
    ownsGame: !!s.ownsGame, offlineNick: s.offlineNick || '', skippedKey: !!s.skippedKey, reduceMotion: !!s.reduceMotion,
    theme: s.theme || null, profile: s.profile || 'zontas',
    jvmPreset: s.jvmPreset || 'default', jvmCustom: s.jvmCustom || '',
    processPriority: s.processPriority !== false, safeMode: !!s.safeMode,
    autoBackup: !!s.autoBackup, customBg: s.customBg || '', compactMode: !!s.compactMode,
    uiFont: s.uiFont || 'system',
    cpuWorkers: Number(s.cpuWorkers) || 0, multiCore: s.multiCore !== false,
    cpuLogical: require('os').cpus().length
  };
});
ipcMain.handle('settings:set', (_e, patch) => {
  for (const k of SETTINGS) if (k in patch) store.set(k, patch[k]);
  return true;
});
ipcMain.handle('settings:pickJava', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'java.exe / javaw.exe',
    properties: ['openFile'],
    filters: [{ name: 'Java', extensions: ['exe'] }]
  });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('settings:openGameDir', () => shell.openPath(game.gameRoot()));


ipcMain.handle('boost:status', (_e, prof) => game.boostStatus(profOf(prof).id));
ipcMain.handle('boost:apply', (_e, prof, patch) => game.applyBoost(profOf(prof).id, patch || {}));


ipcMain.handle('settings:pickBg', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Background image',
    properties: ['openFile'],
    filters: [{ name: 'Image', extensions: ['jpg', 'jpeg', 'png', 'webp'] }]
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  store.set('customBg', p);
  return { path: p };
});
ipcMain.handle('settings:bgData', () => {
  const p = store.get('customBg');
  if (!p || !fs.existsSync(p)) return null;
  try {
    const ext = path.extname(p).toLowerCase().replace('.', '');
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const buf = fs.readFileSync(p);
    return { path: p, url: `data:${mime};base64,${buf.toString('base64')}`, bytes: buf.length };
  } catch { return null; }
});
ipcMain.handle('settings:clearBg', () => { store.set('customBg', ''); return true; });


let normalBounds = null;
ipcMain.handle('win:mini', (_e, on) => {
  if (!win || win.isDestroyed()) return false;
  if (on) {
    if (!win.isMaximized()) normalBounds = win.getBounds();
    else { win.unmaximize(); normalBounds = win.getBounds(); }
    win.setMinimumSize(360, 108);
    win.setSize(420, 120, true);
    win.center();
  } else {
    win.setMinimumSize(980, 620);
    const b = normalBounds || { width: 1180, height: 720 };
    win.setSize(b.width, b.height, true);
    win.center();
  }
  win.setResizable(!on);
  return !!on;
});


ipcMain.on('win:minimize', () => win.minimize());
ipcMain.on('win:close', () => win.close());
ipcMain.on('win:maximize', () => { if (win.isMaximized()) win.unmaximize(); else win.maximize(); });
ipcMain.on('open:external', (_e, url) => {

  if (/^https:\/\/(t\.me|telegram\.me|modrinth\.com|zontasvisuals\.vercel\.app|zotas-bot20\.vercel\.app)\//.test(String(url || ''))) shell.openExternal(url);
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  ipcMain.handle('upd:state', () => updater.getState());
  ipcMain.handle('upd:check', () => updater.check());
  ipcMain.handle('upd:install', () => updater.install(() => game.isRunning()));
  app.whenReady().then(() => { antiDebug(); createWindow(); createTray(); media.start(game.gameRoot()); updater.start(emit); });
  app.on('before-quit', () => { stopWatch(); media.stop(); });
  app.on('window-all-closed', () => app.quit());
}
