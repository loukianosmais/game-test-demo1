/* ==========================================================================
   secret.js — Το μυστικό δωμάτιο «???» (sidequest του 2.1)
   Ροή: πύλη (portal) ψηλά στο 2.1 -> ερώτηση ΝΑΙ/ΟΧΙ -> σκοτεινό δωμάτιο με
   spikes, laser και zappers (levels/level2_1s.js) -> η μορφή δίνει υπόδειξη
   -> επιστροφή στην πύλη (που μένει σφραγισμένη). Ο θάνατος μέσα στο δωμάτιο
   δεν κοστίζει ζωές. Κείμενα: CFG.PORTAL, CFG.FIGURE στο config.js.
   Προσθέτει μεθόδους στο Game.prototype (δες και τα σημεία στο game.js).
   ========================================================================== */
(function () {
  const T = CFG.TILE, G = Game.prototype;

  function frame(ctx, x, y, w, h, fill, edge, inner) {
    ctx.fillStyle = edge; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4);
    ctx.fillStyle = fill; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = inner; ctx.fillRect(x + 3, y + 3, w - 6, 1); ctx.fillRect(x + 3, y + h - 4, w - 6, 1);
    ctx.fillRect(x + 3, y + 3, 1, h - 6); ctx.fillRect(x + w - 4, y + 3, 1, h - 6);
  }
  function wrapText(text, maxCh) {
    const words = text.split(' '), lines = []; let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > maxCh) { if (cur) lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // ------------------------------------------------------ Πύλη / ερώτηση ----
  G.updatePortalArm = function () {
    // μετά το ΟΧΙ, η πύλη ξαναρωτάει μόνο αν απομακρυνθείς λίγο
    if (this.portalArmed || !this.world.portal) return;
    const pt = this.world.portal, p = this.p;
    if (Math.abs(p.x + p.w / 2 - pt.x) > 2.5 * T || Math.abs(p.y + p.h - pt.y) > 3 * T) this.portalArmed = true;
  };
  G.onPortal = function () {
    if (this.room || this.state !== 'play' || !this.portalArmed || this.save.found.clue_room) return;
    this.state = 'prompt'; this.stateT = 0;
    this.pr = { t: 0, sel: -1, btns: [] };
    this.p.vx = 0; this.pendingJump = false;
    if (window.Input) Input.clear();
    GameAudio.sfx('charge');
  };
  G.stepPrompt = function (dt) { if (this.pr) this.pr.t += dt; };
  G.closePrompt = function (yes) {
    this.pr = null;
    if (window.Input) Input.clear();
    this.pendingJump = false;
    if (yes) { this.beginXfade('enter'); return; }
    GameAudio.sfx('click');
    this.portalArmed = false;
    this.state = 'play'; this.stateT = 0; this.inputLock = 0.35;
  };
  G.promptKey = function (e) {
    const pr = this.pr; if (!pr || pr.t < 0.35) return;
    const c = e.code;
    if (c === 'Digit1' || c === 'Numpad1') { e.preventDefault(); this.closePrompt(true); return; }
    if (c === 'Digit2' || c === 'Numpad2') { e.preventDefault(); this.closePrompt(false); return; }
    if (c === 'ArrowLeft' || c === 'KeyA') { e.preventDefault(); pr.sel = 0; GameAudio.sfx('click'); return; }
    if (c === 'ArrowRight' || c === 'KeyD') { e.preventDefault(); pr.sel = 1; GameAudio.sfx('click'); return; }
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { e.preventDefault(); if (pr.sel >= 0) this.closePrompt(pr.sel === 0); }
  };
  G.promptPointer = function (x, y) {
    const pr = this.pr; if (!pr || pr.t < 0.35) return;
    for (const b of pr.btns) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) { pr.sel = b.i; this.closePrompt(b.i === 0); return; }
  };
  G.drawPrompt = function (ctx) {
    const pr = this.pr, TX = CFG.PORTAL; if (!pr) return;
    const vw = this.viewW, vh = this.viewH, a = Math.min(1, pr.t / 0.3);
    ctx.fillStyle = `rgba(4,2,12,${0.55 * a})`; ctx.fillRect(0, 0, vw, vh);
    ctx.globalAlpha = a;
    const bw = Math.min(vw - 16, 420), bx = Math.round((vw - bw) / 2), inner = bw - 24;
    const t1 = Math.max(8, Math.floor(inner / 12)), t2 = Math.max(10, Math.floor(inner / 9));
    const title = wrapText(TX.title, t1), cap = wrapText(TX.caption, t2), warn = wrapText(TX.warn, t2);
    const h = 18 + title.length * 18 + 8 + cap.length * 13 + 5 + warn.length * 13 + 14 + 32 + 14;
    const by = Math.max(10, Math.round((vh - h) / 2));
    frame(ctx, bx, by, bw, h, '#0d0716', '#c9f7a8', '#3f8f4a');
    let y = by + 16;
    for (const l of title) { const s = Font.sprite(l, '#e6ffd0', '#06240e', 2); ctx.drawImage(s, Math.round((vw - s.width) / 2), y); y += 18; }
    y += 8;
    for (const l of cap) { const s = Font.sprite(l, '#d8c8ff', '#140a28', 1.5); ctx.drawImage(s, Math.round((vw - s.width) / 2), y); y += 13; }
    y += 5;
    for (const l of warn) { const s = Font.sprite(l, '#ff8a8a', '#2a0808', 1.5); ctx.drawImage(s, Math.round((vw - s.width) / 2), y); y += 13; }
    y += 14;
    // κουμπιά ΝΑΙ / ΟΧΙ
    const bwid = Math.min(120, Math.floor((inner - 16) / 2)), bh = 32, gx = 16;
    const x0 = Math.round((vw - (bwid * 2 + gx)) / 2);
    pr.btns = [];
    [TX.yes, TX.no].forEach((label, i) => {
      const x = x0 + i * (bwid + gx);
      pr.btns.push({ i, x, y, w: bwid, h: bh });
      const sel = pr.sel === i;
      ctx.fillStyle = sel ? (i === 0 ? '#2a8f3a' : '#8f2a3a') : '#1c1030'; ctx.fillRect(x, y, bwid, bh);
      ctx.fillStyle = sel ? '#ffffff' : '#8a7ab0'; ctx.fillRect(x, y, bwid, 1); ctx.fillRect(x, y + bh - 1, bwid, 1); ctx.fillRect(x, y, 1, bh); ctx.fillRect(x + bwid - 1, y, 1, bh);
      const s = Font.sprite((i + 1) + '. ' + label, '#ffffff', '#140a28', 2);
      ctx.drawImage(s, x + Math.round((bwid - s.width) / 2), y + Math.round((bh - s.height) / 2));
    });
    ctx.globalAlpha = 1;
  };

  // ------------------------------------------- Μετάβαση μέσα / έξω ----------
  G.beginXfade = function (mode) {
    this.xf = { mode };
    this.state = 'xfade'; this.stateT = 0;
    this.p.vx = 0;
    this.startFade(1, 0.7);
    GameAudio.sfx(mode === 'enter' ? 'charge' : 'whoosh');
  };
  G.stepXfade = function () {
    if (!this.xf || this.fade < 1) return;
    const mode = this.xf.mode; this.xf = null;
    if (mode === 'enter') this.enterRoom(); else this.exitRoom();
    this.startFade(-1, 0.9);
  };
  G.enterRoom = function () {
    const def = Levels['2.1s'];
    this.mainSnap = {
      def: this.def, id: this.id, world: this.world, strips: this.strips, swords: this.swords, sen: this.sen, sk: this.sk,
      p: Object.assign({}, this.p), camX: this.camX, bounces: this.bounces
    };
    this.room = true; this.def = def; this.id = def.id;
    this.sk = def.sensei.key;
    this.save[this.sk] = { solved: false, wrong: [] };
    this.world = new World(def, { found: this.save.found, senseiSolved: false });
    this.prerenderTerrain();
    this.bd = Backdrop.build(def.theme, this.viewW, this.viewH);
    this.initSensei();
    this.swords = new Swords(undefined, null, undefined, undefined); this.swords.reset(0);
    this.p = this.world.newPlayer();
    this.particles = []; this.texts = [];
    this.invuln = 1.0; this.shake = 0; this.pendingJump = false;
    this.state = 'play'; this.stateT = 0; this.inputLock = 0.7; this.bannerT = -0.2;
    this.snapCamera();
    if (window.Input) Input.clear();
    GameAudio.playMusic(def.music);
  };
  // επαναφορά του 2.1 (με ή χωρίς την κατάσταση της παίκτριας)
  G.restoreMain = function () {
    const m = this.mainSnap; if (!m) return;
    this.def = m.def; this.id = m.id; this.world = m.world; this.strips = m.strips; this.swords = m.swords; this.sen = m.sen; this.sk = m.sk;
    this.room = false; this.mainSnap = null;
    this.bd = Backdrop.build(this.def.theme, this.viewW, this.viewH);
    this.ev.reset(); this.greetT = 0;
    GameAudio.playMusic(this.def.music);
    return m;
  };
  G.exitRoom = function () {
    const m = this.restoreMain(); if (!m) return;
    this.p = m.p; this.p.vx = this.p.vy = 0;
    this.bounces = 0; this.camSpeed = 0;
    if (this.swords) { this.swords.clear(); this.swords.reset(this.p.x + this.p.w / 2); }
    this.particles = []; this.texts = [];
    this.invuln = 1.5; this.inputLock = 0.6; this.pendingJump = false;
    this.state = 'play'; this.stateT = 0; this.portalArmed = false; this.bannerT = 99;
    this.snapCamera();
    if (window.Input) Input.clear();
    // η υπόδειξη μπαίνει στη Συλλογή
    if (this.hooks.special) this.hooks.special('clue_room', CFG.ITEMS.clue_room);
  };
  G.completeRoom = function () {
    this.save.found.clue_room = true;
    if (this.world) this.world.found.clue_room = true;
    if (this.hooks.save) this.hooks.save();
    this.beginXfade('exit');
  };

  // ------------------------------------------------------ Γραφικά ----------
  // Laser (με προειδοποίηση) και zappers. Ο χρόνος είναι ο world.time, ίδιος με της λογικής.
  G.drawHazards = function (ctx, camX) {
    const w = this.world, yOff = this.yOff, vw = this.viewW, t = w.time;
    if (!w.lasers.length && !w.zaps.length) return;
    for (const L of w.lasers) {
      const r = L.rect;
      if (r.x + r.w < camX - 20 || r.x > camX + vw + 20) continue;
      const st = w.laserState(L, t), x = Math.round(r.x - camX), y = Math.round(r.y + yOff);
      const pulse = 0.5 + 0.5 * Math.sin(t * 7);
      const lens = st === 2 ? '#ff3a5a' : st === 1 ? (pulse > 0.5 ? '#ff8a5a' : '#a83a3a') : '#4a1a2a';
      // εκπομπείς στα δύο άκρα
      const cap = (cx, cy) => {
        ctx.fillStyle = '#1a1226'; ctx.fillRect(cx - 7, cy - 5, 14, 10);
        ctx.fillStyle = '#4a3a6a'; ctx.fillRect(cx - 7, cy - 5, 14, 1); ctx.fillRect(cx - 7, cy - 5, 1, 10);
        ctx.fillStyle = '#0a0612'; ctx.fillRect(cx - 7, cy + 4, 14, 1); ctx.fillRect(cx + 6, cy - 5, 1, 10);
        ctx.fillStyle = lens; ctx.fillRect(cx - 3, cy - 2, 6, 4);
        if (st === 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 1, cy - 1, 2, 2); }
      };
      if (L.k === 'v') {
        const x0 = x + 3;
        if (st === 2) {
          ctx.fillStyle = 'rgba(255,40,90,0.18)'; ctx.fillRect(x0 - 5, y, 16, r.h);
          ctx.fillStyle = 'rgba(255,60,110,0.5)'; ctx.fillRect(x0 - 2, y, 10, r.h);
          ctx.fillStyle = '#ff5a80'; ctx.fillRect(x0 - 1, y, 8, r.h);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 1, y, 4, r.h);
        } else if (st === 1) {
          ctx.fillStyle = `rgba(255,90,120,${0.3 + 0.3 * pulse})`; ctx.fillRect(x0 + 2, y, 2, r.h);
        } else {
          ctx.fillStyle = 'rgba(255,90,120,0.12)'; for (let yy = 0; yy < r.h; yy += 8) ctx.fillRect(x0 + 2, y + yy, 2, 3);
        }
        cap(x + 3, y); cap(x + 3, y + r.h);
      } else {
        const y0 = y + 3;
        if (st === 2) {
          ctx.fillStyle = 'rgba(255,40,90,0.18)'; ctx.fillRect(x, y0 - 5, r.w, 16);
          ctx.fillStyle = 'rgba(255,60,110,0.5)'; ctx.fillRect(x, y0 - 2, r.w, 10);
          ctx.fillStyle = '#ff5a80'; ctx.fillRect(x, y0 - 1, r.w, 8);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y0 + 1, r.w, 4);
        } else if (st === 1) {
          ctx.fillStyle = `rgba(255,90,120,${0.3 + 0.3 * pulse})`; ctx.fillRect(x, y0 + 2, r.w, 2);
        } else {
          ctx.fillStyle = 'rgba(255,90,120,0.12)'; for (let xx = 0; xx < r.w; xx += 8) ctx.fillRect(x + xx, y0 + 2, 3, 2);
        }
        cap(x, y + 3); cap(x + r.w, y + 3);
      }
    }
    for (const Z of w.zaps) {
      const e = w.zapEnds(Z, t);
      const mx = Math.min(e.x0, e.x1), Mx = Math.max(e.x0, e.x1);
      if (Mx < camX - 20 || mx > camX + vw + 20) continue;
      const X0 = e.x0 - camX, Y0 = e.y0 + yOff, X1 = e.x1 - camX, Y1 = e.y1 + yOff;
      const len = Math.hypot(X1 - X0, Y1 - Y0), n = Math.max(3, Math.round(len / 5)), seed = Math.floor(t * 12);
      const nx = -(Y1 - Y0) / len, ny = (X1 - X0) / len;
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const f = i / n, amp = (i === 0 || i === n) ? 0 : 3.2;
        const o = (U.hash(i, seed, Z.cx * 7 + Z.cy * 3) - 0.5) * 2 * amp;
        pts.push([X0 + (X1 - X0) * f + nx * o, Y0 + (Y1 - Y0) * f + ny * o]);
      }
      const poly = (col, wd) => {
        ctx.fillStyle = col;
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[i + 1], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
          for (let k = 0; k <= steps; k++) {
            const f = k / steps; ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * f - wd / 2), Math.round(a[1] + (b[1] - a[1]) * f - wd / 2), wd, wd);
          }
        }
      };
      poly('rgba(90,200,255,0.25)', 6); poly('rgba(140,230,255,0.7)', 3); poly('#ffffff', 1);
      for (const [px, py] of [[X0, Y0], [X1, Y1]]) {
        ctx.fillStyle = '#1a1226'; ctx.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 8);
        ctx.fillStyle = '#4a3a6a'; ctx.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 1);
        ctx.fillStyle = '#9fe8ff'; ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
      }
    }
  };

  // Η πύλη: περιστρεφόμενη σπείρα + σωματίδια. Σφραγισμένη (γκρι) αφού ολοκληρωθεί το δωμάτιο.
  G.drawPortal = function (ctx, camX) {
    if (this.room && this.sen) {      // αχνή κόκκινη-μωβ αύρα πίσω από τη μορφή
      const sx = Math.round(this.sen.x - camX), sy = Math.round(this.sen.y - 34 + this.yOff), pul = 0.5 + 0.5 * Math.sin(this.time * 1.8);
      for (const [r, col] of [[44, 'rgba(120,30,160,0.07)'], [34, 'rgba(150,30,120,0.09)'], [24, 'rgba(190,30,60,0.10)']]) {
        ctx.fillStyle = col; const rr = Math.round(r * (0.94 + 0.08 * pul));
        for (let yy = -rr; yy <= rr; yy += 2) { const hw = Math.floor(Math.sqrt(rr * rr - yy * yy) * 0.75); ctx.fillRect(sx - hw, sy + yy, hw * 2, 2); }
      }
    }
    const pt = this.world.portal; if (!pt) return;
    const x = pt.x - camX; if (x < -60 || x > this.viewW + 60) return;
    const dead = !!this.save.found.clue_room, t = this.time, yOff = this.yOff;
    const spr = dead ? Sprites.portalDead : Sprites.portalFrames[Math.floor(t * 9) % 8];
    const cx = Math.round(x), by = Math.round(pt.y + yOff);
    if (!dead) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      for (const [r, a] of [[40, 0.05], [32, 0.07], [24, 0.09]]) {
        ctx.fillStyle = `rgba(110,255,120,${a + 0.03 * pulse})`;
        for (let yy = -r; yy <= r; yy++) { const hw = Math.floor(Math.sqrt(r * r - yy * yy) * 0.8); ctx.fillRect(cx - hw, by - 31 + yy, hw * 2, 1); }
      }
    }
    ctx.drawImage(spr.c, cx - spr.ax, by - spr.ay);
    if (!dead) {
      for (let i = 0; i < 7; i++) {
        const ph = (t * 0.6 + i / 7) % 1, a = ph * 6.283 * 2 + i, rr = 26 * (1 - ph * 0.15);
        ctx.fillStyle = `rgba(190,255,160,${1 - ph})`;
        ctx.fillRect(Math.round(cx + Math.cos(a) * 19 * (0.6 + 0.4 * ph)), Math.round(by - 31 + Math.sin(a) * rr * 1.1 - ph * 10), 2, 2);
      }
    }
  };
})();
