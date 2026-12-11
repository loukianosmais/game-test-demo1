/* ==========================================================================
   swords.js — Ιπτάμενα katana (εμπόδιο του 1.2), στυλ "laser" του Jetpack Joyride.
   Κάθε σπαθί έχει: c = στήλη-σκανδάλη, y = ύψος σε γραμμές πλέγματος
   (6.65 = χαμηλά, 6.2 = στη μέση, 5.5 = ψηλά, με το έδαφος στη γραμμή 7).
   Όταν η Αγγελική περάσει τη στήλη c, εμφανίζεται στη δεξιά άκρη της οθόνης
   προειδοποίηση (!) στο ύψος του σπαθιού. Μετά από WARN δευτερόλεπτα το σπαθί
   πετάει ΟΡΙΖΟΝΤΙΑ προς τα αριστερά, χωρίς να ακολουθεί τον χαρακτήρα.
   Αν τη χτυπήσει, χάνει μία ζωή. Λεπτομέρειες ρύθμισης: levels/level1_2.js.
   ========================================================================== */
(function () {
  const T = CFG.TILE;
  const WARN = 1.0;
  // Είδη βλημάτων: katana (1.2) και exam = διαγώνισμα (2.1)
  const KINDS = {
    katana: { len: 54, hh: 3, speed: 330, lanes: { low: 6.65, mid: 6.22, high: 5.5 }, spr: () => Sprites.katanaSpr },
    exam: { len: 30, hh: 6, speed: 300, lanes: { low: 6.7, mid: 6.1, high: 5.5 }, spr: () => Sprites.examSpr },
    // καρχαρίας (2.2): τυχαία λωρίδα· aim = πιθανότητα να "σημαδέψει" τη λωρίδα της παίκτριας
    shark: { len: 60, hh: 7, speed: 345, aim: 0.55, lanes: { a: 4.05, b: 4.95, c: 5.85, d: 6.75, e: 7.65, f: 8.5 }, spr: () => Sprites.sharkSpr, bubbles: true }
  };   // χαμηλά (πήδα) / μέση (πήδα ή σκύψε) / ψηλά (στάσου όρθια)

  // Χάρτινη μπάλα: κυλά/αναπηδά στο πάτωμα προς τα αριστερά (παίζει μόνο στο 2.1)
  const BALL = { r: 9, speed: 185, period: 0.64, height: 66 };

  class Swords {
    // list: [{c, lanes:['low','mid','high'], jit}] — σε ΚΑΘΕ ξεκίνημα/respawn το ύψος
    // (και λίγο η θέση σκανδάλης) επιλέγονται ΤΥΧΑΙΑ, ώστε να μην είναι ποτέ ίδια η σειρά.
    constructor(list, rand, kind, balls) {
      this.K = KINDS[kind] || KINDS.katana;
      this.rand = rand || Math.random;
      this.list = (list || []).map(o => ({ c0: o.c, jit: o.jit === undefined ? 1 : o.jit, lanes: o.lanes || (o.y !== undefined ? [o.y] : Object.keys(this.K.lanes)), c: o.c, y: 0, st: 'idle', t: 0, x: 0, w: false }));
      this.balls = (balls || []).map(o => ({ c0: o.c, jit: o.jit === undefined ? 1 : o.jit, c: o.c, st: 'idle', t: 0, x: 0, ph: 0, w: false }));
      this.pad = 0;   // επιπλέον περιθώριο hitbox (μόνο για τον αυτόματο έλεγχο)
    }
    // fromX: από πού ξεκινά η παίκτρια. Σπαθιά πριν από αυτό το σημείο θεωρούνται "ξοδεμένα".
    reset(fromX) {
      for (const s of this.list) {
        const lane = s.lanes[Math.floor(this.rand() * s.lanes.length)];
        s.y = (typeof lane === 'number' ? lane : this.K.lanes[lane]) * T;
        s.c = s.c0 + (this.rand() * 2 - 1) * s.jit;
        s.st = s.c * T >= fromX ? 'idle' : 'done'; s.t = 0; s.w = false;
      }
      // ποτέ δύο κοντινοί στην ίδια λωρίδα
      for (let i = 1; i < this.list.length; i++) {
        const a = this.list[i - 1], b = this.list[i];
        if (Math.abs(a.c - b.c) < 4 && Math.abs(a.y - b.y) < 20) b.y = a.y > 6 * T ? a.y - 1.8 * T : a.y + 1.8 * T;
      }
      for (const b of this.balls) {
        b.c = b.c0 + (this.rand() * 2 - 1) * b.jit; b.ph = this.rand();
        b.st = b.c * T >= fromX ? 'idle' : 'done'; b.t = 0; b.w = false;
      }
    }
    ballY(b) {   // κέντρο της μπάλας: αναπηδά με σταθερό ρυθμό
      const u = (((b.t + b.ph * BALL.period) % BALL.period) + BALL.period) % BALL.period / BALL.period;
      return 7 * T - BALL.r - 4 * BALL.height * u * (1 - u);
    }
    clear() { for (const s of this.list.concat(this.balls)) if (s.st === 'warn' || s.st === 'fly') s.st = 'done'; }
    get any() { return this.list.concat(this.balls).some(s => s.st === 'warn' || s.st === 'fly'); }

    // Επιστρέφει true αν χτύπησε την παίκτρια
    update(dt, p, camX, vw, sfx, canHit) {
      let hit = false;
      const LEN = this.K.len, HH = this.K.hh, SPEED = this.K.speed;
      const px = p.x + p.w / 2;
      for (const s of this.list) {
        if (s.st === 'idle') {
          if (px >= s.c * T) {
            s.st = 'warn'; s.t = 0; if (sfx) sfx('blip');
            if (this.K.aim && this.rand() < this.K.aim) {      // σημαδεύει τη λωρίδα της παίκτριας (όχι αν ήδη πετά άλλος εκεί)
              const ly = Object.values(this.K.lanes).map(v => v * T), py = p.y + p.h / 2;
              let best = ly[0]; for (const v of ly) if (Math.abs(v - py) < Math.abs(best - py)) best = v;
              if (!this.list.some(o => o !== s && (o.st === 'warn' || o.st === 'fly') && Math.abs(o.y - best) < 20)) s.y = best;
            }
          }
        } else if (s.st === 'warn') {
          s.t += dt;
          if (s.t >= WARN) { s.st = 'fly'; s.x = camX + vw + 24; if (sfx) sfx('whoosh'); }
        } else if (s.st === 'fly') {
          s.x -= SPEED * dt;
          const pd = this.pad;
          if (canHit !== false && s.x + 2 - pd < p.x + p.w && s.x + LEN - 4 + pd > p.x && s.y - HH - pd < p.y + p.h && s.y + HH + pd > p.y) {
            s.st = 'done'; hit = true;
          } else {
            // ξυστά: ήχος σφυρίγματος μία φορά όταν περνά από την παίκτρια
            if (!s.w && s.x < p.x + p.w + 4 && s.x + LEN > p.x) {
              s.w = true;
              const gap = Math.max(0, p.y - (s.y + HH), (s.y - HH) - (p.y + p.h));
              if (gap <= 34 && sfx) sfx('whiz');
            }
            if (s.x < camX - LEN - 40) s.st = 'done';
          }
        }
      }
      // χάρτινες μπάλες
      for (const b of this.balls) {
        if (b.st === 'idle') {
          if (px >= b.c * T) { b.st = 'warn'; b.t = 0; if (sfx) sfx('blip'); }
        } else if (b.st === 'warn') {
          b.t += dt;
          if (b.t >= WARN) { b.st = 'fly'; b.t = 0; b.x = camX + vw + 24; if (sfx) sfx('whoosh'); }
        } else if (b.st === 'fly') {
          b.t += dt; b.x -= BALL.speed * dt;
          const by = this.ballY(b), R = BALL.r - 1 + this.pad;
          const nx = Math.max(p.x, Math.min(b.x, p.x + p.w)), ny = Math.max(p.y, Math.min(by, p.y + p.h));
          const d = Math.hypot(b.x - nx, by - ny);
          if (canHit !== false && d < R) { b.st = 'done'; hit = true; }
          else {
            if (!b.w && b.x < p.x + p.w + 4 && b.x > p.x - 4) { b.w = true; if (d <= BALL.r + 22 && sfx) sfx('whiz'); }
            if (b.x < camX - 40) b.st = 'done';
          }
        }
      }
      return hit;
    }

    snapshot() { return { s: this.list.map(s => [s.st, s.t, s.x, s.y]), b: this.balls.map(b => [b.st, b.t, b.x, b.ph]) }; }
    restore(a) {
      this.list.forEach((s, i) => { s.st = a.s[i][0]; s.t = a.s[i][1]; s.x = a.s[i][2]; s.y = a.s[i][3]; });
      this.balls.forEach((b, i) => { b.st = a.b[i][0]; b.t = a.b[i][1]; b.x = a.b[i][2]; b.ph = a.b[i][3]; });
    }

    // Στον κόσμο (μέσα στο zoom/κάμερα)
    draw(ctx, camX, yOff) {
      const spr = this.K.spr(), LEN = this.K.len;
      for (const s of this.list) {
        if (s.st !== 'fly') continue;
        const x = Math.round(s.x - camX), y = Math.round(s.y + yOff);
        if (this.K.bubbles) {                 // φυσαλίδες πίσω από τον καρχαρία
          for (let i = 0; i < 6; i++) { const bx = x + LEN + 4 + i * 11, by = y - 4 + ((i * 7 + Math.floor(s.x / 9)) % 9); ctx.fillStyle = i % 2 ? 'rgba(220,245,255,0.75)' : 'rgba(180,225,250,0.55)'; ctx.fillRect(bx, by, 2 + (i % 2), 2 + (i % 2)); }
          ctx.drawImage(spr.c, x, y - spr.ay); continue;
        }
        // ίχνος ταχύτητας
        for (let i = 0; i < 4; i++) {
          ctx.globalAlpha = 0.32 - i * 0.07;
          ctx.fillStyle = i < 2 ? '#ffffff' : '#ffc3d6';
          ctx.fillRect(x + LEN + 4 + i * 12, y - 2 + (i % 2), 9 - i, 1);
          ctx.fillRect(x + LEN + 10 + i * 12, y + 2 - (i % 2), 7 - i, 1);
        }
        ctx.globalAlpha = 1;
        ctx.drawImage(spr.c, x, y - spr.ay);
      }
    }

    drawBalls(ctx, camX, yOff, time) {
      const spr = Sprites.paperBallSpr;
      if (!spr) return;
      for (const b of this.balls) {
        if (b.st !== 'fly') continue;
        const x = Math.round(b.x - camX), y = Math.round(this.ballY(b) + yOff);
        // σκιά στο πάτωμα (μικραίνει όσο ανεβαίνει)
        const h = (7 * T - BALL.r - this.ballY(b)) / BALL.height, sw = Math.round(16 - h * 8);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - sw / 2, Math.round(7 * T + yOff) - 1, sw, 2);
        ctx.save(); ctx.translate(x, y); ctx.rotate(-b.t * 7); ctx.drawImage(spr.c, -spr.ax, -spr.ay); ctx.restore();
      }
    }

    // Στην οθόνη (HUD): προειδοποιήσεις στη δεξιά άκρη
    drawMarkers(ctx, yOff, vw, time) {
      const marks = this.list.map(s => ({ s, y: s.y })).concat(this.balls.map(b => ({ s: b, y: 7 * T - BALL.r - 4 })));
      for (const { s, y: yy } of marks) {
        if (s.st !== 'warn') continue;
        const left = WARN - s.t;
        const blink = Math.floor(s.t * (left < 0.4 ? 18 : 8)) % 2 === 0;
        const y = Math.round(yy + yOff);
        // αχνή γραμμή πορείας τις τελευταίες στιγμές
        if (left < 0.55) {
          ctx.fillStyle = 'rgba(255,60,100,0.35)';
          for (let x = vw - 30; x > vw - 190; x -= 8) ctx.fillRect(x, y, 4, 1);
        }
        if (!blink && left > 0.25) continue;
        const bx = vw - 16;
        ctx.fillStyle = '#2a0a18'; ctx.fillRect(bx - 11, y - 9, 22, 18);
        ctx.fillStyle = '#ff2f5f'; ctx.fillRect(bx - 9, y - 7, 18, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 1, y - 5, 3, 6); ctx.fillRect(bx - 1, y + 3, 3, 3);
        ctx.fillStyle = '#2a0a18';
        ctx.fillRect(bx - 17, y - 1, 6, 3); ctx.fillRect(bx - 15, y - 3, 2, 7);
        ctx.fillStyle = '#ff2f5f';
        ctx.fillRect(bx - 16, y, 5, 1); ctx.fillRect(bx - 14, y - 2, 1, 5);
      }
    }
  }
  window.Swords = Swords;
})();
