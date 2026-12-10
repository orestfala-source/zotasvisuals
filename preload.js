const { contextBridge, ipcRenderer } = require('electron');

const invoke = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
const on = (ch) => (cb) => {
  const h = (_e, d) => cb(d);
  ipcRenderer.on(ch, h);
  return () => ipcRenderer.removeListener(ch, h);
};

contextBridge.exposeInMainWorld('zontas', {
  license: {
    status: () => invoke('license:status'),
    activate: (key) => invoke('license:activate', key),
    logout: () => invoke('license:logout')
  },
  auth: {
    restore: () => invoke('auth:restore'),
    login: () => invoke('auth:login'),
    offline: (name) => invoke('auth:offline', name),
    logout: () => invoke('auth:logout')
  },
  build: { latest: () => invoke('build:latest') },
  cosmetics: {
    list: () => invoke('cosmetics:list'),
    set: (slot, id) => invoke('cosmetics:set', slot, id)
  },
  game: {
    play: (profile, server) => invoke('game:play', profile, server),
    onState: on('game:state'),
    onProgress: on('game:progress'),
    onRevoked: on('license:revoked')
  },
  settings: {
    get: () => invoke('settings:get'),
    set: (patch) => invoke('settings:set', patch),
    pickJava: () => invoke('settings:pickJava'),
    openGameDir: () => invoke('settings:openGameDir'),
    pickBg: () => invoke('settings:pickBg'),
    bgData: () => invoke('settings:bgData'),
    clearBg: () => invoke('settings:clearBg'),
    mini: (on) => invoke('win:mini', on)
  },
  boost: {
    status: (prof) => invoke('boost:status', prof),
    apply: (prof, patch) => invoke('boost:apply', prof, patch)
  },
  workshop: {
    search: (q) => invoke('workshop:search', q),
    install: (id, prof, type) => invoke('workshop:install', id, prof, type),
    list: (prof, type) => invoke('workshop:list', prof, type),
    toggle: (file, on, prof, type) => invoke('workshop:toggle', file, on, prof, type),
    remove: (file, prof, type) => invoke('workshop:remove', file, prof, type),
    openDir: (prof, type) => invoke('workshop:openDir', prof, type)
  },
  zacc: {
    restore: () => invoke('zacc:restore'),
    signIn: (ident, pass) => invoke('zacc:signIn', ident, pass),
    signUp: (email, login, pass) => invoke('zacc:signUp', email, login, pass),
    logout: () => invoke('zacc:logout'),
    keys: () => invoke('zacc:keys')
  },
  visuals: {
    state: () => invoke('visuals:state'),
    setEnabled: (name, on) => invoke('visuals:setEnabled', name, on),
    setSettings: (name, patch) => invoke('visuals:setSettings', name, patch),
    presets: () => invoke('visuals:presets'),
    savePreset: (name) => invoke('visuals:savePreset', name),
    applyPreset: (name) => invoke('visuals:applyPreset', name),
    deletePreset: (name) => invoke('visuals:deletePreset', name),
    exportPreset: (name) => invoke('visuals:exportPreset', name),
    importPreset: () => invoke('visuals:importPreset'),
    buy: () => invoke('open:buy')
  },
  servers: { list: () => invoke('servers:list'), ping: (ip) => invoke('servers:ping', ip) },
  news: { list: () => invoke('news:list') },
  tools: {
    sysinfo: (prof) => invoke('tools:sysinfo', prof),
    java: (prof) => invoke('tools:java', prof),
    conflicts: (prof) => invoke('tools:conflicts', prof),
    scan: (prof) => invoke('tools:scan', prof),
    clean: (prof, cats) => invoke('tools:clean', prof, cats),
    worlds: (prof) => invoke('tools:worlds', prof),
    backupWorld: (prof, name) => invoke('tools:backupWorld', prof, name),
    backupAll: (prof) => invoke('tools:backupAll', prof),
    backups: (prof) => invoke('tools:backups', prof),
    restoreBackup: (prof, file) => invoke('tools:restoreBackup', prof, file),
    crash: (prof) => invoke('tools:crash', prof),
    playtime: () => invoke('tools:playtime'),
    shots: (prof) => invoke('tools:shots', prof),
    copyShot: (prof, f) => invoke('tools:copyShot', prof, f),
    deleteShot: (prof, f) => invoke('tools:deleteShot', prof, f),
    rps: (prof) => invoke('tools:rps', prof),
    convertRp: (prof, f, mc) => invoke('tools:convertRp', prof, f, mc),
    copyOptions: (from, to, groups) => invoke('tools:copyOptions', from, to, groups),
    openPath: (p) => invoke('tools:openPath', p),
    exportPack: (prof) => invoke('tools:exportPack', prof),
    importPack: (prof) => invoke('tools:importPack', prof)
  },
  onMinimized: on('win:minimized'),
  win: {
    maximize: () => ipcRenderer.send('win:maximize'),
    minimize: () => ipcRenderer.send('win:minimize'),
    close: () => ipcRenderer.send('win:close')
  },
  openExternal: (url) => ipcRenderer.send('open:external', url),
  updater: {
    state: () => invoke('upd:state'),
    check: () => invoke('upd:check'),
    install: () => invoke('upd:install'),
    onState: on('upd:state')
  }
});
