/* ==========================================================================
   util.js — Βοηθητικές συναρτήσεις και "ζωγράφος" pixel-art (Pix).
   ========================================================================== */
(function () {
  const U = {};

  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.lerp = (a, b, t) => a + (b - a) * t;

  // Ντετερμινιστικός τυχαίος αριθμός (mulberry32)
  U.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Hash 2D -> [0,1)
  U.hash = function (x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s || 0) | 0, 2147483647)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  };

  // '#rrggbb' -> uint32 (little-endian ABGR)
  U.c32 = function (hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  };
  U.ramp = arr => arr.map(U.c32);

  U.canvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  // Καθρέφτης canvas οριζόντια
  U.mirror = function (src) {
    const c = U.canvas(src.width, src.height);
    const x = c.getContext('2d');
    x.translate(src.width, 0); x.scale(-1, 1);
    x.drawImage(src, 0, 0);
    return c;
  };

  // ---------------------------------------------------------------- Pix ----
  // Ζωγραφική pixel-by-pixel πάνω σε ImageData (καθαρά pixels, χωρίς anti-alias)
  class Pix {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.canvas = U.canvas(w, h);
      this.ctx = this.canvas.getContext('2d');
      this.img = this.ctx.createImageData(w, h);
      this.buf = new Uint32Array(this.img.data.buffer);
    }
    set(x, y, c) {
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.buf[y * this.w + x] = c;
    }
    get(x, y) {
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
      return this.buf[y * this.w + x];
    }
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    }
    // Γεμάτη έλλειψη. fn(x,y,u,v) -> χρώμα ή 0 (τίποτα)
    ellipse(cx, cy, rx, ry, c, fn) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
        if (u * u + v * v <= 1) {
          const col = fn ? fn(x, y, u, v) : c;
          if (col) this.set(x, y, col);
        }
      }
    }
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.set(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    // Περίγραμμα γύρω από τα ορατά pixels (στα διαφανή γειτονικά)
    outline(c, diag) {
      const w = this.w, h = this.h, b = this.buf, add = [];
      const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (b[y * w + x] >>> 24) !== 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (b[y * w + x] >>> 24) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1) ||
            (diag && (solid(x - 1, y - 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1) || solid(x + 1, y + 1)))) add.push(y * w + x);
      }
      for (const i of add) b[i] = c;
    }
    commit() {
      this.ctx.putImageData(this.img, 0, 0);
      return this.canvas;
    }
  }
  U.Pix = Pix;

  window.U = U;
})();
