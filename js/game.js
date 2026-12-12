/* ==========================================================================
   game.js — Η μηχανή: κύκλος παιχνιδιού, κάμερα, ζωές, checkpoints,
   ζωγραφική, HUD. Δεν περιέχει δεδομένα χαρτών (αυτά είναι στο levels/).
   ========================================================================== */
(function () {
  const T = CFG.TILE;
  const STEP = 1 / 120;
  const NO_TINT = { lamp: 1, sign: 1, gate: 1 };

  // εικονίδιο αστεριού για το HUD (special item)
  const STAR = [
    '...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'
  ];

  class Game {
    constructor(canvas, hooks) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.hooks = hooks || {};
      this.viewW = 640; this.viewH = 360; this.yOff = 40;
      this.time = 0; this.acc = 0;
      this.paused = true; this.running = false;
      this.state = 'idle'; this.stateT = 0;
      this.particles = []; this.texts = [];
      this.camX = 0; this.shake = 0; this.fade = 0; this.fadeDir = 0;
      this.pendingJump = false; this.inputLock = 0; this.invuln = 0;
      this.lives = CFG.LIVES; this.lifeShake = 0; this.heartsGot = 0;
      this.save = null;
      this.debug = false; this.god = false;
      this.fps = 60; this._fpsAcc = 0; this._fpsN = 0;
      this.tintCache = {};
      this.ev = new SenseiEvent(this);
      this.sen = null; this.camSpeed = 0; this.bounces = 0; this.greetT = 0; this.greetArm = true;
      this.crossImg = null; this.crossT = 0;
      window.addEventListener('keydown', e => { if (this.ev.active) this.ev.key(e); else if (this.state === 'prompt' && this.promptKey) this.promptKey(e); else if (this.state === 'note') this.noteKey(e); });
      this.room = false; this.mainSnap = null; this.pr = null; this.portalArmed = true; this.xf = null;
    }
    // Πάτημα/άγγιγμα πάνω στον καμβά (συντεταγμένες λογικών pixels)
    pointer(x, y) { if (this.ev.active) this.ev.pointer(x, y); else if (this.state === 'prompt' && this.promptPointer) this.promptPointer(x, y); else if (this.state === 'note') this.closeNote(); }

    // ----------------------------------------------------------- Οθόνη -----
    setView(w, h) {
      this.viewW = w; this.viewH = h;
      this.yOff = h - CFG.LEVEL_ROWS * T;
      this.cv.width = w; this.cv.height = h;
      this.ctx.imageSmoothingEnabled = false;
      if (this.def) this.bd = Backdrop.build(this.def.theme, w, h);
      this.snapCamera();
    }

    // ------------------------------------------------------ Φόρτωση χάρτη ---
    loadHalf(id, save, opts) {
      const def = Levels[id];
      if (!def) throw new Error('Δεν υπάρχει ημιεπίπεδο ' + id);
      this.room = false; this.mainSnap = null; this.pr = null; this.xf = null; this.portalArmed = true;
      if (opts && opts.cross && this.world) {   // cross-fade από το προηγούμενο επίπεδο
        const c = U.canvas(this.cv.width, this.cv.height);
        c.getContext('2d').drawImage(this.cv, 0, 0);
        this.crossImg = c; this.crossT = 0;
      }
      this.save = save || this.save || { found: {} };
      this.sk = (def.sensei && def.sensei.key) || 'sensei';
      if (!this.save[this.sk]) this.save[this.sk] = { solved: false, wrong: [] };
      this.def = def; this.id = id;
      this.world = new World(def, { found: this.save.found, senseiSolved: this.save[this.sk].solved });
      this.prerenderTerrain();
      this.bd = Backdrop.build(def.theme, this.viewW, this.viewH);
      this.restart(true);
      this.cats = def.cats ? new Cats(this.world, def.cats) : null;
      if (opts && opts.cross) { this.fade = 0; this.fadeDir = 0; }
    }

    restart(first) {
      if (this.room && this.mainSnap) this.restoreMain();
      this.pr = null; this.xf = null; this.portalArmed = true;
      this.sail = null; { const kb = this.world.decor.find(d => d.t === 'kaiki'); if (kb) { kb.x = this.world.exit.x; kb.sink = 2; } }
      this.sea = null; this._seaGrad = null; if (GameAudio.setUnder) GameAudio.setUnder(false);
      const w = this.world;
      w.reset();
      this.initSensei();
      this.swords = new Swords(this.def.swords, null, this.def.projectile, this.def.balls); this.swords.reset(0);
      this.lives = CFG.LIVES; this.lifeBank = 0;
      this.heartsGot = 0;
      this.p = w.newPlayer();
      if (this.def.cats) this.cats = new Cats(w, this.def.cats);
      this.particles = []; this.texts = [];
      this.state = 'play'; this.stateT = 0;
      this.invuln = 0; this.shake = 0; this.lifeShake = 0;
      this.inputLock = first ? 1.3 : 0.5;
      this.bannerT = first ? -0.9 : 0;
      this.pendingJump = false;
      this.snapCamera();
      this.startFade(-1, first ? 1.2 : 0.7);
      this.hooks.hideMessage && this.hooks.hideMessage();
      if (window.Input) Input.clear();
    }

    initSensei() {
      const w = this.world, sn = w.sensei0;
      this.ev.reset(); this.bounces = 0; this.camSpeed = 0; this.greetT = 0;
      if (!sn) { this.sen = null; return; }
      const solved = !!(this.save[this.sk] && this.save[this.sk].solved);
      w.senseiOpen = solved;
      this.sen = solved ? { x: sn.ax, y: sn.ay, mood: 'happy' } : { x: sn.x, y: sn.y, mood: 'idle' };
      this.greetArm = true;
    }

    snapCamera() {
      if (!this.p) return;
      this.camX = this.targetCam();
    }
    targetCam() {
      const p = this.p, W = this.world.W * T;
      let t = p.x + p.w / 2 - this.viewW * 0.4 + p.facing * 14;
      return U.clamp(t, 0, Math.max(0, W - this.viewW));
    }

    startFade(dir, dur) { this.fadeDir = dir; this.fadeDur = dur; if (dir < 0) this.fade = 1; else this.fade = 0; }

    // --------------------------------------------- Προ-ζωγραφική εδάφους ---
    prerenderTerrain() {
      const w = this.world, SW = 16, rows = w.H + 3;
      this.strips = [];
      for (let s = 0; s * SW < w.W; s++) {
        const c = U.canvas(SW * T, rows * T);
        const x = c.getContext('2d');
        for (let tx = s * SW; tx < Math.min(w.W, (s + 1) * SW); tx++) {
          for (let ty = 0; ty < rows; ty++) {
            if (!w.renderSolid(tx, ty)) continue;
            const nb = { u: w.renderSolid(tx, ty - 1), d: w.renderSolid(tx, ty + 1), l: w.renderSolid(tx - 1, ty), r: w.renderSolid(tx + 1, ty) };
            let depth = 0;
            for (let k = ty - 1; k >= 0 && w.renderSolid(tx, k) && depth < 3; k--) depth++;
            if (this.def.terrain === 'cyc') {
              const ch = w.grid[Math.min(ty, w.H - 1)][tx];
              x.drawImage(Sprites.terrainCyc(tx, ty, nb, depth, ch, ch === 'm' ? 'pier' : this.cycStyle(tx)), (tx - s * SW) * T, ty * T);
              continue;
            }
            x.drawImage((this.def.terrain === 'wood' ? Sprites.terrainTileWood : this.def.terrain === 'school' ? Sprites.terrainTileSchool : this.def.terrain === 'void' ? Sprites.terrainTileVoid : Sprites.terrainTile)(tx, ty, nb, depth), (tx - s * SW) * T, ty * T);
          }
        }
        this.strips.push({ x: s * SW * T, c });
      }
      // λάμψη φανοστατών (σταδιακές "ζώνες", χωρίς θόλωμα)
      if (!Game.glow) {
        const g = U.canvas(130, 130), gx = g.getContext('2d');
        [[58, 'rgba(255,120,175,0.035)'], [44, 'rgba(255,120,175,0.05)'], [31, 'rgba(255,140,185,0.065)'], [18, 'rgba(255,190,215,0.09)']].forEach(([r, col]) => {
          gx.fillStyle = col;
          for (let yy = -r; yy <= r; yy++) { const hw = Math.floor(Math.sqrt(r * r - yy * yy)); gx.fillRect(65 - hw, 65 + yy, hw * 2, 1); }
        });
        Game.glow = g;
      }
    }

    cycStyle(tx) {
      for (const z of (this.def.zones || [])) if (tx >= z.c0 && tx <= z.c1) return z.style;
      return 'pave';
    }

    decorSprite(d) {
      const spr = Sprites.decor(d.t, d.seed, d.opt);
      const tint = Backdrop.THEMES[this.def.theme].decorTint;
      if (NO_TINT[d.t] || !tint) return spr;
      const key = d.t + '|' + d.seed + '|' + JSON.stringify(d.opt || {});
      return this.tintCache[key] || (this.tintCache[key] = Backdrop.tintSprite(spr, tint));
    }

    // ---------------------------------------------------------- Κύκλος -----
    update(dt) {
      this.fps = U.lerp(this.fps, 1 / Math.max(dt, 0.0001), 0.05);
      dt = Math.min(dt, 0.05);
      if (window.Input && Input.consumeJump()) this.pendingJump = true;
      if (this.paused) return;
      this.time += dt;
      this.acc += dt;
      while (this.acc >= STEP) { this.simStep(STEP); this.acc -= STEP; }
      // κάμερα (ανά frame)
      if (this.state !== 'dying' && this.state !== 'gameover') {
        const t = this.targetCam();
        this.camX += (t - this.camX) * Math.min(1, dt * (this.camSpeed || 6.5));
      }
      // fade
      if (this.fadeDir !== 0) {
        this.fade += this.fadeDir * dt / (this.fadeDur || 0.6);
        if (this.fade <= 0) { this.fade = 0; this.fadeDir = 0; }
        if (this.fade >= 1) { this.fade = 1; this.fadeDir = 0; }
      }
      // σωματίδια
      for (const q of this.particles) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; }
      this.particles = this.particles.filter(q => q.t < q.life);
      for (const q of this.texts) { q.t += dt; q.y -= 22 * dt; }
      this.texts = this.texts.filter(q => q.t < q.life);
      if (this.shake > 0) this.shake -= dt;
      if (this.lifeGain > 0) this.lifeGain = Math.max(0, this.lifeGain - dt);
      if (this.lifeShake > 0) this.lifeShake -= dt;
      this.bannerT += dt;
      this.updateGreet(dt);
      if (this.crossImg) { this.crossT += dt; if (this.crossT >= 1.6) this.crossImg = null; }
    }

    simStep(dt) {
      if (this.invuln > 0) this.invuln -= dt;
      if (this.inputLock > 0) this.inputLock -= dt;
      this.stateT += dt;
      switch (this.state) {
        case 'play': this.stepPlay(dt); break;
        case 'dying': this.stepDying(dt); break;
        case 'gameover': this.stepGameOver(dt); break;
        case 'win': this.stepWin(dt); break;
        case 'event': this.ev.update(dt); break;
        case 'prompt': this.stepPrompt(dt); break;
        case 'note': this.stepNote(dt); break;
        case 'xfade': this.stepXfade(dt); break;
      }
    }

    stepPlay(dt) {
      const locked = this.inputLock > 0;
      const inp = locked
        ? { left: false, right: false, jumpHeld: false, jumpPressed: false, down: false }
        : { left: Input.left, right: Input.right, jumpHeld: Input.jumpHeld, jumpPressed: this.pendingJump, down: Input.down };
      this.pendingJump = false;
      const p = this.p, ev = this.world.step(p, inp, dt);
      // σκόνη όταν τρέχεις
      if (p.onGround && Math.abs(p.vx) > 90 && Math.random() < 0.18) this.dust(p.x + p.w / 2 - p.facing * 6, p.y + p.h, 1);
      for (const e of ev) {
        const type = typeof e === 'string' ? e : e.type;
        switch (type) {
          case 'splash': this.splash(); break;
          case 'jump': GameAudio.sfx('jump'); this.dust(p.x + p.w / 2, p.y + p.h, 3); break;
          case 'land':
            GameAudio.sfx(this.bounces === 2 ? 'crash' : 'land'); this.dust(p.x + p.w / 2, p.y + p.h, this.bounces === 2 ? 10 : 4);
            if (this.bounces > 0) { p.vy = this.bounces === 2 ? -260 : -140; p.onGround = false; this.bounces--; }
            break;
          case 'sensei': if (this.state === 'play' && this.sen && !this.world.senseiOpen) { this.swords.clear(); if (p.crouch) { p.y -= CFG.PLAYER.hitH - p.h; p.h = CFG.PLAYER.hitH; p.crouch = false; } this.ev.fx = (p.x + p.w / 2 + this.sen.x) / 2; this.ev.start(); } break;
          case 'hurt:spike': if (this.invuln <= 0 && !this.god) this.hurt('spike'); break;
          case 'hurt:fall': if (!this.god) this.hurt('fall'); else this.respawnSoft(); break;
          case 'heart': this.collectHeart(e.ref); break;
          case 'special': this.collectSpecial(e.ref); break;
          case 'checkpoint':
            GameAudio.sfx('checkpoint');
            this.addText('ΣΗΜΕΙΟ ΕΛΕΓΧΟΥ', e.ref.x, e.ref.y - 64, '#ffffff', '#6a1f45');
            this.burst(e.ref.x, e.ref.y - 40, 10, ['#ffffff', '#ff8fb6', '#ffd0e2']);
            break;
          case 'exit': if (this.state === 'play' && !this.room) this.startWin(); break;
          case 'portal': if (this.state === 'play') this.onPortal(); break;
        }
        if (this.state !== 'play') break;
      }
      if (this.def.portal) this.updatePortalArm();
      if (this.cats) this.cats.update(dt, p);
      if (this.world.water) this.updateSea(dt);
      // ιπτάμενα katana
      if (this.state === 'play' && this.swords && this.swords.update(dt, p, this.camX, this.viewW, n => GameAudio.sfx(n), this.invuln <= 0 && !this.god)) this.hurt('sword');
    }

    // -------------------------------------------------- Απώλεια ζωής -------
    hurt(cause) {
      const p = this.p;
      if (!this.room) this.lives--;     // στο μυστικό δωμάτιο ο θάνατος δεν κοστίζει ζωή
      this.lifeShake = this.room ? 0 : 0.7;
      this.state = 'dying'; this.stateT = 0; this.cause = cause;
      GameAudio.sfx(this.lives > 0 ? 'hurt' : 'die');
      this.shake = cause !== 'fall' ? 0.3 : 0;
      this.burst(p.x + p.w / 2, p.y + p.h / 2, 12, ['#ff6fa4', '#ffffff', '#ffc3de']);
      if (cause !== 'fall') { p.vy = -360; p.vx = -p.facing * 50; }
      else { p.vx = 0; }
      p.onGround = false;
    }
    stepDying(dt) {
      const p = this.p, P = CFG.PLAYER;
      p.vy = Math.min(P.maxFall, p.vy + P.gravity * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
      const wait = (this.lives > 0 || this.room) ? 1.0 : 1.3;
      if (this.stateT > wait) {
        if (this.lives > 0 || this.room) this.respawn();
        else {
          this.state = 'gameover'; this.stateT = 0;
          this.hooks.showMessage && this.hooks.showMessage(CFG.TEXT.allLivesLost);
        }
      }
    }
    stepGameOver(dt) {
      if (this.stateT > 0.9 && this.fadeDir === 0 && this.fade === 0) this.startFade(1, 0.8);
      if (this.stateT > 2.0) this.restart(false);
    }
    respawn() {
      this.p = this.world.newPlayer();
      if (this.swords) { this.swords.clear(); this.swords.reset(this.p.x + this.p.w / 2); }
      this.invuln = 1.8; this.inputLock = 0.3;
      this.state = 'play'; this.stateT = 0;
      this.snapCamera();
      this.startFade(-1, 0.35);
      Input.clear();
    }
    respawnSoft() { this.p = this.world.newPlayer(); this.snapCamera(); }

    // ------------------------------------------------ Συλλογές -------------
    collectHeart(h) {
      this.heartsGot++;
      GameAudio.sfx('heart');
      this.burst(h.x, h.y, 7, ['#ff4f82', '#ffffff', '#ffb7cd']);
      this.addText('+1', h.x, h.y - 10, '#ffffff', '#c2185b');
      // κάθε 10 καρδιές = 1 ζωή (μετράνε μόνο όταν λείπει ζωή, ποτέ πάνω από το μέγιστο)
      if (this.lives < CFG.LIVES && !this.room) {
        this.lifeBank = (this.lifeBank || 0) + 1;
        if (this.lifeBank >= CFG.HEARTS_PER_LIFE) {
          this.lifeBank = 0; this.lives++; this.lifeGain = 1.2;
          GameAudio.sfx('checkpoint');
          this.addText('+1 ΖΩΗ', this.p.x + this.p.w / 2, this.p.y - 18, '#ffffff', '#c2185b');
          this.burst(this.p.x + this.p.w / 2, this.p.y + 10, 16, ['#ff4f82', '#ffffff', '#ffe27a']);
        }
      }
    }
    collectSpecial(s) {
      GameAudio.sfx('special');
      this.save.found[s.id] = true;
      this.world.found[s.id] = true;
      this.burst(s.x, s.y, 22, ['#ffe27a', '#ffffff', '#ffb347', '#ff8fb6']);
      if (this.hooks.special && !CFG.ITEMS[s.id].note) this.hooks.special(s.id, CFG.ITEMS[s.id]);
      if (this.hooks.save) this.hooks.save();
      if (CFG.ITEMS[s.id].note) this.openNote(s.id);
    }

    // ------------------------------------------------ Τέλος ημιεπιπέδου ----
    startWin() {
      this.state = 'win'; this.stateT = 0;
      GameAudio.sfx('complete');
      this.p.vx = 0;
      this.sail = this.def.exitGate === 'kaiki' && this.startSail ? this.startSail() : null;
    }
    stepWin(dt) {
      if (this.sail) return this.stepSail(dt);
      const p = this.p, ex = this.world.exit;
      const dx = ex.x - (p.x + p.w / 2);
      const inp = { left: dx < -3, right: dx > 3, jumpHeld: false, jumpPressed: false };
      // περπατά αργά στο κέντρο της πύλης
      const keep = CFG.PLAYER.speed; CFG.PLAYER.speed = 62;
      this.world.step(p, inp, dt);
      CFG.PLAYER.speed = keep;
      const cross = this.hooks.hasNext && this.hooks.hasNext(this.id);
      if (!cross && this.stateT > 0.9 && this.fadeDir === 0 && this.fade === 0) this.startFade(1, 0.9);
      if (this.stateT > 2.1) {
        this.state = 'done';
        this.hooks.onComplete && this.hooks.onComplete({ id: this.id, hearts: this.heartsGot, total: this.world.hearts0.length });
      }
    }

    // ------------------------------------------------ Εφέ ------------------
    dust(x, y, n) {
      for (let i = 0; i < n; i++) this.particles.push({
        x: x + (Math.random() - 0.5) * 8, y: y - 1, vx: (Math.random() - 0.5) * 50, vy: -10 - Math.random() * 30,
        g: 30, t: 0, life: 0.3 + Math.random() * 0.2, s: 2, c: '#cdb48a'
      });
    }
    burst(x, y, n, cols) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, sp = 40 + Math.random() * 90;
        this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, g: 220, t: 0, life: 0.5 + Math.random() * 0.4, s: Math.random() < 0.4 ? 3 : 2, c: cols[i % cols.length] });
      }
    }
    addText(s, x, y, col, outline) { this.texts.push({ s, x, y, t: 0, life: 1.1, col, outline }); }

    // ------------------------------------------------------ Ζωγραφική -----
    render() {
      const ctx = this.ctx, w = this.world;
      if (!w) return;
      const vw = this.viewW, vh = this.viewH, yOff = this.yOff;
      const night = this.def.theme === 'night';
      let camX = Math.round(this.camX);
      let shx = 0, shy = 0;
      if (this.shake > 0) { shx = Math.round((Math.random() - 0.5) * 5); shy = Math.round((Math.random() - 0.5) * 5); }
      ctx.save();
      ctx.translate(shx, shy);
      // ζουμ κάμερας (event του sensei): ακέραιο μέγεθος στο τέλος ώστε να μένουν καθαρά τα pixels
      const zk = this.ev.zoom;
      if (zk > 0.001 && this.sen) {
        const e = zk * zk * (3 - 2 * zk), z = 1 + e;
        const fx = this.ev.fx - camX, fy = this.sen.y - 30 + yOff;
        const ayT = Math.max(vh * 0.7, vh - 384);
        ctx.translate(fx, fy + (ayT - fy) * e); ctx.scale(z, z); ctx.translate(-fx, -fy);
      }
      Backdrop.draw(ctx, this.bd, camX, this.time);
      if (w.water) this.drawSeaBack(ctx, camX);

      const view0 = camX - 140, view1 = camX + vw + 140;
      // διακοσμητικά πίσω από το έδαφος
      for (const d of w.decor) {
        if (d.x < view0 || d.x > view1) continue;
        const spr = this.decorSprite(d);
        ctx.drawImage(spr.c, Math.round(d.x - camX - spr.ax), Math.round(d.y + (d.sink || 0) - spr.ay + yOff));
      }
      // λάμψη φανοστατών (μόνο νύχτα)
      if (night) for (const d of w.decor) {
        if (d.t !== 'lamp' || d.x < view0 || d.x > view1) continue;
        const spr = Sprites.decor('lamp', d.seed);
        ctx.drawImage(Game.glow, Math.round(d.x - camX - 65), Math.round(d.y - spr.ay + 15 + yOff - 65 + (d.sink || 0)));
      }
      // έδαφος
      for (const s of this.strips) {
        if (s.x + s.c.width < camX || s.x > camX + vw) continue;
        ctx.drawImage(s.c, Math.round(s.x - camX), yOff);
      }
      if (this.def.terrain === 'void' && yOff > 0) { ctx.fillStyle = '#0c0716'; ctx.fillRect(0, 0, vw, yOff + 1); }
      // πυγολαμπίδες (νύχτα)
      if (night) this.drawFireflies(ctx, camX);

      // spikes / μπολ ράμεν
      const sp = Sprites.spikeTile, rm = Sprites.ramenTile;
      for (const k of w.spikes) {
        const x = k.c * T;
        if (x < camX - 40 || x > camX + vw + 40) continue;
        if (k.kind === 'ramen') {
          ctx.drawImage(rm.c, Math.round(x - camX), Math.round(k.r * T + yOff + 1));
          this.drawSteam(ctx, k, camX);
        } else if (k.kind === 'pencil') ctx.drawImage(Sprites.pencilSpr.c, Math.round(x - camX), Math.round(k.r * T + yOff + 1));
        else if (k.kind === 'urchin') ctx.drawImage(Sprites.urchinSpr.c, Math.round(x - camX), Math.round(k.r * T + yOff + 10));
        else if (k.kind === 'cactus') ctx.drawImage(Sprites.cactusSpr.c, Math.round(x - camX), Math.round(k.r * T + yOff));
        else if (k.kind === 'spikeD') ctx.drawImage(Sprites.spikeDownSpr.c, Math.round(x - camX), Math.round(k.r * T + yOff - 1));
        else ctx.drawImage(sp.c, Math.round(x - camX), Math.round(k.r * T + yOff + 1));
      }
      if (this.cats) this.cats.draw(ctx, camX, yOff, this.time);
      if (w.water) this.drawSea(ctx, camX);
      if (this.drawHazards) this.drawHazards(ctx, camX);
      // κινούμενες πλατφόρμες
      for (const pl of w.platforms) {
        const spr = (this.def.decorSet === 'school' ? Sprites.carts : Sprites.boats)[pl.tiles];
        if (!spr || pl.x + pl.w < camX - 20 || pl.x > camX + vw + 20) continue;
        ctx.drawImage(spr.c, Math.round(pl.x - camX), Math.round(pl.y + yOff - 1));
      }
      // checkpoints
      const fr = Math.floor(this.time * 3) % 2;
      for (const cp of w.checkpoints) {
        const spr = (cp.active ? Sprites.flagOn : Sprites.flagOff)[fr];
        ctx.drawImage(spr.c, Math.round(cp.x - camX - spr.ax), Math.round(cp.y - spr.ay + yOff));
      }
      if (this.drawPortal) this.drawPortal(ctx, camX);
      // sensei
      if (this.sen) this.drawSensei(ctx, camX);
      // καρδιές
      const hs = Sprites.heart;
      for (const h of w.hearts) {
        if (h.got || h.x < camX - 30 || h.x > camX + vw + 30) continue;
        const bob = Math.round(Math.sin(this.time * 3.2 + h.id * 0.7) * 2.2);
        ctx.drawImage(hs.c, Math.round(h.x - camX - hs.ax), Math.round(h.y - hs.ay + bob + yOff));
      }
      // special items
      for (const s of w.specials) {
        if (s.got || s.x < camX - 60 || s.x > camX + vw + 60) continue;
        this.drawSpecial(ctx, s, camX);
      }
      this.drawPanels(ctx, camX);
      // εφέ event (αύρα, κύμα, ίχνος)
      this.ev.drawWorld(ctx, camX, yOff);
      if (this.swords) { this.swords.draw(ctx, camX, yOff); this.swords.drawBalls(ctx, camX, yOff, this.time); }
      // παίκτρια
      if (this.ev.phase === 'fling') this.ev.drawFlingStar(ctx, camX, yOff);
      else this.drawPlayer(ctx, camX);
      // σωματίδια / κείμενα
      for (const q of this.particles) {
        const a = 1 - q.t / q.life;
        ctx.globalAlpha = a > 0.35 ? 1 : a / 0.35;
        ctx.fillStyle = q.c;
        ctx.fillRect(Math.round(q.x - camX), Math.round(q.y + yOff), q.s, q.s);
      }
      ctx.globalAlpha = 1;
      for (const q of this.texts) {
        ctx.globalAlpha = Math.min(1, (q.life - q.t) / 0.4);
        const spr = Font.sprite(q.s, q.col, q.outline, 1);
        ctx.drawImage(spr, Math.round(q.x - camX - spr.width / 2), Math.round(q.y + yOff));
      }
      ctx.globalAlpha = 1;
      if (this.sen && this.greetT > 0) this.drawGreeting(ctx, camX);
      if (w.water) this.drawSeaFront(ctx, camX);
      ctx.restore();

      if (this.def.theme === 'day') this.drawPetals(ctx);
      if (this.swords) this.swords.drawMarkers(ctx, this.yOff, vw, this.time);
      this.drawHUD(ctx);
      this.ev.draw(ctx);
      if (this.state === 'prompt' && this.drawPrompt) this.drawPrompt(ctx);
      if (this.state === 'note') this.drawNote(ctx);
      if (this.debug) this.drawDebug(ctx, camX);
      if (this.fade > 0) {
        ctx.fillStyle = `rgba(0,0,0,${this.fade})`;
        ctx.fillRect(0, 0, vw, vh);
      }
      if (this.crossImg) {
        ctx.globalAlpha = Math.max(0, 1 - this.crossT / 1.6);
        ctx.drawImage(this.crossImg, 0, 0, vw, vh);
        ctx.globalAlpha = 1;
      }
    }

    // Ατμός πάνω από τα καυτά μπολ ράμεν
    // Κρεμαστοί τοίχοι + χαμηλά δοκάρια (περνάς σκυφτός) + υπόδειξη
    drawPanels(ctx, camX) {
      const w = this.world, yOff = this.yOff, vw = this.viewW;
      const sch = this.def.decorSet === 'school';
      // θρανία (στερεά tiles)
      for (const d of w.desks) {
        const x = d.c * T - camX;
        if (x < -T || x > vw) continue;
        const g = w.grid, l = g[d.r][d.c - 1] === 'D', r = g[d.r][d.c + 1] === 'D', ab = d.r > 0 && g[d.r - 1][d.c] === 'D';
        ctx.drawImage(Sprites.deskTile(l, r, d.c, d.r, ab), Math.round(x), Math.round(d.r * T + yOff));
      }
      if (!w.panels.length && !w.beams.length) return;
      const pt = (sch ? Sprites.panelTileSchoolSpr : Sprites.panelTile.c || Sprites.panelTile), lip = (sch ? Sprites.beamLipSchoolSpr : Sprites.beamLip.c || Sprites.beamLip);
      const up = Math.ceil(yOff / T);
      for (const q of w.panels) {
        const x = q.c * T - camX;
        if (x < -T || x > vw) continue;
        ctx.drawImage(pt, Math.round(x), Math.round(q.r * T + yOff));
        if (q.r === 0) for (let k = 1; k <= up; k++) ctx.drawImage(pt, Math.round(x), Math.round(yOff - k * T));
      }
      for (const b of w.beams) {
        if (b.x + b.w < camX || b.x > camX + vw) continue;
        for (let x = b.x; x < b.x + b.w; x += T) ctx.drawImage(lip, Math.round(x - camX), Math.round(b.y + yOff));
        // σκιά κάτω από το δοκάρι
        ctx.fillStyle = 'rgba(40,16,8,0.22)'; ctx.fillRect(Math.round(b.x - camX), Math.round(b.y + b.h + yOff), b.w, 4);
      }
      for (const h of (this.def.hints || [])) {
        const x = h.c * T - camX;
        if (x < -80 || x > vw + 40) continue;
        const bob = Math.round(Math.sin(this.time * 4) * 2);
        const sp = Font.sprite(h.text, '#ffffff', '#6a1f45', 1.5);
        const hx = Math.round(x - sp.width / 2), hy = Math.round(5 * T + yOff - 10 + bob);
        ctx.drawImage(sp, hx, hy);
        const ax = Math.round(x), ay = hy + sp.height + 3;
        ctx.fillStyle = '#ff80b8'; ctx.fillRect(ax - 3, ay, 7, 1); ctx.fillRect(ax - 2, ay + 1, 5, 1); ctx.fillRect(ax - 1, ay + 2, 3, 1); ctx.fillRect(ax, ay + 3, 1, 1);
      }
    }

    drawSteam(ctx, k, camX) {
      const t = this.time, yOff = this.yOff, bx = k.c * T + 16 - camX, by = k.r * T + yOff + 8;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.55 + i / 3 + k.c * 0.37) % 1;
        const x = Math.round(bx + (i - 1) * 6 + Math.sin(ph * 7 + i * 2) * 3);
        const y = Math.round(by - ph * 30);
        const sz = ph < 0.35 ? 2 : ph < 0.7 ? 3 : 4;
        ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - ph)})`;
        ctx.fillRect(x - sz / 2, y, sz, sz);
        ctx.fillStyle = `rgba(255,236,230,${0.45 * (1 - ph)})`;
        ctx.fillRect(x - sz / 2 + 1, y - 2, sz, 2);
      }
    }

    // Πέταλα σακούρα που πέφτουν (ημέρα)
    drawPetals(ctx) {
      const vw = this.viewW, vh = this.viewH, t = this.time;
      for (let i = 0; i < 18; i++) {
        const h1 = U.hash(i, 1, 5), h2 = U.hash(i, 2, 5);
        const x = ((h1 * vw + t * (16 + (i % 4) * 6) - this.camX * 0.05) % (vw + 20) + vw + 20) % (vw + 20) - 10;
        const y = ((h2 * vh + t * (24 + (i % 3) * 8)) % (vh + 10)) - 5;
        const sx = Math.round(x + Math.sin(t * 1.4 + i) * 8);
        ctx.fillStyle = i % 3 ? '#ffb7cd' : '#ffd6e2';
        ctx.fillRect(sx, Math.round(y), 3, 2);
        ctx.fillStyle = '#ff8fb6'; ctx.fillRect(sx + 1, Math.round(y) + 1, 2, 1);
      }
    }

    drawSensei(ctx, camX) {
      const sn = this.sen, p = this.p, S = Sprites[(this.def.sensei && this.def.sensei.sprite) || 'sensei'], yOff = this.yOff;
      const face = this.world.senseiOpen ? (p.x + p.w / 2 < sn.x ? -1 : 1) : -1;
      const key = sn.mood === 'angry' ? 'angry' : sn.mood === 'happy' ? 'happy' : (Math.floor(this.time * 1.4) % 2 ? 'idle1' : 'idle0');
      const img = S[key][face < 0 ? 'L' : 'R'];
      ctx.drawImage(img, Math.round(sn.x - S.ax - camX), Math.round(sn.y - 68 + yOff));
    }

    drawGreeting(ctx, camX) {
      const sn = this.sen, spr = Font.sprite(this.ev.TX.greet, '#2a0a1c', null, 1.5);
      const w = spr.width + 14, h = spr.height + 10;
      const x = Math.round(sn.x - camX - w / 2), y = Math.round(sn.y - 68 + this.yOff - h - 6 - Math.sin(this.time * 3) * 1.5);
      ctx.globalAlpha = Math.min(1, this.greetT / 0.4);
      ctx.fillStyle = '#2a0a1c'; ctx.fillRect(x, y + 1, w, h - 2); ctx.fillRect(x + 1, y, w - 2, h);
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(x + 1, y + 2, w - 2, h - 4); ctx.fillRect(x + 2, y + 1, w - 4, h - 2);
      ctx.fillStyle = '#2a0a1c'; ctx.fillRect(x + w / 2 - 3, y + h, 6, 1); ctx.fillRect(x + w / 2 - 2, y + h + 1, 4, 1); ctx.fillRect(x + w / 2 - 1, y + h + 2, 2, 1);
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(x + w / 2 - 2, y + h - 1, 4, 1); ctx.fillRect(x + w / 2 - 1, y + h, 2, 1);
      ctx.drawImage(spr, x + 7, y + 5);
      ctx.globalAlpha = 1;
    }
    updateGreet(dt) {
      if (!this.sen || !this.world.senseiOpen) { this.greetT = 0; return; }
      if (this.state !== 'play') return;
      const d = Math.abs(this.p.x + this.p.w / 2 - this.sen.x);
      if (d < 5 * T && this.greetArm) { this.greetT = 2.8; this.greetArm = false; }
      if (d > 9 * T) this.greetArm = true;
      if (this.greetT > 0) this.greetT -= dt;
    }

    drawFireflies(ctx, camX) {
      const vw = this.viewW, yOff = this.yOff, t = this.time;
      const k0 = Math.floor((camX - 40) / 170), k1 = Math.floor((camX + vw + 40) / 170);
      for (let k = k0; k <= k1; k++) for (let j = 0; j < 2; j++) {
        const h1 = U.hash(k, j, 91), h2 = U.hash(k, j, 92), h3 = U.hash(k, j, 93);
        const wx = k * 170 + h1 * 170 + Math.sin(t * 0.6 + h3 * 9) * 12;
        const wy = 70 + h2 * 140 + Math.cos(t * 0.8 + h3 * 7) * 9;
        const a = 0.5 + 0.5 * Math.sin(t * 2.1 + h3 * 20);
        if (a < 0.35) continue;
        const x = Math.round(wx - camX), y = Math.round(wy + yOff);
        ctx.fillStyle = `rgba(233,255,154,${0.22 * a})`; ctx.fillRect(x - 2, y - 2, 5, 5);
        ctx.fillStyle = `rgba(245,255,190,${a})`; ctx.fillRect(x, y, 2, 2);
      }
    }

    drawSpecial(ctx, s, camX) {
      const spr = Sprites.items[s.id];
      if (!spr) return;
      const t = this.time, yOff = this.yOff;
      const bob = Math.round(Math.sin(t * 2.6) * 3);
      const cx = Math.round(s.x - camX), cy = Math.round(s.y + yOff + bob);
      // σταδιακό "φωτοστέφανο" (χωρίς θόλωμα)
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      ctx.fillStyle = `rgba(255,236,150,${0.10 + 0.06 * pulse})`;
      for (let yy = -22; yy <= 22; yy++) { const hw = Math.floor(Math.sqrt(22 * 22 - yy * yy)); ctx.fillRect(cx - hw, cy + yy, hw * 2, 1); }
      ctx.fillStyle = `rgba(255,236,150,${0.12 + 0.06 * pulse})`;
      for (let yy = -15; yy <= 15; yy++) { const hw = Math.floor(Math.sqrt(15 * 15 - yy * yy)); ctx.fillRect(cx - hw, cy + yy, hw * 2, 1); }
      ctx.drawImage(spr.c, Math.round(cx - spr.ax), Math.round(cy - spr.ay));
      // αστεράκια που περιστρέφονται
      for (let i = 0; i < 4; i++) {
        const a = t * 1.6 + i * 1.5708, r = 24 + Math.sin(t * 3 + i) * 2;
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.8);
        const on = Math.floor(t * 6 + i) % 2 === 0;
        ctx.fillStyle = '#fff6c9'; ctx.fillRect(x, y - (on ? 2 : 1), 1, on ? 5 : 3); ctx.fillRect(x - (on ? 2 : 1), y, on ? 5 : 3, 1);
      }
    }

    drawPlayer(ctx, camX) {
      const p = this.p, S = Sprites.player;
      if (p.swim && this.state !== 'dying') return this.drawSwimmer(ctx, camX);
      let key = 'idle0';
      if (this.state === 'dying' || (this.ev.phase === 'wave' && this.ev.hit)) key = 'hurt';
      else if (p.crouch) key = 'crouch';
      else if (!p.onGround) key = p.vy < 0 ? 'jump' : 'fall';
      else if (Math.abs(p.vx) > 12) key = 'run' + (Math.floor(p.animT * (6 + Math.abs(p.vx) / 25)) % 4);
      else key = Math.floor(this.time * 1.7) % 2 ? 'idle1' : 'idle0';
      if (this.invuln > 0 && this.state === 'play' && Math.floor(this.invuln * 14) % 2 === 0) return;
      let alpha = 1;
      if (this.state === 'win' && !this.sail) alpha = U.clamp(1 - (this.stateT - 0.5) / 0.7, 0, 1);
      const img = S[key][p.facing >= 0 ? 'R' : 'L'];
      const dx = Math.round(p.x + p.w / 2 - 16 - camX), dy = Math.round(p.y + p.h - (img.height - 1) + this.yOff);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy);
      ctx.globalAlpha = 1;
    }

    drawHUD(ctx) {
      const vw = this.viewW;
      // ζωές
      for (let i = 0; i < CFG.LIVES; i++) {
        const full = i < this.lives;
        const img = full ? Sprites.hudFull : Sprites.hudEmpty;
        let oy = 0;
        if (this.lifeShake > 0 && i === this.lives) oy = Math.round(Math.sin(this.lifeShake * 40) * 3);
        let sz = 2;
        if (this.lifeGain > 0 && i === this.lives - 1) sz = 2 + Math.sin(this.lifeGain * 10) * 0.25 * this.lifeGain;
        const w2 = Math.round(img.width * sz), h2 = Math.round(img.height * sz);
        ctx.drawImage(img, 8 + i * 32 - Math.round((w2 - img.width * 2) / 2), 8 + oy - Math.round((h2 - img.height * 2) / 2), w2, h2);
      }
      // μετρητής 10 καρδιών για νέα ζωή (μόνο όταν λείπει ζωή)
      if (this.lives < CFG.LIVES && !this.room && this.lives > 0) {
        const t = (this.lifeBank || 0) + '/' + CFG.HEARTS_PER_LIFE, bx = 8 + CFG.LIVES * 32 + 4;
        const hs = Sprites.heart.c;
        ctx.drawImage(hs, bx, 13, hs.width, hs.height);
        Font.draw(ctx, t, bx + hs.width + 3, 14, '#ffd6e6', '#3b0a24', 1.5);
      }
      if (this.room) { this.drawBanner(ctx); return; }
      // καρδιές συλλογής + special
      const total = this.world.hearts0.length;
      const txt = String(this.heartsGot).padStart(2, '0') + '/' + String(total).padStart(2, '0');
      const padR = this.hooks.hudRight ? this.hooks.hudRight() : 8;
      const tw = Font.width(txt, 2);
      const x = vw - padR - tw;
      Font.draw(ctx, txt, x, 14, '#ffffff', '#3b0a24', 2);
      const hs = Sprites.heart.c;
      ctx.drawImage(hs, x - 33, 9, hs.width * 2 - 2, hs.height * 2 - 2);
      // special items του ημιεπιπέδου
      let sx = x - 33 - 22;
      const specials = (this.def.specials || []);
      for (const id of specials) {
        const found = !!this.save.found[id];
        this.drawStar(ctx, sx, 13, found);
        sx -= 20;
      }
      // τίτλος ημιεπιπέδου
      this.drawBanner(ctx);
    }

    drawStar(ctx, x, y, found) {
      const fill = found ? '#ffd23a' : '#3a2a55', edge = found ? '#7a4d00' : '#8b7aa8';
      for (let pass = 0; pass < 2; pass++) {
        for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
          if (STAR[r][c] !== '#') continue;
          ctx.fillStyle = pass === 0 ? edge : fill;
          if (pass === 0) ctx.fillRect(x + c * 2 - 1, y + r * 2 - 1, 4, 4);
          else ctx.fillRect(x + c * 2, y + r * 2, 2, 2);
        }
      }
    }

    drawBanner(ctx) {
      const t = this.bannerT;
      if (t < 0 || t > 3.6) return;
      const a = Math.min(1, t / 0.5, (3.6 - t) / 0.7);
      const vw = this.viewW, sc = vw < 520 ? 2 : 3;
      ctx.globalAlpha = a;
      const bn = this.def.banner;
      const l1 = Font.sprite(bn ? bn[0] : 'ΕΠΙΠΕΔΟ ' + this.id + '  ' + this.def.level, '#ffd0e2', '#2a0a1c', vw < 520 ? 1 : 2);
      const l2 = Font.sprite(bn ? bn[1] : this.def.name, '#ffffff', '#3b0a24', sc);
      const y = Math.round(this.viewH * 0.2);
      ctx.drawImage(l1, Math.round((vw - l1.width) / 2), y);
      ctx.drawImage(l2, Math.round((vw - l2.width) / 2), y + l1.height + 6);
      ctx.globalAlpha = 1;
    }

    drawDebug(ctx, camX) {
      const w = this.world, yOff = this.yOff;
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
      const c0 = Math.floor(camX / T), c1 = Math.ceil((camX + this.viewW) / T);
      for (let c = c0; c <= c1; c++) {
        const x = Math.round(c * T - camX) + 0.5;
        ctx.beginPath(); ctx.moveTo(x, yOff); ctx.lineTo(x, yOff + w.H * T); ctx.stroke();
        if (c % 5 === 0) Font.draw(ctx, String(c), x + 2, yOff + 2, '#ffff88', '#000', 1);
      }
      for (let r = 0; r <= w.H; r++) { const y = r * T + yOff + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.viewW, y); ctx.stroke(); }
      ctx.strokeStyle = '#00ff88';
      const p = this.p; ctx.strokeRect(Math.round(p.x - camX) + 0.5, Math.round(p.y + yOff) + 0.5, p.w, p.h);
      ctx.strokeStyle = '#ff3355';
      for (const k of w.spikes) ctx.strokeRect(Math.round(k.x - camX) + 0.5, Math.round(k.y + yOff) + 0.5, k.w, k.h);
      Font.draw(ctx, `FPS ${Math.round(this.fps)}  COL ${Math.floor((p.x + p.w / 2) / T)}  ROW ${Math.floor((p.y + p.h - 1) / T)}  ${this.state}`, 8, this.viewH - 12, '#ffffff', '#000', 1);
    }

    // ----------------------------------------------------- Έλεγχος ροής ----
    setPaused(v) {
      this.paused = v;
      if (v && window.Input) Input.clear();
      GameAudio.duck(v);
    }
    teleportToCol(c) {
      const w = this.world, r = w.surfaceRow(c);
      this.p.x = c * T + 7; this.p.y = (r < 0 ? CFG.GROUND_ROW : r) * T - this.p.h - 2; this.p.vx = this.p.vy = 0;
      this.world.spawn = { x: this.p.x, y: this.p.y };
      this.snapCamera();
    }
  }

  window.Game = Game;
})();
