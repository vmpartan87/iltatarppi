/* ===== Äänet: syntetisoidaan Web Audiolla, ei äänitiedostoja ===== */
const Sfx = (() => {
  let ctx = null, master = null, nbuf = null, muted = false, spinT = null, cuckooT = null, out = null, anticG = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .9;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .04 * w) / 1.04; d[i] = w * .6 + last * 6; }
      ambient();
    } catch (e) { ctx = null; }
  }
  function tone(f, t, d, type, v, f2) {
    if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v || .2, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g); g.connect(out || master); o.start(t0); o.stop(t0 + d + .05);
  }
  function noise(t, d, v, f, q, type, f2) {
    if (!ctx) return; const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t0 = ctx.currentTime + t;
    s.buffer = nbuf; s.loop = true; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + d); fl.Q.value = q || 1;
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    s.connect(fl); fl.connect(g); g.connect(out || master); s.start(t0, Math.random()); s.stop(t0 + d + .05);
  }
  function ambient() { // laineiden liplatus ja käki
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = nbuf; s.loop = true; fl.type = 'lowpass'; fl.frequency.value = 520; g.gain.value = .05; lfo.frequency.value = .17; lg.gain.value = .03;
    lfo.connect(lg); lg.connect(g.gain); s.connect(fl); fl.connect(g); g.connect(master); s.start(); lfo.start();
    const cuckoo = () => { if (ctx.state === 'running' && !document.hidden) { tone(672, 0, .26, 'sine', .05); tone(672 * 2, 0, .2, 'sine', .008); tone(534, .36, .36, 'sine', .05); tone(534 * 2, .36, .25, 'sine', .008); }
      cuckooT = setTimeout(cuckoo, 15000 + Math.random() * 22000); };
    cuckooT = setTimeout(cuckoo, 5000);
  }
  const seq = (notes, step, d, type, v) => notes.forEach((n, i) => n && tone(n, i * step, d, type, v));
  return {
    init, get muted() { return muted; },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .9; },
    click() { tone(880, 0, .05, 'triangle', .1); },
    bet(up) { tone(up ? 660 : 520, 0, .07, 'triangle', .12); tone(up ? 880 : 400, .05, .08, 'triangle', .1); },
    spinStart() { noise(0, .22, .1, 500, .8, 'bandpass', 1800); clearInterval(spinT); spinT = setInterval(() => noise(0, .028, .035, 2300, 3), 82); },
    spinEnd() { clearInterval(spinT); spinT = null; },
    reelStop() { tone(165, 0, .14, 'sine', .42, 72); noise(0, .045, .16, 950, 1); },
    scatter(n) { const f = [784, 988, 1175, 1319, 1568][Math.min(4, n - 1)]; tone(f, 0, .6, 'sine', .26); tone(f * 2, 0, .35, 'sine', .09); tone(f * 1.5, .04, .4, 'sine', .07); noise(0, .3, .12, 1400, .7, 'lowpass', 400); },
    anticipate(d) { if (!ctx) return; this.stopAnticipate(); anticG = ctx.createGain(); anticG.connect(master); out = anticG;
      tone(196, 0, d, 'sawtooth', .03, 660); tone(98, 0, d, 'triangle', .1, 330); tone(49, 0, d, 'sine', .12, 98);
      for (let i = 0; i < d / .5; i++) { tone(110, i * .5, .12, 'sine', .22, 55); tone(110, i * .5 + .16, .1, 'sine', .14, 55); } out = null; },
    stopAnticipate() { if (anticG && ctx) { anticG.gain.setTargetAtTime(0, ctx.currentTime, .04); anticG = null; } },
    tick(p) { tone(300 + p * 500, 0, .05, 'triangle', .2); noise(0, .03, .12, 1800, 2); },
    win(tier) { const s = [[523, 659, 784], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568], [392, 523, 659, 784, 1047, 1319, 1568, 2093]][Math.min(3, tier)]; seq(s, .085, .3, 'triangle', .2); seq(s.map(x => x / 2), .085, .3, 'sine', .14); },
    coin() { tone(1300 + Math.random() * 700, 0, .055, 'square', .028); },
    countEnd() { tone(1047, 0, .12, 'triangle', .2); tone(1568, .08, .3, 'triangle', .2); },
    bigWin() { seq([523, 523, 659, 784, 0, 659, 784, 1047, 0, 784, 1047, 1319, 1568], .12, .34, 'sawtooth', .07); seq([262, 0, 330, 0, 392, 0, 523, 0, 392, 0, 523, 0, 784], .12, .4, 'triangle', .16); },
    bonusStart() { seq([392, 494, 587, 784, 587, 784, 988, 1175], .11, .32, 'triangle', .2); seq([196, 0, 294, 0, 392, 0, 494, 587], .11, .4, 'sine', .2); noise(.1, .9, .16, 600, .6, 'lowpass', 2400); },
    gold() { seq([1319, 1568, 2093, 2637, 2093, 2637, 3136], .07, .3, 'sine', .11); seq([659, 0, 1047, 0, 1319], .14, .4, 'triangle', .08); },
    cast() { noise(0, .42, .22, 500, .9, 'bandpass', 3400); tone(300, 0, .3, 'sine', .04, 900); },
    splash(big) { noise(0, big ? .7 : .4, big ? .4 : .26, 2200, .5, 'lowpass', 260); tone(big ? 110 : 180, 0, .18, 'sine', .25, 60); },
    nibble() { tone(540, 0, .05, 'sine', .09); noise(0, .08, .05, 1500, 2); },
    bite() { tone(988, 0, .1, 'square', .1); tone(1319, .1, .1, 'square', .1); tone(1568, .2, .2, 'square', .1); },
    strike() { noise(0, .12, .25, 1800, 1, 'bandpass', 600); tone(220, 0, .2, 'triangle', .22, 440); },
    ratchet() { noise(0, .014, .11, 3400, 5); tone(1900, 0, .012, 'square', .02); },
    drag() { noise(0, .05, .1, 4200, 6); },
    warn() { tone(1245, 0, .07, 'sine', .11); },
    snap() { tone(1500, 0, .2, 'sawtooth', .22, 120); noise(0, .15, .3, 3000, 1); tone(196, .2, .5, 'triangle', .16, 98); },
    lose() { tone(330, 0, .25, 'triangle', .16, 233); tone(233, .22, .4, 'triangle', .16, 147); },
    weigh() { tone(620 + Math.random() * 80, 0, .03, 'triangle', .06); },
    land(big) { seq(big ? [523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093] : [523, 659, 784, 1047], .09, .3, 'triangle', .2); seq(big ? [262, 330, 392, 523, 392, 523, 659, 784, 1047] : [262, 330, 392, 523], .09, .34, 'sine', .14); }
  };
})();
