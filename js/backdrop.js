/* ==========================================================================
   backdrop.js — Ουρανός, αστέρια, φεγγάρι, σύννεφα και στρώματα parallax.
   Κάθε "θέμα" (νύχτα/μέρα) είναι ένα αντικείμενο στο THEMES.
   Αρχή βάθους: προσκήνιο (έδαφος) = το πιο φωτεινό/κορεσμένο,
   φόντο = όλο και πιο σκούρο, ψυχρό και γαλαζωπό. Έτσι το gameplay
   διαβάζεται πάντα καθαρά, χωρίς ομίχλη/vignette πάνω του.
   ========================================================================== */
(function () {
  const c32 = U.c32;
  const B = {};

  const THEMES = {
    night: {
      sky: ['#070b27', '#0b1240', '#111a58', '#192771', '#243788', '#3045a0', '#4559b4'],
      mist: '#3c50a6',
      hills: { fill: '#1f3470', rim: '#34509a' },
      tint: { mid: 'rgba(14,32,70,0.78)', near: 'rgba(10,28,60,0.55)' },
      stars: true, moon: true,
      cloud: true,
      decorTint: 'rgba(12,22,70,0.20)'
    },
    day: {
      sky: ['#f4a0b6', '#f8aebc', '#fbbfc2', '#fed0c4', '#ffdcc6', '#ffe8cf', '#fff2da'],
      mist: '#ffe4cc',
      hills: { fill: '#e3a0b6', rim: '#f4bfca' },
      tint: { mid: 'rgba(255,175,195,0.45)', near: 'rgba(255,190,195,0.18)' },
      stars: false, moon: false, sun: true,
      cloud: 'day',
      decorTint: null,
      types: ['sakura', 'bamboo', 'pine', 'sakura', 'bamboo'],
      ntypes: ['sakura', 'pine', 'bamboo', 'sakura', 'pine'],
      houses: 'jp'
    }
  };
  // Εσωτερικός χώρος εστιατορίου: ίδια "μέρα" απέξω (φαίνεται από τα παράθυρα)
  THEMES.indoor = Object.assign({}, THEMES.day, { indoor: true, decorTint: null });
  // Σχολική τάξη (2.1): ελληνική λιακάδα απέξω, παράθυρα στον τοίχο
  THEMES.school = Object.assign({}, THEMES.day, {
    indoor: true, school: true,
    sky: ['#4f9fe8', '#68b0ee', '#82c0f2', '#9ccdf5', '#b6dbf8', '#d0e8fa', '#e6f3fc'],
    mist: '#e2f1ff',
    hills: { fill: '#8fc08a', rim: '#b4dca0' },
    tint: { mid: 'rgba(190,225,255,0.45)', near: 'rgba(200,230,255,0.15)' },
    cloud: 'white', sun: true, decorTint: null,
    types: ['pine', 'oak', 'cypress', 'oak', 'pine'], ntypes: ['oak', 'pine', 'cypress', 'oak', 'pine'], houses: null
  });
  // Μυστικό δωμάτιο «???»: σκοτεινός μωβ-μαύρος χώρος, φαινομενικά χωρίς τέλος
  THEMES.void = Object.assign({}, THEMES.night, {
    indoor: true, void: true,
    sky: ['#040208', '#060310', '#08041a', '#0a0522', '#0c0628', '#0e0830', '#100a38'],
    mist: '#150c30', hills: { fill: '#0a0618', rim: '#150c2a' },
    tint: { mid: 'rgba(8,4,20,0.9)', near: 'rgba(8,4,20,0.8)' },
    stars: true, moon: false, cloud: false, decorTint: null,
    types: ['cypress'], ntypes: ['cypress']
  });
  // Κυκλάδες (2.2 Φολέγανδρος): μεσημέρι, δυνατός ήλιος, λευκά σπίτια, το Αιγαίο στο βάθος
  THEMES.cyc = Object.assign({}, THEMES.day, {
    cyc: true, indoor: false,
    sky: ['#1f7fdc', '#2f90e6', '#46a3ee', '#64b6f3', '#88c8f6', '#b0dcf9', '#d4ecfb'],
    mist: '#d4ecfb',
    hills: { fill: '#7da4cf', rim: '#9fc0e2' },
    tint: { mid: 'rgba(150,200,245,0.42)', near: 'rgba(165,210,248,0.13)' },
    stars: false, moon: false, sun: true, cloud: 'white', decorTint: null
  });
  B.THEMES = THEMES;

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

  function skyColorAt(theme, t) {
    const st = theme.sky;
    const f = U.clamp(t, 0, 0.9999) * (st.length - 1);
    const i = Math.floor(f);
    const a = hexRgb(st[i]), b = hexRgb(st[i + 1]);
    const k = f - i;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }

  // Ουρανός με "ordered dithering" -> κλιμακωτές μπάντες, καθαρό pixel-art
  function buildSky(theme, viewH) {
    const w = 4;
    const p = new U.Pix(w, viewH);
    const st = theme.sky;
    for (let y = 0; y < viewH; y++) {
      const f = (y / (viewH - 1)) * (st.length - 1);
      const i = Math.min(st.length - 2, Math.floor(f));
      const k = f - i;
      for (let x = 0; x < w; x++) {
        const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        p.set(x, y, c32(k > th ? st[i + 1] : st[i]));
      }
    }
    return p.commit();
  }

  function tintSprite(spr, rgba) {
    const c = U.canvas(spr.c.width, spr.c.height);
    const x = c.getContext('2d');
    x.drawImage(spr.c, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = rgba;
    x.fillRect(0, 0, c.width, c.height);
    return { c, ax: spr.ax, ay: spr.ay };
  }

  // Στρώμα δέντρων που επαναλαμβάνεται οριζόντια (περίοδος P). Βάση στο y=base.
  function buildTreeLayer(P, hCanvas, base, items, rgba, mistRgb, seedBase) {
    const p = U.canvas(P, hCanvas);
    const x = p.getContext('2d');
    x.imageSmoothingEnabled = false;
    for (const it of items) {
      const spr = tintSprite(Sprites.decor(it.t, it.seed + seedBase, it.o), rgba);
      for (const off of [-P, 0, P]) x.drawImage(spr.c, Math.round(it.x + off - spr.ax), Math.round(base - spr.ay + (it.sink || 0)));
    }
    // Ομίχλη ορίζοντα στη βάση (dither) ώστε τα δέντρα να "σβήνουν" στον ουρανό
    const mist = new U.Pix(P, hCanvas);
    const mc = (255 << 24) | (Math.round(mistRgb[2]) << 16) | (Math.round(mistRgb[1]) << 8) | Math.round(mistRgb[0]);
    for (let y = base - 34; y < hCanvas; y++) {
      const a = U.clamp((y - (base - 34)) / 40, 0, 1);
      for (let xx = 0; xx < P; xx++) {
        const th = (BAYER[(y & 3) * 4 + (xx & 3)] + 0.5) / 16;
        if (a > th) mist.set(xx, y, mc >>> 0);
      }
    }
    mist.commit();
    x.drawImage(mist.canvas, 0, 0);
    // κόψιμο κάτω από τη βάση (μένει μόνο ο ουρανός)
    x.globalCompositeOperation = 'destination-out';
    for (let y = base + 10; y < hCanvas; y++) {
      for (let xx = 0; xx < P; xx++) {
        const a = U.clamp((y - (base + 10)) / 20, 0, 1);
        const th = (BAYER[(y & 3) * 4 + (xx & 3)] + 0.5) / 16;
        if (a > th) x.fillRect(xx, y, 1, 1);
      }
    }
    x.globalCompositeOperation = 'source-over';
    return p;
  }

  function buildHills(theme, P, hCanvas, base) {
    const p = new U.Pix(P, hCanvas);
    const fill = c32(theme.hills.fill), rim = c32(theme.hills.rim);
    for (let x = 0; x < P; x++) {
      const t = (x / P) * Math.PI * 2;
      const h = 70 + 20 * Math.sin(t + 0.7) + 12 * Math.sin(t * 3 + 2.1) + 6 * Math.sin(t * 7 + 4.2);
      const top = Math.round(base - h);
      for (let y = top; y < hCanvas; y++) {
        let col = fill;
        if (y <= top + 1) col = rim;
        if (y > base) {
          const a = 1 - (y - base) / 34;
          const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
          if (a <= th) continue;
        }
        p.set(x, y, col);
      }
    }
    return p.commit();
  }

  // Μικρά σπίτια με φωτισμένα παράθυρα (Κηφισιά: βίλες ανάμεσα στα δέντρα)
  function drawVillas(layer, P, base, list) {
    const x = layer.getContext('2d');
    for (const v of list) {
      for (const off of [-P, 0, P]) {
        const bx = Math.round(v.x + off), by = base - v.h;
        x.fillStyle = '#162a46'; x.fillRect(bx, by, v.w, v.h);
        x.fillStyle = '#10213a';
        for (let i = 0; i < 8; i++) x.fillRect(bx - 2 + i, by - 1 - i, v.w + 4 - i * 2, 1);
        x.fillRect(bx - 2, by - 1, v.w + 4, 1);
        x.fillStyle = '#ffd98a';
        for (const [wx, wy] of v.win) x.fillRect(bx + wx, by + wy, 3, 4);
      }
    }
  }

  // Ιαπωνικά σπίτια/παγόδα στο μακρινό στρώμα (σιλουέτες με καμπύλες στέγες)
  function drawJpHouses(layer, P, base, list) {
    const x = layer.getContext('2d');
    for (const v of list) for (const off of [-P, 0, P]) {
      const bx = Math.round(v.x + off), by = base - v.h;
      if (v.pagoda) {
        for (let t = 0; t < 3; t++) {
          const w = v.w - t * 8, yy = by + t * 16;
          x.fillStyle = '#e8c9bd'; x.fillRect(bx + (v.w - w) / 2 + 3, yy + 5, w - 6, 11);
          x.fillStyle = '#8a4a5c'; x.fillRect(bx + (v.w - w) / 2 - 3, yy + 2, w + 6, 4);
          x.fillRect(bx + (v.w - w) / 2 - 5, yy, 4, 3); x.fillRect(bx + (v.w - w) / 2 + w + 1, yy, 4, 3);
          x.fillStyle = '#c0707e'; x.fillRect(bx + (v.w - w) / 2 + 6, yy + 8, 4, 5); x.fillRect(bx + (v.w - w) / 2 + w - 10, yy + 8, 4, 5);
        }
        x.fillStyle = '#8a4a5c'; x.fillRect(bx + v.w / 2 - 1, by - 10, 2, 11);
        continue;
      }
      x.fillStyle = '#ecd2c4'; x.fillRect(bx, by + 6, v.w, v.h - 6);
      x.fillStyle = '#8a4a5c';
      for (let i = 0; i < 6; i++) x.fillRect(bx - 4 + i, by + 5 - i, v.w + 8 - i * 2, 1 + (i === 0 ? 2 : 0));
      x.fillRect(bx - 4, by + 4, v.w + 8, 3);
      x.fillStyle = '#c0707e';
      for (const [wx, wy] of v.win) x.fillRect(bx + wx, by + wy, 4, 6);
      x.fillStyle = '#fff0d0'; for (const [wx, wy] of v.win) x.fillRect(bx + wx + 1, by + wy + 1, 2, 4);
    }
  }


  // Τοίχος εστιατορίου: οροφή με δοκάρια, ταπετσαρία, ξύλινο ποδαράκι και
  // μεγάλα παράθυρα (shoji) με τρύπες, ώστε να φαίνεται η μέρα απέξω.
  // Επαναλαμβάνεται οριζόντια με περίοδο P.
  function buildWall(viewW, viewH, groundY) {
    const P = 224;
    const c = U.canvas(P, viewH), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const R = (col, rx, ry, rw, rh) => { x.fillStyle = col; x.fillRect(rx, ry, rw, rh); };
    const rng = U.rng(4242);
    const wx0 = 48, ww = 128;                       // παράθυρο
    const wy0 = 44, wy1 = Math.max(wy0 + 60, groundY - 46);
    // κάτω από το πάτωμα (φαίνεται μόνο στα κενά)
    R('#1c0f0a', 0, groundY, P, viewH - groundY);
    for (let yy = groundY + 6; yy < viewH; yy += 14) R('#2a1710', 0, yy, P, 2);
    // τοίχος
    R('#e3c99c', 0, 0, P, groundY);
    for (let i = 0; i < 260; i++) R(rng() < 0.5 ? '#d9bb8a' : '#ecd6ae', Math.floor(rng() * P), 34 + Math.floor(rng() * (groundY - 34)), 2, 1);
    // ποδαράκι (wainscot)
    const wt = groundY - 38;
    R('#5a3018', 0, wt, P, 3); R('#a8693c', 0, wt + 3, P, 35); R('#c27d4a', 0, wt + 3, P, 2);
    for (let px = 0; px < P; px += 28) { R('#7a4424', px, wt + 5, 1, 33); R('#c27d4a', px + 1, wt + 5, 1, 33); }
    R('#3a1c0e', 0, groundY - 3, P, 3);
    // οροφή + δοκάρι
    R('#2e170e', 0, 0, P, 30); R('#4a2814', 0, 4, P, 3); R('#1d0e08', 0, 22, P, 8);
    for (let px = 0; px < P; px += 56) { R('#4a2814', px + 22, 0, 12, 30); R('#6a3c1e', px + 22, 0, 2, 30); R('#1d0e08', px + 32, 0, 2, 30); }
    R('#7a4a22', 0, 30, P, 2); R('#b0825a', 0, 32, P, 2);
    R('rgba(90,50,20,0.25)', 0, 34, P, 3);
    // παράθυρο: πλαίσιο, τρύπα, ενισχυτικά, περβάζι
    R('#4a2410', wx0 - 7, wy0 - 7, ww + 14, wy1 - wy0 + 14);
    R('#7a4424', wx0 - 7, wy0 - 7, ww + 14, 2); R('#7a4424', wx0 - 7, wy0 - 7, 2, wy1 - wy0 + 14);
    x.clearRect(wx0, wy0, ww, wy1 - wy0);
    const gw = ww / 3;
    R('#5a3018', wx0 + Math.round(gw) - 1, wy0, 3, wy1 - wy0); R('#5a3018', wx0 + Math.round(gw * 2) - 1, wy0, 3, wy1 - wy0);
    const my = wy0 + Math.round((wy1 - wy0) * 0.38);
    R('#5a3018', wx0, my, ww, 3);
    R('#5a3018', wx0 - 1, wy0 - 1, ww + 2, 2); R('#5a3018', wx0 - 1, wy1 - 1, ww + 2, 2);
    R('#5a3018', wx0 - 1, wy0, 2, wy1 - wy0); R('#5a3018', wx0 + ww - 1, wy0, 2, wy1 - wy0);
    R('#8a5a30', wx0 - 11, wy1 + 7, ww + 22, 5); R('#c8905a', wx0 - 11, wy1 + 7, ww + 22, 1); R('#3a1c0e', wx0 - 11, wy1 + 11, ww + 22, 2);
    // κολώνα ανάμεσα στα παράθυρα: φανάρι (chochin) + κρεμαστό ρολό
    const cx0 = wx0 + ww + (P - ww) / 2 - 0;                // κέντρο της κολώνας
    const pcx = Math.round((wx0 + ww + 8 + P + wx0 - 8) / 2) % P;
    const lan = (lx, ly) => {
      R('#2a1a14', lx - 1, 32, 2, ly - 32);
      R('#1b1210', lx - 7, ly, 14, 3);
      x.fillStyle = '#b3242c'; x.beginPath(); x.ellipse(lx, ly + 15, 11, 13, 0, 0, 7); x.fill();
      x.fillStyle = '#e04a46'; x.beginPath(); x.ellipse(lx - 2, ly + 13, 8, 11, 0, 0, 7); x.fill();
      x.fillStyle = '#ff8a68'; x.beginPath(); x.ellipse(lx - 4, ly + 10, 3, 6, 0, 0, 7); x.fill();
      R('#8a1a22', lx - 11, ly + 10, 22, 1); R('#8a1a22', lx - 10, ly + 19, 20, 1);
      R('#fff0c8', lx - 3, ly + 12, 6, 6); R('#1b1210', lx - 7, ly + 27, 14, 3);
    };
    lan(0, 40); lan(P, 40);
    // ρολό (kakejiku)
    const sy0 = 86, sy1 = Math.min(wt - 12, sy0 + 70);
    for (const pcx of [0, P]) if (sy1 - sy0 > 30) {
      R('#2a1810', pcx - 15, sy0 - 3, 30, 3);
      R('#f3e6c2', pcx - 13, sy0, 26, sy1 - sy0); R('#d9c492', pcx - 13, sy0, 2, sy1 - sy0);
      R('#1b3a6a', pcx - 15, sy0, 2, sy1 - sy0); R('#1b3a6a', pcx + 13, sy0, 2, sy1 - sy0);
      R('#2a1810', pcx - 15, sy1, 30, 3);
      x.strokeStyle = '#17141a'; x.lineWidth = 3; x.beginPath(); x.arc(pcx, (sy0 + sy1) / 2, 8, 0.6, 6.0); x.stroke();
      R('#c0272d', pcx + 5, sy1 - 12, 4, 4);
    }
    return { c, P };
  }

  // Τοίχος μυστικού δωματίου: σκούρα τούβλα, αψίδες με μωβ λάμψη, αλυσίδες, ρωγμές
  function buildVoid(viewW, viewH, groundY) {
    const P = 320, c = U.canvas(P, viewH), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const R = (col, rx, ry, rw, rh) => { x.fillStyle = col; x.fillRect(rx, ry, rw, rh); };
    const rng = U.rng(6661);
    R('#07040e', 0, 0, P, groundY);
    for (let by = 0; by < groundY; by += 16) {
      const off = ((by / 16) % 2) * 20;
      for (let bx = -40; bx < P + 40; bx += 40) {
        const tone = rng();
        R(tone < 0.15 ? '#150d26' : tone < 0.5 ? '#100a1e' : '#0c0716', bx + off, by, 39, 15);
      }
    }
    // αψίδες με μωβ λάμψη
    for (const ax of [60, 220]) {
      const ay = 54, aw = 70, ah = Math.max(80, groundY - ay - 4);
      R('#030208', ax - aw / 2, ay + 24, aw, ah - 24);
      x.fillStyle = '#030208'; x.beginPath(); x.ellipse(ax, ay + 24, aw / 2, 24, 0, Math.PI, 0); x.fill();
      x.strokeStyle = '#3b1c6b'; x.lineWidth = 3; x.beginPath(); x.ellipse(ax, ay + 24, aw / 2, 24, 0, Math.PI, 0); x.stroke();
      R('#3b1c6b', ax - aw / 2 - 1, ay + 24, 3, ah - 24); R('#3b1c6b', ax + aw / 2 - 2, ay + 24, 3, ah - 24);
      for (let k = 0; k < 4; k++) {
        const g = 0.05 + 0.03 * k; x.fillStyle = `rgba(150,70,255,${g})`; x.fillRect(ax - aw / 2 + 4, groundY - 12 - k * 6, aw - 8, 6);
      }
      // αχνοί "πύργοι" στο βάθος
      R('#0e0820', ax - 20, ay + 40, 6, ah - 40); R('#0e0820', ax + 14, ay + 50, 6, ah - 50);
    }
    // αλυσίδες
    for (const cx of [20, 140, 270]) {
      const len = 24 + Math.floor(rng() * 36);
      for (let k = 0; k < len; k += 4) { R('#2a2240', cx, k, 2, 3); R('#463a66', cx + 1, k + (k % 8 === 0 ? 0 : 0), 1, 3); }
    }
    // ρωγμές
    x.strokeStyle = '#030208'; x.lineWidth = 1;
    for (let i = 0; i < 6; i++) { let px = Math.floor(rng() * P), py = Math.floor(rng() * 40) + 10; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += Math.floor(rng() * 7) - 3; py += 6 + Math.floor(rng() * 6); x.lineTo(px, py); } x.stroke(); }
    R('#0a0614', 0, groundY - 3, P, 3);
    R('#030208', 0, groundY, P, viewH - groundY);
    return { c, P };
  }

  // Τοίχος τάξης: ταπετσαρία, μπλε σοβατεπί, φωτιστικά οροφής, παράθυρα (τρύπες),
  // πίνακες με ύλη της θεωρητικής κατεύθυνσης (Αρχαία, Ιστορία, Λατινικά, Λογοτεχνία),
  // ρολόι και πίνακες ανακοινώσεων. 6 "τετράγωνα" των 288 px, περίοδος 1728 px.
  const BOARDS = [
    { title: 'ΑΡΧΑΙΑ', lines: ['ΜΗΝΙΝ ΑΕΙΔΕ ΘΕΑ', 'ΟΜΗΡΟΣ ΙΛΙΑΣ'], doodle: 'column' },
    { title: 'ΙΣΤΟΡΙΑ', lines: ['480 ΠΧ ΣΑΛΑΜΙΝΑ', '1821 ΕΠΑΝΑΣΤΑΣΗ'], doodle: 'timeline' },
    null,
    { title: 'ΛΑΤΙΝΙΚΑ', lines: ['VENI VIDI VICI', 'ΚΑΙΣΑΡ'], doodle: 'laurel' },
    { title: 'ΛΟΓΟΤΕΧΝΙΑ', lines: ['ΥΜΝΟΣ ΕΙΣ ΤΗΝ', 'ΕΛΕΥΘΕΡΙΑ'], doodle: 'book' },
    'cork'
  ];
  // Στρώμα χωριού (λευκοί κύβοι, μπλε πόρτες/τρούλοι). kind: 'mid' (μακριά) ή 'near'
  function buildVillage(P, kind, hCanvas, base, theme) {
    const c = U.canvas(P, hCanvas + 40), x = c.getContext('2d'), rng = U.rng(kind === 'mid' ? 901 : 733);
    const near = kind === 'near';
    const WHT = '#fbfaf5', SH = '#cfd7ec', SH2 = '#aab6d8', BLU = '#2a64c4', BLD = '#173f86', GL = '#2c4570';
    let px = -10;
    while (px < P + 10) {
      const w = near ? 34 + Math.floor(rng() * 34) : 22 + Math.floor(rng() * 24);
      const h = near ? 46 + Math.floor(rng() * 42) : 22 + Math.floor(rng() * 38);
      const y0 = base - h;
      for (const ox of [0, -P]) {
        const bx = px + ox + P > -w && px + ox < P ? px : px;
        const X = px;
        x.fillStyle = WHT; x.fillRect(X, y0, w, h);
        x.fillStyle = SH; x.fillRect(X + w - Math.max(4, w * 0.14), y0, Math.max(4, w * 0.14), h);
        x.fillStyle = '#ffffff'; x.fillRect(X, y0, w, 2);
        x.fillStyle = SH2; x.fillRect(X, y0 + h - 3, w, 3);
        // εξωτερική σκάλα / πρόσθετος όγκος
        if (rng() < 0.5) { const sw = Math.floor(w * 0.3), sh = 10 + Math.floor(rng() * 14); x.fillStyle = WHT; x.fillRect(X - sw + 2, base - sh, sw, sh); x.fillStyle = SH; x.fillRect(X - sw + 2, base - sh, sw, 2); }
        // παράθυρα και πόρτα
        const nW = Math.max(1, Math.floor(w / 15));
        for (let i = 0; i < nW; i++) {
          const wx = X + 5 + i * Math.floor((w - 12) / nW);
          if (near) { x.fillStyle = BLU; x.fillRect(wx, y0 + 10, 7, 10); x.fillStyle = GL; x.fillRect(wx + 2, y0 + 12, 3, 6); if (rng() < 0.4) { x.fillStyle = BLU; x.fillRect(wx - 2, y0 + 10, 2, 10); x.fillRect(wx + 7, y0 + 10, 2, 10); } }
          else { x.fillStyle = BLU; x.fillRect(wx, y0 + 6, 3, 5); }
        }
        const DC = [['#173f86', '#2a64c4'], ['#0f4a3a', '#2a8a62'], ['#6a2a14', '#b5532f'], ['#7a5a10', '#d9a62a']][Math.floor(rng() * 4)];
        if (near && rng() < 0.7) { x.fillStyle = DC[0]; x.fillRect(X + 6, base - 20, 10, 20); x.fillStyle = DC[1]; x.fillRect(X + 7, base - 19, 8, 18); }
        // κληματαριά ταβέρνας με τραπεζάκια
        if (near && w > 44 && rng() < 0.3) {
          x.fillStyle = '#7a5230'; x.fillRect(X + w - 26, base - 26, 26, 2); x.fillRect(X + w - 24, base - 24, 2, 24); x.fillRect(X + w - 3, base - 24, 2, 24);
          for (let k = 0; k < 18; k++) { x.fillStyle = k % 3 ? '#3f9a4c' : '#76c45e'; x.fillRect(X + w - 28 + Math.floor(rng() * 30), base - 30 + Math.floor(rng() * 6), 3, 2); }
          for (const tx of [X + w - 19, X + w - 10]) { x.fillStyle = '#ffffff'; x.fillRect(tx, base - 9, 7, 2); x.fillStyle = '#2a64c4'; x.fillRect(tx + 1, base - 9, 2, 1); x.fillRect(tx + 4, base - 9, 2, 1); x.fillStyle = '#7a5230'; x.fillRect(tx + 3, base - 7, 1, 7); }
        }
        // μπουκαμβίλια
        if (near && rng() < 0.45) {
          for (let k = 0; k < 14; k++) { x.fillStyle = k % 3 ? '#e8338f' : '#ff7ac0'; x.fillRect(X + Math.floor(rng() * w), base - 6 - Math.floor(rng() * 30), 3, 3); }
          x.fillStyle = '#2f8a45'; for (let k = 0; k < 6; k++) x.fillRect(X + Math.floor(rng() * w), base - 8 - Math.floor(rng() * 28), 2, 2);
        }
        // τρούλος εκκλησιάς πάνω σε κάποια σπίτια
        if (rng() < (near ? 0.12 : 0.2)) {
          const r = Math.max(6, Math.floor(w * 0.28)), cx = X + w / 2;
          x.fillStyle = BLU; x.beginPath(); x.arc(cx, y0, r, Math.PI, 0); x.fill();
          x.fillStyle = '#6fa6ee'; x.beginPath(); x.arc(cx - 1, y0 - 1, r - 2, Math.PI * 1.05, Math.PI * 1.55); x.lineTo(cx, y0); x.fill();
          x.fillStyle = WHT; x.fillRect(cx - 1, y0 - r - 6, 2, 6); x.fillRect(cx - 3, y0 - r - 4, 6, 2);
        }
        break;
      }
      px += w + (near ? 4 + Math.floor(rng() * 10) : 2 + Math.floor(rng() * 10));
    }
    // κάτω από τη βάση: συνεχής τοίχος
    x.fillStyle = '#e4e9f6'; x.fillRect(0, base, P, hCanvas + 40 - base);
    // ομίχλη απόστασης
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = near ? theme.tint.near : theme.tint.mid; x.fillRect(0, 0, P, hCanvas + 40);
    return c;
  }
  function buildSeaBand(vw, vh, y0) {
    const h = Math.max(1, vh - y0), p = new U.Pix(4, h);
    const cols = ['#1a6fc4', '#1f78cc', '#2a85d6', '#3694de', '#4aa5e6', '#6bbcf0'];
    for (let y = 0; y < h; y++) {
      const f = Math.min(1, y / 60);
      const i = Math.floor((1 - f) * (cols.length - 1));
      const k = (1 - f) * (cols.length - 1) - i;
      for (let xx = 0; xx < 4; xx++) { const th = (BAYER[(y & 3) * 4 + (xx & 3)] + 0.5) / 16; p.set(xx, y, c32(cols[Math.min(cols.length - 1, k > th ? i + 1 : i)])); }
    }
    for (let xx = 0; xx < 4; xx++) { p.set(xx, 0, c32('#d8f0ff')); p.set(xx, 1, c32('#9fd2f6')); }
    return p.commit();
  }

  function buildClassroom(viewW, viewH, groundY) {
    const NB = BOARDS.length, BAY = 288, P = NB * BAY, c = U.canvas(P, viewH), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const R = (col, rx, ry, rw, rh) => { x.fillStyle = col; x.fillRect(rx, ry, rw, rh); };
    const rng = U.rng(9191);
    R('#2c2b35', 0, groundY, P, viewH - groundY);
    R('#efe3b4', 0, 0, P, groundY);
    for (let i = 0; i < 420 * NB / 2; i++) R(rng() < 0.5 ? '#e4d79f' : '#f6edc8', Math.floor(rng() * P), 30 + Math.floor(rng() * (groundY - 30)), 2, 1);
    // σοβατεπί (μπλε ζώνη)
    const wt = groundY - 62;
    R('#2f4a68', 0, wt, P, 3); R('#5d89ad', 0, wt + 3, P, 59); R('#7ba6c8', 0, wt + 3, P, 2);
    for (let px = 0; px < P; px += 48) R('#4a7494', px, wt + 5, 1, 57);
    R('#e6dfc4', 0, wt - 2, P, 2);
    R('#243a52', 0, groundY - 3, P, 3);
    // οροφή + φωτιστικά
    R('#e9e9e0', 0, 0, P, 26); R('#c9c9bd', 0, 26, P, 2); R('#a9a99d', 0, 28, P, 2);
    for (let i = 0; i < NB; i++) { const lx = i * BAY + 100; R('#8a8a80', lx, 8, 84, 10); R('#ffffff', lx + 2, 10, 80, 6); R('#fffbe0', lx + 6, 11, 72, 2); }
    // παράθυρο ανά τετράγωνο
    const wy0 = 38, wy1 = Math.max(wy0 + 56, groundY - 78);
    for (let i = 0; i < NB; i++) {
      const bx = i * BAY, wx0 = bx + 20, ww = 108;
      R('#f4f4ee', wx0 - 6, wy0 - 6, ww + 12, wy1 - wy0 + 12);
      R('#cfcfc4', wx0 - 6, wy1 + 6, ww + 12, 1);
      x.clearRect(wx0, wy0, ww, wy1 - wy0);
      const gw = Math.round(ww / 3);
      R('#f4f4ee', wx0 + gw - 1, wy0, 3, wy1 - wy0); R('#f4f4ee', wx0 + gw * 2 - 1, wy0, 3, wy1 - wy0);
      R('#f4f4ee', wx0, wy0 + Math.round((wy1 - wy0) * 0.45), ww, 3);
      R('#cfcfc4', wx0 - 6, wy0 - 6, ww + 12, 1);
      R('#d8d8cc', wx0 - 10, wy1 + 6, ww + 20, 4); R('#ffffff', wx0 - 10, wy1 + 6, ww + 20, 1); R('#a9a99d', wx0 - 10, wy1 + 10, ww + 20, 2);
      R('#d8584a', wx0 - 4, wy0 - 2, 8, wy1 - wy0 - 4); R('#f08070', wx0 - 4, wy0 - 2, 2, wy1 - wy0 - 4);
      R('#d8584a', wx0 + ww - 4, wy0 - 2, 8, wy1 - wy0 - 4); R('#a63a30', wx0 + ww + 2, wy0 - 2, 2, wy1 - wy0 - 4);
    }
    const chalk = (txt, col, tx0, ty0, centerW) => {
      const t = Font.sprite(txt, col, null, 1.5);
      x.drawImage(t, Math.round(centerW ? tx0 + (centerW - t.width) / 2 : tx0), ty0);
    };
    const board = (bx, B) => {
      const by = 44, bw = 136, bh = Math.min(72, wt - by - 18);
      R('#a8693c', bx - 4, by - 4, bw + 8, bh + 8); R('#d99a5c', bx - 4, by - 4, bw + 8, 2);
      R('#2e5d4a', bx, by, bw, bh); R('#3a735c', bx, by, bw, 2);
      for (let i = 0; i < 90; i++) R('#3d7a62', bx + Math.floor(rng() * bw), by + Math.floor(rng() * bh), 3, 1);
      R('#8a5230', bx - 2, by + bh + 4, bw + 4, 4); R('#f4f4ea', bx + 12, by + bh + 2, 8, 2); R('#e8b0c0', bx + 24, by + bh + 2, 6, 2);
      chalk(B.title, '#ffe27a', bx, by + 4, bw);
      R('#ffe27a', bx + 20, by + 17, bw - 40, 1);
      B.lines.forEach((l, i) => chalk(l, '#eef4ea', bx, by + 21 + i * 13, bw));
      const dy = by + 21 + B.lines.length * 13 + 3, dh = by + bh - 4 - dy;
      x.strokeStyle = '#eef4ea'; x.lineWidth = 1;
      if (B.doodle === 'column' && dh > 8) {
        for (const ox of [-30, 30]) {
          R('#eef4ea', bx + bw / 2 + ox - 6, dy, 12, 2); R('#eef4ea', bx + bw / 2 + ox - 4, dy + 2, 8, dh - 4);
          for (let k = -2; k <= 2; k += 2) R('#2e5d4a', bx + bw / 2 + ox + k - 0, dy + 3, 1, dh - 6);
          R('#eef4ea', bx + bw / 2 + ox - 6, dy + dh - 2, 12, 2);
        }
      } else if (B.doodle === 'timeline' && dh > 6) {
        R('#eef4ea', bx + 14, dy + dh / 2, bw - 28, 1);
        for (let k = 0; k < 5; k++) { R('#ffe27a', bx + 20 + k * 21, dy + dh / 2 - 2, 3, 5); }
      } else if (B.doodle === 'laurel' && dh > 6) {
        for (const sg of [-1, 1]) for (let k = 0; k < 5; k++) R('#8fe08a', bx + bw / 2 + sg * (6 + k * 5) - 2, dy + dh / 2 + 2 - k * (dh > 14 ? 1 : 0), 4, 2);
      } else if (B.doodle === 'book' && dh > 6) {
        R('#eef4ea', bx + bw / 2 - 16, dy, 15, dh - 2); R('#eef4ea', bx + bw / 2 + 1, dy, 15, dh - 2); R('#2e5d4a', bx + bw / 2 - 1, dy, 2, dh - 2);
        for (let k = 0; k < Math.floor((dh - 4) / 3); k++) { R('#8a93a8', bx + bw / 2 - 13, dy + 2 + k * 3, 10, 1); R('#8a93a8', bx + bw / 2 + 4, dy + 2 + k * 3, 10, 1); }
      }
    };
    const cork = (bx, withClock) => {
      if (withClock) {
        const cx = bx + 206, cy = 54;
        x.fillStyle = '#2a2a33'; x.beginPath(); x.arc(cx, cy, 17, 0, 7); x.fill();
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, 14.5, 0, 7); x.fill();
        x.fillStyle = '#d8d8d0'; x.beginPath(); x.arc(cx + 1.5, cy + 2, 12, 0, 7); x.fill();
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, 12.5, 0, 7); x.fill();
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; R('#2a2a33', Math.round(cx + Math.sin(a) * 11 - 0.5), Math.round(cy - Math.cos(a) * 11 - 0.5), 1, 1); }
        x.strokeStyle = '#2a2a33'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - 6, cy - 3); x.stroke();
        x.lineWidth = 1; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 2, cy - 10); x.stroke();
        R('#d83a3a', cx - 1, cy - 1, 2, 2);
      }
      const kx = bx + 148, ky = withClock ? 78 : 50, kw = 116, kh = Math.min(62, wt - ky - 10);
      R('#a8693c', kx - 3, ky - 3, kw + 6, kh + 6); R('#c9905a', kx, ky, kw, kh);
      for (let i = 0; i < 70; i++) R('#b07a44', kx + Math.floor(rng() * kw), ky + Math.floor(rng() * kh), 2, 1);
      const notes = [['#fff6a8', 8, 6, 22, 18], ['#bfe6f4', 36, 10, 20, 16], ['#fdfdf6', 62, 5, 20, 24], ['#f8c4d8', 90, 8, 20, 18], ['#d8f0b8', 14, 30, 22, 16], ['#fdfdf6', 46, 32, 30, 20]];
      for (const [col, nx, ny, nw, nh] of notes) {
        if (ny + nh > kh - 2 || nx + nw > kw) continue;
        R(col, kx + nx, ky + ny, nw, nh); R('rgba(0,0,0,0.12)', kx + nx + nw, ky + ny + 2, 1, nh);
        R('#d83a3a', kx + nx + Math.floor(nw / 2) - 1, ky + ny - 1, 3, 3);
        for (let l = 0; l < Math.floor((nh - 6) / 4); l++) R('#8a93a8', kx + nx + 3, ky + ny + 5 + l * 4, nw - 7, 1);
      }
    };
    BOARDS.forEach((B, i) => {
      const bx = i * BAY + 146;
      if (B === 'cork') cork(i * BAY, false);
      else if (B === null) cork(i * BAY, true);
      else board(bx, B);
    });
    return { c, P };
  }

  B.tintSprite = tintSprite;

  B.build = function (themeName, viewW, viewH) {
    const theme = THEMES[themeName];
    const T = {
      theme, name: themeName, viewW, viewH,
      sky: buildSky(theme, viewH),
      groundY: viewH - (CFG.LEVEL_ROWS - CFG.GROUND_ROW) * CFG.TILE
    };
    T.skyPattern = null;
    const mistRgb = skyColorAt(theme, T.groundY / viewH);
    const base = 150, hC = 200;
    const P1 = 768, P2 = 704, P3 = 640;
    T.hills = buildHills(theme, P1, hC, base);
    const rng = U.rng(77);
    // μεσαίο στρώμα
    const midItems = [], nearItems = [];
    const types = theme.types || ['cypress', 'pine', 'oak', 'cypress', 'oak'];
    for (let x = 20, i = 0; x < P2; x += 54 + Math.floor(rng() * 40), i++) {
      const t = types[i % types.length];
      const o = (t === 'cypress' || t === 'bamboo') ? { h: 60 + Math.floor(rng() * 40) } : { size: 0.62 + rng() * 0.2 };
      midItems.push({ t, seed: 100 + i, x, o });
    }
    T.mid = theme.cyc ? buildVillage(P2, 'mid', hC, base, theme) : buildTreeLayer(P2, hC + 40, base, midItems, theme.tint.mid, mistRgb, 0);
    if (theme.cyc) { /* χωρίς επιπλέον σπίτια */ } else if (theme.houses === 'jp') {
      drawJpHouses(T.mid, P2, base, [
        { x: 110, w: 34, h: 24, win: [[6, 12], [16, 12], [26, 12]] },
        { x: 300, w: 34, h: 54, pagoda: true },
        { x: 470, w: 30, h: 22, win: [[6, 11], [18, 11]] },
        { x: 640, w: 34, h: 24, win: [[6, 12], [16, 12], [26, 12]] }
      ]);
    } else drawVillas(T.mid, P2, base, [
      { x: 120, w: 30, h: 22, win: [[5, 8], [14, 8], [22, 8]] },
      { x: 430, w: 26, h: 20, win: [[6, 8], [16, 8]] },
      { x: 640, w: 34, h: 24, win: [[5, 9], [15, 9], [25, 9]] }
    ]);
    // εγγύτερο στρώμα (μεγαλύτερα δέντρα, λιγότερο σκούρα)
    const ntypes = theme.ntypes || ['oak', 'pine', 'cypress', 'oak', 'pine'];
    for (let x = 40, i = 0; x < P3; x += 110 + Math.floor(rng() * 60), i++) {
      const t = ntypes[i % ntypes.length];
      const o = (t === 'cypress' || t === 'bamboo') ? { h: 96 } : { size: 0.9 + rng() * 0.25 };
      nearItems.push({ t, seed: 300 + i, x, o });
    }
    T.near = theme.cyc ? buildVillage(P3, 'near', hC, base, theme) : buildTreeLayer(P3, hC + 40, base, nearItems, theme.tint.near, mistRgb, 0);
    if (theme.cyc) { T.seaY = T.groundY - 100; T.sea = buildSeaBand(viewW, viewH, T.seaY); }
    T.P = { hills: P1, mid: P2, near: P3 };
    if (theme.indoor) T.wall = theme.void ? buildVoid(viewW, viewH, T.groundY) : theme.school ? buildClassroom(viewW, viewH, T.groundY) : buildWall(viewW, viewH, T.groundY);
    T.base = base;

    // αστέρια (συντεταγμένες σε "οθόνη-χώρο", τρεμοπαίζουν)
    const srng = U.rng(5);
    T.stars = [];
    for (let i = 0; i < 70; i++) {
      T.stars.push({
        x: Math.floor(srng() * 1400), y: Math.floor(srng() * Math.max(60, T.groundY - 70)),
        big: srng() < 0.14, ph: srng() * 6.28, sp: 0.8 + srng() * 1.8
      });
    }
    return T;
  };

  B.draw = function (ctx, T, camX, time) {
    const vw = T.viewW, vh = T.viewH;
    // ουρανός
    if (!T.skyPattern) T.skyPattern = ctx.createPattern(T.sky, 'repeat-x');
    ctx.fillStyle = T.skyPattern;
    ctx.fillRect(0, 0, vw, vh);
    // αστέρια
    if (T.theme.stars) {
      const sx = Math.floor(camX * 0.03);
      for (const s of T.stars) {
        let x = (((s.x - sx) % 1400) + 1400) % 1400;
        if (x > vw) continue;
        const tw = 0.55 + 0.45 * Math.sin(time * s.sp + s.ph);
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.big ? '#ffffff' : '#c9d8ff';
        if (s.big) {
          ctx.fillRect(x, s.y - 1, 1, 3); ctx.fillRect(x - 1, s.y, 3, 1);
        } else ctx.fillRect(x, s.y, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    // ήλιος (ημέρα)
    if (T.theme.sun) {
      const m = T.theme.cyc ? Sprites.sunCycSpr : T.theme.school ? Sprites.sunSchoolSpr : Sprites.sunSpr;
      ctx.drawImage(m.c, Math.round(vw * 0.72 - camX * 0.01) - m.ax, 78 - m.ay);
    }
    // φεγγάρι
    if (T.theme.moon) {
      const m = Sprites.moonSpr;
      const mx = Math.round(vw * 0.6 - camX * 0.012), my = Math.round(74);
      ctx.drawImage(m.c, mx - m.ax, my - m.ay);
    }
    // σύννεφα
    if (T.theme.cloud) {
      const cl = T.theme.cloud === 'white' ? Sprites.cloudWhiteSpr : T.theme.cloud === 'day' ? Sprites.cloudDaySpr : Sprites.cloudSpr;
      const span = vw + 240;
      [[0, 70, 5], [1, 112, 3], [2, 44, 4]].forEach(([k, y, sp], i) => {
        const x = ((((i * 190) + time * sp - camX * 0.06) % span) + span) % span - 120;
        ctx.drawImage(cl[k].c, Math.round(x), y);
      });
    }
    // λόφοι / δέντρα (parallax)
    const layer = (cv, P, f, yBase) => {
      const ox = -Math.floor((camX * f) % P);
      const y = Math.round(T.groundY - yBase);
      for (let x = ox; x < vw; x += P) ctx.drawImage(cv, x, y);
    };
    layer(T.hills, T.P.hills, 0.06, T.base);
    if (T.sea) {         // το Αιγαίο στον ορίζοντα, πίσω από το χωριό
      const sy = T.seaY, h = vh - sy;
      if (!T.seaPat) T.seaPat = ctx.createPattern(T.sea, 'repeat-x');
      ctx.save(); ctx.translate(0, sy); ctx.fillStyle = T.seaPat; ctx.fillRect(0, 0, vw, h); ctx.restore();
      for (let i = 0; i < 46; i++) {
        const hx = U.hash(i, 3, 41), hy = U.hash(i, 5, 42), ph = U.hash(i, 7, 43) * 6.28;
        if (Math.sin(time * 1.3 + ph) < 0.35) continue;
        const gx = ((Math.floor(hx * 1200 - camX * 0.04) % 1200) + 1200) % 1200;
        if (gx > vw) continue;
        ctx.fillStyle = '#e6f6ff'; ctx.fillRect(gx, Math.floor(sy + 4 + hy * 70), 3, 1);
      }
    }
    layer(T.mid, T.P.mid, 0.17, T.base);
    layer(T.near, T.P.near, 0.36, T.base);
    if (T.wall) {
      const P = T.wall.P, ox = -Math.floor((camX * 0.5) % P);
      for (let x = ox; x < vw; x += P) ctx.drawImage(T.wall.c, x, 0);
    }
  };

  window.Backdrop = B;
})();
