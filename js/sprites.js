/* ==========================================================================
   sprites.js — Όλα τα γραφικά φτιάχνονται εδώ με κώδικα (pixel-by-pixel).
   Δεν χρειάζονται εξωτερικές εικόνες. Αν αργότερα θες δικά σου PNG/spritesheet,
   αντικατάστησε τις συναρτήσεις εδώ ή φόρτωσε εικόνες στο Sprites.override.
   Στυλ: απαλό 16-bit, λεπτό σκούρο περίγραμμα, 4 αποχρώσεις ανά χρώμα,
   φως από πάνω αριστερά.
   ========================================================================== */
(function () {
  const R = U.ramp, c32 = U.c32, Pix = U.Pix;
  const S = {};

  // --------------------------------------------------------------- Παλέτες --
  // Αρχή: το έδαφος/πλατφόρμες είναι τα πιο φωτεινά, το διακοσμητικό φόντο
  // πιο σκούρο και ψυχρό, το παρασκήνιο (parallax) ακόμα σκοτεινότερο.
  const PAL = {
    outline: c32('#0b1f14'),
    outlineWarm: c32('#1a100b'),
    leafBroad: R(['#15462d', '#1f6d3b', '#2f9448', '#69c96b']),
    leafPine: R(['#103b33', '#17564a', '#237a5c', '#4aa87f']),
    leafCypress: R(['#0d3529', '#14533b', '#1e7550', '#43a173']),
    leafBush: R(['#17482d', '#24743c', '#38a24a', '#78d46c']),
    bark: R(['#2a1a10', '#47301d', '#684528', '#8a6139']),
    wood: R(['#3a2314', '#5d3b20', '#85592f', '#b0814a']),
    iron: R(['#14141c', '#2a2b3a', '#454a5e', '#7b8499']),
    skin: R(['#c28660', '#dea67f', '#f0c49f']),
    hair: R(['#22120a', '#3b2214', '#5a361f', '#7d4d2b']),
    dress: R(['#b23671', '#e4529a', '#ff80b8', '#ffc3de']),
    grass: R(['#1c5a2b', '#2e8a3d', '#4cb84e', '#8be26f']),
    stone: R(['#4f586b', '#76819a', '#a1abc0'])
  };
  const DIRT = [
    R(['#2f1d12', '#4d311d', '#6c4627', '#8b6038']),
    R(['#2a1a10', '#442b1a', '#603f24', '#7e5733']),
    R(['#24160e', '#3b2516', '#553720', '#6f4b2b']),
    R(['#1f130c', '#33200f', '#4a301b', '#5f4125'])
  ];
  S.PAL = PAL;

  // --------------------------------------------------------- Βοηθητικά ------
  function ellMask(w, h, list) {
    const m = new Uint8Array(w * h);
    for (const [cx, cy, rx, ry] of list) {
      for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(h - 1, Math.ceil(cy + ry)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(w - 1, Math.ceil(cx + rx)); x++) {
          const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
          if (u * u + v * v <= 1) m[y * w + x] = 1;
        }
    }
    return m;
  }

  // Φύλλωμα: γέμισμα + "συστάδες" φύλλων με φως πάνω-αριστερά + περίγραμμα
  function leafPix(w, h, mask, ramp, outline, rng, opt) {
    const p = new Pix(w, h);
    const idx = new Int8Array(w * h).fill(-1);
    for (let i = 0; i < w * h; i++) if (mask[i]) idx[i] = 1;
    const pts = [];
    let tries = 0;
    while (pts.length < opt.clumps && tries++ < opt.clumps * 40) {
      const x = rng() * w, y = rng() * h;
      if (mask[Math.floor(y) * w + Math.floor(x)]) pts.push([x, y]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    for (const [cx, cy] of pts) {
      const rx = opt.rx[0] + rng() * (opt.rx[1] - opt.rx[0]);
      const ry = opt.ry[0] + rng() * (opt.ry[1] - opt.ry[0]);
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          if (x < 0 || y < 0 || x >= w || y >= h || !mask[y * w + x]) continue;
          const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
          if (u * u + v * v > 1) continue;
          let k = 2;
          if (v > 0.38) k = 0;
          else if (v < -0.3 && u < 0.5) k = 3;
          else if (v < 0.1 && u < -0.35) k = 3;
          idx[y * w + x] = k;
        }
    }
    // Γενική σκίαση (πάνω-αριστερά φωτεινό, κάτω-δεξιά σκούρο)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (idx[i] < 0) continue;
      const s = (x / w) * 0.45 + (y / h) * 0.55;
      if (s > 0.78 && idx[i] > 0) idx[i]--;
      else if (s < 0.2 && idx[i] === 2) idx[i] = 3;
    }
    for (let i = 0; i < w * h; i++) if (idx[i] >= 0) p.buf[i] = ramp[idx[i]];
    p.outline(outline);
    return p;
  }

  function blit(dst, srcPix, x, y) {
    const s = srcPix.buf;
    for (let j = 0; j < srcPix.h; j++) for (let i = 0; i < srcPix.w; i++) {
      const c = s[j * srcPix.w + i];
      if (c >>> 24) dst.set(x + i, y + j, c);
    }
  }

  function trunkPix(w, h, rng, o) {
    o = o || {};
    const flare = o.flare === undefined ? 5 : o.flare;
    const lean = o.lean || 0;
    const W = w + flare * 2 + 2;
    const p = new Pix(W + Math.abs(lean) + 2, h);
    const base = PAL.bark;
    for (let y = 0; y < h; y++) {
      const t = y / h;
      const cx = (W / 2) + Math.round(lean * (1 - t)) + (lean < 0 ? -lean : 0);
      let hw = w / 2;
      const fy = h - y;
      if (fy < 12) hw += flare * Math.pow(1 - fy / 12, 2);
      const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw) - 1;
      for (let x = x0; x <= x1; x++) {
        const f = (x - x0) / Math.max(1, x1 - x0);
        let k = f < 0.3 ? 2 : f > 0.72 ? 0 : 1;
        if (f < 0.12) k = 3;
        if (U.hash(x, Math.floor(y / 5), 11) < 0.16 && k > 0) k--;
        p.set(x, y, base[k]);
      }
    }
    p.outline(PAL.outlineWarm);
    return p;
  }

  // ------------------------------------------------------------ Δέντρα ------
  // Όλα τα decor επιστρέφουν {c: canvas, ax, ay} με άγκυρα κάτω-κέντρο.
  S.cypress = function (seed, h) {
    h = h || 96;
    const w = 34;
    const rng = U.rng(seed);
    const m = new Uint8Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      const t = y / h;
      const prof = Math.sin(Math.min(1, 0.03 + t * 0.97) * Math.PI * 0.5 + 0.0) ;
      const hw = 12 * Math.pow(Math.sin(Math.min(1, t * 1.05 + 0.02) * Math.PI * 0.5), 0.75) * (t > 0.82 ? 1 - (t - 0.82) * 0.5 : 1);
      for (let x = 0; x < w; x++) if (Math.abs(x + 0.5 - w / 2) <= hw) m[y * w + x] = 1;
    }
    const p = leafPix(w, h, m, PAL.leafCypress, PAL.outline, rng, { clumps: 46, rx: [2.2, 3.6], ry: [3, 5.5] });
    return { c: p.commit(), ax: w / 2, ay: h };
  };

  S.stonePine = function (seed, size) {
    size = size || 1;
    const w = Math.round(104 * size), h = Math.round(116 * size);
    const rng = U.rng(seed);
    const cx = w / 2, cy = Math.round(26 * size);
    const tr = trunkPix(7, Math.round(78 * size), rng, { flare: 4, lean: Math.round((rng() - 0.5) * 8) });
    const list = [
      [cx - 27 * size, cy + 3 * size, 22 * size, 9 * size],
      [cx + 27 * size, cy + 4 * size, 22 * size, 9 * size],
      [cx, cy - 4 * size, 32 * size, 12 * size],
      [cx - 12 * size, cy - 11 * size, 20 * size, 9 * size],
      [cx + 14 * size, cy - 10 * size, 18 * size, 8 * size],
      [cx, cy + 6 * size, 26 * size, 8 * size]
    ];
    const m = ellMask(w, h, list);
    const can = leafPix(w, h, m, PAL.leafPine, PAL.outline, rng, { clumps: Math.round(52 * size), rx: [4.5, 7.5], ry: [3, 4.5] });
    const p = new Pix(w, h);
    blit(p, tr, Math.round(cx - tr.w / 2), h - tr.h);
    blit(p, can, 0, 0);
    return { c: p.commit(), ax: w / 2, ay: h };
  };

  S.broadleaf = function (seed, size) {
    size = size || 1;
    const w = Math.round(104 * size), h = Math.round(112 * size);
    const rng = U.rng(seed);
    const cx = w / 2, cy = Math.round(38 * size);
    const tr = trunkPix(9, Math.round(70 * size), rng, { flare: 5, lean: Math.round((rng() - 0.5) * 4) });
    const list = [[cx, cy, 30 * size, 24 * size]];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rng() * 0.5;
      list.push([cx + Math.cos(a) * 26 * size, cy + Math.sin(a) * 19 * size,
        (11 + rng() * 6) * size, (10 + rng() * 5) * size]);
    }
    const m = ellMask(w, h, list);
    const can = leafPix(w, h, m, PAL.leafBroad, PAL.outline, rng, { clumps: Math.round(70 * size), rx: [4, 7], ry: [3, 5] });
    const p = new Pix(w, h);
    blit(p, tr, Math.round(cx - tr.w / 2), h - tr.h);
    blit(p, can, 0, 0);
    return { c: p.commit(), ax: w / 2, ay: h };
  };

  S.bush = function (seed, size) {
    size = size || 1;
    const w = Math.round(48 * size), h = Math.round(30 * size);
    const rng = U.rng(seed);
    const list = [[w / 2, h * 0.6, w * 0.36, h * 0.36]];
    const n = 4;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      list.push([w * (0.2 + t * 0.6), h * (0.5 + (rng() - 0.5) * 0.2), w * 0.2, h * 0.3]);
    }
    const m = ellMask(w, h, list);
    // Επίπεδη βάση
    for (let y = h - 2; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = 0;
    const p = leafPix(w, h, m, PAL.leafBush, PAL.outline, rng, { clumps: Math.round(18 * size), rx: [3, 5], ry: [2.2, 3.6] });
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  };

  S.grass = function (seed) {
    const rng = U.rng(seed);
    const w = 22, h = 14;
    const p = new Pix(w, h);
    const n = 5 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const bx = 3 + Math.floor(rng() * (w - 6));
      const bh = 6 + Math.floor(rng() * 7);
      const lean = (rng() - 0.5) * 6;
      for (let t = 0; t <= bh; t++) {
        const f = t / bh;
        const x = Math.round(bx + lean * f * f);
        const y = h - 1 - t;
        const col = f > 0.75 ? PAL.grass[3] : f > 0.4 ? PAL.grass[2] : PAL.grass[1];
        p.set(x, y, col);
        if (f < 0.35) p.set(x + 1, y, PAL.grass[0]);
      }
    }
    p.outline(c32('#10351d'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  };

  S.flower = function (seed) {
    const rng = U.rng(seed);
    const w = 10, h = 14;
    const p = new Pix(w, h);
    const cols = [['#ffffff', '#ffe27a'], ['#ffd2e3', '#ffe27a'], ['#ffe9a0', '#ffb347'], ['#e6d4ff', '#ffe27a']];
    const [petal, core] = cols[Math.floor(rng() * cols.length)];
    p.rect(4, 6, 1, 8, PAL.grass[1]);
    p.set(3, 10, PAL.grass[2]); p.set(2, 9, PAL.grass[2]); p.set(5, 12, PAL.grass[2]); p.set(6, 11, PAL.grass[2]);
    p.rect(3, 3, 3, 3, c32(petal));
    p.set(4, 2, c32(petal)); p.set(4, 6, c32(petal)); p.set(2, 4, c32(petal)); p.set(6, 4, c32(petal));
    p.set(4, 4, c32(core));
    p.outline(c32('#10351d'));
    return { c: p.commit(), ax: 5, ay: h - 1 };
  };

  S.mushroom = function (seed) {
    const w = 14, h = 11;
    const p = new Pix(w, h);
    p.rect(5, 6, 3, 4, c32('#d8cba7'));
    p.set(5, 6, c32('#efe3c3')); p.set(7, 9, c32('#a99c7a'));
    p.ellipse(6.5, 5, 5.5, 3.5, 0, (x, y, u, v) => (v < -0.3 && u < 0.2) ? c32('#f2e6c8') : v > 0.4 ? c32('#9c6b45') : c32('#c99a6a'));
    p.set(4, 3, c32('#fff7e0')); p.set(8, 4, c32('#fff7e0'));
    p.outline(c32('#2a170c'));
    return { c: p.commit(), ax: 6.5, ay: h - 1 };
  };

  S.pebbles = function (seed) {
    const rng = U.rng(seed);
    const w = 16, h = 8;
    const p = new Pix(w, h);
    const list = [[4, 5, 3.4, 2.4], [10, 5.5, 3, 2], [13, 6, 1.8, 1.4]];
    for (const [cx, cy, rx, ry] of list) {
      p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => (v < -0.2 && u < 0.2) ? PAL.stone[2] : v > 0.3 ? PAL.stone[0] : PAL.stone[1]);
    }
    p.outline(c32('#1c2030'));
    return { c: p.commit(), ax: 8, ay: h - 1 };
  };

  S.log = function (seed) {
    const w = 44, h = 22;
    const p = new Pix(w, h);
    const B = PAL.bark;
    // σώμα
    for (let y = 2; y < 20; y++) {
      const v = (y - 2) / 17;
      for (let x = 9; x < 41; x++) {
        let k = v < 0.22 ? 3 : v < 0.55 ? 2 : v < 0.82 ? 1 : 0;
        if (U.hash(x >> 1, y >> 2, 5) < 0.14 && k > 0) k--;
        if ((x === 40) && k > 0) k--;
        p.set(x, y, B[k]);
      }
    }
    // ρόζος
    p.ellipse(27, 10, 2.5, 2, 0, (x, y, u, v) => v > 0 ? B[0] : B[1]);
    // κομμένη επιφάνεια με δακτυλίους
    p.ellipse(9, 11, 7.5, 9, 0, (x, y, u, v) => {
      const d = Math.sqrt(u * u + v * v);
      if (d > 0.82) return c32('#9d7040');
      const ring = Math.floor(d * 5);
      return (ring % 2 === 0) ? c32('#e2b676') : c32('#c48e52');
    });
    p.set(9, 11, c32('#8a5a2e'));
    p.outline(PAL.outlineWarm);
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  };

  S.bench = function () {
    const w = 46, h = 28;
    const p = new Pix(w, h);
    const W = PAL.wood, I = PAL.iron;
    // πόδια/πλευρές σίδερο
    for (const x0 of [5, 37]) {
      p.rect(x0, 4, 3, 24, I[1]);
      p.rect(x0, 4, 1, 24, I[2]);
      p.rect(x0 - 1, 26, 5, 2, I[1]);
      p.rect(x0 - 1, 26, 5, 1, I[2]);
    }
    // ράχη (2 σανίδες)
    for (const y0 of [3, 8]) {
      p.rect(3, y0, 40, 4, W[2]);
      p.rect(3, y0, 40, 1, W[3]);
      p.rect(3, y0 + 3, 40, 1, W[0]);
    }
    // κάθισμα
    p.rect(2, 15, 42, 4, W[2]);
    p.rect(2, 15, 42, 1, W[3]);
    p.rect(2, 18, 42, 1, W[0]);
    p.rect(2, 19, 42, 2, W[1]);
    p.outline(PAL.outlineWarm);
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  };

  S.lamp = function () {
    const w = 24, h = 104;
    const p = new Pix(w, h);
    const I = PAL.iron;
    // βάση
    p.rect(6, 94, 12, 4, I[1]); p.rect(8, 90, 8, 4, I[1]); p.rect(6, 94, 12, 1, I[2]);
    p.rect(4, 98, 16, 5, I[0]); p.rect(4, 98, 16, 1, I[2]); p.rect(5, 99, 3, 3, I[1]);
    // κορμός
    p.rect(10, 26, 4, 66, I[1]); p.rect(10, 26, 1, 66, I[3]); p.rect(13, 26, 1, 66, I[0]);
    // δαχτυλίδια
    for (const y of [34, 86]) { p.rect(8, y, 8, 2, I[2]); p.rect(8, y + 1, 8, 1, I[0]); }
    // φανάρι: κάτω πλαίσιο, γυαλί, καπάκι
    p.rect(6, 22, 12, 4, I[1]); p.rect(6, 22, 12, 1, I[2]);
    p.rect(7, 8, 10, 14, c32('#ffe3ee'));
    p.rect(7, 8, 2, 14, c32('#fff9fb'));
    p.rect(15, 8, 2, 14, c32('#ff9fc4'));
    p.rect(11, 8, 2, 14, c32('#ffd0e2'));
    p.rect(6, 8, 1, 14, I[1]); p.rect(17, 8, 1, 14, I[1]);
    p.rect(11, 8, 1, 14, I[1]);
    // καπέλο
    p.rect(5, 5, 14, 3, I[1]); p.rect(5, 5, 14, 1, I[3]);
    p.rect(7, 3, 10, 2, I[1]); p.rect(9, 1, 6, 2, I[2]); p.rect(11, 0, 2, 1, I[3]);
    p.outline(c32('#0a0a12'));
    return { c: p.commit(), ax: w / 2, ay: h - 1, bulb: { x: 12, y: 15 } };
  };

  // Πινακίδα τοπωνυμίου (λευκή με μαύρο πλαίσιο, όπως οι ελληνικές πινακίδες οικισμού)
  S.sign = function (lines) {
    const cfg = CFG.SIGN;
    const widest = Math.ceil(Math.max(...lines.map(l => Font.width(l, 1.5))));
    const bw = widest + 14, bh = lines.length * 13 + 9;
    const poleH = 34;
    const w = bw + 4, h = bh + poleH + 2;
    const p = new Pix(w, h);
    const pole = c32(cfg.pole);
    const poleDk = c32('#4a5262');
    const poleLt = c32('#a8b1c2');
    const px = Math.floor(w / 2) - 1;
    p.rect(px, bh, 3, poleH, pole); p.rect(px, bh, 1, poleH, poleLt); p.rect(px + 2, bh, 1, poleH, poleDk);
    p.rect(px - 1, bh + poleH - 1, 5, 1, poleDk);
    const bg = c32(cfg.bg), bd = c32(cfg.border);
    p.rect(2, 1, bw, bh, bd);
    p.rect(4, 3, bw - 4, bh - 4, bg);
    // λάμψη στη γωνία
    p.rect(5, 4, 3, 1, c32('#ffffff'));
    p.commit();
    const ctx = p.canvas.getContext('2d');
    lines.forEach((l, i) => {
      const s = Font.sprite(l, cfg.text, null, 1.5);
      ctx.drawImage(s, Math.round(2 + (bw - s.width) / 2) + 0, 5 + i * 13);
    });
    return { c: p.canvas, ax: w / 2, ay: h - 1 };
  };

  // Πύλη εξόδου πάρκου
  S.gate = function () {
    const w = 72, h = 104;
    const p = new Pix(w, h);
    const St = PAL.stone, I = PAL.iron;
    // θύρα φωτός (ζεστή)
    for (let y = 22; y < h - 2; y++) for (let x = 14; x < w - 14; x++) {
      const dx = Math.abs(x - w / 2) / (w / 2 - 14);
      const k = dx < 0.35 ? c32('#fff0c4') : dx < 0.7 ? c32('#ffd9a0') : c32('#f2b27a');
      p.set(x, y, k);
    }
    // καμάρα
    for (let x = 12; x < w - 12; x++) {
      const t = (x - 12) / (w - 24);
      const ya = 24 - Math.round(Math.sin(t * Math.PI) * 14);
      p.rect(x, ya, 1, 3, I[2]);
      p.set(x, ya, I[3]);
    }
    // κολώνες
    for (const x0 of [2, w - 16]) {
      p.rect(x0, 20, 14, h - 22, St[1]);
      p.rect(x0, 20, 4, h - 22, St[2]);
      p.rect(x0 + 11, 20, 3, h - 22, St[0]);
      for (let y = 26; y < h - 6; y += 10) { p.rect(x0, y, 14, 1, St[0]); p.rect(x0 + 5, y + 5, 4, 1, St[0]); }
      // κάλυμμα
      p.rect(x0 - 2, 16, 18, 5, St[2]); p.rect(x0 - 2, 16, 18, 1, c32('#c4cde0')); p.rect(x0 - 2, 20, 18, 1, St[0]);
      // βάση
      p.rect(x0 - 2, h - 6, 18, 5, St[2]); p.rect(x0 - 2, h - 6, 18, 1, c32('#c4cde0'));
      // φανάρι
      p.rect(x0 + 3, 6, 8, 10, c32('#ffe3ee')); p.rect(x0 + 3, 6, 2, 10, c32('#ffffff'));
      p.rect(x0 + 9, 6, 2, 10, c32('#ff9fc4'));
      p.rect(x0 + 1, 3, 12, 3, I[1]); p.rect(x0 + 5, 1, 4, 2, I[2]);
    }
    p.outline(c32('#0c0c14'));
    return { c: p.commit(), ax: w / 2, ay: h - 1 };
  };

  // ------------------------------------------------------- Αντικείμενα ------
  function heartMask(w, h) {
    const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = ((x + 0.5) / w * 2 - 1) * 1.2;
      const Y = 1.3 - ((y + 0.5) / h) * 2.3;
      const a = X * X + Y * Y - 1;
      if (a * a * a - X * X * Y * Y * Y <= 0) m[y * w + x] = 1;
    }
    return m;
  }
  const HEART = R(['#9c1038', '#df2358', '#ff4f82', '#ffb7cd']);
  function heartPix(w, h, ramp, outline, flat) {
    const p = new Pix(w + 2, h + 2);
    const m = heartMask(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      let k = 1;
      const fx = x / w, fy = y / h;
      if (!flat) {
        if (fx + fy > 1.18) k = 0;
        else if (fx < 0.5 && fy < 0.5 && (fx + fy) < 0.62) k = 2;
        if (fx < 0.3 && fy < 0.34 && fx + fy < 0.5) k = 3;
      }
      p.set(x + 1, y + 1, ramp[k]);
    }
    p.outline(outline);
    return p;
  }
  S.heartItem = function () {
    const p = heartPix(14, 13, HEART, c32('#4a0720'));
    p.set(4, 4, c32('#ffffff')); p.set(3, 5, c32('#ffffff'));
    return { c: p.commit(), ax: p.w / 2, ay: p.h / 2 };
  };
  S.heartHud = function (full) {
    if (full) {
      const p = heartPix(14, 13, HEART, c32('#3f0519'));
      p.set(4, 4, c32('#ffffff')); p.set(3, 5, c32('#ffffff'));
      return p.commit();
    }
    const p = heartPix(14, 13, R(['#2b1020', '#33122a', '#3a1530', '#3a1530']), c32('#7a2c4c'), true);
    return p.commit();
  };

  S.teddy = function () {
    const w = 30, h = 34;
    const p = new Pix(w, h);
    const Y = R(['#a8731a', '#e0a328', '#f6cd48', '#ffe98c']);
    const sh = (u, v) => (v > 0.45 || u > 0.7) ? Y[0] : (v < -0.35 && u < 0.2) ? Y[3] : (u < -0.2 && v < 0.2) ? Y[2] : Y[1];
    // αυτιά
    p.ellipse(7.5, 5.5, 3.6, 3.6, 0, (x, y, u, v) => (u * u + v * v < 0.35) ? c32('#f2a3b4') : Y[1]);
    p.ellipse(22.5, 5.5, 3.6, 3.6, 0, (x, y, u, v) => (u * u + v * v < 0.35) ? c32('#f2a3b4') : Y[1]);
    // σώμα
    p.ellipse(15, 24, 8.6, 8.6, 0, (x, y, u, v) => sh(u, v));
    p.ellipse(15, 25, 5, 5.4, c32('#ffeaa3'));
    // πόδια
    p.ellipse(8.5, 31, 3.4, 2.6, 0, (x, y, u, v) => sh(u, v));
    p.ellipse(21.5, 31, 3.4, 2.6, 0, (x, y, u, v) => sh(u, v));
    p.ellipse(8.5, 31.2, 1.7, 1.2, c32('#ffd0dd'));
    p.ellipse(21.5, 31.2, 1.7, 1.2, c32('#ffd0dd'));
    // χέρια
    p.ellipse(5.5, 21, 2.6, 3.4, 0, (x, y, u, v) => sh(u, v));
    p.ellipse(24.5, 21, 2.6, 3.4, 0, (x, y, u, v) => sh(u, v));
    // κεφάλι
    p.ellipse(15, 11, 9.4, 8, 0, (x, y, u, v) => sh(u, v));
    // μουσούδα
    p.ellipse(15, 13.5, 4.3, 3.2, c32('#ffe9a6'));
    p.set(14, 12, c32('#5a3a1a')); p.set(15, 12, c32('#5a3a1a')); p.set(16, 12, c32('#5a3a1a')); p.set(15, 13, c32('#5a3a1a'));
    p.set(14, 15, c32('#5a3a1a')); p.set(16, 15, c32('#5a3a1a')); p.set(15, 16, c32('#5a3a1a'));
    // μάτια
    p.rect(10, 9, 2, 2, c32('#2a170c')); p.rect(19, 9, 2, 2, c32('#2a170c'));
    p.set(10, 9, c32('#ffffff')); p.set(19, 9, c32('#ffffff'));
    // ροζ φιόγκος
    p.ellipse(11.2, 19.5, 3.3, 2.2, c32('#ff6fa4'));
    p.ellipse(18.8, 19.5, 3.3, 2.2, c32('#ff6fa4'));
    p.rect(14, 18, 3, 3, c32('#d63d7c'));
    p.set(10, 18, c32('#ffc3da')); p.set(19, 18, c32('#ffc3da'));
    p.outline(c32('#4f330c'));
    return { c: p.commit(), ax: p.w / 2, ay: p.h / 2 };
  };

  S.sushi = function () {
    const w = 30, h = 22;
    const p = new Pix(w, h);
    p.ellipse(15, 17, 13, 4, c32('#2a2f46'));
    p.ellipse(15, 16, 12, 3, c32('#3b4263'));
    p.ellipse(15, 12, 9.5, 5, 0, (x, y, u, v) => v < -0.3 ? c32('#ffffff') : v > 0.4 ? c32('#d9dde8') : c32('#f4f6fb'));
    p.ellipse(15, 8.6, 10, 4.4, 0, (x, y, u, v) => (Math.abs(Math.sin(x * 0.9)) > 0.75 && v > -0.4) ? c32('#ffd2b8') : v < -0.3 ? c32('#ff9a6e') : v > 0.4 ? c32('#e5603c') : c32('#fb7a52'));
    p.rect(13, 8, 4, 8, c32('#1f3a2a'));
    p.rect(13, 8, 4, 1, c32('#3a6b4a'));
    p.outline(c32('#2a1210'));
    return { c: p.commit(), ax: p.w / 2, ay: p.h / 2 };
  };

  S.spike = function () {
    const w = 32, h = 32;
    const p = new Pix(w, h);
    const sd = R(['#3a4560', '#7e8fa8', '#c8d3e0', '#ffffff']);
    // πλάκα βάσης
    p.rect(0, 26, 32, 6, c32('#4b5163'));
    p.rect(0, 26, 32, 1, c32('#8a93aa'));
    p.rect(0, 31, 32, 1, c32('#2a2e3c'));
    for (const x of [3, 14, 25]) p.set(x, 28, c32('#aab3c8'));
    // 4 ακίδες
    for (let i = 0; i < 4; i++) {
      const bx = i * 8, tipX = bx + 4;
      for (let y = 5; y < 26; y++) {
        const t = (y - 5) / 20;
        const hw = 1 + t * 3;
        for (let x = Math.floor(tipX - hw); x < Math.ceil(tipX + hw); x++) {
          if (x + 0.5 < tipX - hw || x + 0.5 > tipX + hw) continue;
          let col = x < tipX ? sd[2] : sd[1];
          if (x < tipX - hw + 1 && x < tipX) col = sd[3];
          if (y < 11) col = (x < tipX) ? c32('#ff8aa4') : c32('#e0345f');
          p.set(x, y, col);
        }
      }
    }
    p.outline(c32('#161826'));
    return { c: p.commit(), ax: 16, ay: 31 };
  };

  S.flag = function (active, frame) {
    const w = 30, h = 60;
    const p = new Pix(w, h);
    const I = PAL.iron;
    p.rect(6, 8, 3, 52, I[2]); p.rect(6, 8, 1, 52, I[3]); p.rect(8, 8, 1, 52, I[1]);
    p.rect(3, 56, 9, 4, I[1]); p.rect(3, 56, 9, 1, I[3]);
    p.ellipse(7.5, 6, 3, 3, c32(active ? '#fff0f5' : '#b8bfce'));
    // πανί
    const wave = frame ? 1 : 0;
    const cloth = active ? R(['#a52a5c', '#e4529a', '#ff7fb5', '#ffc3de']) : R(['#6a7080', '#929aac', '#b8bfce', '#d5dbe8']);
    for (let x = 0; x < 17; x++) {
      const dy = Math.round(Math.sin((x + wave * 3) * 0.55) * 1.2);
      for (let y = 0; y < 12 - Math.floor(x / 5); y++) {
        let k = y < 2 ? 3 : y > 8 ? 0 : 2;
        if (x > 11) k = Math.max(0, k - 1);
        p.set(10 + x, 10 + y + dy, cloth[k]);
      }
    }
    if (active) { p.set(15, 14, c32('#fff')); p.set(16, 14, c32('#fff')); p.set(15, 15, c32('#fff')); }
    p.outline(c32('#14141c'));
    return { c: p.commit(), ax: 7.5, ay: h - 1 };
  };

  // -------------------------------------------------------- Παίκτρια --------
  const PL = {
    hair: PAL.hair, skin: PAL.skin,
    top: R(['#0b0b10', '#17171f', '#262633', '#383848']),
    jeans: R(['#1f4380', '#2f5fa8', '#4580c8', '#6aa0e0']),
    frame: c32('#121218'), lens: c32('#f1e2d6'), lensSh: c32('#e4cdbd'), eye: c32('#2a1a1a'),
    mouth: c32('#c2506a'), blush: c32('#f4a39f'), shoe: c32('#15151b'), shoeLt: c32('#3a3a48'),
    outline: c32('#1a0d12')
  };
  function curl(p, cx, cy, r, ramp) {
    p.ellipse(cx, cy, r, r, 0, (x, y, u, v) => (v < -0.35 && u < 0.3) ? ramp[3] : (v > 0.45 || u > 0.75) ? ramp[0] : (u < -0.2 && v < 0.3) ? ramp[2] : ramp[1]);
  }
  // pose: {by, lLeg:[dx,dy], rLeg:[dx,dy], lHand:[x,y], rHand:[x,y], sway, hairLift, eyes, mouth, dir}
  function playerFrame(pose) {
    const p = new Pix(32, 32);
    const H = PL.hair, K = PL.skin, D = PL.top;
    const by = pose.by || 0, sway = pose.sway || 0, hl = pose.hairLift || 0;
    const dir = pose.dir || 1;

    // Πίσω μαλλιά (σγουρά)
    const back = [
      [16, 8.8 + by, 7.4], [10.4, 11.8 + by, 3.9], [9.8, 16 + by - hl, 3.6], [10, 20.6 + by - hl, 3.3],
      [21.6, 11.8 + by, 3.9], [22.2, 16 + by - hl, 3.6], [22, 20.6 + by - hl, 3.3],
      [8, 14.5 + by, 2.4], [24, 14.5 + by, 2.4], [8.2, 19 + by - hl, 2.4], [23.8, 19 + by - hl, 2.4],
      [9.4, 23.4 + by - hl, 2.4], [22.6, 23.4 + by - hl, 2.4]
    ];
    for (const [cx, cy, r] of back) p.ellipse(cx + sway * 0.4, cy, r, r, H[1]);
    for (const [cx, cy, r] of back) curl(p, cx + sway * 0.4, cy, r * 0.82, H);

    // Πόδια
    const legs = [[pose.lLeg || [0, 0], 12.5], [pose.rLeg || [0, 0], 18.5]];
    for (const [[dx, dy], lx] of legs) {
      const x0 = Math.round(lx + dx);
      const top = 26 + by, J = PL.jeans;
      for (let y = top; y <= 28 + dy; y++) { p.set(x0 - 1, y, J[2]); p.set(x0, y, J[1]); p.set(x0 + 1, y, J[0]); }
      const sy = 28 + dy;
      p.rect(x0 - 1, sy + 1, 4, 2, PL.shoe);
      p.rect(x0 - 1, sy + 1, 4, 1, PL.shoeLt);
    }

    // Χέρια (πίσω από το φόρεμα όταν κρέμονται)
    function arm(sx, sy, hx, hy) {
      p.line(sx, sy, hx, hy, K[1]);
      p.line(sx + (sx < 16 ? -1 : 1), sy, hx + (sx < 16 ? -1 : 1), hy, K[0]);
      p.set(hx, hy, K[2]);
    }
    const lh = pose.lHand || [9, 25], rh = pose.rHand || [22, 25];
    arm(10, 21 + by, lh[0], lh[1] + by * (lh[1] > 22 ? 0 : 1));
    arm(21, 21 + by, rh[0], rh[1] + by * (rh[1] > 22 ? 0 : 1));

    // Τζιν (λεκάνη) + μαύρη μπλούζα
    const J = PL.jeans;
    for (let i = 0; i < 3; i++) {
      const y = 24 + i + by, s2 = Math.round(sway * 0.4);
      for (let x = 12 + s2; x <= 20 + s2; x++) p.set(x, y, x < 14 + s2 ? J[2] : x > 18 + s2 ? J[0] : J[1]);
    }
    p.set(16, 26 + by, J[0]);
    const hw = [4, 5, 5, 5, 5, 5];
    for (let i = 0; i < hw.length; i++) {
      const y = 19 + i + by;
      const s = Math.round(sway * (i / 5));
      for (let x = 16 - hw[i] + s; x < 16 + hw[i] + s; x++) {
        const f = (x - (16 - hw[i] + s)) / (hw[i] * 2 - 1);
        p.set(x, y, f < 0.25 ? D[2] : f > 0.75 ? D[0] : D[1]);
      }
    }
    p.set(12, 24 + by, D[1]); p.set(19, 24 + by, D[0]);
    // μανίκια
    p.rect(9, 19 + by, 2, 2, D[2]); p.rect(21, 19 + by, 2, 2, D[1]);

    // Πρόσωπο
    p.ellipse(16, 12.6 + by, 6.2, 5.9, 0, (x, y, u, v) => (u > 0.55) ? K[0] : (v > 0.7) ? K[0] : (u < -0.3 && v < 0.2) ? K[2] : K[1]);
    // Γυαλιά
    const lensY = 10 + by;
    for (const lx of [10, 17]) {
      for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 5; xx++) {
        if ((xx === 0 || xx === 4) && (yy === 0 || yy === 4)) continue;      // στρογγυλεμένες γωνίες
        const ring = xx === 0 || xx === 4 || yy === 0 || yy === 4;
        p.set(lx + xx, lensY + yy, ring ? PL.frame : (yy === 3 ? PL.lensSh : PL.lens));
      }
    }
    p.set(15, lensY + 1, PL.frame); p.set(16, lensY + 1, PL.frame);
    // Μάτια
    const ex = dir > 0 ? 1 : 0;
    if (pose.eyes === 'x') {
      for (const lx of [11, 18]) {
        p.set(lx + ex, lensY + 1, PL.eye); p.set(lx + 2 + ex, lensY + 1, PL.eye); p.set(lx + 1 + ex, lensY + 2, PL.eye);
        p.set(lx + ex, lensY + 3, PL.eye); p.set(lx + 2 + ex, lensY + 3, PL.eye);
      }
    } else {
      for (const lx of [11, 18]) { p.set(lx + 1 + ex, lensY + 2, PL.eye); }
    }
    // Μάγουλα, μύτη, στόμα
    p.set(11, 16 + by, PL.blush); p.set(21, 16 + by, PL.blush);
    p.set(12, 15 + by, K[2 - 2]); p.set(20, 15 + by, K[0]);
    p.set(16 + (dir > 0 ? 1 : 0), 15 + by, K[0]);
    if (pose.mouth === 'o') { p.set(15, 17 + by, PL.mouth); p.set(16, 17 + by, PL.mouth); p.set(15, 18 + by, PL.mouth); p.set(16, 18 + by, PL.mouth); }
    else {
      p.set(13, 16 + by, PL.mouth); p.set(18, 16 + by, PL.mouth);
      p.rect(14, 16 + by, 4, 1, c32('#fff6f0'));
      p.rect(14, 17 + by, 4, 1, PL.mouth);
    }

    // Μπροστινές τούφες και αφέλειες
    const front = [[10, 15 + by, 2.3], [9.8, 19.4 + by - hl, 2.3], [10, 23 + by - hl, 2.1], [22, 15 + by, 2.3], [22.2, 19.4 + by - hl, 2.3], [22, 23 + by - hl, 2.1]];
    for (const [cx, cy, r] of front) curl(p, cx + sway * 0.3, cy, r, H);
    const bangs = [[10.4, 7.6 + by, 2.7], [13.6, 6.5 + by, 2.7], [17.6, 6.5 + by, 2.7], [21, 7.6 + by, 2.7], [16, 5.6 + by, 2.6]];
    for (const [cx, cy, r] of bangs) curl(p, cx, cy, r, H);
    p.outline(PL.outline);
    return p.commit();
  }

  function buildPlayer() {
    const A = {};
    const mk = (name, pose) => {
      const r = playerFrame(Object.assign({ dir: 1 }, pose));
      A[name] = { R: r, L: U.mirror(playerFrame(Object.assign({}, pose, { dir: -1 }))) };
    };
    mk('idle0', { by: 0 });
    mk('idle1', { by: 1, hairLift: 0 });
    mk('run0', { by: 0, lLeg: [-1, 0], rLeg: [1, -2], lHand: [12, 26], rHand: [20, 23], sway: -1 });
    mk('run1', { by: -1, lLeg: [0, 0], rLeg: [0, 0], lHand: [10, 25], rHand: [21, 25], sway: 0 });
    mk('run2', { by: 0, lLeg: [1, -2], rLeg: [-1, 0], lHand: [10, 23], rHand: [19, 26], sway: 1 });
    mk('run3', { by: -1, lLeg: [0, 0], rLeg: [0, 0], lHand: [10, 25], rHand: [21, 25], sway: 0 });
    mk('jump', { by: -1, lLeg: [-1, -3], rLeg: [1, -4], lHand: [5, 16], rHand: [26, 16], hairLift: 2, mouth: 'o' });
    mk('fall', { by: 0, lLeg: [-2, -1], rLeg: [2, -1], lHand: [4, 21], rHand: [27, 21], hairLift: -1 });
    // σκυφτή: κόβουμε 10 γραμμές από τη μέση (κεφάλι + παπούτσια), ύψος 22
    const sq = src => {
      const c = U.canvas(32, 22), x = c.getContext('2d');
      x.drawImage(src, 0, 0, 32, 16, 0, 0, 32, 16);
      x.drawImage(src, 0, 26, 32, 6, 0, 16, 32, 6);
      return c;
    };
    A.crouch = { R: sq(A.idle0.R), L: sq(A.idle0.L) };
    mk('hurt', { by: -1, lLeg: [-1, -2], rLeg: [1, -3], lHand: [5, 15], rHand: [26, 15], eyes: 'x', mouth: 'o', hairLift: 2 });
    return A;
  }

  // ------------------------------------------------- Έδαφος (autotile) ------
  // nb: {u,d,l,r} γειτονικά solid. depth: πόσα solid από πάνω (0 = επιφάνεια)
  S.terrainTile = function (tx, ty, nb, depth) {
    const T = 32, p = new Pix(T, T);
    const G = PAL.grass, D = DIRT[Math.min(3, depth)], ST = PAL.stone;
    const Rr = 6;
    const wx0 = tx * T, wy0 = ty * T;
    const underside = x => 2 + Math.floor(U.hash((wx0 + x) >> 1, ty, 3) * 5);
    const sideRough = y => Math.floor(U.hash(tx, (wy0 + y) >> 1, 9) * 2.4);
    const grassTh = x => {
      const wx = wx0 + x;
      let g = 8 + 2.2 * Math.sin(wx * 0.55) + 1.6 * Math.sin(wx * 1.37 + 1.3) + (U.hash(wx, 4, 1) - 0.5) * 1.6;
      return Math.max(5, Math.min(11, Math.round(g)));
    };
    function inside(x, y) {
      if (x < 0) return nb.l; if (x >= T) return nb.r; if (y < 0) return nb.u; if (y >= T) return nb.d;
      const c = (dx, dy) => dx * dx + dy * dy > Rr * Rr;
      if (!nb.u && !nb.l && x < Rr && y < Rr && c(Rr - x - 0.5, Rr - y - 0.5)) return false;
      if (!nb.u && !nb.r && x >= T - Rr && y < Rr && c(x + 0.5 - (T - Rr), Rr - y - 0.5)) return false;
      if (!nb.d && !nb.l && x < Rr && y >= T - Rr && c(Rr - x - 0.5, y + 0.5 - (T - Rr))) return false;
      if (!nb.d && !nb.r && x >= T - Rr && y >= T - Rr && c(x + 0.5 - (T - Rr), y + 0.5 - (T - Rr))) return false;
      if (!nb.d && y > T - 1 - underside(x)) return false;
      if (!nb.l && x < sideRough(y) && y > 3) return false;
      if (!nb.r && x >= T - sideRough(y + 31) && y > 3) return false;
      return true;
    }
    const grassOn = !nb.u;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      if (!inside(x, y)) continue;
      const gt = grassTh(x);
      const inGrass = grassOn && y < gt;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      if (edge) { p.set(x, y, inGrass || (grassOn && y < gt + 1) ? c32('#0d2c18') : PAL.outlineWarm); continue; }
      let col;
      const wx = wx0 + x, wy = wy0 + y;
      if (inGrass) {
        const n = U.hash(wx, wy, 2);
        if (y === 1) col = n < 0.55 ? G[3] : G[2];
        else if (y >= gt - 1) col = G[0];
        else if (y >= gt - 3) col = n < 0.7 ? G[1] : G[0];
        else col = n < 0.12 ? G[3] : n < 0.8 ? G[2] : G[1];
        if (!nb.l && x < 3) col = G[Math.max(0, (col === G[3] ? 2 : 1))];
        if (!nb.r && x > T - 4) col = G[Math.min(col === G[3] ? 2 : 1, 1)];
      } else {
        const n = U.hash(wx >> 1, wy >> 1, 7);
        col = n < 0.17 ? D[0] : n > 0.9 ? D[2] : D[1];
        if (n > 0.975) col = D[3];
        // πλευρικός φωτισμός
        if (!nb.l && x <= 3) col = D[2];
        if (!nb.r && x >= T - 4) col = D[0];
        if (!nb.d && y >= T - 4 - underside(x) + 2) col = D[0];
        // σκιά κάτω από το γρασίδι
        if (grassOn && y === gt) col = D[0];
      }
      p.set(x, y, col);
    }
    // Βότσαλα στο χώμα
    const rng = U.rng(tx * 977 + ty * 131);
    const np = depth === 0 ? 1 : 2;
    for (let i = 0; i < np; i++) {
      const cx = 5 + rng() * 22, cy = (grassOn ? 15 : 6) + rng() * (grassOn ? 12 : 20);
      const rx = 2 + rng() * 1.6, ry = 1.4 + rng() * 0.9;
      if (!inside(Math.floor(cx), Math.floor(cy))) continue;
      p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => {
        if (!inside(x, y)) return 0;
        return (v < -0.15 && u < 0.2) ? ST[2] : v > 0.3 ? ST[0] : ST[1];
      });
    }
    return p.commit();
  };

  // ---------------------------------------------- Σκηνικό (ουρανός κλπ) -----
  S.moon = function () {
    const w = 64, h = 64;
    const p = new Pix(w, h);
    // στρογγυλά "halo" με διαβαθμίσεις (stepped, όχι θολά)
    const halo = (r, col) => p.ellipse(32, 32, r, r, col);
    halo(31, c32('#27346f')); halo(27, c32('#2f3f82'));
    p.ellipse(32, 32, 20, 20, 0, (x, y, u, v) => {
      const d = u * u + v * v;
      let col = c32('#f6efd2');
      if (u > 0.25 && v > 0.1) col = c32('#e3dab4');
      if (u > 0.6 && v > 0.3) col = c32('#cfc59b');
      if (u < -0.45 && v < -0.35) col = c32('#fffbe8');
      return col;
    });
    const crater = (cx, cy, r) => p.ellipse(cx, cy, r, r, 0, (x, y, u, v) => (v < -0.2 && u < 0.2) ? c32('#d2c8a0') : c32('#c4b98f'));
    crater(27, 27, 3.2); crater(38, 36, 4.2); crater(30, 41, 2.4); crater(40, 26, 2);
    return { c: p.commit(), ax: 32, ay: 32 };
  };

  S.cloud = function (seed) {
    const rng = U.rng(seed);
    const w = 96, h = 30;
    const p = new Pix(w, h);
    const list = [[48, 19, 30, 7], [30, 15, 16, 8], [58, 13, 20, 9], [74, 18, 14, 6]];
    const C = R(['#222f66', '#2c3b7a', '#3a4b8f', '#5062a8']);
    for (const [cx, cy, rx, ry] of list) p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => v > 0.35 ? C[0] : v < -0.35 ? C[3] : C[1]);
    return { c: p.commit(), ax: w / 2, ay: h / 2 };
  };

  // ---------------------------------------------- Πορτρέτο διαλόγων (48x48) --
  S.portrait = function (mood) {
    const W = 48, p = new Pix(W, W);
    const Hh = PAL.hair, K = PAL.skin;
    const top = c32('#0d0d13'), topLt = c32('#1f1f2b');
    const silver = c32('#d4d4e0'), silverLt = c32('#f4f4fb');
    // μαλλιά πίσω: μακριά, φουντωτά, σγουρά
    p.ellipse(24, 27, 19.5, 23, 0, (x, y, u, v) => (u < -0.5 && v < 0.2) ? Hh[2] : (u > 0.55 || v > 0.7) ? Hh[0] : Hh[1]);
    for (let y = 10; y <= 46; y += 4) for (const sd of [-1, 1]) {
      const wob = Math.sin(y * 0.8 + sd) * 1.2;
      curl(p, sd < 0 ? 6.2 + wob : 41.8 - wob, y, 3.3, Hh);
    }
    // ώμοι / μαύρη μπλούζα
    p.ellipse(24, 56, 23, 17, 0, (x, y, u, v) => (u < -0.5) ? topLt : top);
    // λαιμός + ντεκολτέ
    p.rect(20, 33, 9, 8, K[0]); p.rect(20, 33, 3, 8, K[1]);
    p.ellipse(24, 41, 7.5, 4.5, 0, (x, y, u, v) => v > 0.55 ? K[0] : K[1]);
    // λεπτό ασημένιο κολιέ
    for (let x = 18; x <= 30; x++) { const t = (x - 24) / 6.5; p.set(x, 38 + Math.round(t * t * 4), silver); }
    p.set(24, 43, silverLt); p.set(24, 44, silver); p.set(23, 44, silverLt);
    // πρόσωπο
    p.ellipse(24, 23, 11.2, 13.6, 0, (x, y, u, v) => (u > 0.55 || v > 0.78) ? K[0] : (u < -0.35 && v > -0.2 && v < 0.5) ? K[2] : K[1]);
    // μαλλιά μπροστά (χωρίστρα στη μέση)
    for (let y = 4; y < 18; y++) for (let x = 8; x < 40; x++) {
      const u = (x + 0.5 - 24) / 15.5, v = (y + 0.5 - 16) / 12;
      if (u * u + v * v > 1) continue;
      const hairline = 11 + Math.abs(x - 24) * 0.3 + Math.sin(x * 0.9) * 0.6;
      if (y > hairline) continue;
      p.set(x, y, (x + y) % 5 === 0 ? Hh[3] : (u < -0.2 && v < 0) ? Hh[2] : Hh[1]);
    }
    // μακριές κυματιστές τούφες μπροστά, πάνω από τους ώμους
    for (const sd of [-1, 1]) for (let y = 12; y <= 46; y += 3) {
      const wob = Math.sin(y * 0.55 + sd * 1.5) * 1.4;
      const cx = sd < 0 ? 10 + wob : 38 - wob;
      const r = y < 22 ? 3 : 3.6;
      curl(p, cx, y, r, Hh);
    }
    // φρύδια (πιο έντονα)
    for (const [x0, dir] of [[15, 1], [28, -1]]) {
      for (let k = 0; k < 6; k++) {
        const yy = 15 + (dir > 0 ? -Math.floor(k / 3) : -Math.floor((5 - k) / 3)) + 1;
        p.set(x0 + k, yy, Hh[0]);
        if (k > 0 && k < 5) p.set(x0 + k, yy - 1, Hh[1]);
      }
    }
    // γυαλιά: μαύρα, στρογγυλά · μικρά, ήρεμα μάτια
    const frame = c32('#121218'), lens = c32('#f4e4d8'), lensSh = c32('#e8cfbf');
    const sclera = c32('#f1ebe4'), iris = c32('#3a200f'), irisLt = c32('#6a4122');
    for (const cx of [19.5, 29.5]) {
      p.ellipse(cx, 22, 4.7, 4.2, 0, (x, y, u, v) => v > 0.45 ? lensSh : lens);
      for (let a = 0; a < 6.283; a += 0.03) {
        p.set(cx + Math.cos(a) * 4.9, 22 + Math.sin(a) * 4.4, frame);
      }
      const ex0 = Math.round(cx - 2.5);
      for (let k = 0; k < 5; k++) p.set(ex0 + k, 21, Hh[0]);            // βλεφαρίδα
      p.set(ex0 - 1, 22, Hh[0]); p.set(ex0 + 5, 22, Hh[0]);
      for (let k = 0; k < 5; k++) p.set(ex0 + k, 22, sclera);
      p.rect(ex0 + 1, 22, 3, 2, iris); p.set(ex0 + 1, 22, irisLt); p.set(ex0 + 2, 22, c32('#ffffff'));
    }
    p.set(24, 21, frame); p.set(25, 21, frame); p.set(24, 22, frame);
    p.rect(13, 21, 2, 1, frame); p.rect(34, 21, 2, 1, frame);
    // φακίδες
    const fr = c32('#b9785a');
    for (const [fx, fy] of [[16, 27], [18, 28], [20, 27], [29, 27], [31, 28], [33, 27], [22, 25], [27, 25], [17, 26], [32, 26]]) p.set(fx, fy, fr);
    // μύτη, μάγουλα
    p.set(24, 26, K[0]); p.set(25, 27, K[0]); p.set(23, 27, K[0]); p.set(24, 27, c32('#b9785a'));
    p.rect(14, 28, 3, 2, c32('#e9917f')); p.rect(33, 28, 3, 2, c32('#e9917f'));
    // στόμα: μεγάλο χαμόγελο με δόντια
    const lip = c32('#b5465c'), teeth = c32('#fff7f1'), inner = c32('#6e2434');
    const talk = mood === 'talk';
    for (let x = 19; x <= 30; x++) {
      const t = (x - 24.5) / 6, yT = 28 + Math.round((1 - t * t) * 2);
      p.set(x, yT, lip);
      if (x >= 20 && x <= 29) {
        if (talk) { p.set(x, yT + 1, teeth); p.rect(x, yT + 2, 1, 2, inner); p.set(x, yT + 4, lip); }
        else { p.set(x, yT + 1, teeth); p.set(x, yT + 2, (x === 20 || x === 29) ? lip : teeth); p.set(x, yT + 3, lip); }
      }
    }
    if (talk) { p.rect(23, 33, 4, 1, c32('#e0707f')); }
    p.outline(c32('#1a0d12'));
    return p.commit();
  };

  // --------------------------------------------------- Έλεγχος παραγωγής ----
  S.decorFactory = function (type, seed, opt) {
    switch (type) {
      case 'cypress': return S.cypress(seed, (opt && opt.h) || 96);
      case 'pine': return S.stonePine(seed, (opt && opt.size) || 1);
      case 'oak': return S.broadleaf(seed, (opt && opt.size) || 1);
      case 'bush': return S.bush(seed, (opt && opt.size) || 1);
      case 'grass': return S.grass(seed);
      case 'flower': return S.flower(seed);
      case 'mushroom': return S.mushroom(seed);
      case 'pebbles': return S.pebbles(seed);
      case 'log': return S.log(seed);
      case 'bench': return S.bench();
      case 'lamp': return S.lamp();
      case 'sign': return (opt && opt.style === 'wood') ? S.jpDecor('woodsign', seed, opt) : S.sign((opt && opt.lines) || ['ΑΛΣΟΣ', 'ΚΗΦΙΣΙΑΣ']);
      case 'gate': return S.gate();
    }
    if (S.jpDecor) { const r = S.jpDecor(type, seed, opt); if (r) return r; }
    if (S.schoolDecor) { const r = S.schoolDecor(type, seed, opt); if (r) return r; }
    throw new Error('Άγνωστο decor: ' + type);
  };
  const decorCache = {};
  S.decor = function (type, seed, opt) {
    const key = type + '|' + seed + '|' + JSON.stringify(opt || {});
    return decorCache[key] || (decorCache[key] = S.decorFactory(type, seed, opt));
  };

  S.build = function () {
    S.player = buildPlayer();
    S.heart = S.heartItem();
    S.hudFull = S.heartHud(true);
    S.hudEmpty = S.heartHud(false);
    S.spikeTile = S.spike();
    S.flagOff = [S.flag(false, 0), S.flag(false, 1)];
    S.flagOn = [S.flag(true, 0), S.flag(true, 1)];
    S.moonSpr = S.moon();
    S.cloudSpr = [S.cloud(1), S.cloud(2), S.cloud(3)];
    S.items = {};
    for (const k in CFG.ITEMS) {
      const f = S[CFG.ITEMS[k].sprite];
      if (typeof f === 'function') S.items[k] = f();
    }
    if (S.buildJP) S.buildJP();
    if (S.buildSchool) S.buildSchool();
    if (S.buildVoid) S.buildVoid();
    if (S.buildCyc) S.buildCyc();
    if (S.buildSea) S.buildSea();
  };

  S._h = { leafPix, ellMask, trunkPix, blit };
  window.Sprites = S;
})();
