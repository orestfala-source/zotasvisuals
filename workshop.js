

const fs = require('fs');
const path = require('path');
const store = require('./store');
const game = require('./game');
const { DEFAULT_MC_VERSION, USER_AGENT } = require('./config');

const MR = 'https://api.modrinth.com/v2';

const MANAGED = [/^zontasvisuals-runtime\.jar$/i, /^zontas-visuals\.jar$/i, /^fabric-api-/i, /^sodium-/i, /^iris-/i];
const isManaged = (f) => MANAGED.some((re) => re.test(f));

const SORTS = ['relevance', 'downloads', 'follows', 'newest', 'updated'];
const CATS = {
  mod: ['optimization', 'utility', 'library', 'decoration', 'adventure', 'social', 'equipment', 'magic'],
  resourcepack: ['16x', '32x', '64x', '128x', 'realistic', 'simplistic', 'combat', 'gui', 'fonts', 'items', 'blocks'],
  shader: ['realistic', 'semi-realistic', 'cartoon', 'fantasy', 'vanilla-like', 'potato', 'low', 'medium', 'high']
};
const TYPES = {
  mod: { loaders: ['fabric'], folder: 'mods', ext: /\.jar(\.disabled)?$/i },
  resourcepack: { loaders: ['minecraft'], folder: 'resourcepacks', ext: /\.zip$/i },
  shader: { loaders: ['iris', 'optifine'], folder: 'shaderpacks', ext: /\.zip$/i }
};
const typeOf = (t) => (TYPES[t] ? t : 'mod');


const DEF = { id: 'zontas', mc: DEFAULT_MC_VERSION };
const mapKey = (prof, type) => (type === 'mod' ? prof.id : `${prof.id}:${type}`);
function installedMap(prof = DEF, type = 'mod') {
  if (prof.id === 'zontas' && type === 'mod') return store.get('workshop') || {};
  return (store.get('workshopProfiles') || {})[mapKey(prof, type)] || {};
}
function saveMap(m, prof = DEF, type = 'mod') {
  if (prof.id === 'zontas' && type === 'mod') return store.set('workshop', m);
  const all = store.get('workshopProfiles') || {};
  all[mapKey(prof, type)] = m;
  store.set('workshopProfiles', all);
}
const dirOf = (prof = DEF, type = 'mod') => path.join(game.profileDir(prof.id), TYPES[type].folder);

async function search({ query = '', sort = 'relevance', category = '', offset = 0, profile = DEF, type = 'mod' }) {
  type = typeOf(type);
  const facets = [[`project_type:${type}`], [`versions:${profile.mc}`]];
  if (type === 'mod') facets.push(['categories:fabric']);
  if (CATS[type].includes(category)) facets.push([`categories:${category}`]);
  const q = new URLSearchParams({
    query: String(query).slice(0, 80),
    index: SORTS.includes(sort) ? sort : 'relevance',
    facets: JSON.stringify(facets),
    limit: '20',
    offset: String(Math.max(0, Number(offset) || 0))
  });
  const r = await game.fetchJson(`${MR}/search?${q}`);
  const map = installedMap(profile, type);
  return {
    total: r.total_hits || 0,
    categories: CATS[type],
    hits: (r.hits || []).map((h) => ({
      id: h.project_id, slug: h.slug, title: h.title, author: h.author, description: h.description,
      icon: h.icon_url || '', image: h.featured_gallery || (h.gallery && h.gallery[0]) || '',
      downloads: h.downloads, follows: h.follows,
      installed: !!(map[h.project_id] && fs.existsSync(path.join(dirOf(profile, type), map[h.project_id].filename)))
    }))
  };
}

async function installProject(projectId, prof = DEF, type = 'mod', depth = 0) {
  type = typeOf(type);
  const dir = dirOf(prof, type);
  const map = installedMap(prof, type);
  if (map[projectId] && fs.existsSync(path.join(dir, map[projectId].filename))) return map[projectId];
  const v = game.pickRelease(await game.mrVersions(projectId, TYPES[type].loaders, prof.mc));
  if (!v) throw new Error('no_version');
  const file = game.primaryFile(v);
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, file.filename);
  if (!fs.existsSync(dest)) await game.downloadVerified(file.url, dest, file.size, file.hashes && file.hashes.sha1);

  if (type === 'mod' && depth < 2) {
    for (const d of v.dependencies || []) {
      if (d.dependency_type !== 'required' || !d.project_id || d.project_id === 'P7dR8mSH') continue;
      try { await installProject(d.project_id, prof, 'mod', depth + 1); } catch (e) { console.error('[workshop] dep', d.project_id, e); }
    }
  }
  let meta = { title: projectId, icon: '' };
  try { const p = await game.fetchJson(`${MR}/project/${projectId}`); meta = { title: p.title, icon: p.icon_url || '' }; } catch {}
  const entry = { filename: file.filename, title: meta.title, icon: meta.icon, version: v.version_number };
  const m2 = installedMap(prof, type); m2[projectId] = entry; saveMap(m2, prof, type);
  if (type === 'resourcepack') setPackEnabled(prof, file.filename, true);
  return entry;
}


