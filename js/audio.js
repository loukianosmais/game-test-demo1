/* ==========================================================================
   audio.js — Ήχοι και μουσική με Web Audio (καθόλου εξωτερικά αρχεία).
   Σημείωση iPhone: αν ο διακόπτης σίγασης του κινητού είναι ενεργός,
   το Safari μπορεί να μη βγάζει ήχο. Ο ήχος ξεκλειδώνει στο πάτημα του Start.
   ========================================================================== */
(function () {
  const A = {
    ctx: null, master: null, musicGain: null, sfxGain: null, noiseBuf: null,
    vol: { music: 0.55, sfx: 0.8 }, unlocked: false, pendingTrack: null,
    track: null, timer: null, nextTime: 0, step: 0, ducked: false
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  A.init = function (vol) {
    if (vol) { A.vol.music = vol.music; A.vol.sfx = vol.sfx; }
  };

  A.unlock = function () {
    if (!A.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      A.ctx = new AC();
      A.master = A.ctx.createGain(); A.master.gain.value = 0.9; A.master.connect(A.ctx.destination);
      A.musicGain = A.ctx.createGain();
      A.musicLP = A.ctx.createBiquadFilter(); A.musicLP.type = 'lowpass'; A.musicLP.frequency.value = 20000; A.musicLP.Q.value = 0.5;
      A.musicGain.connect(A.musicLP); A.musicLP.connect(A.master);
      A.sfxGain = A.ctx.createGain(); A.sfxGain.connect(A.master);
      A.applyVolumes();
      // λευκός θόρυβος (για ηχητικά εφέ)
      const len = A.ctx.sampleRate * 1;
      A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = A.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (A.ctx.state === 'suspended') A.ctx.resume();
    A.unlocked = true;
    if (A.pendingTrack) { const t = A.pendingTrack; A.pendingTrack = null; A.playMusic(t); }
  };

  A.applyVolumes = function () {
    if (!A.ctx) return;
    const now = A.ctx.currentTime;
    A.musicGain.gain.setTargetAtTime(A.vol.music * 0.5 * (A.ducked ? 0.35 : 1), now, 0.05);
    A.sfxGain.gain.setTargetAtTime(A.vol.sfx, now, 0.02);
  };
  A.setVolume = function (kind, v) {
    A.vol[kind] = U.clamp(v, 0, 1);
    A.applyVolumes();
  };
  // Κάτω από το νερό: η μουσική "πνίγεται" (χαμηλοπερατό φίλτρο)
  A.under = false;
  A.setUnder = function (on) {
    A.under = !!on;
    if (A.musicLP && A.ctx) A.musicLP.frequency.setTargetAtTime(on ? 640 : 20000, A.ctx.currentTime, on ? 0.18 : 0.12);
  };
  A.duck = function (on) { A.ducked = on; A.applyVolumes(); };

  // ----- βασικά "όργανα" -----
  function tone(o) {
    const c = A.ctx; if (!c) return;
    const t0 = o.t || c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t0 + o.dur);
    const peak = o.gain === undefined ? 0.1 : o.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur + (o.release || 0.02));
    osc.connect(g);
    let out = g;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; }
    out.connect(o.dest || A.sfxGain);
    osc.start(t0);
    osc.stop(t0 + o.dur + (o.release || 0.02) + 0.05);
  }
  function noise(o) {
    const c = A.ctx; if (!c || !A.noiseBuf) return;
    const t0 = o.t || c.currentTime;
    const src = c.createBufferSource(); src.buffer = A.noiseBuf;
    const f = c.createBiquadFilter(); f.type = o.ftype || 'lowpass'; f.frequency.value = o.freq || 800;
    const g = c.createGain();
    g.gain.setValueAtTime(o.gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(o.dest || A.sfxGain);
    src.start(t0); src.stop(t0 + o.dur + 0.05);
  }

  const SFX = {
    jump() { tone({ type: 'square', f0: 300, f1: 640, dur: 0.12, gain: 0.07 }); },
    land() { noise({ freq: 500, dur: 0.06, gain: 0.05 }); },
    heart() {
      const t = A.ctx.currentTime;
      tone({ type: 'square', f0: 988, dur: 0.07, gain: 0.06, t });
      tone({ type: 'square', f0: 1319, dur: 0.14, gain: 0.06, t: t + 0.07 });
    },
    hurt() {
      tone({ type: 'sawtooth', f0: 440, f1: 90, dur: 0.34, gain: 0.1, lp: 1800 });
      noise({ freq: 1200, dur: 0.14, gain: 0.07 });
    },
    die() {
      const t = A.ctx.currentTime;
      [392, 349, 311, 262, 196].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.15, gain: 0.12, t: t + i * 0.15 }));
      tone({ type: 'square', f0: 98, f1: 60, dur: 0.7, gain: 0.05, t: t + 0.15 });
    },
    special() {
      const t = A.ctx.currentTime;
      [1047, 1319, 1568, 2093, 2637].forEach((f, i) => {
        tone({ type: 'square', f0: f, dur: 0.1, gain: 0.05, t: t + i * 0.075 });
        tone({ type: 'triangle', f0: f / 2, dur: 0.12, gain: 0.07, t: t + i * 0.075 });
      });
      tone({ type: 'sine', f0: 3136, dur: 0.5, gain: 0.04, t: t + 0.4 });
    },
    checkpoint() {
      const t = A.ctx.currentTime;
      tone({ type: 'sine', f0: 880, dur: 0.18, gain: 0.12, t });
      tone({ type: 'sine', f0: 1760, dur: 0.12, gain: 0.04, t });
      tone({ type: 'sine', f0: 1320, dur: 0.32, gain: 0.12, t: t + 0.12 });
      tone({ type: 'sine', f0: 2640, dur: 0.2, gain: 0.04, t: t + 0.12 });
    },
    splash() {
      noise({ freq: 900, dur: 0.35, gain: 0.12 });
      noise({ freq: 2600, ftype: 'highpass', dur: 0.18, gain: 0.05 });
      tone({ type: 'sine', f0: 380, f1: 120, dur: 0.25, gain: 0.06 });
    },
    click() { tone({ type: 'square', f0: 700, dur: 0.03, gain: 0.04 }); },
    correct() {
      const t = A.ctx.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.14, gain: 0.12, t: t + i * 0.09 }));
    },
    wrong() {
      tone({ type: 'sawtooth', f0: 200, f1: 70, dur: 0.4, gain: 0.1, lp: 900 });
      noise({ freq: 600, dur: 0.3, gain: 0.08 });
    },
    whoosh() {
      noise({ freq: 600, ftype: 'bandpass', dur: 0.7, gain: 0.09 });
      tone({ type: 'sine', f0: 200, f1: 1200, dur: 0.6, gain: 0.05 });
    },

    // σπαθί που περνά ξυστά: σφύριγμα με "Doppler"
    whiz() {
      const c = A.ctx, t = c.currentTime;
      const src = c.createBufferSource(); src.buffer = A.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 5;
      f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(650, t + 0.3);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      src.connect(f); f.connect(g); g.connect(A.sfxGain); src.start(t); src.stop(t + 0.4);
      tone({ type: 'sine', f0: 2600, f1: 700, dur: 0.26, gain: 0.04, t });
    },
    // Sensei: χτύπημα ραβδιού στο πάτωμα (ξύλο + μεταλλικός αντίλαλος)
    staff() {
      const t = A.ctx.currentTime;
      tone({ type: 'sine', f0: 140, f1: 55, dur: 0.25, gain: 0.3, t });
      noise({ freq: 1800, dur: 0.07, gain: 0.16, t });
      [880, 1320, 1760].forEach((f, i) => tone({ type: 'sine', f0: f, dur: 0.9, gain: 0.05 / (i + 1), t, release: 0.6 }));
    },
    // φόρτιση ενέργειας (ανεβαίνει)
    charge() {
      const c = A.ctx, t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.75);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(5000, t + 0.75);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      o.connect(lp); lp.connect(g); g.connect(A.sfxGain); o.start(t); o.stop(t + 0.9);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 22; lg.gain.value = 0.06;
      lfo.connect(lg); lg.connect(g.gain); lfo.start(t); lfo.stop(t + 0.9);
      noise({ freq: 2500, ftype: 'highpass', dur: 0.8, gain: 0.05, t });
    },
    // έκρηξη/κύμα ενέργειας
    blast() {
      const t = A.ctx.currentTime;
      tone({ type: 'sine', f0: 120, f1: 30, dur: 0.6, gain: 0.35, t });
      tone({ type: 'sawtooth', f0: 700, f1: 90, dur: 0.45, gain: 0.12, lp: 2400, t });
      noise({ freq: 900, dur: 0.5, gain: 0.2, t });
    },
    // χτύπημα στην Αγγελική (κρότος + γυάλινο "κράκ")
    impact() {
      const t = A.ctx.currentTime;
      tone({ type: 'square', f0: 220, f1: 40, dur: 0.3, gain: 0.2, lp: 1500, t });
      noise({ freq: 3500, ftype: 'highpass', dur: 0.14, gain: 0.18, t });
      [1568, 2093, 2637].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 0.7, dur: 0.18, gain: 0.05, t: t + 0.03 * i }));
    },
    // μεγάλη εκτόξευση (πέφτει στο βάθος)
    fling() {
      const t = A.ctx.currentTime;
      noise({ freq: 900, ftype: 'bandpass', dur: 1.4, gain: 0.16, t });
      tone({ type: 'sine', f0: 1400, f1: 180, dur: 1.3, gain: 0.08, t });
      [0, 0.18, 0.36, 0.54, 0.72].forEach((d, i) => tone({ type: 'sine', f0: 2400 - i * 280, dur: 0.12, gain: 0.04, t: t + d }));
    },
    // βαριά προσγείωση μετά την εκτόξευση
    crash() {
      const t = A.ctx.currentTime;
      tone({ type: 'sine', f0: 110, f1: 40, dur: 0.35, gain: 0.35, t });
      noise({ freq: 700, dur: 0.3, gain: 0.2, t });
      tone({ type: 'triangle', f0: 523, f1: 392, dur: 0.12, gain: 0.07, t: t + 0.08 });
    },
    blip() { tone({ type: 'square', f0: 820, dur: 0.02, gain: 0.025 }); },
    blipLow() { tone({ type: 'triangle', f0: 300, dur: 0.035, gain: 0.07 }); },
    complete() {
      const t = A.ctx.currentTime;
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.12, gain: 0.05, t: t + i * 0.1 }));
    }
  };
  A.sfx = function (name) {
    if (!A.ctx || !A.unlocked || A.vol.sfx <= 0) return;
    try { SFX[name] && SFX[name](); } catch (e) { /* αγνόησε */ }
  };

  // ----- Μουσική (χαλαρό loop, δική μου σύνθεση με κώδικα) -----
  const TRACKS = {
    day: {
      bpm: 88,
      bars: [
        { bass: 45, pad: [57, 60, 64, 69] }, { bass: 41, pad: [53, 57, 60, 65] },
        { bass: 48, pad: [55, 60, 64, 67] }, { bass: 43, pad: [55, 59, 62, 67] },
        { bass: 45, pad: [57, 60, 64, 69] }, { bass: 41, pad: [53, 57, 60, 65] },
        { bass: 38, pad: [57, 62, 65, 69] }, { bass: 40, pad: [52, 59, 64, 71] }
      ],
      arp: [0, 2, 1, 3, 2, 3, 1, 2],
      melody: [
        [0, 81, 3], [4, 84, 2], [6, 81, 2], [8, 79, 3], [12, 76, 2], [14, 79, 2],
        [16, 77, 3], [20, 81, 2], [22, 84, 2], [24, 81, 4], [30, 76, 2],
        [32, 79, 3], [36, 84, 2], [38, 86, 2], [40, 88, 3], [44, 86, 2], [46, 84, 2],
        [48, 81, 3], [52, 79, 2], [54, 76, 2], [56, 74, 2], [58, 72, 2], [60, 69, 4]
      ]
    },
    night: {
      bpm: 78,
      bars: [
        { bass: 50, pad: [54, 57, 61, 62] },
        { bass: 47, pad: [57, 59, 62, 66] },
        { bass: 43, pad: [55, 59, 62, 66] },
        { bass: 45, pad: [55, 57, 62, 64] },
        { bass: 50, pad: [54, 57, 61, 62] },
        { bass: 47, pad: [57, 59, 62, 66] },
        { bass: 52, pad: [55, 59, 62, 64] },
        { bass: 45, pad: [55, 57, 61, 64] }
      ],
      arp: [0, 2, 1, 3, 2, 3, 1, 2],
      melody: [
        [0, 81, 3], [4, 78, 2], [6, 81, 2], [8, 83, 3], [12, 81, 2], [14, 78, 2],
        [16, 78, 3], [20, 76, 1], [21, 78, 1], [22, 83, 2], [24, 81, 4], [30, 76, 2],
        [32, 81, 3], [36, 86, 2], [38, 83, 2], [40, 81, 3], [44, 78, 2], [46, 81, 2],
        [48, 83, 3], [52, 79, 2], [54, 76, 2], [56, 78, 2], [58, 81, 2], [60, 85, 4]
      ]
    }
  };

  // Δραματική / αγχωτική μουσική για τον Master Sensei: παλμός, πρίμο tremolo,
  // μειωμένες συγχορδίες και τριτόνος. 16άρια (σε 4 ανά beat).
  TRACKS.tense = {
    tense: true, bpm: 126,
    roots: [33, 33, 34, 33, 40, 39, 34, 32],       // A, A, Bb, A, E, Eb, Bb, Ab  (μπάσο ανά μπάρα)
    chords: [[57, 60, 63, 66], [57, 60, 63, 66], [58, 61, 64, 67], [57, 60, 63, 69], [56, 59, 64, 68], [55, 59, 63, 66], [58, 62, 65, 68], [56, 60, 64, 67]],
    mel: [[0, 81], [3, 82], [6, 81], [8, 78], [12, 76], [16, 81], [19, 82], [22, 85], [24, 84], [28, 78], [32, 88], [35, 87], [38, 85], [40, 82], [44, 81], [48, 76], [52, 77], [56, 78], [60, 82]]
  };
  function scheduleTense(tr, step, t) {
    const sd = 60 / tr.bpm / 4;
    const bar = Math.floor(step / 16) % tr.roots.length, s = step % 16, ch = tr.chords[bar], root = tr.roots[bar];
    const d = A.musicGain;
    // μπάσο ostinato (κάθε 16άρι, τονισμένο ανά beat)
    tone({ type: 'sawtooth', f0: hz(root + (s % 8 === 6 ? 12 : 0)), dur: sd * 0.85, gain: s % 4 === 0 ? 0.13 : 0.075, attack: 0.004, release: 0.05, lp: 520, t, dest: d });
    // καρδιοχτύπι (lub-dub)
    if (s === 0 || s === 8) tone({ type: 'sine', f0: 95, f1: 42, dur: 0.16, gain: 0.34, t, dest: d });
    if (s === 3 || s === 11) tone({ type: 'sine', f0: 80, f1: 40, dur: 0.12, gain: 0.2, t, dest: d });
    // ταμπούρο σε κάθε 2ο beat
    if (s === 4 || s === 12) noise({ freq: 1500, ftype: 'bandpass', dur: 0.09, gain: 0.07, t, dest: d });
    // συγχορδία-"stab" με tremolo πρίμων χορδών
    if (s === 0) ch.forEach(m => tone({ type: 'sawtooth', f0: hz(m), dur: sd * 11, gain: 0.03, attack: 0.25, release: 0.5, lp: 1300, t, dest: d }));
    if (s % 2 === 0) tone({ type: 'square', f0: hz(ch[(s >> 1) % 4] + 24), dur: sd * 1.2, gain: 0.018, attack: 0.004, release: 0.04, lp: 3000, t, dest: d });
    // μελωδία (ψιθυριστή, μικρές δευτέρες)
    const ms = step % 64;
    for (const [ss, m] of tr.mel) if (ss === ms) {
      tone({ type: 'triangle', f0: hz(m), dur: sd * 3, gain: 0.07, attack: 0.01, release: 0.3, t, dest: d });
      tone({ type: 'sine', f0: hz(m - 12), dur: sd * 3, gain: 0.05, attack: 0.01, release: 0.3, t, dest: d });
    }
    // ανεβαίνων θόρυβος στο τέλος κάθε τέταρτης μπάρας
    if (bar % 4 === 3 && s >= 8) noise({ freq: 2000 + (s - 8) * 700, ftype: 'highpass', dur: sd * 1.1, gain: 0.025 + (s - 8) * 0.006, t, dest: d });
  }

  // Σχολείο (2.1): ζωηρό, λίγο αγχωμένο — λά ελάσσονα, γρήγορος παλμός
  TRACKS.school = {
    bpm: 114,
    bars: [
      { bass: 45, pad: [57, 60, 64, 69] }, { bass: 41, pad: [53, 57, 60, 65] },
      { bass: 48, pad: [55, 60, 64, 67] }, { bass: 43, pad: [55, 59, 62, 67] },
      { bass: 45, pad: [57, 60, 64, 69] }, { bass: 41, pad: [53, 57, 60, 65] },
      { bass: 38, pad: [53, 57, 62, 65] }, { bass: 40, pad: [52, 56, 59, 64] }
    ],
    arp: [0, 2, 1, 3, 2, 3, 1, 2],
    melody: [
      [0, 76, 2], [2, 76, 1], [3, 79, 2], [5, 81, 2], [8, 77, 2], [10, 77, 1], [11, 81, 2], [13, 84, 2],
      [16, 79, 2], [18, 79, 1], [19, 84, 2], [21, 83, 2], [24, 79, 2], [26, 74, 2], [28, 79, 4],
      [32, 76, 2], [34, 76, 1], [35, 79, 2], [37, 81, 2], [40, 84, 3], [44, 81, 2], [46, 77, 2],
      [48, 74, 2], [50, 77, 2], [52, 81, 2], [54, 77, 2], [56, 76, 2], [58, 80, 2], [60, 81, 4]
    ]
  };

  // Ιαπωνικό (1.2): πεντατονική κλίμακα Hirajoshi (La Σι Ντο Μι Φα), κότο, ταΐκο, σακουχάτσι
  TRACKS.jp = {
    jp: true, bpm: 96,
    roots: [45, 45, 41, 40, 45, 45, 41, 40],
    scale: [69, 71, 72, 76, 77, 81, 83, 84],
    mel: [[0, 76, 2], [2, 72, 1], [3, 71, 1], [4, 69, 4], [8, 72, 2], [10, 76, 2], [12, 77, 2], [14, 76, 2],
      [16, 81, 3], [19, 77, 1], [20, 76, 2], [22, 72, 2], [24, 71, 2], [26, 69, 2], [28, 71, 4],
      [32, 76, 2], [34, 77, 1], [35, 76, 1], [36, 72, 4], [40, 69, 2], [42, 72, 2], [44, 76, 2], [46, 77, 2],
      [48, 81, 2], [50, 77, 2], [52, 76, 2], [54, 72, 2], [56, 71, 2], [58, 69, 2], [60, 69, 4]],
    arp: [0, 2, 3, 2, 4, 3, 2, 1]
  };
  function pluck(m, sd, gain, t) {
    tone({ type: 'triangle', f0: hz(m), dur: sd * 2.2, gain, attack: 0.003, release: 0.35, lp: 3200, t, dest: A.musicGain });
    tone({ type: 'sine', f0: hz(m + 12), dur: sd * 0.9, gain: gain * 0.45, attack: 0.002, release: 0.12, t, dest: A.musicGain });
  }
  function scheduleJP(tr, step, t) {
    const sd = 60 / tr.bpm / 2;
    const bar = Math.floor(step / 8) % tr.roots.length, s = step % 8, d = A.musicGain;
    // δράμα (μπάσο) και ταΐκο
    if (s === 0) {
      tone({ type: 'sine', f0: hz(tr.roots[bar]), dur: sd * 7.5, gain: 0.15, attack: 0.05, release: 0.5, t, dest: d });
      tone({ type: 'sine', f0: 120, f1: 45, dur: 0.28, gain: 0.34, t, dest: d });
      noise({ freq: 300, ftype: 'lowpass', dur: 0.12, gain: 0.08, t, dest: d });
    }
    if (s === 4 && bar % 2 === 1) tone({ type: 'sine', f0: 100, f1: 50, dur: 0.18, gain: 0.2, t, dest: d });
    if (bar % 4 === 3 && s >= 5) tone({ type: 'sine', f0: 105, f1: 48, dur: 0.12, gain: 0.16, t, dest: d });
    // κότο: αρπίσματα
    pluck(tr.scale[tr.arp[s]] - 12 + (bar % 2 ? 0 : 0), sd, 0.05, t);
    // μελωδία (σακουχάτσι: ήπιο σινουσοειδές με λίγο αέρα + κότο)
    const ms = step % 64;
    for (const [ss, m, dd] of tr.mel) if (ss === ms) {
      tone({ type: 'sine', f0: hz(m), f1: hz(m), dur: sd * dd, gain: 0.085, attack: 0.07, release: 0.4, t, lp: 2600, dest: d });
      noise({ freq: 2500, ftype: 'bandpass', dur: sd * dd * 0.9, gain: 0.012, t, dest: d });
      pluck(m, sd, 0.045, t);
    }
  }

  // Συναισθηματικό (κολλάζ): αργά, μουσικό κουτί + ζεστά pad, Ντο μείζονα
  TRACKS.tender = {
    bpm: 60, bell: true, soft: true,
    bars: [
      { bass: 48, pad: [60, 64, 67, 72] }, { bass: 43, pad: [59, 62, 67, 71] },
      { bass: 45, pad: [57, 60, 64, 69] }, { bass: 41, pad: [57, 60, 65, 69] },
      { bass: 48, pad: [60, 64, 67, 72] }, { bass: 43, pad: [59, 62, 67, 71] },
      { bass: 41, pad: [57, 60, 65, 69] }, { bass: 43, pad: [59, 62, 67, 71] }
    ],
    arp: [0, 1, 2, 3, 2, 1, 2, 1],
    melody: [
      [0, 79, 3], [4, 76, 2], [6, 79, 2], [8, 74, 3], [12, 79, 2], [14, 83, 2],
      [16, 81, 3], [20, 79, 2], [22, 76, 2], [24, 77, 3], [28, 81, 2], [30, 84, 2],
      [32, 84, 3], [36, 79, 2], [38, 76, 2], [40, 74, 2], [42, 76, 2], [44, 79, 4],
      [48, 81, 3], [52, 77, 2], [54, 79, 2], [56, 79, 2], [58, 74, 2], [60, 72, 4]
    ]
  };

  // Μυστικό δωμάτιο «???»: spooky — χαμηλό drone, δευτέρες/τριτόνος, παλμός, αέρας, μακρινή καμπάνα
  TRACKS.spooky = {
    spooky: true, bpm: 56,
    roots: [38, 38, 37, 38, 36, 38, 37, 34],               // Ρε, Ρε, Ντο#, Ρε, Ντο, Ρε, Ντο#, Σιb
    pads: [[50, 51], [50, 56], [49, 50], [50, 53], [48, 54], [50, 51], [49, 55], [46, 52]],
    mel: [[0, 74], [3, 73], [6, 77], [16, 70], [19, 69], [22, 73], [24, 74], [32, 74], [35, 80], [38, 77], [40, 73], [48, 70], [51, 71], [54, 68], [58, 74]]
  };
  function scheduleSpooky(tr, step, t) {
    const sd = 60 / tr.bpm / 2, d = A.musicGain;
    const bar = Math.floor(step / 8) % tr.roots.length, s = step % 8;
    if (s === 0) {
      const f = hz(tr.roots[bar]);
      tone({ type: 'sawtooth', f0: f, dur: sd * 7.6, gain: 0.07, attack: 1.2, release: 1.2, lp: 260, t, dest: d });
      tone({ type: 'sawtooth', f0: f * 1.007, dur: sd * 7.6, gain: 0.06, attack: 1.4, release: 1.2, lp: 240, t, dest: d });
      tone({ type: 'sine', f0: f * 0.5, dur: sd * 7.8, gain: 0.12, attack: 0.9, release: 1.0, t, dest: d });
      tr.pads[bar].forEach(m => tone({ type: 'sine', f0: hz(m), dur: sd * 7.4, gain: 0.03, attack: 1.8, release: 1.6, lp: 900, t, dest: d }));
      noise({ freq: 500 + (bar % 3) * 250, ftype: 'bandpass', dur: sd * 7, gain: 0.03, t, dest: d });     // αέρας
    }
    // καρδιοχτύπι (αργό)
    if (s === 0 || s === 4) tone({ type: 'sine', f0: 72, f1: 38, dur: 0.22, gain: s === 0 ? 0.2 : 0.14, t, dest: d });
    if (s === 1 || s === 5) tone({ type: 'sine', f0: 62, f1: 36, dur: 0.16, gain: 0.1, t, dest: d });
    // μακρινή καμπάνα (αρμονικά ανώμαλα) κάθε 4 μπάρες
    if (bar % 4 === 2 && s === 0) {
      const f = hz(50);
      [[1, 0.05], [2.76, 0.028], [5.4, 0.015]].forEach(([k, g]) => tone({ type: 'sine', f0: f * k, dur: sd * 7, gain: g, attack: 0.004, release: 2.2, t, dest: d }));
    }
    // κρύα νότα μουσικού κουτιού (μικρή δευτέρα / τριτόνος)
    const ms = step % 64;
    for (const [ss, m] of tr.mel) if (ss === ms) {
      tone({ type: 'sine', f0: hz(m), dur: sd * 2.2, gain: 0.05, attack: 0.004, release: 1.3, t, dest: d });
      tone({ type: 'triangle', f0: hz(m + 12), dur: sd * 1.4, gain: 0.018, attack: 0.003, release: 0.9, t, dest: d });
    }
    // ψίθυρος: λεπτός θόρυβος που σβήνει
    if (s === 6 && bar % 2 === 1) noise({ freq: 5200, ftype: 'highpass', dur: sd * 1.6, gain: 0.012, t, dest: d });
  }

  // Αιγαίο: λαούτο/μαντολίνο (πλεκτά), ρυθμός νησιώτικου χορού, αρμονική ελάσσονα με μείζονα δεσπόζουσα
  TRACKS.aegean = {
    aegean: true, bpm: 116,
    // ρίζες μπάσου ανά μπάρα (Ρε ελάσσονας, Ντο, Σολ ελάσσονας, Λα (μείζονα))
    bass: [38, 38, 36, 38, 43, 43, 45, 38],
    ch: [[62, 65, 69], [62, 65, 69], [60, 64, 67], [62, 65, 69], [62, 67, 70], [62, 67, 70], [61, 64, 69], [62, 65, 69]],
    // μελωδία (βήμα, νότα, διάρκεια σε βήματα) ανά 64 βήματα
    mel: [[0, 74, 2], [2, 77, 1], [3, 76, 1], [4, 74, 2], [6, 73, 2], [8, 74, 4], [14, 69, 1], [15, 70, 1],
      [16, 72, 2], [18, 76, 1], [19, 74, 1], [20, 72, 2], [22, 70, 2], [24, 69, 6],
      [32, 70, 2], [34, 74, 1], [35, 72, 1], [36, 70, 2], [38, 69, 2], [40, 67, 4], [46, 69, 1], [47, 70, 1],
      [48, 73, 2], [50, 74, 2], [52, 77, 2], [54, 76, 1], [55, 74, 1], [56, 73, 2], [58, 69, 2], [60, 74, 4]]
  };
  function pluck(f, t, dur, gain, d) {
    tone({ type: 'sawtooth', f0: f, dur, gain: gain * 0.5, attack: 0.003, release: 0.06, lp: 2600, t, dest: d });
    tone({ type: 'triangle', f0: f, dur: dur * 1.2, gain, attack: 0.003, release: 0.12, t, dest: d });
  }
  function scheduleAegean(tr, step, t) {
    const sd = 60 / tr.bpm / 2, d = A.musicGain, under = A.under;
    const bar = Math.floor(step / 8) % tr.bass.length, s = step % 8;
    // μπάσο
    if (s === 0 || s === 4) tone({ type: 'sine', f0: hz(tr.bass[bar] + (s === 4 ? 7 : 0)), dur: sd * 3, gain: 0.15, attack: 0.01, release: 0.2, t, dest: d });
    // συγχορδία (στακάτο) στα off-beats
    if (s === 2 || s === 6 || (s === 3 && bar % 2)) tr.ch[bar].forEach((m, i) => pluck(hz(m - 12), t + i * 0.012, sd * 1.2, 0.04, d));
    // ρυθμός (ντέφι / νταούλι)
    if (!under) {
      if (s === 0 || s === 3 || s === 4) tone({ type: 'sine', f0: s === 3 ? 120 : 95, f1: 50, dur: 0.1, gain: 0.11, t, dest: d });
      if (s === 2 || s === 6) noise({ freq: 5200, ftype: 'highpass', dur: 0.05, gain: 0.022, t, dest: d });
    } else if (s === 0) noise({ freq: 380, ftype: 'lowpass', dur: sd * 6, gain: 0.03, t, dest: d });      // κύμα
    // μελωδία με τρεμόλο μαντολίνου
    const ms = step % 64;
    for (const [ss, m, dur] of tr.mel) if (ss === ms) {
      const n = Math.max(1, Math.round(dur * 2));
      for (let k = 0; k < n; k++) pluck(hz(m), t + k * (sd * dur / n), sd * dur / n * 1.5, 0.07, d);
    }
  }
  function scheduleStep(tr, step, t) {
    if (tr.aegean) return scheduleAegean(tr, step, t);
    if (tr.spooky) return scheduleSpooky(tr, step, t);
    if (tr.tense) return scheduleTense(tr, step, t);
    if (tr.jp) return scheduleJP(tr, step, t);
    const stepDur = 60 / tr.bpm / 2;
    const bar = Math.floor(step / 8) % tr.bars.length;
    const s8 = step % 8;
    const ch = tr.bars[bar];
    // μπάσο και pad στην αρχή της μπάρας
    if (s8 === 0) {
      tone({ type: 'sine', f0: hz(ch.bass), dur: stepDur * 7, gain: 0.16, attack: 0.04, release: 0.4, t, dest: A.musicGain });
      ch.pad.forEach(m => tone({ type: 'triangle', f0: hz(m), dur: stepDur * 7.5, gain: 0.032, attack: 0.5, release: 0.8, t, lp: 1500, dest: A.musicGain }));
    }
    if (s8 === 4) tone({ type: 'sine', f0: hz(ch.bass), dur: stepDur * 3, gain: 0.07, attack: 0.03, release: 0.3, t, dest: A.musicGain });
    // αρπέζια
    const an = ch.pad[tr.arp[s8]] + 12;
    tone({ type: 'triangle', f0: hz(an), dur: stepDur * 1.4, gain: 0.055, attack: 0.008, release: 0.25, t, dest: A.musicGain });
    // απαλό "hi-hat"
    if (!tr.soft && s8 % 2 === 1) noise({ freq: 7000, ftype: 'highpass', dur: 0.04, gain: 0.012, t, dest: A.musicGain });
    // μελωδία
    const ms = step % 64;
    for (const [s, m, d] of tr.melody) {
      if (s === ms) {
        tone({ type: 'sine', f0: hz(m), dur: stepDur * d, gain: 0.075, attack: 0.02, release: 0.35, t, dest: A.musicGain });
        tone({ type: 'triangle', f0: hz(m), dur: stepDur * d * 0.8, gain: 0.025, attack: 0.02, release: 0.3, t, lp: 2400, dest: A.musicGain });
        if (tr.bell) tone({ type: 'sine', f0: hz(m + 12), dur: stepDur * 1.6, gain: 0.03, attack: 0.002, release: 0.6, t, dest: A.musicGain });
      }
    }
  }

  A.playMusic = function (name) {
    if (!A.ctx) { A.pendingTrack = name; return; }
    if (A.track === TRACKS[name] && A.timer) return;
    A.stopMusic();
    const tr = TRACKS[name]; if (!tr) return;
    A.track = tr; A.step = 0; A.nextTime = A.ctx.currentTime + 0.15;
    const tick = () => {
      if (!A.ctx || A.ctx.state !== 'running') return;
      const stepDur = 60 / tr.bpm / (tr.tense ? 4 : 2);
      while (A.nextTime < A.ctx.currentTime + 0.3) {
        scheduleStep(tr, A.step, A.nextTime);
        A.nextTime += stepDur; A.step++;
      }
    };
    A.timer = setInterval(tick, 50);
  };
  A.stopMusic = function () {
    if (A.timer) clearInterval(A.timer);
    A.timer = null; A.track = null;
  };

  document.addEventListener('visibilitychange', () => {
    if (!A.ctx) return;
    if (document.hidden) A.ctx.suspend();
    else if (A.unlocked) A.ctx.resume();
  });

  window.GameAudio = A;
})();
