const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const crypto = require('crypto');
const { Client } = require('minecraft-launcher-core');
const store = require('./store');
const { GAME_DIR_NAME, USER_AGENT, DEFAULT_MC_VERSION, SITE_URL, GITHUB_REPO, GITHUB_MOD_FILE, MOD_VERSION } = require('./config');
const { log } = require('./log');

const gameRoot = () => path.join(app.getPath('appData'), GAME_DIR_NAME);
const modsDir = () => path.join(gameRoot(), 'mods');

const profileDir = (id) => (!id || id === 'zontas') ? gameRoot() : path.join(gameRoot(), 'profiles', id);
const profileModsDir = (id) => path.join(profileDir(id), 'mods');
const MR = 'https://api.modrinth.com/v2';
const SODIUM_ID = 'AANobbMI';
const BUNDLED_MOD_VERSION = MOD_VERSION;


const SHADER_PACKS = [
  { slug: 'complementary-reimagined', prefix: 'complementary' },
  { slug: 'bsl-shaders', prefix: 'bsl' },
  { slug: 'makeup-ultra-fast-shaders', prefix: 'makeup' }
];



function findJava21() {
  const custom = store.get('javaPath');
  if (custom && fs.existsSync(custom)) return custom;

  const roots = [
    process.env.JAVA_HOME,
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft',
    'C:\\Program Files\\Zulu',
    'C:\\Program Files\\Amazon Corretto',
    'C:\\Program Files\\BellSoft',
    path.join(app.getPath('home'), 'AppData', 'Local', 'Programs')
  ].filter(Boolean);

  const dirs = [];
  for (const root of roots) {
    try {
      if (fs.existsSync(path.join(root, 'bin', 'javaw.exe'))) dirs.push(root);
      for (const name of fs.readdirSync(root)) {
        const dir = path.join(root, name);
        if (fs.existsSync(path.join(dir, 'bin', 'javaw.exe'))) dirs.push(dir);
      }
    } catch {}
  }
  const is21 = (p) => /\b21\b/.test(p) || /21\.\d/.test(p);
  const hit = dirs.find(is21);
  return hit ? path.join(hit, 'bin', 'javaw.exe') : null;
}




const JVM_PRESETS = {
  default: [
    '-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC', '-XX:MaxGCPauseMillis=37', '-XX:+ParallelRefProcEnabled',
    '-XX:G1NewSizePercent=20', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=8M',
    '-XX:G1ReservePercent=20', '-XX:G1HeapWastePercent=5', '-XX:G1MixedGCCountTarget=4',
    '-XX:InitiatingHeapOccupancyPercent=15', '-XX:G1MixedGCLiveThresholdPercent=90',
    '-XX:G1RSetUpdatingPauseTimePercent=5', '-XX:SurvivorRatio=32', '-XX:MaxTenuringThreshold=1',
    '-XX:+PerfDisableSharedMem', '-XX:+DisableExplicitGC'
  ],
  aikar: [
    '-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=200',
    '-XX:+UnlockExperimentalVMOptions', '-XX:+DisableExplicitGC', '-XX:+AlwaysPreTouch',
    '-XX:G1NewSizePercent=30', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=8M',
    '-XX:G1ReservePercent=20', '-XX:G1HeapWastePercent=5', '-XX:G1MixedGCCountTarget=4',
    '-XX:InitiatingHeapOccupancyPercent=15', '-XX:G1MixedGCLiveThresholdPercent=90',
    '-XX:G1RSetUpdatingPauseTimePercent=5', '-XX:SurvivorRatio=32', '-XX:+PerfDisableSharedMem',
    '-XX:MaxTenuringThreshold=1'
  ],
  lowlatency: [
    '-XX:+UseG1GC', '-XX:MaxGCPauseMillis=20', '-XX:+ParallelRefProcEnabled',
    '-XX:+UseStringDeduplication', '-XX:G1HeapRegionSize=8M', '-XX:+AlwaysPreTouch'
  ],


  turbo: [
    '-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC', '-XX:MaxGCPauseMillis=12',
    '-XX:+ParallelRefProcEnabled', '-XX:G1NewSizePercent=35', '-XX:G1MaxNewSizePercent=60',
    '-XX:G1HeapRegionSize=16M', '-XX:G1ReservePercent=15', '-XX:G1HeapWastePercent=5',
    '-XX:G1MixedGCCountTarget=8', '-XX:InitiatingHeapOccupancyPercent=10',
    '-XX:G1MixedGCLiveThresholdPercent=92', '-XX:G1RSetUpdatingPauseTimePercent=5',
    '-XX:SurvivorRatio=32', '-XX:MaxTenuringThreshold=1', '-XX:+AlwaysPreTouch',
    '-XX:+PerfDisableSharedMem', '-XX:+DisableExplicitGC'
  ]
};




