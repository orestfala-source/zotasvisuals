const z = window.zontas;
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

const TELEGRAM_BOT = 'https://t.me/zontas_bot';
const MOD_VERSION = '1.2';

const state = {
  modVersion: MOD_VERSION,
  lang: 'uk',
  license: null,
  profile: null,
  build: null,
  status: ['ready'],
  activateErr: null,
  cosmetics: { all: [], mine: [] },
  cosErr: null,
  slot: 'cape',
  launching: false,
  playLabel: 'play',
  ownsGame: false,
  offlineNick: '',
  profile_id: 'zontas',
  changelog: '',
  news: null,
  servers: [],
  ws: { type: 'mod', cats: null, mode: 'browse', sort: 'relevance', cat: '', q: '', offset: 0, hits: [], total: 0, busy: {} }
};


const PROFILES = [
  { id: 'zontas', mc: '1.21.11', modded: true },
  { id: 'fabric-1.21.11', mc: '1.21.11' },
  { id: 'fabric-1.21.4', mc: '1.21.4' },
  { id: 'fabric-1.20.1', mc: '1.20.1' }
];
const THEMES = [
  { id: 'violet', c: ['#A78BFA', '#E879F9'], base: '#0d0a16' },
  { id: 'aurora', c: ['#A78BFA', '#34D399'], base: '#0b0c16' },
  { id: 'mint', c: ['#34D399', '#A3E635'], base: '#080f0d' },
  { id: 'amber', c: ['#FACC15', '#FB923C'], base: '#0a0a09' },
  { id: 'ocean', c: ['#60A5FA', '#22D3EE'], base: '#080c16' },
  { id: 'rose', c: ['#FB7185', '#C084FC'], base: '#12090e' }
];
const LEGACY_THEME = { mint: 'mint', sky: 'ocean', lilac: 'violet', rose: 'rose', amber: 'amber' };


