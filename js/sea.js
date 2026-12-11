/* ==========================================================================
   sea.js — Η θάλασσα του 2.2 «Φολέγανδρος» (επέκταση της Game):
   φόντο κάτω από το νερό, μέδουσες, λαγοκέφαλοι, ρεύματα, ψαράκια και χελώνα
   που κολυμπούν, φυσαλίδες, η Αγγελική που κολυμπά, «πνιγμένη» μουσική.
   ========================================================================== */
(function () {
  const T = CFG.TILE, G = Game.prototype;

  // --------------------------------------------------------- Ενημέρωση ----
  G.updateSea = function (dt) {
    const w = this.world, p = this.p;
    if (!this.sea) {
      // ψαράκια (κοπάδια) και μια χελώνα: μόνο διακοσμητικά
      const rng = U.rng(77), fish = [];
      for (let i = 0; i < 26; i++) fish.push({ x: w.water.x0 + 160 + rng() * (w.W * T - w.water.x0 - 200), y: w.water.y + 30 + rng() * 140, k: (rng() * 4) | 0, sp: 22 + rng() * 26, dir: rng() < 0.5 ? -1 : 1, ph: rng() * 6, flee: 0 });
      this.sea = { fish, turtle: { x: (this.def.turtle || 240) * T, y: w.water.y + 70, dir: 1 }, bub: [], under: false, splash: 0 };
    }
    const S = this.sea, px = p.x + p.w / 2, py = p.y + p.h / 2;
    for (const f of S.fish) {
      const d = Math.hypot(f.x - px, f.y - py);
      if (d < 70 && p.swim) { f.flee = 1.2; f.dir = f.x > px ? 1 : -1; }
      f.flee = Math.max(0, f.flee - dt);
      f.x += f.dir * f.sp * (f.flee > 0 ? 3.2 : 1) * dt;
      f.y += Math.sin(this.time * 1.3 + f.ph) * 8 * dt;
      if (Math.random() < 0.002) f.dir = -f.dir;
      f.y = U.clamp(f.y, w.water.y + 14, 8.4 * T);
      // μένουν μέσα στο νερό: γυρίζουν πίσω στον τοίχο του μόλου, στο τέλος και στους βράχους
      const lo = w.water.x0 + 24, hi = w.W * T - 24;
      if (f.x < lo) { f.x = lo; f.dir = 1; } else if (f.x > hi) { f.x = hi; f.dir = -1; }
      if (w.solid(Math.floor((f.x + f.dir * 8) / T), Math.floor(f.y / T))) f.dir = -f.dir;
    }
    const tu = S.turtle;
    tu.x += tu.dir * 18 * dt; tu.y = w.water.y + 60 + Math.sin(this.time * 0.6) * 24;
    if (Math.random() < 0.0015) tu.dir = -tu.dir;
    if (tu.x < w.water.x0 + 60) tu.dir = 1; else if (tu.x > w.W * T - 60) tu.dir = -1;
    // φυσαλίδες από την Αγγελική
    if (p.swim && Math.random() < (Math.abs(p.vx) + Math.abs(p.vy) > 60 ? 0.22 : 0.06)) S.bub.push({ x: px + p.facing * 9, y: p.y + 4, t: 0, s: Math.random() < 0.3 ? 3 : 2 });
    for (const b of S.bub) { b.t += dt; b.y -= (30 + b.s * 8) * dt; b.x += Math.sin(b.t * 8) * 0.4; }
    S.bub = S.bub.filter(b => b.t < 2.5 && b.y > w.water.y + 2);
    // ήχος: μουσική κάτω από το νερό
    const under = !!p.swim && this.state !== 'win';
    if (under !== S.under) { S.under = under; GameAudio.setUnder(under); }
  };
  G.splash = function () {
    const p = this.p, x = p.x + p.w / 2, y = this.world.water.y;
    GameAudio.sfx('splash');
    if (!this.swimHint && this.hooks.toast) { this.swimHint = true; this.hooks.toast('Κολύμπι: ΑΛΜΑ = πάνω, ΣΚΥΨΙΜΟ = κάτω', 4200); }
    for (let i = 0; i < 18; i++) this.particles.push({ x: x + (Math.random() - 0.5) * 14, y: y - 2, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 140, g: 420, t: 0, life: 0.5 + Math.random() * 0.3, s: 2, c: i % 3 ? '#e6f6ff' : '#9fd2f6' });
    if (this.sea) for (let i = 0; i < 12; i++) this.sea.bub.push({ x: x + (Math.random() - 0.5) * 20, y: y + 10 + Math.random() * 30, t: 0, s: 2 + (i % 2) });
  };

  // ------------------------------------------------ Φόντο κάτω από το νερό --
  G.drawSeaBack = function (ctx, camX) {
    const w = this.world, wt = w.water, yOff = this.yOff, vw = this.viewW, vh = this.viewH;
    const x0 = Math.max(0, Math.round(wt.x0 - camX)), y0 = Math.round(wt.y + yOff);
    if (x0 >= vw) return;
    // μακρινά νησιά στον ορίζοντα (Σίκινος, Μήλος... απλές σιλουέτες)
    for (const [ix, iw, ih] of [[1000, 260, 34], [1350, 180, 22], [1750, 320, 40]]) {
      const sx = Math.round(ix - camX * 0.12), base = y0 + 1;
      if (sx + iw < x0 || sx > vw) continue;
      ctx.fillStyle = '#8fb3d6';
      ctx.beginPath(); ctx.moveTo(sx, base);
      for (let k = 0; k <= 12; k++) { const u = k / 12; ctx.lineTo(sx + u * iw, base - Math.sin(u * Math.PI) * ih * (0.75 + 0.25 * Math.sin(u * 9 + ix))); }
      ctx.lineTo(sx + iw, base); ctx.fill();
      ctx.fillStyle = '#a6c4e2'; ctx.fillRect(sx + iw * 0.2, base - 3, iw * 0.6, 3);
    }
    if (!this._seaGrad) {
      const g = ctx.createLinearGradient(0, y0, 0, vh);
      g.addColorStop(0, '#2c9ad8'); g.addColorStop(0.35, '#1d78bc'); g.addColorStop(1, '#0e3f78');
      this._seaGrad = g; this._seaGradY = y0;
    }
    ctx.fillStyle = this._seaGrad; ctx.fillRect(x0, y0, vw - x0, vh - y0);
    // μακρινά βράχια του βυθού (παράλλαξη)
    ctx.fillStyle = '#145a94';
    for (let i = -1; i < vw / 90 + 2; i++) {
      const wx = Math.floor((camX * 0.4) / 90) + i, h = 30 + U.hash(wx, 1, 61) * 50, sx = Math.round(wx * 90 - camX * 0.4);
      if (sx + 90 < x0) continue;
      ctx.beginPath(); ctx.moveTo(Math.max(x0, sx), y0 + 205); ctx.lineTo(Math.max(x0, sx + 20), y0 + 205 - h); ctx.lineTo(Math.max(x0, sx + 55), y0 + 205 - h * 0.7); ctx.lineTo(Math.max(x0, sx + 95), y0 + 205); ctx.fill();
    }
    // ακτίνες φωτός (πολύ αργές, χωρίς αναβόσβημα)
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, vw - x0, vh - y0); ctx.clip();
    for (let i = 0; i < 7; i++) {
      const bx = ((i * 173 - camX * 0.25 + Math.sin(this.time * 0.15 + i) * 20) % (vw + 200) + vw + 200) % (vw + 200) - 100;
      ctx.fillStyle = 'rgba(200,240,255,0.06)';
      ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx + 26, y0); ctx.lineTo(bx + 90, vh); ctx.lineTo(bx + 40, vh); ctx.fill();
    }
    ctx.restore();
  };

  // ---------------------------------------- Πλάσματα, εμπόδια, ρεύματα ----
  G.drawSea = function (ctx, camX) {
    const w = this.world, yOff = this.yOff, vw = this.viewW, t = w.time, S = Sprites;
    if (!this.sea) return;
    // ρεύματα: γραμμές που κυλούν προς την κατεύθυνσή τους
    for (const C of w.currents) {
      const r = C.rect; if (r.x > camX + vw || r.x + r.w < camX) continue;
      const sp = Math.hypot(C.vx || 0, C.vy || 0) || 1, ux = (C.vx || 0) / sp, uy = (C.vy || 0) / sp;
      for (let i = 0; i < 22; i++) {
        const hx = U.hash(i, 1, C.c0), hy = U.hash(i, 2, C.c0), ph = ((this.time * 0.5 + U.hash(i, 3, C.c0)) % 1);
        const x = r.x + ((hx + ux * ph) % 1 + 1) % 1 * r.w, y = r.y + ((hy + uy * ph) % 1 + 1) % 1 * r.h;
        ctx.globalAlpha = 0.5 * Math.sin(ph * Math.PI);
        ctx.fillStyle = '#d8f4ff';
        ctx.fillRect(Math.round(x - camX), Math.round(y + yOff), Math.round(Math.abs(ux) * 7) + 1, Math.round(Math.abs(uy) * 7) + 1);
      }
      ctx.globalAlpha = 1;
    }
    // ψαράκια και χελώνα
    for (const f of this.sea.fish) {
      if (f.x < camX - 20 || f.x > camX + vw + 20) continue;
      ctx.drawImage((f.dir > 0 ? S.fish : S.fishL)[f.k], Math.round(f.x - 8 - camX), Math.round(f.y - 5 + yOff));
    }
    const tu = this.sea.turtle;
    if (tu.x > camX - 60 && tu.x < camX + vw + 60) ctx.drawImage((tu.dir > 0 ? S.turtle : S.turtleL)[Math.floor(this.time * 2) % 2], Math.round(tu.x - 24 - camX), Math.round(tu.y - 15 + yOff));
    // μέδουσες
    for (const J of w.jellies) {
      const j = w.jellyPos(J, t); if (j.x < camX - 30 || j.x > camX + vw + 30) continue;
      ctx.drawImage(S.jellyFrames[Math.floor((t + (J.phase || 0)) * 2.2) % 2], Math.round(j.x - 13 - camX), Math.round(j.y - 9 + yOff));
    }
    // λαγοκέφαλοι
    for (const F of w.puffers) {
      const f = w.pufferState(F, t); if (f.x < camX - 40 || f.x > camX + vw + 40) continue;
      const fx = Math.round(f.x - camX), fy = Math.round(f.y + yOff);
      if (f.k < 0.25) { const s = S.pufferSmallSpr; ctx.drawImage(s.c, fx - s.ax, fy - s.ay); }
      else {
        const s = S.pufferBigSpr, sc = (f.r + 5) / 26, wv = Math.round(s.c.width * sc), hv = Math.round(s.c.height * sc);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(s.c, fx - Math.round(wv / 2), fy - Math.round(hv / 2), wv, hv);
      }
    }
    // φυσαλίδες
    ctx.fillStyle = 'rgba(225,246,255,0.8)';
    for (const b of this.sea.bub) ctx.fillRect(Math.round(b.x - camX), Math.round(b.y + yOff), b.s, b.s);
  };

  // ------------------------------------------- Μπροστά: επιφάνεια, απόχρωση --
  G.drawSeaFront = function (ctx, camX) {
    const wt = this.world.water, yOff = this.yOff, vw = this.viewW, vh = this.viewH;
    const x0 = Math.max(0, Math.round(wt.x0 - camX)), y0 = Math.round(wt.y + yOff);
    if (x0 >= vw) return;
    ctx.fillStyle = 'rgba(40,140,210,0.16)'; ctx.fillRect(x0, y0, vw - x0, vh - y0);
    // κυματάκι επιφάνειας
    for (let x = x0; x < vw; x += 2) {
      const wx = x + camX, hgt = Math.round(Math.sin(wx * 0.06 + this.time * 2.2) * 1.5 + Math.sin(wx * 0.017 - this.time * 1.1));
      ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x, y0 - 2 + hgt, 2, 2);
      ctx.fillStyle = 'rgba(120,200,245,0.85)'; ctx.fillRect(x, y0 + hgt, 2, 2);
    }
  };

  // -------------------------- Τέλος: ανεβαίνει στο καΐκι και σαλπάρει -------
  G.startSail = function () {
    const p = this.p, ex = this.world.exit;
    const boat = this.world.decor.find(d => d.t === 'kaiki');
    if (!boat) return null;
    if (this.swords) this.swords.clear();
    return { t: 0, x0: p.x, y0: p.y, boat, bx0: boat.x, deckX: ex.x + 22 - p.w / 2, deckY: this.world.water.y - 13, faded: false, v: 0 };
  };
  G.stepSail = function (dt) {
    const s = this.sail, p = this.p;
    s.t += dt;
    if (s.t < 0.8) {                       // σκαρφαλώνει στο κατάστρωμα (μικρό τόξο)
      const u = s.t / 0.8, e = u * u * (3 - 2 * u);
      if (p.swim && u > 0.35) {            // βγαίνει από το νερό: όρθια
        p.swim = false; p.h = CFG.PLAYER.hitH; GameAudio.setUnder(false); GameAudio.sfx('splash');
        this.splash && this.particles.push({ x: p.x + p.w / 2, y: this.world.water.y, vx: 0, vy: -60, g: 300, t: 0, life: 0.4, s: 2, c: '#e6f6ff' });
      }
      const ty = s.deckY - (p.swim ? 0 : CFG.PLAYER.hitH - CFG.SWIM.h);
      p.x = s.x0 + (s.deckX - s.x0) * e;
      p.y = s.y0 + (s.deckY - CFG.PLAYER.hitH + 2 - s.y0) * e - Math.sin(Math.PI * u) * 40;
      p.facing = 1; p.vx = 0; p.vy = 0; p.onGround = u > 0.95;
    } else {                               // το καΐκι σαλπάρει προς τα δεξιά
      if (p.swim) { p.swim = false; p.h = CFG.PLAYER.hitH; }
      s.v = Math.min(80, s.v + 55 * dt);
      const d = s.v * dt;
      s.boat.x += d; p.x += d; p.y = s.deckY - CFG.PLAYER.hitH + 2; p.onGround = true; p.vx = 0; p.facing = 1;
      s.boat.sink = 2 + Math.round(Math.sin(s.t * 3) * 1.5);
      if (Math.random() < 0.6) this.particles.push({ x: s.boat.x - 58 + Math.random() * 6, y: this.world.water.y - 2 + Math.random() * 4, vx: -30 - Math.random() * 30, vy: -10 - Math.random() * 20, g: 60, t: 0, life: 0.7, s: 2, c: Math.random() < 0.5 ? '#ffffff' : '#bfe6fa' });
    }
    p.animT += dt;
    if (s.t > 2.4 && !s.faded) { s.faded = true; this.startFade(1, 1.0); }
    if (s.t > 3.6) {
      this.sail = null;
      this.state = 'done';
      this.hooks.onComplete && this.hooks.onComplete({ id: this.id, hearts: this.heartsGot, total: this.world.hearts0.length });
    }
  };

  // ------------------------------------ Μήνυμα σε μπουκάλι (σημείωμα) ------
  G.openNote = function (id) {
    const it = CFG.ITEMS[id];
    this.note = { id, t: 0, title: it.noteTitle || it.name, lines: it.note };
    this.state = 'note'; this.pendingJump = false;
    if (this.swords) this.swords.clear();
    if (window.Input) Input.clear();
    GameAudio.duck && GameAudio.duck(true);
  };
  G.closeNote = function () {
    if (!this.note || this.note.t < 0.9) return;
    const id = this.note.id; this.note = null;
    this.state = 'play'; this.inputLock = 0.3; this.pendingJump = false; this.invuln = Math.max(this.invuln, 1.2);
    if (window.Input) Input.clear();
    GameAudio.duck && GameAudio.duck(false);
    GameAudio.sfx('click');
    if (this.hooks.special) this.hooks.special(id, CFG.ITEMS[id]);
  };
  G.noteKey = function (e) {
    if (['Enter', 'Space', 'KeyW', 'ArrowUp', 'Escape', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); this.closeNote(); }
  };
  G.stepNote = function (dt) {
    this.note.t += dt;
    if (this.pendingJump) { this.pendingJump = false; this.closeNote(); }
  };
  G.drawNote = function (ctx) {
    const n = this.note, vw = this.viewW, vh = this.viewH, a = Math.min(1, n.t / 0.35);
    ctx.fillStyle = `rgba(6,18,40,${0.62 * a})`; ctx.fillRect(0, 0, vw, vh);
    const sc = vw < 420 ? 1 : 1.5, LH = Math.round(11 * sc), maxW = Math.min(vw - 40, 440);
    // αναδίπλωση γραμμών
    const words = [], out = [];
    for (const par of n.lines) { let line = ''; for (const wd of par.split(' ')) { const t = line ? line + ' ' + wd : wd; if (Font.width(t, sc) > maxW - 28 && line) { out.push(line); line = wd; } else line = t; } out.push(line); out.push(''); }
    out.pop();
    const bw = maxW, bh = 50 + out.length * LH + 26, bx = Math.round((vw - bw) / 2), by = Math.round((vh - bh) / 2 + (1 - a) * 20);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = '#f2e2b8'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#e4cc94'; for (let y = by + 6; y < by + bh - 4; y += 7) ctx.fillRect(bx + 8, y, bw - 16, 1);
    ctx.fillStyle = '#c9ad74'; ctx.fillRect(bx, by, bw, 3); ctx.fillRect(bx, by + bh - 3, bw, 3);
    const t = Font.sprite(n.title, '#6a2a14', null, sc);
    ctx.drawImage(t, Math.round(vw / 2 - t.width / 2), by + 14);
    out.forEach((ln, i) => { if (!ln) return; const s = Font.sprite(ln, '#2a1a0a', null, sc); ctx.drawImage(s, Math.round(vw / 2 - s.width / 2), by + 40 + i * LH); });
    if (n.t > 0.9 && Math.floor(n.t * 2) % 2 === 0) { const h = Font.sprite('ΑΛΜΑ Ή ΑΓΓΙΓΜΑ ΓΙΑ ΣΥΝΕΧΕΙΑ', '#8a6a3a', null, 1); ctx.drawImage(h, Math.round(vw / 2 - h.width / 2), by + bh - 16); }
    ctx.globalAlpha = 1;
  };

  // -------------------------------------------- Η Αγγελική κολυμπά ---------
  G.drawSwimmer = function (ctx, camX) {
    const p = this.p, S = Sprites.player;
    if (this.invuln > 0 && this.state === 'play' && Math.floor(this.invuln * 14) % 2 === 0) return;
    const moving = Math.abs(p.vx) > 25;
    const cx = Math.round(p.x + p.w / 2 - camX), cy = Math.round(p.y + p.h / 2 + this.yOff);
    let alpha = 1;
    if (this.state === 'win') alpha = U.clamp(1 - (this.stateT - 0.5) / 0.7, 0, 1);
    ctx.save(); ctx.globalAlpha = alpha;
    if (moving) {
      // κροέ: σχέδιο κολύμβησης με 4 καρέ, ελαφριά κλίση όταν ανεβαίνει/κατεβαίνει
      const sp = Math.hypot(p.vx, p.vy), img = Sprites.swim[Math.floor(p.animT * (5 + sp / 40)) % 4][p.facing >= 0 ? 'R' : 'L'];
      const tilt = U.clamp(p.vy / 300, -0.45, 0.45) * p.facing;
      ctx.translate(cx, cy); ctx.rotate(tilt);
      ctx.drawImage(img, -22, -12);
    } else {
      const img = S[Math.floor(this.time * 2.4) % 2 ? 'idle1' : 'idle0'][p.facing >= 0 ? 'R' : 'L'];
      ctx.drawImage(img, cx - 16, cy - img.height + 12 + Math.round(Math.sin(this.time * 3) * 1.5));
    }
    ctx.restore();
  };
})();
