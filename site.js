const bar = document.querySelector('.bar'), menu = document.querySelector('.menu');
const shade = () => bar.classList.toggle('on', scrollY > 40);
addEventListener('scroll', shade, { passive: true });
shade();
menu.onclick = () => menu.setAttribute('aria-expanded', bar.classList.toggle('open'));

// The download for this computer is the big button; the other system stays one click away.
const about = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent;
const os = /^win/i.test(about) ? 'win' : /mac/i.test(about) && !(navigator.maxTouchPoints > 1) ? 'mac' : '';
for (const get of document.querySelectorAll('.get')) {
  if (os) {
    get.prepend(get.querySelector(`[data-os=${os}]`));
    const other = get.querySelector(`[data-os]:not([data-os=${os}])`);
    other.className = 'also';
    const mark = other.querySelector('svg');
    other.replaceChildren(mark, os === 'mac' ? 'Download for Windows instead' : 'Download for Mac instead');
  } else {
    get.insertAdjacentHTML('beforeend', '<p class="hint">Open this page on your Mac or Windows PC to install the game.</p>');
  }
}
const card = os && document.querySelector(`.os[data-os=${os}]`);
if (card) card.parentElement.prepend(card);

// The trailer on its stage.
const loop = document.querySelector('.loop'), stage = document.querySelector('.film');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (loop && still) { loop.pause(); loop.removeAttribute('autoplay'); }
else if (loop) {
  // The upright film for phones and tablets held upright, also in browsers that ignore media on <source>.
  const upright = matchMedia('(orientation:portrait)');
  const pick = () => {
    const want = upright.matches ? 'video/loop-tall.mp4' : 'video/loop.mp4';
    loop.poster = upright.matches ? 'img/poster-tall.webp' : 'img/poster.webp';
    if (loop.currentSrc.endsWith(want)) return;
    loop.src = want;
    loop.play().catch(() => {});
  };
  pick();
  upright.addEventListener('change', pick);
  // A phone saving power starts no film by itself; the first touch does.
  addEventListener('touchend', () => { if (loop.paused && !stage?.classList.contains('on')) loop.play().catch(() => {}); }, { once: true });
}
if (stage) {
  const film = stage.querySelector('video');
  film.controls = false;
  const roll = () => film.play();
  stage.querySelector('.start').onclick = roll;
  document.querySelector('[data-trailer]').onclick = roll; // the link itself goes to the stage
  film.onplay = () => { stage.classList.add('on'); film.controls = true; loop.pause(); };
  film.onended = () => { stage.classList.remove('on'); film.controls = false; film.load(); if (!still) loop.play(); };
}

// Moving things: only for visitors who have not asked for less motion.
if (!still) {
  document.documentElement.classList.add('moves');
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const seen = (all, share, then) => {
    const eye = new IntersectionObserver(found => {
      for (const one of found) if (one.isIntersecting) { eye.unobserve(one.target); then(one.target); }
    }, { threshold: share });
    all.forEach(one => eye.observe(one));
  };
  seen(document.querySelectorAll('.rise'), 0.15, one => one.classList.add('in-view'));

  // Text that writes itself. The rest of it is there, unseen, so that nothing jumps.
  const split = p => {
    const text = p.textContent, shown = document.createElement('span'), rest = document.createElement('span');
    p.setAttribute('aria-label', text);
    p.setAttribute('role', 'text');
    rest.className = 'rest';
    p.replaceChildren(shown, rest);
    const upTo = (all, n) => { shown.textContent = all.slice(0, n); rest.textContent = all.slice(n); };
    upTo(text, 0);
    return { text, upTo };
  };
  const type = async (p, line, pace) => {
    p.classList.add('typing');
    for (let i = 1; i <= line.length; i++) {
      p.pen.upTo(line, i);
      await wait(line[i - 1] === '.' ? pace * 11 : line[i - 1] === ',' ? pace * 5 : pace * (0.6 + 0.8 * Math.random()));
    }
  };
  const told = [...document.querySelectorAll('[data-type]')];
  told.forEach(p => p.pen = split(p));
  let before = Promise.resolve();
  seen(told, 0.4, p => {
    before = before.then(() => type(p, p.pen.text, 24)).then(() => p.classList.remove('typing'));
  });
  const say = document.querySelector('[data-lines]');
  if (say) (async () => {
    const lines = say.dataset.lines.split('|');
    say.pen = split(say);
    for (;;) for (const line of lines) {
      await type(say, line, 55);
      await wait(2600);
      for (let i = line.length; i >= 0; i -= 2) { say.pen.upTo(line, i); await wait(16); }
      while (document.hidden) await wait(500);
    }
  })();

  // A torch in the dark. It follows the pointer; with none it wanders by itself.
  const torch = document.querySelector('.torch');
  if (torch) {
    let to = null, x = 0.5, y = 0.42, on = false;
    torch.onpointermove = e => { const r = torch.getBoundingClientRect(); to = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    torch.onpointerleave = () => { to = null; };
    const burn = t => {
      if (!on) return;
      const [gx, gy] = to || [0.5 + 0.1 * Math.sin(t / 2300), 0.42 + 0.08 * Math.sin(t / 1500)];
      x += (gx - x) * 0.09; y += (gy - y) * 0.09;
      const size = 1 + 0.05 * Math.sin(t / 90) + 0.04 * Math.sin(t / 37);
      torch.style.setProperty('--x', `${x * 100}%`); torch.style.setProperty('--y', `${y * 100}%`); torch.style.setProperty('--r', size);
      requestAnimationFrame(burn);
    };
    new IntersectionObserver(([v]) => { const was = on; on = v.isIntersecting; if (on && !was) requestAnimationFrame(burn); }).observe(torch);
  }

  // Embers that rise from a fire somewhere below.
  for (const canvas of document.querySelectorAll('.embers')) {
    const c = canvas.getContext('2d');
    let on = false, w = 0, h = 0, last = 0, all = [];
    const born = low => ({ x: Math.random() * w, y: low ? h + 10 : Math.random() * h, r: 0.6 + Math.random() * 1.9, up: 18 + Math.random() * 46, sway: Math.random() * 6.3, life: 0.4 + Math.random() * 0.6 });
    const fit = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      const d = Math.min(devicePixelRatio, 2);
      canvas.width = w * d; canvas.height = h * d; c.scale(d, d);
      all = Array.from({ length: Math.min(70, w / 16) }, () => born(false));
    };
    const draw = t => {
      if (!on) return;
      const s = Math.min((t - last) / 1000, 0.05); last = t;
      c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
      all.forEach((e, i) => {
        e.y -= e.up * s; e.x += Math.sin(t / 900 + e.sway) * 14 * s;
        if (e.y < h * 0.12) { all[i] = born(true); return; }
        const a = e.life * Math.min(1, (e.y / h - 0.12) * 2.4) * (0.7 + 0.3 * Math.sin(t / 130 + e.sway));
        c.fillStyle = `rgba(255,${140 + 60 * e.life | 0},60,${a * 0.16})`; c.beginPath(); c.arc(e.x, e.y, e.r * 4, 0, 7); c.fill();
        c.fillStyle = `rgba(255,205,130,${a})`; c.beginPath(); c.arc(e.x, e.y, e.r, 0, 7); c.fill();
      });
      requestAnimationFrame(draw);
    };
    addEventListener('resize', fit); fit();
    new IntersectionObserver(([v]) => { const was = on; on = v.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(draw); } }).observe(canvas);
  }
}
