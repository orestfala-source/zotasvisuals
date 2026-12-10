const { SUPABASE_URL, SUPABASE_KEY } = require('./config');

const headers = {
  apikey: SUPABASE_KEY,
  'Content-Type': 'application/json',
  Accept: 'application/json'
};

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  } catch (e) {
    throw new Error('network');
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    console.error('[supabase]', res.status, data);
    throw new Error('server_error');
  }
  return data;
}

const rpc = (fn, args) => request(`/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });

module.exports = {
  activate: (key, hwid) => rpc('zv_activate_license', { p_key: key, p_hwid: hwid }),
  check: (key, hwid) => rpc('zv_check_license', { p_key: key, p_hwid: hwid }),
  latestBuild: (key, hwid) => rpc('zv_get_latest_build', { p_key: key, p_hwid: hwid }),
  setCosmetic: (key, hwid, nickname, uuid, slot, cosmeticId) =>
    rpc('zv_set_cosmetic', {
      p_key: key, p_hwid: hwid, p_nickname: nickname, p_uuid: uuid, p_slot: slot, p_cosmetic_id: cosmeticId
    }),
  authorContent: (key, hwid) => rpc('zv_author_content', { p_key: key, p_hwid: hwid }),
  authorDownloaded: (key, hwid, id) => rpc('zv_author_downloaded', { p_key: key, p_hwid: hwid, p_id: id }),

  news: () => request('/rest/v1/zv_news?select=id,title,body,tag,url,image,pinned,created_at&published=eq.true&order=pinned.desc,created_at.desc&limit=30')
    .catch(() => request('/rest/v1/zv_news?select=id,title,body,tag,url,created_at&published=eq.true&order=created_at.desc&limit=30')),
  listCosmetics: () => request('/rest/v1/zv_cosmetics?select=*&enabled=eq.true&order=sort.asc'),
  playerCosmetics: (nickname) =>
    request(`/rest/v1/zv_player_cosmetics?select=slot,cosmetic_id&nickname=eq.${encodeURIComponent(nickname.toLowerCase())}`)
};
