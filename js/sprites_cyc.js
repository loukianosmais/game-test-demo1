/* ==========================================================================
   sprites_cyc.js — Γραφικά του 2.2 «Φολέγανδρος»: κυκλαδίτικο έδαφος (πλακόστρωτο,
   ασπρισμένα σπίτια, βράχος, άμμος, μουράγιο), διακοσμητικά (μπουκαμβίλια,
   μπλε πόρτες, γλάστρες, ελιά, Παναγία), φραγκοσυκιά (εμπόδιο), γάτες, χάπι.
   Όλα ζωγραφισμένα με κώδικα.
   ========================================================================== */
(function () {
  const S = Sprites, c32 = U.c32, Pix = U.Pix, R = U.ramp;
  const OUT = c32('#2a2438');

  const WH = R(['#a9b3d0', '#d3d9ea', '#f1eee6', '#ffffff']);           // ασβέστης: σκιά → φως
  const BL = R(['#12397a', '#1d58b8', '#3b82e0', '#7db4f5']);           // μπλε Κυκλάδων
  const TERRA = R(['#7a3a22', '#a8532f', '#cf7344', '#eb9a62']);
  const LEAF = R(['#1c4f2a', '#2c7a3c', '#47a64c', '#86d26c']);
  const MAG = R(['#8a0f55', '#c21a77', '#ec3e9a', '#ff8fcb']);
  const WOOD = R(['#4a2c18', '#6e4627', '#9a6a3a', '#c79a5c']);

  // ------------------------------------------------------- Έδαφος ----------
  // style: 'pave' πλακόστρωτο πάνω σε ασπρισμένο τοίχο · 'hill' ξερό χώμα και βράχος
  //        'rock' βράχος/κοίτη · 'sand' άμμος · 'pier' ξύλινο μουράγιο
  S.terrainCyc = function (tx, ty, nb, depth, ch, style) {
    const T = 32, p = new Pix(T, T), wx0 = tx * T, wy0 = ty * T;
    const h = (x, y, s) => U.hash((wx0 + x) >> 1, (wy0 + y) >> 1, s);
    const top = !nb.u;
    if (ch === 'B') style = 'house';
    if (ch === 'G') style = 'rock';
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const n = h(x, y, 5), wx = wx0 + x, wy = wy0 + y;
      let col;
      if (style === 'house' || style === 'pave') {
        const house = style === 'house';
        // ασβεστωμένος τοίχος με ανεπαίσθητες ανωμαλίες
        col = n < 0.12 ? WH[1] : n > 0.93 ? WH[3] : WH[2];
        if (!nb.r && x >= T - 4) col = WH[1];
        if (!nb.l && x < 2) col = WH[3];
        if (!nb.d && y >= T - 3) col = WH[0];
        if (house) {
          if (top) { if (y < 3) col = WH[3]; else if (y < 6) col = WH[1]; }
          const bw = (wy % 16 === 15) && ((wx >> 5) + (wy >> 4)) % 3 === 0;      // σπάνιες γραμμές πέτρας
          if (bw) col = WH[1];
        } else {
          if (top) {                       // πλακόστρωτο: πλάκες με άσπρους αρμούς
            if (y < 9) {
              const row = y < 5 ? 0 : 1, off = row ? 11 : 0, jx = (wx + off) % 22;
              const joint = jx === 0 || y === 4 || y === 8;
              col = joint ? c32('#f4f1ea') : (U.hash((wx + off) / 22 | 0, row + wy0, 9) < 0.5 ? c32('#c9c4b8') : c32('#d6d1c4'));
              if (!joint && y === 0) col = c32('#ffffff');
              if (!joint && y === 7) col = c32('#aaa497');
            } else if (y === 9) col = WH[0];
          } else {
            if (depth >= 2) col = n < 0.88 ? WH[1] : WH[0];
            else if (depth === 1 && y > 18) col = WH[1];
            if (depth >= 1 && (wy % 16) === 0) col = WH[1];
          }
        }
      } else if (style === 'hill') {
        const earth = ['#b08a52', '#c9a468', '#dcbb7e', '#8d6a3c'].map(c32), rock = ['#5a5148', '#7a6f62', '#968a79', '#4a4239'].map(c32);
        if (top && y < 9 + ((h(x, 0, 2) * 3) | 0)) {
          col = n < 0.18 ? earth[3] : n > 0.78 ? earth[2] : earth[1];
          if (y === 0) col = earth[2];
          if (y > 5 && n > 0.5) col = earth[0];
        } else {
          col = n < 0.07 ? rock[3] : n > 0.93 ? rock[2] : rock[1];
          const course = (wy % 16) === 15 || ((wx + (Math.floor(wy / 16) % 2) * 20) % 40) === 0;
          if (course) col = rock[3];
          if (!nb.l && x < 3) col = rock[2];
          if (!nb.r && x > T - 4) col = rock[0];
        }
      } else if (style === 'rock') {
        const rock = ['#3f4c5e', '#5b6a7e', '#7c8ba0', '#2e394a'].map(c32);
        col = n < 0.2 ? rock[3] : n > 0.84 ? rock[2] : rock[1];
        if (((wy + ((wx >> 3) * 7)) % 16) === 0 && n > 0.25) col = rock[3];
        if (!nb.r && x > T - 4) col = rock[3];
        if (top && y < 3) col = rock[2];
      } else if (style === 'sand') {
        const sand = ['#bf9d5e', '#d8b974', '#ecd195', '#f5e2b0'].map(c32);
        const rip = Math.sin((wx * 0.22) + Math.sin(wy * 0.35) * 1.4) > 0.55;
        col = n < 0.18 ? sand[0] : n > 0.86 ? sand[3] : sand[1];
        if (rip && depth === 0 && y > 2) col = sand[2];
        if (top && y < 3) col = sand[3];
        if (!top && depth >= 2) col = n < 0.35 ? sand[0] : sand[1];
      } else if (style === 'pier') {
        // σανίδες + δοκοί από κάτω
        if (y < 12) {
          col = (wx % 16) === 0 ? WOOD[0] : n < 0.2 ? WOOD[1] : n > 0.85 ? WOOD[3] : WOOD[2];
          if (y === 0) col = WOOD[3];
          if (y === 11) col = WOOD[0];
        } else if (y < 15) col = WOOD[1];
        else { p.set(x, y, 0); continue; }
        if ((wx % 16) === 8 && y >= 1 && y < 11 && n > 0.3) col = WOOD[1];
      }
      p.set(x, y, col);
    }
    if (style === 'house' && U.hash(tx, ty, 21) < 0.55) {
      const wy1 = top ? 11 : 6, X0 = 9 + ((U.hash(tx, ty, 22) * 5) | 0);
      p.rect(X0 - 4, wy1, 3, 13, BL[1]); p.rect(X0 + 11, wy1, 3, 13, BL[1]);                 // παντζούρια
      p.rect(X0, wy1, 11, 13, WH[3]); p.rect(X0 + 1, wy1 + 1, 9, 11, c32('#2c3f63'));
      p.rect(X0 + 1, wy1 + 1, 9, 4, c32('#4a6a9a')); p.rect(X0 + 5, wy1 + 1, 1, 11, WH[3]);
      p.rect(X0 - 1, wy1 + 13, 13, 2, WH[1]);
    }
    // περίγραμμα μόνο στις ελεύθερες άκρες
    const edge = c32(style === 'sand' ? '#8d6e3a' : style === 'hill' || style === 'rock' ? '#2a2018' : style === 'pier' ? '#2b170c' : '#7f8aab');
    for (let i = 0; i < T; i++) {
      if (!nb.u && style !== 'pier') p.set(i, 0, edge);
      if (!nb.d && style !== 'pier') p.set(i, T - 1, edge);
      if (!nb.l) p.set(0, i, edge);
      if (!nb.r) p.set(T - 1, i, edge);
    }
    if (style === 'pier') for (let i = 0; i < T; i++) { p.set(i, 0, c32('#e0b878')); p.set(i, 14, c32('#2b170c')); }
    return p.commit();
  };

  // ------------------------------------------------ Φραγκοσυκιά (εμπόδιο) ---
  S.cactusTile = function () {
    const p = new Pix(32, 32);
    const G = R(['#1d5a30', '#2f8445', '#4cae55', '#8bd86e']);
    function pad(cx, cy, rx, ry) {
      p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => (u < -0.35 && v < 0.1) ? G[3] : v > 0.45 || u > 0.7 ? G[0] : (U.hash(x, y, 4) < 0.1 ? G[2] : G[1]));
    }
    pad(16, 24, 7.2, 6); pad(9, 14, 5, 6.2); pad(22.5, 13, 5.2, 6.4); pad(15, 6.2, 4, 4.6);
    // αγκάθια και φρούτα
    for (const [x, y] of [[9, 12], [7, 16], [11, 15], [22, 11], [25, 15], [20, 15], [15, 5], [17, 8], [13, 23], [19, 26], [16, 21]]) { p.set(x, y, c32('#fff6d0')); p.set(x, y - 1, c32('#fff6d0')); }
    for (const [x, y] of [[9, 8], [14, 2], [24, 8]]) { p.ellipse(x, y, 2.2, 2.7, 0, (xx, yy, u, v) => u < -0.2 && v < 0 ? c32('#ff7ab0') : v > 0.4 ? c32('#a8184f') : c32('#e0307c')); }
    p.outline(c32('#10301c'));
    return { c: p.commit(), ax: 16, ay: 31 };
  };

  // --------------------------------------------------- Διακοσμητικά --------
  S.bougainvillea = function (seed) {
    const w = 52, h = 78, p = new Pix(w, h), rng = U.rng(seed * 31 + 7);
    // κλαδιά που ανεβαίνουν στον τοίχο
    p.rect(24, 54, 3, 24, WOOD[1]); p.rect(24, 54, 1, 24, WOOD[2]);
    const blobs = [];
    for (let i = 0; i < 26; i++) { const t = i / 25, r = 4.5 + rng() * 4.5, lim = 26 - r - 3; blobs.push([26 + Math.max(-lim, Math.min(lim, (rng() - 0.5) * 38 * (0.35 + 0.65 * Math.sin(t * 3.1)))), Math.max(r + 2, 62 - t * 56 + (rng() - 0.5) * 8), r]); }
    for (const [cx, cy, r] of blobs) p.ellipse(cx, cy, r, r * 0.85, 0, (x, y, u, v) => (v < -0.3 && u < 0.2) ? LEAF[3] : v > 0.4 ? LEAF[0] : U.hash(x, y, 8) < 0.25 ? LEAF[2] : LEAF[1]);
    for (let i = 0; i < 46; i++) {
      const b = blobs[(rng() * blobs.length) | 0], x = b[0] + (rng() - 0.5) * b[2] * 2, y = b[1] + (rng() - 0.5) * b[2] * 1.6;
      const c = rng() < 0.3 ? MAG[3] : rng() < 0.6 ? MAG[2] : MAG[1];
      p.rect(Math.round(x), Math.round(y), 2, 2, c); p.set(Math.round(x) + 1, Math.round(y), MAG[0]);
    }
    p.outline(c32('#2a0f24'));
    return { c: p.commit(), ax: 26, ay: h - 1 };
  };

  S.blueDoor = function (seed) {
    const w = 34, h = 58, p = new Pix(w, h);
    p.rect(2, 4, 30, h - 4, WH[3]); p.rect(2, 4, 30, 2, WH[2]);                          // κάσα
    p.rect(5, 8, 24, h - 8, BL[1]);
    p.rect(5, 8, 24, 2, BL[3]); p.rect(5, 8, 2, h - 8, BL[2]); p.rect(27, 8, 2, h - 8, BL[0]);
    for (const [y0, hh] of [[13, 16], [33, 20]]) { p.rect(9, y0, 16, hh, BL[2]); p.rect(9, y0, 16, 1, BL[3]); p.rect(9, y0 + hh - 1, 16, 1, BL[0]); p.rect(9, y0, 1, hh, BL[3]); p.rect(24, y0, 1, hh, BL[0]); }
    p.rect(23, 34, 2, 3, c32('#f2c14e'));
    p.rect(0, h - 4, w, 4, WH[2]); p.rect(0, h - 4, w, 1, WH[3]); p.rect(0, h - 1, w, 1, WH[0]);   // σκαλί
    p.rect(11, 0, 12, 4, BL[2]); p.rect(11, 0, 12, 1, BL[3]);                                         // φεγγίτης-αψίδα
    p.outline(c32('#6f7ba0'));
    return { c: p.commit(), ax: 17, ay: h - 1 };
  };

  S.shutterWindow = function (seed) {
    const w = 44, h = 46, p = new Pix(w, h);
    p.rect(11, 4, 22, 34, WH[3]); p.rect(13, 6, 18, 30, c32('#2c3f63')); p.rect(13, 6, 18, 8, c32('#46628f'));
    p.rect(13, 6, 3, 8, c32('#8fb4dd')); p.rect(21, 6, 1, 30, WH[3]); p.rect(13, 20, 18, 1, WH[3]);
    // ανοιχτά παντζούρια
    for (const x0 of [1, 33]) {
      p.rect(x0, 3, 10, 36, BL[1]); p.rect(x0, 3, 10, 1, BL[3]); p.rect(x0, 3, 1, 36, BL[2]); p.rect(x0 + 9, 3, 1, 36, BL[0]);
      for (let y = 7; y < 36; y += 4) p.rect(x0 + 2, y, 6, 1, BL[0]);
    }
    p.rect(9, 38, 26, 3, WH[2]); p.rect(9, 38, 26, 1, WH[3]);                                          // πρεβάζι
    // γλάστρες στο πρεβάζι
    for (const x0 of [12, 26]) { p.rect(x0, 33, 6, 5, TERRA[2]); p.rect(x0, 33, 6, 1, TERRA[3]); p.rect(x0 + 1, 29, 4, 4, LEAF[1]); p.set(x0 + 2, 28, MAG[2]); p.set(x0 + 4, 29, MAG[3]); }
    p.outline(c32('#6f7ba0'));
    return { c: p.commit(), ax: 22, ay: h - 1 };
  };

  S.flowerPots = function (seed) {
    const w = 38, h = 30, p = new Pix(w, h), rng = U.rng(seed + 3);
    [[4, 14, 10], [15, 8, 14], [27, 16, 9]].forEach(([x0, hh, ww], i) => {
      const y0 = h - 1 - hh;
      p.rect(x0, y0 + 6, ww, hh - 6, TERRA[2]); p.rect(x0, y0 + 6, ww, 2, TERRA[3]); p.rect(x0 + ww - 3, y0 + 8, 3, hh - 8, TERRA[1]);
      p.rect(x0 - 1, y0 + 4, ww + 2, 3, TERRA[3]);
      for (let k = 0; k < 14; k++) p.set(x0 + 1 + (rng() * (ww - 2) | 0), y0 + (rng() * 5 | 0), LEAF[1 + (rng() * 3 | 0)]);
      p.ellipse(x0 + ww / 2, y0 + 1, ww / 2 + 1, 4, 0, (x, y, u, v) => v < -0.2 ? LEAF[3] : LEAF[1]);
      for (let k = 0; k < 5; k++) { const fx = x0 + 1 + (rng() * (ww - 2) | 0), fy = y0 - 2 + (rng() * 4 | 0); p.rect(fx, fy, 2, 2, i === 1 ? MAG[2] : (i === 0 ? c32('#ff4a3d') : c32('#ffffff'))); }
    });
    p.outline(c32('#3a1f16'));
    return { c: p.commit(), ax: 19, ay: h - 1 };
  };

  S.tavernaTable = function (seed) {
    const w = 64, h = 38, p = new Pix(w, h);
    // καρέκλες ψάθινες
    for (const x0 of [3, 47]) {
      p.rect(x0 + 1, 12, 2, 24, WOOD[1]); p.rect(x0 + 11, 22, 2, 14, WOOD[1]); p.rect(x0 + 1, 12, 2, 6, WOOD[2]);
      p.rect(x0, 22, 14, 3, c32('#d9b25c')); p.rect(x0, 22, 14, 1, c32('#f2d48a'));
      p.rect(x0 + 1, 10, 3, 10, BL[1]);
    }
    // τραπέζι με καρό τραπεζομάντιλο
    p.rect(30, 24, 3, 14, WOOD[1]); p.rect(19, 36, 25, 2, WOOD[0]);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 44; x++) p.set(10 + x, 18 + y, ((x >> 2) + (y >> 1)) % 2 ? BL[2] : WH[3]);
    p.rect(10, 22, 44, 1, BL[0]);
    for (let i = 0; i < 6; i++) p.rect(10 + i * 8 + 1, 23, 6, 1, i % 2 ? BL[1] : WH[2]);
    // ποτήρι νερό, καράφα και λεμόνι
    p.rect(20, 12, 4, 6, c32('#bfe6f4')); p.rect(20, 12, 4, 1, c32('#ffffff')); p.rect(21, 14, 2, 4, c32('#7fc2e6'));
    p.rect(34, 10, 5, 8, c32('#e8f3fa')); p.rect(35, 9, 3, 1, c32('#e8f3fa')); p.rect(35, 13, 3, 5, c32('#4aa3d8'));
    p.ellipse(46, 16, 3, 2.2, c32('#f6d84a'));
    p.outline(c32('#33261a'));
    return { c: p.commit(), ax: 32, ay: h - 1 };
  };

  // Παραδοσιακή κυκλαδίτικη ταβέρνα: πρόσοψη, κληματαριά, τραπεζάκια, ταμπέλα, χταπόδια στον ήλιο
  const TAV = [
    { sh: R(['#0f4a3a', '#1f7a5c', '#38a57c', '#7fd6ad']), ch: ['#1d58b8', '#e8c13a'], sign: 'ΤΑΒΕΡΝΑ' },          // πράσινα παντζούρια
    { sh: BL, ch: ['#c23b2a', '#2f9a5a'], sign: 'ΤΑΒΕΡΝΑ' },                                                   // μπλε
    { sh: R(['#6a2a14', '#a3442a', '#cf6a3e', '#f0a070']), ch: ['#1d58b8', '#ffffff'], sign: 'ΟΥΖΕΡΙ' },         // κεραμιδί
    { sh: BL, ch: ['#e8c13a', '#1d58b8'], sign: 'ΨΑΡΟΤΑΒΕΡΝΑ' }                                               // για την παραλία
  ];
  S.tavernaFront = function (seed) {
    const V = TAV[(seed - 1) % TAV.length], SH = V.sh;
    const w = 148, h = 104, p = new Pix(w, h), rng = U.rng(seed * 53 + 11), base = h - 1;
    // κτίριο
    p.rect(6, 22, 92, 82, WH[2]); p.rect(6, 22, 92, 3, WH[3]); p.rect(90, 25, 8, 79, WH[1]);
    p.rect(2, 18, 100, 5, WH[3]); p.rect(2, 22, 100, 1, WH[1]);                                           // στηθαίο
    // πόρτα (δίφυλλη) και παράθυρο με παντζούρια
    p.rect(14, 56, 22, 48, SH[1]); p.rect(14, 56, 22, 2, SH[3]); p.rect(24, 58, 2, 46, SH[0]);
    for (const y0 of [62, 80]) { p.rect(16, y0, 7, 14, SH[2]); p.rect(27, y0, 7, 14, SH[2]); }
    p.rect(12, 52, 26, 4, WH[3]);
    p.rect(52, 52, 26, 24, c32('#2c3f63')); p.rect(52, 52, 26, 8, c32('#4a6a9a')); p.rect(64, 52, 2, 24, WH[3]);
    for (const x0 of [42, 78]) { p.rect(x0, 50, 10, 28, SH[1]); p.rect(x0, 50, 10, 1, SH[3]); for (let y = 54; y < 76; y += 4) p.rect(x0 + 2, y, 6, 1, SH[0]); }
    p.rect(40, 76, 50, 3, WH[3]);
    // ταμπέλα
    const txt = V.sign, tw = Font.width(txt, 1) + 10, sx = Math.round(52 - tw / 2);
    p.rect(sx, 30, tw, 13, WH[3]); p.rect(sx, 30, tw, 1, c32('#ffffff')); p.rect(sx, 42, tw, 1, WH[0]);
    p.rect(sx + 1, 31, 1, 11, SH[1]); p.rect(sx + tw - 2, 31, 1, 11, SH[1]);
    // κληματαριά: δοκάρια, στύλοι, φύλλα, σταφύλια
    p.rect(92, 34, 54, 3, WOOD[2]); p.rect(92, 37, 54, 1, WOOD[0]);
    for (let x = 96; x < 146; x += 9) p.rect(x, 31, 2, 6, WOOD[1]);
    for (const x of [100, 141]) { p.rect(x, 37, 3, 67, WOOD[1]); p.rect(x, 37, 1, 67, WOOD[3]); }
    for (let i = 0; i < 70; i++) {
      const x = 90 + rng() * 58, y = 27 + rng() * 12 + (rng() < 0.25 ? rng() * 18 : 0);
      const c = rng() < 0.25 ? LEAF[3] : rng() < 0.5 ? LEAF[2] : LEAF[1];
      p.rect(Math.round(x), Math.round(y), 3, 2, c); p.set(Math.round(x) + 1, Math.round(y) + 2, LEAF[0]);
    }
    for (const [gx, gy] of [[108, 42], [127, 44], [136, 41]]) for (let k = 0; k < 6; k++) p.rect(gx + (k % 3) * 2 - (k > 2 ? -1 : 0), gy + (k > 2 ? 2 : 0) + (k === 5 ? 2 : 0), 2, 2, k % 2 ? c32('#7a2a8a') : c32('#a650b8'));
    // σκοινί με χταπόδια που στεγνώνουν
    for (let x = 104; x < 140; x++) p.set(x, 52 + Math.round(Math.sin((x - 104) / 36 * Math.PI) * 2), c32('#cfd6e6'));
    for (const ox of [111, 127]) {
      const oy = 54 + Math.round(Math.sin((ox - 104) / 36 * Math.PI) * 2);
      p.ellipse(ox, oy + 3, 3.4, 3.2, 0, (x, y, u, v) => v < -0.3 ? c32('#f2b6b0') : c32('#d9837b'));
      for (let t = 0; t < 6; t++) { const lx = ox - 3 + t * 1.3; for (let k = 0; k < 9; k++) p.set(Math.round(lx + Math.sin(k * 0.8 + t) * 0.8), oy + 6 + k, k % 3 ? c32('#d9837b') : c32('#b8605a')); }
    }
    // τραπεζάκια με καρό και πολύχρωμες καρέκλες
    for (const [tx, ci] of [[112, 0], [131, 1]]) {
      const cc = R(['#000000', V.ch[ci], V.ch[ci], '#ffffff'].map((c, i) => i === 0 ? '#2a2438' : c));
      for (const cx of [tx - 9, tx + 8]) {
        p.rect(cx, 82, 2, 22, c32(V.ch[ci])); p.rect(cx - 1, 92, 6, 2, c32('#d9b25c')); p.rect(cx + 4, 94, 1, 10, c32(V.ch[ci]));
      }
      p.rect(tx, 92, 2, 12, WOOD[1]);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 16; x++) p.set(tx - 7 + x, 88 + y, ((x >> 1) + y) % 2 ? c32(V.ch[0] === '#ffffff' ? '#1d58b8' : '#c23b2a') : WH[3]);
      p.rect(tx - 7, 91, 16, 1, WH[0]);
      p.rect(tx - 3, 84, 2, 4, c32('#bfe6f4')); p.rect(tx + 2, 85, 3, 3, c32('#f6d84a'));
    }
    // γλάστρες με βασιλικό στην είσοδο
    for (const x0 of [4, 38]) { p.rect(x0, 92, 9, 12, TERRA[2]); p.rect(x0 - 1, 90, 11, 3, TERRA[3]); p.ellipse(x0 + 4, 87, 6, 4.5, 0, (x, y, u, v) => v < -0.2 ? LEAF[3] : LEAF[1]); }
    // σκαλοπάτι
    p.rect(0, 100, 100, 4, WH[1]); p.rect(0, 100, 100, 1, WH[3]);
    p.outline(c32('#6f7ba0'));
    const c = p.commit();
    // γράμματα ταμπέλας
    c.getContext('2d').drawImage(Font.sprite(txt, '#173f86', null, 1), sx + 5, 33);
    return { c, ax: 52, ay: base };
  };

  S.olive = function (seed, size) {
    const sc = size || 1, w = Math.round(76 * sc), h = Math.round(84 * sc), p = new Pix(w, h), rng = U.rng(seed * 17 + 5);
    const cx = w / 2;
    // στριφτός κορμός
    const bark = R(['#2b2018', '#4a3a2e', '#6f5a48', '#98826a']);
    for (let y = h - 1; y > h * 0.42; y--) {
      const t = (h - y) / h, off = Math.sin(t * 7 + seed) * 4 * t, wd = 7 + (1 - t) * 7;
      for (let x = Math.round(cx + off - wd / 2); x < cx + off + wd / 2; x++) {
        const f = (x - (cx + off - wd / 2)) / wd;
        p.set(x, y, f < 0.28 ? bark[3] : f > 0.75 ? bark[0] : ((y + x) % 7 === 0 ? bark[0] : bark[1]));
      }
    }
    const L = R(['#445a40', '#6a8a5c', '#93b384', '#c3d9b0']);
    const clumps = [];
    for (let i = 0; i < 12; i++) { const r = (8 + rng() * 9) * sc, lim = w / 2 - r * 1.05 - 2; clumps.push([cx + (rng() * 2 - 1) * lim, Math.max(r * 0.75 + 2, h * 0.28 + (rng() - 0.3) * h * 0.3), r]); }
    for (const [x, y, r] of clumps) p.ellipse(x, y, r, r * 0.72, 0, (xx, yy, u, v) => v < -0.35 && u < 0.3 ? L[3] : v > 0.4 ? L[0] : U.hash(xx, yy, 6) < 0.3 ? L[2] : L[1]);
    for (const [x, y, r] of clumps) for (let k = 0; k < 6; k++) p.set(Math.round(x + (rng() - 0.5) * r * 1.6), Math.round(y + (rng() - 0.5) * r), L[3]);
    p.outline(c32('#1f2a1d'));
    return { c: p.commit(), ax: cx, ay: h - 1 };
  };

  // Η Παναγία: ασπρισμένη εκκλησία με μπλε τρούλο και καμπαναριό
  S.panagia = function () {
    const w = 132, h = 112, p = new Pix(w, h);
    // κυρίως κτίριο
    p.rect(14, 52, 78, 59, WH[2]); p.rect(14, 52, 78, 3, WH[3]); p.rect(86, 52, 6, 59, WH[1]); p.rect(14, 108, 78, 3, WH[1]);
    // σκαλιά
    p.rect(8, 106, 90, 5, WH[2]); p.rect(4, 109, 98, 3, WH[1]);
    // τρούλος
    p.ellipse(52, 52, 22, 20, 0, (x, y, u, v) => y > 52 ? 0 : (u < -0.35 && v < -0.1) ? BL[3] : v > 0.5 || u > 0.75 ? BL[0] : BL[1]);
    p.rect(30, 50, 44, 4, WH[3]); p.rect(30, 53, 44, 1, WH[0]);
    p.rect(51, 22, 2, 10, WH[3]); p.rect(47, 25, 10, 2, WH[3]);                           // σταυρός
    p.rect(50, 30, 4, 4, WH[2]);
    // καμπαναριό
    p.rect(92, 30, 24, 80, WH[2]); p.rect(92, 30, 24, 3, WH[3]); p.rect(110, 33, 6, 77, WH[1]);
    p.rect(98, 38, 12, 16, c32('#2b3550')); p.rect(98, 38, 12, 2, WH[0]);                // άνοιγμα καμπάνας
    p.rect(101, 44, 6, 7, c32('#e6b840')); p.rect(102, 51, 4, 1, c32('#8a6a1a'));
    p.rect(90, 28, 28, 4, WH[3]);
    p.rect(101, 16, 2, 12, WH[3]); p.rect(98, 19, 8, 2, WH[3]);                          // σταυρός καμπαναριού
    for (let i = 0; i < 3; i++) p.rect(95 + i * 8, 28 - 3, 6, 3, WH[2]);
    // πόρτα με αψίδα και παράθυρα
    p.rect(40, 80, 24, 29, BL[1]); p.ellipse(52, 80, 12, 9, 0, (x, y) => y < 80 ? BL[1] : 0); p.rect(40, 80, 2, 29, BL[2]); p.rect(62, 80, 2, 29, BL[0]);
    p.rect(51, 76, 2, 33, BL[0]);
    for (const x0 of [20, 70]) { p.rect(x0, 66, 8, 14, c32('#2c3f63')); p.rect(x0, 66, 8, 1, WH[3]); p.rect(x0 + 3, 66, 2, 14, WH[3]); p.rect(x0 - 1, 80, 10, 2, WH[3]); }
    p.rect(14, 52, 2, 56, WH[3]);
    p.outline(c32('#6f7ba0'));
    return { c: p.commit(), ax: 52, ay: h - 1 };
  };

  S.stoneWallLow = function () {
    const w = 32, h = 16, p = new Pix(w, h);
    p.rect(0, 2, w, 14, WH[2]); p.rect(0, 0, w, 4, WH[3]); p.rect(0, 4, w, 1, WH[1]); p.rect(0, 14, w, 2, WH[1]);
    for (const x of [6, 17, 27]) p.rect(x, 6, 1, 8, WH[1]);
    p.outline(c32('#7f8aab'));
    return { c: p.commit(), ax: 16, ay: h - 1 };
  };
  S.clothesLine = function (seed) {
    const w = 80, h = 56, p = new Pix(w, h);
    p.rect(2, 4, 2, 52, WOOD[1]); p.rect(76, 4, 2, 52, WOOD[1]);
    for (let x = 4; x < 76; x++) p.set(x, 8 + Math.round(Math.sin((x - 4) / 72 * Math.PI) * 5), c32('#cfd6e6'));
    const cl = [[12, '#ffffff', 12, 18], [30, '#4b8de0', 10, 14], [46, '#ffffff', 14, 12], [62, '#e8d34a', 9, 17]];
    for (const [x, col, cw, ch] of cl) { const y0 = 9 + Math.round(Math.sin((x - 4) / 72 * Math.PI) * 5); p.rect(x, y0, cw, ch, c32(col)); p.rect(x, y0, cw, 1, c32('#e6ebf6')); p.rect(x + cw - 2, y0 + 1, 2, ch - 1, c32('#00000022')); p.set(x + 2, y0 - 1, c32('#c0392b')); }
    p.outline(c32('#3a3f55'));
    return { c: p.commit(), ax: 40, ay: h - 1 };
  };
  S.railing = function () {
    const w = 32, h = 20, p = new Pix(w, h);
    p.rect(0, 2, w, 3, WH[3]); p.rect(0, 5, w, 1, WH[1]); p.rect(0, 12, w, 2, WH[2]);
    for (const x of [2, 15, 28]) { p.rect(x, 0, 3, h, WH[3]); p.rect(x + 2, 0, 1, h, WH[1]); }
    p.outline(c32('#7f8aab'));
    return { c: p.commit(), ax: 16, ay: h - 1 };
  };
  S.pierPost = function (hh) {
    const w = 10, h = hh || 76, p = new Pix(w, h);
    p.rect(1, 0, 8, h, WOOD[1]); p.rect(1, 0, 2, h, WOOD[3]); p.rect(7, 0, 2, h, WOOD[0]);
    for (let y = 6; y < h; y += 9) p.rect(1, y, 8, 1, WOOD[0]);
    p.outline(c32('#2b170c'));
    return { c: p.commit(), ax: 5, ay: h - 1 };
  };

  // ------------------------------------------------------- Special: χάπι ----
  S.pill = function () {
    const w = 30, h = 18, p = new Pix(w, h);
    const cap = (x0, x1, a, b, c, d) => p.ellipse((x0 + x1) / 2, 9, (x1 - x0) / 2, 7, 0, (x, y, u, v) => v < -0.4 ? a : v > 0.5 ? d : u < -0.5 ? b : c);
    cap(2, 18, c32('#ffffff'), c32('#eef2fa'), c32('#e1e7f4'), c32('#a9b3d0'));
    p.rect(14, 3, 14, 13, 0);
    p.ellipse(21, 9, 8, 7, 0, (x, y, u, v) => v < -0.4 ? c32('#7db4f5') : v > 0.5 ? c32('#12397a') : c32('#2f73d6'));
    p.rect(8, 3, 14, 13, 0);
    p.ellipse(11, 9, 8.5, 7, 0, (x, y, u, v) => x > 14 ? 0 : v < -0.4 ? c32('#ffffff') : v > 0.5 ? c32('#a9b3d0') : c32('#e8edf8'));
    p.ellipse(19, 9, 8.5, 7, 0, (x, y, u, v) => x < 15 ? 0 : v < -0.4 ? c32('#7db4f5') : v > 0.5 ? c32('#12397a') : c32('#2f73d6'));
    p.rect(14, 3, 2, 13, c32('#5a6590'));
    p.set(6, 5, c32('#ffffff')); p.set(7, 4, c32('#ffffff')); p.set(5, 6, c32('#ffffff'));
    p.outline(c32('#1c2748'));
    return { c: p.commit(), ax: p.w / 2, ay: p.h / 2 };
  };

  // ----------------------------------------------------------- Γάτες --------
  const CATS = [
    { b: ['#b25a1c', '#e08a3a', '#f4b46a'], s: '#ffe4b8', st: '#7a3a10' },            // κόκκινη ταμπι
    { b: ['#3b3f4a', '#5d6372', '#8890a0'], s: '#d8dce6', st: '#232630' },            // γκρι
    { b: ['#14141a', '#26262e', '#3c3c48'], s: '#ffffff', st: '#0a0a0e' }              // μαύρη-άσπρη
  ];
  function catFrame(kind, pose, t) {
    const w = 30, h = 22, p = new Pix(w, h), C = CATS[kind % 3], B = R(C.b), Sd = c32(C.s), St = c32(C.st);
    const col = (u, v) => (v < -0.3 && u < 0.3) ? B[2] : v > 0.4 ? B[0] : B[1];
    const head = (cx, cy) => {
      p.ellipse(cx, cy, 4.6, 4.2, 0, (x, y, u, v) => col(u, v));
      p.line(cx - 4, cy - 3, cx - 3, cy - 6, B[1]); p.line(cx - 3, cy - 6, cx - 1, cy - 4, B[1]); p.set(cx - 3, cy - 4, c32('#f0a0a8'));
      p.line(cx + 4, cy - 3, cx + 3, cy - 6, B[1]); p.line(cx + 3, cy - 6, cx + 1, cy - 4, B[1]); p.set(cx + 3, cy - 4, c32('#f0a0a8'));
      p.set(cx + 1, cy - 1, c32('#e6ff6a')); p.set(cx + 3, cy - 1, c32('#e6ff6a')); p.set(cx + 2, cy + 1, c32('#e56f8a'));
      p.rect(cx + 1, cy + 2, 3, 2, Sd);
    };
    if (pose === 'sit') {
      p.ellipse(13, 15, 6.6, 6.8, 0, (x, y, u, v) => u > 0.1 && v > -0.2 ? (v > 0.5 ? B[0] : B[1]) : col(u, v));
      p.ellipse(15, 16, 3, 4.4, Sd);
      head(15, 7);
      // ουρά τυλιγμένη
      const sw = Math.round(Math.sin(t * 2.6) * 1.2);
      p.line(8, 20, 4, 20, B[1]); p.line(4, 20, 3 + sw, 17, B[1]); p.line(3 + sw, 17, 5 + sw, 15, B[2]);
      p.rect(10, 20, 3, 2, B[0]); p.rect(15, 20, 3, 2, Sd);
    } else if (pose === 'sleep') {
      p.ellipse(15, 16, 10, 5.4, 0, (x, y, u, v) => col(u, v));
      head(21, 14);
      p.line(5, 18, 9, 20, B[1]);
    } else {
      const run = pose === 'run';
      const stride = Math.round(Math.sin(t * (run ? 22 : 11)) * (run ? 3.2 : 1.8)), by = run ? 11 : 10;
      p.ellipse(13, by + 3, run ? 9.2 : 8.2, run ? 3.9 : 4.2, 0, (x, y, u, v) => col(u, v));
      head(run ? 23 : 22, by - (run ? 0 : 1));
      // ουρά
      const tl = run ? 0 : Math.round(Math.sin(t * 3.4) * 2);
      p.line(5, by + 1, 1, by - (run ? 0 : 3) + tl, B[1]); p.line(1, by - (run ? 0 : 3) + tl, 1, by - (run ? 2 : 7) + tl, B[2]);
      // πόδια
      for (const [lx, d] of [[8, stride], [10, -stride], [17, -stride], [19, stride]]) { p.rect(lx + d, by + 6, 2, 5 - (d > 0 ? 1 : 0), B[0]); p.set(lx + d, by + 11 - (d > 0 ? 1 : 0), Sd); }
    }
    p.outline(St);
    return p.commit();
  }
  S.catFrames = function (kind) {
    const A = {};
    for (const [name, pose, t] of [['sit0', 'sit', 0], ['sit1', 'sit', 1.2], ['sleep', 'sleep', 0], ['walk0', 'walk', 0], ['walk1', 'walk', 0.25], ['run0', 'run', 0], ['run1', 'run', 0.07]]) {
      const r = catFrame(kind, pose, t);
      A[name] = { R: r, L: U.mirror(r) };
    }
    return A;
  };

  S.sunCyc = function () {
    const w = 120, h = 120, p = new Pix(w, h), cx = 60, cy = 60;
    const rings = [[58, '#fff7c9', 0.10], [48, '#fff3b0', 0.16], [38, '#ffee94', 0.26], [28, '#ffe777', 0.55], [20, '#fff9d6', 1]];
    for (const [r, col, a] of rings) p.ellipse(cx, cy, r, r, 0, (x, y, u, v) => {
      if (a >= 1) return c32(col);
      const hex = col, n = parseInt(hex.slice(1), 16), R0 = n >> 16, G0 = (n >> 8) & 255, B0 = n & 255;
      const old = p.get(x, y); const o = [old & 255, (old >> 8) & 255, (old >> 16) & 255, old >>> 24];
      const kk = a; const bg = o[3] ? o : [0, 0, 0, 0];
      return c32('#' + [R0, G0, B0].map(v => v.toString(16).padStart(2, '0')).join('')) & (((Math.round(255 * Math.min(1, a + (bg[3] / 255) * 0.6))) << 24) | 0xffffff);
    });
    return { c: p.commit(), ax: 60, ay: 60 };
  };
  S.buildCyc = function () {
    S.sunCycSpr = S.sunCyc();
    S.cactusSpr = S.cactusTile();
    S.cats = [0, 1, 2].map(S.catFrames);
  };

  const DECOR = {
    bougainvillea: (s) => S.bougainvillea(s), door: (s) => S.blueDoor(s), window: (s) => S.shutterWindow(s),
    pots: (s) => S.flowerPots(s), taverna: (s) => S.tavernaTable(s), olive: (s, o) => S.olive(s, (o && o.size) || 1),
    panagia: () => S.panagia(), tavernaFront: (s) => S.tavernaFront(s), lowwall: () => S.stoneWallLow(), laundry: (s) => S.clothesLine(s), rail: () => S.railing(), post: () => S.pierPost(200)
  };
  S.cycDecor = function (type, seed, opt) { const f = DECOR[type]; return f ? f(seed || 1, opt) : null; };

  // ο decorFactory ελέγχει διαδοχικά τα σετ: προσθήκη του cyc
  const prev = S.decorFactory;
  S.decorFactory = function (type, seed, opt) {
    const r = DECOR[type] ? S.cycDecor(type, seed, opt) : null;
    return r || prev(type, seed, opt);
  };
})();
