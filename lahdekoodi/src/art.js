/* ===== Grafiikka: kaikki piirretään koodilla Canvas 2D:llä ===== */
const Art = (() => {
  const TAU = Math.PI * 2;
  const DISPLAY_FONT = '"Bowlby One", "Arial Black", Impact, sans-serif';
  const lg = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
  const rg = (g, x0, y0, r0, x1, y1, r1, stops) => { const gr = g.createRadialGradient(x0, y0, r0, x1, y1, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function bez(p0, p1, p2, p3, n, out) { for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]); } return out; }
  function poly(g, pts, a, b) { g.beginPath(); a = a || 0; b = b == null ? pts.length - 1 : b; g.moveTo(pts[a][0], pts[a][1]); for (let i = a + 1; i <= b; i++) g.lineTo(pts[i][0], pts[i][1]); }

  /* ---------- Kalat ---------- */
  const FA = {
    ahven: { H: 21, Hb: 15, peak: 8, pH: 4.4, headK: .72, jawK: .55, snoutY: 1, tail: 15, fork: 5, eye: [35, -5.5, 4.2], iris: ['#ffd94a', '#e07a00'],
      body: [[0, '#1f3216'], [.28, '#55741f'], [.55, '#a9b233'], [.78, '#e3d766'], [1, '#fff6cf']], fin: ['#ff8a3a', '#d93a10'], dfin: ['#6d7f3a', '#2a3a1c'], line: '#0e1a0b' },
    kuha: { H: 14.5, Hb: 11, peak: 6, pH: 3.8, headK: .6, jawK: .5, snoutY: 1.5, tail: 14, fork: 6, eye: [36, -4, 4.6], iris: ['#eef6ff', '#8fb2c9'],
      body: [[0, '#2f3b36'], [.3, '#66776a'], [.58, '#a9b59c'], [.8, '#dfe5d2'], [1, '#ffffff']], fin: ['#c9c58a', '#7d7c4c'], dfin: ['#9aa286', '#3d4a40'], line: '#101816' },
    hauki: { H: 12.5, Hb: 11, peak: -4, pH: 4.2, headK: .32, jawK: .34, snoutY: 1.5, tail: 15, fork: 6.5, eye: [31, -4.6, 3.6], iris: ['#ffe27a', '#b98a12'],
      body: [[0, '#1f3413'], [.3, '#476a22'], [.58, '#7f9a38'], [.8, '#d9d78a'], [1, '#fffbe0']], fin: ['#d9743a', '#8a3a1a'], dfin: ['#c8703a', '#7a3418'], line: '#0c1708' },
    taimen: { H: 15.5, Hb: 13, peak: 4, pH: 4.6, headK: .62, jawK: .52, snoutY: 1.5, tail: 15, fork: 3, eye: [36, -4.5, 3.8], iris: ['#fff4c9', '#b89a55'],
      body: [[0, '#1f3a4f'], [.26, '#4c7089'], [.5, '#b9c9d2'], [.74, '#eef1f1'], [1, '#ffffff']], fin: ['#d6b47a', '#8f6a3a'], dfin: ['#8aa0ad', '#3c5565'], line: '#0b1820' }
  };
  FA.jatti = FA.hauki;
  // Jackpot-kalat: umpimetallia, rubiinit silminä. Muoto on ahvenen, pinta kultaa tai hopeaa.
  FA.kulta = Object.assign({}, FA.ahven, { shape: 'ahven', metal: true, eye: [35, -5.5, 4.8], body: [[0, '#9a5c06'], [.24, '#e3a11a'], [.5, '#ffd94a'], [.72, '#fff3a8'], [1, '#d9961a']], fin: ['#ffe680', '#b9770c'], dfin: ['#ffd94a', '#9a5c06'], line: '#4a2a02', scale: ['rgba(120,64,0,.34)', 'rgba(255,250,200,.5)'], rim: '#fff3a8' });
  FA.hopea = Object.assign({}, FA.ahven, { shape: 'ahven', metal: true, eye: [35, -5.5, 4.8], body: [[0, '#56636f'], [.24, '#a3b2bf'], [.5, '#e8eef3'], [.72, '#ffffff'], [1, '#aab7c3']], fin: ['#f2f6f9', '#7f8d9a'], dfin: ['#e3eaf0', '#5d6a76'], line: '#1c2630', scale: ['rgba(40,54,68,.34)', 'rgba(255,255,255,.6)'], rim: '#ffffff' });

  function bodyPath(g, A) {
    const { H, Hb, pH, peak } = A;
    g.beginPath(); g.moveTo(50, A.snoutY);
    g.bezierCurveTo(45, -H * A.headK, peak + 18, -H, peak, -H);
    g.bezierCurveTo(peak - 20, -H, -22, -pH - 1.5, -34, -pH);
    g.lineTo(-34, pH);
    g.bezierCurveTo(-22, pH + 1.5, -12, Hb, 4, Hb);
    g.bezierCurveTo(24, Hb, 43, Hb * A.jawK, 50, A.snoutY);
    g.closePath();
  }
  function finShape(g, pts, cols, line, rays) { // pts: [[x,y],...] sileä monikulmio
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
    g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); g.closePath();
    let minY = 1e9, maxY = -1e9; pts.forEach(p => { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
    g.fillStyle = lg(g, 0, minY, 0, maxY, [[0, cols[0]], [1, cols[1]]]); g.fill();
    g.lineWidth = 1.5; g.strokeStyle = line; g.lineJoin = 'round'; g.stroke();
    if (rays) { g.save(); g.clip(); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = .7; rays.forEach(r => { g.beginPath(); g.moveTo(r[0], r[1]); g.lineTo(r[2], r[3]); g.stroke(); }); g.restore(); }
  }
  function fanRays(ox, oy, a0, a1, len, n) { const r = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); r.push([ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len]); } return r; }

  function drawFish(g, key) { // kala katsoo oikealle, pituus 100 yksikköä, keskipiste origossa
    const A = FA[key], { H, Hb, pH } = A, metal = !!A.metal; key = A.shape || key; const rnd = mulberry32(key.length * 977 + 5);
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    // pyrstö
    const t = A.tail, f = A.fork;
    g.beginPath(); g.moveTo(-31, -pH * .9); g.quadraticCurveTo(-40, -pH - 1, -50, -t);
    g.quadraticCurveTo(-47 + f * .3, -t * .4, -50 + f, 0); g.quadraticCurveTo(-47 + f * .3, t * .4, -50, t);
    g.quadraticCurveTo(-40, pH + 1, -31, pH * .9); g.closePath();
    const tailCols = key === 'ahven' ? A.fin : A.dfin;
    g.fillStyle = lg(g, -50, 0, -30, 0, [[0, tailCols[1]], [1, tailCols[0]]]); g.fill(); g.lineWidth = 1.5; g.strokeStyle = A.line; g.stroke();
    g.save(); g.clip(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .7;
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(-31, i * .8); g.lineTo(-52, i * 4.2); g.stroke(); }
    if (key === 'hauki' || key === 'jatti') { g.fillStyle = 'rgba(30,20,8,.55)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(-36 - rnd() * 12, (rnd() - .5) * 22, 1.6, 1, 0, 0, TAU); g.fill(); } }
    g.restore();
    // selkäevät
    if (key === 'ahven' || key === 'kuha') {
      const sp = key === 'ahven' ? [9, 12.5, 14, 13.5, 12, 9.5, 6] : [6, 9, 10, 9.5, 8, 6, 4];
      const x0 = A.peak + 15, step = key === 'ahven' ? 4.1 : 3.9, pts = [[x0 + 2, -H * .7]], rays = [];
      sp.forEach((h, i) => { const x = x0 - i * step; pts.push([x - .6, -H - h]); pts.push([x - step * .62, -H - h * .66]); rays.push([x + 1.5, -H * .7, x - .6, -H - h]); });
      pts.push([x0 - sp.length * step - 1, -H * .7]);
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
      g.fillStyle = lg(g, 0, -H - 14, 0, -H, [[0, A.dfin[0]], [1, A.dfin[1]]]); g.fill(); g.lineWidth = 1.4; g.strokeStyle = A.line; g.stroke();
      g.strokeStyle = 'rgba(10,16,8,.7)'; g.lineWidth = 1; rays.forEach(r => { g.beginPath(); g.moveTo(r[0], r[1]); g.lineTo(r[2], r[3]); g.stroke(); });
      if (key === 'ahven' && !metal) { g.fillStyle = 'rgba(8,10,6,.85)'; g.beginPath(); g.ellipse(x0 - 5.6 * step, -H - 4, 2.4, 3, 0, 0, TAU); g.fill(); }
      else { g.fillStyle = 'rgba(20,26,22,.6)'; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(x0 - 1 - i * step, -H - 2.5 - j * 3.2, .8, 0, TAU); g.fill(); } }
      const bx = x0 - sp.length * step - 3;
      finShape(g, [[bx, -H * .6], [bx - 2, -H * .78 - 9], [bx - 13, -pH - 9], [bx - 17, -pH - 1], [bx - 17, -pH + 2]], key === 'ahven' && !metal ? ['#b9b34a', '#55651f'] : A.dfin, A.line, fanRays(bx - 4, -pH, -2.6, -1.2, 16, 7));
    } else if (key === 'taimen') {
      finShape(g, [[10, -H * .7], [8, -H - 11], [-4, -H - 8], [-9, -H * .75], [-9, -H * .5]], A.dfin, A.line, fanRays(2, -H * .6, -2.2, -1.0, 16, 7));
      finShape(g, [[-21, -pH - 1.5], [-23, -pH - 6], [-27, -pH - 4.5], [-27, -pH]], ['#c9a273', '#7b5a36'], A.line);
    } else {
      finShape(g, [[-11, -H * .55], [-13, -H - 4], [-24, -pH - 8.5], [-30, -pH - 2], [-30, -pH + 1]], A.dfin, A.line, fanRays(-18, -pH, -2.6, -1.1, 15, 7));
    }
    // peräevä ja vatsaevä
    const ax = key === 'hauki' || key === 'jatti' ? -12 : -9;
    finShape(g, [[ax, Hb * .55], [ax - 3, Hb + 8], [ax - 13, pH + 8], [ax - 17, pH + 1], [ax - 16, pH - 2]], A.fin, A.line, fanRays(ax - 6, pH, 1.2, 2.6, 15, 6));
    const px = key === 'hauki' || key === 'jatti' ? 2 : 14;
    finShape(g, [[px + 4, Hb * .7], [px + 1, Hb + 9], [px - 9, Hb + 7], [px - 7, Hb * .6]], A.fin, A.line, fanRays(px, Hb * .7, 1.3, 2.4, 13, 5));
    // runko
    bodyPath(g, A); g.fillStyle = lg(g, 0, -H, 0, Hb, A.body); g.fill();
    g.save(); bodyPath(g, A); g.clip();
    // suomukuvio
    g.strokeStyle = metal ? A.scale[0] : 'rgba(0,0,0,.09)'; g.lineWidth = metal ? .7 : .5;
    for (let yy = -H; yy < Hb; yy += 2.6) for (let xx = -34 + ((yy / 2.6) & 1 ? 1.6 : 0); xx < 24; xx += 3.2) { g.beginPath(); g.arc(xx, yy, 1.7, -1.1, 1.1); g.stroke(); }
    if (metal) { // kaiverretut suomut ja kiillotetun metallin heijastukset
      g.strokeStyle = A.scale[1]; g.lineWidth = .5;
      for (let yy = -H; yy < Hb; yy += 2.6) for (let xx = -34.6 + ((yy / 2.6) & 1 ? 1.6 : 0); xx < 24; xx += 3.2) { g.beginPath(); g.arc(xx, yy, 1.7, -1.1, 1.1); g.stroke(); }
      g.save(); g.rotate(-.5); [[-22, 9, .5], [2, 5, .32], [22, 3.4, .42]].forEach(b => { g.fillStyle = lg(g, b[0] - b[1], 0, b[0] + b[1], 0, [[0, 'rgba(255,255,255,0)'], [.5, `rgba(255,255,255,${b[2]})`], [1, 'rgba(255,255,255,0)']]); g.fillRect(b[0] - b[1], -60, b[1] * 2, 120); }); g.restore();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(6, -H * .56, 24, H * .09, -.04, 0, TAU); g.fill();
      g.fillStyle = A.rim; [[-12, -H * .2, 1], [18, 4, .8], [-26, 1, .7], [30, -H * .5, .6]].forEach(q => { g.save(); g.translate(q[0], q[1]); g.scale(q[2], q[2]); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -5); g.lineTo(1, -1); g.lineTo(0, 0); g.lineTo(-1, -1); g.fill(); } g.restore(); });
    } else if (key === 'ahven') {
      g.fillStyle = 'rgba(14,24,10,.74)';
      for (let i = 0; i < 6; i++) { const x = 20 - i * 9.6, w = 3 - i * .12; g.beginPath(); g.moveTo(x - w, -H - 2); g.lineTo(x + w, -H - 2); g.quadraticCurveTo(x + w * .6 - 1, 0, x - 1.6, Hb * .5 - i * .9); g.quadraticCurveTo(x - w * .9 - 1, 0, x - w, -H - 2); g.fill(); }
    } else if (key === 'kuha') {
      g.fillStyle = 'rgba(24,32,28,.34)';
      for (let i = 0; i < 9; i++) { const x = 22 - i * 6.6 + (rnd() - .5) * 2, w = 1.6 + rnd() * 1.6, d = Hb * (.05 + rnd() * .35); g.beginPath(); g.moveTo(x - w, -H - 1); g.lineTo(x + w, -H - 1); g.lineTo(x + w * .3 - 1.5, d); g.lineTo(x - w * .5 - 1.5, d); g.fill(); }
      g.fillStyle = 'rgba(20,28,24,.3)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(-32 + rnd() * 60, -H + rnd() * H * 1.0, .5 + rnd() * .5, 0, TAU); g.fill(); }
    } else if (key === 'hauki' || key === 'jatti') {
      g.fillStyle = 'rgba(244,238,160,.82)';
      for (let i = 0; i < 54; i++) { const x = -33 + rnd() * 60, y = -H * .82 + rnd() * (H * .82 + Hb * .45); g.beginPath(); g.ellipse(x, y, 1.3 + rnd() * 1.2, .7 + rnd() * .5, (rnd() - .5) * .4, 0, TAU); g.fill(); }
    } else {
      for (let i = 0; i < 58; i++) { const x = -33 + rnd() * 70, y = -H * .9 + rnd() * (H * .9 + Hb * .25), r = .7 + rnd() * .9;
        if (rnd() < .3) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x, y, r + .9, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(12,18,24,.85)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(226,60,50,.9)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-28 + i * 8 + rnd() * 3, 1 + (rnd() - .5) * 5, 1, 0, TAU); g.fill(); }
      g.fillStyle = lg(g, 0, -4, 0, 6, [[0, 'rgba(255,150,170,0)'], [.5, 'rgba(255,150,170,.22)'], [1, 'rgba(255,150,170,0)']]); g.fillRect(-40, -4, 80, 10);
    }
    // kylkiviiva, kiilto ja varjostus
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = .7; g.beginPath(); g.moveTo(24, -1.5); g.quadraticCurveTo(-5, -4, -34, 0); g.stroke();
    g.fillStyle = lg(g, 0, -H, 0, -H * .1, [[0, 'rgba(255,255,255,0)'], [.45, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]);
    g.beginPath(); g.ellipse(4, -H * .5, 34, H * .26, -.03, 0, TAU); g.fill();
    g.fillStyle = lg(g, 0, Hb * .3, 0, Hb + 1, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.2)']]); g.fillRect(-40, 0, 95, Hb + 2);
    // kiduskansi
    g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 1.2; g.beginPath(); g.arc(13, 0, (H + Hb) * .52, -.92, .92); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = .8; g.beginPath(); g.arc(14.2, 0, (H + Hb) * .52, -.8, .8); g.stroke();
    g.restore();
    bodyPath(g, A); g.lineWidth = 1.9; g.strokeStyle = A.line; g.stroke();
    // rintaevä
    const fx = key === 'hauki' || key === 'jatti' ? 14 : 19;
    finShape(g, [[fx, 3], [fx - 3, 11], [fx - 13, 10], [fx - 12, 4], [fx - 6, 2]], [A.fin[0], A.fin[1]], A.line, fanRays(fx, 3, 2.0, 3.0, 13, 5));
    // suu
    g.strokeStyle = A.line; g.lineWidth = 1.3; g.beginPath(); g.moveTo(50, A.snoutY); g.quadraticCurveTo(45, A.snoutY + 2.6, 39, A.snoutY + 2.2); g.stroke();
    if (key === 'kuha') { g.fillStyle = '#fff'; [[47, 2.2], [44.5, 3.2]].forEach(p => { g.beginPath(); g.moveTo(p[0] - .8, p[1]); g.lineTo(p[0] + .8, p[1]); g.lineTo(p[0], p[1] + 2.4); g.fill(); }); }
    // silmä
    const [ex, ey, er] = A.eye;
    if (metal) { // rubiinisilmä: hiottu punainen jalokivi metallikehyksessä
      g.fillStyle = A.line; g.beginPath(); g.arc(ex, ey, er + 1.9, 0, TAU); g.fill();
      g.fillStyle = lg(g, ex - er, ey - er, ex + er, ey + er, [[0, A.rim], [.5, A.body[1][1]], [1, A.body[0][1]]]); g.beginPath(); g.arc(ex, ey, er + 1.2, 0, TAU); g.fill();
      g.fillStyle = rg(g, ex - er * .3, ey - er * .35, .3, ex, ey, er, [[0, '#ff8fa0'], [.35, '#e8102e'], [1, '#5c000f']]); g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill();
      g.strokeStyle = '#3a0008'; g.lineWidth = .5; g.stroke();
      g.save(); g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.clip();
      g.fillStyle = 'rgba(255,190,200,.55)'; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - er, ey - er * .2); g.lineTo(ex - er * .2, ey - er); g.fill();
      g.fillStyle = 'rgba(60,0,10,.45)'; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + er, ey + er * .2); g.lineTo(ex + er * .2, ey + er); g.fill();
      g.strokeStyle = 'rgba(255,220,225,.5)'; g.lineWidth = .4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(i * TAU / 6 + .3) * er, ey + Math.sin(i * TAU / 6 + .3) * er); g.stroke(); }
      g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - er * .34, ey - er * .38, er * .24, 0, TAU); g.fill();
      g.restore(); return;
    }
    g.fillStyle = A.line; g.beginPath(); g.arc(ex, ey, er + .9, 0, TAU); g.fill();
    g.fillStyle = rg(g, ex - 1, ey - 1, .5, ex, ey, er, [[0, A.iris[0]], [1, A.iris[1]]]); g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill();
    g.fillStyle = '#05080a'; g.beginPath(); g.arc(ex + .3, ey, er * .56, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - er * .3, ey - er * .36, er * .26, 0, TAU); g.fill();
    g.restore();
  }

  /* ---------- Symbolit (laatikko ±50) ---------- */
  function medal(g, c1, c2, rim) {
    g.fillStyle = lg(g, -30, -44, 30, 44, [[0, '#fff3b0'], [.35, '#f2c14e'], [.7, '#b8791a'], [1, '#6e430a']]);
    g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,20,0,.75)'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = rg(g, -10, -14, 4, 0, 0, 40 - rim, [[0, c1], [1, c2]]); g.beginPath(); g.arc(0, 0, 40 - rim, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.6; g.stroke();
    g.save(); g.beginPath(); g.arc(0, 0, 39 - rim, 0, TAU); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.4;
    [[-6, 22, 30, 7], [8, 30, 22, 5], [-14, -24, 20, 5]].forEach(e => { g.beginPath(); g.ellipse(e[0], e[1], e[2], e[3], 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); });
    g.fillStyle = 'rgba(255,255,255,.22)'; [[-22, 6, 2.2], [-26, -2, 1.3], [24, -18, 1.8], [20, -26, 1.1]].forEach(b => { g.beginPath(); g.arc(b[0], b[1], b[2], 0, TAU); g.fill(); });
    g.restore();
  }
  const steel = (g, x0, x1) => lg(g, x0, 0, x1, 0, [[0, '#f6fcff'], [.45, '#a9bfce'], [1, '#4a6074']]);
  function treble(g, x, y, s) { // kolmihaarakoukku
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
    const draw = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 8); g.stroke();
      [-1, 1].forEach(d => { g.beginPath(); g.moveTo(0, 7); g.bezierCurveTo(0, 15, d * 8, 15, d * 7.5, 7); g.stroke(); });
      g.beginPath(); g.moveTo(0, 7); g.lineTo(0, 13); g.stroke(); };
    draw(3.4, '#0d1b26'); draw(1.7, '#c3d3de');
    g.strokeStyle = '#0d1b26'; g.lineWidth = 1.3; g.beginPath(); g.arc(0, -2, 2.2, 0, TAU); g.stroke();
    g.restore();
  }
  function ribbon(g, text, y, cols, txtCols) {
    g.save(); g.translate(0, y); g.rotate(-.07);
    g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, -43, -9.5, 86, 24, 5); g.fill();
    g.fillStyle = lg(g, 0, -12, 0, 12, [[0, cols[0]], [1, cols[1]]]); rr(g, -44, -12, 88, 24, 5); g.fill();
    g.strokeStyle = '#ffe9a3'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = 'rgba(40,10,0,.7)'; g.lineWidth = .8; rr(g, -45, -13, 90, 26, 6); g.stroke();
    g.font = '19px ' + DISPLAY_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 4; g.strokeStyle = 'rgba(40,12,0,.9)'; g.strokeText(text, 0, 1.2);
    g.fillStyle = lg(g, 0, -8, 0, 9, [[0, txtCols[0]], [1, txtCols[1]]]); g.fillText(text, 0, 1.2);
    g.restore();
  }

  const SYMBOL_DRAW = [
    // 0 Mato
    g => { const pts = []; bez([-33, 12], [-32, -30], [-5, -32], [-3, -4], 26, pts); bez([-3, -4], [-1, 22], [26, 26], [30, -4], 26, pts); bez([30, -4], [31, -14], [28, -23], [22, -27], 12, pts);
      g.lineCap = 'round'; g.lineJoin = 'round';
      poly(g, pts); g.lineWidth = 19; g.strokeStyle = '#3d0f1c'; g.stroke();
      poly(g, pts); g.lineWidth = 15.5; g.strokeStyle = lg(g, 0, -34, 0, 30, [[0, '#ffa4b2'], [.5, '#e9627a'], [1, '#a92c4c']]); g.stroke();
      poly(g, pts, 9, 17); g.lineWidth = 15.5; g.strokeStyle = lg(g, 0, -34, 0, 30, [[0, '#ffd3d8'], [1, '#f08fa0']]); g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round';
      g.strokeStyle = 'rgba(110,20,45,.42)'; g.lineWidth = 1.1;
      for (let i = 3; i < pts.length - 3; i += 3) { if (i >= 9 && i <= 17) continue; const dx = pts[i + 1][0] - pts[i - 1][0], dy = pts[i + 1][1] - pts[i - 1][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 6.4, ny = dx / l * 6.4; g.beginPath(); g.moveTo(pts[i][0] - nx, pts[i][1] - ny); g.lineTo(pts[i][0] + nx, pts[i][1] + ny); g.stroke(); }
      const hl = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l; if (ny > 0) { nx = -nx; ny = -ny; } return [p[0] + nx * 3.6, p[1] + ny * 3.6]; });
      poly(g, hl, 3, hl.length - 4); g.lineWidth = 3.2; g.strokeStyle = 'rgba(255,255,255,.45)'; g.stroke(); },
    // 1 Koukku
    g => { g.save(); g.rotate(.16); g.scale(1.32, 1.32); g.translate(6, 8); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(6, -36); g.bezierCurveTo(8, -46, -2, -50, -12, -62); g.stroke();
      const path = () => { g.beginPath(); g.moveTo(6, -29); g.lineTo(6, 8); g.arc(-8, 8, 14, 0, Math.PI, false); g.lineTo(-22, -7); };
      path(); g.lineWidth = 9.4; g.strokeStyle = '#0d1b26'; g.stroke();
      g.beginPath(); g.moveTo(-26, -6); g.lineTo(-22, -24); g.lineTo(-18, -6); g.closePath(); g.fillStyle = '#0d1b26'; g.fill(); g.lineWidth = 2.6; g.stroke();
      g.beginPath(); g.moveTo(-20, -13); g.lineTo(-11.5, -3); g.lineTo(-20, -4); g.closePath(); g.fill(); g.lineWidth = 2.6; g.stroke();
      g.beginPath(); g.arc(6, -34, 5, 0, TAU); g.lineWidth = 6.6; g.stroke();
      path(); g.lineWidth = 6; g.strokeStyle = steel(g, -24, 10); g.stroke();
      g.beginPath(); g.moveTo(-24.2, -7); g.lineTo(-22, -21); g.lineTo(-19.8, -7); g.closePath(); g.fillStyle = '#c9d8e3'; g.fill();
      g.beginPath(); g.moveTo(-19.6, -10.5); g.lineTo(-14, -4.4); g.lineTo(-19.6, -5.4); g.closePath(); g.fillStyle = '#9db4c4'; g.fill();
      g.beginPath(); g.arc(6, -34, 5, 0, TAU); g.lineWidth = 3.4; g.strokeStyle = '#c9d8e3'; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(4.6, -27); g.lineTo(4.6, 7); g.stroke();
      g.beginPath(); g.arc(-8, 8, 15.4, .5, 2.2); g.stroke();
      g.fillStyle = '#fff'; g.translate(-22, -23); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -7); g.lineTo(1.3, -1.3); g.lineTo(0, 0); g.lineTo(-1.3, -1.3); g.fill(); }
      g.restore(); },
    // 2 Koho
    g => { g.save(); g.rotate(.3); g.translate(0, 3);
      g.lineCap = 'round'; g.strokeStyle = '#1b1208'; g.lineWidth = 7.4; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -45); g.stroke(); g.lineWidth = 6.4; g.beginPath(); g.moveTo(0, 26); g.lineTo(0, 39); g.stroke();
      g.strokeStyle = '#ffd43a'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -45); g.stroke();
      g.strokeStyle = '#ff4a2e'; g.beginPath(); g.moveTo(0, -39); g.lineTo(0, -45); g.stroke();
      g.strokeStyle = '#5c6a72'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(0, 26); g.lineTo(0, 39); g.stroke();
      g.strokeStyle = '#1b1208'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 43, 3, 0, TAU); g.stroke();
      g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fillStyle = '#2a0906'; g.fill();
      g.save(); g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.clip();
      g.fillStyle = rg(g, -8, 10, 2, 0, 4, 30, [[0, '#ffffff'], [.6, '#dfe7ec'], [1, '#8698a4']]); g.fillRect(-30, -30, 60, 60);
      g.beginPath(); g.rect(-30, -30, 60, 30); g.ellipse(0, 0, 25, 6, 0, 0, Math.PI); g.fillStyle = rg(g, -9, -12, 2, 0, -4, 30, [[0, '#ff8f6e'], [.45, '#e8301c'], [1, '#7d0f06']]); g.fill();
      g.strokeStyle = 'rgba(60,8,4,.55)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, 25, 6, 0, 0, Math.PI); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(6, 16, 22, 12, 0, 0, TAU); g.fill();
      g.restore();
      g.save(); g.rotate(-.5); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-5, -14, 5, 9, 0, 0, TAU); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(-15, -5, 2, 0, TAU); g.fill();
      g.restore(); },
    // 3 Jigi
    g => { g.save(); g.rotate(-.36); g.translate(-2, 2); g.lineCap = 'round'; g.lineJoin = 'round';
      const hook = () => { g.beginPath(); g.moveTo(-2, -4); g.bezierCurveTo(-14, -26, 3, -33, 8, -19); };
      hook(); g.strokeStyle = '#0d1b26'; g.lineWidth = 5; g.stroke(); hook(); g.strokeStyle = '#c3d3de'; g.lineWidth = 2.6; g.stroke();
      g.fillStyle = '#0d1b26'; g.beginPath(); g.moveTo(5.5, -19.5); g.lineTo(9.6, -25); g.lineTo(10.6, -18.5); g.fill();
      // pyrstö
      g.strokeStyle = '#23400a'; g.lineWidth = 5.4; g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(-33, -1, -37, 4); g.stroke();
      g.strokeStyle = '#a7dc1c'; g.lineWidth = 3.2; g.stroke();
      g.save(); g.translate(-41, 8); g.rotate(.5); g.beginPath(); g.ellipse(0, 0, 6.5, 10, 0, 0, TAU); g.fillStyle = lg(g, -6, -8, 6, 8, [[0, '#f6ff8a'], [1, '#6ea80e']]); g.fill(); g.strokeStyle = '#23400a'; g.lineWidth = 1.6; g.stroke(); g.restore();
      // rihlattu runko
      for (let i = 8; i >= 0; i--) { const x = 15 - i * 5.1, ry = 11.5 - i * .85; g.beginPath(); g.ellipse(x, 0, 4.4, ry, 0, 0, TAU); g.fillStyle = lg(g, 0, -ry, 0, ry, [[0, '#fbffa0'], [.45, '#c4ee22'], [1, '#5a9208']]); g.fill(); g.strokeStyle = '#23400a'; g.lineWidth = 1.3; g.stroke(); }
      const r = mulberry32(31); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-24 + r() * 38, (r() - .5) * 9, .7, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-4, -5.5, 19, 2.2, .04, 0, TAU); g.fill();
      // lyijypää
      g.strokeStyle = '#0d1b26'; g.lineWidth = 1.6; g.beginPath(); g.arc(26, -15, 3.2, 0, TAU); g.stroke();
      g.beginPath(); g.arc(26, 0, 12.5, 0, TAU); g.fillStyle = rg(g, 22, -5, 1, 26, 0, 13, [[0, '#f4f8fa'], [.5, '#8d9aa3'], [1, '#353f47']]); g.fill(); g.strokeStyle = '#11181d'; g.lineWidth = 1.8; g.stroke();
      g.fillStyle = '#ffd43a'; g.beginPath(); g.arc(29, -2, 4.4, 0, TAU); g.fill(); g.strokeStyle = '#11181d'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(29.6, -2, 2.2, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(28, -3.4, 1, 0, TAU); g.fill();
      g.restore(); },
    // 4 Vaappu
    g => { g.save(); g.rotate(-.2); g.translate(-3, -6); g.lineJoin = 'round';
      treble(g, 2, 15, 1.15); treble(g, -37, 3, 1.15);
      g.beginPath(); g.moveTo(21, 6); g.lineTo(30, 2); g.lineTo(48, 17); g.lineTo(40, 21); g.closePath(); g.fillStyle = lg(g, 22, 4, 46, 20, [[0, 'rgba(150,215,255,.75)'], [1, 'rgba(235,250,255,.4)']]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = '#0d1b26'; g.lineWidth = 1.5; g.beginPath(); g.arc(35, -4, 3, 0, TAU); g.stroke();
      const body = () => { g.beginPath(); g.moveTo(33, -1); g.bezierCurveTo(26, -15, -8, -17, -37, -4); g.bezierCurveTo(-39, -2, -39, 2, -37, 3); g.bezierCurveTo(-14, 19, 20, 18, 33, -1); g.closePath(); };
      body(); g.fillStyle = lg(g, 0, -14, 0, 15, [[0, '#0f2f8f'], [.3, '#2e6fe0'], [.5, '#dff0ff'], [.7, '#ffd9a0'], [1, '#ff7a12']]); g.fill();
      g.save(); body(); g.clip();
      g.strokeStyle = 'rgba(10,30,90,.22)'; g.lineWidth = .6; for (let x = -40; x < 22; x += 3.4) for (let y = -6; y < 8; y += 3) { g.beginPath(); g.arc(x + ((y / 3) & 1 ? 1.7 : 0), y, 1.9, -1.1, 1.1); g.stroke(); }
      g.fillStyle = 'rgba(8,20,70,.55)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(10 - i * 8.4, -9, 2.4, 5.5, .3, 0, TAU); g.fill(); }
      g.strokeStyle = '#e02a1a'; g.lineWidth = 2.2; g.beginPath(); g.arc(8, 0, 12, -.7, .8); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-4, -9.5, 26, 2.2, -.06, 0, TAU); g.fill();
      g.restore(); body(); g.strokeStyle = '#08142e'; g.lineWidth = 1.9; g.stroke();
      g.fillStyle = '#08142e'; g.beginPath(); g.arc(21, -3, 5.6, 0, TAU); g.fill(); g.fillStyle = '#fff36a'; g.beginPath(); g.arc(21, -3, 4.6, 0, TAU); g.fill();
      g.fillStyle = '#050505'; g.beginPath(); g.arc(21.6, -3, 2.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(19.8, -4.6, 1.1, 0, TAU); g.fill();
      g.restore(); },
    // 5–8 kalat mitaleissa
    g => { medal(g, '#3fd0a6', '#0b4a44', 4); g.save(); g.rotate(-.24); g.scale(.96, .96); drawFish(g, 'ahven'); g.restore(); },
    g => { medal(g, '#62a8f2', '#152e63', 4.5); g.save(); g.rotate(-.22); g.scale(.98, .98); g.translate(0, 1); drawFish(g, 'kuha'); g.restore(); },
    g => { medal(g, '#ffa25a', '#7d2414', 5); g.save(); g.rotate(-.22); g.scale(1, 1); g.translate(0, 1); drawFish(g, 'hauki'); g.restore(); },
    g => { medal(g, '#d07cf0', '#3d1560', 6); g.save(); g.rotate(-.24); g.scale(.98, .98); drawFish(g, 'taimen'); g.restore();
      g.fillStyle = '#fff8cf'; [[-30, -30, 1], [31, 27, .8], [34, -22, .6]].forEach(s => { g.save(); g.translate(s[0], s[1]); g.scale(s[2], s[2]); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -8); g.lineTo(1.6, -1.6); g.lineTo(0, 0); g.lineTo(-1.6, -1.6); g.fill(); } g.restore(); }); },
    // 9 Wild: kultalippa
    g => { g.fillStyle = rg(g, 0, 0, 4, 0, 0, 48, [[0, 'rgba(255,224,110,.75)'], [.6, 'rgba(255,170,40,.25)'], [1, 'rgba(255,170,40,0)']]); g.beginPath(); g.arc(0, 0, 48, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,236,150,.3)'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .09) * 49, Math.sin(a - .09) * 49); g.lineTo(Math.cos(a + .09) * 49, Math.sin(a + .09) * 49); g.fill(); }
      g.save(); g.rotate(.26); g.translate(0, -7);
      treble(g, 0, 31, 1.2);
      g.strokeStyle = '#0d1b26'; g.lineWidth = 3.2; g.beginPath(); g.arc(0, -35, 4, 0, TAU); g.stroke(); g.strokeStyle = '#dfe9f0'; g.lineWidth = 1.5; g.stroke();
      const sp = () => { g.beginPath(); g.moveTo(0, -32); g.bezierCurveTo(9, -30, 19, -4, 18, 10); g.bezierCurveTo(17, 24, 8, 31, 0, 31); g.bezierCurveTo(-8, 31, -17, 24, -18, 10); g.bezierCurveTo(-19, -4, -9, -30, 0, -32); g.closePath(); };
      sp(); g.fillStyle = lg(g, -18, -28, 18, 30, [[0, '#fffbd6'], [.3, '#ffd83d'], [.62, '#eb9d10'], [1, '#7a4302']]); g.fill();
      g.save(); sp(); g.clip(); const r = mulberry32(8);
      for (let i = 0; i < 26; i++) { const x = (r() - .5) * 34, y = -28 + r() * 58, rad = 1.6 + r() * 2.2; g.fillStyle = 'rgba(120,60,0,.18)'; g.beginPath(); g.arc(x + .6, y + .6, rad, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,220,.3)'; g.beginPath(); g.arc(x - .4, y - .4, rad * .8, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-7, -6, 3.4, 20, .16, 0, TAU); g.fill();
      g.restore(); sp(); g.strokeStyle = '#4a2a02'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#e8301c'; g.beginPath(); g.arc(0, -24, 3, 0, TAU); g.fill(); g.strokeStyle = '#4a0a04'; g.lineWidth = 1; g.stroke();
      g.restore();
      ribbon(g, 'WILD', 14, ['#f0553a', '#96180e'], ['#fffdf0', '#ffd96a']); },
    // 10 Bonus: kela
    g => { g.fillStyle = rg(g, 0, -4, 6, 0, -4, 48, [[0, 'rgba(120,255,240,.7)'], [.6, 'rgba(40,200,210,.22)'], [1, 'rgba(40,200,210,0)']]); g.beginPath(); g.arc(0, -4, 48, 0, TAU); g.fill();
      g.save(); g.translate(0, -8);
      g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.fillStyle = lg(g, -20, -30, 20, 30, [[0, '#fff3b0'], [.4, '#f2c14e'], [1, '#7a4a08']]); g.fill(); g.strokeStyle = '#2a1802'; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.arc(0, 0, 28.5, 0, TAU); g.fillStyle = rg(g, -8, -10, 2, 0, 0, 29, [[0, '#6f858e'], [1, '#18242a']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.2; g.stroke();
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2, x = Math.cos(a) * 18.5, y = Math.sin(a) * 18.5; g.beginPath(); g.arc(x, y, 5.2, 0, TAU); g.fillStyle = '#081014'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.stroke(); g.save(); g.clip(); g.strokeStyle = '#d7f25a'; g.lineWidth = 1.1; for (let k = -6; k <= 6; k += 2.2) { g.beginPath(); g.moveTo(x - 6, y + k + 1.6); g.lineTo(x + 6, y + k - 1.6); g.stroke(); } g.restore(); }
      g.strokeStyle = '#11181d'; g.lineWidth = 8.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(22, -21); g.stroke();
      g.strokeStyle = lg(g, 0, 0, 22, -21, [[0, '#eef4f7'], [1, '#8696a0']]); g.lineWidth = 5.4; g.stroke();
      g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fillStyle = rg(g, -3, -3, 1, 0, 0, 9, [[0, '#fff8cf'], [.6, '#f2c14e'], [1, '#8a5608']]); g.fill(); g.strokeStyle = '#2a1802'; g.lineWidth = 1.3; g.stroke();
      g.beginPath(); g.arc(23, -22, 7.4, 0, TAU); g.fillStyle = rg(g, 21, -25, 1, 23, -22, 8, [[0, '#ff9a7a'], [.5, '#d8321c'], [1, '#6a0e06']]); g.fill(); g.strokeStyle = '#2a0604'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(20.6, -24.6, 1.8, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 30.8, -2.4, -1.2); g.stroke();
      g.restore();
      ribbon(g, 'BONUS', 27, ['#22b8a8', '#0a4f66'], ['#fffdf0', '#ffe07a']); }
  ];

  // Piirtää symbolin spriteksi (px × px) pehmeällä varjolla
  function symbolSprite(i, px) {
    const tmp = mk(px, px), t = tmp.getContext('2d');
    t.translate(px / 2, px / 2); t.scale(px / 108, px / 108); SYMBOL_DRAW[i](t);
    const c = mk(px, px), g = c.getContext('2d');
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = px * .06; g.shadowOffsetY = px * .035; g.drawImage(tmp, 0, 0);
    return c;
  }
  function blurSprite(src) { // pystysuuntainen liike-epäterävyys
    const c = mk(src.width, src.height), g = c.getContext('2d'), n = 9, d = src.height * .22;
    g.globalAlpha = 1.7 / n; for (let k = 0; k < n; k++) g.drawImage(src, 0, (k / (n - 1) - .5) * d);
    return c;
  }
  function fishSprite(key, w) { // iso kala saaliskorttiin
    const h = w * .62, c = mk(w, h), g = c.getContext('2d'); g.translate(w / 2, h / 2); g.scale(w / 112, w / 112); drawFish(g, key); return c;
  }

  /* ---------- Maisema ---------- */
  function spruceLine(g, w, base, hMin, hMax, gap, col, rnd) {
    g.fillStyle = col; g.beginPath(); g.moveTo(-5, base + 2);
    let x = -5;
    while (x < w + 10) { const th = hMin + rnd() * (hMax - hMin), hw = th * (.2 + rnd() * .06);
      g.lineTo(x - hw, base); const tiers = 4;
      for (let k = 0; k < tiers; k++) { const y0 = base - th * (k / tiers), y1 = base - th * ((k + 1) / tiers), wk = hw * (1 - k / tiers); g.lineTo(x - wk, y0 - (k ? 0 : 0)); g.lineTo(x - wk * .45, y1); }
      g.lineTo(x, base - th - 1);
      for (let k = tiers - 1; k >= 0; k--) { const y0 = base - th * (k / tiers), y1 = base - th * ((k + 1) / tiers), wk = hw * (1 - k / tiers); g.lineTo(x + wk * .45, y1); g.lineTo(x + wk, y0); }
      x += gap * (.55 + rnd() * .9); }
    g.lineTo(w + 5, base + 2); g.closePath(); g.fill();
  }
  // Staattinen kesäyön järvimaisema; hz = horisontin y
  function buildScene(w, h, hz, dpr) {
    const c = mk(w * dpr, h * dpr), g = c.getContext('2d'); g.scale(dpr, dpr);
    const rnd = mulberry32(2026), sunX = w * .7, sunY = hz - Math.max(14, hz * .1);
    g.fillStyle = lg(g, 0, 0, 0, hz, [[0, '#0d2140'], [.3, '#22416e'], [.55, '#5e5f90'], [.74, '#c9727a'], [.88, '#f7a35c'], [1, '#ffd98c']]); g.fillRect(0, 0, w, hz + 1);
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 26; i++) { g.globalAlpha = .15 + rnd() * .4; g.beginPath(); g.arc(rnd() * w, rnd() * hz * .34, .5 + rnd() * .6, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = rg(g, sunX, sunY, 2, sunX, sunY, Math.max(w, hz) * .7, [[0, 'rgba(255,236,170,.95)'], [.12, 'rgba(255,196,110,.55)'], [.4, 'rgba(255,140,90,.18)'], [1, 'rgba(255,140,90,0)']]); g.fillRect(0, 0, w, hz + 1);
    const sr = Math.max(13, w * .042); g.fillStyle = rg(g, sunX, sunY, 1, sunX, sunY, sr, [[0, '#fffdf0'], [.7, '#fff0b8'], [1, '#ffd98a']]); g.beginPath(); g.arc(sunX, sunY, sr, 0, TAU); g.fill();
    // pilvet
    for (let i = 0; i < 9; i++) { const cx = rnd() * w, cy = hz * (.28 + rnd() * .5), cw = w * (.18 + rnd() * .32), ch = 3 + rnd() * 6;
      for (let k = 0; k < 5; k++) { const ox = cx + (rnd() - .5) * cw * .7, oy = cy + (rnd() - .5) * ch, rw = cw * (.3 + rnd() * .3);
        g.save(); g.translate(ox, oy); g.scale(1, ch / rw * 1.2); g.fillStyle = rg(g, 0, 0, 0, 0, 0, rw, [[0, cy > hz * .55 ? 'rgba(255,190,150,.5)' : 'rgba(190,160,200,.34)'], [1, 'rgba(255,190,150,0)']]); g.beginPath(); g.arc(0, 0, rw, 0, TAU); g.fill(); g.restore(); } }
    // kaukaiset vaarat ja metsänrajat
    g.fillStyle = '#6f6a94'; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= w; x += 6) g.lineTo(x, hz - 9 - Math.sin(x * .011 + 1) * 5 - Math.sin(x * .027) * 3); g.lineTo(w, hz); g.fill();
    spruceLine(g, w, hz, 6, 12, 5, '#3d4767', rnd);
    g.fillStyle = 'rgba(255,200,140,.16)'; g.fillRect(0, hz - 14, w, 14);
    // niemi vasemmalla, saari oikealla
    const tree = mk(w, 70), tg = tree.getContext('2d');
    tg.save(); tg.beginPath(); tg.moveTo(0, 70); tg.lineTo(0, 0); tg.lineTo(w * .46, 0); tg.lineTo(w * .46, 70); tg.rect(w * .8, 0, w * .2, 70); tg.clip(); spruceLine(tg, w, 68, 14, 30, 8, '#0f1d26', rnd); tg.restore();
    g.drawImage(tree, 0, hz - 68 + 2);
    // vesi
    g.fillStyle = lg(g, 0, hz, 0, h, [[0, '#f2c184'], [.07, '#d98f6a'], [.2, '#7a6f95'], [.45, '#27506e'], [.75, '#123a52'], [1, '#0a2636']]); g.fillRect(0, hz, w, h - hz);
    // puiden peilikuva
    g.save(); g.globalAlpha = .5; g.translate(0, hz + 66 * 1.25); g.scale(1, -1.25); g.drawImage(tree, 0, 0); g.restore();
    g.save(); g.globalAlpha = .28; g.translate(0, hz * 2); g.scale(1, -1); g.fillStyle = '#3d4767'; spruceLine(g, w, hz, 6, 12, 5, '#3d4767', mulberry32(9)); g.restore();
    // auringon silta
    for (let i = 0; i < 46; i++) { const p = i / 46, y = hz + 2 + p * p * (h - hz) * .9 + rnd() * 3, ww = (6 + p * 46) * (.5 + rnd()), a = (1 - p) * .55 + .05;
      g.fillStyle = `rgba(255,${226 - p * 40 | 0},${160 - p * 30 | 0},${a})`; g.beginPath(); g.ellipse(sunX + (rnd() - .5) * (8 + p * 40), y, ww, .8 + p * 1.8, 0, 0, TAU); g.fill(); }
    // väreet
    for (let i = 0; i < 150; i++) { const p = rnd(), y = hz + 3 + p * p * (h - hz), x = rnd() * w, ww = 8 + p * 50 * rnd(); g.strokeStyle = rnd() < .5 ? `rgba(255,235,210,${.05 + rnd() * .09})` : `rgba(6,22,34,${.08 + rnd() * .14})`; g.lineWidth = .6 + p * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ww, y); g.stroke(); }
    // usva
    g.fillStyle = lg(g, 0, hz - 12, 0, hz + 16, [[0, 'rgba(255,236,214,0)'], [.45, 'rgba(255,236,214,.26)'], [1, 'rgba(255,236,214,0)']]); g.fillRect(0, hz - 12, w, 28);
    return { canvas: c, sunX, sunY, hz, w, h };
  }
  // Liikkuvat osat: kimallus ja linnut
  function animateScene(g, S, t) {
    const { sunX, hz, h, w } = S, r = mulberry32(77);
    for (let i = 0; i < 26; i++) { const p = r(), y = hz + 4 + p * p * (h - hz) * .85, ph = r() * TAU, sp = 1.5 + r() * 2.4, a = Math.max(0, Math.sin(t * sp + ph)), x = sunX + (r() - .5) * (14 + p * 90);
      if (a < .05) continue; g.fillStyle = `rgba(255,244,200,${a * (.75 - p * .4)})`; g.beginPath(); g.ellipse(x, y, (3 + p * 16) * a, .7 + p * 1.3, 0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(20,24,40,.7)'; g.lineWidth = 1.1; g.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const bx = ((t * (5 + i * 2) + i * 140) % (w + 60)) - 30, by = hz * (.36 + i * .1) + Math.sin(t * .6 + i) * 4, fl = Math.sin(t * 5 + i * 2) * 2.4, s = 1 - i * .25;
      g.beginPath(); g.moveTo(bx - 6 * s, by - fl); g.quadraticCurveTo(bx - 3 * s, by - 2.4 * s, bx, by); g.quadraticCurveTo(bx + 3 * s, by - 2.4 * s, bx + 6 * s, by - fl); g.stroke(); }
  }
  // Kaislat (bonuskentän etuala)
  function reeds(g, x0, x1, base, n, t, seed) {
    const r = mulberry32(seed); g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), hh = 60 + r() * 110, sway = Math.sin(t * (.7 + r() * .5) + r() * 6) * (4 + r() * 5), lean = (r() - .5) * 24, tx = x + lean + sway, ty = base - hh;
      g.strokeStyle = r() < .5 ? '#0e2a1c' : '#173c22'; g.lineWidth = 1.6 + r() * 1.6; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + lean * .3, base - hh * .55, tx, ty); g.stroke();
      if (r() < .4) { g.strokeStyle = '#3a2412'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(tx - (tx - x) * .04, ty + 5); g.lineTo(tx - (tx - x) * .14, ty + 20); g.stroke(); } }
  }
  // Puupinta (kehys ja laituri)
  function wood(g, x, y, w, h, seed, dark) {
    const r = mulberry32(seed);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = lg(g, 0, y, 0, y + h, dark ? [[0, '#5a3820'], [.5, '#43281a'], [1, '#2c190f']] : [[0, '#8a5a30'], [.5, '#6b4226'], [1, '#4a2c18']]); g.fillRect(x, y, w, h);
    for (let i = 0; i < Math.max(8, h * w / 900); i++) { const yy = y + r() * h, xx = x + r() * w, len = 20 + r() * 90; g.strokeStyle = r() < .5 ? 'rgba(30,14,4,.3)' : 'rgba(255,214,160,.12)'; g.lineWidth = .6 + r(); g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + len * .3, yy + (r() - .5) * 3, xx + len * .6, yy + (r() - .5) * 3, xx + len, yy + (r() - .5) * 2); g.stroke(); }
    g.restore();
  }
  return { TAU, DISPLAY_FONT, lg, rg, mk, rr, drawFish, symbolSprite, blurSprite, fishSprite, buildScene, animateScene, reeds, wood, SYMBOL_DRAW, steel };
})();