function t(key, params) {
  const dict = window.I18N[state.lang] || window.I18N.uk;
  let s = dict[key] ?? window.I18N.uk[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
const errText = (r) => {
  if (!r || !r.code) return '';
  const key = `err_${r.code}`;
  return window.I18N.uk[key] ? t(key) : (r.detail ? `${t('err_unknown')}: ${r.detail}` : t('err_unknown'));
};
const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString(window.LOCALES[state.lang] || 'uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });

function applyStatic() {
  document.documentElement.lang = state.lang;
  $$('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $$('[data-i18n-title]').forEach((el) => (el.title = t(el.dataset.i18nTitle)));
  $$('[data-i18n-ph]').forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
  $$('#langSwitcher .lang-btn').forEach((b) => b.classList.toggle('active', b.dataset.lang === state.lang));
  const brandVersion = $('#brand-ver');
  if (brandVersion) brandVersion.textContent = `v${state.modVersion || MOD_VERSION}`;
  const items = t('ticker').split(' · ').map((x) => `<span>${x}</span>`).join('');
  $('#ticker').innerHTML = items + items;
}

function renderAll() {
  applyStatic();
  if (window.vmRefresh) window.vmRefresh();
  renderThemes();
  renderProfiles();
  renderNewsAll();
  renderServers();
  if ($('#tab-workshop').classList.contains('active')) renderWorkshop();
  renderOutfit();
  renderLicense();
  renderAccount();
  renderBuild();
  renderStatus();
  renderPlayLabel();
  $('#activate-error').textContent = state.activateErr ? errText({ code: state.activateErr }) : '';
  if ($('#tab-cosmetics').classList.contains('active')) renderCosmetics();
}

function setLang(lang) {
  state.lang = window.I18N[lang] ? lang : 'uk';
  z.settings.set({ lang: state.lang });
  renderAll();
}
$$('#langSwitcher .lang-btn').forEach((b) => (b.onclick = () => setLang(b.dataset.lang)));


function show(view) {
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
  $('#tabs').classList.toggle('off', view !== 'main');
}
let toastTimer;
function toast(msg, isErr = false) {
  if (!msg) return;
  const el = $('#toast');
  el.textContent = msg;
  el.classList.toggle('err', isErr);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}
function setStatus(key, params, pct) {
  state.status = [key, params];
  renderStatus();
  if (pct != null) $('#progress-bar').style.width = `${Math.max(0, Math.min(100, pct))}%`;
}
function renderStatus() {
  const [key, params] = state.status;
  $('#status-text').textContent = key === '__raw' ? params : t(key, params);
}
const isBeta = () => !!state.license && state.license.channel === 'beta';


document.addEventListener('pointermove', (e) => {
  const el = e.target.closest && e.target.closest('.spot');
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--x', `${e.clientX - r.left}px`);
  el.style.setProperty('--y', `${e.clientY - r.top}px`);
});


$('#btn-min').onclick = () => z.win.minimize();
$('#btn-close').onclick = () => z.win.close();
$('#btn-buy').onclick = () => z.openExternal(TELEGRAM_BOT);


function setTheme(name, save = true) {
  if (!THEMES.find((x) => x.id === name)) name = 'violet';
  document.body.dataset.theme = name;
  state.theme = name;
  renderThemes();
  if (save) z.settings.set({ theme: name });
  if (window.zontasBg) {
    requestAnimationFrame(() => {
      if (state.profile_id) window.zontasBg.setProfile(state.profile_id);
      else window.zontasBg.redraw();
    });
  }
  $$('.prof canvas').forEach((c) => drawScene(c, c.dataset.id));
}
function renderThemes() {
  const item = (th) => `<button class="theme-item ${th.id === state.theme ? 'active' : ''}" data-theme="${th.id}">
      <span class="swatch" style="background:linear-gradient(135deg,${th.c[0]},${th.c[1]})"></span><span>${t('th_' + th.id)}</span></button>`;
  const card = (th) => `<button class="theme-card glass ${th.id === state.theme ? 'active' : ''}" data-theme="${th.id}">
      <div class="theme-prev" style="background:radial-gradient(120% 120% at 100% 100%, ${th.c[1]}55, transparent 60%), radial-gradient(100% 100% at 0% 0%, ${th.c[0]}66, ${th.base} 70%)">
        <b></b><i style="background:linear-gradient(135deg,${th.c[0]},${th.c[1]})"></i></div>
      <div class="tn">${t('th_' + th.id)}</div><div class="td">${t('th_' + th.id + '_d')}</div></button>`;
  const pop = $('#theme-list-pop'), cards = $('#theme-list');
  if (pop) pop.innerHTML = THEMES.map(item).join('');
  if (cards) cards.innerHTML = THEMES.map(card).join('');
  $$('[data-theme]').forEach((b) => { if (b.tagName === 'BUTTON') b.onclick = () => setTheme(b.dataset.theme); });
}

$('#btn-theme').onclick = (e) => { e.stopPropagation(); $('#acc-wrap').classList.remove('open'); $('#theme-wrap').classList.toggle('open'); };
$('#btn-max').onclick = () => z.win.maximize();


function renderLicense() {
  const lic = state.license;
  const logoutBtn = $('#btn-license-logout');
  $('#btn-hero-activate').classList.toggle('hidden', !!lic);
  if (!lic) {
    const badge = $('#license-badge');
    badge.textContent = 'FREE';
    badge.classList.remove('beta');
    badge.classList.add('free');
    $('#license-info').textContent = t('noKeyInfo');
    $('#license-key').textContent = '—';
    $('#license-owner').classList.add('hidden');
    $('#hero-owner').classList.add('hidden');
    $('#channel-pill').classList.remove('beta');
    $('#channel-text').textContent = t('freeChannel');
    logoutBtn.textContent = t('activateKey');
    logoutBtn.classList.remove('danger');
    return;
  }
  logoutBtn.textContent = t('licenseLogout');
  logoutBtn.classList.add('danger');
  $('#license-badge').classList.remove('free');
  const beta = isBeta();
  const badge = $('#license-badge');
  badge.textContent = beta ? 'BETA' : 'STABLE';
  badge.classList.toggle('beta', beta);
  $('#license-info').textContent = lic.expires_at ? t('keyUntil', { date: fmtDate(lic.expires_at) }) : t('keyForever');
  const owner = lic.owner ? '@' + lic.owner : (lic.owner_name || '');
  $('#license-owner').textContent = owner ? t('keyOwner', { name: owner }) : '';
  $('#license-owner').classList.toggle('hidden', !owner);
  $('#hero-owner').textContent = owner;
  $('#hero-owner').classList.toggle('hidden', !owner);
  $('#license-key').textContent = lic.key ? lic.key.replace(/-(\w{4})-(\w{4})$/, '-••••-$2') : '';
  $('#channel-pill').classList.toggle('beta', beta);
  $('#channel-text').textContent = beta ? t('channelBeta') : t('channelStable');
}

async function activate() {
  const btn = $('#btn-activate');
  state.activateErr = null;
  $('#activate-error').textContent = '';
  btn.disabled = true;
  btn.textContent = '…';
  const r = await z.license.activate($('#key-input').value);
  btn.disabled = false;
  btn.textContent = t('activateBtn');
  if (!r.ok) {
    state.activateErr = r.code || 'unknown';
    $('#activate-error').textContent = errText(r);
    return;
  }
  state.license = r;
  toast(r.channel === 'beta' ? t('betaActivated') : t('keyActivated'));
  await refreshZacc();
  if (!state.zacc) {
    toast(t('zaccRequired'), true);
    if (window.openZauth) window.openZauth('up');
    return;
  }
  enterMain();
}
$('#btn-activate').onclick = activate;
$('#key-input').addEventListener('keydown', (e) => e.key === 'Enter' && activate());
$('#key-input').addEventListener('input', (e) => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
});

function goActivate() {
  state.activateErr = null;
  $('#activate-error').textContent = '';
  show('activate');
}
$('#btn-hero-activate').onclick = goActivate;


state.zacc = null;
async function refreshZacc() {
  const r = await z.zacc.restore();
  state.zacc = r.ok ? r.account : null;
  const line = $('#zacc-line');
  if (line) line.textContent = state.zacc ? (state.zacc.username || state.zacc.email) : '';
  return state.zacc;
}
$('#btn-zacc-in').onclick = () => window.openZauth && window.openZauth('in');
$('#btn-zacc-up').onclick = () => window.openZauth && window.openZauth('up');
window.addEventListener('zacc:changed', async () => {
  await refreshZacc();
  if (state.license && state.zacc) enterMain();
});

$('#btn-license-logout').onclick = async () => {
  if (!state.license) return goActivate();
  await z.license.logout();
  state.license = null;
  $('#key-input').value = '';
  show('activate');
};


function renderAccount() {
  const p = state.profile;
  $('#acc-name').textContent = p ? p.name : t('notLogged');
  $('#acc-offline').classList.toggle('hidden', !(p && p.offline));

  $('#btn-account').textContent = p && !p.offline ? t('logout') : t('loginMs');
  $('#btn-nick').classList.remove('hidden');
  const sub = $('#acc-sub');
  sub.textContent = p ? (p.offline ? t('accOffline') : t('accOnline')) : t('accGuest');
  sub.classList.toggle('on', !!p);
  const skin = $('#skin-img');
  if (p) skin.src = `https://mc-heads.net/body/${p.offline ? encodeURIComponent(p.name) : p.uuid}/420`;
  else skin.removeAttribute('src');
  renderOutfit();
  const head = $('#acc-head');
  if (p) head.src = `https://mc-heads.net/avatar/${p.offline ? encodeURIComponent(p.name) : p.uuid}/64`;
  else head.removeAttribute('src');
}


$('#acc-chip').onclick = (e) => {
  e.stopPropagation();
  $('#theme-wrap').classList.remove('open');
  $('#acc-wrap').classList.toggle('open');
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('#theme-wrap')) $('#theme-wrap').classList.remove('open');
  if (!e.target.closest('#acc-wrap')) { $('#acc-wrap').classList.remove('open'); nickForm(false); }
});
const closeAccMenu = () => $('#acc-wrap').classList.remove('open');

$('#btn-account').onclick = async () => {
  closeAccMenu();
  if (state.profile && !state.profile.offline) {
    await z.auth.logout();
    state.profile = null;

    const back = await z.auth.offline(state.offlineNick || 'Player');
    if (back.ok) state.profile = back.profile;
    renderAccount();
    return;
  }
  setStatus('loggingIn');
  const r = await z.auth.login();
  if (r.ok) {
    state.profile = r.profile;
    state.ownsGame = true;
    toast(t('hello', { name: r.profile.name }));
    loadCosmetics();
  } else if (r.code) {
    toast(errText(r), true);
  }
  setStatus('ready');
  renderAccount();
};


function nickForm(open) {
  $('#nick-form').classList.toggle('hidden', !open);
  $('#acc-info').classList.toggle('hidden', open);
  if (open) {
    const i = $('#nick-input');
    i.placeholder = t('nickPh');
    i.value = state.offlineNick;
    i.focus();
  }
}
$('#btn-nick').onclick = () => {
  nickForm(true);
};
$('#nick-cancel').onclick = () => nickForm(false);
async function submitNick() {
  const r = await z.auth.offline($('#nick-input').value);
  if (!r.ok) return toast(errText(r), true);
  state.profile = r.profile;
  state.offlineNick = r.profile.name;
  nickForm(false);
  renderAccount();
  toast(t('hello', { name: r.profile.name }));
}
$('#nick-ok').onclick = submitNick;
$('#nick-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitNick();
  if (e.key === 'Escape') nickForm(false);
});
$('#nick-input').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/[^A-Za-z0-9_]/g, '');
});