function cpuWorkers() {
  const set = Number(store.get('cpuWorkers'));
  const logical = require('os').cpus().length || 4;


  const auto = Math.max(2, logical - 2);
  const cap = Math.max(2, logical - 1);
  const want = set > 0 ? set : auto;
  return Math.max(2, Math.min(cap, 12, want));
}

function threadArgs() {
  const n = cpuWorkers();
  return [
    `-Dmax.bg.threads=${n}`,
    `-XX:ParallelGCThreads=${n}`,
    `-XX:ConcGCThreads=${Math.max(1, n >> 1)}`,
    `-Djava.util.concurrent.ForkJoinPool.common.parallelism=${n}`,
    '-XX:+ParallelRefProcEnabled',
    '-XX:+PerfDisableSharedMem',
    '-XX:+UseG1GC'
  ];
}

function jvmArgs() {
  const preset = String(store.get('jvmPreset') || 'default');
  let base;
  if (preset === 'custom') {
    base = String(store.get('jvmCustom') || '').split(/\s+/).filter((a) => /^-[A-Za-z0-9:=_+\-.,/]+$/.test(a));
  } else {
    base = JVM_PRESETS[preset] || [];
  }
  if (store.get('multiCore') === false) return base;

  const extra = threadArgs().filter((a) => !base.some((b) => b.split('=')[0] === a.split('=')[0]));
  return [...base, ...extra];
}


function tuneSodiumThreads() {
  try {
    const file = path.join(gameRoot(), 'config', 'sodium-options.json');
    let cfg = {};
    if (fs.existsSync(file)) cfg = JSON.parse(fs.readFileSync(file, 'utf8')) || {};
    cfg.performance = cfg.performance || {};
    const n = store.get('multiCore') === false ? 0 : cpuWorkers();
    if (cfg.performance.chunk_builder_threads === n) return;
    cfg.performance.chunk_builder_threads = n;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(cfg, null, 2));
  } catch (e) {
    console.error('[sodium] threads', e);
  }
}


function setHighPriority(pid) {
  if (process.platform !== 'win32' || !pid) return;
  try {
    require('child_process').spawn('powershell', [
      '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command',
      `try { (Get-Process -Id ${Number(pid)} -ErrorAction Stop).PriorityClass = 'High' } catch {}`
    ], { windowsHide: true, stdio: 'ignore', detached: true }).unref();
  } catch {}
}


let hiddenDirs = [];
function hideDir(dir) {
  try {
    if (!fs.existsSync(dir)) return null;
    const off = dir + '.zontas-off';
    fs.rmSync(off, { recursive: true, force: true });
    fs.renameSync(dir, off);
    return { dir, off };
  } catch { return null; }
}
function restoreHidden() {
  for (const h of hiddenDirs) {
    try {
      if (fs.existsSync(h.off)) {
        fs.rmSync(h.dir, { recursive: true, force: true });
        fs.renameSync(h.off, h.dir);
      }
    } catch {}
  }
  hiddenDirs = [];
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error('download_failed');
  return res.json();
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok || !res.body) throw new Error('download_failed');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = dest + '.part';
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp));
  fs.renameSync(tmp, dest);
}

function sha256Of(file) {
  return new Promise((res, rej) => {
    const h = crypto.createHash('sha256');
    const rs = fs.createReadStream(file);
    rs.on('data', (d) => h.update(d));
    rs.on('end', () => res(h.digest('hex')));
    rs.on('error', rej);
  });
}
function sha1Of(file) {
  return new Promise((res, rej) => {
    const h = crypto.createHash('sha1');
    const rs = fs.createReadStream(file);
    rs.on('data', (d) => h.update(d));
    rs.on('end', () => res(h.digest('hex')));
    rs.on('error', rej);
  });
}


