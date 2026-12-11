/* ==========================================================================
   sprites_school.js — Γραφικά του Επιπέδου 2.1 (σχολική τάξη, Πανελλήνιες):
   πάτωμα, θρανία, διαγώνισμα-βλήμα, μολύβια, καροτσάκια με βιβλία, διακόσμηση
   (υδρόγειος, σκελετός, ντουλάπες, πόρτα εξόδου κλπ.). Όλα ζωγραφισμένα με κώδικα.
   ========================================================================== */
(function () {
  const S = Sprites, R = U.ramp, c32 = U.c32, Pix = U.Pix;
  const WD = R(['#7a4a22', '#a8693c', '#d99a5c', '#f2c690']);      // ξύλο θρανίου (οξιά)
  const MT = R(['#3c4352', '#5d667a', '#8a94a8', '#c1c9d8']);      // μέταλλο
  const BK = ['#d83a3a', '#2f6fd8', '#2fa860', '#e8b020', '#8a46c8', '#e8782a', '#1f9ec0', '#d8508a'].map(c32);
  const OUT = c32('#241410');

  // ------------------------------------------------------------ Πάτωμα ------
  S.terrainTileSchool = function (tx, ty, nb) {
    const T = 32, p = new Pix(T, T), wx0 = tx * T;
    const top = !nb.u;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const wx = wx0 + x;
      let col;
      if (top && y < 12) {
        const seam = (wx % 32) === 0;
        if (y === 0) col = c32('#2a2a33');
        else if (y === 1) col = c32('#fbf6e4');
        else if (y < 6) col = seam ? c32('#bfb597') : (U.hash(wx >> 1, y, 3) < 0.08 ? c32('#e8e0c8') : c32('#dcd3b6'));
        else if (y < 8) col = c32('#b3a888');
        else if (y === 8) col = c32('#2a2a33');
        else col = y < 11 ? c32('#4f79a0') : c32('#3a5a7a');   // μπλε σοβάς / σοβατεπί
      } else {
        const band = ((ty * T + y) % 32) === 31;
        col = band ? c32('#2c2b35') : (U.hash(wx >> 1, (ty * T + y) >> 1, 9) < 0.07 ? c32('#4a4956') : c32('#393844'));
      }
      p.set(x, y, col);
    }
    for (let i = 0; i < T; i++) {
      if (!nb.l) p.set(0, i, c32('#1a1a22'));
      if (!nb.r) p.set(T - 1, i, c32('#1a1a22'));
      if (!nb.d) p.set(i, T - 1, c32('#1a1a22'));
    }
    return p.commit();
  };

  // ------------------------------------------------------------- Θρανίο -----
  // l/r = υπάρχει θρανίο αριστερά/δεξιά (συνεχόμενη επιφάνεια). Στερεό tile 32x32.
  function desk(l, r, tx, ty, above) {
    const p = new Pix(32, 32);
    // επιφάνεια
    p.rect(0, 0, 32, 1, OUT);
    p.rect(0, 1, 32, 1, WD[3]); p.rect(0, 2, 32, 3, WD[2]); p.rect(0, 5, 32, 1, WD[1]); p.rect(0, 6, 32, 2, WD[0]);
    p.rect(0, 8, 32, 1, OUT);
    for (let x = 3; x < 32; x += 9) p.set(x + (U.hash(tx, x, 2) * 4 | 0), 3, WD[3]);   // νερά ξύλου
    // κάτω μέρος: ράφι με βιβλία, σκούρο φόντο
    p.rect(0, 9, 32, 23, c32('#4a3a30'));
    p.rect(0, 9, 32, 2, c32('#2e2220'));
    p.rect(0, 25, 32, 2, WD[1]); p.rect(0, 25, 32, 1, WD[2]); p.rect(0, 27, 32, 1, c32('#2e2220'));
    // βιβλία / τσάντα στο ράφι (εναλλάσσονται ανά tile)
    const v = (tx * 7 + ty * 3) % 3;
    if (v === 0) {
      let x = 3;
      for (let i = 0; i < 6; i++) { const h = 7 + ((i * 5 + tx) % 4); const w = 3 + (i % 2); p.rect(x, 25 - h, w, h, BK[(i + tx) % BK.length]); p.rect(x, 25 - h, 1, h, c32('#ffffff44' === 0 ? '#fff' : '#ffffff')); x += w + 1; }
    } else if (v === 1) {   // τσάντα
      p.rect(6, 12, 20, 13, c32('#2f4fa8')); p.rect(6, 12, 20, 2, c32('#4a6ad0')); p.rect(10, 17, 12, 6, c32('#223a80'));
      p.rect(14, 19, 4, 2, c32('#e8b020')); p.rect(6, 12, 1, 13, c32('#1b2a60'));
    } else {   // τετράδια
      p.rect(4, 19, 22, 3, c32('#f4f4ea')); p.rect(4, 19, 22, 1, c32('#ffffff')); p.rect(6, 22, 20, 3, BK[(tx + 1) % 8]);
      p.rect(8, 16, 18, 3, BK[(tx + 3) % 8]); p.rect(10, 13, 14, 3, c32('#f4f4ea'));
    }
    // πόδια/πλευρές
    if (!l) { p.rect(0, 9, 3, 23, MT[1]); p.rect(0, 9, 1, 23, MT[3]); p.rect(2, 9, 1, 23, MT[0]); }
    if (!r) { p.rect(29, 9, 3, 23, MT[1]); p.rect(29, 9, 1, 23, MT[3]); p.rect(31, 9, 1, 23, MT[0]); }
    p.rect(0, 31, 32, 1, OUT);
    // στοίβα θρανίων: λεπτή γραμμή στη βάση του πάνω θρανίου
    if (above) p.rect(0, 0, 32, 1, c32('#6a4a2a'));
    return p.commit();
  }
  const deskCache = {};
  S.deskTile = function (l, r, tx, ty, above) {
    const k = [l ? 1 : 0, r ? 1 : 0, tx % 3, ty % 3, above ? 1 : 0].join();
    return deskCache[k] || (deskCache[k] = desk(l, r, tx, ty, above));
  };

  // ----------------------------------------------- Διαγώνισμα (βλήμα) --------
  S.exam = function () {
    const w = 30, h = 22, p = new Pix(w, h);
    p.rect(2, 3, 24, 16, c32('#fdfdf6'));
    p.rect(26, 4, 2, 15, c32('#d8d9cc')); p.rect(3, 19, 24, 1, c32('#d8d9cc'));
    // διπλωμένη γωνία
    for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) p.set(22 + j, 3 + i - 0, c32(i === j ? '#b9baa8' : '#e8e8da'));
    p.rect(4, 6, 10, 1, c32('#7f88a0')); p.rect(4, 9, 13, 1, c32('#9aa2b8')); p.rect(4, 12, 9, 1, c32('#9aa2b8')); p.rect(4, 15, 12, 1, c32('#9aa2b8'));
    // κόκκινος βαθμός με κύκλο
    p.ellipse(20.5, 13, 5.2, 5.2, 0, (x, y, u, v) => (u * u + v * v > 0.5) ? c32('#d92a2a') : 0);
    for (const [x, y] of [[19, 11], [19, 12], [21, 11], [21, 12], [19, 13], [20, 13], [21, 13], [21, 14], [21, 15]]) p.set(x, y, c32('#d92a2a'));
    // διορθώσεις με κόκκινο στυλό
    p.line(5, 17, 11, 17, c32('#d92a2a'));
    p.outline(c32('#2a1a24'));
    return { c: p.commit(), ax: 0, ay: 11 };
  };

  // ------------------------------------------------------------ Μολύβια ------
  S.pencilTile = function () {
    const p = new Pix(32, 32);
    const cols = [['#e8b020', '#f8d860', '#b07a10'], ['#d83a3a', '#ff7a6a', '#8a1a28'], ['#2f6fd8', '#6a9af0', '#1a3a88']];
    [[2, 9], [12, 6], [22, 10]].forEach(([x0, top], i) => {
      const [c, hi, lo] = cols[i];
      p.rect(x0, top + 8, 7, 24 - top, c32(c)); p.rect(x0, top + 8, 2, 24 - top, c32(hi)); p.rect(x0 + 5, top + 8, 2, 24 - top, c32(lo));
      for (let k = 0; k < 7; k++) {            // ξύλινη μύτη
        const wdt = 7 - Math.floor(k * 7 / 9);
        const xx = x0 + Math.floor((7 - wdt) / 2);
        p.rect(xx, top + 7 - k + 0, Math.max(1, wdt), 1, k < 5 ? c32('#f2d7a4') : c32('#e8c38a'));
      }
      p.rect(x0 + 3, top, 1, 3, c32('#3c3c46')); p.rect(x0 + 3, top + 1, 1, 1, c32('#6a6a78'));
      p.rect(x0, 29, 7, 3, c32('#c0c4d0'));   // ο κύλινδρος κάτω
    });
    p.outline(c32('#2a1a18'));
    return { c: p.commit(), ax: 0, ay: 0 };
  };

  // ---------------------------------------------- Καροτσάκι με βιβλία --------
  S.cart = function (tiles) {
    const w = tiles * 32, h = 20, p = new Pix(w, h);
    p.rect(0, 0, w, 1, WD[3]); p.rect(0, 1, w, 3, WD[2]); p.rect(0, 4, w, 2, WD[1]); p.rect(0, 6, w, 1, WD[0]);
    p.rect(2, 7, 3, 9, MT[1]); p.rect(w - 5, 7, 3, 9, MT[1]);
    let x = 6, i = 0;
    while (x < w - 7) {
      const bw = 3 + (i * 3 % 3), bh = 6 + (i * 5 % 3);
      p.rect(x, 15 - bh + 1, bw, bh, BK[(i * 3 + tiles) % BK.length]); p.rect(x, 15 - bh + 1, 1, bh, c32('#ffffff'));
      x += bw + 1; i++;
    }
    p.rect(2, 15, w - 4, 2, WD[0]);
    for (const wx of [6, w - 8]) { p.rect(wx, 17, 4, 3, MT[0]); p.rect(wx + 1, 17, 2, 1, MT[3]); }
    p.outline(c32('#241410'));
    return { c: p.commit(), ax: 0, ay: 0 };
  };

  // ------------------------------------------ Κρεμαστό πάνελ (ντουλάπες) ------
  S.panelTileSchool = function () {
    const p = new Pix(32, 32);
    p.rect(0, 0, 32, 32, c32('#5d7fa6'));
    p.rect(0, 0, 32, 2, c32('#2f4a68')); p.rect(0, 0, 1, 32, c32('#2f4a68')); p.rect(31, 0, 1, 32, c32('#2f4a68'));
    p.rect(2, 2, 12, 28, c32('#6f94bd')); p.rect(18, 2, 12, 28, c32('#6f94bd'));
    p.rect(2, 2, 12, 1, c32('#9bbbe0')); p.rect(18, 2, 12, 1, c32('#9bbbe0'));
    for (let i = 0; i < 3; i++) { p.rect(4, 6 + i * 3, 8, 1, c32('#3d5c80')); p.rect(20, 6 + i * 3, 8, 1, c32('#3d5c80')); }
    p.rect(11, 18, 2, 5, MT[3]); p.rect(19, 18, 2, 5, MT[3]);
    return p.commit();
  };
  S.beamLipSchool = function () {
    const p = new Pix(32, 12);
    p.rect(0, 0, 32, 12, c32('#2f4a68'));
    p.rect(0, 0, 32, 2, c32('#9bbbe0')); p.rect(0, 2, 32, 5, c32('#5d7fa6')); p.rect(0, 7, 32, 2, c32('#3d5c80'));
    p.rect(0, 9, 32, 3, c32('#e8b020')); for (let x = 0; x < 32; x += 8) p.rect(x, 9, 4, 3, c32('#2a1a18'));   // κίτρινη-μαύρη προειδοποίηση
    return p.commit();
  };

  // ---------------------------------------------------------- Διακόσμηση ------
  function globe() {
    const w = 30, h = 46, p = new Pix(w, h);
    p.rect(8, 40, 14, 5, WD[1]); p.rect(8, 40, 14, 1, WD[3]); p.rect(11, 36, 8, 4, WD[0]);
    p.rect(14, 26, 2, 11, c32('#c9901c'));
    p.ellipse(15, 15, 12, 12, 0, (x, y, u, v) => {
      const land = U.hash(Math.floor((x + 3) / 3), Math.floor(y / 3), 21) > 0.62 && Math.abs(v) < 0.8;
      if (u + v * 0.6 < -0.5 && !land) return c32('#6fb7ee');
      if (u * 0.8 + v * 0.7 > 0.55) return land ? c32('#3a7a3c') : c32('#2c5fa8');
      return land ? c32('#58b04e') : c32('#3f86d4');
    });
    p.ellipse(15, 15, 13, 13, 0, (x, y, u, v) => (u * u + v * v > 0.88 && u < 0.25 && u > -0.95) ? c32('#d9a830') : 0);
    p.outline(OUT);
    return { c: p.commit(), ax: 15, ay: h - 1 };
  }
  function plant() {
    const w = 28, h = 38, p = new Pix(w, h);
    p.rect(7, 24, 14, 13, c32('#c4663a')); p.rect(7, 24, 14, 3, c32('#e08a58')); p.rect(8, 35, 12, 2, c32('#8a4220'));
    p.rect(9, 27, 2, 8, c32('#d87a48'));
    const G = R(['#1d6a30', '#2f9a44', '#55c25a', '#9ae27c']);
    for (const [x0, y0, x1, y1] of [[14, 24, 5, 8], [14, 24, 23, 9], [14, 24, 14, 3], [14, 24, 8, 14], [14, 24, 21, 15]]) {
      p.line(x0, y0, x1, y1, G[0]);
      p.ellipse(x1, y1, 4.5, 3.2, 0, (x, y, u, v) => v < -0.2 ? G[3] : v > 0.4 ? G[1] : G[2]);
    }
    p.outline(OUT);
    return { c: p.commit(), ax: 14, ay: h - 1 };
  }
  function bin() {
    const w = 24, h = 30, p = new Pix(w, h);
    p.rect(2, 6, 20, 23, c32('#2f7fd0')); p.rect(2, 6, 3, 23, c32('#5aa4f0')); p.rect(19, 6, 3, 23, c32('#1d56a0'));
    p.rect(0, 3, 24, 4, c32('#1d56a0')); p.rect(0, 3, 24, 1, c32('#5aa4f0'));
    // ανακύκλωση (τρίγωνο-βέλη απλοποιημένα)
    for (const [x, y] of [[11, 12], [12, 12], [10, 13], [13, 13], [9, 14], [14, 14], [8, 16], [15, 16], [10, 18], [13, 18], [11, 19], [12, 19]]) p.set(x, y, c32('#ffffff'));
    p.rect(2, 26, 20, 1, c32('#1d56a0'));
    p.outline(OUT);
    return { c: p.commit(), ax: 12, ay: h - 1 };
  }
  function locker() {
    const w = 34, h = 66, p = new Pix(w, h);
    p.rect(0, 0, w, h, c32('#5d7fa6')); p.rect(0, 0, w, 3, c32('#9bbbe0')); p.rect(0, 0, 2, h, c32('#7a9ec6')); p.rect(w - 2, 0, 2, h, c32('#3d5c80'));
    p.rect(3, 5, w - 6, h - 9, c32('#6f94bd'));
    for (let i = 0; i < 5; i++) p.rect(8, 9 + i * 3, w - 16, 1, c32('#35516f'));
    p.rect(w - 9, 34, 3, 9, MT[3]); p.rect(w - 9, 34, 1, 9, c32('#fff'));
    p.rect(8, 26, 12, 6, c32('#e8e4d0')); p.rect(10, 28, 8, 2, c32('#2a2a33'));
    p.rect(0, h - 3, w, 3, c32('#2f4a68'));
    p.outline(OUT);
    return { c: p.commit(), ax: 17, ay: h - 1 };
  }
  function chair() {
    const w = 28, h = 38, p = new Pix(w, h), O = R(['#a8441a', '#d8641e', '#f08838', '#ffc070']);
    p.rect(3, 2, 5, 17, O[1]); p.rect(3, 2, 2, 17, O[3]); p.rect(3, 2, 5, 2, O[3]);
    p.rect(3, 19, 21, 5, O[2]); p.rect(3, 19, 21, 1, O[3]); p.rect(3, 23, 21, 1, O[0]);
    for (const x of [4, 21]) { p.rect(x, 24, 2, 13, MT[1]); p.rect(x, 24, 1, 13, MT[3]); }
    p.rect(4, 30, 19, 1, MT[1]);
    p.outline(OUT);
    return { c: p.commit(), ax: 14, ay: h - 1 };
  }
  function skeleton() {
    const w = 30, h = 74, p = new Pix(w, h), B = R(['#a89a78', '#d8cfb0', '#f2ecd4', '#ffffff']);
    p.rect(8, 70, 14, 3, MT[1]); p.rect(14, 4, 2, 67, MT[2]);                 // βάση και στήριγμα
    p.ellipse(15, 8, 6, 7, 0, (x, y, u, v) => v < -0.3 ? B[3] : v > 0.4 ? B[1] : B[2]);
    p.rect(11, 14, 8, 3, B[2]); p.rect(12, 6, 2, 3, OUT); p.rect(17, 6, 2, 3, OUT); p.rect(14, 10, 2, 2, OUT);
    p.rect(14, 17, 2, 30, B[2]);                                                 // σπονδυλική στήλη
    for (let i = 0; i < 5; i++) { p.rect(8, 20 + i * 4, 14, 2, B[2]); p.rect(8, 20 + i * 4, 14, 1, B[3]); }
    p.rect(8, 20, 1, 16, B[1]); p.rect(21, 20, 1, 16, B[1]);
    p.rect(8, 42, 14, 5, B[2]); p.rect(8, 42, 14, 1, B[3]);                      // πύελος
    p.rect(8, 47, 3, 22, B[2]); p.rect(19, 47, 3, 22, B[2]);                     // πόδια
    p.rect(5, 69, 6, 2, B[1]); p.rect(19, 69, 6, 2, B[1]);
    p.line(8, 20, 3, 34, B[2]); p.line(22, 20, 27, 34, B[2]); p.line(3, 34, 5, 46, B[2]); p.line(27, 34, 25, 46, B[2]);
    p.outline(OUT);
    return { c: p.commit(), ax: 15, ay: h - 1 };
  }
  function bookshelf() {
    const w = 44, h = 66, p = new Pix(w, h);
    p.rect(0, 0, w, h, WD[1]); p.rect(0, 0, w, 2, WD[3]); p.rect(0, 0, 2, h, WD[2]); p.rect(w - 2, 0, 2, h, WD[0]);
    p.rect(3, 3, w - 6, h - 5, c32('#3a2a22'));
    for (let s = 0; s < 3; s++) {
      const y = 3 + s * 21;
      let x = 4, i = s * 5;
      while (x < w - 8) { const bw = 3 + (i % 3), bh = 12 + (i * 7 % 6); p.rect(x, y + 19 - bh, bw, bh, BK[(i * 5 + s) % BK.length]); p.rect(x, y + 19 - bh, 1, bh, c32('#ffffff')); x += bw + 1; i++; }
      p.rect(3, y + 19, w - 6, 2, WD[2]);
    }
    p.outline(OUT);
    return { c: p.commit(), ax: 22, ay: h - 1 };
  }
  function teacherDesk() {
    const w = 76, h = 46, p = new Pix(w, h);
    p.rect(0, 12, w, 5, WD[2]); p.rect(0, 12, w, 1, WD[3]); p.rect(0, 16, w, 1, WD[0]);
    p.rect(3, 17, 22, 28, WD[1]); p.rect(51, 17, 22, 28, WD[1]);
    p.rect(3, 17, 22, 1, WD[0]); p.rect(51, 17, 22, 1, WD[0]);
    for (const x0 of [6, 54]) for (const y0 of [21, 32]) { p.rect(x0, y0, 16, 8, WD[2]); p.rect(x0, y0, 16, 1, WD[3]); p.rect(x0 + 6, y0 + 3, 4, 2, c32('#c9901c')); }
    p.rect(25, 17, 26, 28, c32('#35261e'));
    // μήλο + στυλό + λαμπατέρ
    p.ellipse(14, 9, 3.4, 3.2, 0, (x, y, u, v) => v < -0.3 ? c32('#ff6a6a') : c32('#d82a2a')); p.rect(14, 4, 1, 2, c32('#5a3a1a')); p.set(15, 4, c32('#3ea84e'));
    p.rect(56, 10, 2, 2, c32('#2a2a33')); p.line(58, 10, 62, 4, MT[2]); p.rect(61, 2, 7, 3, c32('#e8b020')); p.rect(62, 5, 5, 1, c32('#fff2a0'));
    p.rect(36, 8, 14, 4, c32('#f4f4ea')); p.rect(36, 8, 14, 1, c32('#fff'));
    p.outline(OUT);
    return { c: p.commit(), ax: 38, ay: h - 1 };
  }
  function schoolDoor() {
    const w = 46, h = 84, p = new Pix(w, h);
    p.rect(0, 10, w, h - 10, c32('#7a4a22')); p.rect(0, 10, w, 2, WD[3]); p.rect(0, 10, 3, h - 10, WD[2]);
    // φωτεινό άνοιγμα προς τον διάδρομο
    for (let y = 14; y < h; y++) p.rect(4, y, w - 8, 1, y < 40 ? c32('#fffbd8') : c32('#fff0a8'));
    p.rect(4, 14, w - 8, 1, c32('#fff'));
    // η πόρτα ανοιχτή (φύλλο στα δεξιά, σε προοπτική)
    p.rect(w - 14, 16, 10, h - 16, c32('#8a5a30')); p.rect(w - 14, 16, 2, h - 16, WD[3]); p.rect(w - 6, 16, 2, h - 16, WD[0]);
    p.rect(w - 11, 22, 4, 16, c32('#bfe6f4')); p.rect(w - 11, 22, 1, 16, c32('#fff'));
    p.rect(w - 12, 46, 2, 3, c32('#e8b020'));
    // πινακίδα ΕΞΟΔΟΣ
    p.rect(8, 0, 30, 9, c32('#1f8f4a')); p.rect(8, 0, 30, 1, c32('#5ad88a')); p.rect(8, 8, 30, 1, c32('#0f5a2c'));
    p.outline(OUT);
    p.commit();
    const g = p.canvas.getContext('2d');
    const s = Font.sprite('ΕΞΟΔΟΣ', '#ffffff', null, 1);
    g.drawImage(s, Math.round(8 + (30 - s.width) / 2) + 0, 1);
    return { c: p.canvas, ax: 23, ay: h - 1 };
  }
  function schoolSign(lines) {
    const widest = Math.ceil(Math.max(...lines.map(l => Font.width(l, 1.5))));
    const bw = widest + 16, bh = lines.length * 13 + 10, poleH = 30;
    const w = bw + 8, h = bh + poleH + 2, p = new Pix(w, h);
    for (const x0 of [6, w - 10]) { p.rect(x0, bh - 2, 4, poleH + 2, MT[1]); p.rect(x0, bh - 2, 1, poleH + 2, MT[3]); }
    p.rect(2, 1, bw + 4, bh, WD[1]); p.rect(2, 1, bw + 4, 1, WD[3]);
    p.rect(4, 3, bw, bh - 4, c32('#2f5a46')); p.rect(4, 3, bw, 1, c32('#3d7a5e'));
    p.rect(6, bh - 2, bw - 4, 1, c32('#e8e4d0'));
    p.outline(c32('#1a1010'));
    p.commit();
    const ctx = p.canvas.getContext('2d');
    lines.forEach((l, i) => {
      const s = Font.sprite(l, '#f4f4ea', '#142a20', 1.5);
      ctx.drawImage(s, Math.round(4 + (bw - s.width) / 2), 4 + i * 13);
    });
    return { c: p.canvas, ax: w / 2, ay: h - 1 };
  }

  S.schoolDecor = function (type, seed, opt) {
    switch (type) {
      case 'globe': return globe();
      case 'plant': return plant();
      case 'bin': return bin();
      case 'locker': return locker();
      case 'chair': return chair();
      case 'skeleton': return skeleton();
      case 'bookshelf': return bookshelf();
      case 'teacherdesk': return teacherDesk();
      case 'schooldoor': return schoolDoor();
      case 'schoolsign': return schoolSign((opt && opt.lines) || ['ΠΑΝΕΛΛΗΝΙΕΣ', 'Γ ΛΥΚΕΙΟΥ']);
    }
    return null;
  };

  // ------------------------------- Ουρανός: λευκά σύννεφα και κίτρινος ήλιος --
  S.cloudWhite = function (seed) {
    const w = 110, h = 34, p = new Pix(w, h);
    const C = R(['#c6d8ec', '#dfeaf6', '#f4f9ff', '#ffffff']);
    for (const [cx, cy, rx, ry] of [[55, 22, 34, 8], [34, 17, 18, 9], [66, 14, 22, 10], [86, 20, 16, 7]])
      p.ellipse(cx, cy, rx, ry, 0, (x, y, u, v) => v > 0.35 ? C[0] : v < -0.35 ? C[3] : C[2]);
    return { c: p.commit(), ax: w / 2, ay: h / 2 };
  };
  S.sunSchool = function () {
    const w = 96, h = 96, p = new Pix(w, h);
    p.ellipse(48, 48, 46, 46, c32('#fff6c8')); p.ellipse(48, 48, 38, 38, c32('#ffee9a'));
    p.ellipse(48, 48, 29, 29, c32('#ffe060'));
    p.ellipse(48, 48, 22, 22, 0, (x, y, u, v) => (v < -0.3 && u < 0.2) ? c32('#fffbe0') : (v > 0.4 || u > 0.6) ? c32('#ffd23a') : c32('#ffec80'));
    return { c: p.commit(), ax: 48, ay: 48 };
  };


  // ------------------------------------------------ Επιτηρητής (γρίφος) -------
  const SK = R(['#c28660', '#dea67f', '#f0c49f']);
  const SUIT = R(['#2c3142', '#4a5168', '#6c748e', '#98a2c0']);
  const GREY = R(['#7d818f', '#a8acb8', '#d0d3dc', '#f2f3f8']);
  function proctor(pose) {
    const w = 46, h = 68, p = new Pix(w, h), cx = 24, by = pose.bob || 0, mood = pose.mood || 'idle';
    // πόδια, παπούτσια
    p.rect(cx - 8, 50 + by, 7, 14 - by, SUIT[0]); p.rect(cx + 2, 50 + by, 7, 14 - by, SUIT[0]);
    p.rect(cx - 8, 50 + by, 2, 14 - by, SUIT[1]);
    p.rect(cx - 10, 64, 10, 3, c32('#15151b')); p.rect(cx + 1, 64, 10, 3, c32('#15151b')); p.rect(cx - 10, 64, 10, 1, c32('#4a4a58'));
    // σακάκι
    for (let y = 26 + by; y < 52 + by; y++) {
      const hw = 9 + (y - 26 - by) * 0.12;
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
        const f = (x - (cx - hw)) / (2 * hw);
        p.set(x, y, f < 0.25 ? SUIT[2] : f > 0.72 ? SUIT[0] : SUIT[1]);
      }
    }
    // πουκάμισο + γραβάτα
    for (let y = 26 + by; y < 38 + by; y++) { const hw = 4 * (1 - (y - 26 - by) / 14); p.rect(Math.round(cx - hw), y, Math.round(hw * 2) + 1, 1, y % 2 ? GREY[3] : GREY[2]); }
    p.rect(cx - 1, 28 + by, 3, 3, c32('#a3202f')); p.rect(cx - 1, 31 + by, 3, 14, c32('#d83a3a')); p.rect(cx, 31 + by, 1, 14, c32('#ff7a62'));
    // δεξιός βραχίονας (κρεμασμένος)
    p.rect(cx + 9, 28 + by, 6, 20, SUIT[0]); p.rect(cx + 9, 28 + by, 2, 20, SUIT[1]); p.rect(cx + 10, 48 + by, 4, 4, SK[1]);
    // αριστερός βραχίονας με φάκελο/κλιπ-μπορντ
    p.rect(cx - 15, 30 + by, 6, 12, SUIT[1]); p.rect(cx - 15, 30 + by, 2, 12, SUIT[2]);
    p.rect(cx - 21, 33 + by, 14, 18, c32('#8a5a30')); p.rect(cx - 21, 33 + by, 14, 1, c32('#c9905a'));
    p.rect(cx - 19, 36 + by, 10, 13, c32('#fdfdf6')); p.rect(cx - 17, 34 + by, 6, 3, MT[2]);
    for (let l = 0; l < 3; l++) p.rect(cx - 18, 39 + by + l * 3, 8, 1, c32('#8a93a8'));
    p.rect(cx - 12, 45 + by, 3, 2, c32('#d92a2a'));
    p.rect(cx - 16, 40 + by, 4, 4, SK[1]);
    // κεφάλι
    const hy = 15 + by;
    p.ellipse(cx - 7.2, hy, 2, 3, SK[1]); p.ellipse(cx + 7.2, hy, 2, 3, SK[0]);
    p.ellipse(cx, hy, 7.4, 8.4, 0, (x, y, u, v) => (u > 0.5) ? SK[1] : (v < -0.4 && u < 0.2) ? SK[2] : SK[2]);
    // λίγα γκρι μαλλιά στα πλάγια (φαλάκρα στην κορυφή)
    p.ellipse(cx - 7, hy - 3, 2.2, 3.4, GREY[1]); p.ellipse(cx + 7, hy - 3, 2.2, 3.4, GREY[0]);
    p.rect(cx - 4, hy - 8, 3, 1, c32('#fff6ee'));   // γυαλάδα
    // γυαλιά
    p.rect(cx - 6, hy - 1, 5, 4, c32('#1a1a22')); p.rect(cx + 1, hy - 1, 5, 4, c32('#1a1a22'));
    p.rect(cx - 5, hy, 3, 2, c32('#e8f0f8')); p.rect(cx + 2, hy, 3, 2, c32('#e8f0f8')); p.rect(cx - 1, hy, 2, 1, c32('#1a1a22'));
    p.set(cx - 4, hy + 1, c32('#1a1a22')); p.set(cx + 3, hy + 1, c32('#1a1a22'));
    // φρύδια
    if (mood === 'angry') { p.line(cx - 7, hy - 4, cx - 2, hy - 2, c32('#4a4a55')); p.line(cx + 7, hy - 4, cx + 2, hy - 2, c32('#4a4a55')); }
    else p.rect(cx - 6, hy - 3, 12, 1, c32('#6a6a78'));
    // μουστάκι + στόμα
    p.rect(cx - 4, hy + 5, 9, 2, c32('#4a4a55')); p.rect(cx - 5, hy + 6, 2, 1, c32('#4a4a55')); p.rect(cx + 4, hy + 6, 2, 1, c32('#4a4a55'));
    if (mood === 'happy') { p.rect(cx - 2, hy + 7, 5, 1, c32('#8a2a34')); p.set(cx - 3, hy + 6, c32('#8a2a34')); p.set(cx + 3, hy + 6, c32('#8a2a34')); }
    else p.rect(cx - 1, hy + 7, 3, mood === 'angry' ? 2 : 1, c32('#6a2a30'));
    p.outline(c32('#15131c'));
    return p.commit();
  }
  function proctorPortrait(mood, talk) {
    const p = new Pix(48, 48), dark = c32('#1a1a22');
    p.ellipse(24, 58, 24, 15, 0, (x, y, u, v) => u < -0.45 ? SUIT[2] : u > 0.55 ? SUIT[0] : SUIT[1]);
    for (let y = 40; y < 48; y++) { const hw = 6 * (1 - (y - 40) / 12) + 1; p.rect(Math.round(24 - hw), y, Math.round(hw * 2), 1, GREY[3 - (y % 2)]); }
    p.rect(23, 42, 3, 6, c32('#d83a3a'));
    p.ellipse(10.5, 22, 2.2, 3.4, SK[1]); p.ellipse(37.5, 22, 2.2, 3.4, SK[0]);
    p.ellipse(24, 20, 12.8, 14, 0, (x, y, u, v) => (u > 0.55) ? SK[1] : SK[2]);
    if (mood === 'angry') p.ellipse(24, 20, 12, 13, 0, (x, y, u, v) => ((x + y) % 2 === 0) ? c32('#f09a86') : 0);
    p.ellipse(10, 14, 3, 6, GREY[1]); p.ellipse(38, 14, 3, 6, GREY[0]);       // μαλλιά στα πλάγια
    p.rect(19, 7, 6, 1, c32('#fff6ee'));
    // φρύδια
    if (mood === 'angry') { for (let i = 0; i < 9; i++) { p.rect(12 + i, 13 + Math.floor(i * 0.5), 1, 2, c32('#4a4a55')); p.rect(35 - i, 13 + Math.floor(i * 0.5), 1, 2, c32('#4a4a55')); } }
    else { p.rect(13, 13, 9, 2, c32('#6a6a78')); p.rect(26, 13, 9, 2, c32('#6a6a78')); }
    // γυαλιά
    for (const gx of [12, 26]) {
      p.rect(gx, 17, 11, 8, dark); p.rect(gx + 1, 18, 9, 6, c32('#e8f0f8'));
      if (mood === 'smile') { p.rect(gx + 3, 21, 5, 1, dark); } else if (mood === 'angry') { p.rect(gx + 3, 19, 4, 4, dark); } else { p.rect(gx + 4, 19, 3, 3, dark); }
      p.rect(gx + 1, 18, 2, 1, c32('#ffffff'));
    }
    p.rect(23, 19, 3, 2, dark);
    p.ellipse(24, 27, 2.6, 3, 0, (x, y, u, v) => v > 0.3 ? SK[0] : SK[1]);
    // μουστάκι + στόμα
    p.ellipse(19.5, 31, 6.2, 2.6, 0, (x, y, u, v) => v < 0 ? c32('#6a6a78') : c32('#4a4a55'));
    p.ellipse(28.5, 31, 6.2, 2.6, 0, (x, y, u, v) => v < 0 ? c32('#6a6a78') : c32('#4a4a55'));
    const open = talk ? 4 : (mood === 'smile' ? 2 : 1);
    p.rect(21, 35, 7, open, c32(mood === 'smile' ? '#8a2a34' : '#5a1a24'));
    if (mood === 'smile') { p.set(20, 34, c32('#8a2a34')); p.set(28, 34, c32('#8a2a34')); }
    p.outline(c32('#15131c'));
    return p.commit();
  }

  // ----------------------------- Χρυσό διαγώνισμα (special) και χάρτινη μπάλα --
  S.goldexam = function () {
    const w = 30, h = 36, p = new Pix(w, h), G = R(['#a8741a', '#d9a52e', '#f6cf50', '#fff3a8']);
    p.rect(2, 2, 26, 32, G[2]); p.rect(2, 2, 26, 2, G[3]); p.rect(2, 2, 2, 32, G[3]); p.rect(26, 2, 2, 32, G[1]); p.rect(2, 32, 26, 2, G[1]);
    for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) p.set(22 + j, 2 + i, i === j ? G[0] : G[3]);   // διπλωμένη γωνία
    for (let l = 0; l < 4; l++) p.rect(6, 7 + l * 4, 14, 1, G[1]);
    p.ellipse(15, 24, 8.5, 8.5, 0, (x, y, u, v) => (u * u + v * v > 0.62) ? c32('#c0272d') : G[3]);
    p.outline(c32('#3a2408'));
    p.commit();
    const g = p.canvas.getContext('2d'), t = Font.sprite('20', '#c0272d', null, 1);
    g.drawImage(t, Math.round(15 - t.width / 2) + 0, 20);
    for (const [sx, sy] of [[1, 6], [28, 28], [27, 3]]) { g.fillStyle = '#fff'; g.fillRect(sx, sy, 1, 3); g.fillRect(sx - 1, sy + 1, 3, 1); }
    return { c: p.canvas, ax: w / 2, ay: h / 2 };
  };
  S.paperBall = function () {
    const w = 22, h = 22, p = new Pix(w, h);
    p.ellipse(11, 11, 9, 9, 0, (x, y, u, v) => {
      const crease = ((x * 3 + y * 2) % 7 === 0) || ((x * 2 - y * 3 + 40) % 9 === 0);
      if (crease) return c32('#aeb2c0');
      return (u * 0.7 + v * 0.7 < -0.4) ? c32('#ffffff') : (u * 0.7 + v * 0.7 > 0.5) ? c32('#c4c8d6') : c32('#e8eaf2');
    });
    p.rect(7, 9, 5, 1, c32('#8a93a8')); p.rect(10, 13, 6, 1, c32('#8a93a8')); p.set(13, 8, c32('#d92a2a')); p.set(14, 8, c32('#d92a2a'));
    p.outline(c32('#2a2a38'));
    return { c: p.commit(), ax: 11, ay: 11 };
  };

  S.buildSchool = function () {
    S.examSpr = S.exam();
    S.paperBallSpr = S.paperBall();
    const fr = (m, b) => { const L = proctor({ mood: m, bob: b }); return { L, R: U.mirror(L) }; };
    S.proctor = { idle0: fr('idle', 0), idle1: fr('idle', 1), angry: fr('angry', 0), happy: fr('happy', 0), ax: 24, ay: 67 };
    S.portraits.proctor = {
      neutral: proctorPortrait('neutral', false), talk: proctorPortrait('neutral', true),
      smile: proctorPortrait('smile', false), smileTalk: proctorPortrait('smile', true),
      angry: proctorPortrait('angry', false), angryTalk: proctorPortrait('angry', true)
    };
    S.pencilSpr = S.pencilTile();
    S.carts = {}; for (const n of [2, 3, 4]) S.carts[n] = S.cart(n);
    S.panelTileSchoolSpr = S.panelTileSchool();
    S.beamLipSchoolSpr = S.beamLipSchool();
    S.cloudWhiteSpr = [S.cloudWhite(1), S.cloudWhite(2), S.cloudWhite(3)];
    S.sunSchoolSpr = S.sunSchool();
  };
})();
