/* ==========================================================================
   sprites_sea.js — Γραφικά της θάλασσας του 2.2: αχινός, μέδουσα, λαγοκέφαλος
   (φουσκώνει), καρχαρίας, δελφίνι (+ πορτρέτο), χελώνα, ψαράκια, καΐκι,
   φύκια, αμφορέας, αστερίας, κοχύλια. Όλα ζωγραφισμένα με κώδικα.
   ========================================================================== */
(function () {
  const S = Sprites, c32 = U.c32, Pix = U.Pix, R = U.ramp;

  // ---------------------------------------------------------- Αχινός -------
  S.urchin = function () {
    const w = 32, h = 22, p = new Pix(w, h), cx = 16, cy = 15;
    const spine = c32('#1a1024'), spine2 = c32('#4a2c5a');
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 25) * Math.PI, L = 9 + (i % 3) * 2.5;
      p.line(cx, cy, Math.round(cx + Math.cos(a) * (L + 4)), Math.round(cy + Math.sin(a) * (L + 2)), i % 2 ? spine : spine2);
    }
    for (const a of [0.15, -0.15, 3.0, 3.3]) p.line(cx, cy, Math.round(cx + Math.cos(a) * 14), Math.round(cy + Math.sin(a) * 5), spine);
    p.ellipse(cx, cy, 7.5, 6, 0, (x, y, u, v) => (u < -0.3 && v < -0.2) ? c32('#8a5aa8') : v > 0.4 ? c32('#1e1028') : c32('#4a2a62'));
    for (let i = 0; i < 7; i++) p.set(cx - 5 + i * 2, cy - 4 + (i % 2), c32('#c9a0e6'));
    p.rect(cx - 9, h - 2, 18, 2, c32('#0e0814'));
    return { c: p.commit(), ax: cx, ay: h - 1 };
  };

  // ---------------------------------------------------------- Μέδουσα ------
  function jelly(f) {
    const w = 26, h = 34, p = new Pix(w, h), cx = 13, sq = f ? 0.8 : 0;
    const B = R(['#a8327a', '#e05aa8', '#ff8fcf', '#ffd2ec']);
    for (let t = 0; t < 5; t++) {
      const x0 = 6 + t * 3.4;
      for (let k = 0; k < 18 - (t % 2) * 4; k++) p.set(Math.round(x0 + Math.sin(k * 0.55 + t + f * 1.6) * 1.6), 12 + k + (f ? 1 : 0), k % 4 ? c32('#f0a0d4') : c32('#b8407e'));
    }
    p.ellipse(cx, 9 + sq, 11 - sq * 1.5, 8 - sq, 0, (x, y, u, v) => y > 11 + sq ? 0 : (u < -0.3 && v < -0.2) ? B[3] : v > 0.3 ? B[1] : B[2]);
    p.rect(3, 11, 21, 2, B[0]);
    p.set(8, 5, c32('#ffffff')); p.set(9, 4, c32('#ffffff'));
    p.outline(c32('#5a0f3c'));
    return p.commit();
  }

  // ------------------------------------------------ Λαγοκέφαλος (puffer) ---
  S.pufferSmall = function () {
    const w = 26, h = 18, p = new Pix(w, h);
    const Y = R(['#7a5a12', '#c49a2a', '#efc94a', '#fff0a0']);
    p.line(3, 4, 6, 9, Y[1]); p.line(3, 14, 6, 9, Y[1]); p.line(3, 4, 3, 14, Y[1]); p.rect(4, 7, 3, 5, Y[2]);    // ουρά
    p.ellipse(15, 9, 9, 6.5, 0, (x, y, u, v) => v > 0.35 ? c32('#fff6dc') : (u < -0.2 && v < -0.2) ? Y[3] : Y[2]);
    for (const [x, y] of [[12, 6], [15, 5], [18, 7], [11, 9], [14, 8]]) p.set(x, y, c32('#6a4a10'));
    p.rect(19, 6, 3, 3, c32('#ffffff')); p.set(20, 7, c32('#101018'));
    p.set(23, 10, c32('#7a2a20'));
    p.line(14, 12, 16, 14, Y[1]);
    p.outline(c32('#3a2408'));
    return { c: p.commit(), ax: 14, ay: 9 };
  };
  S.pufferBig = function () {
    const w = 52, h = 52, p = new Pix(w, h), cx = 26, cy = 26;
    const Y = R(['#7a5a12', '#c49a2a', '#efc94a', '#fff0a0']);
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, r0 = 16, r1 = 24 + (i % 2) * 1.5;
      p.line(Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0), Math.round(cx + Math.cos(a) * r1), Math.round(cy + Math.sin(a) * r1), i % 2 ? c32('#5a3a0a') : c32('#8a6418'));
    }
    p.ellipse(cx, cy, 18, 18, 0, (x, y, u, v) => v > 0.45 ? c32('#fff6dc') : (u < -0.35 && v < -0.3) ? Y[3] : v > 0.2 ? Y[1] : Y[2]);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 6 + (i % 4) * 2.6; p.set(Math.round(cx + Math.cos(a) * r), Math.round(cy - 3 + Math.sin(a) * r * 0.7), c32('#6a4a10')); }
    p.rect(cx + 7, cy - 8, 5, 5, c32('#ffffff')); p.rect(cx + 9, cy - 7, 2, 3, c32('#101018'));
    p.ellipse(cx + 15, cy + 3, 2.5, 2, c32('#a0302a'));
    p.line(cx + 6, cy - 11, cx + 12, cy - 10, c32('#5a3a0a'));        // θυμωμένο φρύδι
    p.outline(c32('#3a2408'));
    return { c: p.commit(), ax: cx, ay: cy };
  };

  // --------------------------------------------------------- Καρχαρίας -----
  S.shark = function () {
    const w = 64, h = 26, p = new Pix(w, h), cy = 13;
    const G = R(['#2a3a52', '#4a5f7e', '#6f86a6', '#a6b8d0']);
    // ουρά (δεξιά) και πτερύγια
    p.line(52, cy, 62, 2, G[1]); p.line(52, cy, 62, 24, G[1]);
    for (let y = 3; y < 24; y++) { const x0 = 56 + Math.abs(y - cy) * 0.5; p.rect(Math.round(x0), y, Math.max(1, 63 - Math.round(x0) - 1), 1, G[1]); }
    for (let i = 0; i < 10; i++) p.rect(26 + i, 1 + Math.round(i * 0.55), 10 - i, 1, G[0]);          // ραχιαίο
    p.line(22, cy + 5, 30, cy + 11, G[0]); p.line(23, cy + 5, 28, cy + 10, G[1]);
    p.ellipse(30, cy, 27, 7.2, 0, (x, y, u, v) => v > 0.25 ? c32('#eef2f7') : (v < -0.4) ? G[2] : G[1]);
    p.ellipse(6, cy + 1, 6, 4, 0, (x, y, u, v) => v > 0.2 ? c32('#eef2f7') : G[1]);          // ρύγχος
    p.rect(9, cy - 3, 2, 2, c32('#0a0e16')); p.set(9, cy - 3, c32('#ffffff'));
    for (let i = 0; i < 4; i++) p.line(17 + i * 2, cy - 2, 16 + i * 2, cy + 2, G[0]);              // βράγχια
    p.line(4, cy + 3, 12, cy + 3, c32('#7a1020'));
    for (let x = 5; x < 12; x += 2) p.set(x, cy + 2, c32('#ffffff'));
    p.outline(c32('#141c2a'));
    return { c: p.commit(), ax: 0, ay: cy };
  };

  // ---------------------------------------------------------- Δελφίνι ------
  function dolphin(mood, bob) {
    const w = 72, h = 68, p = new Pix(w, h), cy = 46 + bob;
    const D = R(['#1e4c78', '#2f6fa8', '#4a92cc', '#86c0ea']);
    // ουρά
    p.line(10, cy - 1, 3, cy - 8, D[1]); p.line(10, cy - 1, 2, cy + 6, D[1]); p.rect(2, cy - 8, 3, 14, D[1]);
    p.line(11, cy - 1, 4, cy - 6, D[2]);
    // ραχιαίο
    for (let i = 0; i < 9; i++) p.rect(30 + i, cy - 9 - Math.round((8 - i) * 0.9), Math.max(1, 9 - i), 1, D[0]);
    p.ellipse(34, cy, 24, 8.5, 0, (x, y, u, v) => v > 0.25 ? c32('#e8f2fa') : (u < 0.2 && v < -0.35) ? D[3] : D[2]);
    p.ellipse(60, cy + 2, 8, 3.6, 0, (x, y, u, v) => v > 0.1 ? c32('#e8f2fa') : D[2]);              // ρύγχος
    p.line(36, cy + 5, 31, cy + 12, D[1]); p.line(37, cy + 5, 33, cy + 11, D[0]);                     // πλευρικό
    // μάτι + χαμόγελο
    if (mood === 'happy') { p.line(50, cy - 2, 52, cy - 4, c32('#0a1a2a')); p.line(52, cy - 4, 54, cy - 2, c32('#0a1a2a')); }
    else { p.rect(51, cy - 3, 3, 3, c32('#0a1a2a')); p.set(51, cy - 3, c32('#ffffff')); }
    if (mood === 'angry') p.line(49, cy - 6, 55, cy - 4, c32('#0a1a2a'));
    p.line(54, cy + 3, 66, cy + 3, c32('#1a3a5a'));
    if (mood !== 'angry') p.set(55, cy + 2, c32('#1a3a5a'));
    p.outline(c32('#0f2a44'));
    return p.commit();
  }
  function dolphinPortrait(mood, talk) {
    const w = 32, h = 32, p = new Pix(w, h);
    const D = R(['#1e4c78', '#2f6fa8', '#4a92cc', '#86c0ea']);
    p.ellipse(14, 18, 14, 12, 0, (x, y, u, v) => v > 0.35 ? c32('#e8f2fa') : (u < -0.2 && v < -0.3) ? D[3] : D[2]);
    p.ellipse(27, 22, 6, 4.5, 0, (x, y, u, v) => v > 0.1 ? c32('#e8f2fa') : D[2]);
    if (mood === 'smile') { p.line(15, 13, 17, 11, c32('#0a1a2a')); p.line(17, 11, 19, 13, c32('#0a1a2a')); }
    else { p.rect(16, 11, 4, 4, c32('#0a1a2a')); p.rect(16, 11, 2, 2, c32('#ffffff')); }
    if (mood === 'angry') p.line(14, 8, 21, 10, c32('#0a1a2a'));
    if (talk) { p.rect(21, 24, 9, 3, c32('#7a1a2a')); p.rect(22, 24, 7, 1, c32('#ffffff')); }
    else p.line(20, 24, 31, 24, c32('#1a3a5a'));
    p.ellipse(9, 22, 2.5, 1.6, c32('#ff9ac0'));
    p.outline(c32('#0f2a44'));
    return p.commit();
  }

  // ----------------------------------------------------------- Χελώνα ------
  S.turtleFrames = function () {
    const out = [];
    for (let f = 0; f < 2; f++) {
      const w = 48, h = 30, p = new Pix(w, h);
      const G = R(['#2f4a1e', '#4f7a2e', '#7aa84a', '#b4d886']), Sk = R(['#5a6a3a', '#8a9a5a', '#b0be78', '#d8e2a8']);
      const fl = f ? 4 : -3;
      p.ellipse(14, 22 + fl * 0.5, 7, 3, Sk[1]); p.ellipse(34, 22 - fl * 0.5, 9, 3.2, Sk[1]);            // πτερύγια
      p.ellipse(42, 14, 5.5, 4.5, 0, (x, y, u, v) => v < -0.3 ? Sk[3] : Sk[2]);                          // κεφάλι
      p.rect(44, 12, 2, 2, c32('#101018'));
      p.ellipse(24, 14, 15, 9, 0, (x, y, u, v) => v > 0.55 ? c32('#e6d29a') : (u < -0.3 && v < -0.3) ? G[3] : G[2]);
      for (const [x, y] of [[18, 11], [24, 9], [30, 11], [21, 16], [27, 16]]) { p.rect(x - 2, y - 1, 5, 3, G[1]); p.set(x, y, G[3]); }
      p.ellipse(15, 8 - fl * 0.4, 6, 2.4, Sk[1]); p.ellipse(33, 7 + fl * 0.4, 5, 2.2, Sk[1]);
      p.outline(c32('#1c2a10'));
      out.push(p.commit());
    }
    return out;
  };

  S.fishFrames = function () {
    const K = [['#ff7a3a', '#ffd0a0'], ['#3ab8e8', '#d0f2ff'], ['#f2d43a', '#fff4b8'], ['#c8d4e0', '#ffffff']];
    return K.map(([a, b]) => {
      const p = new Pix(16, 10);
      p.line(1, 2, 4, 5, c32(a)); p.line(1, 8, 4, 5, c32(a)); p.rect(1, 3, 2, 5, c32(a));
      p.ellipse(9, 5, 6, 3.4, 0, (x, y, u, v) => v < -0.3 ? c32(b) : c32(a));
      p.set(12, 4, c32('#101018'));
      p.outline(c32('#1a2030'));
      return p.commit();
    });
  };

  // ------------------------------------------------------------ Καΐκι ------
  S.kaiki = function () {
    const w = 128, h = 92, p = new Pix(w, h), wl = 78;
    const WD = R(['#4a2c18', '#6e4627', '#9a6a3a', '#c79a5c']);
    // κατάρτι, σημαία
    p.rect(62, 0, 3, 66, WD[1]); p.rect(62, 0, 1, 66, WD[3]); p.rect(61, 0, 5, 2, c32('#f2c14e'));
    // ελληνική σημαία: 9 λωρίδες (μπλε πρώτη), καντόνι με λευκό σταυρό
    const FB = c32('#0d5eaf'), FW = c32('#ffffff'), fx = 65, fy = 2, sh = 3, fw = 40;
    for (let i = 0; i < 9; i++) for (let x = 0; x < fw; x++) {
      const wave = Math.round(Math.sin(x * 0.22) * 1.2);
      p.rect(fx + x, fy + i * sh + wave, 1, sh, i % 2 ? FW : FB);
    }
    for (let x = 0; x < 15; x++) {
      const wave = Math.round(Math.sin(x * 0.22) * 1.2);
      p.rect(fx + x, fy + wave, 1, 15, FB);
      if (x === 6 || x === 7 || x === 8) p.rect(fx + x, fy + wave, 1, 15, FW);
      p.rect(fx + x, fy + 6 + wave, 1, 3, FW);
    }
    // καμπίνα
    p.rect(40, 44, 30, 20, c32('#f4f1ea')); p.rect(40, 44, 30, 3, c32('#1d58b8')); p.rect(44, 50, 7, 6, c32('#7fb4e8')); p.rect(56, 50, 7, 6, c32('#7fb4e8'));
    // γάστρα με ανυψωμένη πλώρη και πρύμνη
    for (let x = 4; x < 124; x++) {
      const t = (x - 4) / 119, top = Math.round(64 - Math.pow(Math.abs(t - 0.5) * 2, 3) * 22), bot = Math.round(wl + 6 - Math.pow(Math.abs(t - 0.5) * 2, 2.5) * 14);
      for (let y = top; y <= bot; y++) {
        let col = y < top + 3 ? c32('#c23b2a') : y < top + 6 ? c32('#f6d84a') : y < top + 10 ? c32('#1d58b8') : c32('#f4f1ea');
        if (y > wl - 2) col = c32('#2e5f8a');
        if (y === top) col = WD[3];
        p.set(x, y, col);
      }
    }
    p.rect(14, 58, 3, 6, WD[1]); p.rect(110, 54, 3, 8, WD[1]);
    p.outline(c32('#2b170c'));
    return { c: p.commit(), ax: 64, ay: wl + 16 };
  };

  // ------------------------------------------------- Διακοσμητικά βυθού ----
  S.seaweed = function (seed) {
    const w = 22, h = 64, p = new Pix(w, h), rng = U.rng(seed * 9 + 2);
    const G = R(['#0f4a32', '#1f7a4a', '#3aa864', '#7ad88e']);
    for (let s = 0; s < 3; s++) {
      const x0 = 5 + s * 6, len = 34 + rng() * 26, ph = rng() * 6;
      for (let y = 0; y < len; y++) {
        const x = x0 + Math.sin(y * 0.18 + ph) * 2.4;
        p.rect(Math.round(x), h - 1 - y, 3, 1, y % 7 < 2 ? G[3] : s === 1 ? G[2] : G[1]);
      }
    }
    p.outline(c32('#062418'));
    return { c: p.commit(), ax: 11, ay: h - 1 };
  };
  S.amphora = function () {
    const w = 26, h = 40, p = new Pix(w, h);
    const T = R(['#6a2a14', '#a3442a', '#cf6a3e', '#f0a070']);
    p.ellipse(13, 24, 9, 12, 0, (x, y, u, v) => (u < -0.3) ? T[3] : u > 0.5 ? T[0] : T[2]);
    p.rect(9, 6, 8, 8, T[1]); p.rect(8, 4, 10, 3, T[2]);
    p.line(8, 8, 4, 14, T[1]); p.line(4, 14, 6, 18, T[1]); p.line(17, 8, 21, 14, T[1]); p.line(21, 14, 19, 18, T[1]);
    p.rect(11, 35, 4, 4, T[1]);
    for (let x = 6; x < 21; x += 3) p.set(x, 22, c32('#2a1008'));
    p.rect(5, 26, 16, 1, c32('#2a1008'));
    p.outline(c32('#2a1008'));
    return { c: p.commit(), ax: 13, ay: h - 2 };
  };
  S.starfish = function () {
    const w = 18, h = 16, p = new Pix(w, h), cx = 9, cy = 8;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; for (let r = 0; r < 8; r++) p.rect(Math.round(cx + Math.cos(a) * r) - (r < 4 ? 1 : 0), Math.round(cy + Math.sin(a) * r), r < 4 ? 3 : 2, 2, c32(r % 3 ? '#ff7a4a' : '#ffb08a')); }
    p.outline(c32('#6a1e10'));
    return { c: p.commit(), ax: 9, ay: h - 1 };
  };
  S.shells = function () {
    const w = 22, h = 10, p = new Pix(w, h);
    p.ellipse(6, 6, 5, 4, 0, (x, y, u, v) => y > 7 ? 0 : (x % 2 ? c32('#ffe6d0') : c32('#f0b89a')));
    p.ellipse(16, 7, 4, 3, 0, (x, y, u, v) => y > 8 ? 0 : (x % 2 ? c32('#fff6ea') : c32('#d8c0e8')));
    p.outline(c32('#6a4a3a'));
    return { c: p.commit(), ax: 11, ay: h - 1 };
  };

  // ------------------------------------------- Η Αγγελική κολυμπά (κροέ) ---
  // Οριζόντιο σώμα, κεφάλι μπροστά (δεξιά), μαλλιά που ακολουθούν, χέρια που κάνουν
  // απλωτές και πόδια που χτυπούν. f = 0..3
  function swimmer(f) {
    const w = 44, h = 24, p = new Pix(w, h);
    const HA = R(['#22120a', '#3b2214', '#5a361f', '#7d4d2b']), SK = R(['#c28660', '#dea67f', '#f0c49f']);
    const TOP = R(['#0b0b10', '#17171f', '#262633', '#383848']), JE = R(['#1f4380', '#2f5fa8', '#4580c8', '#6aa0e0']);
    const shoe = c32('#15151b'), cy = 12;
    const kick = [0, 2, 0, -2][f];
    // πόδια (το ένα πάνω, το άλλο κάτω, εναλλάξ)
    const legs = [[cy - 3 - kick * 0.5, JE[2]], [cy + 1 + kick * 0.5, JE[1]]];
    for (const [ly, col] of legs) {
      for (let x = 5; x < 18; x++) { const yy = Math.round(ly + (18 - x) * (ly < cy ? -0.04 : 0.04) * kick); p.rect(x, yy, 1, 3, col); p.set(x, yy, JE[3]); }
      p.rect(2, Math.round(ly) - (ly < cy ? kick > 0 ? 1 : 0 : 0), 4, 3, shoe);
    }
    // κορμός (μαύρη μπλούζα)
    p.ellipse(22, cy, 7, 4.6, 0, (x, y, u, v) => v < -0.4 ? TOP[3] : v > 0.4 ? TOP[0] : TOP[1]);
    // πίσω χέρι (κατά μήκος του σώματος)
    const back = [[25, cy + 3, 17, cy + 5], [25, cy + 3, 20, cy + 6], [25, cy + 3, 30, cy + 6], [25, cy + 3, 18, cy + 6]][f];
    p.line(back[0], back[1], back[2], back[3], SK[0]);
    // μπροστινό χέρι (απλωτή) — ζωγραφίζεται ΠΙΣΩ από το κεφάλι
    const fr = [[28, cy + 1, 43, cy + 1], [28, cy - 2, 31, cy - 10], [27, cy + 2, 20, cy + 8], [28, cy - 2, 39, cy - 8]][f];
    p.line(fr[0], fr[1], fr[2], fr[3], SK[1]); p.line(fr[0], fr[1] + 1, fr[2], fr[3] + 1, SK[0]);
    p.rect(fr[2] - 1, fr[3] - 1, 2, 2, SK[2]);
    // μαλλιά που απλώνονται πίσω πάνω στην πλάτη
    for (let i = 0; i < 13; i++) { const x = 29 - i, y = cy - 5 + Math.round(Math.sin(i * 0.7 + f * 1.4) * 1.2); p.rect(x, y, 1, 3 - (i > 9 ? 1 : 0), i % 3 ? HA[1] : HA[2]); }
    // κεφάλι (στρογγυλό, πρόσωπο προς τα εμπρός)
    p.ellipse(34, cy - 1, 5.6, 5.6, 0, (x, y, u, v) => (u > 0.2 && v < -0.2) ? SK[2] : v > 0.5 ? SK[0] : SK[1]);
    p.ellipse(32, cy - 4, 5.6, 3.6, 0, (x, y, u, v) => x > 36 ? 0 : v < -0.3 ? HA[3] : HA[1]);      // μαλλιά στην κορυφή/πίσω
    p.rect(28, cy - 3, 3, 6, HA[1]);
    // γυαλιά, μάτι, στόμα, ρουζ
    p.rect(35, cy - 3, 4, 3, c32('#121218')); p.rect(36, cy - 2, 2, 1, c32('#f1e2d6')); p.set(37, cy - 2, c32('#2a1a1a'));
    p.set(39, cy - 2, c32('#121218'));
    p.rect(37, cy + 2, 2, 1, c32('#c2506a'));
    p.set(35, cy + 1, c32('#f4a39f'));
    p.outline(c32('#1a0d12'));
    return p.commit();
  }

  // --------------------------------- Μπουκάλι με μήνυμα (special, θάλασσα) ---
  S.bottle = function () {
    const w = 32, h = 16, p = new Pix(w, h);
    const GL = R(['#1e6a5a', '#2f9a80', '#5cc8a8', '#b8f0dc']);
    p.ellipse(12, 8, 10, 5.5, 0, (x, y, u, v) => v < -0.4 ? GL[3] : v > 0.45 ? GL[0] : GL[1]);
    p.rect(21, 6, 6, 4, GL[1]); p.rect(21, 6, 6, 1, GL[3]);
    p.rect(27, 5, 3, 6, c32('#a8743a')); p.rect(27, 5, 1, 6, c32('#d8a868'));
    // το χαρτάκι μέσα
    p.rect(6, 6, 11, 4, c32('#f2e2b8')); p.rect(6, 6, 11, 1, c32('#fff6dc')); p.rect(8, 8, 7, 1, c32('#b89a60'));
    p.rect(17, 7, 4, 2, c32('#c0392b'));
    p.set(5, 4, c32('#ffffff')); p.set(6, 4, c32('#ffffff'));
    p.outline(c32('#0e2e28'));
    return { c: p.commit(), ax: 16, ay: 8 };
  };

  S.buildSea = function () {
    S.swim = [0, 1, 2, 3].map(f => { const r = swimmer(f); return { R: r, L: U.mirror(r) }; });
    S.urchinSpr = S.urchin();
    S.jellyFrames = [jelly(0), jelly(1)];
    S.pufferSmallSpr = S.pufferSmall(); S.pufferBigSpr = S.pufferBig();
    S.sharkSpr = S.shark();
    S.turtle = S.turtleFrames(); S.turtleL = S.turtle.map(U.mirror);
    S.fish = S.fishFrames(); S.fishL = S.fish.map(U.mirror);
    const fr = (m, b) => { const R0 = dolphin(m, b); return { R: R0, L: U.mirror(R0) }; };
    S.dolphin = { idle0: fr('idle', 0), idle1: fr('idle', 1), angry: fr('angry', 0), happy: fr('happy', 0), ax: 36, ay: 67 };
    S.portraits.dolphin = {
      neutral: dolphinPortrait('idle', false), talk: dolphinPortrait('idle', true),
      smile: dolphinPortrait('smile', false), smileTalk: dolphinPortrait('smile', true),
      angry: dolphinPortrait('angry', false), angryTalk: dolphinPortrait('angry', true)
    };
  };

  const DECOR = { kaiki: () => S.kaiki(), seaweed: (s) => S.seaweed(s), amphora: () => S.amphora(), starfish: () => S.starfish(), shells: () => S.shells() };
  const prev = S.decorFactory;
  S.decorFactory = function (type, seed, opt) {
    const r = DECOR[type] ? DECOR[type](seed || 1, opt) : null;
    return r || prev(type, seed, opt);
  };
})();
