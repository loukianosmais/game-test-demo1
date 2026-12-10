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
  const WARN = 1.0, SPEED = 330, LEN = 54;
  const LANES = { low: 6.65, mid: 6.22, high: 5.5 };   // χαμηλά (πήδα) / μέση (πήδα ή σκύψε) / ψηλά (στάσου όρθια)

  class Swords {
    // list: [{c, lanes:['low','mid','high'], jit}] — σε ΚΑΘΕ ξεκίνημα/respawn το ύψος
    // (και λίγο η θέση σκανδάλης) επιλέγονται ΤΥΧΑΙΑ, ώστε να μην είναι ποτέ ίδια η σειρά.
    constructor(list, rand) {
      this.rand = rand || Math.random;
      this.list = (list || []).map(o => ({ c0: o.c, jit: o.jit === undefined ? 1 : o.jit, lanes: o.lanes || (o.y !== undefined ? [o.y] : ['low', 'mid', 'high']), c: o.c, y: 0, st: 'idle', t: 0, x: 0, w: false }));
      this.pad = 0;   // επιπλέον περιθώριο hitbox (μόνο για τον αυτόματο έλεγχο)
    }
    // fromX: από πού ξεκινά η παίκτρια. Σπαθιά πριν από αυτό το σημείο θεωρούνται "ξοδεμένα".
    reset(fromX) {
      for (const s of this.list) {
        const lane = s.lanes[Math.floor(this.rand() * s.lanes.length)];
        s.y = (typeof lane === 'number' ? lane : LANES[lane]) * T;
        s.c = s.c0 + (this.rand() * 2 - 1) * s.jit;
        s.st = s.c * T >= fromX ? 'idle' : 'done'; s.t = 0; s.w = false;
      }
    }
    clear() { for (const s of this.list) if (s.st === 'warn' || s.st === 'fly') s.st = 'done'; }
    get any() { return this.list.some(s => s.st === 'warn' || s.st === 'fly'); }

    // Επιστρέφει true αν χτύπησε την παίκτρια
    update(dt, p, camX, vw, sfx, canHit) {
      let hit = false;
      const px = p.x + p.w / 2;
      for (const s of this.list) {
        if (s.st === 'idle') {
          if (px >= s.c * T) { s.st = 'warn'; s.t = 0; if (sfx) sfx('blip'); }
        } else if (s.st === 'warn') {
          s.t += dt;
          if (s.t >= WARN) { s.st = 'fly'; s.x = camX + vw + 24; if (sfx) sfx('whoosh'); }
        } else if (s.st === 'fly') {
          s.x -= SPEED * dt;
          const pd = this.pad;
          if (canHit !== false && s.x + 2 - pd < p.x + p.w && s.x + LEN - 4 + pd > p.x && s.y - 3 - pd < p.y + p.h && s.y + 3 + pd > p.y) {
            s.st = 'done'; hit = true;
          } else {
            // ξυστά: ήχος σφυρίγματος μία φορά όταν περνά από την παίκτρια
            if (!s.w && s.x < p.x + p.w + 4 && s.x + LEN > p.x) {
              s.w = true;
              const gap = Math.max(0, p.y - (s.y + 3), (s.y - 3) - (p.y + p.h));
              if (gap <= 34 && sfx) sfx('whiz');
            }
            if (s.x < camX - LEN - 40) s.st = 'done';
          }
        }
      }
      return hit;
    }

    snapshot() { return this.list.map(s => [s.st, s.t, s.x]); }
    restore(a) { this.list.forEach((s, i) => { s.st = a[i][0]; s.t = a[i][1]; s.x = a[i][2]; }); }

    // Στον κόσμο (μέσα στο zoom/κάμερα)
    draw(ctx, camX, yOff) {
      const spr = Sprites.katanaSpr;
      for (const s of this.list) {
        if (s.st !== 'fly') continue;
        const x = Math.round(s.x - camX), y = Math.round(s.y + yOff);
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

    // Στην οθόνη (HUD): προειδοποιήσεις στη δεξιά άκρη
    drawMarkers(ctx, yOff, vw, time) {
      for (const s of this.list) {
        if (s.st !== 'warn') continue;
        const left = WARN - s.t;
        const blink = Math.floor(s.t * (left < 0.4 ? 18 : 8)) % 2 === 0;
        const y = Math.round(s.y + yOff);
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
