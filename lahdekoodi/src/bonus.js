/* ===== Kalastusbonus: heitto, tärppi, väsytys ===== */
const Bonus = (() => {
  const el = $('bonus'), cv = $('bcanvas'), g = cv.getContext('2d'), TAU = Math.PI * 2;
  let W = 0, H = 0, d = 1, S = null, hz = 0, yNear = 0, B = null, raf = 0, last = 0, koho = null, msgT = null; const fishSpr = {};
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pToY = p => p >= 0 ? hz + (yNear - hz) * (.1 + .9 * Math.pow(1 - Math.min(1, p), 1.5)) : Math.min(H * .85, yNear + (-p) * (H * .85 - yNear) * 2.4);
  const pScale = p => .34 + .66 * (1 - clamp(p, 0, 1));
  // Heiton suunta a (-1…1) ja etäisyys p (0…1) → ruudun piste. Viuhka levenee kauemmas mentäessä.
  const aimX = (a, p) => W * .5 + (H * .86 - pToY(p)) * a * (W * .42) / (H * .86 - hz);
  // Osuman etäisyys kohteesta suhteessa sallittuun ellipsiin (≤ 1 = osuma); ellipsi pienenee perspektiivissä
  const miss = (x, y, tx, ty, tp, R) => { const rx = R * Math.min(W, 520) * pScale(tp); return Math.hypot((x - tx) / rx, (y - ty) / (rx * .6)); };
  const SHOAL_R = .12, BIG_R = .11, GOLD_R = .085;
  let shadow = null; const jpSh = {};

  function resize() {
    const r = el.getBoundingClientRect(); W = r.width; H = r.height; d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); hz = H * .29; yNear = H * .74;
    S = Art.buildScene(W, H, hz, d);
    const sg = S.canvas.getContext('2d'); sg.setTransform(d, 0, 0, d, 0, 0);
    const dy = H * .875; // laituri
    sg.fillStyle = Art.lg(sg, 0, dy - 26, 0, dy, [[0, 'rgba(2,10,16,0)'], [1, 'rgba(2,10,16,.55)']]); sg.fillRect(0, dy - 26, W, 26);
    Art.wood(sg, 0, dy, W, H - dy, 11, true);
    sg.fillStyle = 'rgba(255,214,160,.35)'; sg.fillRect(0, dy, W, 1.5); sg.fillStyle = 'rgba(10,4,0,.6)';
    for (let x = W * .5 % 58; x < W; x += 58) sg.fillRect(x, dy, 2, H - dy);
    sg.fillRect(0, dy + 9, W, 1.5);
    koho = Art.symbolSprite(SYM.KOHO, Math.round(72 * d));
    const fs = Art.fishSprite('hauki', Math.round(260 * d)); shadow = Art.mk(fs.width, fs.height); // vonkaleen varjo
    const xg = shadow.getContext('2d'); xg.drawImage(fs, 0, 0); xg.globalCompositeOperation = 'source-in'; xg.fillStyle = '#04121c'; xg.fillRect(0, 0, fs.width, fs.height);
    jpSh.kulta = Art.fishSprite('kulta', Math.round(220 * d)); jpSh.hopea = Art.fishSprite('hopea', Math.round(220 * d));
  }

  /* ---- viestit ja mittarit ---- */
  function msg(text, cls, keep) { const m = $('bMsg'); m.textContent = text; m.className = ''; void m.offsetWidth; m.className = cls || 'pop'; clearTimeout(msgT); if (!keep) msgT = setTimeout(() => { m.textContent = ''; }, 1500); }
  const hint = t => { $('bHint').textContent = t; };
  function top() { $('bCast').textContent = `${Math.max(1, B.used)} / ${B.casts}`; $('bTotal').textContent = fmt(B.total); $('bJp').textContent = fmt(B.bet * JACKPOT_MULT); $('bMini').textContent = 'mini ' + fmt(B.bet * MINI_MULT); }
  function card(html) { $('bCardBody').innerHTML = html; $('bCard').hidden = false; }
  const ring = (x, y, max, life) => B.rings.push({ x, y, r: 2, max, life, life0: life });
  function spray(x, y, n, pow) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2, s = pow * (.4 + Math.random() * .8); B.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .5, r: 1 + Math.random() * 2.4, y0: y }); } }

  /* ---- vaiheet ---- */
  function intro() {
    card(`<h2>Kalastusbonus</h2><p>Sinulla on <b style="color:var(--kulta)">${B.casts} heittoa</b>. Jokainen saalis punnitaan, ja voitto on paino × kilohinta × panos.</p>
      <div class="how"><b>1</b><span>Napauta kahdesti: ensin heiton suunta, sitten etäisyys. Väreilevä parvi antaa painavamman kalan.</span>
      <b>★</b><span>Varjona uiva vonkale on iso saalis. Se nappaa vain, jos viehe putoaa aivan sen viereen.</span>
      <b>◆</b><span>Rubiinisilmäinen kultakala tuo jackpotin (${JACKPOT_MULT.toLocaleString('fi-FI')} × panos) ja hopeakala minijackpotin (${MINI_MULT} × panos).</span>
      <b>2</b><span>Kun koho sukeltaa, tee vastaisku napauttamalla heti.</span>
      <b>3</b><span>Kelaa pitämällä sormea ruudulla. Päästä irti, kun kiristys nousee punaiselle.</span></div>
      <button class="btn" id="bGo">Kalaan!</button>`);
    $('bGo').onclick = () => { Sfx.init(); Sfx.click(); $('bCard').hidden = true; nextCast(); };
  }
  function nextCast() {
    $('bFight').hidden = true;
    if (B.used >= B.casts) return summary();
    B.used++; B.phase = 'aim'; B.t = 0; B.aimT = Math.random() * 2; B.shoal = .14 + Math.random() * .8; B.shoalA = (Math.random() - .5) * 1.5; B.dir = 0; B.power = .3; B.fish = null; B.fs = null; B.reel = false; B.bigHit = null; top();
    B.bigs = [0, 1].map(i => ({ a: (Math.random() - .5) * 1.5, p: i ? .72 + Math.random() * .22 : .42 + Math.random() * .26, va: (Math.random() < .5 ? -1 : 1) * (.1 + Math.random() * .1), vp: (Math.random() - .5) * .06, turn: 1 + Math.random() * 2, mode: 'swim', alpha: 0 }));
    const u = Math.random(), jp = B.opts.jp || (u < GOLD_CHANCE ? 'kulta' : u < GOLD_CHANCE + SILVER_CHANCE ? 'hopea' : null);
    if (jp) { // jackpot-kala: nopea ja arvaamaton; kulta ja hopea käyttäytyvät samoin
      B.bigs.unshift({ jp, a: (Math.random() - .5) * 1.4, p: .5 + Math.random() * .42, va: (Math.random() < .5 ? -1 : 1) * (.24 + Math.random() * .14), vp: (Math.random() - .5) * .12, turn: .5 + Math.random() * .8, mode: 'swim', alpha: 0 });
      msg(FISH[jp].name + ' näkyvissä!', 'alert'); Sfx.gold(); buzz([30, 40, 30]);
    } else msg(`Heitto ${B.used}/${B.casts}`);
    hint('Napauta: valitse suunta');
  }
  function castNow() {
    B.zone = zoneOf(B.power); B.phase = 'fly'; B.t = 0;
    B.land = { x: aimX(B.dir, B.power), y: pToY(B.power) }; Sfx.cast(); hint('');
  }
  function landed() {
    B.phase = 'wait'; B.t = 0; B.biteAt = 1.4 + Math.random() * 2.6; B.early = 0; B.dip = 0;
    B.nibbles = []; const n = Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) B.nibbles.push(.5 + Math.random() * Math.max(.2, B.biteAt - 1.1)); B.nibbles.sort((a, b) => a - b);
    const sc = pScale(B.power); Sfx.splash(false); ring(B.land.x, B.land.y, 46 * sc, .9); ring(B.land.x, B.land.y, 28 * sc, .6); spray(B.land.x, B.land.y, 10, 120 * sc);
    B.inShoal = miss(B.land.x, B.land.y, aimX(B.shoalA, B.shoal), pToY(B.shoal), B.shoal, SHOAL_R) <= 1;
    let scared = false; // vonkale: mitä lähemmäs viehe putoaa, sitä varmemmin se kiinnostuu
    B.bigs.forEach(b => { if (b.mode !== 'swim') return; const m = miss(B.land.x, B.land.y, aimX(b.a, b.p), pToY(b.p), b.p, b.jp ? GOLD_R : BIG_R);
      if (m <= 1 && !B.bigHit && Math.random() < (b.jp ? .8 : 1) * (1 - m * m)) { B.bigHit = b; b.mode = 'approach'; } else if (m <= 2.2) { b.mode = 'flee'; b.va = (aimX(b.a, b.p) < B.land.x ? -1 : 1) * 1.1; scared = b.jp ? FISH[b.jp].name : scared || 'Vonkale'; spray(aimX(b.a, b.p), pToY(b.p), 12, 180 * pScale(b.p)); } });
    if (B.bigHit) { B.biteAt = 2.3 + Math.random() * 1.2; B.nibbles = [1 + Math.random() * .6]; B.inShoal = false; msg((B.bigHit.jp ? FISH[B.bigHit.jp].name : 'Vonkale') + ' kiinnostui!', 'alert'); buzz([20, 60, 20]); }
    else msg(scared ? scared + ' säikähti!' : B.inShoal ? 'Osui parveen!' : B.zone.name + '!');
    hint('Odota tärppiä…');
  }
  function strike() {
    B.fish = B.bigHit ? (B.bigHit.jp ? rollJackpot(B.bigHit.jp, Math.random) : rollBig(Math.random)) : rollFish(B.zone, B.inShoal, Math.random); if (B.bigHit) B.bigHit.mode = 'gone'; B.fs = fightInit(B.fish, castDist(B.power)); B.phase = 'fight'; B.t = 0; B.fx = B.land.x; B.fdir = 1; B.reel = true; B.sndT = 0; B.wasRun = false;
    $('bFight').hidden = false; msg(B.fish.jackpot ? B.fish.name + ' kiinni!' : B.fish.big ? 'Vonkale kiinni!' : 'Kiinni on!', B.fish.big ? 'alert' : 'pop'); hint('Pidä pohjassa ja kelaa'); Sfx.strike(); buzz(40);
    spray(B.land.x, B.land.y, 16, 200 * pScale(B.power));
  }
  function fail(text, snd) { B.phase = 'pause'; B.t = 0; B.reel = false; $('bFight').hidden = true; $('tension').classList.remove('danger'); msg(text, 'alert'); hint(''); snd(); B.after = nextCast; B.wait = 1.8; }
  function caught() {
    const f = B.fish, win = r2(f.mult * B.bet), rec = !(B.records[f.key] >= f.weight), big = f.mult >= 20 || f.big;
    B.total = r2(B.total + win); B.catches.push({ key: f.key, big: !!f.big, jackpot: f.jackpot || '', name: f.name, weight: f.weight, win }); if (rec) B.records[f.key] = f.weight; top(); hint('');
    card(`<h2>${f.mini ? 'Minijackpot! ' : f.jackpot ? 'Jackpot! ' : f.big ? 'Vonkale! ' : ''}${f.name}${B.inShoal ? ' parvesta' : ''}</h2><canvas id="cFish" width="640" height="397"></canvas><div id="cWeight">0,00 kg</div>
      <div id="cCalc">${f.mini ? 'minijackpot ' + MINI_MULT : f.jackpot ? 'jackpot ' + JACKPOT_MULT.toLocaleString('fi-FI') : 'kilohinta ' + FISH[f.key].rate} × panos ${fmt(B.bet)}</div><div id="cWin"></div>${rec ? '<div id="cRec">Uusi ennätys</div>' : ''}
      <button class="btn" id="cNext" disabled>${B.used < B.casts ? 'Seuraava heitto' : 'Yhteenveto'}</button>`);
    $('cFish').getContext('2d').drawImage(Art.fishSprite(f.key, 640), 0, 0);
    const t0 = performance.now(), dur = 900 + Math.min(1600, f.weight * 160); let tick = 0;
    const step = now => { const p = Math.min(1, (now - t0) / dur), el2 = $('cWeight'); if (!el2) return; el2.textContent = fmtKg(f.weight * (1 - Math.pow(1 - p, 2.4)));
      if (now - tick > 55 && p < 1) { tick = now; Sfx.weigh(); }
      if (p < 1) return requestAnimationFrame(step);
      el2.textContent = fmtKg(f.weight); $('cWin').textContent = '+ ' + fmt(win); Sfx.land(big); if (big) { Fx.add('coin', 40); buzz([40, 60, 80]); } if (f.jackpot) { Sfx.bigWin(); Fx.rain(true); setTimeout(() => Fx.rain(false), f.mini ? 1800 : 4500); buzz([80, 60, 80, 60, 200]); } $('cNext').disabled = false; };
    requestAnimationFrame(step);
    $('cNext').onclick = () => { Sfx.click(); $('bCard').hidden = true; nextCast(); };
  }
  function summary() {
    B.phase = 'done'; hint(''); const rows = B.catches.map(c => `<tr><td>${c.name}</td><td>${fmtKg(c.weight)}</td><td>${fmt(c.win)}</td></tr>`).join('');
    card(`<h2>Reissun saalis</h2>${rows ? `<table class="t"><tr><th>Kala</th><th>Paino</th><th>Voitto</th></tr>${rows}</table>` : '<p style="text-align:center">Kalat veivät tällä kertaa voiton. Vesille pääsee pian uudestaan.</p>'}
      <div id="cWin" style="margin-top:12px">${fmt(B.total)}</div><button class="btn" id="cNext">Takaisin keloille</button>`);
    if (B.total > 0) Sfx.land(B.total >= B.bet * 20);
    $('cNext').onclick = () => { Sfx.click(); $('bCard').hidden = true; cancelAnimationFrame(raf); el.hidden = true; const res = B.res, out = { total: B.total, catches: B.catches, jackpot: B.catches.some(c => c.jackpot === 'kulta') ? 'kulta' : B.catches.some(c => c.jackpot === 'hopea') ? 'hopea' : '' }; B = null; res(out); };
  }

  /* ---- ohjaus ---- */
  function down() {
    if (!B || !$('bCard').hidden) return;
    if (B.phase === 'aim' && B.t > .25) { B.phase = 'aim2'; B.t = 0; B.aimT = 0; Sfx.click(); hint('Napauta: valitse etäisyys'); }
    else if (B.phase === 'aim2' && B.t > .15) castNow();
    else if (B.phase === 'wait') { if (B.early < 3) { B.early++; B.biteAt += .8; } msg('Maltti on valttia!'); Sfx.nibble(); }
    else if (B.phase === 'bite') strike();
    else if (B.phase === 'fight') B.reel = true;
  }
  const up = () => { if (B) B.reel = false; };
  el.addEventListener('pointerdown', e => { if (e.target.closest('#bCard')) return; e.preventDefault(); Sfx.init(); down(); });
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('blur', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('keydown', e => { if (B && e.code === 'Space') { e.preventDefault(); if (!e.repeat) down(); } });
  document.addEventListener('keyup', e => { if (B && e.code === 'Space') up(); });

  /* ---- päivitys ---- */
  function update(dt) {
    B.t += dt;
    B.rings = B.rings.filter(r => { r.life -= dt; r.r += (r.max - r.r) * Math.min(1, dt * 3.5); return r.life > 0; });
    B.parts = B.parts.filter(p => { p.life -= dt; p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0 && p.y < p.y0 + 6; });
    if (B.bigs) B.bigs.forEach(b => {
      if (b.mode === 'swim') { b.alpha = Math.min(1, b.alpha + dt * 1.5); b.turn -= dt; if (b.turn <= 0) { b.va = (Math.random() < .5 ? -1 : 1) * (b.jp ? .22 + Math.random() * .2 : .09 + Math.random() * .12); b.vp = (Math.random() - .5) * (b.jp ? .16 : .07); b.turn = b.jp ? .5 + Math.random() * .9 : 1.8 + Math.random() * 2.6; }
        b.a += b.va * dt; b.p += b.vp * dt; if (Math.abs(b.a) > .82) { b.a = Math.sign(b.a) * .82; b.va *= -1; } if (b.p < .4 || b.p > .95) { b.p = clamp(b.p, .4, .95); b.vp *= -1; } }
      else if (b.mode === 'approach') { const k = Math.min(1, dt * 1.5), da = B.dir - b.a; if (Math.abs(da) > .02) b.va = Math.sign(da) * .1; b.a += da * k; b.p += (B.power - b.p) * k; }
      else if (b.mode === 'flee') { b.a += b.va * dt; b.alpha -= dt * 1.4; if (b.alpha <= 0) b.mode = 'gone'; } });
    if (B.phase === 'aim') { B.aimT += dt; const ph = (B.aimT * .5) % 2; B.dir = -1 + 2 * (ph < 1 ? ph : 2 - ph); }
    else if (B.phase === 'aim2') { B.aimT += dt; const ph = (B.aimT * .5) % 2; B.power = ph < 1 ? ph : 2 - ph; }
    else if (B.phase === 'fly') { if (B.t >= .85) landed(); }
    else if (B.phase === 'wait') {
      B.dip = Math.max(0, B.dip - dt);
      if (B.nibbles.length && B.t >= B.nibbles[0]) { B.nibbles.shift(); B.dip = .28; Sfx.nibble(); ring(B.land.x, B.land.y, 22 * pScale(B.power), .5); }
      if (B.t >= B.biteAt) { B.phase = 'bite'; B.t = 0; msg('TÄRPPI!', 'alert', true); hint('Napauta nyt: vastaisku!'); Sfx.bite(); buzz([60, 40, 60]); const sc = pScale(B.power); ring(B.land.x, B.land.y, 60 * sc, .8); spray(B.land.x, B.land.y, 12, 160 * sc); }
    }
    else if (B.phase === 'bite') { if (B.t > 1.25) fail('Kala ehti karata', Sfx.lose); }
    else if (B.phase === 'fight') {
      const st = fightStep(B.fs, B.reel, dt, Math.random), pf = (st.d - 8) / 32, sc = pScale(pf), fy = pToY(pf);
      if (st.run && !B.wasRun) { Sfx.splash(false); spray(B.fx, fy, 14, 220 * sc); ring(B.fx, fy, 50 * sc, .7); B.fdir = st.dir; if (st.k > .7) msg('Rynnistys!'); buzz(30); }
      B.wasRun = st.run;
      B.fx = clamp(B.fx + (st.run ? st.dir * 120 * sc : (W * .5 - B.fx) * .5) * dt, W * .16, W * .84);
      if (!st.run && Math.abs(W * .5 - B.fx) > 4) B.fdir = W * .5 > B.fx ? 1 : -1;
      B.sndT -= dt; if (B.sndT <= 0) { if (st.T >= .97) { Sfx.warn(); B.sndT = .13; buzz(15); } else if (B.reel) { Sfx.ratchet(); B.sndT = st.run ? .11 : .06; } else if (st.lineOut) { Sfx.drag(); B.sndT = .07; } else B.sndT = .05; }
      $('needle').style.left = clamp(st.T / 1.2, 0, 1) * 100 + '%'; $('tension').classList.toggle('danger', st.T >= 1);
      $('tLabel').textContent = st.T >= 1 ? 'Siima katkeaa!' : st.T < .07 ? 'Löysä siima!' : st.T > .86 ? 'Tiukalla!' : 'Kiristys'; $('tDist').textContent = Math.max(0, st.d).toFixed(0) + ' m';
      $('stamBar').style.transform = `scaleX(${st.s})`;
      if (st.done === 'landed') { B.phase = 'landing'; B.t = 0; B.reel = false; $('bFight').hidden = true; $('tension').classList.remove('danger'); hint(''); msg('Haavissa!'); Sfx.splash(true); spray(B.fx, fy, 30, 320); ring(B.fx, fy, 90, 1); buzz([30, 30, 80]); B.fy = fy; }
      else if (st.done === 'snap') fail('Siima poikki!', () => { Sfx.snap(); buzz(200); });
      else if (st.done === 'off') fail('Koukku irtosi!', Sfx.lose);
    }
    else if (B.phase === 'landing') { if (B.t > 1.05) { B.phase = 'card'; caught(); } }
    else if (B.phase === 'pause') { if (B.t > B.wait) { const f = B.after; B.after = null; f && f(); } }
  }

  /* ---- piirto ---- */
  function rod(tx, ty, T) {
    const bx = W * .9, by = H * 1.03; let rx = W * .64, ry = H * .46;
    if (B.phase === 'aim' || B.phase === 'aim2') { rx = W * (.8 + B.dir * .04); ry = H * .4 + Math.sin(performance.now() / 260) * 5; }
    else if (B.phase === 'fly') { const p = Math.min(1, B.t / .25); rx = W * (.8 - .2 * p); ry = H * (.4 + .12 * p * (1 - p * .5)); }
    const cx = bx + (rx - bx) * .58, cy = by + (ry - by) * .58; let tipx = rx, tipy = ry;
    if (tx != null && T > 0) { const dx = tx - rx, dy = ty - ry, l = Math.hypot(dx, dy) || 1, k = Math.min(1.15, T); tipx += dx / l * k * W * .11; tipy += dy / l * k * H * .06 + k * H * .035; }
    g.lineCap = 'round'; const N = 22; let px = bx, py = by;
    for (let i = 1; i <= N; i++) { const t = i / N, u = 1 - t, x = u * u * bx + 2 * u * t * cx + t * t * tipx, y = u * u * by + 2 * u * t * cy + t * t * tipy, w = 8 * u + 1.5;
      g.strokeStyle = t < .2 ? '#3a2412' : '#0b0f12'; g.lineWidth = w + (t < .2 ? 4.5 : 1.6); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      g.strokeStyle = t < .2 ? '#c59a62' : (i % 2 ? '#3d4852' : '#2a343c'); g.lineWidth = w + (t < .2 ? 2.4 : 0); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      if (i === 6) { g.fillStyle = '#11181d'; g.beginPath(); g.arc(x - 9, y + 12, 14, 0, TAU); g.fill(); g.fillStyle = Art.rg(g, x - 12, y + 8, 1, x - 9, y + 12, 12, [[0, '#8a9aa3'], [1, '#27333a']]); g.beginPath(); g.arc(x - 9, y + 12, 11.5, 0, TAU); g.fill();
        const a = B.reel ? performance.now() / 60 : .6; g.strokeStyle = '#e9eef1'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 9, y + 12); g.lineTo(x - 9 + Math.cos(a) * 13, y + 12 + Math.sin(a) * 13); g.stroke();
        g.fillStyle = '#e2452f'; g.beginPath(); g.arc(x - 9 + Math.cos(a) * 13, y + 12 + Math.sin(a) * 13, 4, 0, TAU); g.fill(); g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(x - 9, y + 12, 3.6, 0, TAU); g.fill(); }
      if (i === 11 || i === 15 || i === 19) { g.strokeStyle = '#cfd8de'; g.lineWidth = 1.4; g.beginPath(); g.arc(x - 3, y + 3, 3.2 - (i - 11) * .12, 0, TAU); g.stroke(); }
      px = x; py = y; }
    return [tipx, tipy];
  }
  function line(tip, x, y, sag) { g.strokeStyle = 'rgba(255,255,255,.82)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo((tip[0] + x) / 2, (tip[1] + y) / 2 + sag, x, y); g.stroke(); }
  function bobber(x, y, size, sink) {
    g.save(); g.beginPath(); g.rect(x - size, y - size * 1.4, size * 2, size * 1.4 + size * .1); g.clip();
    g.drawImage(koho, x - size / 2, y - size * .62 + sink, size, size); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + size * .1, size * .34, size * .09, 0, 0, TAU); g.stroke();
  }
  function fishAt(x, y, key, len, dir, wig, alpha, rot) {
    const spr = fishSpr[key] || (fishSpr[key] = Art.fishSprite(key, Math.round(300 * d)));
    g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(rot + Math.sin(performance.now() / 70) * wig); g.globalAlpha = alpha; g.drawImage(spr, -len / 2, -len * .31, len, len * .62); g.restore();
  }
  function draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(S.canvas, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); Art.animateScene(g, S, t);
    const ph = B.phase, cx = W * .5;
    const aiming = ph === 'aim' || ph === 'aim2';
    if (aiming || ph === 'fly') { // vyöhykkeet
      g.save(); g.globalAlpha = aiming ? 1 : Math.max(0, 1 - B.t * 2);
      g.font = '700 11px "Barlow Semi Condensed", Arial, sans-serif'; g.textBaseline = 'middle'; g.setLineDash([5, 7]);
      ZONES.forEach((z, i) => { const y0 = pToY(z.from), y1 = pToY(Math.min(1, z.to)), ym = (y0 + y1) / 2;
        if (i) { g.strokeStyle = 'rgba(255,244,220,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(8, y0); g.lineTo(W - 8, y0); g.stroke(); }
        g.fillStyle = 'rgba(4,16,22,.6)'; const tw = g.measureText(z.name.toUpperCase()).width + 16; Art.rr(g, 8, ym - 9, tw, 18, 9); g.fill(); g.fillStyle = '#fff4dc'; g.fillText(z.name.toUpperCase(), 16, ym + .5); });
      g.restore();
    }
    if (B.bigs && ph !== 'intro' && ph !== 'done') B.bigs.forEach(b => { if (b.mode === 'gone' || b.alpha <= 0) return; // vonkaleiden varjot
      const x = aimX(b.a, b.p), y = pToY(b.p), sc = pScale(b.p), len = (b.jp ? 104 : 150) * sc * clamp(W / 390, .9, 1.3), fl = b.va >= 0 ? 1 : -1;
      if (b.jp) { g.save(); g.globalAlpha = b.alpha; g.translate(x, y); g.scale(1, .42); g.fillStyle = Art.rg(g, 0, 0, 2, 0, 0, len * .75, b.jp === 'kulta' ? [[0, 'rgba(255,224,110,.75)'], [1, 'rgba(255,200,60,0)']] : [[0, 'rgba(235,245,255,.7)'], [1, 'rgba(200,225,255,0)']]); g.beginPath(); g.arc(0, 0, len * .75, 0, TAU); g.fill(); g.restore();
        g.fillStyle = '#fffbe0'; for (let i = 0; i < 4; i++) { const tw = Math.max(0, Math.sin(t * 6 + i * 1.7)), sx = x + Math.cos(i * 2.4 + t) * len * .42, sy = y - len * .12 + Math.sin(i * 1.9) * len * .1; g.globalAlpha = tw * b.alpha; g.beginPath(); g.moveTo(sx, sy - 5 * tw); g.lineTo(sx + 1.4, sy - 1.4); g.lineTo(sx + 5 * tw, sy); g.lineTo(sx + 1.4, sy + 1.4); g.lineTo(sx, sy + 5 * tw); g.lineTo(sx - 1.4, sy + 1.4); g.lineTo(sx - 5 * tw, sy); g.lineTo(sx - 1.4, sy - 1.4); g.fill(); } g.globalAlpha = 1; }
      g.save(); g.translate(x, y + len * .06); g.scale(fl, 1); g.rotate(Math.sin(t * (b.jp ? 9 : 5) + b.p * 9) * .05); g.globalAlpha = (b.jp ? .85 : .5) * b.alpha; g.drawImage(b.jp ? jpSh[b.jp] : shadow, -len / 2, -len * .31, len, len * .62); g.restore();
      g.strokeStyle = `rgba(255,244,220,${.3 * b.alpha})`; g.lineWidth = 1.1; const q = (t * .8 + b.p * 3) % 1; g.beginPath(); g.ellipse(x + fl * len * .18, y - len * .03, len * (.12 + q * .22), len * (.03 + q * .05), 0, Math.PI, TAU); g.stroke(); });
    if (aiming || ph === 'fly' || ph === 'wait') { // parvi
      const cx = aimX(B.shoalA, B.shoal), sy = pToY(B.shoal), sc = pScale(B.shoal);
      for (let i = 0; i < 3; i++) { const q = ((t * .7 + i / 3) % 1); g.strokeStyle = `rgba(255,244,220,${(1 - q) * .7})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx + Math.sin(i * 2.1 + Math.floor(t * .7 + i / 3)) * 14 * sc, sy, (8 + q * 34) * sc, (2.4 + q * 9) * sc, 0, 0, TAU); g.stroke(); }
      const j = (t * 1.3) % 1; g.fillStyle = 'rgba(8,24,32,.75)'; g.beginPath(); g.ellipse(cx - 12 * sc + j * 24 * sc, sy - Math.sin(j * Math.PI) * 13 * sc, 6 * sc, 2.4 * sc, -1 + j * 2, 0, TAU); g.fill();
    }
    B.rings.forEach(r => { g.strokeStyle = `rgba(255,255,255,${r.life / r.life0 * .7})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * .28, 0, 0, TAU); g.stroke(); });
    let target = null, T = 0, sag = H * .05;
    if (aiming) { // suuntaviiva ja tähtäin
      const ox = W * .5, oy = H * .86, ex = aimX(B.dir, 1), ey = pToY(1);
      g.save(); g.lineCap = 'round'; g.setLineDash([3, 9]); g.strokeStyle = 'rgba(4,16,22,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = ph === 'aim' ? '#ffd95a' : 'rgba(255,244,220,.75)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ex, ey); g.stroke(); g.restore();
    }
    if (ph === 'aim2') {
      const cx = aimX(B.dir, B.power), y = pToY(B.power), sc = pScale(B.power), col = miss(cx, y, aimX(B.shoalA, B.shoal), pToY(B.shoal), B.shoal, SHOAL_R) <= 1 ? '#9dff8a' : '#ffd95a';
      g.strokeStyle = 'rgba(4,16,22,.7)'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, y, 30 * sc, 10 * sc, 0, 0, TAU); g.stroke();
      g.strokeStyle = col; g.lineWidth = 2.6; g.beginPath(); g.ellipse(cx, y, 30 * sc, 10 * sc, 0, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(cx - 42 * sc, y); g.lineTo(cx - 18 * sc, y); g.moveTo(cx + 18 * sc, y); g.lineTo(cx + 42 * sc, y); g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(cx, y, 2.4, 0, TAU); g.fill();
    } else if (ph === 'fly') {
      const p = Math.min(1, B.t / .85), tip = [W * .6, H * .5], x = tip[0] + (B.land.x - tip[0]) * p, y = tip[1] + (B.land.y - tip[1]) * p - Math.sin(p * Math.PI) * H * .2, size = 44 + (40 * pScale(B.power) - 44) * p;
      g.drawImage(koho, x - size / 2, y - size / 2, size, size); target = [x, y]; sag = -H * .04 * Math.sin(p * Math.PI);
    } else if (ph === 'wait' || ph === 'bite') {
      const size = 44 * pScale(B.power), bob = Math.sin(t * 3.2) * 1.4, sink = ph === 'bite' ? Math.min(size * .55, B.t * size * 4) : (B.dip > 0 ? Math.sin(B.dip / .28 * Math.PI) * size * .2 : 0);
      bobber(B.land.x + (ph === 'bite' ? Math.sin(t * 40) * 1.5 : 0), B.land.y + bob, size, sink); target = [B.land.x, B.land.y - size * .3 + sink]; T = ph === 'bite' ? .15 : 0;
    } else if (ph === 'fight') {
      const st = B.fs, pf = (st.d - 8) / 32, sc = pScale(pf), y = pToY(pf), len = Math.min(W * .5, (48 + 120 * Math.sqrt(B.fish.weight / 14)) * sc);
      g.fillStyle = 'rgba(4,14,22,.3)'; g.beginPath(); g.ellipse(B.fx, y + len * .1, len * .5, len * .12, 0, 0, TAU); g.fill();
      fishAt(B.fx, y, B.fish.key, len, B.fdir, st.run ? .16 : .07, .55, 0);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2; for (let i = 0; i < 2; i++) { const q = (t * (st.run ? 2.4 : 1.1) + i * .5) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(B.fx + B.fdir * len * .3, y - len * .08, (6 + q * len * .5), (2 + q * len * .13), 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
      target = [B.fx + B.fdir * len * .42, y - len * .04]; T = st.T; sag = (1 - Math.min(1, st.T)) * H * .06;
    } else if (ph === 'landing') {
      const p = Math.min(1, B.t / 1), len = Math.min(W * .62, 90 + 150 * Math.sqrt(B.fish.weight / 14));
      fishAt(B.fx + (cx - B.fx) * p, B.fy - Math.sin(p * Math.PI * .92) * H * .26, B.fish.key, len, 1, .2, 1, -1.1 + p * 1.5);
    }
    Art.reeds(g, -14, W * .17, H * .88, 15, t, 3); Art.reeds(g, W * .86, W + 14, H * .88, 12, t, 4);
    const tip = rod(target && target[0], target && target[1], T);
    if (target) line(tip, target[0], target[1], sag);
    g.fillStyle = 'rgba(226,244,255,.9)'; B.parts.forEach(p => { g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); });
    if (ph === 'fight' && B.fs.T >= 1) { g.fillStyle = `rgba(226,69,47,${.12 + .1 * Math.sin(t * 30)})`; g.fillRect(0, 0, W, H); }
  }
  function loop(now) { if (!B) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; update(dt); if (B) { draw(now / 1000); raf = requestAnimationFrame(loop); } }

  function play(casts, bet, records, opts) {
    return new Promise(res => {
      el.hidden = false; resize(); $('bMsg').textContent = ''; $('bFight').hidden = true;
      B = { opts: opts || {}, casts, used: 0, total: 0, catches: [], bet, records, res, phase: 'intro', t: 0, parts: [], rings: [], reel: false, power: .3, shoal: .5, aimT: 0 };
      top(); hint(''); intro(); last = performance.now(); raf = requestAnimationFrame(loop);
    });
  }
  return { play, resize: () => { if (B) resize(); }, get state() { return B; } };
})();

/* Käynnistys: palauttaa tilan, jos sivu päivittyy kesken pelin */
(() => {
  const go = seed => Game.start(seed || {});
  try { if (window.claude && window.claude.hot && window.claude.hot.ready) return window.claude.hot.ready(go); } catch (e) {}
  go(window.claude && window.claude.hot && window.claude.hot.data);
})();