async function downloadVerified(url, dest, size, sha1, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      await download(url, dest);
      const okSize = !size || fs.statSync(dest).size === size;
      const okHash = !sha1 || (await sha1Of(dest)) === sha1;
      if (okSize && okHash) return;
      fs.rmSync(dest, { force: true });
    } catch (e) {
      try { fs.rmSync(dest + '.part', { force: true }); } catch {}
      if (i === tries) throw e;
    }
  }
  throw new Error('download_failed');
}


async function mrVersions(slug, loaders, gameVersion) {
  const q = new URLSearchParams({ loaders: JSON.stringify(loaders) });
  if (gameVersion) q.set('game_versions', JSON.stringify([gameVersion]));
  return fetchJson(`${MR}/project/${slug}/version?${q}`);
}
const pickRelease = (vs) => (vs || []).find((v) => v.version_type === 'release') || (vs || [])[0];
const primaryFile = (v) => v.files.find((f) => f.primary) || v.files[0];


function cmpMc(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}


function pickPackFor(versions, mcVersion) {
  const ok = (versions || []).filter((v) => {
    const rel = (v.game_versions || []).filter((g) => /^\d+\.\d+(\.\d+)?$/.test(g));
    return rel.includes(mcVersion) && rel.every((g) => cmpMc(g, mcVersion) <= 0);
  });
  return ok[0] || null;
}


async function installModFile(file, oldRe, dir = modsDir()) {
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, file.filename);
  for (const f of fs.readdirSync(dir)) {
    if (oldRe.test(f) && f !== file.filename) fs.rmSync(path.join(dir, f), { force: true });
  }
  if (fs.existsSync(dest) && (!file.size || fs.statSync(dest).size === file.size)) return;
  await downloadVerified(file.url, dest, file.size, file.hashes && file.hashes.sha1);
}



async function ensureFabric(mcVersion) {
  const loaders = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${mcVersion}`);
  if (!loaders.length) throw new Error('no_fabric');
  const loader = (loaders.find((l) => l.loader.stable) || loaders[0]).loader.version;
  const id = `fabric-loader-${loader}-${mcVersion}`;
  const jsonPath = path.join(gameRoot(), 'versions', id, `${id}.json`);
  if (!fs.existsSync(jsonPath)) {
    const profile = await fetchJson(
      `https://meta.fabricmc.net/v2/versions/loader/${mcVersion}/${loader}/profile/json`
    );
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
    fs.writeFileSync(jsonPath, JSON.stringify(profile, null, 2));
  }
  return id;
}

async function ensureFabricApi(mcVersion, dir) {
  const v = pickRelease(await mrVersions('fabric-api', ['fabric'], mcVersion));
  if (!v) throw new Error('no_fabric');
  await installModFile(primaryFile(v), /^fabric-api-.*\.jar$/i, dir);
}


async function ensureShaders(mcVersion) {
  try {
    const iris = pickRelease(await mrVersions('iris', ['fabric'], mcVersion));
    if (!iris) return;

    const dep = (iris.dependencies || []).find((d) => d.project_id === SODIUM_ID && d.dependency_type === 'required');
    const sodium = dep && dep.version_id
      ? await fetchJson(`${MR}/version/${dep.version_id}`)
      : pickRelease(await mrVersions('sodium', ['fabric'], mcVersion));
    if (sodium) await installModFile(primaryFile(sodium), /^sodium-.*\.jar$/i);
    await installModFile(primaryFile(iris), /^iris-.*\.jar$/i);
  } catch (e) {
    console.error('[shaders] mods', e);
  }

  const dir = path.join(gameRoot(), 'shaderpacks');
  fs.mkdirSync(dir, { recursive: true });
  const props = path.join(gameRoot(), 'config', 'iris.properties');
  let propsText = fs.existsSync(props) ? fs.readFileSync(props, 'utf8') : null;
  let first = null;
  for (const p of SHADER_PACKS) {
    try {
      const v = pickPackFor(await mrVersions(p.slug, ['iris']), mcVersion);
      if (!v) continue;
      const f = primaryFile(v);
      first = first || f.filename;
      const dest = path.join(dir, f.filename);

      for (const old of fs.readdirSync(dir)) {
        if (old !== f.filename && old.toLowerCase().startsWith(p.prefix) && old.endsWith('.zip')) {
          fs.rmSync(path.join(dir, old), { force: true });
          if (propsText && propsText.includes(`shaderPack=${old}`)) {
            propsText = propsText.replace(`shaderPack=${old}`, `shaderPack=${f.filename}`);
            fs.writeFileSync(props, propsText);
          }
        }
      }
      if (!fs.existsSync(dest) || (f.size && fs.statSync(dest).size !== f.size)) {
        await downloadVerified(f.url, dest, f.size, f.hashes && f.hashes.sha1);
      }
    } catch (e) {
      console.error('[shaders] pack', p.slug, e);
    }
  }


  if (first && !fs.existsSync(props)) {
    fs.mkdirSync(path.dirname(props), { recursive: true });
    fs.writeFileSync(props, `enableShaders=false\nshaderPack=${first}\ndisableUpdateMessage=true\n`);
  }
}





