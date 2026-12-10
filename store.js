const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const file = () => path.join(app.getPath('userData'), 'zontas-settings.json');

const defaults = {
  licenseKey: null,
  msRefresh: null,
  ram: 4096,
  javaPath: '',
  installedModVersion: null,
  closeOnLaunch: false,
  accent: 'sky',
  lang: 'ru',
  ownsGame: false,
  authMode: null,
  offlineNick: 'Player'
};

let cache = null;

function load() {
  if (cache) return cache;
  try {
    cache = { ...defaults, ...JSON.parse(fs.readFileSync(file(), 'utf8')) };
  } catch {
    cache = { ...defaults };
  }
  return cache;
}

function save() {
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(cache, null, 2));
}

module.exports = {
  get: (k) => load()[k],
  all: () => ({ ...load() }),
  set: (k, v) => { load()[k] = v; save(); }
};
