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
      cloud: true
    }
  };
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
    const types = ['cypress', 'pine', 'oak', 'cypress', 'oak'];
    for (let x = 20, i = 0; x < P2; x += 54 + Math.floor(rng() * 40), i++) {
      const t = types[i % types.length];
      const o = t === 'cypress' ? { h: 60 + Math.floor(rng() * 40) } : { size: 0.62 + rng() * 0.2 };
      midItems.push({ t, seed: 100 + i, x, o });
    }
    T.mid = buildTreeLayer(P2, hC + 40, base, midItems, theme.tint.mid, mistRgb, 0);
    drawVillas(T.mid, P2, base, [
      { x: 120, w: 30, h: 22, win: [[5, 8], [14, 8], [22, 8]] },
      { x: 430, w: 26, h: 20, win: [[6, 8], [16, 8]] },
      { x: 640, w: 34, h: 24, win: [[5, 9], [15, 9], [25, 9]] }
    ]);
    // εγγύτερο στρώμα (μεγαλύτερα δέντρα, λιγότερο σκούρα)
    const ntypes = ['oak', 'pine', 'cypress', 'oak', 'pine'];
    for (let x = 40, i = 0; x < P3; x += 110 + Math.floor(rng() * 60), i++) {
      const t = ntypes[i % ntypes.length];
      const o = t === 'cypress' ? { h: 96 } : { size: 0.9 + rng() * 0.25 };
      nearItems.push({ t, seed: 300 + i, x, o });
    }
    T.near = buildTreeLayer(P3, hC + 40, base, nearItems, theme.tint.near, mistRgb, 0);
    T.P = { hills: P1, mid: P2, near: P3 };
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
    // φεγγάρι
    if (T.theme.moon) {
      const m = Sprites.moonSpr;
      const mx = Math.round(vw * 0.6 - camX * 0.012), my = Math.round(74);
      ctx.drawImage(m.c, mx - m.ax, my - m.ay);
    }
    // σύννεφα
    if (T.theme.cloud) {
      const cl = Sprites.cloudSpr;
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
    layer(T.mid, T.P.mid, 0.17, T.base);
    layer(T.near, T.P.near, 0.36, T.base);
  };

  window.Backdrop = B;
})();