const PERF_MODS = [
  { slug: 'lithium', re: /^lithium-.*\.jar$/i },
  { slug: 'ferrite-core', re: /^ferritecore-.*\.jar$/i },
  { slug: 'entityculling', re: /^entityculling-.*\.jar$/i },
  { slug: 'moreculling', re: /^moreculling-.*\.jar$/i },


  { slug: 'immediatelyfast', re: /^immediatelyfast-.*\.jar$/i },
  { slug: 'krypton', re: /^krypton-.*\.jar$/i }
];
const PERF_DEPS = { '9s6osm5g': /^cloth-config-.*\.jar$/i };
const FABRIC_API_ID = 'P7dR8mSH';

async function ensurePerfMods(mcVersion) {
  const off = store.get('perfMods') === false;
  if (off) {
    for (const f of fs.existsSync(modsDir()) ? fs.readdirSync(modsDir()) : []) {
      if (PERF_MODS.some((m) => m.re.test(f))) fs.rmSync(path.join(modsDir(), f), { force: true });
    }
    return;
  }
  for (const m of PERF_MODS) {
    try {
      const v = pickRelease(await mrVersions(m.slug, ['fabric'], mcVersion));
      if (!v) continue;
      for (const d of v.dependencies || []) {
        if (d.dependency_type !== 'required' || !d.project_id || d.project_id === FABRIC_API_ID) continue;
        const re = PERF_DEPS[d.project_id];
        if (!re) continue;
        const dv = d.version_id ? await fetchJson(`${MR}/version/${d.version_id}`) : pickRelease(await mrVersions(d.project_id, ['fabric'], mcVersion));
        if (dv) await installModFile(primaryFile(dv), re);
      }
      await installModFile(primaryFile(v), m.re);
    } catch (e) {
      console.error('[perf]', m.slug, e);
    }
  }
}




const githubModUrl = () => `https://github.com/${GITHUB_REPO}/releases/latest/download/${GITHUB_MOD_FILE}`;



async function githubModInfo() {
  let res;
  try {
    res = await fetch(githubModUrl(), {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'User-Agent': USER_AGENT }
    });
  } catch (e) { throw new Error('network'); }
  if (!res.ok) throw new Error(`github_mod_${res.status}`);
  const size = Number(res.headers.get('content-length') || 0);
  const version = (res.headers.get('etag') || res.headers.get('last-modified') || '').replace(/^W\//, '').replace(/"/g, '');
  return { url: githubModUrl(), size, version, sha256: null };
}


