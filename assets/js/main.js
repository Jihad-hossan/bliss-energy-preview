/* =========================================================
   Bliss Energy Solution — interactions
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.stop();
    }
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else (typeof target === 'string' ? $(target) : target)?.scrollIntoView({ behavior: 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2 || !$(id)) return;
    e.preventDefault(); closeMenu(); scrollTo(id);
  }));

  /* ---------------- mobile menu ---------------- */
  const burger = $('.nav__burger'), menu = $('.menu');
  function closeMenu() { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); }
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
  });

  /* ---------------- 3D ---------------- */
  let hero3d = null, anat3d = null;
  const heroCanvas = $('#hero-canvas'), anatCanvas = $('#anatomy-canvas');
  const heroReady = window.Genset ? Genset.create(heroCanvas, { mode: 'hero' }).then(g => (hero3d = g)).catch(err => console.warn('3D unavailable', err)) : Promise.resolve();

  /* ---------------- preloader ---------------- */
  const plCount = $('#pl-count'), plBar = $('.preloader__bar i'), pre = $('.preloader');
  function intro() {
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();
    if (!hasGsap) { pre.remove(); hero3d && hero3d.start(); return; }
    const tl = gsap.timeline();
    tl.to(pre, { yPercent: -100, duration: 1, ease: 'expo.inOut' })
      .add(() => { pre.remove(); hero3d && hero3d.start(); }, '-=0.35')
      .from('.hero__title .line > span', { yPercent: 110, duration: 1.2, stagger: .1, ease: 'expo.out' }, '-=0.5')
      .from('.hero .reveal-up', { y: 30, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out' }, '-=0.9')
      .from('.nav', { opacity: 0, duration: .8, ease: 'power2.out', clearProps: 'opacity' }, '-=1');
  }
  (function runPreloader() {
    const start = performance.now(), min = reduce ? 200 : 1500;
    let done = false;
    const timeout = new Promise(r => setTimeout(r, 4000));
    Promise.race([heroReady, timeout]).then(() => (done = true));
    (function tick() {
      const t = Math.min(1, (performance.now() - start) / min);
      const shown = done ? t : Math.min(t, .9);
      const eased = 1 - Math.pow(1 - shown, 3);
      plCount.textContent = Math.round(eased * 100);
      plBar.style.transform = `scaleX(${eased})`;
      if (t >= 1 && done) setTimeout(intro, 150); else requestAnimationFrame(tick);
    })();
  })();

  /* ---------------- HUD telemetry (illustrative) ---------------- */
  (function hud() {
    const mw = $('#hud-mw'), hz = $('#hud-hz'), av = $('#hud-av'), path = $('#hud-path');
    const pts = Array.from({ length: 40 }, (_, i) => 20 + Math.sin(i / 3) * 6);
    setInterval(() => {
      const base = 18.4 + Math.sin(Date.now() / 4000) * 0.6 + (Math.random() - .5) * .15;
      mw.textContent = base.toFixed(2);
      hz.textContent = (50 + (Math.random() - .5) * .04).toFixed(2);
      av.textContent = (98.6 + Math.random() * .3).toFixed(1);
      pts.shift(); pts.push(38 - (base - 17.5) * 18);
      path.setAttribute('d', pts.map((y, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * 200} ${Math.max(2, Math.min(38, y)).toFixed(1)}`).join(' '));
    }, 700);
  })();

  /* ---------------- cursor + magnetic ---------------- */
  if (fine) {
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__ring span');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; }, { passive: true });
    (function follow() { rx += (x - rx) * .18; ry += (y - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(follow); })();
    document.addEventListener('pointerover', e => {
      const lab = e.target.closest('[data-cursor]');
      const hov = e.target.closest('a,button,[data-hover],label');
      cur.classList.toggle('is-label', !!lab);
      label.textContent = lab ? lab.dataset.cursor : '';
      cur.classList.toggle('is-hover', !!hov && !lab);
    });
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s cubic-bezier(.2,.7,.1,1)'; el.style.transform = ''; setTimeout(() => (el.style.transition = ''), 600); });
    });
  }

  /* ---------------- bento spotlight + tilt ---------------- */
  $$('.spot').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', px * 100 + '%'); c.style.setProperty('--my', py * 100 + '%');
      if (fine && !reduce) c.style.transform = `perspective(1000px) rotateX(${(.5 - py) * 4}deg) rotateY(${(px - .5) * 4}deg) translateY(-4px)`;
    });
    c.addEventListener('pointerleave', () => (c.style.transform = ''));
  });

  /* ---------------- services tabs ---------------- */
  const items = $$('.svc__item'), panels = $$('.svc__panel');
  const setSvc = i => { items.forEach((el, k) => el.classList.toggle('is-active', k === i)); panels.forEach((el, k) => el.classList.toggle('is-active', k === i)); };
  items.forEach((el, i) => { el.addEventListener('click', () => setSvc(i)); if (fine) el.addEventListener('pointerenter', () => setSvc(i)); el.tabIndex = 0; el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSvc(i); } }); });

  /* ---------------- projects drag rail ---------------- */
  (function rail() {
    const r = $('.projects__rail'); let down = false, sx = 0, sl = 0, moved = 0;
    r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = r.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; moved = Math.abs(dx); if (moved > 4) r.classList.add('is-drag'); r.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { down = false; r.classList.remove('is-drag'); });
    $$('.projects__nav .round-btn').forEach(b => b.addEventListener('click', () => {
      const card = $('.proj', r); r.scrollBy({ left: (card.offsetWidth + 20) * +b.dataset.dir, behavior: 'smooth' });
    }));
  })();

  /* ---------------- quote form ---------------- */
  (function form() {
    const f = $('.qform'), steps = $$('.qstep', f), labels = $$('.qform__steps span', f), bar = $('.qform__bar i', f);
    let i = 0;
    const go = n => {
      i = n; steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      labels.forEach((s, k) => s.classList.toggle('is-on', k <= i));
      bar.style.width = ((i + 1) / steps.length * 100) + '%';
    };
    const err = (msg) => { const e = $('.qform__err', steps[i]); if (e) e.textContent = msg; };
    $$('[data-next]', f).forEach(b => b.addEventListener('click', () => {
      if (i === 0 && !$$('input[name="need"]:checked', f).length) return err('Please choose at least one option.');
      err(''); go(i + 1);
    }));
    $$('[data-prev]', f).forEach(b => b.addEventListener('click', () => go(i - 1)));
    const cap = $('#cap'), out = $('#cap-out');
    const upd = () => { out.textContent = (+cap.value % 1 ? (+cap.value).toFixed(1) : cap.value) + ' MW'; cap.style.setProperty('--p', ((cap.value - cap.min) / (cap.max - cap.min) * 100) + '%'); };
    cap.addEventListener('input', upd); upd();
    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = f.elements.name, email = f.elements.email;
      let ok = true;
      [name, email].forEach(inp => inp.closest('.field').classList.remove('is-err'));
      if (!name.value.trim()) { name.closest('.field').classList.add('is-err'); ok = false; }
      if (!/^\S+@\S+\.\S+$/.test(email.value)) { email.closest('.field').classList.add('is-err'); ok = false; }
      if (!ok) return err('Please add your name and a valid email.');
      err(''); f.classList.add('is-done');
    });
  })();

  /* ---------------- globe ---------------- */
  (function globe() {
    const c = $('#globe'); if (!c) return;
    const ctx = c.getContext('2d');
    let W, H, R, dpr, vis = false, rot = 0;
    const N = 1100, pts = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const hubs = [12, 140, 260, 420, 520, 610, 730, 860, 980].map(i => pts[i]);
    const arcs = [[0, 3], [3, 5], [5, 1], [2, 6], [6, 4], [4, 8], [7, 0], [1, 7]].map(([a, b], k) => ({ a: hubs[a], b: hubs[b], off: k * .37 }));
    const size = () => { const r = c.getBoundingClientRect(); dpr = Math.min(devicePixelRatio, 2); W = c.width = r.width * dpr; H = c.height = r.height * dpr; R = Math.min(W, H) * .4; };
    new ResizeObserver(size).observe(c); size();
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) draw(); }).observe(c);
    const tilt = -0.35;
    const proj = (p) => {
      let [x, y, z] = p;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      [x, z] = [x * cr - z * sr, x * sr + z * cr];
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      [y, z] = [y * ct - z * st, y * st + z * ct];
      return [W / 2 + x * R, H / 2 - y * R, z];
    };
    const slerp = (a, b, t, lift) => {
      const d = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      const s = Math.sin(d) || 1, k1 = Math.sin((1 - t) * d) / s, k2 = Math.sin(t * d) / s;
      const h = 1 + Math.sin(Math.PI * t) * lift;
      return [(a[0] * k1 + b[0] * k2) * h, (a[1] * k1 + b[1] * k2) * h, (a[2] * k1 + b[2] * k2) * h];
    };
    function draw() {
      if (!vis) return;
      rot += reduce ? 0 : 0.0025;
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, H / 2, R * .2, W / 2, H / 2, R * 1.25);
      g.addColorStop(0, 'rgba(47,213,106,.10)'); g.addColorStop(1, 'rgba(47,213,106,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.25, 0, 7); ctx.fill();
      for (const p of pts) {
        const [x, y, z] = proj(p);
        ctx.fillStyle = z > 0 ? `rgba(200,255,220,${.25 + z * .55})` : 'rgba(120,160,140,.10)';
        ctx.fillRect(x, y, (z > 0 ? 1.8 : 1.2) * dpr, (z > 0 ? 1.8 : 1.2) * dpr);
      }
      const now = performance.now() / 1000;
      arcs.forEach(({ a, b, off }) => {
        const t = ((now * .25 + off) % 1.4);
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 40; s++) {
          const u = s / 40; if (u > t) break;
          const [x, y, z] = proj(slerp(a, b, u, .28));
          if (z < -0.15) { started = false; continue; }
          started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true;
        }
        ctx.strokeStyle = 'rgba(227,20,27,.85)'; ctx.lineWidth = 1.4 * dpr; ctx.stroke();
      });
      hubs.forEach((h, i) => {
        const [x, y, z] = proj(h); if (z < 0) return;
        const pulse = (now * .8 + i * .3) % 1;
        ctx.strokeStyle = `rgba(47,213,106,${1 - pulse})`; ctx.lineWidth = 1 * dpr;
        ctx.beginPath(); ctx.arc(x, y, (4 + pulse * 14) * dpr, 0, 7); ctx.stroke();
        ctx.fillStyle = i % 3 ? '#2fd56a' : '#e3141b'; ctx.beginPath(); ctx.arc(x, y, 3.2 * dpr, 0, 7); ctx.fill();
      });
      requestAnimationFrame(draw);
    }
  })();

  /* ---------------- stats sine ---------------- */
  (function sine() {
    const p = $('#sine'); if (!p) return;
    let vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) loop(); }).observe(p.closest('.stats'));
    function loop() {
      if (!vis) return;
      const t = performance.now() / 1000; let d = '';
      for (let x = 0; x <= 1200; x += 10) d += (x ? 'L' : 'M') + x + ' ' + (60 + Math.sin(x / 70 + t * 2) * 26 * Math.sin(x / 600 + t * .4)).toFixed(1);
      p.setAttribute('d', d); requestAnimationFrame(loop);
    }
  })();

  if (!hasGsap) { $$('.count').forEach(el => (el.textContent = (+el.dataset.to).toLocaleString())); return; }

  /* =============== GSAP scroll choreography =============== */
  // progress bar + nav
  gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
  const nav = $('.nav'); let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max', onUpdate: self => {
      const y = self.scroll();
      nav.classList.toggle('is-scrolled', y > 40);
      nav.classList.toggle('is-hidden', y > lastY && y > 500 && !menu.classList.contains('is-open'));
      lastY = y;
    }
  });

  // hero → 3D scroll coupling
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => hero3d && hero3d.setScroll(s.progress) });
  gsap.to('.hero__inner', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // statement words
  $$('.split-words').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    gsap.to($$('.w', el), { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });

  // headline line reveals
  $$('.h2').forEach(h => {
    if (h.closest('.anatomy') || h.closest('.lifecycle')) return;
    const parts = h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML = parts.map(p => `<span class="ln" style="display:block;overflow:hidden"><span style="display:inline-block">${p}</span></span>`).join('');
    gsap.from($$('.ln > span', h), { yPercent: 105, duration: 1.1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  $$('.display').forEach(h => gsap.from(h, { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } }));

  // generic fades
  gsap.utils.toArray('.sec-head__p, .statement__foot, .partners__copy > p, .partners__list li, .qform, .footer__cols > div').forEach(el =>
    gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  ScrollTrigger.batch('.card', { start: 'top 88%', onEnter: b => gsap.from(b, { y: 60, opacity: 0, duration: 1.1, stagger: .08, ease: 'expo.out', clearProps: 'transform,opacity' }) });
  ScrollTrigger.batch('.post, .proj', { start: 'top 90%', onEnter: b => gsap.from(b, { y: 50, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out', clearProps: 'transform,opacity' }) });
  ScrollTrigger.batch('.svc__item', { start: 'top 90%', onEnter: b => gsap.from(b, { x: -30, opacity: 0, duration: .9, stagger: .07, ease: 'expo.out', clearProps: 'transform,opacity' }) });

  // footer giant letters
  gsap.from('.footer__giant span', { yPercent: 60, opacity: 0, duration: 1.4, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.footer__giant', start: 'top 95%' } });

  // counters
  $$('.count').forEach(el => {
    const o = { v: 0 }, to = +el.dataset.to;
    gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString()) });
  });

  // svg draw helper
  const prepDraw = svg => $$('path,rect,circle', svg).map(s => { const L = s.getTotalLength ? s.getTotalLength() : 300; s.style.strokeDasharray = L; s.style.strokeDashoffset = L; return s; });

  const mm = gsap.matchMedia();

  // lifecycle — horizontal on desktop
  mm.add('(min-width: 901px)', () => {
    const track = $('.lifecycle__track');
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.lifecycle', pin: '.lifecycle__pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    gsap.to('.lifecycle__meter i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.lifecycle', start: 'top top', end: () => '+=' + dist(), scrub: true } });
    $$('.stage').forEach(st => {
      const icon = $('.stage__icon', st); if (!icon) return;
      const strokes = prepDraw(icon);
      gsap.to(strokes, { strokeDashoffset: 0, duration: 1.6, stagger: .08, ease: 'power2.inOut', scrollTrigger: { trigger: st, containerAnimation: tween, start: 'left 85%' } });
    });
    gsap.from('.lifecycle__head .h2', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.lifecycle', start: 'top 70%' } });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.stage').forEach(st => {
      const icon = $('.stage__icon', st); if (!icon) return;
      const strokes = prepDraw(icon);
      gsap.to(strokes, { strokeDashoffset: 0, duration: 1.4, stagger: .06, ease: 'power2.inOut', scrollTrigger: { trigger: st, start: 'top 85%' } });
    });
  });

  // anatomy — pinned 3D explode
  (function anatomy() {
    const steps = $$('.astep'), bar = $('.anatomy__bar i'), view = $('#anat-view'), partsEl = $('#anat-parts');
    let created = false, lastP = 0;
    const createAnat = () => {
      if (created || !window.Genset) return; created = true;
      Genset.create(anatCanvas, { mode: 'anatomy', labelsEl: $('#anatomy-labels') }).then(g => { anat3d = g; g.setProgress(lastP); }).catch(e => console.warn(e));
    };
    ScrollTrigger.create({ trigger: '.anatomy', start: 'top 150%', once: true, onEnter: createAnat });
    ScrollTrigger.create({
      trigger: '.anatomy', pin: '.anatomy__pin', start: 'top top', end: '+=260%', scrub: true,
      onUpdate: s => {
        const p = lastP = s.progress;
        createAnat();
        anat3d && anat3d.setProgress(p);
        bar.style.transform = `scaleX(${p})`;
        const idx = p < .3 ? 0 : p < .68 ? 1 : 2;
        steps.forEach((el, k) => el.classList.toggle('is-active', k === idx));
        view.textContent = idx === 0 ? 'ASSEMBLED' : idx === 1 ? 'EXPLODED' : 'SERVICED';
        partsEl.textContent = idx === 1 ? '08' : '01';
      }
    });
  })();

  // refresh after fonts settle
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
