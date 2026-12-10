
(function () {
  const z = window.zontas;
  if (!z || !z.updater) return;
  const L = {
    uk: { dl: 'Оновлення лаунчера {v}', ready: 'Оновлення {v} готове', restart: 'Перезапустити', later: 'Пізніше', game: 'Спершу закрий гру — оновлення встановиться після цього', err: 'Не вдалося перевірити оновлення' },
    ru: { dl: 'Обновление лаунчера {v}', ready: 'Обновление {v} готово', restart: 'Перезапустить', later: 'Позже', game: 'Сначала закрой игру — обновление установится после этого', err: 'Не удалось проверить обновление' },
    en: { dl: 'Launcher update {v}', ready: 'Update {v} is ready', restart: 'Restart', later: 'Later', game: 'Close the game first — the update will install after that', err: 'Could not check for updates' },
    pl: { dl: 'Aktualizacja launchera {v}', ready: 'Aktualizacja {v} gotowa', restart: 'Uruchom ponownie', later: 'Później', game: 'Najpierw zamknij grę', err: 'Nie udało się sprawdzić aktualizacji' }
  };
  const tr = (k, v) => {
    const lang = (typeof state !== 'undefined' && state && state.lang) || document.documentElement.lang || 'uk';
    return ((L[lang] || L.uk)[k] || L.uk[k]).replace('{v}', v || '');
  };

  const box = document.createElement('div');
  box.id = 'upd-banner';
  box.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:9999;display:none;min-width:260px;max-width:340px;padding:12px 14px;border-radius:16px;' +
    'background:rgba(22,18,34,.9);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);color:#fff;font:500 13px/1.35 system-ui,Segoe UI,sans-serif;' +
    'box-shadow:0 14px 34px rgba(0,0,0,.45), inset 0 0 0 1px rgba(255,255,255,.09);';
  document.body.appendChild(box);
  let dismissed = null;

  function render(s) {
    if (!s) return;
    if (s.stage === 'downloading') {
      const p = Math.max(0, Math.min(100, s.percent || 0));
      box.innerHTML = `<div style="display:flex;justify-content:space-between;gap:10px"><span>${tr('dl', 'v' + (s.version || ''))}</span><b>${p}%</b></div>` +
        `<div style="margin-top:8px;height:5px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden"><div style="height:100%;width:${p}%;border-radius:9px;background:var(--accent,#A78BFA);transition:width .4s"></div></div>`;
      box.style.display = 'block';
    } else if (s.stage === 'ready') {
      if (dismissed === s.version) return;
      box.innerHTML = `<div style="margin-bottom:10px">✨ ${tr('ready', 'v' + (s.version || ''))}</div>` +
        `<div style="display:flex;gap:8px"><button id="upd-go" class="btn btn-accent sm" style="flex:1">${tr('restart')}</button><button id="upd-later" class="btn btn-ghost sm">${tr('later')}</button></div>`;
      box.style.display = 'block';
      box.querySelector('#upd-go').onclick = async () => {
        const r = await z.updater.install();
        if (r && !r.ok && r.code === 'game_running') {
          box.querySelector('div').textContent = tr('game');
        }
      };
      box.querySelector('#upd-later').onclick = () => { dismissed = s.version; box.style.display = 'none'; };
    } else {
      box.style.display = 'none';
    }
  }

  z.updater.onState(render);
  z.updater.state().then(render).catch(() => {});
})();
