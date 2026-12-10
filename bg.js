


(function () {
  const cv = document.getElementById('bg');
  if (!cv) return;
  const ctx = cv.getContext('2d', { alpha: false });

  const PROFILES = ['zontas', 'fabric-1.21.11', 'fabric-1.21.4', 'fabric-1.20.1'];
  const DEFAULT = 'zontas';
  const SRC = (id) => `bg/bg-${id}.jpg`;
  const FPS = 24;
  const FRAME_MS = 1000 / FPS;

  const cache = Object.create(null);
  let currentId = null;
  let cur = null, prev = null, fade = 1;
  let customImg = null;
  let t = 0, last = performance.now(), raf = 0, calm = false, asleep = false;

  function load(id) {
    if (id in cache) return cache[id];
    cache[id] = null;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      cache[id] = img;
      if (id === currentId) { prev = cur; cur = img; fade = cur === prev ? 1 : 0; start(); }
    };
    img.onerror = () => { cache[id] = null; };
    img.src = SRC(id);
    return null;
  }

  function paint(img, alpha, phase) {
    const cw = cv.width, ch = cv.height;
    const zoom = 1.12 + 0.03 * Math.sin(phase * 0.22);
    const scale = Math.max(cw / img.width, ch / img.height) * zoom;
    const dw = img.width * scale, dh = img.height * scale;
    const dx = -Math.max(0, dw - cw) * (0.5 + 0.5 * Math.sin(phase * 0.11));
    const dy = -Math.max(0, dh - ch) * (0.42 + 0.3 * Math.sin(phase * 0.07 + 1.3));
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.globalAlpha = 1;
  }

  function draw() {
    const cw = cv.width, ch = cv.height;
    if (customImg) {
      paint(customImg, 1, t);
      return;
    }
    if (!cur) {
      if (!draw.grad) {
        const g = ctx.createLinearGradient(0, 0, 0, ch);
        g.addColorStop(0, '#111527');
        g.addColorStop(0.55, '#20203a');
        g.addColorStop(1, '#121019');
        draw.grad = g;
      }
      ctx.fillStyle = draw.grad;
      ctx.fillRect(0, 0, cw, ch);
      return;
    }
    if (prev && fade < 1) {
      paint(prev, 1, t);
      paint(cur, fade, t);
    } else {
      paint(cur, 1, t);
    }
  }

  function resize() {

    cv.width = Math.max(1, Math.floor(cv.clientWidth || window.innerWidth));
    cv.height = Math.max(1, Math.floor(cv.clientHeight || window.innerHeight));
    draw.grad = null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    draw();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = now - last;
    if (dt < FRAME_MS) return;
    last = now;
    const sec = Math.min(0.2, dt / 1000);
    t += sec;
    if (fade < 1) fade = Math.min(1, fade + sec * 0.55);
    draw();
  }

  function start() {
    if (calm || asleep || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function halt() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function setProfile(id) {
    const target = PROFILES.includes(id) ? id : DEFAULT;
    if (target === currentId) return;
    currentId = target;
    const img = cache[target] || load(target);
    if (img && img.complete) { prev = cur; cur = img; fade = cur === prev ? 1 : 0; }
    start();
    if (!raf) draw();
  }


  function sleep() {
    asleep = true;
    halt();
  }
  function wake() {
    asleep = false;
    start();
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
  window.addEventListener('blur', sleep);
  window.addEventListener('focus', wake);
  if (window.zontas && window.zontas.onMinimized) {
    window.zontas.onMinimized((min) => (min ? sleep() : wake()));
  }


  function setCustom(url) {
    if (!url) {
      customImg = null;
      draw();
      start();
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { customImg = img; draw(); start(); };
    img.onerror = () => { customImg = null; draw(); };
    img.src = url;
  }

  window.zontasBg = {
    redraw: draw,
    setProfile,
    setCustom,
    setCalm(on) {
      calm = !!on;
      halt();
      if (calm) draw(); else start();
    }
  };

  window.addEventListener('resize', resize);
  resize();
  setProfile(DEFAULT);
  setTimeout(() => {
    const sel = document.querySelector('.prof.active');
    if (sel && sel.dataset.id) setProfile(sel.dataset.id);
  }, 300);
})();