function renderBuild() {
  const r = state.build;
  const prof = curProfile();
  $('#build-title').textContent = t('readyTitle');
  if (!prof.modded) {
    $('#build-sub').textContent = t('fabricSub', { v: prof.mc });
    $('#mods-sep').classList.toggle('hidden', !state.modCount);
    $('#meta-mods').textContent = state.modCount ? t('modsCount', { n: state.modCount }) : '';
    if (!state.launching) $('#btn-play').disabled = !state.license;
    return;
  }
  $('#mods-sep').classList.toggle('hidden', !state.modCount);
  $('#meta-mods').textContent = state.modCount ? t('modsCount', { n: state.modCount }) : '';
  if (!state.license) {
    $('#build-sub').textContent = t('noKeySub');
    renderNews(t('freeText'));
    ($('#next-release') || {}).textContent = '';
    if (!state.launching) $('#btn-play').disabled = true;
    return;
  }
  if (!r) {
    $('#build-sub').textContent = t('heroLine2');
    return;
  }
  if (!r.ok) {
    $('#build-sub').textContent = errText(r);
    renderNews('');
    return;
  }
  ($('#next-release') || {}).textContent =
    r.next_release_at && !isBeta() ? t('nextRelease', { date: fmtDate(r.next_release_at) }) : '';
  if (!r.build) {
    $('#build-sub').textContent = `Zontas Visuals ${state.modVersion || MOD_VERSION} · Minecraft 1.21.11 · Fabric`;
    renderNews(t('bundledText'));
    if (!state.launching) $('#btn-play').disabled = false;
    return;
  }
  const b = r.build;
  if (!state.launching) $('#btn-play').disabled = false;
  $('#build-sub').textContent = `Zontas Visuals ${state.modVersion || MOD_VERSION} · Minecraft ${b.mc_version} · Fabric`;
  renderNews(b.changelog || '');
}
function renderNews(text) {
  state.changelog = String(text || '');
  renderNewsAll();
}


async function loadNews() {
  const r = await z.news.list();
  state.news = r.ok ? r.items : [];
  renderNewsAll();
}
function newsItems() {
  if (state.news && state.news.length) return state.news;
  const lines = state.changelog.split(/\n+/).map((l) => l.replace(/^[-•*·\s]+/, '').trim()).filter(Boolean);
  if (!lines.length) return [];
  return [{ id: 'cl', title: $('#build-sub').textContent || 'Zontas Visuals', body: lines.join('\n'), tag: 'update', created_at: null }];
}
const tagName = (tag) => ({ update: { uk: 'Оновлення', ru: 'Обновление', en: 'Update', pl: 'Aktualizacja' }, event: { uk: 'Подія', ru: 'Событие', en: 'Event', pl: 'Wydarzenie' }, sale: { uk: 'Акція', ru: 'Акция', en: 'Sale', pl: 'Promocja' }, info: { uk: 'Інфо', ru: 'Инфо', en: 'Info', pl: 'Info' } }[tag] || { uk: tag })[state.lang] || tag;
const shortDate = (iso) => iso ? new Date(iso).toLocaleDateString(window.LOCALES[state.lang] || 'uk-UA') : '';
function renderNewsAll() {
  const items = newsItems();
  const home = $('#home-news');
  if (home) {
    home.innerHTML = '';
    if (!items.length) home.appendChild(Object.assign(document.createElement('div'), { className: 'news-empty', textContent: t('newsEmpty') }));
    items.slice(0, 3).forEach((n) => {
      const d = document.createElement('div');
      d.className = 'news-mini';
      d.innerHTML = '<div class="nt"></div><div class="nm"><span class="tag"></span><span class="nd"></span></div>';
      d.querySelector('.nt').textContent = (n.pinned ? '📌 ' : '') + n.title;
      const tg = d.querySelector('.tag'); tg.textContent = tagName(n.tag); tg.classList.add(n.tag || 'update');
      d.querySelector('.nd').textContent = shortDate(n.created_at);
      d.onclick = () => openTab('news');
      home.appendChild(d);
    });
  }
  const page = $('#news-list');
  if (page) {
    page.innerHTML = '';
    if (!items.length) page.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: t('newsEmpty') }));
    items.forEach((n) => {
      const c = document.createElement('div');
      c.className = 'news-card glass';
      c.innerHTML = '<div><span class="tag"></span><div class="nd"></div></div><div><h3></h3><p></p></div>';
      const tg = c.querySelector('.tag'); tg.textContent = tagName(n.tag); tg.classList.add(n.tag || 'update');
      c.querySelector('.nd').textContent = shortDate(n.created_at);
      c.querySelector('h3').textContent = (n.pinned ? '📌 ' : '') + n.title;
      c.querySelector('p').textContent = n.body || '';
      if (n.image && /^https:\/\//.test(n.image)) {
        const im = document.createElement('img');
        im.className = 'news-img'; im.alt = ''; im.loading = 'lazy'; im.src = n.image;
        im.onerror = () => im.remove();
        c.lastChild.insertBefore(im, c.lastChild.firstChild);
      }
      if (n.url) {
        const a = document.createElement('button');
        a.className = 'link'; a.textContent = t('readMore');
        a.onclick = () => z.openExternal(n.url);
        c.lastChild.appendChild(a);
      }
      page.appendChild(c);
    });
  }
}
$('#btn-all-news').onclick = () => openTab('news');



