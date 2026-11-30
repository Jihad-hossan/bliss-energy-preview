/* =========================================================
   Procedural 3D generator set (engine + alternator) — Three.js
   Placeholder model, to be swapped for the client's real CAD/GLB.
   Loaded lazily from CDN so the page paints before WebGL boots.
   ========================================================= */
(function () {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
  let threeP = null;
  const loadThree = () => (threeP = threeP || import(THREE_URL));

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  function buildGenset(THREE) {
    const root = new THREE.Group();
    const parts = [];
    const solidMats = [];
    const lineMat = new THREE.LineBasicMaterial({ color: 0x3dff8a, transparent: true, opacity: 0, depthWrite: false });

    const M = (color, metalness, roughness) => {
      const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true, opacity: 1 });
      solidMats.push(m); return m;
    };
    const mat = {
      green: M(0x0f7a36, .35, .4), greenDk: M(0x0a5126, .35, .5),
      steel: M(0x2c343c, .6, .5), graphite: M(0x1b2026, .55, .36),
      silver: M(0xc6cbcf, .85, .26), insul: M(0xb4babf, .55, .55),
      red: M(0xd8141b, .3, .32), yellow: M(0xf2c230, .2, .5), copper: M(0xc07a43, .9, .3)
    };

    const part = (dir, label, anchor) => {
      const g = new THREE.Group();
      g.userData = { dir: new THREE.Vector3(...dir), label, anchor: anchor ? new THREE.Vector3(...anchor) : null };
      root.add(g); parts.push(g); return g;
    };
    const addEdges = (mesh, thr = 32) => {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), lineMat);
      mesh.add(e);
    };
    const box = (g, m, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); g.add(mesh); addEdges(mesh); return mesh;
    };
    const cyl = (g, m, r, h, x, y, z, axis = 'y', seg = 36, r2) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), m);
      mesh.position.set(x, y, z);
      if (axis === 'x') mesh.rotation.z = Math.PI / 2;
      if (axis === 'z') mesh.rotation.x = Math.PI / 2;
      g.add(mesh); addEdges(mesh); return mesh;
    };

    /* ---- base frame + anti-vibration mounts ---- */
    const base = part([0, -1.7, 0], 'Base frame & mounts', [0.6, 0.42, 1.35]);
    box(base, mat.steel, 11.6, 0.42, 2.7, -0.4, 0.21, 0);
    box(base, mat.graphite, 11.6, 0.1, 0.14, -0.4, 0.47, 1.3);
    box(base, mat.graphite, 11.6, 0.1, 0.14, -0.4, 0.47, -1.3);
    for (let i = 0; i < 6; i++) {
      const x = -5.6 + i * 2.1;
      cyl(base, mat.yellow, .16, .2, x, -0.1, 1.15, 'y', 20);
      cyl(base, mat.yellow, .16, .2, x, -0.1, -1.15, 'y', 20);
    }

    /* ---- engine block (V18) ---- */
    const block = part([0, 0, 0], 'Engine block · V18', [-1.7, 1.5, 1.02]);
    box(block, mat.green, 6.4, 1.7, 2.0, -1.7, 1.27, 0);
    box(block, mat.green, 6.4, 0.9, 0.9, -1.7, 2.32, 0.5, 0.45);
    box(block, mat.green, 6.4, 0.9, 0.9, -1.7, 2.32, -0.5, -0.45);
    box(block, mat.greenDk, 0.32, 1.9, 1.9, -5.05, 1.6, 0);
    cyl(block, mat.green, 1.05, 0.55, 1.72, 1.5, 0, 'x');
    for (let i = 0; i < 9; i++) {
      const x = -4.55 + i * 0.71;
      box(block, mat.greenDk, 0.46, 0.5, 0.05, x, 1.15, 1.02);
      box(block, mat.greenDk, 0.46, 0.5, 0.05, x, 1.15, -1.02);
    }

    /* ---- cylinder heads, two banks ---- */
    const mkBank = (s) => {
      const g = part([0, 1.5, s * 1.1], s > 0 ? 'Cylinder heads' : null, s > 0 ? [-1.7, 3.3, 1.0] : null);
      for (let i = 0; i < 9; i++) {
        const x = -4.55 + i * 0.71;
        const h = new THREE.Group();
        h.position.set(x, 2.95, s * 0.86); h.rotation.x = s * 0.45;
        box(h, mat.graphite, 0.58, 0.5, 0.7, 0, 0, 0);
        box(h, mat.red, 0.5, 0.16, 0.6, 0, 0.33, 0);
        g.add(h);
      }
      return g;
    };
    mkBank(1); mkBank(-1);

    /* ---- exhaust manifold ---- */
    const exh = part([0, 2.9, 0], 'Exhaust manifold', [-1.7, 3.85, 0]);
    cyl(exh, mat.insul, 0.3, 6.4, -1.7, 3.55, 0, 'x');
    for (let i = 0; i < 8; i++) cyl(exh, mat.silver, 0.315, 0.05, -4.6 + i * 0.82, 3.55, 0, 'x', 36);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-4.9, 3.55, 0), new THREE.Vector3(-5.5, 3.62, 0), new THREE.Vector3(-5.85, 3.35, 0)]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.26, 20), mat.insul);
    exh.add(tube);

    /* ---- turbochargers ---- */
    const turbo = part([-2.4, 1.3, 0], 'Turbochargers', [-6.2, 3.55, 0.55]);
    [-0.55, 0.55].forEach(z => {
      cyl(turbo, mat.silver, 0.42, 0.6, -5.95, 3.15, z, 'x');
      const vol = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.15, 10, 36), mat.silver);
      vol.position.set(-6.35, 3.15, z); vol.rotation.y = Math.PI / 2; turbo.add(vol); addEdges(vol, 40);
      cyl(turbo, mat.graphite, 0.33, 0.45, -6.75, 3.15, z, 'x');
      cyl(turbo, mat.red, 0.345, 0.06, -6.62, 3.15, z, 'x');
    });

    /* ---- charge-air cooler ---- */
    const cac = part([-1.9, -0.2, 1.6], 'Charge-air cooler', [-5.75, 1.7, 1.0]);
    box(cac, mat.steel, 0.9, 1.4, 1.9, -5.7, 1.55, 0);
    for (let i = 0; i < 7; i++) box(cac, mat.graphite, 0.92, 0.04, 1.92, -5.7, 1.0 + i * 0.18, 0);
    cyl(cac, mat.red, 0.12, 0.7, -5.7, 2.55, 0.5, 'y', 16);

    /* ---- alternator ---- */
    const alt = part([2.7, 0, 0], 'Alternator', [3.9, 2.95, 1.1]);
    cyl(alt, mat.graphite, 1.3, 3.0, 3.8, 1.62, 0, 'x', 48);
    for (let i = 0; i < 9; i++) cyl(alt, mat.steel, 1.36, 0.06, 2.55 + i * 0.31, 1.62, 0, 'x', 48);
    cyl(alt, mat.red, 1.34, 0.14, 3.8, 1.62, 0, 'x', 48);
    cyl(alt, mat.steel, 1.15, 0.28, 2.18, 1.62, 0, 'x', 48);
    cyl(alt, mat.steel, 1.15, 0.28, 5.42, 1.62, 0, 'x', 48);
    cyl(alt, mat.silver, 0.34, 0.3, 5.7, 1.62, 0, 'x', 24);
    box(alt, mat.steel, 3.2, 0.5, 2.3, 3.8, 0.66, 0);

    /* ---- terminal box ---- */
    const tb = part([2.7, 1.8, 0], 'Terminal box', [3.6, 3.55, 0]);
    box(tb, mat.graphite, 1.25, 0.7, 1.05, 3.6, 3.12, 0);
    box(tb, mat.steel, 1.32, 0.08, 1.12, 3.6, 3.5, 0);
    [-0.3, 0, 0.3].forEach(z => cyl(tb, mat.copper, 0.06, 0.5, 3.6, 3.75, z, 'y', 12));

    root.position.x = 0.55;
    return { root, parts, solidMats, lineMat };
  }

  function makeEnv(THREE, renderer) {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x14191d, side: THREE.BackSide })));
    const panel = (w, h, color, k, pos, rot) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos); m.rotation.set(...rot); env.add(m);
    };
    panel(16, 5, 0xffffff, 3.2, [0, 14, 0], [Math.PI / 2, 0, 0]);
    panel(6, 10, 0xdff5e8, 1.6, [-14, 4, 4], [0, Math.PI / 2, 0]);
    panel(5, 8, 0x2fd56a, 1.4, [4, 3, -14], [0, 0, 0]);
    panel(4, 6, 0xff3b30, 1.0, [14, 2, -2], [0, -Math.PI / 2, 0]);
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(env, 0.035).texture;
    pm.dispose();
    return tex;
  }

  function shadowTex(THREE) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, 'rgba(0,0,0,.75)'); grd.addColorStop(.6, 'rgba(0,0,0,.25)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  async function create(canvas, opts = {}) {
    const THREE = await loadThree();
    const mode = opts.mode || 'hero';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.environment = makeEnv(THREE, renderer);
    scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x0a0f0c, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(6, 10, 8); scene.add(key);
    const rim = new THREE.DirectionalLight(0x2fd56a, 1.6); rim.position.set(-9, 4, -7); scene.add(rim);
    const warm = new THREE.DirectionalLight(0xff4b3a, 0.7); warm.position.set(9, 2, -8); scene.add(warm);

    const model = buildGenset(THREE);
    const pivot = new THREE.Group();
    pivot.add(model.root);
    scene.add(pivot);

    // floor: contact shadow + turntable rings
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(17, 8), new THREE.MeshBasicMaterial({ map: shadowTex(THREE), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -0.22; pivot.add(sh);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x2fd56a, transparent: true, opacity: .22, side: THREE.DoubleSide });
    [7.6, 8.2].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + (i ? .012 : .03), 128), ringMat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = -0.2; scene.add(ring);
    });

    // floating dust
    const N = 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 26; pos[i * 3 + 1] = Math.random() * 9 - 1; pos[i * 3 + 2] = (Math.random() - .5) * 18; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x9dffc4, size: 0.04, transparent: true, opacity: .5, depthWrite: false }));
    scene.add(dust);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
    const target = new THREE.Vector3(0, 1.7, 0);

    // labels (anatomy)
    const labels = [];
    if (opts.labelsEl) {
      let n = 0;
      model.parts.forEach(p => {
        if (!p.userData.label) return;
        n++;
        const el = document.createElement('div');
        el.className = 'alabel';
        el.innerHTML = `<i></i><span><b>${String(n).padStart(2, '0')}</b>${p.userData.label}</span>`;
        opts.labelsEl.appendChild(el);
        labels.push({ el, part: p });
      });
    }

    const state = { explode: mode === 'hero' ? 1 : 0, solid: mode === 'hero' ? 0 : 1, lines: mode === 'hero' ? 0 : .12, scroll: 0, progress: 0, intro: mode === 'hero' ? 0 : 1, started: false, mx: 0, my: 0, tmx: 0, tmy: 0 };
    let w = 0, h = 0, fit = 1, visible = true, raf = 0, t0 = performance.now(), introStart = 0;

    function resize() {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const wide = w > 900;
      if (mode === 'hero' && wide) camera.setViewOffset(w, h, -w * 0.2, -h * 0.02, w, h);
      else if (mode === 'anatomy' && wide) camera.setViewOffset(w, h, -w * 0.17, -h * 0.03, w, h);
      else if (mode === 'anatomy') camera.setViewOffset(w, h, 0, -h * 0.16, w, h);
      else camera.clearViewOffset();
      camera.fov = wide ? 30 : 42;
      // keep the whole machine in frame on short / narrow viewports
      fit = clamp((mode === 'hero' ? 2.05 : 1.9) / camera.aspect, 1, wide ? 1.7 : (mode === 'hero' ? 2.2 : 1.85));
      if (wide) fit = Math.max(fit, clamp(860 / h, 1, 1.4)); // short laptop screens
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(canvas);
    resize();

    addEventListener('pointermove', e => { state.tmx = e.clientX / innerWidth - .5; state.tmy = e.clientY / innerHeight - .5; }, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) loop(); }, { rootMargin: '100px' }).observe(canvas);

    const v = new THREE.Vector3();
    function applyState() {
      model.parts.forEach(p => {
        p.position.copy(p.userData.dir).multiplyScalar(state.explode);
      });
      const op = state.solid;
      model.solidMats.forEach(m => { m.opacity = op; m.transparent = op < .999; m.depthWrite = op > .5; });
      model.lineMat.opacity = state.lines;
    }

    function loop() {
      raf = 0;
      if (!visible) return;
      const now = performance.now();
      const time = (now - t0) / 1000;

      state.mx = lerp(state.mx, state.tmx, .05);
      state.my = lerp(state.my, state.tmy, .05);

      if (mode === 'hero') {
        if (state.started && state.intro < 1) {
          state.intro = reduce ? 1 : clamp((now - introStart) / 3000, 0, 1);
        }
        const t = state.intro;
        state.explode = 1 - easeOut(clamp(t / 0.72, 0, 1));
        state.solid = smooth(0.38, 0.95, t);
        state.lines = t < 0.25 ? t / 0.25 : lerp(1, 0.1, smooth(0.5, 1, t));
        const spin = reduce ? 0 : time * 0.06;
        pivot.rotation.y = -0.55 + spin + state.mx * 0.35 + state.scroll * 1.1;
        const dist = (19 - state.scroll * 3) * fit;
        camera.position.set(Math.sin(0.62) * dist, 6.2 + state.my * 2 - state.scroll * 2, Math.cos(0.62) * dist);
      } else {
        const p = state.progress;
        state.explode = smooth(0.12, 0.42, p) - smooth(0.7, 0.94, p);
        state.lines = 0.08 + state.explode * 0.55;
        state.solid = 1;
        pivot.rotation.y = lerp(-0.5, 0.45, p) + state.mx * 0.2;
        const dist = (21 + state.explode * 7) * fit;
        camera.position.set(Math.sin(0.5) * dist, 7 + state.my * 1.5 + state.explode * 1.5, Math.cos(0.5) * dist);
      }
      camera.lookAt(target);
      dust.rotation.y = time * 0.01;
      applyState();
      renderer.render(scene, camera);

      if (labels.length) {
        const a = clamp((state.explode - 0.35) / 0.4, 0, 1);
        pivot.updateMatrixWorld();
        labels.forEach(({ el, part }) => {
          v.copy(part.userData.anchor).add(part.position);
          model.root.localToWorld(v);
          v.project(camera);
          const x = (v.x * .5 + .5) * w, y = (-v.y * .5 + .5) * h;
          el.style.transform = `translate3d(${x - 5}px,${y - 5}px,0)`;
          el.style.opacity = a;
        });
      }
      raf = requestAnimationFrame(loop);
    }
    loop();

    return {
      start() { state.started = true; introStart = performance.now(); },
      setScroll(p) { state.scroll = p; },
      setProgress(p) { state.progress = p; },
      get explode() { return state.explode; }
    };
  }

  window.Genset = { create, preload: loadThree };
})();
