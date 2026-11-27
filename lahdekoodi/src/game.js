/* ===== Kelapeli ===== */
const $ = id => document.getElementById(id);
const fmt = x => (Math.round(x * 100) / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const fmtKg = x => x.toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kg';
const r2 = x => Math.round(x * 100) / 100;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* Hiukkaset: kolikot ja pisarat koko ruudun päällä */
const Fx = (() => {
  const c = $('fx'), g = c.getContext('2d'); let P = [], run = false, last = 0, w = 0, h = 0, d = 1, rainT = null;
  function size() { const r = $('app').getBoundingClientRect(); d = Math.min(window.devicePixelRatio || 1, 2); w = r.width; h = r.height; c.width = w * d; c.height = h * d; }
  function add(type, n, x, y) {
    for (let i = 0; i < n; i++) {
      if (type === 'coin') P.push({ type, x: Math.random() * w, y: -20 - Math.random() * 80, vx: (Math.random() - .5) * 120, vy: 180 + Math.random() * 320, r: 7 + Math.random() * 7, rot: Math.random() * 6, vr: 5 + Math.random() * 9, life: 4 });
      else { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, s = 180 + Math.random() * 420; P.push({ type, x: x == null ? w / 2 : x, y: y == null ? h * .55 : y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 1.5 + Math.random() * 3.5, life: 1.4 + Math.random() * .6 }); }
    }
    if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); }
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    P = P.filter(p => { p.life -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0 && p.y < h + 30; });
    for (const p of P) {
      if (p.type === 'coin') { p.rot += p.vr * dt; const sx = Math.abs(Math.cos(p.rot)) * .9 + .1;
        g.fillStyle = '#8a5608'; g.beginPath(); g.ellipse(p.x, p.y + 1.5, p.r * sx, p.r, 0, 0, 7); g.fill();
        g.fillStyle = sx > .5 ? '#ffd95a' : '#f2b02e'; g.beginPath(); g.ellipse(p.x, p.y, p.r * sx, p.r, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(p.x - p.r * sx * .3, p.y - p.r * .3, p.r * sx * .28, p.r * .28, 0, 0, 7); g.fill();
      } else { g.fillStyle = `rgba(214,240,255,${Math.min(.9, p.life)})`; g.beginPath(); g.ellipse(p.x, p.y, p.r * .8, p.r * 1.25, Math.atan2(p.vx, -p.vy), 0, 7); g.fill(); }
    }
    if (P.length) requestAnimationFrame(loop); else { run = false; g.clearRect(0, 0, w, h); }
  }
  return { size, add, rain(on) { clearInterval(rainT); rainT = null; if (on) rainT = setInterval(() => add('coin', 5), 70); } };
})();