const thumbCache = Object.create(null);
function drawScene(cv, id) {
  const key = (typeof id === 'string' && id) ? id : 'zontas';
  cv.dataset.id = key;
  if (!cv.width || !cv.height) { cv.width = 224; cv.height = 208; }
  const c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  c.fillStyle = '#191b2c';
  c.fillRect(0, 0, cv.width, cv.height);
  const paint = (img) => {
    const s = Math.max(cv.width / img.width, cv.height / img.height);
    const dw = img.width * s, dh = img.height * s;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
  };
  const img = thumbCache[key];
  if (img && img.complete && img.naturalWidth) { paint(img); return; }
  if (!img) {
    const el = new Image();
    el.onload = () => { if (cv.dataset.id === key) paint(el); };
    el.src = `bg/th-${key}.jpg`;
    thumbCache[key] = el;
  }
}
function renderProfiles() {
  const box = $('#profiles');
  if (!box) return;
  if (!box.children.length) {
    PROFILES.forEach((p) => {
      const b = document.createElement('button');
      b.className = 'prof';
      b.dataset.id = p.id;
      const cv = document.createElement('canvas'); drawScene(cv, p.id);
      b.append(cv);
      b.insertAdjacentHTML('beforeend', `<span class="pn ${p.modded ? 'z' : ''}"></span><span class="pv">${p.mc}</span>`);
      b.onclick = () => selectProfile(p.id);
      box.append(b);
    });
  }
  box.querySelectorAll('.prof').forEach((b) => {
    const p = PROFILES.find((x) => x.id === b.dataset.id);
    b.classList.toggle('active', p.id === state.profile_id);
    b.querySelector('.pn').textContent = p.modded ? t('profZontas') : t('profFabric');
  });
}
const curProfile = () => PROFILES.find((p) => p.id === state.profile_id) || PROFILES[0];
function selectProfile(id) {
  state.profile_id = id;
  z.settings.set({ profile: id });
  if (window.zontasBg) window.zontasBg.setProfile(id);
  renderProfiles();
  refreshModCount();
  if ($('#tab-workshop').classList.contains('active')) loadWorkshop();
}


async function loadServers() {
  state.servers = (await z.servers.list()).slice(0, 3).map((s) => ({ ...s, ping: undefined }));
  renderServers();
  state.servers.forEach(async (s) => { s.ping = await z.servers.ping(s.ip); renderServers(); });
}
function renderServers() {
  const box = $('#server-list');
  if (!box) return;
  box.innerHTML = '';
  if (!state.servers.length) {
    box.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: t('noServers') }));
    return;
  }
  state.servers.forEach((s) => {
    const row = document.createElement('div');
    row.className = 'srv';
    row.innerHTML = `${s.icon ? '<img alt="">' : '<span class="noicon"></span>'}<div style="min-width:0"><div class="sn"></div><div class="so"><i></i><span></span></div></div>
      <button class="sp"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>`;
    if (s.icon) row.querySelector('img').src = s.icon;
    row.querySelector('.sn').textContent = s.name;
    const st = row.querySelector('.so span');
    st.textContent = s.ping === undefined ? t('srvPinging') : s.ping ? t('srvOnline', { n: s.ping.online }) : t('srvOffline');
    row.querySelector('.so i').classList.toggle('off', !s.ping);
    row.querySelector('.sp').onclick = () => startGame(s.ip);
    box.appendChild(row);
  });
}

function renderOutfit() {
  const box = $('#outfit-list');
  if (!box) return;
  box.innerHTML = '';
  const mine = (state.cosmetics && state.cosmetics.mine) || [];
  if (!state.profile || !mine.length) {
    const d = document.createElement('div');
    d.className = 'outfit-empty';
    d.textContent = state.profile ? t('outfitEmpty') : t('outfitNoLogin');
    box.appendChild(d);
    return;
  }
  mine.forEach((m) => {
    const c = state.cosmetics.all.find((x) => x.id === m.cosmetic_id);
    const tag = document.createElement('span');
    tag.className = 'outfit-tag';
    const b = document.createElement('b');
    b.textContent = t(`slot_${m.slot}`);
    tag.appendChild(b);
    tag.appendChild(document.createTextNode(c ? c.name : m.cosmetic_id));
    box.appendChild(tag);
  });
}
$('#btn-to-wardrobe').onclick = () => document.querySelector('.tab-btn[data-tab="cosmetics"]').click();

