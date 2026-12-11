/* ==========================================================================
   sensei.js — Το event του Master Sensei (1.2): ζουμ κάμερας, παράθυρο
   διαλόγου με πορτρέτα, γράψιμο γράμμα-γράμμα, ερώτηση με 4 επιλογές,
   (ή, για τον γρίφο του επιτηρητή, ελεύθερη πληκτρολόγηση απάντησης: TX.free),
   σωστή απάντηση (ο sensei παραμερίζει) ή λάθος (κύμα ενέργειας και η
   Αγγελική εκτοξεύεται πίσω στην αρχή του 1.2, χωρίς να χάσει ζωή).
   Κείμενα/ερώτηση/σωστή απάντηση: CFG.SENSEI στο config.js.
   ========================================================================== */
(function () {
  const T = CFG.TILE;

  // Χωρίζει κείμενο σε γραμμές (επιστρέφει ευρετήρια στο αρχικό κείμενο)
  function wrap(text, maxCh) {
    const lines = []; let s = 0;
    while (s < text.length) {
      while (text[s] === ' ') s++;
      let e = Math.min(text.length, s + maxCh);
      if (e < text.length) { const sp = text.lastIndexOf(' ', e); if (sp > s) e = sp; }
      lines.push({ s, e });
      s = e;
    }
    return lines;
  }
  function frame(ctx, x, y, w, h, fill, edge) {
    ctx.fillStyle = edge; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4);
    ctx.fillStyle = fill; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#b2294f'; ctx.fillRect(x + 3, y + 3, w - 6, 1); ctx.fillRect(x + 3, y + h - 4, w - 6, 1);
    ctx.fillRect(x + 3, y + 3, 1, h - 6); ctx.fillRect(x + w - 4, y + 3, 1, h - 6);
  }

  // --- Κανονικοποίηση απάντησης (ελεύθερο κείμενο) ---
  const LAT = { q: 'ς', w: 'σ', e: 'ε', r: 'ρ', t: 'τ', y: 'υ', u: 'θ', i: 'ι', o: 'ο', p: 'π', a: 'α', s: 'σ', d: 'δ', f: 'φ', g: 'γ', h: 'η', j: 'ξ', k: 'κ', l: 'λ', z: 'ζ', x: 'χ', c: 'ψ', v: 'ω', b: 'β', n: 'ν', m: 'μ' };
  const ARTICLES = ['ο', 'η', 'το', 'οι', 'τα', 'την', 'τον', 'της', 'του'];
  function normAnswer(t) {
    let toks = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ')
      .replace(/[^a-zα-ω\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
    // αν γράφτηκε με λατινικό πληκτρολόγιο, αντιστοίχιση γράμμα-γράμμα στα ελληνικά
    toks = toks.map(k => /^[a-z]+$/.test(k) ? k.split('').map(c => (LAT[c] || c).replace(/ς/g, 'σ')).join('') : k);
    if (toks.length > 1 && ARTICLES.includes(toks[0])) toks.shift();
    return toks.join(' ');
  }

  class SenseiEvent {
    constructor(game) { this.g = game; this.reset(); }

    reset() {
      this.phase = null; this.t = 0; this.zoom = 0; this.zoomTarget = 0;
      this.page = null; this.queue = []; this.after = null; this.btns = []; this.sel = -1; this.order = [0, 1, 2, 3];
      this.fling = null; this.ring = null; this.trail = []; this.aura = 0; this.launched = false; this.chosen = -1;
      this._blipAt = 0; this.hit = false;
      this.finishRoom = false; this.typed = ''; this.fieldRect = null; this.submitBtn = null; this._focused = false;
      this.hideInput();
    }
    get active() { return this.phase !== null; }
    get free() { return !!this.TX.free; }
    // Κείμενα του τρέχοντος ημιεπιπέδου (CFG.SENSEI για 1.2, CFG.PROCTOR για 2.1)
    get TX() { const d = this.g.def; return CFG[(d && d.sensei && d.sensei.cfg) || 'SENSEI']; }

    // ------------------------------------------------------- Έναρξη ---------
    start() {
      const g = this.g;
      g.state = 'event';
      g.p.vx = 0;
      this.reset();
      this.phase = 'zoomin'; this.zoomTarget = 1;
      if (this.TX.talk) {   // μορφή που απλώς μιλάει (χωρίς ερώτηση): στο τέλος ολοκληρώνεται το δωμάτιο
        this.queue = this.TX.lines.map(t => ({ who: 's', text: t, pm: 'neutral', wm: 'idle' }));
        this.after = this.endTalk; this.sel = -1;
        GameAudio.sfx('staff');
        return;
      }
      this.queue = this.TX.intro.map(t => ({ who: 's', text: t, pm: 'neutral', wm: 'idle' }));
      // μετά από 2 λάθη στον γρίφο, ο επιτηρητής δίνει υπόδειξη
      if (this.TX.free && this.TX.hint && (g.save[g.sk].wrong || []).length >= 2) this.queue.push({ who: 's', text: this.TX.hint, pm: 'smile', wm: 'idle' });
      this.queue.push({ who: 's', text: this.TX.question, pm: 'neutral', wm: 'idle', ask: true });
      this.after = null;
      this.sel = -1;   // καμία επιλογή μέχρι να πατήσει ο παίκτης (ώστε να μη φαίνεται η σωστή)
      // τυχαία σειρά απαντήσεων σε κάθε συνάντηση
      const o = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      this.order = o;
      GameAudio.sfx('staff');
      GameAudio.playMusic('tense');
    }

    next() {
      const pg = this.queue.shift();
      if (!pg) { const f = this.after; this.after = null; this.page = null; if (f) f.call(this); return; }
      this.page = { ...pg, shown: 0 };
      this.g.sen.mood = pg.wm || 'idle';
      this.phase = pg.ask ? 'ask' : 'say';
    }

    choose(slot) {
      const g = this.g, s = g.save[g.sk];
      const i = this.order[slot];
      if (s.wrong.includes(i)) { GameAudio.sfx('click'); return; }
      this.chosen = i;
      this.resolve(i === this.TX.correct, this.TX.answers[i], i);
    }
    // Ελεύθερη απάντηση (γρίφος)
    submitText() {
      if (!this.askReady() || !this.free) return;
      const txt = this.typed.trim();
      if (!txt) { GameAudio.sfx('click'); return; }
      const n = normAnswer(txt);
      this.resolve(this.TX.accept.map(normAnswer).includes(n), txt, 'x');
    }
    resolve(ok, label, rec) {
      const g = this.g, s = g.save[g.sk];
      this.hideInput();
      this.queue = (ok ? this.TX.right : this.TX.wrong).map(t => ({ who: 's', text: t, pm: ok ? 'smile' : 'angry', wm: ok ? 'happy' : 'angry' }));
      this.after = ok ? this.startAside : this.startWave;
      this.page = { who: 'a', text: this.TX.heroSays.replace('{ans}', label), pm: 'smile', wm: g.sen.mood, shown: 0 };
      this.phase = 'say';
      if (ok) GameAudio.sfx('correct');
      else { s.wrong.push(rec); g.hooks.save && g.hooks.save(); GameAudio.sfx('wrong'); }
    }

    // ---- Πεδίο πληκτρολόγησης: πραγματικό <input> (διαφανές) πάνω από τον καμβά,
    // ώστε να ανοίγει το πληκτρολόγιο του κινητού. Το κείμενο ζωγραφίζεται στον καμβά.
    ensureInput() {
      if (this.inp) return this.inp;
      const el = document.createElement('input');
      el.type = 'text'; el.id = 'riddle-input'; el.maxLength = 20;
      el.setAttribute('autocomplete', 'off'); el.setAttribute('autocorrect', 'off'); el.setAttribute('autocapitalize', 'off');
      el.setAttribute('spellcheck', 'false'); el.setAttribute('enterkeyhint', 'done'); el.setAttribute('lang', 'el');
      el.setAttribute('aria-label', 'Η απάντησή σου');
      Object.assign(el.style, {
        position: 'fixed', zIndex: '60', display: 'none', margin: '0', padding: '0 6px', border: '0', outline: 'none',
        background: 'transparent', color: 'transparent', caretColor: 'transparent', fontSize: '16px',
        webkitUserSelect: 'text', userSelect: 'text', touchAction: 'manipulation', borderRadius: '0'
      });
      if (!document.getElementById('riddle-style')) {
        const st = document.createElement('style'); st.id = 'riddle-style';
        st.textContent = '#riddle-input::selection{background:transparent;color:transparent}';
        document.head.appendChild(st);
      }
      el.addEventListener('input', () => {
        const v = el.value.replace(/[^A-Za-z\u0370-\u03ff\u1f00-\u1fff\s]/g, '');
        if (v !== el.value) el.value = v;
        if (v.length > this.typed.length) GameAudio.sfx('blip');
        this.typed = v;
      });
      el.addEventListener('keydown', e => {
        e.stopPropagation();                       // να μη φτάνουν τα πλήκτρα στα χειριστήρια / παύση
        if (e.key === 'Enter') { e.preventDefault(); this.submitText(); }
      });
      el.addEventListener('keyup', e => e.stopPropagation());
      document.body.appendChild(el);
      this.inp = el;
      return el;
    }
    hideInput() {
      const el = this.inp; if (!el) return;
      el.style.display = 'none'; el.value = ''; this.typed = '';
      if (document.activeElement === el) el.blur();
    }
    placeInput(fx, fy, fw, fh, maxLen) {
      const g = this.g, el = this.ensureInput(), r = g.cv.getBoundingClientRect();
      const kx = r.width / g.viewW, ky = r.height / g.viewH;
      const st = el.style, set = (k, v) => { if (st[k] !== v) st[k] = v; };
      set('display', 'block');
      set('left', (r.left + fx * kx) + 'px'); set('top', (r.top + fy * ky) + 'px');
      set('width', (fw * kx) + 'px'); set('height', (fh * ky) + 'px');
      el.maxLength = maxLen;
      if (!this._focused) { this._focused = true; try { el.focus({ preventScroll: true }); } catch (_) {} }
    }

    endTalk() { this.phase = 'zoomout'; this.zoomTarget = 0; this.finishRoom = true; }
    // --------------------------------------------- Σωστή: παραμερίζει -------
    startAside() {
      const g = this.g, w = g.world, sn = w.sensei0;
      w.senseiOpen = true; g.save[g.sk].solved = true; g.hooks.save && g.hooks.save();
      this.phase = 'aside'; this.t = 0;
      this.from = { x: g.sen.x, y: g.sen.y };
      GameAudio.sfx('whoosh');
      GameAudio.playMusic(g.def.music);
      g.burst(g.sen.x, g.sen.y - 30, 18, ['#ffe27a', '#ffffff', '#ff8fb6', '#ffd0e2']);
      this.to = { x: sn.ax, y: sn.ay };
      if (this.TX.carry) {          // το δελφίνι την παίρνει στην πλάτη του και την πάει μπροστά
        this.phase = 'carry'; this.t = 0;
        this.pfrom = { x: g.p.x, y: g.p.y };
        g.p.vx = g.p.vy = 0;
      }
    }

    // ---------------------------------- Λάθος: κύμα ενέργειας και εκτόξευση --
    startWave() {
      const g = this.g;
      this.phase = 'wave'; this.t = 0; this.launched = false;
      g.shake = 1.0;
      GameAudio.sfx('staff');
      GameAudio.sfx('charge');
      this.blasted = false;
    }
    launch() {
      const g = this.g, p = g.p, sp = this.TX.toCheckpoint ? g.world.spawn : g.world.startSpawn();
      this.launched = true;
      this.fling = { t: 0, dur: 1.55, x0: p.x, y0: p.y, x1: sp.x, y1: sp.y };
      this.phase = 'fling'; this.zoomTarget = 0;
      g.camSpeed = 14;
      GameAudio.sfx('fling');
    }

    finish(bounce) {
      const g = this.g;
      this.phase = null; this.zoomTarget = 0; this.zoom = 0; this.page = null;
      g.state = 'play'; g.inputLock = 0.35; g.pendingJump = false; g.camSpeed = 0;
      g.sen.mood = 'idle';
      if (window.Input) Input.clear();
      if (this.finishRoom) { this.finishRoom = false; g.completeRoom(); return; }
      GameAudio.playMusic(g.def.music);
      if (bounce) { g.bounces = 2; if (g.swords) { g.swords.clear(); g.swords.reset(this.TX.toCheckpoint ? g.p.x + g.p.w / 2 : 0); } }
    }

    // ------------------------------------------------------- Ενημέρωση ------
    update(dt) {
      const g = this.g;
      this.t += dt;
      // ζουμ
      const dz = this.zoomTarget - this.zoom;
      this.zoom += Math.sign(dz) * Math.min(Math.abs(dz), dt * 2.2);
      // γράψιμο
      const pg = this.page;
      if ((this.phase === 'say' || this.phase === 'ask') && pg && pg.shown < pg.text.length) {
        const before = Math.floor(pg.shown);
        pg.shown = Math.min(pg.text.length, pg.shown + dt * 38);
        const now = Math.floor(pg.shown);
        if (now !== before && now % 2 === 0 && pg.text[now - 1] !== ' ') GameAudio.sfx(pg.who === 's' ? 'blipLow' : 'blip');
      }
      switch (this.phase) {
        case 'zoomin': if (this.zoom >= 0.999) this.next(); break;
        case 'aside': {
          const u = Math.min(1, this.t / 1.0), e = u * u * (3 - 2 * u);
          g.sen.x = this.from.x + (this.to.x - this.from.x) * e;
          g.sen.y = this.from.y + (this.to.y - this.from.y) * e - Math.sin(Math.PI * u) * 46;
          if (u >= 1) { this.phase = 'zoomout'; this.zoomTarget = 0; g.sen.y = this.to.y; GameAudio.sfx('checkpoint'); }
          break;
        }
        case 'carry': {
          const u = Math.min(1, this.t / 2.4), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          if (u < 0.12) {           // πρώτα πηγαίνει από κάτω της
            const k = u / 0.12;
            g.sen.x = this.from.x + (this.pfrom.x + g.p.w / 2 - this.from.x) * k; g.sen.y = this.from.y + (this.pfrom.y + 45 - this.from.y) * k;
          } else {
            const k = (e - 0.03) / 0.97, x0 = this.pfrom.x + g.p.w / 2;
            g.sen.x = x0 + (this.to.x - x0) * k;
            g.sen.y = (this.pfrom.y + 45) + (this.to.y - this.pfrom.y - 45) * k - Math.sin(Math.PI * k) * 26;
            g.p.x = g.sen.x - g.p.w / 2 + 2; g.p.y = g.sen.y - 45; g.p.facing = 1; g.p.vx = 60;
            if (Math.random() < 0.5) g.particles.push({ x: g.sen.x - 30, y: g.sen.y - 22 + Math.random() * 10, vx: -40, vy: -20, g: -30, t: 0, life: 0.6, s: 2, c: '#e6f6ff' });
          }
          if (u >= 1) { g.p.vx = 0; this.phase = 'zoomout'; this.zoomTarget = 0; GameAudio.sfx('checkpoint'); }
          break;
        }
        case 'zoomout': if (this.zoom <= 0.001) this.finish(false); break;
        case 'wave': {
          this.aura = Math.min(1, this.t / 0.5);
          if (this.t > 0.3 && !this.blasted) { this.blasted = true; GameAudio.sfx('blast'); }
          if (this.t > 0.3) { const r = (this.t - 0.3) * 420; this.ring = { r }; if (!this.hit && r > Math.abs((g.p.x + g.p.w / 2) - g.sen.x) - 8) { this.hit = true; g.p.vx = 0; GameAudio.sfx('impact'); GameAudio.sfx('hurt'); } }
          if (this.t >= 0.95) this.launch();
          break;
        }
        case 'fling': {
          const f = this.fling; f.t += dt;
          const u = Math.min(1, f.t / f.dur), e = u * u * (3 - 2 * u);
          const dist = Math.abs(f.x1 - f.x0);
          const arc = Math.min(210, 70 + dist * 0.04);
          g.p.x = f.x0 + (f.x1 - f.x0) * e;
          g.p.y = f.y0 + (f.y1 - f.y0) * e - Math.sin(Math.PI * u) * arc;
          this.spin = f.t * 14;
          if (Math.floor(f.t * 30) !== Math.floor((f.t - dt) * 30)) this.trail.push({ x: g.p.x + g.p.w / 2, y: g.p.y + g.p.h / 2, t: 0 });
          if (u >= 1) { g.p.x = f.x1; g.p.y = f.y1 - 90; g.p.vx = g.p.vy = 0; g.p.onGround = false; g.snapCamera(); this.finish(true); }
          break;
        }
      }
      for (const q of this.trail) q.t += dt;
      this.trail = this.trail.filter(q => q.t < 0.8);
      if (this.phase !== 'wave') this.aura = Math.max(0, this.aura - dt * 3);
    }

    // ------------------------------------------------------- Είσοδος --------
    press() {
      const pg = this.page;
      if (this.phase === 'say') { if (pg.shown < pg.text.length) pg.shown = pg.text.length; else this.next(); }
      else if (this.phase === 'ask' && pg.shown < pg.text.length) pg.shown = pg.text.length;
    }
    askReady() { return this.phase === 'ask' && this.page && this.page.shown >= this.page.text.length; }
    key(e) {
      if (!this.active) return;
      const c = e.code;
      const dig = /^(Digit|Numpad)([1-4])$/.exec(c);
      if (this.askReady() && this.free) { if (c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); this.submitText(); } return; }
      if (this.askReady()) {
        if (dig) { e.preventDefault(); this.sel = +dig[2] - 1; this.choose(this.sel); return; }
        const nav = ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(c);
        if (nav && this.sel < 0) { this.sel = 0; return; }          // το πρώτο πάτημα απλά ξεκινά την επιλογή από την 1η θέση
        if (c === 'Enter' || c === 'Space') { e.preventDefault(); if (this.sel >= 0) this.choose(this.sel); return; }
        if (c === 'ArrowLeft' || c === 'KeyA') { this.sel = (this.sel + 3) % 4; }
        else if (c === 'ArrowRight' || c === 'KeyD') { this.sel = (this.sel + 1) % 4; }
        else if (c === 'ArrowUp' || c === 'KeyW') { this.sel = (this.sel + 2) % 4; }
        else if (c === 'ArrowDown' || c === 'KeyS') { this.sel = (this.sel + 2) % 4; }
        return;
      }
      if (c === 'Enter' || c === 'Space' || c === 'KeyZ' || c === 'ArrowRight') { e.preventDefault(); this.press(); }
    }
    pointer(x, y) {
      if (!this.active) return;
      if (this.askReady() && this.free) {
        const b = this.submitBtn;
        if (b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) { this.submitText(); return; }
        const el = this.inp; if (el) { try { el.focus({ preventScroll: true }); } catch (_) {} }
        return;
      }
      if (this.askReady()) {
        for (const b of this.btns) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) { this.sel = b.i; this.choose(b.i); return; }
        return;
      }
      this.press();
    }

    // -------------------------------------------- Ζωγραφική (κόσμος) -------
    drawWorld(ctx, camX, yOff) {
      const g = this.g;
      if (!g.sen) return;
      const sx = Math.round(g.sen.x - camX), sy = Math.round(g.sen.y - 34 + yOff);
      // αύρα
      if (this.aura > 0.01) {
        const pulse = 0.5 + 0.5 * Math.sin(g.time * 14);
        const rings = [[46, '#ff2f6f', 0.16], [36, '#ff4f82', 0.22], [26, '#ff8fb6', 0.3], [16, '#ffd0e2', 0.38]];
        for (const [r0, col, a] of rings) {
          const r = Math.round(r0 * (0.9 + 0.2 * pulse) * this.aura);
          ctx.fillStyle = col; ctx.globalAlpha = a * this.aura;
          for (let yy = -r; yy <= r; yy += 2) { const hw = Math.floor(Math.sqrt(r * r - yy * yy)); ctx.fillRect(sx - hw, sy + yy, hw * 2, 2); }
        }
        ctx.globalAlpha = 1;
      }
      // κύμα ενέργειας
      if (this.ring && this.phase === 'wave') {
        const R = Math.round(this.ring.r), th = 8, a = Math.max(0, 1 - R / 360);
        for (const [dr, col] of [[0, '#ff2f6f'], [3, '#ff8fb6'], [5, '#ffffff']]) {
          const ro = R - dr, ri = Math.max(0, R - dr - (th - dr * 0.8));
          ctx.globalAlpha = a; ctx.fillStyle = col;
          for (let yy = -ro; yy <= ro; yy += 2) {
            const ho = Math.floor(Math.sqrt(ro * ro - yy * yy));
            const hi = Math.abs(yy) < ri ? Math.floor(Math.sqrt(ri * ri - yy * yy)) : 0;
            if (hi > 0) { ctx.fillRect(sx - ho, sy + yy, ho - hi, 2); ctx.fillRect(sx + hi, sy + yy, ho - hi, 2); }
            else ctx.fillRect(sx - ho, sy + yy, ho * 2, 2);
          }
        }
        ctx.globalAlpha = 1;
      }
      // ίχνος από καρδούλες
      const hs = Sprites.heart;
      for (const q of this.trail) {
        ctx.globalAlpha = Math.max(0, 1 - q.t / 0.8);
        const s = Math.max(6, Math.round(14 - q.t * 10));
        ctx.drawImage(hs.c, Math.round(q.x - camX - s / 2), Math.round(q.y + yOff - s / 2), s, s);
      }
      ctx.globalAlpha = 1;
    }

    // Η παίκτρια ως περιστρεφόμενο αστέρι κατά την εκτόξευση
    drawFlingStar(ctx, camX, yOff) {
      const p = this.g.p, st = Sprites.starSpr;
      const x = Math.round(p.x + p.w / 2 - camX), y = Math.round(p.y + p.h / 2 + yOff);
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.spin || 0); ctx.scale(2, 2);
      ctx.drawImage(st.c, -st.ax, -st.ay);
      ctx.restore();
    }

    // ---------------------------------------- Ζωγραφική (διάλογος, οθόνη) ---
    draw(ctx) {
      if (this.phase !== 'say' && this.phase !== 'ask') { this.btns = []; this.submitBtn = null; this.hideInput(); return; }
      const g = this.g, vw = g.viewW, pg = this.page, TS = 1.5, LH = 15;
      const bw = Math.min(vw - 12, 392), bx = Math.round((vw - bw) / 2), by = 38;
      const tx = bx + 66, tw = bw - 66 - 10, maxCh = Math.max(8, Math.floor((tw + TS) / (6 * TS)));
      const lines = wrap(pg.text, maxCh);
      const rh = Math.max(64, 26 + lines.length * LH + 4);
      const free = this.free;
      const bh = rh + (this.phase === 'ask' ? (free ? 36 : 52) : 0);
      frame(ctx, bx, by, bw, bh, '#1a0a1c', '#ffffff');
      // πορτρέτο
      const who = pg.who === 's' ? 'sensei' : 'angeliki', pkey = this.TX.portrait || 'sensei';
      const talking = pg.shown < pg.text.length && Math.floor(g.time * 9) % 2 === 0;
      let img;
      if (who === 'sensei') {
        const P = Sprites.portraits[pkey];
        img = pg.pm === 'angry' ? (talking ? P.angryTalk : P.angry) : pg.pm === 'smile' ? (talking ? P.smileTalk : P.smile) : (talking ? P.talk : P.neutral);
      } else {
        const P = Sprites.portraits.angeliki; img = talking ? P.talk : P.smile;
      }
      ctx.fillStyle = who === 'sensei' ? '#3a1230' : '#2a1a40'; ctx.fillRect(bx + 8, by + 8, 52, 52);
      ctx.fillStyle = '#ff80b8'; ctx.fillRect(bx + 7, by + 7, 54, 1); ctx.fillRect(bx + 7, by + 60, 54, 1); ctx.fillRect(bx + 7, by + 7, 1, 54); ctx.fillRect(bx + 60, by + 7, 1, 54);
      ctx.drawImage(img, bx + 10, by + 10, 48, 48);
      // όνομα + κείμενο
      Font.draw(ctx, who === 'sensei' ? this.TX.name : this.TX.hero, tx, by + 8, '#ffd0e2', '#3b0a24', TS);
      lines.forEach((ln, i) => {
        const end = Math.min(ln.e, Math.floor(pg.shown));
        if (end > ln.s) Font.draw(ctx, pg.text.slice(ln.s, end), tx, by + 26 + i * LH, '#ffffff', '#2a0a1c', TS);
      });
      // βέλος συνέχειας
      const done = pg.shown >= pg.text.length;
      if (done && this.phase === 'say' && Math.floor(g.time * 3) % 2 === 0) {
        ctx.fillStyle = '#ff80b8'; const ax = bx + bw - 16, ay = by + rh - 12;
        ctx.fillRect(ax, ay, 7, 1); ctx.fillRect(ax + 1, ay + 1, 5, 1); ctx.fillRect(ax + 2, ay + 2, 3, 1); ctx.fillRect(ax + 3, ay + 3, 1, 1);
      }
      this.btns = []; this.submitBtn = null;
      if (!(this.phase === 'ask' && done)) { this.hideInput(); return; }
      // ---- ελεύθερη απάντηση (γρίφος) ----
      if (free) {
        const fh = 26, fy = by + rh + 2, bwS = 92, gap = 6;
        const fx = bx + 8, fw = bw - 16 - bwS - gap;
        const maxLen = Math.max(4, Math.min(20, Math.floor((fw - 18) / (6 * TS))));
        this.placeInput(fx, fy, fw, fh, maxLen);
        const el = this.inp, focused = document.activeElement === el;
        ctx.fillStyle = '#3a1230'; ctx.fillRect(fx, fy, fw, fh);
        ctx.fillStyle = focused ? '#ff80b8' : '#ffffff';
        ctx.fillRect(fx, fy, fw, 1); ctx.fillRect(fx, fy + fh - 1, fw, 1); ctx.fillRect(fx, fy, 1, fh); ctx.fillRect(fx + fw - 1, fy, 1, fh);
        const txt = this.typed;
        if (txt) {
          const sp = Font.sprite(txt, '#ffffff', '#2a0a1c', TS);
          ctx.drawImage(sp, fx + 7, fy + Math.round((fh - sp.height) / 2));
          if (focused && Math.floor(g.time * 2.5) % 2 === 0) { ctx.fillStyle = '#ff80b8'; ctx.fillRect(fx + 7 + Math.ceil(Font.width(txt, TS)) + 3, fy + 5, 2, fh - 10); }
        } else {
          const ph = Font.sprite(focused ? 'ΓΡΑΨΕ ΕΔΩ ΤΗΝ ΑΠΑΝΤΗΣΗ' : 'ΠΑΤΑ ΕΔΩ ΚΑΙ ΓΡΑΨΕ', '#b58aa8', null, 1);
          ctx.drawImage(ph, fx + 7, fy + Math.round((fh - ph.height) / 2));
          if (focused && Math.floor(g.time * 2.5) % 2 === 0) { ctx.fillStyle = '#ff80b8'; ctx.fillRect(fx + 5, fy + 5, 2, fh - 10); }
        }
        const sx = fx + fw + gap, ready = txt.trim().length > 0;
        this.submitBtn = { x: sx, y: fy, w: bwS, h: fh };
        ctx.fillStyle = ready ? '#c2185b' : '#2a1a2c'; ctx.fillRect(sx, fy, bwS, fh);
        ctx.fillStyle = ready ? '#ffffff' : '#5a3a58'; ctx.fillRect(sx, fy, bwS, 1); ctx.fillRect(sx, fy + fh - 1, bwS, 1); ctx.fillRect(sx, fy, 1, fh); ctx.fillRect(sx + bwS - 1, fy, 1, fh);
        const bs = Font.sprite('ΑΠΑΝΤΗΣΗ', ready ? '#ffffff' : '#7a5a78', ready ? '#2a0a1c' : null, 1);
        ctx.drawImage(bs, sx + Math.round((bwS - bs.width) / 2), fy + Math.round((fh - bs.height) / 2));
        return;
      }
      this.hideInput();
      // ---- επιλογές 2x2 ----
      const gap = 6, bwid = Math.floor((bw - 16 - gap) / 2), bhh = 22;
      const wrong = g.save[g.sk].wrong;
      for (let i = 0; i < 4; i++) {
        const x = bx + 8 + (i % 2) * (bwid + gap), y = by + rh + 2 + Math.floor(i / 2) * (bhh + 4);
        this.btns.push({ i, x, y, w: bwid, h: bhh });
        const idx = this.order[i];
        const crossed = wrong.includes(idx), selected = this.sel === i && !crossed;
        ctx.fillStyle = crossed ? '#2a1a2c' : selected ? '#c2185b' : '#3a1230';
        ctx.fillRect(x, y, bwid, bhh);
        ctx.fillStyle = crossed ? '#5a3a58' : '#ffffff'; ctx.fillRect(x, y, bwid, 1); ctx.fillRect(x, y + bhh - 1, bwid, 1); ctx.fillRect(x, y, 1, bhh); ctx.fillRect(x + bwid - 1, y, 1, bhh);
        const label = (i + 1) + '. ' + this.TX.answers[idx];
        const sp = Font.sprite(label, crossed ? '#7a5a78' : '#ffffff', crossed ? null : '#2a0a1c', TS);
        const lx = x + Math.round((bwid - sp.width) / 2), ly = y + Math.round((bhh - sp.height) / 2);
        ctx.drawImage(sp, lx, ly);
        if (crossed) { ctx.fillStyle = '#ff4f82'; ctx.fillRect(lx - 3, ly + 5, sp.width + 6, 2); }
      }
    }
  }

  window.SenseiEvent = SenseiEvent;
})();
