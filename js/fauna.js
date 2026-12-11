/* ==========================================================================
   fauna.js — Ζωντάνια του χάρτη (δεν επηρεάζει το gameplay): γάτες στα στενά
   που κάθονται, κοιμούνται, περπατούν και τρέχουν να κρυφτούν όταν πλησιάζεις.
   def.cats = [{ c: στήλη, kind: 0|1|2, mode: 'sit'|'sleep' }]
   ========================================================================== */
(function () {
  const T = CFG.TILE;

  class Cats {
    constructor(world, list) {
      this.w = world;
      this.list = (list || []).map((d, i) => {
        const c = this.top(d.c);
        return {
          x: d.c * T + T / 2, y: c * T, home: d.c * T + T / 2, kind: d.kind != null ? d.kind : i % 3,
          st: d.mode || 'sit', dir: 1, t: Math.random() * 3, tgt: null, spd: 0, ty: c * T, seed: i * 1.7
        };
      });
    }
    // πρώτο στερεό tile από πάνω στη στήλη c (ύψος εδάφους). H αν δεν υπάρχει (λάκκος)
    top(c) {
      const w = this.w;
      for (let r = 0; r < w.H; r++) if (w.solid(c, r)) return r;
      return w.H;
    }
    blocked(c, rFrom) {
      const w = this.w;
      if (c < 1 || c >= w.W - 1) return true;
      const r = this.top(c);
      if (r >= w.H) return true;                      // λάκκος
      if (r < rFrom - 1 || r > rFrom + 1) return true; // δεν ανεβαίνει σε σκεπές ούτε πηδά κάτω
      return this.hazard(c, r);
    }
    hazard(c, r) {
      if (r == null) r = this.top(c);
      const above = this.w.grid[r - 1] && this.w.grid[r - 1][c];
      return above === 'f' || above === '^' || above === 'C' || above === 'X';
    }
    update(dt, p) {
      const px = p.x + p.w / 2, py = p.y + p.h;
      for (const k of this.list) {
        k.t += dt;
        const dx = k.x - px, near = Math.abs(dx) < 4.2 * T && Math.abs(k.y - py) < 3.2 * T;
        if (near && k.st !== 'run') { k.st = 'run'; k.dir = dx >= 0 ? 1 : -1; k.t = 0; k.turns = 0; }
        if (k.st === 'run') {
          const rr = Math.round(k.ty / T), ahead = Math.floor((k.x + k.dir * 18) / T);
          if (this.blocked(ahead, rr)) { k.dir = -k.dir; k.turns = (k.turns || 0) + 1; if (k.turns > 2) this.settle(k); }
          else { k.x += k.dir * 175 * dt; k.ty = this.top(Math.floor(k.x / T)) * T; }
          // σταματά όταν απομακρυνθεί αρκετά
          if (Math.abs(k.x - px) > 8.5 * T || (k.t > 3.2)) this.settle(k);
        } else if (k.st === 'walk') {
          const c = Math.floor((k.x + k.dir * 18) / T), rr = Math.round(k.ty / T);
          if (this.blocked(c, rr)) this.settle(k);
          else { k.x += k.dir * 38 * dt; k.ty = this.top(Math.floor(k.x / T)) * T; }
          if (k.t > k.walkT) this.settle(k);
        } else if (k.st === 'sit' || k.st === 'sleep') {
          if (k.t > k.nextT || k.nextT == null) {
            if (k.nextT == null) k.nextT = 2 + Math.random() * 4;
            else {
              const r = Math.random();
              if (r < 0.4) { k.st = 'walk'; k.dir = Math.random() < 0.5 ? -1 : 1; k.walkT = 1 + Math.random() * 2.4; }
              else if (r < 0.55) k.st = 'sleep'; else k.st = 'sit';
              k.t = 0; k.nextT = 2.5 + Math.random() * 5;
            }
          }
        }
        k.y += (k.ty - k.y) * Math.min(1, 16 * dt);
      }
    }
    settle(k) {
      // ποτέ πάνω σε εμπόδιο: σπρώξ' την στο κέντρο ασφαλούς στήλης
      let c = Math.floor(k.x / T);
      if (this.hazard(c)) { for (const d of [-1, 1, -2, 2]) if (!this.hazard(c + d) && this.top(c + d) < this.w.H) { c += d; break; } k.x = c * T + T / 2; }
      k.st = Math.random() < 0.7 ? 'sit' : 'sleep'; k.t = 0; k.nextT = 3 + Math.random() * 4;
      k.ty = this.top(Math.floor(k.x / T)) * T;
    }
    draw(ctx, camX, yOff, time) {
      const vw = ctx.canvas.width;
      for (const k of this.list) {
        if (k.x < camX - 40 || k.x > camX + vw + 40) continue;
        const F = Sprites.cats[k.kind % 3];
        let key;
        if (k.st === 'run') key = 'run' + (Math.floor(time * 12) % 2);
        else if (k.st === 'walk') key = 'walk' + (Math.floor(time * 5 + k.seed) % 2);
        else if (k.st === 'sleep') key = 'sleep';
        else key = 'sit' + (Math.floor(time * 1.1 + k.seed) % 2);
        const img = F[key][(k.st === 'sit' || k.st === 'sleep') && k.dir < 0 ? 'L' : (k.dir >= 0 ? 'R' : 'L')];
        ctx.drawImage(img, Math.round(k.x - 15 - camX), Math.round(k.y + yOff - 21));
      }
    }
  }
  window.Cats = Cats;
})();
