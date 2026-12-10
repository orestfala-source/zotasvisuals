const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const { nativeImage, clipboard } = require('electron');
const game = require('./game');
const store = require('./store');


const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function zipEntries(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i >= buf.length - 66000; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('bad_zip');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = 0; n < count; n++) {
    if (off + 46 > buf.length || buf.readUInt32LE(off) !== 0x02014b50) break;
    const method = buf.readUInt16LE(off + 10);
    const csize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const cmtLen = buf.readUInt16LE(off + 32);
    const lho = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    if (lho + 30 <= buf.length && buf.readUInt32LE(lho) === 0x04034b50) {
      const lnl = buf.readUInt16LE(lho + 26);
      const lel = buf.readUInt16LE(lho + 28);
      const start = lho + 30 + lnl + lel;
      out.push({ name, method, raw: buf.subarray(start, start + csize) });
    }
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return out;
}

function zipExtractData(entry) {
  if (entry.method === 0) return Buffer.from(entry.raw);
  if (entry.method === 8) return zlib.inflateRawSync(entry.raw);
  throw new Error('unsupported_zip_method');
}

function zipReadFile(zipPath, targetName) {
  const buf = fs.readFileSync(zipPath);
  const entries = zipEntries(buf);
  const hit = entries.find((e) => e.name === targetName);
  return hit ? zipExtractData(hit) : null;
}


function zipWrite(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(String(f.name).replace(/\\/g, '/'), 'utf8');
    const data = f.data;
    const crc = crc32(data);
    const compress = !/\.(jar|zip|png|jpg|jpeg|ogg)$/i.test(f.name) && data.length > 128;
    const payload = compress ? zlib.deflateRawSync(data, { level: 6 }) : data;
    const method = compress ? 8 : 0;

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(payload.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(name.length, 26);
    locals.push(lh, name, payload);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(payload.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(name.length, 28);
    ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);

    offset += 30 + name.length + payload.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

function collectFiles(dir, prefix, out, skipExt) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) collectFiles(full, rel, out, skipExt);
    else if (!skipExt || !skipExt.test(ent.name)) {
      try { out.push({ name: rel, data: fs.readFileSync(full) }); } catch {}
    }
  }
}

function dirSize(dir) {
  let bytes = 0, count = 0;
  if (!fs.existsSync(dir)) return { bytes, count };
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const sub = dirSize(p); bytes += sub.bytes; count += sub.count;
    } else {
      try { bytes += fs.statSync(p).size; count++; } catch {}
    }
  }
  return { bytes, count };
}


function systemInfo(prof) {
  const totalMB = Math.round(os.totalmem() / 1048576);
  const freeMB = Math.round(os.freemem() / 1048576);
  const cpus = os.cpus().length;
  const modsPath = game.profileModsDir(prof.id);
  let modCount = 0;
  try {
    modCount = fs.readdirSync(modsPath).filter((f) => /\.jar$/i.test(f)).length;
  } catch {}

  const maxSafe = Math.max(2048, Math.min(12288, Math.floor((totalMB - Math.max(2560, totalMB * 0.32)) / 512) * 512));
  const raw = 2560 + modCount * 45 + (prof.kind === 'zontas' ? 512 : 0);
  const rounded = Math.ceil(raw / 512) * 512;
  const suggestedMB = Math.max(2048, Math.min(maxSafe, rounded));
  return { totalMB, freeMB, cpus, modCount, suggestedMB };
}


const BUILTIN_MODS = new Set(['minecraft', 'java', 'fabricloader', 'fabric-loader', 'fabric', 'mixinextras']);

function readModMeta(jarPath) {
  try {
    const raw = zipReadFile(jarPath, 'fabric.mod.json');
    if (!raw) return null;
    return JSON.parse(raw.toString('utf8'));
  } catch {
    return null;
  }
}

