

const store = require('./store');
const { SUPABASE_URL, SUPABASE_KEY, SITE_URL } = require('./config');

const H = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
let session = null;

async function call(path, body) {
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, { method: 'POST', headers: H, body: JSON.stringify(body) });
  } catch { throw new Error('network'); }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    const m = String(j.error_description || j.msg || j.message || j.error || '').toLowerCase();
    if (m.includes('invalid login')) throw new Error('z_wrong');
    if (m.includes('not confirmed')) throw new Error('z_not_confirmed');
    if (m.includes('already registered') || m.includes('already exists')) throw new Error('z_exists');
    if (m.includes('username_taken') || m.includes('database error saving')) throw new Error('z_login_taken');
    if (m.includes('rate') || res.status === 429) throw new Error('z_too_many');
    throw new Error('server_error');
  }
  return j;
}

const pub = () => session && session.user ? {
  email: session.user.email,
  username: (session.user.user_metadata && session.user.user_metadata.username) || null
} : null;

function keep(j) {
  session = { access_token: j.access_token, refresh_token: j.refresh_token, user: j.user };
  store.set('zRefresh', j.refresh_token);
  return pub();
}

async function signIn(ident, password) {
  ident = String(ident || '').trim();
  let email = ident.toLowerCase();
  if (!ident.includes('@')) {

    const r = await call('/rest/v1/rpc/zv_login_email', { p_login: ident, p_pass: password });
    if (!r) throw new Error('z_wrong');
    email = r;
  }
  return keep(await call('/auth/v1/token?grant_type=password', { email, password }));
}

async function signUp(email, username, password) {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username || '')) throw new Error('z_bad_login');
  const free = await call('/rest/v1/rpc/zv_login_available', { p_login: username }).catch(() => true);
  if (free === false) throw new Error('z_login_taken');
  const j = await call('/auth/v1/signup', { email: String(email).trim().toLowerCase(), password, data: { username } });
  if (j.access_token) return { ...keep(j), confirm: false };
  return { email, username, confirm: true };
}

let restoring = null;



function restore(force) {
  if (restoring) return restoring;
  restoring = doRestore(!!force).finally(() => { restoring = null; });
  return restoring;
}

async function doRestore(force) {
  if (session && !force) return pub();
  const rt = store.get('zRefresh');
  if (!rt) return null;
  try { return keep(await call('/auth/v1/token?grant_type=refresh_token', { refresh_token: rt })); }
  catch (e) { if (e.message !== 'network') store.set('zRefresh', null); return null; }
}

function logout() { session = null; store.set('zRefresh', null); return true; }


async function myKeys() {
  if (!session) throw new Error('z_need_login');
  let res;
  try {
    res = await fetch(`${SITE_URL}/api/my-keys`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accessToken: session.access_token }) });
  } catch { throw new Error('network'); }
  if (res.status === 401) { await restore(true); throw new Error('z_need_login'); }
  const j = await res.json().catch(() => ({}));
  return j.keys || [];
}


async function bindKey(key, hwid, nick) {
  if (!session) await restore();
  if (!session) return { ok: false, code: 'zacc_need_login' };
  const send = () => fetch(`${SUPABASE_URL}/rest/v1/rpc/zv_key_bind_account`, {
    method: 'POST',
    headers: { ...H, Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ p_key: key, p_hwid: hwid, p_nick: nick || null })
  });
  let res;
  try { res = await send(); } catch { return { ok: false, code: 'network' }; }
  if (res.status === 401) {
    await restore(true);
    if (!session) return { ok: false, code: 'zacc_need_login' };
    try { res = await send(); } catch { return { ok: false, code: 'network' }; }
  }
  const j = await res.json().catch(() => null);
  if (!res.ok || !j) return { ok: false, code: res.status === 404 ? 'server_error' : 'server_error' };
  return j.ok ? j : { ok: false, code: j.error || 'unknown' };
}

module.exports = { signIn, signUp, restore, logout, myKeys, bindKey, current: pub };
