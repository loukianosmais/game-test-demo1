/* ==========================================================================
   sprites_jp.js — Γραφικά του 1.2 (Cho Cho San, ιαπωνικό εστιατόριο):
   τραπέζια με διάφορα σούσι, φανάρια, μπαμπού, σακούρα, τόρι, πέτρινο φανάρι,
   μπολ ράμεν (εμπόδιο), πλατφόρμες-"βάρκες σούσι", ξύλινο πάτωμα, ο Master
   Sensei (σώμα + πορτρέτο), ήλιος και σύννεφα ημέρας.
   Όλα φτιάχνονται με κώδικα, όπως στο sprites.js.
   ========================================================================== */
(function () {
  const S = Sprites, R = U.ramp, c32 = U.c32, Pix = U.Pix, H = S._h;
  const PAL = S.PAL;

  const RED = R(['#5e1020', '#a3202f', '#d83a3a', '#ff7a62']);
  const CREAM = R(['#bfa77c', '#e2cf9e', '#f5e8c2', '#fffaea']);
  const BAMBOO = R(['#2a6128', '#43903a', '#72c456', '#b5ee86']);
  const SAKURA = R(['#c05a84', '#e58aaa', '#f8b4ca', '#ffe3ec']);
  const GOLD = R(['#8a5a10', '#c9901c', '#f0c040', '#fff0a0']);
  const INDIGO = R(['#141a44', '#22327a', '#3a56a8', '#6a86d0']);
  const WHITE = R(['#a9adc0', '#d3d6e4', '#f2f3fa', '#ffffff']);
  const ELD = R(['#b88562', '#d9a982', '#eec7a2', '#f8dcc0']);   // δέρμα ηλικιωμένου
  const NORI = R(['#0e1512', '#1c2824', '#2c403a', '#4a6a5e']);

  // ------------------------------------------------------------ Σούσι -------
  // Σχεδιάζει ένα κομμάτι με κάτω-αριστερή γωνία (x,y). Πλάτος έως 13, ύψος έως 10.
  function piece(p, kind, x, y) {
    const W = c32('#ffffff'), W2 = c32('#dfe4f0');
    const nigiri = (cols) => {
      p.rect(x + 1, y - 3, 11, 3, W); p.rect(x + 1, y - 1, 11, 1, W2);
      p.rect(x, y - 6, 13, 4, cols[1]); p.rect(x, y - 6, 13, 1, cols[2]); p.rect(x, y - 3, 13, 1, cols[0]);
      p.set(x, y - 6, 0); p.set(x + 12, y - 6, 0);
    };
    switch (kind) {
      case 'salmon': nigiri(R(['#d9532a', '#f77f4d', '#ffa878']));
        for (const px of [3, 6, 9]) { p.set(x + px, y - 5, c32('#ffd9c4')); p.set(x + px + 1, y - 4, c32('#ffd9c4')); }
        break;
      case 'tuna': nigiri(R(['#8b1530', '#c4284a', '#e85a78']));
        p.set(x + 4, y - 5, c32('#ff9fb0')); p.set(x + 8, y - 5, c32('#ff9fb0')); break;
      case 'tamago': nigiri(R(['#d49c1c', '#f5cb42', '#ffe58a']));
        p.rect(x + 5, y - 7, 3, 7, NORI[1]); p.rect(x + 5, y - 7, 1, 7, NORI[2]); break;
      case 'ebi': nigiri(R(['#e0644c', '#ff9c84', '#ffe3d6']));
        for (let i = 0; i < 4; i++) p.rect(x + 2 + i * 3, y - 6, 1, 4, c32('#e0453a')); break;
      case 'unagi': nigiri(R(['#2e1a10', '#5a3520', '#8a5a3a']));
        p.set(x + 3, y - 5, c32('#d89a58')); p.set(x + 4, y - 5, c32('#d89a58')); p.set(x + 8, y - 5, c32('#d89a58'));
        p.rect(x + 6, y - 6, 2, 5, NORI[1]); break;
      case 'maki': case 'uramaki': {
        const fills = ['#ff7a4a', '#7ac95a', '#ffd23a'];
        for (let i = 0; i < 2; i++) {
          const cx = x + 4 + i * 9, cy = y - 4;
          if (kind === 'maki') {
            p.ellipse(cx, cy, 4.2, 4.2, NORI[1]);
            p.ellipse(cx, cy, 2.9, 2.9, W);
          } else {
            p.ellipse(cx, cy, 4.2, 4.2, W);
            for (const [dx, dy] of [[-3, -1], [2, -3], [3, 1], [-1, 3], [0, -3], [-3, 2]]) p.set(cx + dx, cy + dy, c32('#3a2a22'));
            p.ellipse(cx, cy, 2.4, 2.4, NORI[1]);
          }
          p.ellipse(cx, cy, 1.4, 1.4, c32(fills[(i + kind.length) % 3]));
        }
        break;
      }
      case 'temaki':
        for (let r = 0; r < 9; r++) {
          const hw = 1 + r * 0.55, cx = x + 6;
          for (let q = Math.floor(cx - hw); q <= Math.ceil(cx + hw - 1); q++) p.set(q, y - 9 + r, q < cx - hw * 0.3 ? NORI[2] : NORI[1]);
        }
        p.rect(x + 4, y - 12, 5, 3, c32('#ff8f6a')); p.set(x + 5, y - 13, c32('#7ac95a')); p.set(x + 7, y - 13, c32('#ffd23a')); p.set(x + 6, y - 12, c32('#ffd0b8'));
        break;
      case 'onigiri':
        for (let r = 0; r < 8; r++) {
          const hw = 1.5 + r * 0.7, cx = x + 6.5;
          for (let q = Math.floor(cx - hw); q <= Math.ceil(cx + hw - 1); q++) p.set(q, y - 8 + r, r >= 5 ? NORI[1] : (q > cx + hw * 0.4 ? W2 : W));
        }
        break;
      case 'gunkan':
        p.rect(x + 1, y - 5, 10, 5, NORI[1]); p.rect(x + 1, y - 5, 1, 5, NORI[2]); p.rect(x + 1, y - 5, 10, 1, W2);
        p.ellipse(x + 6, y - 6.5, 5.2, 2.8, 0, (xx, yy) => ((xx * 7 + yy * 3) % 3 === 0) ? c32('#ffb36a') : c32('#ff7a2a'));
        break;
    }
  }

  function plate(p, cx, y, rx, red) {
    p.ellipse(cx, y, rx, 3.2, 0, (x, yy, u, v) => (v > 0.45) ? c32(red ? '#7a1626' : '#b3bdd6') : (v < -0.4 ? c32(red ? '#e04848' : '#ffffff') : c32(red ? '#c42a30' : '#e8edf8')));
    p.ellipse(cx, y - 0.3, rx - 3, 1.6, c32(red ? '#a3202f' : '#f4f7ff'));
  }

  // ------------------------------------------------------------ Τραπέζι -----
  const TABLE_SETS = [
    ['salmon', 'tuna', 'tamago'], ['temaki', 'onigiri', 'temaki'], ['maki', 'uramaki', 'maki'], ['ebi', 'unagi', 'gunkan']
  ];
  function table(seed) {
    const w = 80, h = 50, W = PAL.wood;
    const p = new Pix(w, h);
    // πόδια + ποδιά
    for (const x0 of [8, 66]) { p.rect(x0, 35, 5, 15, W[1]); p.rect(x0, 35, 1, 15, W[2]); p.rect(x0 + 4, 35, 1, 15, W[0]); }
    p.rect(8, 40, 63, 2, W[0]);
    p.rect(3, 31, 74, 4, W[2]); p.rect(3, 31, 74, 1, W[3]); p.rect(3, 34, 74, 1, W[0]);
    p.rect(3, 35, 74, 2, RED[1]); p.rect(3, 35, 74, 1, RED[2]);   // κόκκινη λάκα στην ποδιά
    // πιατέλα + κομμάτια
    const set = TABLE_SETS[seed % TABLE_SETS.length];
    plate(p, 36, 29, 26, seed % 2 === 1);
    const xs = [17, 32, 47];
    set.forEach((k, i) => piece(p, k, xs[i] - (k === 'maki' || k === 'uramaki' ? 2 : 0), 28));
    // μπολ με σάλτσα + chopsticks
    p.ellipse(68, 29, 5.5, 2.6, c32('#3c4a7a'));
    p.ellipse(68, 28.4, 4, 1.3, c32('#2a1810'));
    p.line(60, 27, 74, 22, c32('#c9a06a')); p.line(61, 28, 75, 23, c32('#a67c46'));
    // φλιτζάνι τσάι
    p.rect(2, 25, 5, 5, c32('#f4f7ff')); p.rect(2, 25, 5, 1, c32('#9bd08a')); p.rect(6, 26, 2, 2, c32('#dfe4f0'));
    p.outline(c32('#2a140c'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // ------------------------------------------------ Φανάρι χαρτί (chōchin) ---
  function lanternPole() {
    const w = 36, h = 100, p = new Pix(w, h);
    const I = PAL.iron;
    p.rect(16, 24, 3, 74, PAL.wood[1]); p.rect(16, 24, 1, 74, PAL.wood[2]);
    p.rect(12, 96, 11, 3, I[1]); p.rect(12, 96, 11, 1, I[2]);
    // βραχίονας + γάντζος
    p.rect(8, 22, 20, 3, PAL.wood[1]); p.rect(8, 22, 20, 1, PAL.wood[2]);
    p.rect(8, 22, 2, 8, PAL.wood[1]);
    p.rect(17, 20, 1, 3, I[2]);
    // το φανάρι
    const cx = 17.5;
    p.rect(13, 28 - 8, 9, 2, c32('#1b1210'));
    p.ellipse(cx, 26, 9.5, 12, 0, (x, y, u, v) => {
      const band = Math.floor((v + 1) * 4.5) % 2 === 0;
      let c = (u < -0.35) ? RED[3] : (u > 0.5) ? RED[1] : RED[2];
      if (v < -0.88 || v > 0.88) c = c32('#1b1210');
      else if (!band) c = (u < -0.3) ? c32('#ffb59a') : (u > 0.5 ? RED[2] : c32('#ff8a6a'));
      return c;
    });
    // γράμμα σε "κόκκινο κύκλο" (στυλ ιαπωνικής λάμπας)
    p.ellipse(cx, 26, 3.2, 3.2, c32('#fff0c0'));
    p.ellipse(cx, 26, 1.6, 1.6, RED[1]);
    p.rect(14, 37, 7, 2, c32('#1b1210'));
    p.rect(16, 39, 3, 2, c32('#f0c040')); p.rect(17, 41, 1, 4, c32('#f0c040'));
    p.outline(c32('#2a140c'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // ------------------------------------------------------------- Μπαμπού -----
  function bamboo(seed, h) {
    h = h || 120;
    const rng = U.rng(seed * 31 + 7);
    const w = 52, p = new Pix(w, h);
    const stalks = [[10, h * 0.84], [24, h], [38, h * 0.7]];
    stalks.forEach(([x0, hh], si) => {
      hh = Math.round(hh);
      for (let y = h - hh; y < h; y++) {
        for (let q = 0; q < 4; q++) p.set(x0 + q, y, q === 0 ? BAMBOO[3] : q === 3 ? BAMBOO[0] : BAMBOO[q === 1 ? 2 : 1]);
      }
      // γόνατα
      let ny = h - 14 - si * 3;
      while (ny > h - hh + 8) {
        p.rect(x0 - 1, ny, 6, 2, BAMBOO[0]); p.rect(x0 - 1, ny, 6, 1, BAMBOO[1]);
        // φύλλα
        if (rng() < 0.75) {
          const dir = rng() < 0.5 ? -1 : 1, len = 6 + Math.floor(rng() * 5);
          for (let t = 0; t < len; t++) {
            const lx = x0 + 2 + dir * (t + 1), ly = ny - Math.floor(t * 0.45) - 1;
            p.set(lx, ly, BAMBOO[2]); p.set(lx, ly + 1, BAMBOO[1]);
          }
        }
        ny -= 14 + Math.floor(rng() * 6);
      }
      for (let t = 0; t < 7; t++) { p.set(x0 + 1 - t, h - hh + 1 + Math.floor(t * 0.3), BAMBOO[2]); p.set(x0 + 2 + t, h - hh + 1 + Math.floor(t * 0.3), BAMBOO[2]); }
    });
    p.outline(c32('#10351d'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // -------------------------------------------------------------- Σακούρα ---
  function sakura(seed, size) {
    size = size || 1;
    const w = Math.round(104 * size), h = Math.round(112 * size);
    const rng = U.rng(seed * 17 + 3);
    const cx = w / 2, cy = Math.round(36 * size);
    const tr = H.trunkPix(9, Math.round(66 * size), rng, { flare: 5, lean: Math.round((rng() - 0.5) * 6) });
    const list = [[cx, cy, 31 * size, 22 * size]];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rng() * 0.5;
      list.push([cx + Math.cos(a) * 27 * size, cy + Math.sin(a) * 17 * size, (11 + rng() * 6) * size, (9 + rng() * 5) * size]);
    }
    const m = H.ellMask(w, h, list);
    const can = H.leafPix(w, h, m, SAKURA, c32('#6b2a46'), rng, { clumps: Math.round(76 * size), rx: [4, 7], ry: [3, 5] });
    const p = new Pix(w, h);
    H.blit(p, tr, Math.round(cx - tr.w / 2), h - tr.h);
    H.blit(p, can, 0, 0);
    return { c: p.commit(), ax: w / 2, ay: h };
  }

  // ----------------------------------------------------------------- Τόρι ---
  function torii() {
    const w = 84, h = 100, p = new Pix(w, h);
    const BK = c32('#1b1210');
    for (const x0 of [12, 62]) {
      p.rect(x0, 18, 9, h - 20, RED[2]); p.rect(x0, 18, 2, h - 20, RED[3]); p.rect(x0 + 7, 18, 2, h - 20, RED[0]);
      p.rect(x0 - 2, h - 8, 13, 8, BK); p.rect(x0 - 2, h - 8, 13, 1, c32('#4a3a34'));
    }
    // κάτω δοκός (nuki) + κεντρική πινακίδα
    p.rect(8, 40, 68, 5, RED[2]); p.rect(8, 40, 68, 1, RED[3]); p.rect(8, 44, 68, 1, RED[0]);
    p.rect(36, 30, 12, 12, BK); p.rect(37, 31, 10, 10, GOLD[1]); p.rect(38, 32, 8, 1, GOLD[3]);
    // πάνω δοκός (kasagi) με λοξά άκρα
    for (let x = 0; x < w; x++) {
      const t = (x - w / 2) / (w / 2), up = Math.round(Math.pow(Math.abs(t), 2.2) * 8);
      p.rect(x, 8 - up, 1, 6, BK);
      p.rect(x, 12 - up + 0, 1, 3, RED[2]); p.set(x, 12 - up, RED[3]); p.set(x, 14 - up, RED[0]);
    }
    for (let x = 6; x < w - 6; x++) { p.rect(x, 17, 1, 3, BK); }
    p.outline(c32('#2a0a10'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // ------------------------------------------------- Πέτρινο φανάρι (tōrō) ---
  function stoneLantern() {
    const w = 36, h = 60, p = new Pix(w, h), St = PAL.stone;
    p.rect(8, 52, 20, 8, St[1]); p.rect(8, 52, 20, 2, St[2]); p.rect(8, 58, 20, 2, St[0]);
    p.rect(14, 28, 8, 24, St[1]); p.rect(14, 28, 2, 24, St[2]); p.rect(20, 28, 2, 24, St[0]);
    p.rect(8, 22, 20, 6, St[2]); p.rect(8, 22, 20, 1, c32('#c4cde0')); p.rect(8, 27, 20, 1, St[0]);
    p.rect(10, 10, 16, 12, St[1]); p.rect(10, 10, 2, 12, St[2]); p.rect(24, 10, 2, 12, St[0]);
    p.rect(13, 12, 10, 8, c32('#ffd98a')); p.rect(13, 12, 10, 1, c32('#fff0c0')); p.rect(17, 12, 2, 8, St[0]);
    // στέγη
    for (let i = 0; i < 6; i++) p.rect(2 + i, 10 - i, 32 - i * 2, 1, i < 1 ? St[3] : St[2]);
    p.rect(2, 10, 32, 2, St[1]); p.rect(2, 11, 32, 1, St[0]);
    p.rect(15, 2, 6, 3, St[1]); p.ellipse(18, 1.5, 2.6, 2.4, St[3]);
    p.outline(c32('#1c2030'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  function bonsai() {
    const w = 40, h = 40, p = new Pix(w, h);
    p.rect(8, 30, 24, 9, c32('#3b5a8a')); p.rect(8, 30, 24, 2, c32('#5a7ab0')); p.rect(8, 37, 24, 2, c32('#27406a'));
    p.rect(10, 39, 4, 1, c32('#27406a')); p.rect(26, 39, 4, 1, c32('#27406a'));
    p.rect(8, 29, 24, 2, c32('#4a3320'));
    // κορμός
    p.line(20, 29, 17, 20, PAL.bark[2]); p.line(21, 29, 18, 20, PAL.bark[1]); p.line(17, 20, 24, 14, PAL.bark[1]);
    for (const [cx, cy, rx, ry] of [[14, 17, 8, 4.5], [25, 12, 9, 4.5], [20, 21, 6, 3]]) {
      p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => (v < -0.2 && u < 0.3) ? PAL.leafPine[3] : v > 0.4 ? PAL.leafPine[0] : PAL.leafPine[2]);
    }
    p.outline(c32('#10351d'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // Ξύλινη πινακίδα εστιατορίου (δύο κολώνες, κόκκινο πλαίσιο, χρυσά γράμματα)
  function woodSign(lines) {
    const widest = Math.max(...lines.map(l => Font.width(l, 1)));
    const bw = widest + 20, bh = lines.length * 9 + 12, poleH = 30;
    const w = bw + 8, h = bh + poleH + 2, p = new Pix(w, h), W = PAL.wood;
    for (const x0 of [5, w - 9]) { p.rect(x0, bh - 2, 4, poleH + 2, W[1]); p.rect(x0, bh - 2, 1, poleH + 2, W[2]); p.rect(x0 + 3, bh - 2, 1, poleH + 2, W[0]); }
    p.rect(2, 1, bw + 4, bh, RED[0]);
    p.rect(3, 2, bw + 2, bh - 2, RED[1]);
    p.rect(5, 4, bw - 2, bh - 6, W[1]);
    p.rect(5, 4, bw - 2, 1, W[2]);
    p.rect(5, 4, 1, bh - 6, W[2]);
    for (const [x, y] of [[4, 3], [bw + 2, 3], [4, bh - 3], [bw + 2, bh - 3]]) p.set(x, y, GOLD[2]);
    p.outline(c32('#1b0a08'));
    p.commit();
    const ctx = p.canvas.getContext('2d');
    lines.forEach((l, i) => {
      const s = Font.sprite(l, '#ffe9a8', '#3a1408', 1);
      ctx.drawImage(s, Math.round(4 + (bw - s.width) / 2), 7 + i * 9);
    });
    return { c: p.canvas, ax: w / 2, ay: h - 1 };
  }

  // ------------------------------------------------------- Μπολ ράμεν --------
  function ramen() {
    const w = 32, h = 32, p = new Pix(w, h);
    const cx = 16;
    // σώμα μπολ
    p.ellipse(cx, 14, 14.5, 15.5, 0, (x, y, u, v) => {
      if (y < 14) return 0;
      let c = (u < -0.35) ? RED[3] : (u > 0.45) ? RED[0] : RED[2];
      if (v > 0.3 && v < 0.5 && ((x + (v > 0.4 ? 2 : 0)) % 4 < 2)) c = c32('#fff3e0');   // λευκό μοτίβο
      return c;
    });
    p.rect(10, 29, 12, 2, RED[0]); p.rect(10, 29, 12, 1, RED[1]);
    // επιφάνεια ζωμού
    p.ellipse(cx, 13, 14.5, 4.6, c32('#fff3e0'));
    p.ellipse(cx, 13.4, 13.2, 3.6, c32('#b9702d'));
    p.ellipse(cx, 13, 12, 3, c32('#d6922e'));
    // μακαρόνια
    for (let i = 0; i < 6; i++) { p.set(6 + i * 4, 12 + (i % 2), c32('#ffe9a0')); p.set(7 + i * 4, 13, c32('#ffe9a0')); p.set(8 + i * 4, 12, c32('#f0c860')); }
    // υλικά: αυγό, ναρουτομάκι, νόρι, κρεμμυδάκι
    p.ellipse(11, 12, 3, 2, c32('#fffaf0')); p.ellipse(11, 12, 1.4, 1.1, c32('#ff9a2a'));
    p.ellipse(19, 12, 2.6, 1.8, c32('#fff3e8')); p.set(19, 12, c32('#ff7a9a')); p.set(18, 12, c32('#ff9ab0'));
    p.rect(22, 9, 4, 5, NORI[1]); p.rect(22, 9, 1, 5, NORI[2]);
    for (const [x, y] of [[8, 10], [15, 11], [24, 14], [14, 14]]) p.set(x, y, c32('#5ac45a'));
    p.outline(c32('#2a0a10'));
    return { c: p.commit(), ax: 16, ay: 31 };
  }

  // ------------------------------------- Πλατφόρμα "βάρκα σούσι" (κινούμενη) --
  function boat(tiles) {
    const w = tiles * 32, h = 18, p = new Pix(w, h), W = PAL.wood;
    for (let x = 0; x < w; x++) {
      const edge = Math.min(x, w - 1 - x);
      const cut = edge < 1 ? 3 : edge < 2 ? 2 : edge < 3 ? 1 : 0;
      for (let y = 0; y < 16; y++) {
        if (y > 15 - cut) continue;
        let c;
        if (y === 0) c = W[3];
        else if (y < 5) c = ((x + 3) % 14 === 0) ? W[1] : W[2];
        else if (y < 7) c = RED[2];
        else if (y < 9) c = RED[1];
        else if (y < 12) c = W[1];
        else c = W[0];
        if (y === 5) c = RED[3];
        p.set(x, y, c);
      }
    }
    for (const x of [4, w - 5]) { p.set(x, 7, GOLD[3]); p.set(x, 8, GOLD[2]); p.set(x + 1, 7, GOLD[2]); }
    for (let x = 14; x < w - 10; x += 22) p.rect(x, 12, 6, 2, W[1]);
    p.outline(c32('#2a140c'));
    return { c: p.commit(), ax: 0, ay: 0 };
  }

  // ---------------------------------------------- Ειδικό σούσι (special) ------
  S.sushi = function () {
    const w = 32, h = 26, p = new Pix(w, h);
    p.ellipse(16, 21, 15, 4.2, 0, (x, y, u, v) => v < -0.3 ? GOLD[3] : v > 0.4 ? GOLD[0] : GOLD[2]);
    p.ellipse(16, 20, 12.5, 2.6, c32('#fff6dc'));
    p.ellipse(16, 15, 10.5, 5, 0, (x, y, u, v) => v < -0.3 ? c32('#ffffff') : v > 0.4 ? c32('#d9dde8') : c32('#f4f6fb'));
    p.ellipse(16, 10.6, 11.5, 5, 0, (x, y, u, v) => (Math.abs(Math.sin(x * 0.9 + y * 0.3)) > 0.8 && v > -0.4) ? c32('#ffd8c2') : v < -0.3 ? c32('#ff9a6e') : v > 0.4 ? c32('#e5603c') : c32('#fb7a52'));
    // μικρή καρδούλα πάνω στο σούσι
    for (const [x, y] of [[14, 6], [15, 6], [17, 6], [18, 6], [14, 7], [15, 7], [16, 7], [17, 7], [18, 7], [15, 8], [16, 8], [17, 8], [16, 9]]) p.set(x, y, c32('#ff2f6f'));
    p.set(14, 6, c32('#ffc3d6'));
    p.rect(14, 10, 4, 10, NORI[1]); p.rect(14, 10, 1, 10, NORI[3]);
    p.outline(c32('#2a1210'));
    return { c: p.commit(), ax: p.w / 2, ay: p.h / 2 };
  };

  // ------------------------------------- Φωτογραφία (polaroid, special) ------
  S.photo = function () {
    const w = 30, h = 36, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const frame = () => {
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#2a1210'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff6ee'; x.fillRect(1, 1, w - 2, h - 2);
      x.fillStyle = '#d9c2b6'; x.fillRect(1, h - 2, w - 2, 1); x.fillRect(w - 2, 1, 1, h - 2);
      x.fillStyle = '#2a1210'; x.fillRect(3, 3, 24, 25);
      x.fillStyle = '#ff2f6f';  // καρδούλα στο κάτω μέρος
      for (const [px, py] of [[12, 30], [13, 30], [16, 30], [17, 30], [12, 31], [13, 31], [14, 31], [15, 31], [16, 31], [17, 31], [13, 32], [14, 32], [15, 32], [16, 32], [14, 33], [15, 33]]) x.fillRect(px, py, 1, 1);
    };
    frame();
    const img = window.PhotoImgs && window.PhotoImgs.special;
    const paint = () => { x.drawImage(img, 4, 4, 22, 23); };
    if (img) { if (img.complete && img.naturalWidth) paint(); else img.addEventListener('load', paint); }
    return { c, ax: w / 2, ay: h / 2 };
  };

  // ---------------------------------------------------- Ξύλινο πάτωμα -------
  S.terrainTileWood = function (tx, ty, nb, depth) {
    const T = 32, p = new Pix(T, T), W = PAL.wood;
    const dark = c32('#1a0f08'), wx0 = tx * T;
    const topLayer = !nb.u;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const wx = wx0 + x;
      let col;
      if (topLayer && y < 8) {
        // σανίδες: κάθετες αρμές με μετατόπιση ανά σειρά
        const seam = ((wx + 9) % 40) === 0;
        if (y === 0) col = dark;
        else if (y === 1) col = W[3];
        else if (y < 6) col = seam ? W[0] : (U.hash(wx >> 1, y, 4) < 0.1 ? W[1] : W[2]);
        else if (y === 6) col = seam ? W[0] : W[1];
        else col = dark;
      } else if (topLayer && y < 12) {
        col = y < 10 ? RED[2] : RED[1];
        if (y === 8) col = RED[3];
        if (y === 11) col = RED[0];
      } else {
        // θεμέλιο: σκούρο ξύλο με κάθετες δοκούς και εγκάρσιες ζώνες
        const beam = (wx % 16) < 3, cross = ((ty * T + y) % 32) > 28;
        col = cross ? W[1] : beam ? W[1] : W[0];
        if (beam && (wx % 16) === 0) col = W[2];
        if (U.hash(wx >> 1, (ty * T + y) >> 1, 8) < 0.06) col = c32('#241509');
      }
      p.set(x, y, col);
    }
    // πλευρικά/κάτω περιγράμματα όπου δεν υπάρχει γείτονας
    for (let i = 0; i < T; i++) {
      if (!nb.l) { p.set(0, i, dark); if (i > 1) p.set(1, i, W[2]); }
      if (!nb.r) { p.set(T - 1, i, dark); if (i > 1) p.set(T - 2, i, W[0]); }
      if (!nb.d) { p.set(i, T - 1, dark); p.set(i, T - 2, W[0]); p.set(i, T - 3, W[0]); }
    }
    return p.commit();
  };

  // --------------------------------------------------- Ουρανός ημέρας -------
  S.sun = function () {
    const w = 96, h = 96, p = new Pix(w, h);
    p.ellipse(48, 48, 46, 46, c32('#ffcfb9'));
    p.ellipse(48, 48, 38, 38, c32('#ffc0ac'));
    p.ellipse(48, 48, 29, 29, c32('#ffd9b0'));
    p.ellipse(48, 48, 22, 22, 0, (x, y, u, v) => (v < -0.3 && u < 0.2) ? c32('#fffbe0') : (v > 0.4 || u > 0.6) ? c32('#ffe08a') : c32('#fff3c4'));
    return { c: p.commit(), ax: 48, ay: 48 };
  };
  S.cloudDay = function (seed) {
    const rng = U.rng(seed + 40);
    const w = 110, h = 34, p = new Pix(w, h);
    const list = [[55, 22, 34, 8], [34, 17, 18, 9], [66, 14, 22, 10], [86, 20, 16, 7]];
    const C = R(['#f3b9c4', '#f9cdd0', '#ffe6e2', '#fffaf4']);
    for (const [cx, cy, rx, ry] of list) p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => v > 0.35 ? C[0] : v < -0.35 ? C[3] : C[2]);
    return { c: p.commit(), ax: w / 2, ay: h / 2 };
  };
  S.starFx = function () {
    const w = 20, h = 20, p = new Pix(w, h), cx = 10, cy = 10.5;
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 9; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let inside = false;
      for (let i = 0, j = 9; i < 10; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (((yi > y + 0.5) !== (yj > y + 0.5)) && (x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi)) inside = !inside;
      }
      if (inside) p.set(x, y, (x + y < 19) ? c32('#fff3a0') : c32('#ffc83a'));
    }
    p.outline(c32('#b0306a'));
    return { c: p.commit(), ax: 10, ay: 10 };
  };

  // ---------------------------------------------------- Master Sensei --------
  function sensei(pose) {
    const w = 46, h = 68, p = new Pix(w, h), cx = 24;
    const mood = pose.mood || 'idle', by = pose.bob || 0;
    // ραβδί (αριστερά)
    const sx = 6;
    p.rect(sx, 12, 3, 56, PAL.wood[2]); p.rect(sx, 12, 1, 56, PAL.wood[3]); p.rect(sx + 2, 12, 1, 56, PAL.wood[0]);
    p.ellipse(sx + 1.5, 8, 4.2, 4.2, GOLD[2]); p.ellipse(sx + 1.5, 8, 2, 2, 0); p.set(sx, 5, GOLD[3]);
    for (let i = 0; i < 6; i++) p.set(sx + 1 + (i % 2), 13 + i, i < 3 ? RED[2] : RED[1]);
    // κιμονό
    for (let y = 26 + by; y < 64; y++) {
      const hw = 9 + (y - 26) * 0.2;
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
        const f = (x - (cx - hw)) / (2 * hw);
        p.set(x, y, f < 0.25 ? INDIGO[2] : f > 0.72 ? INDIGO[0] : INDIGO[1]);
      }
    }
    // λευκό γιακά σε V
    for (let y = 26 + by; y < 42 + by; y++) {
      const hw = 6 * (1 - (y - 26 - by) / 16);
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) p.set(x, y, x < cx ? CREAM[3] : CREAM[2]);
    }
    // ζώνη (obi)
    p.rect(cx - 11, 42 + by, 23, 6, RED[1]); p.rect(cx - 11, 42 + by, 23, 1, RED[3]); p.rect(cx - 11, 47 + by, 23, 1, RED[0]);
    p.rect(cx - 2, 42 + by, 5, 6, GOLD[1]); p.rect(cx - 2, 42 + by, 5, 1, GOLD[3]);
    // μανίκια
    for (let y = 28 + by; y < 50 + by; y++) {
      const t = (y - 28 - by) / 22, ext = Math.round(10 - t * 3);
      for (let x = cx + 8; x < cx + 8 + ext; x++) p.set(x, y, x > cx + 8 + ext - 3 ? INDIGO[0] : INDIGO[1]);
      p.set(cx + 8 + ext - 1, y, INDIGO[0]);
    }
    p.rect(cx + 8, 28 + by, 10, 1, INDIGO[2]);
    for (let y = 30 + by; y < 40 + by; y++) { p.rect(cx - 17, y, 9, 1, y < 33 + by ? INDIGO[2] : INDIGO[1]); }
    p.rect(sx - 2, 38 + by, 5, 4, ELD[1]); p.rect(sx - 2, 38 + by, 5, 1, ELD[3]);  // χέρι στο ραβδί
    p.rect(cx - 17, 40 + by, 9, 1, INDIGO[0]);
    // τάμπι + γκέτα (πέδιλα)
    p.rect(cx - 8, 64, 8, 3, c32('#d8cfa8')); p.rect(cx + 2, 64, 8, 3, c32('#d8cfa8'));
    p.rect(cx - 9, 66, 10, 2, PAL.wood[1]); p.rect(cx + 1, 66, 10, 2, PAL.wood[1]);
    // κεφάλι
    const hy = 15 + by;
    p.ellipse(cx - 7.2, hy - 1, 2.4, 3.6, ELD[1]); p.ellipse(cx + 7.2, hy - 1, 2.4, 3.6, ELD[0]);    // αυτιά
    p.ellipse(cx, hy, 7.4, 8.4, 0, (x, y, u, v) => (u > 0.5) ? ELD[1] : (v < -0.4 && u < 0.2) ? ELD[3] : ELD[2]);
    // λευκά μαλλιά στα πλάγια + κότσος (chonmage)
    p.ellipse(cx - 7, hy - 4, 2.6, 3.6, WHITE[2]); p.ellipse(cx + 7, hy - 4, 2.6, 3.6, WHITE[1]);
    p.ellipse(cx, hy - 9, 3.2, 2.8, 0, (x, y, u, v) => u < 0 ? WHITE[3] : WHITE[2]);
    p.rect(cx - 1, hy - 7, 3, 1, RED[2]);
    // φρύδια
    if (mood === 'angry') {
      for (let i = 0; i < 5; i++) { p.rect(cx - 7 + i, hy - 5 + Math.floor(i * 0.7), 2, 2, WHITE[3]); p.rect(cx + 6 - i, hy - 5 + Math.floor(i * 0.7), 2, 2, WHITE[2]); }
    } else {
      p.rect(cx - 7, hy - 5, 6, 2, WHITE[3]); p.rect(cx + 1, hy - 5, 6, 2, WHITE[2]);
      p.set(cx - 7, hy - 6, WHITE[2]); p.set(cx + 6, hy - 6, WHITE[1]);
    }
    // μάτια
    if (mood === 'happy') {
      for (const ex of [cx - 5, cx + 2]) { p.set(ex, hy - 1, c32('#2a1a14')); p.set(ex + 1, hy - 2, c32('#2a1a14')); p.set(ex + 2, hy - 2, c32('#2a1a14')); p.set(ex + 3, hy - 1, c32('#2a1a14')); }
      p.set(cx - 6, hy + 1, c32('#f09a96')); p.set(cx + 6, hy + 1, c32('#f09a96'));
    } else if (mood === 'angry') {
      for (const ex of [cx - 5, cx + 2]) { p.rect(ex, hy - 2, 4, 3, c32('#ffffff')); p.rect(ex + 1, hy - 1, 2, 2, c32('#2a1a14')); }
    } else {
      p.rect(cx - 5, hy - 1, 3, 1, c32('#2a1a14')); p.rect(cx + 2, hy - 1, 3, 1, c32('#2a1a14'));
    }
    p.rect(cx - 1, hy + 1, 3, 3, ELD[0]); p.set(cx, hy + 1, ELD[1]);   // μύτη
    // μουστάκι + γένι
    p.ellipse(cx - 3.8, hy + 5, 4.6, 2, 0, (x, y, u, v) => v < 0 ? WHITE[3] : WHITE[1]);
    p.ellipse(cx + 3.8, hy + 5, 4.6, 2, 0, (x, y, u, v) => v < 0 ? WHITE[2] : WHITE[1]);
    p.rect(cx - 9, hy + 5, 2, 5, WHITE[1]); p.rect(cx + 7, hy + 5, 2, 5, WHITE[0]);
    for (let y = hy + 6; y < hy + 26; y++) {
      const hw = 7 * (1 - (y - hy - 6) / 26) + 1.5;
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
        const f = (x - (cx - hw)) / (2 * hw);
        let c = f < 0.3 ? WHITE[3] : f > 0.7 ? WHITE[1] : WHITE[2];
        if ((x + y) % 7 === 0) c = WHITE[1];
        p.set(x, y, c);
      }
    }
    if (mood === 'happy') { p.set(cx - 1, hy + 7, c32('#a02a3a')); p.set(cx, hy + 7, c32('#a02a3a')); p.set(cx + 1, hy + 7, c32('#a02a3a')); }
    p.outline(c32('#1a1020'));
    return p.commit();
  }

  // ------------------------------------------------- Πορτρέτα (48x48) -------
  function senseiPortrait(mood, talk) {
    const w = 48, p = new Pix(w, w);
    const dark = c32('#2a1a14');
    // ώμοι κιμονό + γιακάς
    p.ellipse(24, 58, 24, 15, 0, (x, y, u, v) => u < -0.45 ? INDIGO[2] : u > 0.55 ? INDIGO[0] : INDIGO[1]);
    for (let y = 40; y < 48; y++) { const hw = 7 * (1 - (y - 40) / 12) + 1; p.rect(Math.round(24 - hw), y, Math.round(hw * 2), 1, CREAM[3 - (y % 2)]); }
    // αυτιά
    p.ellipse(10.5, 21, 2.2, 3.4, ELD[1]); p.ellipse(37.5, 21, 2.2, 3.4, ELD[0]);
    // κεφάλι
    p.ellipse(24, 19, 12.8, 14, 0, (x, y, u, v) => (u > 0.55) ? ELD[1] : (v < -0.45 && u < 0.2) ? ELD[3] : ELD[2]);
    if (mood === 'angry') p.ellipse(24, 19, 12, 13, 0, (x, y, u, v) => ((x + y) % 2 === 0) ? c32('#f09a86') : 0);
    // ρυτίδες μετώπου
    for (const y of [8, 10]) p.rect(17, y, 14, 1, ELD[1]);
    // λευκά μαλλιά + κότσος
    p.ellipse(10, 14, 3.4, 6.4, 0, (x, y, u, v) => u < 0 ? WHITE[2] : WHITE[1]);
    p.ellipse(38, 14, 3.4, 6.4, 0, (x, y, u, v) => u < 0 ? WHITE[1] : WHITE[0]);
    p.ellipse(24, 4.6, 4.6, 3.8, 0, (x, y, u, v) => u < -0.1 ? WHITE[3] : WHITE[2]);
    p.rect(21, 7, 7, 1, RED[2]); p.rect(21, 8, 7, 1, RED[0]);
    // φρύδια
    if (mood === 'angry') {
      for (let i = 0; i < 9; i++) { p.rect(13 + i, 12 + Math.floor(i * 0.55), 1, 3, WHITE[3]); p.rect(35 - i, 12 + Math.floor(i * 0.55), 1, 3, WHITE[2]); }
    } else {
      p.rect(13, 12, 9, 3, WHITE[3]); p.rect(26, 12, 9, 3, WHITE[2]);
      p.set(13, 11, WHITE[2]); p.set(14, 11, WHITE[1]); p.set(34, 11, WHITE[1]); p.set(21, 11, WHITE[2]);
      p.rect(15, 15, 5, 1, WHITE[1]); p.rect(28, 15, 5, 1, WHITE[0]);
    }
    // μάτια
    if (mood === 'smile') {
      for (const ex of [15, 28]) { p.rect(ex, 20, 1, 1, dark); p.rect(ex + 1, 19, 4, 1, dark); p.rect(ex + 5, 20, 1, 1, dark); }
      p.rect(13, 23, 3, 2, c32('#f09a96')); p.rect(33, 23, 3, 2, c32('#f09a96'));
    } else if (mood === 'angry') {
      for (const ex of [15, 28]) { p.rect(ex, 18, 6, 4, c32('#ffffff')); p.rect(ex + 2, 18, 2, 4, c32('#2a1a14')); p.rect(ex, 18, 6, 1, c32('#c0392b')); }
    } else {
      p.rect(15, 19, 6, 1, dark); p.rect(28, 19, 6, 1, dark);
      p.set(14, 20, ELD[0]); p.set(21, 20, ELD[0]); p.set(27, 20, ELD[0]); p.set(34, 20, ELD[0]);
    }
    // μύτη
    p.ellipse(24, 25, 3.2, 3.6, 0, (x, y, u, v) => (v > 0.3 || u > 0.5) ? ELD[0] : ELD[1]);
    // στόμα (πίσω από μουστάκι)
    const mouth = mood === 'angry' ? (talk ? [22, 31, 5, 3] : [22, 31, 5, 2]) : (talk ? [22, 31, 5, 3] : [22, 31, 5, 1]);
    // γένι
    for (let y = 27; y < 48; y++) {
      const hw = 11 - (y - 27) * 0.32;
      for (let x = Math.round(24 - hw); x <= Math.round(24 + hw); x++) {
        const f = (x - (24 - hw)) / (2 * hw);
        let c = f < 0.3 ? WHITE[3] : f > 0.7 ? WHITE[1] : WHITE[2];
        if (((x * 2 + y) % 9) === 0) c = WHITE[1];
        p.set(x, y, c);
      }
    }
    p.rect(mouth[0], mouth[1], mouth[2], mouth[3], c32(mood === 'smile' ? '#7a2a34' : '#5a1a24'));
    if (mood === 'smile') { p.set(21, 30, c32('#7a2a34')); p.set(27, 30, c32('#7a2a34')); }
    // μουστάκι
    p.ellipse(19.5, 28.5, 6.4, 3, 0, (x, y, u, v) => v < 0 ? WHITE[3] : WHITE[1]);
    p.ellipse(28.5, 28.5, 6.4, 3, 0, (x, y, u, v) => v < 0 ? WHITE[2] : WHITE[1]);
    p.rect(11, 28, 2, 6, WHITE[1]); p.rect(35, 28, 2, 6, WHITE[0]);
    p.outline(c32('#1a1020'));
    return p.commit();
  }

  // --------------------------------------------------- Σύνδεση με το σύστημα --

  // ------------------------------------------- Maneki-neko (γατάκι τύχης) ---
  function manekiNeko() {
    const w = 30, h = 38, p = new Pix(w, h), WH = WHITE;
    p.rect(6, 30, 18, 8, RED[1]); p.rect(6, 30, 18, 1, RED[3]); p.rect(6, 37, 18, 1, RED[0]);
    p.rect(11, 33, 8, 2, GOLD[2]);
    p.ellipse(15, 24, 9, 8, 0, (x, y, u, v) => v > 0.45 ? WH[0] : u < -0.4 ? WH[1] : WH[2]);
    p.ellipse(15, 13, 9, 8, 0, (x, y, u, v) => v > 0.55 ? WH[0] : WH[2]);
    p.rect(6, 4, 4, 5, WH[1]); p.rect(20, 4, 4, 5, WH[1]); p.rect(7, 5, 2, 3, c32('#ff9fb4')); p.rect(21, 5, 2, 3, c32('#ff9fb4'));
    // μάτια, μουστάκια, μύτη
    p.rect(10, 12, 2, 2, c32('#1b1210')); p.rect(18, 12, 2, 2, c32('#1b1210'));
    p.set(14, 15, c32('#ff7a8a')); p.set(15, 15, c32('#ff7a8a')); p.set(14, 17, c32('#1b1210')); p.set(15, 17, c32('#1b1210'));
    p.set(6, 15, WH[0]); p.set(7, 16, WH[0]); p.set(23, 15, WH[0]); p.set(22, 16, WH[0]);
    p.rect(9, 12, 1, 1, WH[3]);
    // κολάρο + κουδουνάκι
    p.rect(8, 20, 14, 2, RED[2]); p.ellipse(15, 23, 2.2, 2.2, GOLD[2]); p.set(15, 24, GOLD[0]);
    // σηκωμένο πόδι
    p.rect(23, 14, 5, 10, WH[2]); p.rect(23, 13, 5, 2, WH[3]); p.rect(27, 14, 1, 10, WH[0]);
    p.rect(8, 28, 4, 2, WH[1]); p.rect(18, 28, 4, 2, WH[1]);
    p.outline(c32('#2a1a24'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // ------------------------------------------ Φανάρι δαπέδου (andon) --------
  function andon() {
    const w = 26, h = 52, p = new Pix(w, h), W = PAL.wood;
    p.rect(4, 46, 18, 6, W[0]); p.rect(4, 46, 18, 1, W[2]);
    p.rect(3, 6, 20, 40, W[0]);
    p.rect(5, 8, 16, 36, c32('#ffe2a0'));
    p.rect(5, 8, 16, 3, c32('#fff3c4')); p.rect(5, 41, 16, 3, c32('#f2c26a'));
    for (const x of [10, 15]) p.rect(x, 8, 1, 36, W[1]);
    for (const y of [20, 32]) p.rect(5, y, 16, 1, W[1]);
    p.rect(2, 3, 22, 4, W[1]); p.rect(2, 3, 22, 1, W[2]); p.rect(6, 0, 14, 3, W[0]);
    p.outline(c32('#2a1408'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // ------------------------- Συρόμενη πόρτα shoji με noren (έξοδος) ---------
  function shojiDoor() {
    const w = 64, h = 96, p = new Pix(w, h), W = PAL.wood;
    p.rect(2, 10, 60, 86, W[0]);
    p.rect(2, 10, 60, 2, W[2]);
    for (const x0 of [6, 34]) {
      p.rect(x0, 16, 24, 76, c32('#f6ecd0'));
      p.rect(x0, 16, 24, 2, c32('#fffaea')); p.rect(x0, 90, 24, 2, c32('#d9c79a'));
      for (let i = 1; i < 3; i++) p.rect(x0 + i * 8, 16, 1, 76, W[1]);
      for (let j = 1; j < 6; j++) p.rect(x0, 16 + j * 12, 24, 1, W[1]);
      p.rect(x0, 16, 24, 1, W[1]); p.rect(x0, 91, 24, 1, W[1]);
    }
    p.rect(30, 50, 4, 10, W[2]);  // λαβή
    p.rect(30, 50, 1, 10, W[3]);
    // noren (υφασμάτινη κουρτίνα) πάνω από την πόρτα
    p.rect(0, 0, 64, 4, W[1]);
    for (let i = 0; i < 4; i++) {
      const x0 = 3 + i * 15;
      p.rect(x0, 4, 13, 26, INDIGO[1]); p.rect(x0, 4, 13, 1, INDIGO[2]); p.rect(x0 + 12, 4, 1, 26, INDIGO[0]);
      p.rect(x0 + 5, 29, 3, 2, INDIGO[0]);
      p.ellipse(x0 + 6.5, 16, 3.5, 3.5, WHITE[2]); p.ellipse(x0 + 6.5, 16, 1.6, 1.6, INDIGO[1]);
    }
    p.outline(c32('#1b0f08'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  }

  // -------------------------------------- Ιπτάμενο katana (εμπόδιο, 1.2) ----
  // Κοιτάζει προς τα αριστερά (η λεπίδα μπροστά). Μέγεθος 54x11.
  function katana() {
    const w = 54, h = 11, p = new Pix(w, h);
    const ST = R(['#8d97b0', '#c4ccdc', '#eef2fa', '#ffffff']);
    // λεπίδα με λοξή αιχμή
    for (let x = 0; x < 38; x++) {
      const tip = x < 6 ? 6 - x : 0;
      const top = 3 + (x < 6 ? Math.floor(tip / 2) : 0), bot = 6 + (x < 4 ? 0 : 0);
      p.rect(x, top, 1, bot - top + 1, ST[2]);
      p.set(x, top, ST[3]);              // γυαλάδα πάνω
      p.set(x, bot, ST[0]);              // σκιά κάτω
      if (x > 8 && x % 2 === 0) p.set(x, 5, ST[1]); // hamon
    }
    // tsuba (χρυσός δίσκος)
    p.rect(38, 1, 3, 9, GOLD[2]); p.rect(38, 1, 1, 9, GOLD[3]); p.rect(40, 1, 1, 9, GOLD[0]);
    // λαβή με ρόμβους
    p.rect(41, 3, 11, 4, c32('#241418'));
    for (let x = 42; x < 51; x += 3) { p.set(x, 4, RED[2]); p.set(x + 1, 5, RED[2]); p.set(x, 6, RED[2]); }
    p.rect(51, 2, 3, 6, GOLD[1]); p.rect(51, 2, 1, 6, GOLD[3]);
    p.outline(c32('#1b1220'));
    return { c: p.commit(), ax: 0, ay: 5 };
  }


  // ---------------------- Κρεμαστός τοίχος + δοκάρι (τούνελ σκυψίματος) ------
  function panelTile() {
    const w = 32, h = 32, p = new Pix(w, h), W = PAL.wood;
    p.rect(0, 0, w, h, c32('#4a2414'));
    for (let x = 0; x < w; x += 8) { p.rect(x, 0, 1, h, c32('#2a1208')); p.rect(x + 1, 0, 1, h, c32('#6a3a1e')); }
    for (let y = 6; y < h; y += 11) p.rect(0, y, w, 1, c32('#35190c'));
    p.rect(0, 0, w, 2, c32('#2a1208'));
    for (const [x, y] of [[3, 14], [27, 14], [3, 26], [27, 26]]) { p.rect(x, y, 2, 2, GOLD[1]); p.set(x, y, GOLD[3]); }
    return { c: p.commit(), ax: 0, ay: 0 };
  }
  function beamLip() {
    const w = 32, h = 12, p = new Pix(w, h);
    p.rect(0, 0, w, h, RED[1]);
    p.rect(0, 0, w, 2, c32('#2a1208'));
    p.rect(0, 2, w, 2, RED[3]); p.rect(0, 4, w, 2, RED[2]);
    p.rect(0, 8, w, 1, RED[0]);
    p.rect(0, 9, w, 2, GOLD[2]); p.rect(0, 9, w, 1, GOLD[3]); p.rect(0, 11, w, 1, GOLD[0]);
    return { c: p.commit(), ax: 0, ay: 0 };
  }

  S.jpDecor = function (type, seed, opt) {
    switch (type) {
      case 'table': return table(seed);
      case 'lanternpole': return lanternPole();
      case 'bamboo': return bamboo(seed, (opt && opt.h) || 120);
      case 'sakura': return sakura(seed, (opt && opt.size) || 1);
      case 'torii': return torii();
      case 'stonelantern': return stoneLantern();
      case 'bonsai': return bonsai();
      case 'maneki': return manekiNeko();
      case 'andon': return andon();
      case 'shoji': return shojiDoor();
      case 'woodsign': return woodSign((opt && opt.lines) || ['CHO CHO SAN', 'ΔΡΟΣΙΑ']);
    }
    return null;
  };

  S.buildJP = function () {
    S.ramenTile = ramen();
    S.sunSpr = S.sun();
    S.cloudDaySpr = [S.cloudDay(1), S.cloudDay(2), S.cloudDay(3)];
    S.starSpr = S.starFx();
    S.katanaSpr = katana();
    S.panelTile = panelTile();
    S.beamLip = beamLip();
    S.boats = {};
    for (const n of [2, 3, 4]) S.boats[n] = boat(n);
    const fr = (m, b) => { const L = sensei({ mood: m, bob: b }); return { L, R: U.mirror(L) }; };
    S.sensei = { idle0: fr('idle', 0), idle1: fr('idle', 1), angry: fr('angry', 0), happy: fr('happy', 0), ax: 24, ay: 67 };
    S.portraits = {
      sensei: {
        neutral: senseiPortrait('neutral', false), talk: senseiPortrait('neutral', true),
        smile: senseiPortrait('smile', false), smileTalk: senseiPortrait('smile', true),
        angry: senseiPortrait('angry', false), angryTalk: senseiPortrait('angry', true)
      },
      angeliki: { smile: S.portrait('smile'), talk: S.portrait('talk') }
    };
  };
})();