function optionsPath(prof) { return path.join(game.profileDir(prof.id), 'options.txt'); }
function readPackList(prof) {
  try {
    const line = fs.readFileSync(optionsPath(prof), 'utf8').split(/\r?\n/).find((l) => l.startsWith('resourcePacks:'));
    return line ? JSON.parse(line.slice('resourcePacks:'.length)) : ['vanilla'];
  } catch { return ['vanilla']; }
}
function setPackEnabled(prof, file, on) {
  if (game.isRunning()) throw new Error('game_running');
  const p = optionsPath(prof);
  let lines = [];
  try { lines = fs.readFileSync(p, 'utf8').split(/\r?\n/); } catch {}
  const list = readPackList(prof).filter((x) => x !== `file/${file}`);
  if (on) list.push(`file/${file}`);
  const val = `resourcePacks:${JSON.stringify(list)}`;
  const i = lines.findIndex((l) => l.startsWith('resourcePacks:'));
  if (i >= 0) lines[i] = val; else lines.push(val);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, lines.filter((l, k) => l || k < lines.length - 1).join('\n') + '\n');
}


function irisPath(prof) { return path.join(game.profileDir(prof.id), 'config', 'iris.properties'); }
function readIris(prof) {
  const o = {};
  try { for (const l of fs.readFileSync(irisPath(prof), 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1); } } catch {}
  return o;
}
function setShader(prof, file, on) {
  if (game.isRunning()) throw new Error('game_running');
  const o = readIris(prof);
  if (on) { o.shaderPack = file; o.enableShaders = 'true'; } else if (o.shaderPack === file) o.enableShaders = 'false';
  fs.mkdirSync(path.dirname(irisPath(prof)), { recursive: true });
  fs.writeFileSync(irisPath(prof), Object.entries(o).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
}


function list(prof = DEF, type = 'mod') {
  type = typeOf(type);
  const dir = dirOf(prof, type);
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => TYPES[type].ext.test(f) && !(type === 'mod' && isManaged(f.replace(/\.disabled$/i, '')))); } catch {}
  const byFile = {};
  for (const [id, e] of Object.entries(installedMap(prof, type))) byFile[e.filename] = { id, ...e };
  const packs = type === 'resourcepack' ? readPackList(prof) : null;
  const iris = type === 'shader' ? readIris(prof) : null;
  return files.map((f) => {
    const base = f.replace(/\.disabled$/i, '');
    const w = byFile[base];
    let enabled = !/\.disabled$/i.test(f);
    if (packs) enabled = packs.includes(`file/${base}`);
    if (iris) enabled = iris.shaderPack === base && iris.enableShaders === 'true';
    return { file: base, enabled, title: w ? w.title : base.replace(/\.(jar|zip)$/i, ''), icon: w ? w.icon : '', id: w ? w.id : null, version: w ? w.version : '' };
  }).sort((a, b) => a.title.localeCompare(b.title));
}

function checkFile(file) {
  if (/[\\/]/.test(file) || file.startsWith('.')) throw new Error('bad_file');
}

function toggle(file, enabled, prof = DEF, type = 'mod') {
  type = typeOf(type);
  checkFile(file);
  if (type === 'resourcepack') return setPackEnabled(prof, file, enabled), true;
  if (type === 'shader') return setShader(prof, file, enabled), true;
  if (isManaged(file)) throw new Error('bad_file');
  const dir = dirOf(prof, type);
  const on = path.join(dir, file), off = on + '.disabled';
  if (enabled && fs.existsSync(off)) fs.renameSync(off, on);
  if (!enabled && fs.existsSync(on)) fs.renameSync(on, off);
  return true;
}

function remove(file, prof = DEF, type = 'mod') {
  type = typeOf(type);
  checkFile(file);
  if (type === 'mod' && isManaged(file)) throw new Error('bad_file');
  const dir = dirOf(prof, type);
  if (type === 'resourcepack') { try { setPackEnabled(prof, file, false); } catch {} }
  for (const f of [file, file + '.disabled']) fs.rmSync(path.join(dir, f), { force: true });
  const m = installedMap(prof, type);
  for (const [id, e] of Object.entries(m)) if (e.filename === file) delete m[id];
  saveMap(m, prof, type);
  return true;
}

module.exports = { search, install: (id, prof, type) => installProject(id, prof, type), list, toggle, remove, dirOf, USER_AGENT };
