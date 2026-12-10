





const fs = require('fs');
const path = require('path');
const api = require('./supabase');
const game = require('./game');
const { SUPABASE_URL, SITE_URL } = require('./config');


const PACK_PREFIX = `${SUPABASE_URL}/storage/v1/object/sign/author-packs/`;
const MAX_PACK = 60 * 1024 * 1024;
const EVERY_MS = 10 * 60 * 1000;

const presetDir = () => path.join(game.gameRoot(), 'zontasvisuals', 'presets');
const packDir = () => path.join(game.gameRoot(), 'resourcepacks');
const manifestPath = () => path.join(game.gameRoot(), 'zontasvisuals', 'authors.json');
const safe = (s, n) => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

function readManifest() {
  try { return JSON.parse(fs.readFileSync(manifestPath(), 'utf8')) || {}; } catch { return {}; }
}
function writeManifest(m) {
  fs.mkdirSync(path.dirname(manifestPath()), { recursive: true });
  fs.writeFileSync(manifestPath(), JSON.stringify(m, null, 2));
}

function inside(dir, file) {
  const f = path.resolve(dir, file);
  return f.startsWith(path.resolve(dir) + path.sep) ? f : null;
}

function presetFrom(data) {
  if (!data || data.format !== 'zontas-preset' || !data.modules || typeof data.modules !== 'object') return null;
  return { format: 'zontas-preset', version: 1, created: Date.now(), theme: data.theme || null, modules: data.modules };
}

async function packUrl(key, hwid, id) {
  const r = await fetch(`${SITE_URL}/api/my-keys`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'pack_url', key, hwid, id }),
  });
  if (!r.ok) throw new Error(`pack_url_${r.status}`);
  const j = await r.json();
  return j.url;
}

async function download(url) {
  if (typeof url !== 'string' || !url.startsWith(PACK_PREFIX)) throw new Error('bad_url');
  const r = await fetch(url);
  if (!r.ok) throw new Error(`http_${r.status}`);
  const len = Number(r.headers.get('content-length') || 0);
  if (len > MAX_PACK) throw new Error('too_big');
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX_PACK) throw new Error('too_big');
  if (buf.length < 22 || buf.readUInt32LE(0) !== 0x04034b50) throw new Error('not_zip');
  return buf;
}

let busy = false, last = 0;
async function sync(key, hwid, force) {
  if (!key || busy || (!force && Date.now() - last < EVERY_MS)) return { skipped: true };
  busy = true; last = Date.now();
  try {
    const r = await api.authorContent(key, hwid);
    if (!r || !r.ok || !Array.isArray(r.items)) return { ok: false };
    const man = readManifest();
    const seen = new Set();
    let added = 0;
    for (const it of r.items.slice(0, 200)) {
      const id = String(Number(it.id));
      if (!Number(id)) continue;
      seen.add(id);
      const prev = man[id];
      if (prev && prev.updated_at === it.updated_at && prev.file && fs.existsSync(prev.file)) continue;
      try {
        let file;
        if (it.kind === 'config') {
          const preset = presetFrom(it.data);
          if (!preset) continue;
          fs.mkdirSync(presetDir(), { recursive: true });
          file = inside(presetDir(), `★ ${safe(it.author, 24)} — ${safe(it.title, 40)} #${id}.json`);
          if (!file) continue;
          fs.writeFileSync(file, JSON.stringify(preset, null, 2), 'utf8');
        } else if (it.kind === 'resourcepack') {
          if (!it.has_file) continue;
          const buf = await download(await packUrl(key, hwid, Number(id)));
          fs.mkdirSync(packDir(), { recursive: true });
          file = inside(packDir(), `Zontas-${id}-${safe(it.title, 40).replace(/ /g, '_')}.zip`);
          if (!file) continue;
          const tmp = file + '.part';
          fs.writeFileSync(tmp, buf);
          fs.renameSync(tmp, file);
        } else continue;
        if (prev && prev.file && prev.file !== file) fs.rmSync(prev.file, { force: true });
        man[id] = { updated_at: it.updated_at, file };
        added++;
        api.authorDownloaded(key, hwid, Number(id)).catch(() => {});
      } catch (e) { console.warn('[authors]', id, e.message); }
    }

    for (const id of Object.keys(man)) {
      if (seen.has(id)) continue;
      const f = man[id] && man[id].file;
      if (f && (inside(presetDir(), path.basename(f)) === path.resolve(f) || inside(packDir(), path.basename(f)) === path.resolve(f))) fs.rmSync(f, { force: true });
      delete man[id];
    }
    writeManifest(man);
    return { ok: true, added };
  } catch (e) {
    console.warn('[authors] sync', e.message);
    return { ok: false };
  } finally { busy = false; }
}

module.exports = { sync };
