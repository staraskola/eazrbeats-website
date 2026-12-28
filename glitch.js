// Start page: "hacked" background over the hero video.
// Calm at rest (optional fine grain that drifts slowly, no flicker), then short,
// rare glitch bursts: horizontal bands of the video torn sideways with an RGB split.
// Every few bursts a fire eye opens in the dark: WebGL flames + dragon slit pupil, wandering gaze (canvas-drawn dragon eye as fallback). No assets.
(function () {
  const wrap = document.querySelector('.hack-glitch');
  if (!wrap) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = wrap.querySelector('canvas:not(.eye):not(.fire)');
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
  // almond lid; bu/bl = how far the upper/lower lid is open (px), b0 = full opening for the corners
  function lid(c, cx, cy, a, bu, bl, b0) {
    if (bl === undefined) { bl = bu; b0 = bu; }
    c.beginPath();
    c.moveTo(cx - a, cy + 0.12 * b0);
    c.bezierCurveTo(cx - 0.55 * a, cy + 0.12 * b0 - 1.17 * bu, cx + 0.35 * a, cy - 1.25 * bu, cx + a, cy - 0.28 * b0);
    c.bezierCurveTo(cx + 0.45 * a, cy + 1.05 * bl, cx - 0.5 * a, cy + 1.1 * bl, cx - a, cy + 0.12 * b0);
    c.closePath();
  }
  // scaly skin around the eye, lit by the eye's glow (built once)
  const skin = document.createElement('canvas'), sc = skin.getContext('2d');
  function buildSkin() {
    skin.width = EW; skin.height = EH;
    const cx = EW / 2, cy = EH / 2, a = EW * 0.42, b = EW * 0.2, r = rnd(4242);
    sc.clearRect(0, 0, EW, EH);
    const pts = [];
    const step = EW * 0.022;
    for (let y = -step; y < EH + step; y += step * 0.8) for (let x = -step; x < EW + step; x += step) {
      const jx = x + (Math.round(y / (step * 0.8)) % 2) * step * 0.5 + (r() - 0.5) * step * 0.4, jy = y + (r() - 0.5) * step * 0.4;
      const ex = (jx - cx) / a, ey = (jy - cy) / (b * 1.15), d = Math.sqrt(ex * ex + ey * ey);
      if (d < 0.82) continue;
      pts.push([jx, jy, d]);
    }
    pts.sort((p, q) => p[1] - q[1]);
    for (const [x, y, d] of pts) {
      const size = step * (0.85 + Math.min(1.4, (d - 0.82) * 1.1)) * (0.8 + r() * 0.4);
      const light = Math.exp(-(d - 0.82) * 2.8) * (0.6 + r() * 0.4); // falls off away from the eye
      const ang = Math.atan2(y - cy, (x - cx) * 0.45) + Math.PI / 2;
      const R0 = 22 + light * 150, G0 = 26 + light * 48, B0 = 24 + light * 4; // dark green-grey scales, orange where the glow hits
      const gr = sc.createRadialGradient(x - size * 0.25, y + size * 0.2, 0, x, y, size);
      gr.addColorStop(0, 'rgb(' + (R0 | 0) + ',' + (G0 | 0) + ',' + (B0 | 0) + ')');
      gr.addColorStop(0.75, 'rgb(' + (R0 * 0.45 | 0) + ',' + (G0 * 0.4 | 0) + ',' + (B0 * 0.5 + 6 | 0) + ')');
      gr.addColorStop(1, 'rgb(6,3,3)');
      sc.fillStyle = gr;
      sc.beginPath(); sc.ellipse(x, y, size * 0.72, size * 0.55, ang, 0, 7); sc.fill();
      sc.strokeStyle = 'rgba(0,0,0,0.6)'; sc.lineWidth = EW * 0.0015; sc.stroke();
    }
    // fade the skin into the black page
    sc.globalCompositeOperation = 'destination-in';
    const fade = sc.createRadialGradient(cx, cy, a * 0.6, cx, cy, EW * 0.5);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = fade; sc.fillRect(0, 0, EW, EH);
    sc.globalCompositeOperation = 'source-over';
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
    buildSkin();
  }
  // open: 0..1 lid opening, pupil: slit half-width as share of the iris radius, gx/gy: gaze as share of the iris radius
  function drawEye(open, pupil, gx, gy) {
    const cx = EW / 2, cy = EH / 2, a = EW * 0.42, b0 = EW * 0.2, R = EW * 0.43;
    // upper lid does most of the opening and follows the gaze up/down, lower lid barely moves
    const bu = b0 * Math.max(0.02, open) * (1 - gy * 0.9), bl = b0 * (0.55 + 0.45 * Math.max(0.02, open)) * (1 + gy * 0.4);
    ec.clearRect(0, 0, EW, EH);
    ec.globalAlpha = Math.min(1, open * 2.5); ec.drawImage(skin, 0, 0); ec.globalAlpha = 1;
    // warm light spilling onto the skin
    ec.save(); ec.globalCompositeOperation = 'lighter';
    const spill = ec.createRadialGradient(cx, cy, b0 * 0.6, cx, cy, a * 1.15);
    spill.addColorStop(0, 'rgba(255,90,20,' + 0.35 * open + ')'); spill.addColorStop(1, 'rgba(255,60,0,0)');
    ec.fillStyle = spill; ec.fillRect(0, 0, EW, EH); ec.restore();
    ec.save();
    lid(ec, cx, cy, a, bu, bl, b0); ec.clip();
    ec.fillStyle = '#1c0200'; ec.fillRect(0, 0, EW, EH);
    const ox = gx * R, oy = gy * R;
    // the eyeball is round: the iris foreshortens a little when it looks to the side
    ec.save(); ec.translate(cx + ox, cy + oy); ec.scale(1 - Math.abs(gx) * 0.35, 1 - Math.abs(gy) * 0.35);
    ec.drawImage(iris, -cx, -cy);
    // slit pupil like a dragon's: tilted, pointed ends, a diamond bulge in the middle, ragged edges
    const ph = EW * 0.26, tilt = 0.22 + gx * 0.15, pr = pupilRag;
    ec.rotate(tilt);
    ec.beginPath();
    for (let side = 1; side >= -1; side -= 2) {
      for (let i = 0; i <= 40; i++) {
        const k = side > 0 ? i : 40 - i, v = k / 20 - 1, av = Math.abs(v);
        const prof = Math.pow(1 - av, 0.8) * (0.32 + 0.68 * Math.max(0, 1 - av / 0.32));
        const x = side * (R * pupil * prof * (1 + pr[k + (side > 0 ? 0 : 41)]));
        if (side > 0 && i === 0) ec.moveTo(x, v * ph); else ec.lineTo(x, v * ph);
      }
    }
    ec.closePath();
    ec.shadowColor = 'rgba(255,60,0,0.9)'; ec.shadowBlur = EW * 0.02;
    ec.fillStyle = '#060000'; ec.fill(); ec.shadowBlur = 0; ec.fill();
    ec.restore();
    // depth: the upper lid casts a shadow, the corners sit in shade
    const sh = ec.createLinearGradient(0, cy - bu * 1.1, 0, cy + bl);
    sh.addColorStop(0, 'rgba(0,0,0,0.85)'); sh.addColorStop(0.35, 'rgba(0,0,0,0.15)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)');
    ec.fillStyle = sh; ec.fillRect(0, 0, EW, EH);
    const ao = ec.createRadialGradient(cx, cy, a * 0.45, cx, cy, a * 1.02);
    ao.addColorStop(0, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(0,0,0,0.75)');
    ec.fillStyle = ao; ec.fillRect(0, 0, EW, EH);
    // wet look: soft window reflection up left + a moist line along the lower lid
    const gl = ec.createRadialGradient(cx - R * 0.22, cy - bu * 0.45, 0, cx - R * 0.22, cy - bu * 0.45, R * 0.1);
    gl.addColorStop(0, 'rgba(255,240,215,0.45)'); gl.addColorStop(0.5, 'rgba(255,220,180,0.12)'); gl.addColorStop(1, 'rgba(255,220,180,0)');
    ec.fillStyle = gl; ec.fillRect(0, 0, EW, EH);
    ec.restore();
    // fleshy lid rim: dark band with a lit inner edge
    lid(ec, cx, cy, a, bu, bl, b0);
    ec.strokeStyle = 'rgba(25,8,4,0.95)'; ec.lineWidth = EW * 0.026; ec.stroke();
    ec.strokeStyle = 'rgba(255,140,70,0.35)'; ec.lineWidth = EW * 0.003; ec.stroke();
  }
  // ---- fire veil: WebGL flames and smoke wrapped around the eye (only drawn while the eye is open) ----
  const fireC = wrap.querySelector('canvas.fire');
  const gl = fireC && (fireC.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true }) || null);
  let fireProg = null, fU = {};
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;
uniform vec2 res; uniform vec2 ctr; uniform float sc; uniform float t; uniform float amt;
uniform vec2 gaze; uniform float pup;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 q=(gl_FragCoord.xy-ctr)/sc; q.y=-q.y;
  // the flame body follows the gaze most of the way, the pupil all the way
  vec2 bp=q-gaze*.85, pp=q-gaze;
  float r=length(vec2(bp.x,bp.y/.82)), ang=atan(bp.y/.82,bp.x);
  // hair-like flame strands streaming outward (two layers, one wrapped around the seam at +-pi)
  float tt=t*1.5;
  // angle twice: one copy seamless at 0, one at +-pi, blended so there is no seam
  float a2=ang+6.2832*step(ang,0.), m=smoothstep(1.2,2.,abs(ang));
  // curly, wispy flame hair: the angle is bent by noise that rises outward
  vec2 u1=vec2(ang*3.,r*2.-tt), u2=vec2(a2*3.,r*2.-tt);
  float w=mix(fbm(u1*1.3+fbm(u1*2.1-vec2(0.,tt*.7))*2.2),fbm(u2*1.3+fbm(u2*2.1-vec2(0.,tt*.7))*2.2),m);
  float A1=ang*9.+w*3.5, A2=a2*9.+w*3.5;
  float hair=mix(fbm(vec2(A1,r*3.-tt*1.4)),fbm(vec2(A2,r*3.-tt*1.4)),m);
  float fine=mix(n(vec2(A1*2.6,r*7.-tt*2.5)),n(vec2(A2*2.6,r*7.-tt*2.5)),m);
  // body: wider than tall, ragged and wispy at the edge
  float reach=(.7+.5*w+.15*fine)*amt;
  float body=1.-smoothstep(reach*.4,reach,r);
  float f=body*pow(hair*1.25,2.2)*(.6+.8*fine)*2.4;
  f+=body*smoothstep(.62,.8,hair*w*1.8)*.8;            // white-hot knots
  f*=.35+.65*smoothstep(.1,.42,r);                     // darker red ring right around the pupil
  // dragon slit pupil: tilted, pointed, a bulge in the middle, ragged edge
  vec2 rp=mat2(cos(.18),-sin(.18),sin(.18),cos(.18))*pp;
  float v=clamp(abs(rp.y)/.42,0.,1.);
  float prof=pow(1.-v*v,1.1)*(.75+.25*max(0.,1.-v/.3)); // almond with a slight bulge
  float pw=pup*prof*(1.+.3*(n(vec2(rp.y*14.,t*2.))-.5));
  float pd=abs(rp.x)-pw;                              // <0 inside the pupil
  float inP=1.-smoothstep(-.02,.012,pd);
  float rim=exp(-max(pd,0.)*30.)*(1.-inP)*step(v,.999);
  f+=rim*.7*amt*body;
  f*=(.9+.1*sin(t*13.+r*5.));
  vec3 col=vec3(.6,.05,0.)*smoothstep(.02,.28,f)+vec3(.4,.27,.02)*smoothstep(.25,.7,f)+vec3(0.,.45,.3)*smoothstep(.7,1.1,f)+vec3(0.,.2,.4)*smoothstep(1.1,1.5,f);
  col=min(col,vec3(1.));
  float haze=exp(-r*2.)*.22*amt;                      // red heat around it
  col+=vec3(.5,.06,0.)*haze;
  float a=clamp(max(max(col.r,max(col.g,col.b))*.9,haze),0.,1.);
  float pupOn=inP*smoothstep(.0,.12,amt)*step(v,.999);
  col*=1.-pupOn; a=max(a,pupOn);                       // the slit stays black
  gl_FragColor=vec4(col,a);
}`;
    const mk = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
    fireProg = gl.createProgram();
    gl.attachShader(fireProg, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(fireProg, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(fireProg);
    if (!gl.getProgramParameter(fireProg, gl.LINK_STATUS)) fireProg = null;
    else {
      gl.useProgram(fireProg);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(fireProg, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['res', 'ctr', 'sc', 't', 'amt', 'gaze', 'pup'].forEach(k => fU[k] = gl.getUniformLocation(fireProg, k));
    }
  }
  function drawFire(t, amt, gx, gy, pupil) {
    if (!fireProg) return;
    const k = 0.5, W = Math.ceil(window.innerWidth * k), H = Math.ceil(window.innerHeight * k);
    if (fireC.width !== W || fireC.height !== H) { fireC.width = W; fireC.height = H; }
    gl.viewport(0, 0, W, H);
    gl.uniform2f(fU.res, W, H);
    gl.uniform2f(fU.ctr, W / 2, H * (1 - eyeTop));
    gl.uniform1f(fU.sc, eyeCss * 0.3 * k);
    gl.uniform2f(fU.gaze, gx || 0, -(gy || 0));
    gl.uniform1f(fU.pup, (pupil || 0.12) * 0.62);
    gl.uniform1f(fU.t, t / 1000);
    gl.uniform1f(fU.amt, amt);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function clearFire() { if (fireProg) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
  const pupilRag = (function () { const r = rnd(99); const a = []; for (let i = 0; i < 82; i++) a.push((r() - 0.5) * 0.16); return a.map((v, i) => (v + (a[i - 1] || v) + (a[i + 1] || v)) / 3); })();
  buildIris();

  function source() {
    if (eyeOn && fireProg) return [fireC, fireC.width, fireC.height];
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
    const k = eyeOn && !fireProg ? (eyeCss / 2) / sw : Math.max(W / sw, H / sh), ox = (W - sw * k) / 2, oy = eyeOn && !fireProg ? H * eyeTop - sh * k / 2 : (H - sh * k) / 2;
    const n = 2 + Math.floor(Math.random() * 3 * strength);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const h = Math.max(2, Math.round(H * (0.01 + Math.random() * 0.07 * strength)));
      const y = Math.round(Math.random() * (H - h));
      const dx = Math.round((Math.random() - 0.5) * W * 0.1 * strength);
      const split = Math.round(2 + Math.random() * 5 * strength);
      band.width = W; band.height = h;
      bc.drawImage(el, 0, 0, sw, sh, ox, oy - y, sw * k, sh * k);
      if (eyeOn) { // eye: the torn band itself plus a red ghost, so the fire keeps its colours
        ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(band, dx, y);
        ctx.globalCompositeOperation = 'lighter'; channel('#ff2000', dx - split * 2, y);
        continue;
      }
      channel('#ff0000', dx - split, y);
      channel('#00ffff', dx + split, y);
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
  const GAZE = [[0, 0.03, 0.02], [520, 0.03, 0.02], [590, -0.24, 0.05], [700, -0.24, 0.05], [900, -0.2, 0.07], [980, 0.21, -0.02], [1080, 0.21, -0.02], [1350, 0.23, 0], [1430, 0.01, 0.04], [1530, 0.01, 0.04], [9999, 0, 0.04]];
  function gazeAt(t) {
    for (let i = 1; i < GAZE.length; i++) if (t < GAZE[i][0]) {
      const a = GAZE[i - 1], b = GAZE[i], u = Math.min(1, (t - a[0]) / (b[0] - a[0]));
      const e = 1 - Math.pow(1 - u, 3) * Math.cos(u * 4.2); // quick snap, tiny overshoot, settles
      // micro movements: an eye is never completely still
      const jx = Math.sin(t / 97) * 0.006 + Math.sin(t / 41 + 1.3) * 0.004, jy = Math.sin(t / 113 + 0.7) * 0.005;
      return [a[1] + (b[1] - a[1]) * e + jx, a[2] + (b[2] - a[2]) * e + jy];
    }
    return [0, 0];
  }
  // the eye: screen goes dark, the lid snaps open, pupil narrows to a slit, glitch tears it, lid shuts
  function eyeBurst(done) {
    if (!eye) return done();
    const t0 = performance.now(), T = 2400;
    eyeOn = true; wrap.classList.add('eyes');
    let last = 0;
    (function step() {
      const now = performance.now(), t = now - t0;
      if (t >= T || !running) {
        eyeOn = false; wrap.classList.remove('eyes', 'on'); ctx.clearRect(0, 0, fx.width, fx.height); ec.clearRect(0, 0, EW, EH); clearFire();
        return done();
      }
      const open = t < 320 ? 1 - Math.pow(1 - t / 320, 3) * Math.cos(t / 320 * 3) : t > T - 260 ? 1 - ease((t - (T - 260)) / 260) : 1 - 0.06 * Math.max(0, Math.sin((t - 320) / 900 * Math.PI)); // relaxed squint while it looks around
      const snap = t < 200 ? 0 : Math.min(1, (t - 200) / 280), back = 1 + 2.2 * Math.pow(snap - 1, 3) + 1.2 * Math.pow(snap - 1, 2); // ease-out with a little overshoot
      const twitch = t > 1250 && t < 1450 ? Math.sin((t - 1250) / 200 * Math.PI) * 0.18 : 0;
      const pupil = 0.2 - 0.075 * back - 0.025 * twitch;
      // the gaze wanders: quick saccades left, right, then back to the viewer
      const g = gazeAt(t);
      // with WebGL the whole eye is fire; without it the drawn dragon eye is the fallback
      if (fireProg) drawFire(t + 4000, open, g[0] * 0.9, g[1] * 0.9, pupil);
      else drawEye(open, pupil, g[0], g[1]);
      // torn bands over the eye at the start and the end
      const tearing = t < 380 || (t > T - 560 && t < T - 120);
      if (tearing && now - last > 55) { last = now; wrap.classList.add('on'); frame(1.6); }
      if (!tearing) { wrap.classList.remove('on'); ctx.clearRect(0, 0, fx.width, fx.height); }
      eye.style.transform = 'translate(-50%,-50%)' + (tearing ? ' translateX(' + ((Math.random() - 0.5) * 14).toFixed(1) + 'px)' : '');
      requestAnimationFrame(step);
    })();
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
    still(open, pupil, gx, gy, ft) { running = false; clearTimeout(timer); eyeOn = true; wrap.classList.add('eyes'); if (fireProg) drawFire(ft || 5000, open, gx || 0, gy || 0, pupil); else drawEye(open, pupil, gx || 0, gy || 0); }, // preview: frozen eye
    stop() { running = false; clearTimeout(timer); },
  };
})();