async function loadBuild() {
  state.build = state.license ? await z.build.latest() : null;
  renderBuild();
}


function renderPlayLabel() {
  $('#btn-play').textContent = state.playLabel === '…' ? '…' : t(state.playLabel);
}
function setPlayLabel(k) {
  state.playLabel = k;
  renderPlayLabel();
}

async function startGame(server) {
  if (state.launching) return;

  if (!state.license) {
    toast(t('keyRequired'), true);
    goActivate();
    return;
  }

  if (!state.zacc) {
    toast(t('zaccRequired'), true);
    if (window.openZauth) window.openZauth('in');
    return;
  }
  if (!state.profile) {

    const r0 = await z.auth.offline(state.offlineNick || 'Player');
    if (!r0.ok) {
      toast(t('err_need_login'), true);
      setTimeout(() => $('#acc-wrap').classList.add('open'), 0);
      return;
    }
    state.profile = r0.profile;
    state.offlineNick = r0.profile.name;
    renderAccount();
  }
  state.launching = true;
  $('#btn-play').disabled = true;
  $('#dl-ring').classList.add('on');
  setPlayLabel('…');
  setStatus('preparing', null, 2);
  const r = await z.game.play(state.profile_id, server || null);
  if (!r.ok) {
    toast(errText(r), true);
    setStatus('__raw', errText(r), 0);
    resetPlay();
  }
}
$('#btn-play').onclick = () => startGame();
function resetPlay() {
  state.launching = false;
  $('#dl-ring').classList.remove('on');
  $('#btn-play').disabled = !state.license;
  setPlayLabel('play');
}


z.game.onRevoked((e) => {
  state.license = null;
  state.launching = false;
  resetPlay();
  show('activate');
  const msg = t('kickNoKey');
  $('#activate-error').textContent = msg;
  toast(msg, true);
  if (e && e.code && e.code !== 'no_key' && e.code !== 'not_found') {
    state.activateErr = e.code;
  }
});

const PROGRESS = { assets: 'pr_assets', natives: 'pr_libs', classes: 'pr_libs', 'classes-custom': 'pr_fabric', 'classes-maven-custom': 'pr_fabric' };
z.game.onProgress((e) => {
  if (!e || !e.total) return;
  state.status = ['__raw', `${t(PROGRESS[e.type] || 'pr_files')}: ${e.task}/${e.total}`];
  renderStatus();
  $('#progress-bar').style.width = `${(e.task / e.total) * 100}%`;
});
z.game.onState((s) => {
  if (s.stage === 'running') {
    setStatus('st_running', null, 100);
    $('#dl-ring').classList.remove('on');
    setPlayLabel('inGame');
  } else if (s.stage === 'closed') {
    setStatus(s.code === 0 || s.code == null ? 'st_closed' : 'st_crashed', { code: s.code }, 0);
    resetPlay();
  } else {
    setStatus(`st_${s.stage}`, { version: s.version || '' });
  }
});


async function loadCosmetics() {
  const r = await z.cosmetics.list();
  state.cosErr = r.ok ? null : r;
  if (r.ok) state.cosmetics = r;
  renderCosmetics();
  renderOutfit();
}

function capePreview(url) {
  const c = document.createElement('canvas');
  c.width = 10;
  c.height = 16;
  const img = new Image();
  img.onload = () => {
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const s = img.width / 64;
    ctx.drawImage(img, 1 * s, 1 * s, 10 * s, 16 * s, 0, 0, 10, 16);
  };
  img.src = url;
  return c;
}

function emptyBox(text) {
  const d = document.createElement('div');
  d.className = 'empty';
  d.textContent = text;
  return d;
}

