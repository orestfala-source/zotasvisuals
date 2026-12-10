
(function () {
  const root = document.getElementById('tools-root');
  if (!root || !window.zontas) return;

  const TXT = {
    uk: { title: '3D-примірочна скінів', sub: 'Потягни модель або покрути колесом, щоб обертати. Скін тягнеться за ніком.', nick: 'Нік', load: 'Завантажити', run: 'Анімація бігу', slim: 'Slim', loading: 'Завантажую скін…', err: 'Не вдалося завантажити скін — перевір нік або інтернет' },
    ru: { title: '3D-примерочная скинов', sub: 'Потяни модель или покрути колесом, чтобы вращать. Скин тянется по нику.', nick: 'Ник', load: 'Загрузить', run: 'Анимация бега', slim: 'Slim', loading: 'Загружаю скин…', err: 'Не удалось загрузить скин — проверь ник или интернет' },
    en: { title: '3D skin viewer', sub: 'Drag the model or use the mouse wheel to rotate. Skins are fetched by nickname.', nick: 'Nickname', load: 'Load', run: 'Running animation', slim: 'Slim', loading: 'Loading skin…', err: 'Could not load the skin — check the nick or connection' },
    pl: { title: 'Przymierzalnia skina 3D', sub: 'Przeciągnij model lub użyj kółka, aby obrócić. Skin pobierany po nicku.', nick: 'Nick', load: 'Wczytaj', run: 'Animacja biegu', slim: 'Slim', loading: 'Ładuję skin…', err: 'Nie udało się wczytać skina' }
  };
  const tr = (k) => {
    const lang = (typeof state !== 'undefined' && state.lang) || 'uk';
    const d = TXT[lang] || TXT.uk;
    return d[k] != null ? d[k] : TXT.uk[k];
  };

  root.insertAdjacentHTML('beforeend', `
    <div class="group-label" id="sk-label">${tr('title')}</div>
    <div class="group glass" id="sk-group">
      <div class="set-row">
        <div><div class="set-title">${tr('nick')}</div><div class="hint" id="sk-sub">${tr('sub')}</div></div>
        <div class="inline">
          <input id="sk-nick" class="input small" maxlength="16" spellcheck="false" placeholder="Notch">
          <button id="sk-load" class="btn-accent btn sm">${tr('load')}</button>
        </div>
      </div>
      <div class="set-row">
        <label class="chk"><input type="checkbox" id="sk-run"> <span id="sk-run-lbl">${tr('run')}</span></label>
        <label class="chk"><input type="checkbox" id="sk-slim"> ${tr('slim')}</label>
      </div>
      <div class="skin-stage" id="sk-stage">
        <div class="skin-scene"><div class="skin-rotor" id="sk-rotor"></div></div>
        <div class="skin-msg hint" id="sk-msg"></div>
      </div>
    </div>`);

  const U = 7;
  const rotor = document.getElementById('sk-rotor');
  const stage = document.getElementById('sk-stage');
  const msg = document.getElementById('sk-msg');


  const PARTS = [
    { id: 'head', w: 8, h: 8, d: 8, x: 0, y: -4, base: [8, 8] },
    { id: 'body', w: 8, h: 12, d: 4, x: 0, y: 6, base: [16, 16] },
    { id: 'arm-r', w: 4, h: 12, d: 4, x: -6, y: 6, base: [40, 16] },
    { id: 'arm-l', w: 4, h: 12, d: 4, x: 6, y: 6, base: [32, 48] },
    { id: 'leg-r', w: 4, h: 12, d: 4, x: -2, y: 18, base: [0, 16] },
    { id: 'leg-l', w: 4, h: 12, d: 4, x: 2, y: 18, base: [16, 48] }
  ];


  function uvFaces(p) {
    const [bx, by] = p.base;
    return {
      front: [bx + 4, by + 4, p.w, p.h],
      back: [bx + 12, by + 4, p.w, p.h],
      right: [bx, by + 4, p.d, p.h],
      left: [bx + 8, by + 4, p.d, p.h],
      top: [bx + 4, by, p.w, p.d],
      bottom: [bx + 8, by, p.w, p.d]
    };
  }

  function faceStyle(uv, w, h, img) {
    return `width:${w}px;height:${h}px;margin-left:${-w / 2}px;margin-top:${-h / 2}px;` +
      `background-image:url('${img}');background-size:${64 * U}px ${64 * U}px;` +
      `background-position:${-uv[0] * U}px ${-uv[1] * U}px;`;
  }

  function build(img, slim) {
    const aw = slim ? 3 : 4;
    rotor.innerHTML = PARTS.map((p) => {
      const bw = p.id.startsWith('arm') ? aw : p.w;
      const pw = bw * U, ph = p.h * U, pd = p.d * U;
      const uv = uvFaces(p);
      const faces = [
        ['front', `translateZ(${pd / 2}px)`, pw, ph],
        ['back', `rotateY(180deg) translateZ(${pd / 2}px)`, pw, ph],
        ['right', `rotateY(90deg) translateZ(${pw / 2}px)`, pd, ph],
        ['left', `rotateY(-90deg) translateZ(${pw / 2}px)`, pd, ph],
        ['top', `rotateX(90deg) translateZ(${ph / 2}px)`, pw, pd],
        ['bottom', `rotateX(-90deg) translateZ(${ph / 2}px)`, pw, pd]
      ];
      const inner = faces.map(([key, tf, fw, fh]) =>
        `<i class="sk-face" style="transform:${tf};${faceStyle(uv[key], fw, fh, img)}"></i>`).join('');
      return `<div class="sk-part sk-${p.id}" style="transform:translate3d(${p.x * U}px,${p.y * U}px,0)"><div class="sk-box">${inner}</div></div>`;
    }).join('');
  }


  let rx = -8, ry = 26, zoom = 1, drag = null;
  const apply = () => {
    rotor.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale(${zoom})`;
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input,button')) return;
    drag = { x: e.clientX, y: e.clientY, rx, ry };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('grabbing');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    ry = drag.ry + (e.clientX - drag.x) * 0.6;
    rx = Math.max(-70, Math.min(70, drag.rx - (e.clientY - drag.y) * 0.5));
    apply();
  });
  const stopDrag = () => { drag = null; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup', stopDrag);
  stage.addEventListener('pointercancel', stopDrag);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(0.6, Math.min(2, zoom - Math.sign(e.deltaY) * 0.08));
    apply();
  }, { passive: false });


  let current = null;
  function load(nick) {
    const n = String(nick || '').trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(n)) { msg.textContent = tr('err'); return; }
    msg.textContent = tr('loading');
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      current = { img: img.src, slim: document.getElementById('sk-slim').checked };
      build(current.img, current.slim);
      apply();
      msg.textContent = `${n} · ${img.naturalWidth}×${img.naturalHeight}`;
    };
    img.onerror = () => { msg.textContent = tr('err'); };

    img.src = `https://mc-heads.net/skin/${encodeURIComponent(n)}?t=${Date.now()}`;
  }

  document.getElementById('sk-load').onclick = () => load(document.getElementById('sk-nick').value);
  document.getElementById('sk-nick').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') load(e.target.value);
  });
  document.getElementById('sk-run').onchange = (e) => rotor.classList.toggle('running', e.target.checked);
  document.getElementById('sk-slim').onchange = () => {
    if (current) { current.slim = document.getElementById('sk-slim').checked; build(current.img, current.slim); apply(); }
  };

  let inited = false;
  function syncTexts() {
    const lab = document.getElementById('sk-label');
    if (lab) lab.textContent = tr('title');
    const sub = document.getElementById('sk-sub');
    if (sub) sub.textContent = tr('sub');
    const run = document.getElementById('sk-run-lbl');
    if (run) run.textContent = tr('run');
  }


  if (window.zontasTools && window.zontasTools.open && !window.zontasTools.__skin) {
    const prev = window.zontasTools.open;
    window.zontasTools.open = async function () {
      await prev.apply(this, arguments);
      syncTexts();
      if (!inited) {
        inited = true;
        const nick = (typeof state !== 'undefined' && (state.offlineNick || (state.account && state.account.name))) || '';
        if (nick) document.getElementById('sk-nick').value = nick;
        load(nick || 'Notch');
      }
    };
    window.zontasTools.__skin = true;
  }
})();
