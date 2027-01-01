// Motor, pneus, efeitos e música, tudo sintetizado com WebAudio.
const Sound = {
  on: true, ctx: null,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = this.ctx = new A(), gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.master = gain(this.on ? .5 : 0, c.destination);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; this.lp = lp;
    this.eng = gain(0, this.master); lp.connect(this.eng);
    this.osc = ['sawtooth', 'square', 'sawtooth'].map((t, i) => { const o = c.createOscillator(); o.type = t; o.detune.value = i * 9; o.connect(gain([.5, .25, .4][i], lp)); o.start(); return o; });
    const b = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = gain(0, this.master); s.connect(fl).connect(g); s.start(); return g; };
    this.skid = loop('bandpass', 1900, 5); this.wind = loop('lowpass', 900, .5); this.dirt = loop('lowpass', 260, 1);
    this.mus = gain(0, this.master); this.beat = 0; this.next = c.currentTime + .1;
  },
  set(on) { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? .5 : 0, this.ctx.currentTime, .03); },
  // v: 0..1.25, skid/dirt/nitro: 0..1
  drive(live, v, skid, dirt, nitro) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, gear = Math.min(4, Math.floor(v * 5)), rpm = .42 + .58 * (v * 5 - gear) * (gear < 4 ? 1 : .55) + gear * .05;
    this.osc.forEach((o, i) => o.frequency.setTargetAtTime([1, .5, 2][i] * (48 + rpm * 84) * (this.pitch || 1), t, .05));
    this.lp.frequency.setTargetAtTime(380 + rpm * 900 + nitro * 1500, t, .05);
    const s = (g, x) => g.gain.setTargetAtTime(live ? x : 0, t, .06);
    s(this.eng, .13 + nitro * .05); s(this.skid, skid * .22); s(this.wind, v * v * .09 + nitro * .22); s(this.dirt, dirt * .6);
  },
  tone(f, dur, type = 'square', vol = .2, to = f, at = 0, out = this.master) {
    if (!this.ctx) return;
    const c = this.ctx, t = Math.max(c.currentTime, at), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  },
  hiss(dur, vol, f, at = 0, out = this.master) {
    if (!this.ctx) return;
    const c = this.ctx, t = Math.max(c.currentTime, at), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = f > 3000 ? 'highpass' : 'lowpass'; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * .5, dur + .02);
  },
  crash(p) { this.hiss(.35, .7 * p, 700); this.tone(110, .25, 'triangle', .5 * p, 40); },
  music(play) {
    if (!this.ctx) return;
    const c = this.ctx, step = 60 / 132 / 4, hz = n => 440 * 2 ** ((n - 69) / 12);
    this.mus.gain.setTargetAtTime(play ? .5 : 0, c.currentTime, .1);
    if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    // ré menor com sétimas, baixo sincopado
    const ch = [[38, [60, 65, 69]], [43, [59, 65, 69]], [36, [59, 64, 67]], [45, [61, 64, 67]]];
    const lead = [[74, 0, 77, 0, 76, 74, 0, 72], [71, 0, 74, 0, 77, 0, 76, 0], [76, 0, 79, 0, 76, 72, 0, 71], [73, 0, 76, 0, 79, 0, 76, 73]];
    while (this.next < c.currentTime + .15) {
      const b = this.beat++, s = b % 16, bar = (b >> 4) % 4, [root, notes] = ch[bar], t = this.next, m = this.mus;
      if ([0, 3, 6, 8, 11, 14].includes(s)) this.tone(hz(root + (s === 6 || s === 14 ? 12 : 0)), .17, 'triangle', .5, undefined, t, m);
      if ([2, 5, 10, 13].includes(s)) for (const n of notes) this.tone(hz(n), .1, 'sawtooth', .05, undefined, t, m);
      if (s % 8 === 0) this.tone(130, .13, 'sine', .7, 42, t, m);
      if (s % 8 === 4) this.hiss(.12, .25, 3200, t, m);
      if (s % 2 === 0) this.hiss(.03, .1, 8000, t, m);
      if ((b >> 6) % 2 && s % 2 === 0 && lead[bar][s / 2]) this.tone(hz(lead[bar][s / 2]), .2, 'square', .07, undefined, t, m);
      this.next += step;
    }
  },
};
