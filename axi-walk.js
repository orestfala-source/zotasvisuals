

(function () {
  const FR = { idle: 0, cheer: 1, love: 2, sleep: 3, game: 4, happy: 5 };
  const SIZE = 1.15;
  const W = Math.round(80 * SIZE), H = Math.round(60 * SIZE);
  const LINES = {
    uk: ['Привіт! 🫧', 'Пограємо?', 'Я голодний… жартую 😋', 'Сьогодні буде гарна гра!', 'Тримай FPS високо! 🚀', 'Обійми? 💜', 'Я тут, якщо що', 'Ммм, новий апдейт!'],
    ru: ['Привет! 🫧', 'Поиграем?', 'Я голодный… шучу 😋', 'Сегодня будет классная игра!', 'Обнимашки? 💜', 'Я тут, если что', 'Ммм, новый апдейт!', 'Удачи в катке!'],
    en: ['Hi! 🫧', 'Wanna play?', 'I’m hungry… kidding 😋', 'Great game today!', 'Hug? 💜', 'I’m here if you need me', 'Ooh, a new update!', 'Good luck!'],
    pl: ['Cześć! 🫧', 'Gramy?', 'Jestem głodny… żartuję 😋', 'Dziś będzie świetna gra!', 'Przytulas? 💜', 'Jestem tu', 'Ooo, nowa aktualizacja!', 'Powodzenia!'],
  };
  const css = document.createElement('style');
  css.textContent = `
    #axi-pet{position:fixed;left:0;bottom:4px;width:${W}px;height:${H}px;z-index:40;cursor:pointer;user-select:none;-webkit-user-drag:none;
      filter:drop-shadow(0 6px 8px rgba(0,0,0,.45));transition:opacity .4s}
    #axi-pet .spr{position:absolute;inset:0;background:url(axi-walk.png) 0 0/${80 * 6 * SIZE}px ${H}px no-repeat;image-rendering:pixelated;transform-origin:50% 100%}
    #axi-pet.flip .spr{transform:scaleX(-1)}
    #axi-pet .say{position:absolute;bottom:${H - 4}px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:6px 10px;border-radius:12px 12px 12px 4px;
      font-family:inherit;font-size:12px;font-weight:600;line-height:1.2;color:#fff;background:rgba(20,16,36,.85);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 6px 18px rgba(0,0,0,.35);
      opacity:0;pointer-events:none;transition:opacity .25s, transform .25s}
    #axi-pet .say.on{opacity:1;transform:translateX(-50%) translateY(-4px)}
    #axi-pet .zz{position:absolute;right:4px;top:-6px;font-family:inherit;font-size:13px;font-weight:800;color:#c4b5fd;opacity:0}
    #axi-pet.sleep .zz{animation:axiZ 2.4s ease-in-out infinite}
    @keyframes axiZ{0%{opacity:0;transform:translate(0,4px)}40%{opacity:1}100%{opacity:0;transform:translate(8px,-14px)}}
    #axi-pet .heart{position:absolute;left:50%;top:0;font-size:14px;animation:axiH 1.1s ease-out forwards;pointer-events:none}
    @keyframes axiH{to{transform:translate(var(--dx),-46px) scale(1.3);opacity:0}}
    body.mini-mode #axi-pet{display:none}
    #view-activate.active ~ #axi-pet, #view-loading.active ~ #axi-pet{display:none}
  `;
  document.head.appendChild(css);

  const el = document.createElement('div');
  el.id = 'axi-pet';
  el.title = 'Аксі';
  el.innerHTML = '<div class="spr"></div><div class="say"></div><div class="zz">z</div>';
  document.body.appendChild(el);
  const spr = el.querySelector('.spr'), say = el.querySelector('.say');

  let x = Math.max(40, innerWidth * 0.62), dir = -1, state = 'walk', until = performance.now() + 4000, last = performance.now(), step = 0, lastPoke = 0;
  const lang = () => (document.documentElement.lang || 'uk').slice(0, 2);
  const frame = (f) => { spr.style.backgroundPositionX = `-${f * W}px`; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function setState(s, ms) {
    state = s; until = performance.now() + ms;
    el.classList.toggle('sleep', s === 'sleep');
    frame(s === 'walk' ? FR.idle : FR[s] ?? FR.idle);
  }
  function talk(text, ms = 2400) {
    say.textContent = text; say.classList.add('on');
    clearTimeout(talk.t); talk.t = setTimeout(() => say.classList.remove('on'), ms);
  }
  function hearts() {
    for (let i = 0; i < 4; i++) {
      const h = document.createElement('span'); h.className = 'heart'; h.textContent = '💜';
      h.style.setProperty('--dx', `${(Math.random() - .5) * 50}px`); h.style.animationDelay = `${i * .12}s`;
      el.appendChild(h); setTimeout(() => h.remove(), 1500);
    }
  }
  el.addEventListener('click', () => {
    lastPoke = performance.now();
    if (state === 'sleep') { setState('cheer', 1600); talk('…а? 😳'); return; }
    setState(Math.random() < .5 ? 'love' : 'cheer', 2200);
    hearts(); talk(pick(LINES[lang()] || LINES.uk));
  });

  function tick(now) {
    const dt = Math.min(64, now - last); last = now;
    const maxX = innerWidth - W - 6;
    if (state === 'walk') {
      x += dir * dt * 0.035;
      if (x < 6) { x = 6; dir = 1; }
      if (x > maxX) { x = maxX; dir = -1; }
      step += dt;
      const bob = Math.sin(step / 110) > 0 ? -3 : 0;
      spr.style.transform = `${dir > 0 ? 'scaleX(-1) ' : ''}translateY(${bob}px) rotate(${bob ? (dir > 0 ? 3 : -3) : 0}deg)`;
    } else {
      spr.style.transform = dir > 0 ? 'scaleX(-1)' : '';
    }
    if (now > until) {
      const idleLong = now - lastPoke > 90000;
      const r = Math.random();
      if (state === 'walk') {
        if (idleLong && r < .35) setState('sleep', 12000 + Math.random() * 10000);
        else if (r < .55) setState('idle', 1500 + Math.random() * 2500);
        else if (r < .7) setState('game', 2500 + Math.random() * 2000);
        else if (r < .8) setState('happy', 1800);
        else { if (Math.random() < .4) dir = -dir; setState('walk', 3000 + Math.random() * 5000); }
      } else {
        if (Math.random() < .4) dir = -dir;
        setState('walk', 3000 + Math.random() * 6000);
      }
    }
    el.style.transform = `translateX(${Math.round(x)}px)`;
    requestAnimationFrame(tick);
  }
  setState('walk', 3000);
  requestAnimationFrame(tick);
  addEventListener('resize', () => { x = Math.min(x, innerWidth - W - 6); });
  setTimeout(() => talk(pick(LINES[lang()] || LINES.uk)), 2500);
})();