function detectConflicts(prof) {
  const dir = game.profileModsDir(prof.id);
  if (!fs.existsSync(dir)) return { mods: [], issues: [] };
  const files = fs.readdirSync(dir).filter((f) => /\.jar$/i.test(f));
  const mods = [];
  const provided = new Set(BUILTIN_MODS);
  const byId = new Map();

  for (const f of files) {
    const meta = readModMeta(path.join(dir, f));
    if (!meta || !meta.id) continue;
    mods.push({ file: f, id: meta.id, name: meta.name || meta.id, version: meta.version || '?', meta });
    provided.add(meta.id);
    if (Array.isArray(meta.provides)) meta.provides.forEach((p) => provided.add(p));
    if (!byId.has(meta.id)) byId.set(meta.id, []);
    byId.get(meta.id).push(f);
  }

  const issues = [];

  for (const [id, list] of byId.entries()) {
    if (list.length > 1) {
      issues.push({ type: 'duplicate', mod: id, files: list });
    }
  }


  for (const m of mods) {
    const deps = m.meta.depends || {};
    for (const [dep, ver] of Object.entries(deps)) {
      if (dep === 'fabric' && provided.has('fabric-api')) continue;
      if (!provided.has(dep)) {
        issues.push({ type: 'missing_dep', mod: m.name, modId: m.id, dep, ver: String(ver) });
      }
    }
    const mcReq = deps.minecraft;
    if (mcReq && prof.mc) {
      const reqStr = Array.isArray(mcReq) ? mcReq.join(' ') : String(mcReq);
      const minor = prof.mc.split('.').slice(0, 2).join('.');
      if (!reqStr.includes('*') && !reqStr.includes(prof.mc) && !reqStr.includes(minor)) {
        issues.push({ type: 'mc_mismatch', mod: m.name, need: reqStr, have: prof.mc });
      }
    }
    const breaks = { ...(m.meta.breaks || {}), ...(m.meta.conflicts || {}) };
    for (const badId of Object.keys(breaks)) {
      if (byId.has(badId)) {
        issues.push({ type: 'conflict', mod: m.name, with: badId });
      }
    }
  }
  return { mods: mods.map(({ file, id, name, version }) => ({ file, id, name, version })), issues };
}


function scanClean(prof) {
  const pdir = game.profileDir(prof.id);
  const root = game.gameRoot();
  const logs = dirSize(path.join(pdir, 'logs'));
  const crashes = dirSize(path.join(pdir, 'crash-reports'));
  const disabled = { bytes: 0, count: 0, files: [] };
  const modsDir = game.profileModsDir(prof.id);


  const temp = { bytes: 0, count: 0, files: [] };
  for (const base of [pdir, root]) {
    if (!fs.existsSync(base)) continue;
    try {
      for (const f of fs.readdirSync(base)) {
        if (/\.(part|tmp)$/i.test(f)) {
          const fp = path.join(base, f);
          try { temp.bytes += fs.statSync(fp).size; temp.count++; temp.files.push(fp); } catch {}
        }
      }
    } catch {}
  }


  const duplicates = { bytes: 0, count: 0, files: [] };
  if (fs.existsSync(modsDir)) {
    const byId = new Map();
    for (const f of fs.readdirSync(modsDir)) {
      const fp = path.join(modsDir, f);
      if (/\.disabled$/i.test(f)) {
        try { disabled.bytes += fs.statSync(fp).size; disabled.count++; disabled.files.push(fp); } catch {}
      } else if (/\.jar$/i.test(f)) {
        const meta = readModMeta(fp);
        if (meta && meta.id) {
          if (!byId.has(meta.id)) byId.set(meta.id, []);
          byId.get(meta.id).push({ file: fp, mtime: fs.statSync(fp).mtimeMs });
        }
      }
    }
    for (const list of byId.values()) {
      if (list.length > 1) {
        list.sort((a, b) => b.mtime - a.mtime);
        for (const old of list.slice(1)) {
          try { duplicates.bytes += fs.statSync(old.file).size; duplicates.count++; duplicates.files.push(old.file); } catch {}
        }
      }
    }
  }

  return { logs, crashes, temp, disabled, duplicates };
}

function runClean(prof, cats) {
  const scan = scanClean(prof);
  const pdir = game.profileDir(prof.id);
  let freed = 0, removed = 0;
  const rmDirContents = (d) => {
    if (!fs.existsSync(d)) return;
    for (const ent of fs.readdirSync(d)) {
      const p = path.join(d, ent);
      try {
        const st = fs.statSync(p);
        freed += st.isDirectory() ? dirSize(p).bytes : st.size;
        fs.rmSync(p, { recursive: true, force: true });
        removed++;
      } catch {}
    }
  };
  if (cats.logs) rmDirContents(path.join(pdir, 'logs'));
  if (cats.crashes) rmDirContents(path.join(pdir, 'crash-reports'));
  if (cats.temp) for (const fp of scan.temp.files) { try { freed += fs.statSync(fp).size; fs.rmSync(fp, { force: true }); removed++; } catch {} }
  if (cats.disabled) for (const fp of scan.disabled.files) { try { freed += fs.statSync(fp).size; fs.rmSync(fp, { force: true }); removed++; } catch {} }
  if (cats.duplicates) for (const fp of scan.duplicates.files) { try { freed += fs.statSync(fp).size; fs.rmSync(fp, { force: true }); removed++; } catch {} }
  return { freed, removed };
}