function renderCosmetics() {
  const grid = $('#cosmetics-grid');
  grid.innerHTML = '';
  const note = $('#cosmetics-note');
  const needKey = !state.license;
  note.classList.toggle('hidden', !!state.profile && !needKey);
  note.textContent = needKey ? t('cosNeedKey') : t('cosLoginNote');
  if (state.cosErr) {
    grid.appendChild(emptyBox(errText(state.cosErr)));
    return;
  }

  const items = state.cosmetics.all.filter((c) => c.slot === state.slot);
  const equipped = (state.cosmetics.mine.find((m) => m.slot === state.slot) || {}).cosmetic_id;
  if (!items.length) {
    grid.appendChild(emptyBox(t('cosEmpty')));
    return;
  }

  items.forEach((c, i) => {
    const locked = c.beta_only && !isBeta();
    const on = equipped === c.id;
    const card = document.createElement('div');
    card.className = `card spot cos${on ? ' equipped' : ''}${locked ? ' locked' : ''}`;

    const num = document.createElement('div');
    num.className = 'num';
    num.textContent = String(i + 1).padStart(2, '0');
    card.appendChild(num);

    if (c.preview_url) {
      const img = document.createElement('img');
      img.src = c.preview_url;
      card.appendChild(img);
    } else if (c.texture_url && c.slot === 'cape') {
      card.appendChild(capePreview(c.texture_url));
    } else {
      card.appendChild(document.createElement('img'));
    }

    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = c.name;
    card.appendChild(name);

    if (c.beta_only) {
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.textContent = 'BETA';
      card.appendChild(tag);
    }

    const btn = document.createElement('button');
    btn.className = `btn sm ${on ? 'btn-ghost' : 'btn-accent'}`;
    btn.textContent = locked ? t('betaOnly') : on ? t('unequip') : t('equip');
    btn.disabled = locked || !state.profile || !state.license;
    btn.onclick = async () => {
      btn.disabled = true;
      const r = await z.cosmetics.set(state.slot, on ? null : c.id);
      if (!r.ok) {
        toast(errText(r), true);
        btn.disabled = false;
        return;
      }
      toast(on ? t('removed') : t('equipped', { name: c.name }));
      loadCosmetics();
    };
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

$$('#slot-tabs .chip').forEach((chip) => {
  chip.onclick = () => {
    $$('#slot-tabs .chip').forEach((c) => c.classList.toggle('active', c === chip));
    state.slot = chip.dataset.slot;
    renderCosmetics();
  };
});


const BOOST_UI = {
  balanced:    { fps: 260, rd: 12, shadows: true,  clouds: true },
  performance: { fps: 360, rd: 10, shadows: false, clouds: true },
  max:         { fps: 500, rd: 8,  shadows: false, clouds: false }
};
let boostPreset = 'performance';

function renderBoostPreset() {
  $$('#boost-presets .boost-card').forEach((b) => b.classList.toggle('active', b.dataset.preset === boostPreset));
}

async function loadBoost() {
  if (!z.boost) return;
  renderBoostPreset();
  const r = await z.boost.status(state.profile_id).catch(() => null);
  if (!r) return;
  const p = PROFILES.find((x) => x.id === state.profile_id) || PROFILES[0];
  $('#boost-info').textContent = `${t('boostInfo', { cpu: r.cpuLogical, ram: r.ramGb, profile: p.id })} · ${t('boostInfoNow', { fps: r.maxFps || '—', rd: r.renderDistance || '—', threads: r.sodiumThreads ?? 'auto' })}`;
  $('#boost-fps').textContent = r.maxFps || '—';
  if (r.preset && BOOST_UI[r.preset]) boostPreset = r.preset;
  const cfg = BOOST_UI[boostPreset];
  const hasSaved = r.preset !== 'custom' && r.maxFps > 0;
  $('#boost-fps-range').value = hasSaved ? r.maxFps : cfg.fps;
  $('#boost-rd-range').value = hasSaved && r.renderDistance ? r.renderDistance : cfg.rd;
  $('#boost-shadows').checked = hasSaved ? !!r.shadows : cfg.shadows;
  $('#boost-clouds').checked = hasSaved ? !!r.clouds : cfg.clouds;
  $('#boost-fps-val').textContent = $('#boost-fps-range').value;
  $('#boost-rd-val').textContent = $('#boost-rd-range').value;
  renderBoostPreset();
}

async function applyBoost() {
  if (!z.boost) return;
  const btn = $('#boost-apply');
  btn.disabled = true;
  try {
    const patch = {
      preset: boostPreset,
      fps: Number($('#boost-fps-range').value),
      renderDistance: Number($('#boost-rd-range').value),
      shadows: $('#boost-shadows').checked,
      clouds: $('#boost-clouds').checked
    };
    const r = await z.boost.apply(state.profile_id, patch);
    if (!r) throw new Error('boost_failed');
    $('#boost-fps').textContent = r.maxFps || '—';
    $('#boost-info').textContent = `${t('boostInfo', { cpu: r.cpuLogical, ram: r.ramGb, profile: state.profile_id })} · ${t('boostInfoNow', { fps: r.maxFps || '—', rd: r.renderDistance || '—', threads: r.sodiumThreads ?? 'auto' })}`;
    toast(t('boostApplied', { preset: t(boostPreset === 'max' ? 'boostMax' : boostPreset === 'performance' ? 'boostPerf' : 'boostBalanced') }));
  } catch (e) {
    toast(t('boostError'), true);
  } finally {
    btn.disabled = false;
  }
}

function wireBoost() {
  if (!$('#boost-presets')) return;
  $$('#boost-presets .boost-card').forEach((b) => (b.onclick = () => {
    boostPreset = b.dataset.preset;
    const cfg = BOOST_UI[boostPreset];
    $('#boost-fps-range').value = cfg.fps;
    $('#boost-rd-range').value = cfg.rd;
    $('#boost-shadows').checked = cfg.shadows;
    $('#boost-clouds').checked = cfg.clouds;
    $('#boost-fps-val').textContent = cfg.fps;
    $('#boost-rd-val').textContent = cfg.rd;
    renderBoostPreset();
  }));
  $('#boost-fps-range').oninput = (e) => ($('#boost-fps-val').textContent = e.target.value);
  $('#boost-rd-range').oninput = (e) => ($('#boost-rd-val').textContent = e.target.value);
  $('#boost-apply').onclick = applyBoost;
  $('#boost-refresh').onclick = loadBoost;
}
wireBoost();


function openTab(name) {
  $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  $$('.tab').forEach((x) => x.classList.toggle('active', x.id === `tab-${name}`));
  document.body.classList.toggle('page-mode', name !== 'play');
  if (name === 'cosmetics') loadCosmetics();
  if (name === 'workshop') loadWorkshop();
  if (name === 'news') loadNews();
  if (name === 'tools' && window.zontasTools) window.zontasTools.open();
  if (name === 'boost') loadBoost();
  if (name === 'play') { loadServers(); refreshModCount(); }
}
$$('.tab-btn').forEach((btn) => (btn.onclick = () => openTab(btn.dataset.tab)));
$('#btn-home-mods').onclick = () => openTab('workshop');
$('#btn-home-boost').onclick = () => openTab('boost');
$('#btn-home-dir').onclick = () => z.settings.openGameDir();


const CATS = ['', 'optimization', 'utility', 'library', 'decoration', 'adventure', 'social', 'equipment', 'magic'];
const fmtNum = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n);
async function refreshModCount() {
  const r = await z.workshop.list(state.profile_id, 'mod');
  state.modCount = r.ok ? r.mods.filter((m) => m.enabled).length + (state.profile_id === 'zontas' ? 1 : 0) : 0;
  renderBuild();
}
async function loadWorkshop(append = false) {
  const ws = state.ws;
  if (ws.mode === 'installed') {
    const r = await z.workshop.list(state.profile_id, ws.type);
    ws.installed = r.ok ? r.mods : [];
    renderWorkshop();
    return;
  }
  if (!append) ws.offset = 0;
  const token = (ws.token = Math.random());
  const r = await z.workshop.search({ query: ws.q, sort: ws.sort, category: ws.cat, offset: ws.offset, profile: state.profile_id, type: ws.type });
  if (token !== ws.token) return;
  if (!r.ok) { toast(errText(r), true); return; }
  ws.total = r.total;
  ws.cats = r.categories || null;
  ws.hits = append ? ws.hits.concat(r.hits) : r.hits;
  renderWorkshop();
}
function modRow(o) {
  const row = document.createElement('div');
  row.className = 'mod glass';
  row.innerHTML = `${o.icon ? '<img alt="">' : '<span class="noicon"></span>'}<div class="mi"><div class="mt"></div><div class="md"></div></div>`;
  if (o.icon) row.querySelector('img').src = o.icon;
  const mt = row.querySelector('.mt');
  mt.textContent = o.title;
  if (o.author) { const a = document.createElement('span'); a.textContent = o.author; mt.appendChild(a); }
  row.querySelector('.md').textContent = o.desc || '';
  return row;
}
function renderWorkshop() {
  const ws = state.ws;
  $$('#ws-mode button').forEach((b) => b.classList.toggle('active', b.dataset.mode === ws.mode));
  $$('#ws-sort button').forEach((b) => b.classList.toggle('active', b.dataset.sort === ws.sort));
  $('#ws-sortrow').classList.toggle('hidden', ws.mode !== 'browse');
  $('#ws-q').parentElement.classList.toggle('hidden', ws.mode !== 'browse');
  $('#ws-profiles').innerHTML = PROFILES.map((p) => `<button class="side-item ${p.id === state.profile_id ? 'active' : ''}" data-prof="${p.id}"><span>${p.modded ? t('profZontas') : t('profFabric')}</span><span class="hint">${p.mc}</span></button>`).join('');
  $$('#ws-profiles .side-item').forEach((b) => (b.onclick = () => selectProfile(b.dataset.prof)));
  const cats = ['', ...(ws.type === 'mod' ? CATS.slice(1) : (ws.cats || []))];
  const catName = (c) => { const k = 'cat_' + (c || 'all'); const v = t(k); return v === k ? c.charAt(0).toUpperCase() + c.slice(1).replace(/-/g, ' ') : v; };
  $('#ws-cats').innerHTML = cats.map((c) => `<button class="side-cat ${c === ws.cat ? 'active' : ''}" data-cat="${c}">${catName(c)}</button>`).join('');
  $$('#ws-cats .side-cat').forEach((b) => (b.onclick = () => { ws.cat = b.dataset.cat; ws.mode = 'browse'; loadWorkshop(); }));
  const list = $('#ws-list');
  list.innerHTML = '';
  if (ws.mode === 'installed') {
    $('#ws-more').classList.add('hidden');
    const mods = ws.installed || [];
    if (!mods.length) list.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: t('wsEmptyInstalled') }));
    mods.forEach((m) => {
      const row = modRow({ icon: m.icon, title: m.title, desc: m.version ? `${m.file} · ${m.version}` : m.file });
      const sw = document.createElement('input');
      sw.type = 'checkbox'; sw.className = 'switch'; sw.checked = m.enabled;
      sw.onchange = async () => { const r = await z.workshop.toggle(m.file, sw.checked, state.profile_id, ws.type); if (!r.ok) toast(errText(r), true); refreshModCount(); };
      const del = document.createElement('button');
      del.className = 'btn btn-ghost sm danger'; del.textContent = t('remove');
      del.onclick = async () => { const r = await z.workshop.remove(m.file, state.profile_id, ws.type); if (!r.ok) return toast(errText(r), true); toast(t('wsRemoved')); loadWorkshop(); refreshModCount(); };
      row.append(sw, del);
      list.appendChild(row);
    });
    return;
  }
  $('#ws-count').textContent = t('wsCount', { n: ws.total.toLocaleString(window.LOCALES[state.lang] || 'uk-UA') });
  if (!ws.hits.length) list.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: t('wsNoResults') }));
  ws.hits.forEach((h) => {
    const row = modRow({ icon: h.icon, title: h.title, author: h.author, desc: h.description });
    const dl = document.createElement('div');
    dl.className = 'mdl';
    dl.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span></span>';
    dl.querySelector('span').textContent = fmtNum(h.downloads);
    const btn = document.createElement('button');
    const busy = ws.busy[h.id];
    btn.className = `btn sm ${h.installed ? 'btn-ghost done' : 'btn-ghost'}`;
    btn.textContent = busy ? t('installing') : h.installed ? t('installed') : t('install');
    btn.disabled = !!busy || h.installed;
    btn.onclick = async () => {
      ws.busy[h.id] = true; renderWorkshop();
      const r = await z.workshop.install(h.id, state.profile_id, ws.type);
      delete ws.busy[h.id];
      if (!r.ok) toast(errText(r), true);
      else { h.installed = true; toast(t('wsInstalledOk', { name: h.title })); refreshModCount(); }
      renderWorkshop();
    };
    row.append(dl, btn);
    list.appendChild(row);
  });
  $('#ws-more').classList.toggle('hidden', ws.hits.length >= ws.total || !ws.hits.length);
}
let wsTimer;
$('#ws-q').addEventListener('input', (e) => { state.ws.q = e.target.value; clearTimeout(wsTimer); wsTimer = setTimeout(() => loadWorkshop(), 350); });
$$('#ws-sort button').forEach((b) => (b.onclick = () => { state.ws.sort = b.dataset.sort; loadWorkshop(); }));
$$('#ws-mode button').forEach((b) => (b.onclick = () => { state.ws.mode = b.dataset.mode; loadWorkshop(); }));
$('#ws-more').onclick = () => { state.ws.offset = state.ws.hits.length; loadWorkshop(true); };
$('#ws-dir').onclick = () => z.workshop.openDir(state.profile_id, state.ws.type);
function setWsType(type) {
  state.ws.type = type; state.ws.cat = ''; state.ws.cats = null; state.ws.hits = [];
  $$('#ws-type button').forEach((b) => b.classList.toggle('active', b.dataset.type === type));
  loadWorkshop();
}
$$('#ws-type button').forEach((b) => (b.onclick = () => setWsType(b.dataset.type)));