const Game = (() => {
  const TEST = /*__TEST__*/false; // testiversiossa bonuksen voi ostaa; tavallisessa siihen pääsee vain kolmella bonuskelalla
  const BETS = [0.2, 0.4, 1, 2, 4, 10, 20, 50, 100], BUY_MULT = 25, KEY = TEST ? 'iltatarppi.testi.v1' : 'iltatarppi.v1', OPTS = { jp: null };
  const V = 25, LAND = 500, LAND_N = 3, SLOW = 3200, SLOW_N = V * 3.2 / 3, FP = 11, GAP = 3;
  const G = { balance: 1000, betIdx: 3, top: [], records: {}, stats: { spins: 0, best: 0, bonuses: 0 }, phase: 'idle', auto: 0, res: null, grid: null, view: null, count: null, bet: 2, slam: false };
  const cv = $('reels'), ctx = cv.getContext('2d'), bg = $('bg'), bgx = bg.getContext('2d');
  let dpr = 1, R = null, sprites = [], blurs = [], spPx = 0, back = null, front = null, scene = null, bgD = 1, dirty = true, last = 0, bgLast = 0, bonusOpen = false;
  const reels = STRIPS.map(s => ({ strip: s, L: s.length, pos: Math.floor(Math.random() * s.length), state: 'idle', vel: 0, stopAt: 0, startAt: 0, target: 0, from: 0, t0: 0, antic: false, flash: 0 }));

  /* ---- tallennus ---- */
  function load(seed) {
    let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    s = Object.assign(s, seed || {});
    if (typeof s.balance === 'number' && isFinite(s.balance)) G.balance = s.balance;
    if (Number.isInteger(s.betIdx) && BETS[s.betIdx]) G.betIdx = s.betIdx;
    if (s.records) G.records = s.records; if (Array.isArray(s.top)) G.top = s.top.filter(e => e && typeof e.w === 'number').slice(0, 10); if (s.stats) Object.assign(G.stats, s.stats);
    if (s.muted) Sfx.setMuted(true);
  }
  const snap = () => ({ balance: G.balance, betIdx: G.betIdx, muted: Sfx.muted, records: G.records, stats: G.stats, top: G.top });
  // Kymmenen suurinta voittoa: summa, panos, aika ja symbolit (kelavoitto) tai kalat (bonus)
  function addTop(e) { e.t = Date.now(); G.top.push(e); G.top.sort((a, b) => b.w - a.w || b.t - a.t); G.top = G.top.slice(0, 10); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch (e) {} }

  /* ---- asettelu ja valmiiksi piirretyt kerrokset ---- */
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const app = $('app').getBoundingClientRect(), wrap = $('reelWrap').getBoundingClientRect();
    const jp = $('jp'), jpH = jp.offsetHeight ? jp.offsetHeight + 6 : 0;
    let cw = (wrap.width - 2 * FP - 4 * GAP) / 5, ch = Math.min(cw * 1.2, (wrap.height - jpH - 2 * FP) / 3);
    if (ch < cw * .86) cw = ch / .86;
    cw = Math.max(30, cw); ch = Math.max(26, ch);
    R = { cw, ch, W: 5 * cw + 4 * GAP + 2 * FP, H: 3 * ch + 2 * FP, sp: Math.min(cw * 1.08, ch * 1.04) };
    cv.style.width = R.W + 'px'; cv.style.height = R.H + 'px'; cv.width = Math.round(R.W * dpr); cv.height = Math.round(R.H * dpr);
    buildSprites(false); buildLayers();
    bgD = Math.min(dpr, 2); bg.width = Math.round(app.width * bgD); bg.height = Math.round(app.height * bgD);
    const top = (jpH ? jp : cv).getBoundingClientRect().top - app.top;
    scene = Art.buildScene(app.width, app.height, Math.max(56, top - 12), bgD);
    Fx.size(); dirty = true; bgLast = 0;
  }
  function buildSprites(force) {
    const px = Math.round(R.sp * dpr); if (!force && px === spPx) return; spPx = px;
    sprites = []; blurs = []; for (let i = 0; i < N_SYM; i++) { sprites[i] = Art.symbolSprite(i, px); blurs[i] = Art.blurSprite(sprites[i]); }
  }
  function buildLayers() {
    const { W, H, cw, ch } = R, { lg, rr, rg } = Art;
    back = Art.mk(W * dpr, H * dpr); let g = back.getContext('2d'); g.scale(dpr, dpr);
    g.fillStyle = '#03131a'; rr(g, 0, 0, W, H, 14); g.fill();
    for (let r = 0; r < REELS; r++) { const x = FP + r * (cw + GAP);
      g.fillStyle = lg(g, 0, FP, 0, H - FP, [[0, '#0b3945'], [.5, '#12525f'], [1, '#092f3b']]); g.fillRect(x, FP, cw, H - 2 * FP);
      g.fillStyle = lg(g, x, 0, x + cw, 0, [[0, 'rgba(0,0,0,.32)'], [.2, 'rgba(0,0,0,0)'], [.8, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.32)']]); g.fillRect(x, FP, cw, H - 2 * FP);
      g.strokeStyle = 'rgba(255,244,220,.05)'; g.lineWidth = 1; for (let k = 1; k < ROWS; k++) { g.beginPath(); g.moveTo(x + 6, FP + k * ch); g.lineTo(x + cw - 6, FP + k * ch); g.stroke(); } }
    front = Art.mk(W * dpr, H * dpr); g = front.getContext('2d'); g.scale(dpr, dpr);
    g.fillStyle = lg(g, 0, FP, 0, FP + ch * .45, [[0, 'rgba(2,10,14,.78)'], [1, 'rgba(2,10,14,0)']]); g.fillRect(FP, FP, W - 2 * FP, ch * .45);
    g.fillStyle = lg(g, 0, H - FP - ch * .45, 0, H - FP, [[0, 'rgba(2,10,14,0)'], [1, 'rgba(2,10,14,.78)']]); g.fillRect(FP, H - FP - ch * .45, W - 2 * FP, ch * .45);
    for (let r = 1; r < REELS; r++) { const x = FP + r * (cw + GAP) - GAP; g.fillStyle = '#04161c'; g.fillRect(x, FP, GAP, H - 2 * FP); g.fillStyle = 'rgba(242,193,78,.5)'; g.fillRect(x + GAP / 2 - .5, FP, 1, H - 2 * FP); }
    g.save(); rr(g, 0, 0, W, H, 14); g.rect(FP, FP, W - 2 * FP, H - 2 * FP); g.clip('evenodd');
    Art.wood(g, 0, 0, W, H, 5, false);
    g.fillStyle = lg(g, 0, 0, 0, H, [[0, 'rgba(255,220,170,.22)'], [.08, 'rgba(255,220,170,0)'], [.9, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.4)']]); g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = lg(g, 0, 0, W, H, [[0, '#fff3b0'], [.5, '#d99a1e'], [1, '#8a5608']]); g.lineWidth = 2.2; g.strokeRect(FP - 1.1, FP - 1.1, W - 2 * FP + 2.2, H - 2 * FP + 2.2);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.strokeRect(FP + .5, FP + .5, W - 2 * FP - 1, H - 2 * FP - 1);
    g.strokeStyle = '#1e0f05'; g.lineWidth = 1.5; rr(g, .75, .75, W - 1.5, H - 1.5, 13.5); g.stroke();
    [[FP / 2, FP / 2], [W - FP / 2, FP / 2], [FP / 2, H - FP / 2], [W - FP / 2, H - FP / 2], [W / 2, FP / 2], [W / 2, H - FP / 2]].forEach(p => { g.fillStyle = rg(g, p[0] - 1, p[1] - 1, .3, p[0], p[1], 3, [[0, '#fff3b0'], [1, '#9a6a12']]); g.beginPath(); g.arc(p[0], p[1], 2.8, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,14,2,.8)'; g.lineWidth = .8; g.stroke(); });
  }

  /* ---- piirto ---- */
  const cellX = r => FP + r * (R.cw + GAP) + R.cw / 2, cellY = y => FP + (y + .5) * R.ch;
  const LINE_COLS = ['#ffd95a', '#7af2e0', '#ff8a5c', '#b9f25a', '#ffa3d1', '#8ab8ff'];
  function winCells(view, idx) { const set = new Set(); (idx < 0 ? view.wins : [view.wins[idx]]).forEach(w => { for (let r = 0; r < w.count; r++) set.add(r * 3 + LINES[w.line][r]); }); return set; }
  function linePath(g, l) { g.beginPath(); g.moveTo(FP + 2, cellY(LINES[l][0])); for (let r = 0; r < REELS; r++) g.lineTo(cellX(r), cellY(LINES[l][r])); g.lineTo(R.W - FP - 2, cellY(LINES[l][4])); }
  function draw(now) {
    const { W, H, cw, ch, sp } = R;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.drawImage(back, 0, 0, W, H);
    let hi = null, idx = -1; const v = G.view;
    if (v && v.wins.length) { const el = now - v.t0; idx = v.wins.length > 1 && el > 1500 ? Math.floor((el - 1500) / 1050) % v.wins.length : (v.wins.length === 1 ? 0 : -1); hi = winCells(v, idx);
      if (idx !== v.idx) { v.idx = idx; describe(idx); } }
    const pulse = 1 + .07 * Math.sin(now / 130);
    ctx.save(); ctx.beginPath(); ctx.rect(FP, FP, W - 2 * FP, H - 2 * FP); ctx.clip();
    for (let r = 0; r < REELS; r++) { const Rl = reels[r], base = Math.floor(Rl.pos), frac = Rl.pos - base, blur = (Rl.state === 'spin' && Rl.vel > 10) || (Rl.state === 'land' && (Rl.slow ? Rl.speed > 11 : now - Rl.t0 < 110));
      if (Rl.antic && Rl.state !== 'idle') { ctx.fillStyle = `rgba(90,240,225,${.13 + .1 * Math.sin(now / (Rl.slow ? 110 : 70))})`; ctx.fillRect(FP + r * (cw + GAP), FP, cw, H - 2 * FP); }
      for (let k = -1; k <= 3; k++) { const s = Rl.strip[(((base + k) % Rl.L) + Rl.L) % Rl.L], cy = FP + (k - frac + .5) * ch, cx = cellX(r);
        let sc = 1; const cell = r * 3 + k, still = Rl.state === 'idle' && k >= 0 && k < 3;
        if (still && hi && hi.has(cell)) sc = pulse; if (still && v && v.bonus && s === SYM.BONUS) sc = 1 + .12 * Math.abs(Math.sin(now / 160));
        if (still && Rl.flash && s === SYM.BONUS) sc = 1 + .22 * Math.max(0, 1 - (now - Rl.flash) / 420);
        const d = sp * sc; ctx.drawImage(blur ? blurs[s] : sprites[s], cx - d / 2, cy - d / 2, d, d); } }
    if (hi || (v && v.bonus)) { // himmennä muut, kehystä voittavat
      for (let r = 0; r < REELS; r++) for (let y = 0; y < 3; y++) { const x0 = FP + r * (cw + GAP), y0 = FP + y * ch, s = G.grid[r][y], on = (hi && hi.has(r * 3 + y)) || (v.bonus && s === SYM.BONUS);
        if (!on) { ctx.fillStyle = 'rgba(3,14,20,.56)'; ctx.fillRect(x0, y0, cw, ch); } }
    }
    ctx.restore();
    ctx.drawImage(front, 0, 0, W, H);
    if (hi || (v && v.bonus)) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (hi) { const list = idx < 0 ? v.wins : [v.wins[idx]];
        list.forEach((w, i) => { const col = LINE_COLS[w.line % LINE_COLS.length]; linePath(ctx, w.line); ctx.strokeStyle = 'rgba(4,14,20,.75)'; ctx.lineWidth = idx < 0 ? 4.5 : 6.5; ctx.stroke();
          ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.strokeStyle = col; ctx.lineWidth = idx < 0 ? 2.2 : 3.4; ctx.globalAlpha = idx < 0 ? .75 : .95; ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }); }
      for (let r = 0; r < REELS; r++) for (let y = 0; y < 3; y++) { const s = G.grid[r][y], isB = v.bonus && s === SYM.BONUS, on = (hi && hi.has(r * 3 + y)) || isB; if (!on) continue;
        const x0 = FP + r * (cw + GAP) + 2, y0 = FP + y * ch + 2, col = isB ? '#6af7e6' : '#ffd95a';
        ctx.shadowColor = col; ctx.shadowBlur = 12 + 6 * Math.sin(now / 130); ctx.strokeStyle = col; ctx.lineWidth = 2.6; Art.rr(ctx, x0, y0, cw - 4, ch - 4, 8); ctx.stroke(); ctx.shadowBlur = 0;
        const d = sp * (isB ? 1 + .12 * Math.abs(Math.sin(now / 160)) : pulse); ctx.drawImage(sprites[s], cellX(r) - d / 2, cellY(y) - d / 2, d, d); }
      ctx.restore();
    }
  }
  function describe(idx) {
    const v = G.view; if (!v || !v.wins.length) return;
    if (idx < 0) ticker(`${v.wins.length} voittolinjaa · yhteensä <b>${fmt(v.total)}</b>`);
    else { const w = v.wins[idx]; ticker(`Linja ${w.line + 1} · ${w.count} × ${SYM_NAMES[w.sym]} · <b>${fmt(w.pay * G.bet / N_LINES)}</b>`); }
  }
  const ticker = html => { $('ticker').innerHTML = html; };

  /* ---- mittarit ---- */
  function hud() {
    const pending = G.count ? G.count.to - G.count.cur : 0;
    $('saldo').textContent = fmt(G.balance - pending); $('panos').textContent = fmt(BETS[G.betIdx]);
    if (TEST) $('buyPrice').textContent = fmt(BETS[G.betIdx] * BUY_MULT);
    $('jpVal').textContent = fmt(BETS[G.betIdx] * JACKPOT_MULT); $('miniVal').textContent = fmt(BETS[G.betIdx] * MINI_MULT);
    $('voitto').textContent = fmt(G.count ? G.count.cur : (G.lastWin || 0));
    const idle = G.phase === 'idle';
    $('btnMinus').disabled = !idle || G.betIdx === 0 || G.auto > 0; $('btnPlus').disabled = !idle || G.betIdx === BETS.length - 1 || G.auto > 0;
    $('btnBuy').disabled = !idle || G.auto > 0 || (!TEST && G.betIdx === BETS.length - 1);
    $('btnAuto').classList.toggle('on', G.auto > 0); $('autoN').textContent = G.auto > 0 ? `Seis · ${G.auto}` : '25 kierrosta';
    $('btnSpin').classList.toggle('spinning', G.phase === 'spin');
  }
  function startCount(to, x) { G.lastWin = to; G.count = { to, cur: 0, t0: performance.now(), dur: Math.min(2600, 450 + x * 150), tick: 0, x }; $('winBox').classList.add('hot'); }
  function endCount() { if (!G.count) return; G.count = null; $('winBox').classList.remove('hot'); hud(); }
  function tickCount(now) {
    const c = G.count; if (!c) return; const p = Math.min(1, (now - c.t0) / c.dur); c.cur = r2(c.to * (1 - Math.pow(1 - p, 2)));
    if (now - c.tick > 60 && p < 1) { c.tick = now; Sfx.coin(); }
    if (p >= 1) { c.cur = c.to; if (c.x >= 2) Sfx.countEnd(); endCount(); } else hud();
  }

  /* ---- pyöritys ---- */
  function spin() {
    Sfx.init();
    if (G.phase === 'spin') { slam(); return; }
    if (G.phase !== 'idle') return;
    const bet = BETS[G.betIdx];
    if (G.balance < bet - 1e-9) { G.auto = 0; noMoney(); return; }
    endCount(); G.balance = r2(G.balance - bet); G.bet = bet; G.stats.spins++; G.lastWin = 0; G.view = null; G.phase = 'spin'; G.slam = false;
    if (G.auto > 0) G.auto--;
    const stops = spinStops(Math.random); G.grid = gridFromStops(stops); G.res = evalGrid(G.grid);
    // Kelat pysähtyvät rauhassa yksi kerrallaan. Kun kaksi bonuskelaa on jo näkyvissä, seuraavat kelat hidastuvat pitkään.
    const now = performance.now(); let t = now + 1050, sc = 0;
    reels.forEach((Rl, i) => { Rl.state = 'spin'; Rl.vel = 0; Rl.flash = 0; Rl.slow = false; Rl.speed = 0; Rl.startAt = now + i * 55; Rl.target = stops[i]; Rl.antic = sc === 2 && i > 1;
      if (Rl.antic && i === 4) { t += 450; Rl.stopAt = t; t += SLOW + 250; } else if (Rl.antic) { t += 1100; Rl.stopAt = t; t += 430; } else { Rl.stopAt = t; t += 430; }
      sc += G.grid[i].filter(s => s === SYM.BONUS).length; });
    Sfx.spinStart(); ticker('Kelat pyörivät…'); hud(); buzz(8);
  }
  function slam() { if (G.slam) return; G.slam = true; Sfx.stopAnticipate(); const now = performance.now(); reels.forEach((Rl, i) => {
    if (Rl.state === 'spin') { Rl.stopAt = Math.min(Rl.stopAt, now + i * 45); Rl.startAt = Math.min(Rl.startAt, now); Rl.antic = false; }
    else if (Rl.state === 'land' && Rl.slow && Rl.pos - Rl.target > LAND_N) { Rl.slow = false; Rl.antic = false; Rl.from = Rl.target + LAND_N; Rl.pos = Rl.from; Rl.t0 = now; } }); }
  const backOut = p => { const s = 1.2, q = p - 1; return 1 + (s + 1) * q * q * q + s * q * q; };
  function update(now, dt) {
    let active = false;
    reels.forEach((Rl, i) => {
      if (Rl.state === 'spin') { active = true;
        if (now >= Rl.startAt) { Rl.vel = Math.min(V, Rl.vel + V * dt / .16); Rl.pos -= Rl.vel * dt; if (Rl.pos < 0) Rl.pos += Rl.L; }
        const prev = i === 0 ? 'idle' : reels[i - 1].state;
        if (now >= Rl.stopAt && (Rl.antic ? prev === 'idle' : prev !== 'spin')) { Rl.state = 'land'; Rl.t0 = now; Rl.slow = Rl.antic && i === 4; Rl.from = Rl.target + (Rl.slow ? SLOW_N : LAND_N); Rl.pos = Rl.from; Rl.cell = Math.floor(Rl.pos); Rl.speed = V; }
      } else if (Rl.state === 'land') { active = true; const p = Math.min(1, (now - Rl.t0) / (Rl.slow ? SLOW : LAND)), np = Rl.from + (Rl.target - Rl.from) * (Rl.slow ? 1 - Math.pow(1 - p, 3) : backOut(p));
        if (dt > 0) Rl.speed = (Rl.pos - np) / dt; Rl.pos = np;
        if (Rl.slow) { const c = Math.floor(Rl.pos); if (c !== Rl.cell) { Rl.cell = c; if (Rl.speed < 9) { Sfx.tick(p); buzz(4); } } }
        if (p >= 1) { Rl.pos = Rl.target; Rl.state = 'idle'; Rl.vel = 0; reelStopped(i, now); } }
    });
    return active;
  }
  function reelStopped(i, now) {
    Sfx.reelStop(); buzz(6);
    let sc = 0; for (let r = 0; r <= i; r++) sc += G.grid[r].filter(s => s === SYM.BONUS).length;
    if (G.grid[i].includes(SYM.BONUS) && sc + (4 - i) >= 3) { Sfx.scatter(sc); reels[i].flash = now; }
    if (i < 4 && reels[i + 1].antic && reels[i + 1].state === 'spin') { Sfx.anticipate(Math.max(.3, (reels[i + 1].stopAt - now + (i === 3 ? SLOW : 0)) / 1000)); ticker('Kaksi bonuskelaa! Vielä yksi…'); }
    if (i === 4) stopped();
  }
  async function stopped() {
    Sfx.spinEnd(); G.phase = 'present'; hud();
    const res = G.res, bet = G.bet, win = r2(res.total * bet / N_LINES), x = win / bet, now = performance.now();
    if (win > 0) {
      G.balance = r2(G.balance + win); G.stats.best = Math.max(G.stats.best, win);
      const byPay = res.wins.slice().sort((a, b) => b.pay - a.pay);
      addTop({ w: win, b: bet, k: 'r', n: byPay.length, l: byPay.slice(0, 3).map(w => LINES[w.line].slice(0, w.count).map((row, r) => G.grid[r][row])) });
      G.view = { wins: res.wins.slice().sort((a, b) => b.pay - a.pay), total: win, t0: now, idx: -2 };
      Sfx.win(x >= 10 ? 3 : x >= 4 ? 2 : x >= 1 ? 1 : 0); startCount(win, x); if (x >= 4) buzz([20, 40, 20]);
      if (x >= 15) { await sleep(1000); await bigWin(win, x); }
    } else if (res.bonus < 3) ticker(res.bonus === 2 ? 'Yksi bonuskela jäi uupumaan!' : 'Ei tärppiä. Uusi heitto!');
    if (res.bonus >= 3) {
      const casts = CASTS_FOR[Math.min(5, res.bonus)];
      G.view = G.view || { wins: [], total: 0, t0: now, idx: -2 }; G.view.bonus = true; G.auto = 0;
      ticker(`<b>KALASTUSBONUS!</b> ${casts} heittoa`); Sfx.bonusStart(); Fx.add('drop', 70); buzz([30, 50, 30, 50, 60]);
      await sleep(2000); await playBonus(casts, bet);
    }
    save(); G.phase = 'idle'; hud();
    if (G.auto > 0) { await sleep(win > 0 ? 1500 : 350); if (G.auto > 0 && G.phase === 'idle') spin(); }
  }
  async function playBonus(casts, bet) {
    endCount(); G.stats.bonuses++; bonusOpen = true;
    const r = await Bonus.play(casts, bet, G.records, OPTS);
    bonusOpen = false; G.view = null; dirty = true; layout();
    if (r.total > 0) { const x = r.total / bet; G.balance = r2(G.balance + r.total); G.stats.best = Math.max(G.stats.best, r.total); addTop({ w: r.total, b: bet, k: 'b', c: r.catches.map(c => [c.key, c.weight, c.jackpot === 'kulta' ? 2 : c.jackpot ? 3 : c.big ? 1 : 0]) });
      ticker(`Kalastusbonuksen saalis <b>${fmt(r.total)}</b>`); startCount(r.total, x); Sfx.win(x >= 10 ? 3 : 2);
      if (x >= 15) { await sleep(700); await bigWin(r.total, x, r.jackpot === 'kulta' ? 'Jackpot!' : r.jackpot ? 'Minijackpot!' : null); } }
    else ticker('Tyhjä reissu. Ensi kerralla tärppää!');
    save();
  }
  function bigWin(win, x, title) {
    return new Promise(res => {
      const el = $('bigwin'), t0 = performance.now(), dur = Math.min(5200, 1800 + x * 28); let done = false, closed = false, tick = 0;
      $('bwTitle').textContent = title ? title : x >= 100 ? 'Ennätyskala!' : x >= 40 ? 'Jättisaalis!' : 'Iso saalis!';
      el.hidden = false; Sfx.bigWin(); Fx.rain(true); buzz([40, 60, 40, 60, 120]);
      const close = () => { if (closed) return; closed = true; Fx.rain(false); el.hidden = true; el.onclick = null; res(); };
      const step = now => { if (closed) return; const p = done ? 1 : Math.min(1, (now - t0) / dur); $('bwAmount').textContent = fmt(win * (1 - Math.pow(1 - p, 2.2)));
        if (now - tick > 70 && p < 1) { tick = now; Sfx.coin(); }
        if (p >= 1) { if (!done) { done = true; Sfx.countEnd(); } Fx.rain(false); setTimeout(close, 2000); return; } requestAnimationFrame(step); };
      el.onclick = () => { if (!done) { done = true; $('bwAmount').textContent = fmt(win); Sfx.countEnd(); Fx.rain(false); setTimeout(close, 1400); } else close(); };
      requestAnimationFrame(step);
    });
  }

  /* ---- ikkunat ---- */
  function ask(html, buttons) {
    return new Promise(res => { const m = $('modal'); $('modalBody').innerHTML = html + buttons.map((b, i) => `<button class="btn ${b.ghost ? 'ghost' : ''}" data-i="${i}">${b.label}</button>`).join('');
      m.hidden = false; $('modalBody').querySelectorAll('button').forEach(b => b.onclick = () => { Sfx.click(); m.hidden = true; res(buttons[+b.dataset.i].value); }); });
  }
  let toastT = null; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800); }
  async function noMoney() {
    hud(); const afford = BETS.filter(b => b <= G.balance + 1e-9);
    if (afford.length) { G.betIdx = afford.length - 1; hud(); toast('Saldo ei riitä. Panos laskettiin.'); return; }
    await ask('<h2>Rahat loppu</h2><p>Leikkirahat pääsivät loppumaan. Kukkaro täytetään ilmaiseksi, sillä tässä pelissä ei käytetä oikeaa rahaa.</p>', [{ label: 'Hae 1 000 € leikkirahaa', value: 1 }]);
    G.balance = 1000; save(); hud();
  }
  async function buyBonus() {
    if (!TEST || G.phase !== 'idle') return; Sfx.init(); const bet = BETS[G.betIdx], price = r2(bet * BUY_MULT);
    if (G.balance < price) { toast('Saldo ei riitä bonuksen ostoon.'); return; }
    const ok = await ask(`<h2>Osta kalastusbonus</h2><p>Pääset suoraan kalaan kolmella heitolla. Hinta on ${BUY_MULT} × panos eli <b style="color:var(--kulta)">${fmt(price)}</b>.</p>`, [{ label: `Osta · ${fmt(price)}`, value: 1 }, { label: 'Peruuta', value: 0, ghost: 1 }]);
    if (!ok || G.phase !== 'idle') return;
    endCount(); G.balance = r2(G.balance - price); G.bet = bet; G.lastWin = 0; G.phase = 'present'; hud(); Sfx.bonusStart();
    await playBonus(3, bet); G.phase = 'idle'; hud();
  }
  function info() {
    Sfx.init(); Sfx.click(); const bet = BETS[G.betIdx], lb = bet / N_LINES, order = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    const p = (i, k) => fmt(PAY[i][k] * lb);
    let h = `<h2>Voittotaulukko</h2><p style="text-align:center">Voitot panoksella ${fmt(bet)}. Linjoja on ${N_LINES}, ja voitto lasketaan vasemmalta oikealle.</p><div class="pay">`;
    order.forEach(i => { h += `<div><canvas data-s="${i}" width="174" height="174"></canvas>${SYM_NAMES[i]}<br><em>5</em> <b>${p(i, 2)}</b><br><em>4</em> <b>${p(i, 1)}</b><br><em>3</em> <b>${p(i, 0)}</b>${i === 8 ? `<br><em>2</em> <b>${fmt(PAY2_TAIMEN * lb)}</b>` : ''}</div>`; });
    h += `<div><canvas data-s="10" width="174" height="174"></canvas>Bonuskela<br><em>3 →</em> <b>3 heittoa</b><br><em>4 →</em> <b>4 heittoa</b><br><em>5 →</em> <b>6 heittoa</b></div></div>`;
    h += `<p>Kultalippa on wild: se korvaa kaikki muut symbolit paitsi bonuskelan.</p><h3>Kalastusbonus</h3>
      <p>Kolme bonuskelaa missä tahansa vie laiturille. Valitse heiton suunta ja etäisyys, tee vastaisku kun koho sukeltaa ja väsytä kala pitämällä kiristys vihreällä. Saaliin voitto on <b>paino × kilohinta × panos</b>. Parveen osunut heitto antaa ${Math.round((SHOAL_BOOST - 1) * 100)} % painavamman kalan.</p>
      <table class="t"><tr><th>Kala</th><th>Paino</th><th>Kilohinta</th></tr>${Object.keys(FISH).map(k => `<tr><td>${FISH[k].name}</td><td>${String(FISH[k].min).replace('.', ',')}–${String(FISH[k].max).replace('.', ',')} kg</td><td>${k === 'kulta' ? 'jackpot' : k === 'hopea' ? 'minijackpot' : FISH[k].rate + ' × panos'}</td></tr>`).join('')}</table>
      <p><b style="color:var(--kulta)">Jackpotit:</b> rubiinisilmäinen <b>kultakala</b> on täyttä kultaa ja maksaa ${JACKPOT_MULT.toLocaleString('fi-FI')} × panoksen, nyt <b style="color:var(--kulta)">${fmt(bet * JACKPOT_MULT)}</b>. Hopeinen <b>hopeakala</b> maksaa minijackpotin ${MINI_MULT} × panos, nyt <b style="color:var(--kulta)">${fmt(bet * MINI_MULT)}</b>, ja näyttäytyy kymmenen kertaa useammin. Kumpikin on nopea ja arka: viehe pitää saada aivan viereen.</p>
      <p>Kaislikossa ui eniten ahvenia, karikolla kuhia ja syvänteessä isoimmat kalat. Vedessä varjona uiva <b>vonkale</b> on reissun pääpalkinto: se on lajinsa suurimpia, mutta nappaa vain, jos viehe putoaa aivan sen viereen, ja se rynnistää tavallista rajummin.</p>
      <h3>Voittolinjat</h3><div class="lines">${LINES.map((l, i) => `<canvas data-l="${i}" width="100" height="64"></canvas>`).join('')}</div>
      <h3>Saalispäiväkirja</h3><table class="t"><tr><th>Laji</th><th>Ennätys</th></tr>${Object.keys(FISH).map(k => `<tr><td>${FISH[k].name}</td><td>${G.records[k] ? fmtKg(G.records[k]) : 'ei vielä saalista'}</td></tr>`).join('')}
      <tr><td>Pyörityksiä</td><td>${G.stats.spins}</td></tr><tr><td>Suurin voitto</td><td>${fmt(G.stats.best)}</td></tr></table>
      <h3>Reilu peli</h3><p>Teoreettinen palautus ilman jackpoteja on noin 104 % keskivertokalastajalla: kelat palauttavat noin 72 % ja kalastusbonus loput. Jackpotit tulevat tämän päälle. Aloittelijalla palautus jää noin 93 %:iin, ja vonkaleita nostava taituri yltää selvästi korkeammalle. Jokainen pyöritys arvotaan erikseen.</p>
      <p><b style="color:var(--hehku)">Peli käyttää leikkirahaa.</b> Oikeaa rahaa ei voi voittaa eikä hävitä.</p>
      ${TEST ? `<h3>Testiasetukset</h3><div class="testi"><p style="margin-top:0">Tämä on testiversio: bonuksen voi ostaa, ja saldo sekä voittolista tallentuvat erilleen varsinaisesta pelistä.</p><button class="btn ghost" id="optGold">Jackpot-kala joka heitolla: ${OPTS.jp ? FISH[OPTS.jp].name.toLowerCase() : 'pois'}</button></div>` : ''}
      <button class="btn" id="infoClose">Takaisin peliin</button><button class="btn ghost" id="infoReset">Palauta saldoksi 1 000 €</button>`;
    $('infoBody').innerHTML = h; $('info').hidden = false; $('infoBody').scrollTop = 0;
    $('infoBody').querySelectorAll('canvas[data-s]').forEach(c => c.getContext('2d').drawImage(sprites[+c.dataset.s], 0, 0, 174, 174));
    $('infoBody').querySelectorAll('canvas[data-l]').forEach(c => { const g = c.getContext('2d'), l = LINES[+c.dataset.l];
      for (let r = 0; r < 5; r++) for (let y = 0; y < 3; y++) { g.fillStyle = l[r] === y ? '#f2c14e' : 'rgba(255,244,220,.14)'; g.fillRect(4 + r * 19, 4 + y * 19, 16, 16); }
      g.fillStyle = 'rgba(255,244,220,.7)'; g.font = '600 11px sans-serif'; g.textAlign = 'right'; g.fillText(+c.dataset.l + 1, 97, 62); });
    $('infoClose').onclick = () => { Sfx.click(); $('info').hidden = true; };
    if ($('optGold')) $('optGold').onclick = () => { Sfx.click(); OPTS.jp = OPTS.jp === 'kulta' ? 'hopea' : OPTS.jp === 'hopea' ? null : 'kulta'; $('optGold').textContent = `Jackpot-kala joka heitolla: ${OPTS.jp ? FISH[OPTS.jp].name.toLowerCase() : 'pois'}`; };
    $('infoReset').onclick = () => { Sfx.click(); if (G.phase === 'idle') { G.balance = 1000; save(); hud(); toast('Saldo palautettu.'); } $('info').hidden = true; };
  }
  function topList() {
    Sfx.init(); Sfx.click(); const FS = { ahven: 5, kuha: 6, hauki: 7, taimen: 8, jatti: 7 }, ic = i => `<canvas data-s="${i}" width="90" height="90"></canvas>`;
    const rows = G.top.map((e, i) => { const d = new Date(e.t), when = `${d.getDate()}.${d.getMonth() + 1}. ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
      const how = e.k === 'b' ? `<div class="ln">${(e.c || []).map(c => `${c[0] === 'kulta' || c[0] === 'hopea' ? `<canvas data-f="${c[0]}" width="90" height="90"></canvas>` : ic(FS[c[0]] || 7)}<span>${c[2] === 2 ? 'jackpot ' : c[2] === 3 ? 'minijackpot ' : c[2] ? 'vonkale ' : ''}${fmtKg(c[1])}</span>`).join('')}<em>kalastusbonus</em></div>`
        : (e.l || []).map((l, j) => `<div class="ln">${l.map(ic).join('')}${j === (e.l.length - 1) && e.n > e.l.length ? `<em>+ ${e.n - e.l.length} muuta linjaa</em>` : ''}</div>`).join('');
      return `<li><div class="rk">${i + 1}</div><div class="hd"><span class="am">${fmt(e.w)}</span><span class="mt">${(Math.round(e.w / e.b * 10) / 10).toLocaleString('fi-FI')} × panos ${fmt(e.b)}<br>${when}</span></div><div style="grid-column:2">${how}</div></li>`; }).join('');
    $('infoBody').innerHTML = `<h2>Kymmenen suurinta voittoa</h2>${rows ? `<ol class="tops">${rows}</ol>` : '<p style="text-align:center">Lista on vielä tyhjä. Ensimmäinen voitto nousee tänne heti, kun kelat antavat.</p>'}
      <button class="btn" id="infoClose">Takaisin peliin</button>${rows ? '<button class="btn ghost" id="topClear">Tyhjennä lista</button>' : ''}`;
    $('info').hidden = false; $('infoBody').scrollTop = 0;
    $('infoBody').querySelectorAll('canvas[data-s]').forEach(c => c.getContext('2d').drawImage(sprites[+c.dataset.s], 0, 0, 90, 90));
    $('infoBody').querySelectorAll('canvas[data-f]').forEach(c => c.getContext('2d').drawImage(Art.fishSprite(c.dataset.f, 90), 0, 17));
    $('infoClose').onclick = () => { Sfx.click(); $('info').hidden = true; };
    if ($('topClear')) $('topClear').onclick = () => { Sfx.click(); G.top = []; save(); $('info').hidden = true; toast('Lista tyhjennetty.'); };
  }
  function soundIcon() { const m = Sfx.muted; $('btnSound').querySelector('.wave').style.display = m ? 'none' : ''; $('btnSound').querySelector('.cross').style.display = m ? '' : 'none'; }

  /* ---- silmukka ja käynnistys ---- */
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!bonusOpen && R) {
      if (now - bgLast > 50) { bgLast = now; bgx.setTransform(1, 0, 0, 1, 0, 0); bgx.drawImage(scene.canvas, 0, 0); bgx.setTransform(bgD, 0, 0, bgD, 0, 0); Art.animateScene(bgx, scene, now / 1000); }
      const active = update(now, dt);
      if (active || G.view || dirty || reels.some(r => r.flash && now - r.flash < 500)) { draw(now); dirty = false; }
    }
    tickCount(now);
    requestAnimationFrame(frame);
  }
  function start(seed) {
    load(seed); G.grid = gridFromStops(reels.map(r => r.pos)); reels.forEach(r => r.target = r.pos);
    layout(); hud(); soundIcon();
    $('btnSpin').onclick = spin;
    $('btnMinus').onclick = () => { if (G.betIdx > 0) { G.betIdx--; Sfx.init(); Sfx.bet(false); hud(); save(); } };
    $('btnPlus').onclick = () => { if (G.betIdx < BETS.length - 1) { G.betIdx++; Sfx.init(); Sfx.bet(true); hud(); save(); } };
    $('btnAuto').onclick = () => { Sfx.init(); Sfx.click(); if (G.auto > 0) G.auto = 0; else { G.auto = 25; if (G.phase === 'idle') spin(); } hud(); };
    if (TEST) { $('buyLabel').textContent = 'Osta bonus'; $('btnBuy').onclick = buyBonus; $('tag').innerHTML = '<b>testiversio</b> · leikkiraha'; }
    else $('btnBuy').onclick = () => { if (G.phase !== 'idle') return; Sfx.init(); const afford = BETS.filter(b => b <= G.balance + 1e-9).length - 1; G.betIdx = Math.max(G.betIdx, afford); Sfx.bet(true); hud(); save(); };
    $('btnInfo').onclick = info; $('btnTop').onclick = topList;
    $('btnSound').onclick = () => { Sfx.init(); Sfx.setMuted(!Sfx.muted); soundIcon(); save(); if (!Sfx.muted) Sfx.click(); };
    $('info').onclick = e => { if (e.target === $('info')) $('info').hidden = true; };
    document.addEventListener('keydown', e => { if (e.code === 'Space' && !bonusOpen && $('info').hidden && $('modal').hidden && $('bigwin').hidden) { e.preventDefault(); spin(); } });
    let rt = null; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!bonusOpen) layout(); else Bonus.resize(); }, 120); });
    if (document.fonts && document.fonts.load) document.fonts.load('20px "Bowlby One"').then(() => { buildSprites(true); dirty = true; }).catch(() => {});
    try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(snap); } catch (e) {}
    window.addEventListener('pagehide', save);
    requestAnimationFrame(frame);
  }
  return { start, G, spin, _test: { reels, layout, playBonus, bigWin, stopped } };
})();
