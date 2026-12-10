
(function () {
  const vm = { keys: null, open: false };
  const zstate = { account: null, mode: 'in' };
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));


  function renderZacc() {
    const box = $('#zacc-box');
    if (!box) return;
    const a = zstate.account;
    box.innerHTML = a
      ? `<div class="zacc-line"><b>${esc(a.username || a.email)}</b><span class="hint">${esc(a.email)}</span></div>
         <button class="menu-item" id="za-keys">${t('zMyKeys')}</button><button class="menu-item" id="za-out">${t('logout')}</button>`
      : `<button class="menu-item" id="za-open">${t('zSignIn')}</button>`;
    const o = $('#za-open'); if (o) o.onclick = () => openZauth('in');
    const k = $('#za-keys'); if (k) k.onclick = (e) => { e.stopPropagation(); vm.open = !vm.open; if (vm.open) loadKeys(); else renderKeys(); };
    renderKeys();
    const out = $('#za-out'); if (out) out.onclick = async () => { await z.zacc.logout(); zstate.account = null; vm.keys = null; vm.open = false; renderZacc(); toast(t('zLoggedOut')); window.dispatchEvent(new Event('zacc:changed')); };
  }
  function setZMode(m) {
    zstate.mode = m;
    $$('#zauth-mode button').forEach((b) => b.classList.toggle('active', b.dataset.m === m));
    $('#zauth-title').textContent = m === 'up' ? t('authTitleUp') : t('authTitleIn');
    const sub = $('#zauth-sub');
    if (sub) sub.textContent = m === 'up' ? t('authSubUp') : t('authSubIn');
    $('#za-email').placeholder = m === 'up' ? t('zEmail') : t('zEmailOrLogin');
    $('#za-login').placeholder = t('zLogin');
    $('#za-pass').placeholder = t('zPass');
    const lbl = $('#lbl-email');
    if (lbl) lbl.textContent = m === 'up' ? t('authEmailLabel') : t('authIdentLabel');
    $('#wrap-login').classList.toggle('hidden', m !== 'up');
    $('#wrap-email').classList.toggle('auth-wide', m !== 'up');
    $('#za-submit').textContent = m === 'up' ? t('zCreate') : t('zIn');
    $('#za-msg').textContent = '';
  }
  function openZauth(m) { $('#acc-wrap').classList.remove('open'); setZMode(m); $('#zauth').classList.remove('hidden'); setTimeout(() => $('#za-email').focus(), 50); }
  window.openZauth = openZauth;
  $('#zauth-close').onclick = () => $('#zauth').classList.add('hidden');
  $('#zauth').onclick = (e) => { if (e.target.id === 'zauth') $('#zauth').classList.add('hidden'); };
  $$('#zauth-mode button').forEach((b) => (b.onclick = () => setZMode(b.dataset.m)));
  $('#za-login').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/[^A-Za-z0-9_]/g, ''); });
  const zerr = (r) => { const k = 'err_' + r.code; const v = t(k); return v === k ? errText(r) : v; };
  $('#zauth-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const msg = $('#za-msg'); msg.style.color = '';
    const ident = $('#za-email').value.trim(), pass = $('#za-pass').value, login = $('#za-login').value.trim();
    if (pass.length < 8) { msg.textContent = t('err_z_short'); return; }
    if (zstate.mode === 'up' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(ident)) { msg.textContent = t('err_z_bad_email'); return; }
    const btn = $('#za-submit'); btn.disabled = true;
    const r = zstate.mode === 'up' ? await z.zacc.signUp(ident, login, pass) : await z.zacc.signIn(ident, pass);
    btn.disabled = false;
    if (!r.ok) { msg.textContent = zerr(r); return; }
    if (r.account && r.account.confirm) { msg.style.color = 'var(--accent)'; msg.textContent = t('zCheckMail', { email: ident }); return; }
    zstate.account = r.account;
    $('#zauth').classList.add('hidden');
    $('#za-pass').value = '';
    renderZacc();
    toast(t('hello', { name: r.account.username || r.account.email }));
    loadKeys();
    window.dispatchEvent(new Event('zacc:changed'));
  };




  async function loadKeys() {
    if (!zstate.account) return;
    vm.keys = 'loading'; renderKeys();
    const r = await z.zacc.keys();
    vm.keys = r.ok ? r.keys : [];
    if (!r.ok && r.code) toast(zerr(r), true);
    renderKeys();
  }
  function renderKeys() {
    const box = $('#zacc-box');
    if (!box) return;
    let list = box.querySelector('.za-keys');
    if (!vm.open || !zstate.account) { if (list) list.remove(); return; }
    if (!list) { list = document.createElement('div'); list.className = 'za-keys vm-keys'; box.querySelector('#za-keys').after(list); }
    if (vm.keys === 'loading' || vm.keys == null) { list.innerHTML = `<span class="hint">…</span>`; return; }
    if (!vm.keys.length) {
      list.innerHTML = `<span class="hint">${t('zNoKeys')}</span>${state.license ? '' : `<button class="btn btn-accent sm" id="za-buy">${t('vmBuy')}</button>`}`;
    } else {
      list.innerHTML = vm.keys.map((k) => `<div class="vm-key"><code>${esc(k.key)}</code><span class="hint">${k.channel === 'beta' ? 'BETA' : ''}</span><button class="btn btn-ghost sm" data-actkey="${esc(k.key)}">${t('vmActivateHere')}</button></div>`).join('');
    }
    list.onclick = (e) => e.stopPropagation();
    const buy = list.querySelector('#za-buy'); if (buy) buy.onclick = () => z.visuals.buy();
    list.querySelectorAll('[data-actkey]').forEach((btn) => (btn.onclick = async () => {
      btn.disabled = true;
      const r = await z.license.activate(btn.dataset.actkey);
      btn.disabled = false;
      if (!r.ok) return toast(errText(r), true);
      state.license = r;
      toast(r.channel === 'beta' ? t('betaActivated') : t('keyActivated'));
      renderAll();
    }));
  }

  window.vmRefresh = () => { renderZacc(); };


  z.zacc.restore().then((r) => { zstate.account = r.ok ? r.account : null; renderZacc(); });
  renderZacc();
})();