const backupsDir = (prof) => path.join(game.profileDir(prof.id), 'backups');

function listWorlds(prof) {
  const saves = path.join(game.profileDir(prof.id), 'saves');
  if (!fs.existsSync(saves)) return [];
  const out = [];
  for (const ent of fs.readdirSync(saves, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const p = path.join(saves, ent.name);
    const sz = dirSize(p);
    let mtime = 0;
    try { mtime = fs.statSync(path.join(p, 'level.dat')).mtimeMs; } catch { try { mtime = fs.statSync(p).mtimeMs; } catch {} }
    out.push({ name: ent.name, bytes: sz.bytes, mtime });
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}

function backupWorld(prof, worldName) {
  const clean = path.basename(String(worldName || ''));
  const worldPath = path.join(game.profileDir(prof.id), 'saves', clean);
  if (!clean || !fs.existsSync(worldPath)) throw new Error('world_not_found');
  const files = [];
  collectFiles(worldPath, clean, files, /\.(lock)$/i);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = backupsDir(prof);
  fs.mkdirSync(dir, { recursive: true });
  const file = `${clean}__${stamp}.zip`;
  fs.writeFileSync(path.join(dir, file), zipWrite(files));
  return { file };
}

function backupAllWorlds(prof) {
  const worlds = listWorlds(prof);
  let count = 0;
  for (const w of worlds) {
    try { backupWorld(prof, w.name); count++; } catch {}
  }
  return { count };
}

function listBackups(prof) {
  const dir = backupsDir(prof);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => /\.zip$/i.test(f))
    .map((f) => {
      const st = fs.statSync(path.join(dir, f));
      return { file: f, bytes: st.size, mtime: st.mtimeMs };
    })
    .sort((a, b) => b.mtime - a.mtime);
}

function restoreBackup(prof, file) {
  const clean = path.basename(String(file || ''));
  const zp = path.join(backupsDir(prof), clean);
  if (!clean || !fs.existsSync(zp)) throw new Error('backup_not_found');
  const saves = path.join(game.profileDir(prof.id), 'saves');
  const entries = zipEntries(fs.readFileSync(zp));
  for (const e of entries) {
    if (!e.name || e.name.includes('..') || path.isAbsolute(e.name) || e.name.endsWith('/')) continue;
    const dst = path.join(saves, e.name);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, zipExtractData(e));
  }
  return { restored: clean };
}


const CRASH_RULES = [
  { re: /^shutdown: clean$/m, code: 'on_exit' },
  { re: /OutOfMemoryError|Java heap space/i, code: 'oom' },
  { re: /UnsupportedClassVersionError|compiled by a more recent version/i, code: 'java_ver' },
  { re: /Missing or unsupported mandatory dependencies|Could not find required mod/i, code: 'missing_dep' },
  { re: /Duplicate mods|Mod .* is present multiple times/i, code: 'duplicate' },
  { re: /Mod resolution failed|Incompatible mod set/i, code: 'mod_conflict' },
  { re: /GLFW error|OpenGL|Pixel format not accelerated|WGL:/i, code: 'gpu' },
  { re: /NoSuchMethodError|NoClassDefFoundError|ClassNotFoundException|MixinApplyError/i, code: 'mod_crash' },
  { re: /Address already in use/i, code: 'port_busy' }
];

function analyzeCrash(prof) {
  const pdir = game.profileDir(prof.id);
  const cdir = path.join(pdir, 'crash-reports');
  let target = null, mtime = 0;
  if (fs.existsSync(cdir)) {
    for (const f of fs.readdirSync(cdir).filter((x) => /\.txt$/i.test(x))) {
      const p = path.join(cdir, f);
      const mt = fs.statSync(p).mtimeMs;
      if (mt > mtime) { mtime = mt; target = p; }
    }
  }
  const last = path.join(game.gameRoot(), 'last-crash.txt');
  if (fs.existsSync(last) && fs.statSync(last).mtimeMs > mtime) {
    target = last;
    mtime = fs.statSync(last).mtimeMs;
  }
  if (!target) return { found: false };
  const text = fs.readFileSync(target, 'utf8').slice(0, 64000);
  const hit = CRASH_RULES.find((r) => r.re.test(text));

  const lines = text.split(/\r?\n/);
  const exc = hit && hit.code === 'on_exit' ? (lines[0] || '') : lines.find((l) => /Exception|Error:|Caused by:|-- Head --/i.test(l)) || lines.slice(0, 4).join(' ');
  const deps = [];
  for (const l of lines) {
    const m = l.match(/Mod '([^']+)' \([^)]+\) requires .* of ([^,\s!]+)/i);
    if (m) deps.push(`${m[1]} -> ${m[2]}`);
  }
  return {
    found: true,
    file: path.basename(target),
    time: mtime,
    reason: hit ? hit.code : 'unknown',
    excerpt: exc.trim().slice(0, 220),
    deps: [...new Set(deps)].slice(0, 6)
  };
}