async function loadSettings() {
  const s = await z.settings.get();
  state.lang = window.I18N[s.lang] ? s.lang : 'uk';
  state.modVersion = s.modVersion || MOD_VERSION;
  const sp = String(s.profile || '').replace(/^vanilla-/, 'fabric-');
  state.profile_id = PROFILES.find((p) => p.id === sp) ? sp : 'zontas';
  setTheme(s.theme || LEGACY_THEME[s.accent] || 'violet', false);
  $('#ram-range').value = s.ram;
  $('#ram-value').textContent = s.ram;
  setRamMeta(s.ram);
  $('#reduce-motion').checked = !!s.reduceMotion;
  setCalm(!!s.reduceMotion);
  $('#mini-mode').checked = !!s.compactMode;
  $('#ui-font').value = s.uiFont || 'system';
  document.body.dataset.font = s.uiFont || 'system';
  document.body.classList.toggle('custom-bg', !!s.customBg);
  document.body.classList.toggle('mini-mode', !!s.compactMode);
  applyCustomBg(!!s.customBg);
  $('#java-path').value = s.javaPath || '';
  $('#close-on-launch').checked = !!s.closeOnLaunch;
  $('#game-dir').textContent = s.gameDir;
  $('#app-version').textContent = `Zontas Launcher v${s.version} \u00b7 Zontas Visuals v${state.modVersion}`;
  state.ownsGame = !!s.ownsGame;
  state.offlineNick = s.offlineNick || '';
  state.skippedKey = !!s.skippedKey;
  if (s.compactMode) { z.settings.mini(true); window.zontasMini(true); }
}
function setRamMeta(mb) {
  const gb = Number(mb) / 1024;
  $('#meta-ram').textContent = Number.isInteger(gb) ? gb : gb.toFixed(1);
}
function setCalm(on) {
  document.body.classList.toggle('calm', on);
  if (window.zontasBg) window.zontasBg.setCalm(on);
}
$('#reduce-motion').onchange = (e) => {
  setCalm(e.target.checked);
  z.settings.set({ reduceMotion: e.target.checked });
};


