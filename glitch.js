// Start page: "hacked" background over the hero video.
// Calm at rest (optional fine grain that drifts slowly, no flicker), then short,
// rare glitch bursts: horizontal bands of the video torn sideways with an RGB split.
// Every few bursts a glowing ember dragon eye opens in the dark (drawn on canvas, no assets).
(function () {
  const wrap = document.querySelector('.hack-glitch');
  if (!wrap) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = wrap.querySelector('canvas:not(.eye)');
  const ctx = fx.getContext('2d');
  const video = document.querySelector('.bg-video');
  const poster = new Image();
  poster.src = (video && video.getAttribute('poster')) || 'hero-bg.jpg';
  const band = document.createElement('canvas'), bc = band.getContext('2d');
  const chan = document.createElement('canvas'), cc = chan.getContext('2d');

  // grain: one static tile, generated once; CSS only drifts it slowly
  let grain = wrap.querySelector('.grain');
  if (!grain) { grain = document.createElement('div'); grain.className = 'grain'; wrap.prepend(grain); }
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const tc = tile.getContext('2d'), ti = tc.createImageData(192, 192);
  for (let i = 0; i < ti.data.length; i += 4) {
    const v = Math.random() * 255;
    ti.data[i] = ti.data[i + 1] = ti.data[i + 2] = v; ti.data[i + 3] = 255;
  }
  tc.putImageData(ti, 0, 0);
  grain.style.backgroundImage = 'url(' + tile.toDataURL() + ')';

  if (reduce) return;

  function resize() {
    fx.width = Math.ceil(window.innerWidth / 2);
    fx.height = Math.ceil(window.innerHeight / 2);
  }
  resize();
  window.addEventListener('resize', () => { resize(); buildIris(); });

  // ---- the ember eye: a dragon/phoenix eye drawn once into canvases, shown in some bursts ----
  const eye = wrap.querySelector('canvas.eye');
  const dim = wrap.querySelector('.dim');
  const ec = eye && eye.getContext('2d');
  const iris = document.createElement('canvas'), ic = iris.getContext('2d');
  let EW = 0, EH = 0, eyeCss = 0, eyeTop = 0.5, eyeOn = false;
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function lid(c, cx, cy, a, b) {
    c.beginPath();
    c.moveTo(cx - a, cy + 0.12 * b);
    c.bezierCurveTo(cx - 0.55 * a, cy - 1.05 * b, cx + 0.35 * a, cy - 1.25 * b, cx + a, cy - 0.28 * b);
    c.bezierCurveTo(cx + 0.45 * a, cy + 1.05 * b, cx - 0.5 * a, cy + 1.1 * b, cx - a, cy + 0.12 * b);
    c.closePath();
  }
  function buildIris() {
    if (!eye) return;
    eyeCss = window.innerWidth < 700 ? window.innerWidth * 1.3 : Math.min(window.innerWidth * 0.8, 1000);
    eyeTop = window.innerWidth < 700 ? 0.27 : 0.42; // on phones above the hero text
    eye.style.width = eyeCss + 'px'; eye.style.top = eyeTop * 100 + '%';
    const w = Math.round(Math.min(1400, eyeCss * Math.min(2, window.devicePixelRatio || 1)));
    EW = eye.width = iris.width = w;
    EH = eye.height = iris.height = Math.round(w * 0.62);
    const cx = EW / 2, cy = EH / 2, R = EW * 0.43, r = rnd(7331);
    const g = ic.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, '#ffe9b0'); g.addColorStop(0.08, '#ffb640'); g.addColorStop(0.26, '#ff7a1f');
    g.addColorStop(0.55, '#d8360a'); g.addColorStop(0.82, '#6e0c00'); g.addColorStop(1, '#1c0200');
    ic.fillStyle = '#240300'; ic.fillRect(0, 0, EW, EH);
    ic.fillStyle = g; ic.beginPath(); ic.arc(cx, cy, R, 0, 7); ic.fill();
    // uneven coal: hot spots and dark patches so the glow is not a flat disc
    for (let i = 0; i < 46; i++) {
      const t = r() * Math.PI * 2, d = R * (0.2 + r() * 0.75), x = cx + Math.cos(t) * d, y = cy + Math.sin(t) * d, s = R * (0.08 + r() * 0.22);
      const hot = r() < 0.45, bg = ic.createRadialGradient(x, y, 0, x, y, s);
      bg.addColorStop(0, hot ? 'rgba(255,150,40,0.35)' : 'rgba(30,0,0,0.45)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
      ic.globalCompositeOperation = hot ? 'lighter' : 'source-over';
      ic.fillStyle = bg; ic.beginPath(); ic.arc(x, y, s, 0, 7); ic.fill();
    }
    ic.globalCompositeOperation = 'source-over';
    // radial fibres: hot strands + dark crevices, like cracked glowing coal
    ic.lineCap = 'round';
    for (let i = 0; i < 520; i++) {
      const t = r() * Math.PI * 2, r0 = R * (0.06 + r() * 0.25), r1 = R * (0.55 + r() * 0.5), bend = (r() - 0.5) * 0.25;
      const hot = r() < 0.55;
      ic.strokeStyle = hot ? 'rgba(255,' + (110 + r() * 90 | 0) + ',40,' + (0.05 + r() * 0.12) + ')' : 'rgba(40,0,0,' + (0.15 + r() * 0.3) + ')';
      ic.lineWidth = EW * (0.0008 + r() * 0.0028);
      ic.globalCompositeOperation = hot ? 'lighter' : 'source-over';
      ic.beginPath();
      ic.moveTo(cx + Math.cos(t) * r0, cy + Math.sin(t) * r0);
      ic.quadraticCurveTo(cx + Math.cos(t + bend) * (r0 + r1) / 2, cy + Math.sin(t + bend) * (r0 + r1) / 2, cx + Math.cos(t + bend * 1.6) * r1, cy + Math.sin(t + bend * 1.6) * r1);
      ic.stroke();
    }
    ic.globalCompositeOperation = 'source-over';
    // a few jagged cracks running outward
    for (let i = 0; i < 14; i++) {
      let t = r() * Math.PI * 2, d = R * (0.2 + r() * 0.2);
      ic.strokeStyle = 'rgba(25,0,0,' + (0.45 + r() * 0.3) + ')'; ic.lineWidth = EW * (0.0012 + r() * 0.002);
      ic.beginPath(); ic.moveTo(cx + Math.cos(t) * d, cy + Math.sin(t) * d);
      while (d < R * 1.05) { d += R * (0.04 + r() * 0.08); t += (r() - 0.5) * 0.22; ic.lineTo(cx + Math.cos(t) * d, cy + Math.sin(t) * d); }
      ic.stroke();
    }
    // fine grain: tiny hot and dark specks, brighter near the pupil
    for (let i = 0; i < 4200; i++) {
      const t = r() * Math.PI * 2, d = R * Math.sqrt(r()), sz = EW * (0.0008 + r() * 0.0022);
      const hot = r() < 0.5 + 0.3 * (1 - d / R);
      ic.fillStyle = hot ? 'rgba(255,' + (150 + r() * 90 | 0) + ',60,' + (0.12 + r() * 0.25) * (1 - d / R * 0.6) + ')' : 'rgba(50,0,0,' + (0.1 + r() * 0.25) + ')';
      ic.fillRect(cx + Math.cos(t) * d, cy + Math.sin(t) * d, sz, sz);
    }
    // hot core glow behind the pupil
    const core = ic.createRadialGradient(cx, cy, 0, cx, cy, R * 0.35);
    core.addColorStop(0, 'rgba(255,220,120,0.55)'); core.addColorStop(1, 'rgba(255,140,30,0)');
    ic.globalCompositeOperation = 'lighter'; ic.fillStyle = core; ic.fillRect(0, 0, EW, EH); ic.globalCompositeOperation = 'source-over';
    // limbal ring
    ic.strokeStyle = 'rgba(20,0,0,0.75)'; ic.lineWidth = R * 0.08;
    ic.beginPath(); ic.arc(cx, cy, R * 0.98, 0, 7); ic.stroke();
  }
  // open: 0..1 lid opening, pupil: slit half-width as share of the iris radius, gx/gy: gaze as share of the iris radius
  function drawEye(open, pupil, gx, gy) {
    const cx = EW / 2, cy = EH / 2, a = EW * 0.42, b = EW * 0.2 * Math.max(0.02, open), R = EW * 0.43;
    ec.clearRect(0, 0, EW, EH);
    // outer heat glow around the lids
    ec.save();
    lid(ec, cx, cy, a, b);
    ec.shadowColor = 'rgba(255,90,15,0.9)'; ec.shadowBlur = EW * 0.06;
    ec.fillStyle = '#ff5a10'; ec.fill();
    ec.shadowBlur = EW * 0.16; ec.shadowColor = 'rgba(200,30,0,0.6)'; ec.fill();
    ec.restore();
    ec.save();
    lid(ec, cx, cy, a, b); ec.clip();
    ec.fillStyle = '#1c0200'; ec.fillRect(0, 0, EW, EH);
    const ox = gx * R, oy = gy * R;
    ec.drawImage(iris, ox, oy);
    // slit pupil like a dragon's: tilted, pointed ends, a diamond bulge in the middle, ragged edges
    const ph = EW * 0.26, tilt = 0.22, pr = pupilRag;
    ec.save(); ec.translate(cx + ox, cy + oy); ec.rotate(tilt);
    ec.beginPath();
    for (let side = 1; side >= -1; side -= 2) {
      for (let i = 0; i <= 40; i++) {
        const k = side > 0 ? i : 40 - i, v = k / 20 - 1, av = Math.abs(v);
        const prof = Math.pow(1 - av, 0.8) * (0.32 + 0.68 * Math.max(0, 1 - av / 0.32));
        const x = side * (R * pupil * prof * (1 + pr[k + (side > 0 ? 0 : 41)]));
        const y = v * ph;
        if (side > 0 && i === 0) ec.moveTo(x, y); else ec.lineTo(x, y);
      }
    }
    ec.closePath();
    ec.shadowColor = 'rgba(255,60,0,0.9)'; ec.shadowBlur = EW * 0.02;
    ec.fillStyle = '#060000'; ec.fill(); ec.shadowBlur = 0; ec.fill();
    ec.restore();
    // inner lid shadow, so it reads as a lidded eye and not a flat disc
    lid(ec, cx, cy, a, b);
    ec.strokeStyle = 'rgba(10,0,0,0.85)'; ec.lineWidth = b * 0.3; ec.shadowColor = '#000'; ec.shadowBlur = b * 0.35; ec.stroke();
    ec.shadowBlur = 0;
    // small glint
    const gl = ec.createRadialGradient(cx - R * 0.2, cy - b * 0.45, 0, cx - R * 0.2, cy - b * 0.45, R * 0.06);
    gl.addColorStop(0, 'rgba(255,240,210,0.5)'); gl.addColorStop(1, 'rgba(255,240,210,0)');
    ec.fillStyle = gl; ec.fillRect(cx - R * 0.3, cy - b, R * 0.2, b);
    ec.restore();
    // thin hot rim on the lid edge
    lid(ec, cx, cy, a, b);
    ec.strokeStyle = 'rgba(255,150,60,0.55)'; ec.lineWidth = EW * 0.0025; ec.stroke();
  }
  const pupilRag = (function () { const r = rnd(99); const a = []; for (let i = 0; i < 82; i++) a.push((r() - 0.5) * 0.16); return a.map((v, i) => (v + (a[i - 1] || v) + (a[i + 1] || v)) / 3); })();
  buildIris();

  function source() {
    if (eyeOn && EW) return [eye, EW, EH];
    if (video && video.readyState >= 2 && video.videoWidth && getComputedStyle(video).display !== 'none')
      return [video, video.videoWidth, video.videoHeight];
    if (poster.complete && poster.naturalWidth) return [poster, poster.naturalWidth, poster.naturalHeight];
    return null;
  }

  // one channel of a band (red or cyan), placed with its own offset
  function channel(color, x, y) {
    chan.width = band.width; chan.height = band.height;
    cc.drawImage(band, 0, 0);
    cc.globalCompositeOperation = 'multiply';
    cc.fillStyle = color; cc.fillRect(0, 0, chan.width, chan.height);
    cc.globalCompositeOperation = 'destination-in'; cc.drawImage(band, 0, 0); // keep transparent parts transparent
    cc.globalCompositeOperation = 'source-over';
    ctx.drawImage(chan, x, y);
  }

  function frame(strength) {
    const W = fx.width, H = fx.height;
    ctx.clearRect(0, 0, W, H);
    const s = source();
    if (!s) return;
    const [el, sw, sh] = s;
    // the eye sits centred at its CSS size; everything else is drawn like background-size: cover
    const k = eyeOn ? (eyeCss / 2) / sw : Math.max(W / sw, H / sh), ox = (W - sw * k) / 2, oy = eyeOn ? H * eyeTop - sh * k / 2 : (H - sh * k) / 2;
    const n = 2 + Math.floor(Math.random() * 3 * strength);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const h = Math.max(2, Math.round(H * (0.01 + Math.random() * 0.07 * strength)));
      const y = Math.round(Math.random() * (H - h));
      const dx = Math.round((Math.random() - 0.5) * W * 0.1 * strength);
      const split = Math.round(2 + Math.random() * 5 * strength);
      band.width = W; band.height = h;
      bc.drawImage(el, 0, 0, sw, sh, ox, oy - y, sw * k, sh * k);
      channel('#ff0000', dx - split, y);
      channel(eyeOn ? '#ffa000' : '#00ffff', dx + split, y); // ember tones while the eye is open
    }
    ctx.globalCompositeOperation = 'source-over';
    // a thin tear line now and then
    if (Math.random() < 0.6) {
      ctx.fillStyle = 'rgba(239,233,255,0.35)';
      ctx.fillRect(0, Math.round(Math.random() * H), W, 1);
    }
  }

  let timer = 0, running = true, count = 0;
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  // gaze keyframes [ms, x, y]; moves are fast (saccades), holds are still
  const GAZE = [[0, 0, 0], [520, 0, 0], [600, -0.24, 0.04], [950, -0.24, 0.04], [1030, 0.22, -0.03], [1400, 0.22, -0.03], [1480, 0.02, 0.05], [9999, 0.02, 0.05]];
  function gazeAt(t) {
    for (let i = 1; i < GAZE.length; i++) if (t < GAZE[i][0]) {
      const a = GAZE[i - 1], b = GAZE[i], u = (t - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u);
      return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
    }
    return [0, 0];
  }
  // the eye: screen goes dark, the lid snaps open, pupil narrows to a slit, glitch tears it, lid shuts
  function eyeBurst(done) {
    if (!eye) return done();
    const t0 = performance.now(), T = 2400;
    eyeOn = true; wrap.classList.add('eyes');
    let last = 0;
    (function step(now) {
      const t = now - t0;
      if (t >= T || !running) {
        eyeOn = false; wrap.classList.remove('eyes', 'on'); ctx.clearRect(0, 0, fx.width, fx.height); ec.clearRect(0, 0, EW, EH);
        return done();
      }
      const open = t < 260 ? ease(t / 260) : t > T - 220 ? 1 - ease((t - (T - 220)) / 220) : 1;
      const snap = t < 200 ? 0 : Math.min(1, (t - 200) / 280), back = 1 + 2.2 * Math.pow(snap - 1, 3) + 1.2 * Math.pow(snap - 1, 2); // ease-out with a little overshoot
      const twitch = t > 1250 && t < 1450 ? Math.sin((t - 1250) / 200 * Math.PI) * 0.18 : 0;
      const pupil = 0.2 - 0.075 * back - 0.025 * twitch;
      // the gaze wanders: quick saccades left, right, then back to the viewer
      const g = gazeAt(t);
      drawEye(open, pupil, g[0], g[1]);
      // torn bands over the eye at the start and the end
      const tearing = t < 380 || (t > T - 560 && t < T - 120);
      if (tearing && now - last > 55) { last = now; wrap.classList.add('on'); frame(1.6); }
      if (!tearing) { wrap.classList.remove('on'); ctx.clearRect(0, 0, fx.width, fx.height); }
      eye.style.transform = 'translate(-50%,-50%)' + (tearing ? ' translateX(' + ((Math.random() - 0.5) * 14).toFixed(1) + 'px)' : '');
      requestAnimationFrame(step);
    })(t0);
  }
  function burst() {
    if (!running) return;
    // every few bursts (first time ~6 s after load) the ember eye opens instead
    if (eye && (count === 3 || (count > 3 && count % 7 === 3))) {
      count++;
      return eyeBurst(() => { timer = setTimeout(burst, 2600 + Math.random() * 2000); });
    }
    // first burst right after load shows the EMBERS logo; after that every other one at least
    const big = count++ % 2 === 0 || Math.random() < 0.3;
    const dur = big ? 480 + Math.random() * 280 : 110 + Math.random() * 170;
    const strength = big ? 1.4 : 0.8;
    const end = performance.now() + dur;
    wrap.classList.add('on');
    if (big) wrap.classList.add('big');
    (function tick() {
      if (performance.now() < end) { frame(strength); setTimeout(tick, 55 + Math.random() * 40); }
      else { ctx.clearRect(0, 0, fx.width, fx.height); wrap.classList.remove('on', 'big'); }
    })();
    timer = setTimeout(burst, 1500 + Math.random() * 2000);
  }
  timer = setTimeout(burst, 700);

  // hook for the preview page
  window.eazrGlitch = {
    burst() { clearTimeout(timer); burst(); },
    eye() { clearTimeout(timer); count = 3; burst(); },
    still(open, pupil, gx, gy) { running = false; clearTimeout(timer); eyeOn = true; wrap.classList.add('eyes'); drawEye(open, pupil, gx || 0, gy || 0); }, // preview: frozen eye
    stop() { running = false; clearTimeout(timer); },
  };
})();