function exportModpack(prof, destPath) {
  const pdir = game.profileDir(prof.id);
  const files = [];
  const manifest = {
    format: 1,
    profile: prof.id,
    mc: prof.mc,
    exportedAt: new Date().toISOString()
  };
  files.push({ name: 'zontas-pack.json', data: Buffer.from(JSON.stringify(manifest, null, 2)) });
  collectFiles(game.profileModsDir(prof.id), 'mods', files, /\.disabled$/i);
  collectFiles(path.join(pdir, 'config'), 'config', files);
  const opts = path.join(pdir, 'options.txt');
  if (fs.existsSync(opts)) files.push({ name: 'options.txt', data: fs.readFileSync(opts) });

  const shDir = path.join(game.gameRoot(), 'shaderpacks');
  if (fs.existsSync(shDir)) {
    for (const f of fs.readdirSync(shDir)) {
      if (!/\.zip$/i.test(f)) continue;
      const fp = path.join(shDir, f);
      try { if (fs.statSync(fp).size < 60 * 1024 * 1024) files.push({ name: `shaderpacks/${f}`, data: fs.readFileSync(fp) }); } catch {}
    }
  }
  fs.writeFileSync(destPath, zipWrite(files));
  return { count: files.length, bytes: fs.statSync(destPath).size };
}

function importModpack(prof, srcPath) {
  const pdir = game.profileDir(prof.id);
  const root = game.gameRoot();
  const entries = zipEntries(fs.readFileSync(srcPath));
  let count = 0;
  for (const e of entries) {
    if (!e.name || e.name.includes('..') || path.isAbsolute(e.name) || e.name.endsWith('/')) continue;
    if (e.name === 'zontas-pack.json') continue;
    let dst = null;
    if (e.name.startsWith('mods/') || e.name.startsWith('config/') || e.name === 'options.txt') {
      dst = path.join(pdir, e.name);
    } else if (e.name.startsWith('shaderpacks/')) {
      dst = path.join(root, e.name);
    }
    if (!dst) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, zipExtractData(e));
    count++;
  }
  return { count };
}


function parseOptions(file) {
  if (!fs.existsSync(file)) return null;
  const map = new Map();
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx > 0) map.set(line.slice(0, idx), line.slice(idx + 1));
  }
  return map;
}

function copyOptions(fromProf, toProf, groups) {
  const srcFile = path.join(game.profileDir(fromProf.id), 'options.txt');
  const dstFile = path.join(game.profileDir(toProf.id), 'options.txt');
  const src = parseOptions(srcFile);
  if (!src) throw new Error('options_not_found');
  const dst = parseOptions(dstFile) || new Map();

  const matchGroup = (k) => {
    if (groups.keys && /^key_/.test(k)) return true;
    if (groups.mouse && /^(mouseSensitivity|invertYMouse|rawMouseInput|discrete_mouse_scroll|mouseWheelSensitivity)$/.test(k)) return true;
    if (groups.video && /^(fov|gamma|renderDistance|simulationDistance|maxFps|enableVsync|graphicsMode|particles|ao|biomeBlendRadius|entityShadows|mipmapLevels|fullscreen|guiScale)$/.test(k)) return true;
    if (groups.sound && /^soundCategory_/.test(k)) return true;
    return false;
  };

  let copied = 0;
  for (const [k, v] of src.entries()) {
    if (matchGroup(k)) { dst.set(k, v); copied++; }
  }
  fs.mkdirSync(path.dirname(dstFile), { recursive: true });
  const lines = Array.from(dst.entries()).map(([k, v]) => `${k}:${v}`);
  fs.writeFileSync(dstFile, lines.join('\n') + '\n', 'utf8');
  return { copied };
}


function listScreenshots(prof) {
  const dir = path.join(game.profileDir(prof.id), 'screenshots');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => /\.(png|jpg|jpeg)$/i.test(f))
    .map((f) => {
      const fp = path.join(dir, f);
      const st = fs.statSync(fp);
      let thumb = '';
      try {
        const img = nativeImage.createFromPath(fp);
        if (!img.isEmpty()) {
          const size = img.getSize();
          const small = size.width > 360
            ? img.resize({ width: 360, quality: 'good' })
            : img;
          thumb = small.toDataURL();
        }
      } catch {}
      return { name: f, path: fp, bytes: st.size, mtime: st.mtimeMs, thumb };
    })
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, 40);
}