let customBgUrl = null;
async function applyCustomBg(has) {
  if (!has) {
    customBgUrl = null;
    if (window.zontasBg) window.zontasBg.setCustom(null);
    return;
  }
  const d = await z.settings.bgData();
  customBgUrl = d && d.url ? d.url : null;
  if (window.zontasBg) window.zontasBg.setCustom(customBgUrl);
}
$('#btn-bg').onclick = async () => {
  const r = await z.settings.pickBg();
  if (!r) return;
  await applyCustomBg(true);
  document.body.classList.add('custom-bg');
};
$('#btn-bg-clear').onclick = async () => {
  await z.settings.clearBg();
  await applyCustomBg(false);
  document.body.classList.remove('custom-bg');
};
$('#mini-mode').onchange = async (e) => {
  const on = e.target.checked;
  await z.settings.mini(on);
  window.zontasMini(on);
  z.settings.set({ compactMode: on });
};
window.zontasMini = (on) => {
  document.body.classList.toggle('mini-mode', on);
  const p = PROFILES.find((x) => x.id === state.profile_id);
  const label = p ? `${p.modded ? 'Zontas' : 'Fabric'} ${p.mc}` : 'Zontas Visuals';
  const el = $('#mini-profile');
  if (el) el.textContent = label;
  const st = $('#mini-status');
  if (st) st.textContent = on ? (state.license ? t('ready') : '') : '';
  if (window.zontasBg) window.zontasBg.redraw();
};
$('#mini-play').onclick = () => startGame();
$('#mini-back').onclick = () => {
  const cb = $('#mini-mode');
  if (cb) cb.checked = false;
  document.body.classList.remove('mini-mode');
  z.settings.mini(false);
  z.settings.set({ compactMode: false });
  if (window.zontasBg) window.zontasBg.redraw();
};
$('#ui-font').onchange = (e) => {
  document.body.dataset.font = e.target.value;
  z.settings.set({ uiFont: e.target.value });
};
$('#ram-range').oninput = (e) => {
  $('#ram-value').textContent = e.target.value;
  setRamMeta(e.target.value);
};
$('#ram-range').onchange = (e) => z.settings.set({ ram: Number(e.target.value) });
$('#java-path').onchange = (e) => z.settings.set({ javaPath: e.target.value.trim() });
$('#btn-java').onclick = async () => {
  const p = await z.settings.pickJava();
  if (p) {
    $('#java-path').value = p;
    z.settings.set({ javaPath: p });
  }
};
$('#close-on-launch').onchange = (e) => z.settings.set({ closeOnLaunch: e.target.checked });
$('#btn-open-dir').onclick = () => z.settings.openGameDir();


async function enterMain() {
  show('main');
  renderAll();
  loadBuild();
  loadNews();
  loadServers();
  refreshModCount();
  state.profile = await z.auth.restore();

  if (!state.profile) {
    const r = await z.auth.offline(state.offlineNick || 'Player');
    if (r.ok) {
      state.profile = r.profile;
      state.offlineNick = r.profile.name;
    }
  }
  renderAccount();
  if (state.profile) loadCosmetics();
}

(async function boot() {
  await loadSettings();
  renderAll();

  const lic = await z.license.status();
  state.license = lic.ok ? lic : null;
  await refreshZacc();
  if (!state.license) {
    show('activate');
    if (lic.code) toast(errText(lic), true);
    return;
  }

  if (!state.zacc) {
    show('activate');
    return;
  }
  enterMain();
})();
