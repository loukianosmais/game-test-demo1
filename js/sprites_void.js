/* ==========================================================================
   sprites_void.js — Γραφικά του μυστικού δωματίου «???» (sidequest του 2.1):
   σκοτεινό πάτωμα με μωβ νέον, η πύλη (portal), η μορφή με την κουκούλα και
   τα κόκκινα μάτια, ο φάκελος-υπόδειξη, ανεστραμμένες αιχμές.
   Όλα ζωγραφισμένα με κώδικα.
   ========================================================================== */
(function () {
  const S = Sprites, c32 = U.c32, Pix = U.Pix, R = U.ramp;

  // ----------------------------------------------------- Πάτωμα / οροφή -----
  S.terrainTileVoid = function (tx, ty, nb) {
    const T = 32, p = new Pix(T, T), wx0 = tx * T;
    const topEdge = !nb.u, botEdge = !nb.d;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const wx = wx0 + x, wy = ty * T + y;
      const brickRow = Math.floor(wy / 16), off = (brickRow % 2) * 16;
      const mortar = (wy % 16) === 15 || ((wx + off) % 32) === 31;
      let col;
      if (mortar) col = c32('#07040d');
      else {
        const h = U.hash(wx >> 2, wy >> 2, 17);
        col = h < 0.12 ? c32('#1f1533') : h < 0.3 ? c32('#181028') : c32('#130c21');
      }
      p.set(x, y, col);
    }
    if (topEdge) {
      p.rect(0, 0, T, 1, c32('#d58bff')); p.rect(0, 1, T, 1, c32('#8a3fe0'));
      p.rect(0, 2, T, 2, c32('#3b1c6b')); p.rect(0, 4, T, 1, c32('#241043'));
      for (let x = 2; x < T; x += 7) p.set(x + (U.hash(tx, x, 4) * 3 | 0), 1, c32('#ffffff'));
    }
    if (botEdge) {            // πάτωμα που "κρέμεται" (οροφή): μωβ λάμψη προς τα κάτω
      p.rect(0, T - 1, T, 1, c32('#d58bff')); p.rect(0, T - 2, T, 1, c32('#8a3fe0')); p.rect(0, T - 4, T, 2, c32('#3b1c6b'));
    }
    if (!nb.l) for (let i = 0; i < T; i++) p.set(0, i, c32('#07040d'));
    if (!nb.r) for (let i = 0; i < T; i++) p.set(T - 1, i, c32('#07040d'));
    return p.commit();
  };

  // ----------------------------------------------- Αιχμές προς τα κάτω ------
  function flipV(spr) {
    const c = U.canvas(spr.c.width, spr.c.height), x = c.getContext('2d');
    x.translate(0, spr.c.height); x.scale(1, -1); x.drawImage(spr.c, 0, 0);
    return { c };
  }

  // ----------------------------------------------------- Η πύλη (portal) ----
  // 8 καρέ περιστρεφόμενης σπείρας. Πράσινο-γαλάζιο, με φωτεινό χείλος.
  function portalFrame(k, dead) {
    const w = 46, h = 62, p = new Pix(w, h), ph = k / 8 * Math.PI * 2;
    const rimA = dead ? ['#3a3a44', '#4c4c58', '#62626f'] : ['#1f8f3a', '#4fe05a', '#b6ff7a'];
    const inA = dead ? ['#14141a', '#1c1c24', '#26262f'] : ['#042a2e', '#0a6a5c', '#19d6a0'];
    p.ellipse(w / 2, h / 2, 22.5, 30.5, 0, (x, y, u, v) => {
      const r = Math.sqrt(u * u + v * v), a = Math.atan2(v, u);
      if (r > 0.86) {
        const sh = (u * 0.6 + v * 0.8);
        return c32(sh < -0.25 ? rimA[2] : sh > 0.35 ? rimA[0] : rimA[1]);
      }
      const s = Math.sin(a * 3 + r * 9 - ph * (dead ? 0 : 1));
      if (dead) return c32(s > 0.3 ? inA[2] : s > -0.3 ? inA[1] : inA[0]);
      if (r < 0.14) return c32('#d8fff0');
      return c32(s > 0.55 ? inA[2] : s > -0.15 ? inA[1] : inA[0]);
    });
    p.outline(c32('#0a0a12'));
    return p.commit();
  }
  S.buildVoidPortal = function () {
    S.portalFrames = [];
    for (let k = 0; k < 8; k++) S.portalFrames.push({ c: portalFrame(k, false), ax: 23, ay: 62 });
    S.portalDead = { c: portalFrame(0, true), ax: 23, ay: 62 };
  };

  // ------------------------------------------ Η μορφή με την κουκούλα -------
  const ROBE = R(['#040308', '#0c0916', '#1a1230', '#2b1f4a']);
  function figure(pose) {
    const w = 40, h = 68, p = new Pix(w, h), cx = 20, bob = pose.bob || 0, mood = pose.mood || 'idle';
    // μανδύας: τραπέζιο με σκισμένο στρίφωμα
    for (let y = 24; y < 66 - bob; y++) {
      const t = (y - 24) / 42, hw = 8 + t * 10;
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
        const f = (x - (cx - hw)) / (2 * hw);
        p.set(x, y, f < 0.18 ? ROBE[3] : f < 0.45 ? ROBE[2] : f > 0.8 ? ROBE[0] : ROBE[1]);
      }
    }
    // σκισμένο κάτω μέρος
    for (let x = cx - 18; x <= cx + 18; x++) {
      const jag = ((x * 7) % 5 === 0) ? 3 : ((x * 3) % 4 === 0) ? 1 : 0;
      p.rect(x, 62 - bob + 0, 1, 4 + jag, 0);
      const cut = (x - cx + 18 + bob) % 4 === 0 ? 2 : 0;
      for (let y = 63 - bob - cut; y <= 67; y++) p.set(x, y, 0);
    }
    // πτυχές
    for (const fx of [-8, -3, 3, 8]) for (let y = 34; y < 60 - bob; y++) if ((y + fx) % 3 !== 0) p.set(cx + fx + Math.round((y - 34) * fx * 0.04), y, ROBE[0]);
    // μανίκια που κρέμονται μπροστά (κρυμμένα χέρια)
    p.rect(cx - 15, 36, 8, 16 - bob, ROBE[2]); p.rect(cx - 15, 36, 2, 16 - bob, ROBE[3]);
    p.rect(cx + 7, 36, 8, 16 - bob, ROBE[1]); p.rect(cx + 13, 36, 2, 16 - bob, ROBE[0]);
    // κουκούλα
    p.ellipse(cx, 16, 12, 14, 0, (x, y, u, v) => u < -0.45 ? ROBE[3] : u < 0 ? ROBE[2] : u > 0.6 ? ROBE[0] : ROBE[1]);
    p.rect(cx - 12, 22, 25, 8, 0);
    for (let y = 22; y < 30; y++) { const hw = 11 + (y - 22) * 0.9; for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) { const f = (x - (cx - hw)) / (2 * hw); p.set(x, y, f < 0.2 ? ROBE[3] : f < 0.5 ? ROBE[2] : f > 0.8 ? ROBE[0] : ROBE[1]); } }
    // σκοτεινό "πρόσωπο"
    p.ellipse(cx, 18, 8, 10, c32('#000000'));
    p.rect(cx - 8, 22, 17, 4, c32('#000000'));
    // μάτια
    const er = mood === 'angry' ? '#ff4444' : '#ff2222';
    for (const ex of [cx - 5, cx + 2]) {
      p.rect(ex - 1, 15, 6, 4, c32('#5a0a10'));
      p.rect(ex, 16, 4, 2, c32(er)); p.rect(ex + 1, 16, 2, 2, c32('#ffd0c8'));
    }
    p.outline(c32('#000000'));
    return p.commit();
  }
  function figurePortrait(talk) {
    const p = new Pix(48, 48);
    p.ellipse(24, 62, 26, 24, 0, (x, y, u, v) => u < -0.4 ? ROBE[2] : u > 0.55 ? ROBE[0] : ROBE[1]);
    p.ellipse(24, 22, 17, 20, 0, (x, y, u, v) => u < -0.5 ? ROBE[3] : u < -0.05 ? ROBE[2] : u > 0.6 ? ROBE[0] : ROBE[1]);
    p.ellipse(24, 26, 12, 15, c32('#000000'));
    p.rect(12, 33, 24, 6, c32('#000000'));
    const eh = talk ? 4 : 3;
    for (const ex of [13, 26]) {
      p.rect(ex - 1, 22, 11, eh + 2, c32('#4a0810'));
      p.rect(ex, 23, 9, eh, c32('#ff2424')); p.rect(ex + 2, 23, 5, Math.max(1, eh - 1), c32('#ffb0a8'));
    }
    if (talk) p.rect(19, 34, 10, 1, c32('#7a1018'));
    p.outline(c32('#000000'));
    return p.commit();
  }

  // ------------------------------------- Φάκελος-υπόδειξη (Συλλογή) ---------
  S.clue = function () {
    const w = 38, h = 30, p = new Pix(w, h);
    p.rect(2, 4, 34, 24, c32('#14101e')); p.rect(2, 4, 34, 1, c32('#5b3f9a')); p.rect(2, 27, 34, 1, c32('#0a0710'));
    p.rect(2, 4, 1, 24, c32('#3b2a66')); p.rect(35, 4, 1, 24, c32('#0a0710'));
    for (let i = 0; i < 17; i++) { p.set(3 + i, 5 + Math.floor(i * 0.62), c32('#5b3f9a')); p.set(34 - i, 5 + Math.floor(i * 0.62), c32('#3b2a66')); }
    p.ellipse(19, 17, 6.5, 6.5, 0, (x, y, u, v) => (u + v < -0.5) ? c32('#ff6a6a') : (u + v > 0.7) ? c32('#8a0f1c') : c32('#d92a3c'));
    p.outline(c32('#000000'));
    p.commit();
    const g = p.canvas.getContext('2d'), t = Font.sprite('?', '#ffe0e0', null, 1);
    g.drawImage(t, Math.round(19 - t.width / 2) + 0, 14);
    for (const [sx, sy] of [[4, 6], [33, 24]]) { g.fillStyle = '#c9a6ff'; g.fillRect(sx, sy, 1, 3); g.fillRect(sx - 1, sy + 1, 3, 1); }
    return { c: p.canvas, ax: w / 2, ay: h / 2 };
  };

  S.buildVoid = function () {
    S.spikeDownSpr = flipV(S.spikeTile);
    S.buildVoidPortal();
    const fr = (m, b) => { const L = figure({ mood: m, bob: b }); return { L, R: U.mirror(L) }; };
    S.figure = { idle0: fr('idle', 0), idle1: fr('idle', 1), angry: fr('angry', 0), happy: fr('idle', 0), ax: 20, ay: 67 };
    const n = figurePortrait(false), t = figurePortrait(true);
    S.portraits.figure = { neutral: n, talk: t, smile: n, smileTalk: t, angry: n, angryTalk: t };
  };
})();