function copyScreenshot(prof, file) {
  const fp = path.join(game.profileDir(prof.id), 'screenshots', path.basename(String(file || '')));
  if (!fs.existsSync(fp)) throw new Error('file_not_found');
  const img = nativeImage.createFromPath(fp);
  if (img.isEmpty()) throw new Error('bad_image');
  clipboard.writeImage(img);
  return true;
}

function deleteScreenshot(prof, file) {
  const fp = path.join(game.profileDir(prof.id), 'screenshots', path.basename(String(file || '')));
  if (!fs.existsSync(fp)) return false;
  fs.rmSync(fp, { force: true });
  return true;
}


const PACK_FORMATS = { '1.20.1': 15, '1.20.4': 22, '1.21.1': 34, '1.21.4': 46, '1.21.11': 64 };

function listResourcePacks(prof) {
  const dir = path.join(game.profileDir(prof.id), 'resourcepacks');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => /\.zip$/i.test(f));
}

function convertResourcePack(prof, file, targetMc) {
  const dir = path.join(game.profileDir(prof.id), 'resourcepacks');
  const fp = path.join(dir, path.basename(String(file || '')));
  if (!fs.existsSync(fp)) throw new Error('file_not_found');
  const fmt = PACK_FORMATS[targetMc] || 46;
  const entries = zipEntries(fs.readFileSync(fp));
  const out = [];
  let updated = false;
  for (const e of entries) {
    if (e.name === 'pack.mcmeta') {
      const json = JSON.parse(zipExtractData(e).toString('utf8'));
      json.pack = json.pack || {};
      json.pack.pack_format = fmt;
      json.pack.supported_formats = [Math.min(15, fmt), Math.max(64, fmt)];
      out.push({ name: e.name, data: Buffer.from(JSON.stringify(json, null, 2)) });
      updated = true;
    } else {
      out.push({ name: e.name, data: zipExtractData(e) });
    }
  }
  if (!updated) throw new Error('no_pack_mcmeta');
  fs.writeFileSync(fp + '.bak', fs.readFileSync(fp));
  fs.writeFileSync(fp, zipWrite(out));
  return { format: fmt };
}

function playtimeStats() {
  return store.get('playtime') || {};
}


const requiredJava = (mc) => {
  const n = String(mc || '');
  const minor = Number(n.split('.')[1] || 21);
  if (minor >= 20) return 21;
  if (minor >= 18) return 17;
  if (minor >= 17) return 16;
  return 8;
};

function findJavas() {
  const roots = [
    process.env.JAVA_HOME,
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft',
    'C:\\Program Files\\Zulu',
    'C:\\Program Files\\Amazon Corretto',
    'C:\\Program Files\\BellSoft',
    path.join(os.homedir(), 'AppData', 'Local', 'Programs'),
    path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Eclipse Adoptium')
  ].filter(Boolean);

  const found = [];
  const seen = new Set();
  const add = (dir) => {
    const exe = path.join(dir, 'bin', 'javaw.exe');
    if (!fs.existsSync(exe)) return;
    const key = dir.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    let version = '';
    try {
      const rel = fs.readFileSync(path.join(dir, 'release'), 'utf8');
      const m = rel.match(/JAVA_VERSION="([^"]+)"/);
      if (m) version = m[1];
    } catch {}
    const major = version ? parseInt(version, 10) : 0;
    found.push({ dir, exe, version: version || '?', major });
  };

  for (const root of roots) {
    try {
      add(root);
      if (!fs.existsSync(root)) continue;
      for (const name of fs.readdirSync(root)) add(path.join(root, name));
    } catch {}
  }
  return found.sort((a, b) => b.major - a.major);
}

function javaInfo(mcVersion) {
  const required = requiredJava(mcVersion);
  const all = findJavas();
  const chosen = store.get('javaPath') || '';
  return { required, found: all, chosen, ok: all.some((j) => j.major === required) };
}

module.exports = {
  systemInfo,
  detectConflicts,
  scanClean,
  runClean,
  listWorlds,
  backupWorld,
  backupAllWorlds,
  listBackups,
  restoreBackup,
  analyzeCrash,
  exportModpack,
  importModpack,
  copyOptions,
  listScreenshots,
  copyScreenshot,
  deleteScreenshot,
  listResourcePacks,
  convertResourcePack,
  playtimeStats,
  javaInfo
};
