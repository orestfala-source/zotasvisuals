


const fs = require('fs');
const path = require('path');
const game = require('./game');

const cfgDir = () => path.join(game.gameRoot(), 'zontasvisuals', 'configs', 'system');
const cfgPath = () => path.join(cfgDir(), 'autocfg.zontasvisuals');
const presetDir = () => path.join(game.gameRoot(), 'zontasvisuals', 'presets');
const safeName = (n) => String(n || '').trim().replace(/[\\/:*?"<>|]+/g, '').slice(0, 40);

function readConfig() {
  try {
    const j = JSON.parse(fs.readFileSync(cfgPath(), 'utf8'));
    if (!j.modules || typeof j.modules !== 'object') j.modules = {};
    return j;
  } catch {
    return { version: 1, modules: {} };
  }
}

function writeConfig(j) {
  if (game.isRunning()) throw new Error('game_running');
  fs.mkdirSync(cfgDir(), { recursive: true });
  const file = cfgPath();

  if (fs.existsSync(file) && !writeConfig.backedUp) {
    fs.copyFileSync(file, file + '.bak');
    writeConfig.backedUp = true;
  }
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(j, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}


function state() {
  const exists = fs.existsSync(cfgPath());
  const j = readConfig();
  return { exists, running: game.isRunning(), theme: j.theme || null, modules: j.modules };
}

function setEnabled(name, on) {
  const j = readConfig();
  const m = j.modules[name] || (j.modules[name] = { enabled: false, bind: -1, bindMode: 'TOGGLE', settings: {} });
  m.enabled = !!on;
  writeConfig(j);
  return true;
}

function setSettings(name, patch) {
  const j = readConfig();
  const m = j.modules[name] || (j.modules[name] = { enabled: false, bind: -1, bindMode: 'TOGGLE', settings: {} });
  m.settings = m.settings || {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') m.settings[k] = v;
  }
  writeConfig(j);
  return m.settings;
}


function listPresets() {
  try {
    return fs.readdirSync(presetDir()).filter((f) => f.endsWith('.json')).map((f) => {
      const full = path.join(presetDir(), f);
      let count = 0;
      try { count = Object.keys(JSON.parse(fs.readFileSync(full, 'utf8')).modules || {}).length; } catch {}
      return { name: f.replace(/\.json$/, ''), count, mtime: fs.statSync(full).mtimeMs };
    }).sort((a, b) => b.mtime - a.mtime);
  } catch {
    return [];
  }
}

function savePreset(name) {
  const n = safeName(name);
  if (!n) throw new Error('bad_name');
  const j = readConfig();
  fs.mkdirSync(presetDir(), { recursive: true });
  const preset = { format: 'zontas-preset', version: 1, created: Date.now(), theme: j.theme || null, modules: j.modules };
  fs.writeFileSync(path.join(presetDir(), n + '.json'), JSON.stringify(preset, null, 2), 'utf8');
  return n;
}

function applyPresetData(p) {
  if (!p || p.format !== 'zontas-preset' || typeof p.modules !== 'object') throw new Error('bad_preset');
  const j = readConfig();
  for (const [name, m] of Object.entries(p.modules)) {
    if (!m || typeof m !== 'object') continue;
    const cur = j.modules[name] || { bind: -1, bindMode: 'TOGGLE' };

    j.modules[name] = { ...cur, enabled: !!m.enabled, settings: { ...(cur.settings || {}), ...(m.settings || {}) } };
  }
  if (p.theme) j.theme = p.theme;
  writeConfig(j);
  return true;
}

function applyPreset(name) {
  const file = path.join(presetDir(), safeName(name) + '.json');
  return applyPresetData(JSON.parse(fs.readFileSync(file, 'utf8')));
}

function deletePreset(name) {
  fs.rmSync(path.join(presetDir(), safeName(name) + '.json'), { force: true });
  return true;
}

function exportPreset(name, dest) {
  fs.copyFileSync(path.join(presetDir(), safeName(name) + '.json'), dest);
  return true;
}

function importPreset(src) {
  const p = JSON.parse(fs.readFileSync(src, 'utf8'));
  if (!p || p.format !== 'zontas-preset') throw new Error('bad_preset');
  const n = safeName(path.basename(src).replace(/\.json$/i, '')) || 'import';
  fs.mkdirSync(presetDir(), { recursive: true });
  fs.writeFileSync(path.join(presetDir(), n + '.json'), JSON.stringify(p, null, 2), 'utf8');
  return n;
}

module.exports = { state, setEnabled, setSettings, listPresets, savePreset, applyPreset, deletePreset, exportPreset, importPreset };