async function siteModUrl(key, hwid, channel) {
  let res;
  try {
    res = await fetch(`${SITE_URL}/api/my-keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
      body: JSON.stringify({ action: 'mod_url', key, hwid, channel: channel || 'release' })
    });
  } catch (e) { throw new Error('network'); }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.url) throw new Error((data && data.error) || 'mod_url_failed');
  return data;
}


async function downloadRuntimeJar(info, tag) {
  const dest = path.join(modsDir(), RUNTIME_JAR);

  if (fs.existsSync(dest) && store.get('installedModVersion') === tag) {
    if (info.sha256) {
      try { if ((await sha256Of(dest)) === info.sha256) return; } catch {}
    } else if (!info.size || fs.statSync(dest).size === info.size) {
      return;
    }
  }
  fs.mkdirSync(modsDir(), { recursive: true });
  for (const old of ['zontas-visuals.jar']) fs.rmSync(path.join(modsDir(), old), { force: true });
  const tmp = path.join(gameRoot(), '.zontas', 'mod-download.jar');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  await downloadVerified(info.url, tmp, info.size || 0);
  if (fs.statSync(tmp).size < 100 * 1024) { fs.rmSync(tmp, { force: true }); throw new Error('download_failed'); }
  if (info.sha256) {
    const got = await sha256Of(tmp);
    if (got !== info.sha256) { fs.rmSync(tmp, { force: true }); throw new Error('mod_corrupt'); }
  }
  fs.copyFileSync(tmp, dest);
  fs.rmSync(tmp, { force: true });
  store.set('installedModVersion', tag);
}


async function ensureServerMod(key, hwid, channel) {
  try {
    const gh = await githubModInfo();
    await downloadRuntimeJar(gh, `gh-${gh.version || gh.size || 'latest'}`);
    log('[mod] github mod ok', gh.version || gh.size || '');
    return gh.version || 'github';
  } catch (e) {
    log('[mod] github mod failed:', e && e.message, '| falling back to site');
  }
  const info = await siteModUrl(key, hwid, channel);
  await downloadRuntimeJar(info, `srv-${info.sha256 || info.version || info.size}`);
  return info.version;
}


async function ensureMod(build) {
  const dest = path.join(modsDir(), 'zontas-visuals.jar');
  if (fs.existsSync(dest) && store.get('installedModVersion') === build.version) return;
  fs.mkdirSync(modsDir(), { recursive: true });
  await download(build.url, dest);
  store.set('installedModVersion', build.version);
}


function bundledModPath() {
  const packed = path.join(process.resourcesPath || '', 'mod', 'zontas-visuals.jar');
  if (fs.existsSync(packed)) return packed;
  const dev = path.join(__dirname, '..', '..', 'mod', 'build', 'libs', `zontas-visuals-${BUNDLED_MOD_VERSION}.jar`);
  return fs.existsSync(dev) ? dev : null;
}


const RUNTIME_JAR = 'zontasvisuals-runtime.jar';
const LAUNCH_KEY = Buffer.from('f0a583131120a6c43c24dc2c758bb1c4650c4bfb86028c119a69bdd2f738d673', 'hex');

async function ensureBundledMod() {
  const src = bundledModPath();
  if (!src) {

    const cached = path.join(modsDir(), RUNTIME_JAR);
    if (fs.existsSync(cached)) { log('[mod] using cached jar', cached); return; }
    log('[mod] no cached jar at', cached);
    throw new Error('no_build');
  }
  fs.mkdirSync(modsDir(), { recursive: true });

  for (const old of ['zontas-visuals.jar']) fs.rmSync(path.join(modsDir(), old), { force: true });
  const dest = path.join(modsDir(), RUNTIME_JAR);
  const hash = await sha1Of(src);
  if (fs.existsSync(dest) && store.get('installedModVersion') === `bundled-${hash}`) return;
  fs.copyFileSync(src, dest);
  store.set('installedModVersion', `bundled-${hash}`);
}



function remoteIsNewer(build) {
  const bundled = bundledModPath();
  if (!bundled) return true;
  const at = Date.parse(build.published_at || '');
  if (!Number.isFinite(at)) return false;
  try {
    return at > fs.statSync(bundled).mtimeMs;
  } catch {
    return true;
  }
}


async function ensureRemoteMod(build) {
  fs.mkdirSync(modsDir(), { recursive: true });
  for (const old of ['zontas-visuals.jar']) fs.rmSync(path.join(modsDir(), old), { force: true });
  const dest = path.join(modsDir(), RUNTIME_JAR);
  const tag = `remote-${build.version}-${build.url}`;
  if (fs.existsSync(dest) && store.get('installedModVersion') === tag) return;
  const tmp = path.join(gameRoot(), '.zontas', 'mod-download.jar');
  await downloadVerified(build.url, tmp);
  if (fs.statSync(tmp).size < 100 * 1024) throw new Error('download_failed');
  fs.copyFileSync(tmp, dest);
  fs.rmSync(tmp, { force: true });
  store.set('installedModVersion', tag);
}

function writeLaunchToken() {
  const dir = gameRoot();
  const issued = Math.floor(Date.now() / 1000);
  const mac = crypto.createHmac('sha256', LAUNCH_KEY).update(`ZVLAUNCH1|${issued}|${dir}`, 'utf8').digest('hex');
  const tokenDir = path.join(dir, '.zontas');
  fs.mkdirSync(tokenDir, { recursive: true });
  fs.writeFileSync(path.join(tokenDir, 'launch.token'), `ZVLAUNCH1\n${issued}\n${dir}\n${mac}\n`, 'utf8');
}


function writeModConfig(key, hwid, channel) {
  const dir = path.join(gameRoot(), 'config');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'zontas.json'), JSON.stringify({ key, hwid, channel, checked_at: Date.now() }, null, 2));
}




const SECURITY_JVM_ARGS = ['-XX:+DisableAttachMechanism', '-Djdk.attach.allowAttachSelf=false'];



async function ensureVanilla(mcVersion, emit) {
  const dir = path.join(gameRoot(), 'versions', mcVersion);
  const jsonPath = path.join(dir, mcVersion + '.json');
  let meta = null;
  try { if (fs.existsSync(jsonPath)) meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch {}

  if (!meta || !meta.downloads || !meta.downloads.client) {
    const manifest = await fetchJson('https://launchermeta.mojang.com/mc/game/version_manifest_v2.json');
    const v = (manifest.versions || []).find((x) => x.id === mcVersion);
    if (!v) return;
    meta = await fetchJson(v.url);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(jsonPath, JSON.stringify(meta));
  }

  const client = meta.downloads.client;
  const jar = path.join(dir, mcVersion + '.jar');
  if (fs.existsSync(jar) && fs.statSync(jar).size === client.size) return;
  emit('state', { stage: 'files' });
  await downloadVerified(client.url, jar, client.size, client.sha1);
}

let running = false;
let child = null;


function stop() {
  const proc = child;
  child = null;
  running = false;
  restoreHidden();
  if (!proc || !proc.pid) return false;
  try {
    if (process.platform === 'win32') {
      require('child_process').spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true });
    } else {
      proc.kill('SIGKILL');
    }
    return true;
  } catch (e) {
    try { proc.kill(); } catch {              }
    return false;
  }
}


async function launch({ auth, build, key, hwid, channel, modded, fabric, profileId, mcVersion: mcOverride, server, safeMode }, emit) {
  if (running) throw new Error('already_running');
  running = true;
  try {
    const mcVersion = mcOverride || (build && build.mc_version ? build.mc_version : DEFAULT_MC_VERSION);
    let version;
    if (modded) {
      emit('state', { stage: 'fabric' });
      const fabricId = await ensureFabric(mcVersion);
      emit('state', { stage: 'fabric_api' });
      await ensureFabricApi(mcVersion);
      emit('state', { stage: 'shaders' });
      await ensureShaders(mcVersion);
      emit('state', { stage: 'shaders' });
      if (!safeMode) await ensurePerfMods(mcVersion);
      tuneSodiumThreads();
      emit('state', { stage: 'mod', version: build ? build.version : BUNDLED_MOD_VERSION });


      try {
        const v = await ensureServerMod(key, hwid, channel);
        log('[mod] server mod ok', v || '');
      } catch (e) {
        log('[mod] server download failed:', e && e.message, '| key set:', !!key, '| channel:', channel || 'release');
        if (build && build.url && remoteIsNewer(build)) {
          try { await ensureRemoteMod(build); }
          catch (e2) { console.error('[mod] remote build failed, using bundled', e2); await ensureBundledMod(); }
        } else {
          await ensureBundledMod();
        }
      }
      writeModConfig(key, hwid, channel);
      writeLaunchToken();
      version = { number: mcVersion, type: 'release', custom: fabricId };
    } else if (fabric) {

      emit('state', { stage: 'fabric' });
      const fabricId = await ensureFabric(mcVersion);
      emit('state', { stage: 'fabric_api' });
      await ensureFabricApi(mcVersion, profileModsDir(profileId));
      version = { number: mcVersion, type: 'release', custom: fabricId };
    } else {
      version = { number: mcVersion, type: 'release' };
    }

    await ensureVanilla(mcVersion, emit);

    emit('state', { stage: 'files' });
    const launcher = new Client();
    const ram = Number(store.get('ram')) || 4096;

    if (safeMode) {
      const pdir = profileDir(profileId);
      hiddenDirs = [hideDir(path.join(gameRoot(), 'shaderpacks')), hideDir(path.join(pdir, 'resourcepacks'))].filter(Boolean);
      emit('state', { stage: 'safe_mode' });
    }
    const opts = {
      authorization: auth,
      root: gameRoot(),
      version,
      memory: { max: `${ram}M`, min: '1024M' },
      customArgs: [...jvmArgs(), ...SECURITY_JVM_ARGS],
      overrides: { detached: false, ...(fabric && profileId ? { gameDirectory: profileDir(profileId) } : {}) }
    };

    if (server) opts.quickPlay = { type: 'multiplayer', identifier: server };
    const javaBin = findJava21();
    if (javaBin) opts.javaPath = javaBin;

    let tail = '';
    const keep = (d) => { tail = (tail + String(d)).slice(-4000); };
    launcher.on('progress', (e) => emit('progress', e));
    launcher.on('debug', (d) => { keep(d + '\n'); console.log('[MCLC]', String(d)); });
    launcher.on('data', (d) => {
      keep(d);
      if (String(d).includes('Setting user:') || String(d).includes('LWJGL')) {
        emit('state', { stage: 'running' });
      }
    });
    launcher.on('close', (code) => {
      running = false;
      child = null;
      restoreHidden();

      if (code !== 0) {

        const onExit = /\]: Stopping!/.test(tail);
        try {
          fs.mkdirSync(gameRoot(), { recursive: true });
          fs.writeFileSync(path.join(gameRoot(), 'last-crash.txt'), `exit ${code}\njava: ${javaBin || 'system'}\n${onExit ? 'shutdown: clean\n' : ''}\n${tail}`);
        } catch {}
      }
      emit('state', { stage: 'closed', code });
    });

    const proc = await launcher.launch(opts);
    if (!proc) throw new Error('java_failed');
    child = proc;
    if (store.get('processPriority') !== false) setHighPriority(proc.pid);
    emit('state', { stage: 'starting' });
    return true;
  } catch (e) {
    running = false;
    child = null;
    restoreHidden();
    throw e;
  }
}




const BOOST_PRESETS = {
  balanced: {
    label: 'Balanced', fps: 260, renderDistance: 12, simulationDistance: 8,
    graphicsPreset: '"fancy"', particles: 1, ao: true, entityShadows: true,
    entityDistanceScaling: 0.85, biomeBlendRadius: 2, mipmapLevels: 4,
    renderClouds: '"fast"', enableVsync: false, prioritizeChunkUpdates: 0, jvm: 'aikar'
  },
  performance: {
    label: 'Performance', fps: 360, renderDistance: 10, simulationDistance: 6,
    graphicsPreset: '"fast"', particles: 1, ao: true, entityShadows: false,
    entityDistanceScaling: 0.7, biomeBlendRadius: 1, mipmapLevels: 3,
    renderClouds: '"fast"', enableVsync: false, prioritizeChunkUpdates: 0, jvm: 'turbo'
  },
  max: {
    label: 'Max FPS', fps: 500, renderDistance: 8, simulationDistance: 5,
    graphicsPreset: '"fast"', particles: 2, ao: false, entityShadows: false,
    entityDistanceScaling: 0.5, biomeBlendRadius: 0, mipmapLevels: 2,
    renderClouds: '"false"', enableVsync: false, prioritizeChunkUpdates: 1, jvm: 'turbo'
  }
};

function readKeyValueFile(file) {
  const map = new Map();
  try {
    if (!fs.existsSync(file)) return map;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const i = line.indexOf(':');
      if (i <= 0) continue;
      map.set(line.slice(0, i), line.slice(i + 1));
    }
  } catch (e) { console.error('[boost] read', e); }
  return map;
}

function writeKeyValueFile(file, map) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const out = [];
  for (const [k, v] of map) out.push(`${k}:${v}`);
  fs.writeFileSync(file, out.join('\n') + '\n', 'utf8');
}

function writeSodium(profileId, level) {
  const file = path.join(profileDir(profileId), 'config', 'sodium-options.json');
  let cfg = {};
  try {
    if (fs.existsSync(file)) cfg = JSON.parse(fs.readFileSync(file, 'utf8')) || {};
  } catch (e) { console.error('[boost] sodium read', e); }
  cfg.quality = cfg.quality || {};
  cfg.performance = cfg.performance || {};
  cfg.advanced = cfg.advanced || {};
  cfg.quality.hidden_fluid_culling = true;
  cfg.quality.improved_fluid_shaping = false;
  cfg.performance.chunk_builder_threads = store.get('multiCore') === false ? 0 : cpuWorkers();
  cfg.performance.chunk_build_defer_mode = 'ALWAYS';
  cfg.performance.animate_only_visible_textures = true;
  cfg.performance.use_entity_culling = true;
  cfg.performance.use_fog_occlusion = true;
  cfg.performance.use_block_face_culling = true;
  cfg.performance.use_no_error_g_l_context = true;
  cfg.performance.quad_splitting_mode = 'SAFE';
  cfg.advanced.use_advanced_staging_buffers = true;
  cfg.advanced.cpu_render_ahead_limit = level === 'max' ? 2 : 3;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2), 'utf8');
}

function boostStatus(profileId) {
  const opts = readKeyValueFile(path.join(profileDir(profileId), 'options.txt'));
  let sodium = {};
  try {
    const f = path.join(profileDir(profileId), 'config', 'sodium-options.json');
    if (fs.existsSync(f)) sodium = JSON.parse(fs.readFileSync(f, 'utf8')) || {};
  } catch {}
  const os = require('os');
  const saved = (store.get('boost') || {})[profileId] || null;
  return {
    preset: saved && saved.preset || 'custom',
    savedAt: saved && saved.at || null,
    maxFps: Number(opts.get('maxFps')) || 0,
    renderDistance: Number(opts.get('renderDistance')) || 0,
    simulationDistance: Number(opts.get('simulationDistance')) || 0,
    graphicsPreset: (opts.get('graphicsPreset') || '').replace(/"/g, ''),
    particles: Number(opts.get('particles') || 0),
    shadows: opts.get('entityShadows') === 'true',
    clouds: !/false/.test(opts.get('renderClouds') || ''),
    sodiumThreads: (sodium.performance || {}).chunk_builder_threads ?? null,
    cpuLogical: os.cpus().length,
    ramGb: Math.round((os.totalmem() / 1073741824) * 10) / 10,
    jvmPreset: store.get('jvmPreset') || 'default'
  };
}

function applyBoost(profileId, patch = {}) {
  const name = BOOST_PRESETS[patch.preset] ? patch.preset : 'balanced';
  const base = BOOST_PRESETS[name];
  const fps = Math.max(30, Math.min(1000, Number(patch.fps) || base.fps));
  const rd = Math.max(4, Math.min(32, Number(patch.renderDistance) || base.renderDistance));
  const file = path.join(profileDir(profileId), 'options.txt');
  const map = readKeyValueFile(file);
  const put = (k, v) => map.set(k, String(v));
  put('maxFps', fps);
  put('renderDistance', rd);
  put('simulationDistance', Math.min(rd, Math.max(3, Number(patch.simulationDistance) || base.simulationDistance)));
  put('graphicsPreset', base.graphicsPreset);
  put('particles', patch.particles != null ? Number(patch.particles) : base.particles);
  put('ao', patch.ao != null ? !!patch.ao : base.ao);
  put('entityShadows', patch.shadows != null ? !!patch.shadows : base.entityShadows);
  put('entityDistanceScaling', patch.entityDistance != null ? Number(patch.entityDistance) : base.entityDistanceScaling);
  put('biomeBlendRadius', base.biomeBlendRadius);
  put('mipmapLevels', base.mipmapLevels);
  put('renderClouds', patch.clouds != null ? (patch.clouds ? '"fast"' : '"false"') : base.renderClouds);
  put('enableVsync', false);
  put('prioritizeChunkUpdates', base.prioritizeChunkUpdates);
  put('improvedTransparency', false);
  put('cutoutLeaves', false);
  put('chunkSectionFadeInTime', name === 'max' ? 0 : 0.5);
  put('weatherRadius', name === 'max' ? 4 : 5);
  put('cloudRange', base.renderClouds === '"false"' ? 16 : 32);
  writeKeyValueFile(file, map);
  writeSodium(profileId, name);
  if (patch.setJvm !== false) store.set('jvmPreset', base.jvm);
  const all = store.get('boost') || {};
  all[profileId] = { preset: name, at: Date.now(), fps, renderDistance: rd };
  store.set('boost', all);
  return boostStatus(profileId);
}

module.exports = { cpuWorkers, launch, stop, gameRoot, modsDir, profileDir, profileModsDir, fetchJson, downloadVerified, mrVersions, pickRelease, primaryFile, isRunning: () => running, jvmArgs, JVM_PRESETS, boostStatus, applyBoost, BOOST_PRESETS, restoreHidden };
