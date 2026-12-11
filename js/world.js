/* ==========================================================================
   world.js — Λογική του χάρτη και φυσική της παίκτριας (καθόλου DOM/καμβάς,
   ώστε να δοκιμάζεται και εκτός browser).

   ΧΑΡΑΚΤΗΡΕΣ ΧΑΡΤΗ (κάθε γράμμα = 1 tile 32x32):
     .  κενό                    #  στέρεο έδαφος / πλατφόρμα
     ^  spikes (αιχμές)         H  συλλεκτική καρδιά
     S  special item            P  σημείο εκκίνησης
     C  checkpoint (σημαία)     X  πύλη εξόδου
   Διακοσμητικά (δεν έχουν σύγκρουση, κάθονται στο κάτω μέρος του κελιού):
     Y κυπαρίσσι   Q πεύκο   O πλατύφυλλο   b θάμνος
     L φανοστάτης  N παγκάκι  G κορμός       s πινακίδα τοπωνυμίου
   Ιαπωνικά (1.2): R μπολ ράμεν (εμπόδιο!)   K Master Sensei (φράζει το δρόμο)
     T τραπέζι με σούσι   J φανάρι χαρτί   W μπαμπού   Z σακούρα
     I τόρι   U πέτρινο φανάρι   V μπονσάι
   Κινούμενες πλατφόρμες: δες το def.platforms στο αρχείο του επιπέδου.
   ========================================================================== */
(function () {
  const T = CFG.TILE;
  const DECOR_MARK = {
    Y: 'cypress', Q: 'pine', O: 'oak', b: 'bush', L: 'lamp', N: 'bench', G: 'log', s: 'sign', X: 'gate',
    T: 'table', J: 'lanternpole', W: 'bamboo', Z: 'sakura', I: 'torii', U: 'stonelantern', V: 'bonsai',
    E: 'teacherdesk'
  };

  const DECOR_INDOOR = { Z: 'maneki', U: 'andon' };
  // Κυκλάδες (def.decorSet === 'cyc'): a μπουκαμβίλια, d πόρτα, w παράθυρο, e γλάστρες, t ταβέρνα,
  // O ελιά, J Παναγία, z χαμηλός τοίχος, r άπλωμα, q κάγκελο, o πάσσαλος. f = φραγκοσυκιά (εμπόδιο!),
  // B = σπίτι (στερεό), m = σανίδες μουράγιου (στερεό)
  const DECOR_CYC = { a: 'bougainvillea', d: 'door', w: 'window', e: 'pots', t: 'taverna', O: 'olive', J: 'panagia', z: 'lowwall', r: 'laundry', q: 'rail', o: 'post', T: 'tavernaFront', g: 'seaweed', A: 'amphora', x: 'starfish', n: 'shells' };
  // Σχολική τάξη (def.decorSet === 'school')
  const DECOR_SCHOOL = { T: 'bookshelf', J: 'globe', W: 'plant', Z: 'bin', V: 'chair', U: 'locker', I: 'skeleton', X: 'schooldoor' };

  class World {
    constructor(def, opts) {
      opts = opts || {};
      this.opts = opts;
      this.def = def;
      this.id = def.id;
      this.H = CFG.LEVEL_ROWS;
      this.found = opts.found || {};
      this.parse();
      this.reset();
    }

    // ------------------------------------------------------------ Ανάλυση ---
    parse() {
      const def = this.def, rows = this.H;
      const lines = Array.from({ length: rows }, () => '');
      def.chunks.forEach((chunk, ci) => {
        const ls = chunk.replace(/\r/g, '').replace(/^\n+|\n+$/g, '').split('\n');
        if (ls.length !== rows) throw new Error(`Level ${def.id}: το κομμάτι #${ci} έχει ${ls.length} γραμμές, πρέπει να έχει ${rows}.`);
        const w = ls[0].length;
        ls.forEach((l, r) => {
          if (l.length !== w) throw new Error(`Level ${def.id}: κομμάτι #${ci}, γραμμή ${r}: πλάτος ${l.length}, αναμενόταν ${w}.`);
          lines[r] += l;
        });
      });
      this.W = lines[0].length;
      this.grid = lines.map(l => l.split(''));
      this.start = { c: 2, r: CFG.GROUND_ROW - 1 };
      this.hearts0 = []; this.specials0 = []; this.spikes = []; this.checkpoints0 = [];
      this.exit = null; this.decor = [];
      this.desks = [];    // 'D': θρανία (στερεά, πατάς πάνω τους)
      this.panels = [];   // 'M': κρεμαστός τοίχος (στερεός)
      this.beams = (def.beams || []).map(b => ({ x: b.c * T, y: 6 * T, w: b.w * T, h: 12 }));   // χαμηλό δοκάρι: περνάς μόνο σκυφτός
      this.sensei0 = null; this.senseiOpen = !!(this.opts && this.opts.senseiSolved);
      // Laser με ρυθμό (def.lasers) και zappers (def.zaps) για το μυστικό δωμάτιο
      this.lasers = (def.lasers || []).map(L => {
        const period = L.off + L.warn + L.on;
        let rect;
        if (L.k === 'v') rect = { x: L.c * T + T / 2 - 3, y: L.r0 * T + (L.dy0 || 0), w: 6, h: (L.r1 - L.r0 + 1) * T - (L.dy0 || 0) - (L.dy1 || 0) };
        else rect = { x: L.c * T, y: L.r * T + (L.dy || 0), w: L.len * T, h: 6 };
        return { ...L, period, rect };
      });
      this.zaps = (def.zaps || []).map(Z => ({ ...Z }));
      // Θάλασσα (2.2): νερό, μέδουσες, λαγοκέφαλοι, ρεύματα
      this.water = def.water ? { x0: def.water.c0 * T, y: def.water.y } : null;
      this.jellies = (def.jellies || []).map(J => ({ ...J }));
      this.puffers = (def.puffers || []).map(F => ({ ...F }));
      this.currents = (def.currents || []).map(C => ({ ...C, rect: { x: C.c0 * T, y: C.r0 * T, w: (C.c1 - C.c0 + 1) * T, h: (C.r1 - C.r0 + 1) * T } }));
      this.portal = null;
      if (def.portal) { const w = 36, h = 52, cx = def.portal.c * T, by = def.portal.r * T; this.portal = { x: cx, y: by, rect: { x: cx - w / 2, y: by - h, w, h } }; }
      let specialIdx = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < this.W; c++) {
        const ch = this.grid[r][c];
        const cx = c * T + T / 2, bottom = (r + 1) * T;
        if (ch === 'M') this.panels.push({ c, r });
        else if (ch === 'D') this.desks.push({ c, r });
        else if (ch === 'f') this.spikes.push({ c, r, x: c * T + 6, y: r * T + 9, w: T - 12, h: T - 11, kind: 'cactus' });
        else if (ch === 'p' && def.decorSet !== 'cyc') this.spikes.push({ c, r, x: c * T + 4, y: r * T + 10, w: T - 8, h: T - 12, kind: 'pencil' });
        else if (ch === 'u') this.spikes.push({ c, r, x: c * T + 7, y: r * T + 15, w: T - 14, h: T - 15, kind: 'urchin' });
        else if (ch === 'v') this.spikes.push({ c, r, x: c * T + 6, y: r * T + 2, w: T - 12, h: T - 14, kind: 'spikeD' });
        else if (ch === 'P') this.start = { c, r };
        else if (ch === 'H') this.hearts0.push({ c, r, x: cx, y: r * T + T / 2 });
        else if (ch === 'S') {
          const id = (def.specials || [])[specialIdx++];
          if (id) this.specials0.push({ id, c, r, x: cx, y: r * T + T / 2 });
        }
        else if (ch === '^') this.spikes.push({ c, r, x: c * T + 6, y: r * T + 12, w: T - 12, h: T - 14, kind: 'spike' });
        else if (ch === 'R') this.spikes.push({ c, r, x: c * T + 6, y: r * T + 13, w: T - 12, h: T - 16, kind: 'ramen' });
        else if (ch === 'K') {
          const a = (def.sensei && def.sensei.aside) || [4, -2];
          this.sensei0 = { c, r, x: cx, y: bottom, ax: cx + a[0] * T, ay: bottom + a[1] * T };
        }
        else if (ch === 'C') this.checkpoints0.push({ c, r, x: cx, y: bottom });
        else if (ch === 'X') {
          this.exit = { c, r, x: cx, y: bottom };
          if (def.exitGate !== 'none') {
            this.decor.push({ t: def.exitGate || 'gate', x: cx, y: bottom, seed: 1, sink: 2 });
            if (def.decorSet === 'school') this.decor[this.decor.length - 1].sink = 0;
          }
        }
        else if ((def.decorSet === 'cyc' && DECOR_CYC[ch]) || (DECOR_MARK[ch] && def.decorSet !== 'cyc')) {
          const t = (def.decorSet === 'cyc' && DECOR_CYC[ch]) || (def.decorSet === 'school' && DECOR_SCHOOL[ch]) || (def.indoor && def.decorSet !== 'school' && DECOR_INDOOR[ch]) || DECOR_MARK[ch];
          const d = { t, x: cx, y: bottom, seed: (def.decorSeeds && def.decorSeeds[c]) || 1 + ((c * 7 + r * 3) % 5), sink: 3 };
          if (t === 'sign') d.opt = { lines: def.sign || ['ΑΛΣΟΣ', 'ΚΗΦΙΣΙΑΣ'], style: def.signStyle };
          if (def.decorSet === 'school' && ch === 's') { d.t = 'schoolsign'; d.opt = { lines: def.sign }; }
          if (t === 'table') d.seed = (c * 3 + r) % 4;
          if (t === 'sakura') d.opt = { size: 0.95 + ((c * 13) % 3) * 0.08 };
          if (t === 'bamboo') d.opt = { h: 104 + ((c * 11) % 4) * 8 };
          if (t === 'oak' || t === 'pine') d.opt = { size: 0.95 + ((c * 13) % 4) * 0.08 };
          if (t === 'cypress') d.opt = { h: 88 + ((c * 11) % 4) * 6 };
          if (t === 'bush') d.opt = { size: 1 + ((c * 5) % 3) * 0.12 };
          this.decor.push(d);
        }
      }
      if (!this.exit) console.warn(`Level ${def.id}: λείπει η πύλη εξόδου (X).`);
      this.autoDecor();
    }

    solid(tx, ty) {
      if (tx < 0 || tx >= this.W) return true;
      if (ty < 0) return false;
      if (ty >= this.H) return false;
      const s = this.sensei0;
      if (s && !this.senseiOpen && tx === s.c && ty >= s.r - 4 && ty <= s.r) return true;
      const ch = this.grid[ty][tx];
      return ch === '#' || ch === 'M' || ch === 'D' || ch === 'B' || ch === 'm' || ch === 'G';
    }
    // Για ζωγραφική: κάτω από το χάρτη συνεχίζεται το χώμα
    renderSolid(tx, ty) {
      if (tx < 0 || tx >= this.W) return true;
      if (ty < 0) return this.def.terrain === 'void' && this.grid[0][tx] === '#';
      if (ty >= this.H) { const g = this.grid[this.H - 1][tx]; return g === '#' || g === 'B'; }
      const g = this.grid[ty][tx]; return g === '#' || g === 'B' || g === 'm' || g === 'G';
    }
    surfaceRow(c) {
      for (let r = 0; r < this.H; r++) if (this.grid[r][c] === '#') return r;
      return -1;
    }
    isGroundColumn(c) { return this.grid[this.H - 1][c] === '#'; }

    // Αυτόματα δέντρα, θάμνοι, χορτάρια, λουλούδια κλπ. πάνω στο έδαφος
    autoDecor() {
      const def = this.def, rng = U.rng(def.seed || 11);
      const auto = def.auto || {};
      const taken = new Set();       // στήλες με ειδικά αντικείμενα
      const mark = (c, r) => { for (let k = -2; k <= 2; k++) taken.add(c + k); };
      this.spikes.forEach(s => mark(s.c)); this.hearts0.forEach(h => { /* οι καρδιές είναι στον αέρα */ });
      this.decor.forEach(d => mark(Math.floor(d.x / T)));
      mark(this.start.c); this.checkpoints0.forEach(cp => mark(cp.c));
      if (this.sensei0) { for (let k = -3; k <= 6; k++) taken.add(this.sensei0.c + k); }
      if (this.exit) { mark(this.exit.c); mark(this.exit.c - 1); mark(this.exit.c + 1); }
      const flat = c => {
        const s = this.surfaceRow(c);
        if (s < 0 || !this.isGroundColumn(c)) return -1;
        if (c > 0 && c < this.W - 1 && this.surfaceRow(c - 1) === s && this.surfaceRow(c + 1) === s) return s;
        return -1;
      };
      // δέντρα
      if (auto.trees !== false) {
        const gap = auto.treeGap || [6, 10];
        const types = auto.treeTypes || ['cypress', 'oak', 'pine', 'cypress', 'oak'];
        for (let c = 5; c < this.W - 3;) {
          const s = flat(c);
          if (s >= 0 && !taken.has(c) && !taken.has(c - 1) && !taken.has(c + 1)) {
            const t = types[Math.floor(rng() * types.length)];
            const d = { t, x: c * T + T / 2 + Math.floor((rng() - 0.5) * 12), y: (s) * T, seed: 20 + Math.floor(rng() * 6), sink: 5, auto: true };
            if (t === 'oak' || t === 'pine') d.opt = { size: 0.9 + Math.floor(rng() * 3) * 0.1 };
            if (t === 'cypress') d.opt = { h: 84 + Math.floor(rng() * 4) * 8 };
            if (t === 'sakura') d.opt = { size: 0.9 + Math.floor(rng() * 3) * 0.1 };
            if (t === 'bamboo') d.opt = { h: 100 + Math.floor(rng() * 4) * 8 };
            this.decor.push(d);
            for (let k = -3; k <= 3; k++) taken.add(c + k);
            c += gap[0] + Math.floor(rng() * (gap[1] - gap[0] + 1));
          } else c++;
        }
      }
      // θάμνοι
      if (auto.bushes !== false) {
        for (let c = 3; c < this.W - 2; c += 3 + Math.floor(rng() * 4)) {
          const s = flat(c);
          if (s < 0 || taken.has(c) || rng() < 0.25) continue;
          this.decor.push({ t: 'bush', x: c * T + T / 2 + Math.floor((rng() - 0.5) * 14), y: s * T, seed: 40 + Math.floor(rng() * 5), sink: 3, opt: { size: 0.9 + Math.floor(rng() * 3) * 0.12 }, auto: true });
        }
      }
      // μικρές λεπτομέρειες
      if (auto.details !== false) {
        const small = ['grass', 'grass', 'grass', 'flower', 'flower', 'mushroom', 'pebbles'];
        for (let c = 1; c < this.W - 1; c++) {
          const s = this.surfaceRow(c);
          if (s < 0 || rng() > 0.55) continue;
          if (this.spikes.some(sp => Math.abs(sp.c - c) < 1 && sp.r === s - 1)) continue;
          if (this.grid[s - 1] && this.grid[s - 1][c] === '^') continue;
          const t = small[Math.floor(rng() * small.length)];
          this.decor.push({ t, x: c * T + 4 + Math.floor(rng() * 24), y: s * T, seed: 60 + Math.floor(rng() * 8), sink: t === 'pebbles' ? 2 : 3, auto: true, small: true });
        }
      }
      this.decor.sort((a, b) => (a.auto ? 0 : 1) - (b.auto ? 0 : 1));
    }

    // ------------------------------------------------------ Κατάσταση παιχνιδιού
    reset() {
      this.hearts = this.hearts0.map((h, i) => ({ ...h, id: i, got: false }));
      this.specials = this.specials0.filter(s => !this.found[s.id]).map(s => ({ ...s, got: false }));
      this.checkpoints = this.checkpoints0.map(c => ({ ...c, active: false }));
      this.spawn = this.startSpawn();
      this.time = 0;
      this.platforms = (this.def.platforms || []).map(pd => {
        const pl = { ...pd, tiles: pd.w, w: pd.w * T, h: 14, x0: pd.c * T, y0: pd.r * T, x: pd.c * T, y: pd.r * T, dx: 0, dy: 0, axis: pd.axis || 'x', phase: pd.phase || 0 };
        this.placePlatform(pl);
        pl.dx = pl.dy = 0;
        return pl;
      });
    }
    placePlatform(pl) {
      const period = 2 * pl.range * T / pl.speed;
      const s = (1 - Math.cos(2 * Math.PI * (this.time / period + pl.phase))) / 2;
      const nx = pl.x0 + (pl.axis === 'x' ? s * pl.range * T : 0), ny = pl.y0 + (pl.axis === 'y' ? s * pl.range * T : 0);
      pl.dx = nx - pl.x; pl.dy = ny - pl.y; pl.x = nx; pl.y = ny;
    }
    startSpawn() {
      const P = CFG.PLAYER;
      return { x: this.start.c * T + (T - P.hitW) / 2, y: (this.start.r + 1) * T - P.hitH };
    }
    newPlayer() {
      const P = CFG.PLAYER, s = this.spawn;
      return { x: s.x, y: s.y, w: P.hitW, h: P.hitH, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0, jumping: false, animT: 0, wasAir: false, crouch: false };
    }

    // Μέδουσα: ανεβοκατεβαίνει αργά. Επιστρέφει κέντρο καμπάνας (px)
    jellyPos(J, t) {
      const u = 0.5 - 0.5 * Math.cos(((t + (J.phase || 0)) / J.period) * Math.PI * 2);
      return { x: J.c * T + T / 2 + Math.sin((t + (J.phase || 0)) * 0.9) * 6, y: (J.r0 + (J.r1 - J.r0) * u) * T };
    }
    // Λαγοκέφαλος: μικρός → φουσκώνει → μεγάλος με αγκάθια → ξεφουσκώνει. Επιστρέφει {x,y,r,big}
    pufferState(F, t) {
      const per = F.period || 3.4, u = (((t + (F.phase || 0)) % per) + per) % per / per;
      // 0-.42 μικρός, .42-.52 φουσκώνει, .52-.86 μεγάλος, .86-1 ξεφουσκώνει
      let k = u < 0.42 ? 0 : u < 0.52 ? (u - 0.42) / 0.1 : u < 0.86 ? 1 : 1 - (u - 0.86) / 0.14;
      const R0 = 7, R1 = F.big || 21;
      return { x: F.c * T + Math.sin((t + (F.phase || 0)) * 0.7) * (F.dx || 0) * T, y: F.r * T + Math.sin((t + (F.phase || 0)) * 1.1) * (F.dy || 0) * T, r: R0 + (R1 - R0) * k, k };
    }
    circleHit(cx, cy, r, b) {
      const nx = Math.max(b.x, Math.min(cx, b.x + b.w)), ny = Math.max(b.y, Math.min(cy, b.y + b.h));
      return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
    }
    // Κολύμπι: ελεύθερη κίνηση 4 κατευθύνσεων με αντίσταση, ήπια βύθιση, ρεύματα
    swimMove(p, inp, dt, ev) {
      const SW = CFG.SWIM, wt = this.water;
      const dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), dy = (inp.down ? 1 : 0) - (inp.jumpHeld ? 1 : 0);
      if (dx) p.facing = dx;
      const ax = (v, d, max) => {
        if (d) { v += d * SW.acc * dt; if (Math.abs(v) > max) v = Math.sign(v) * max; }
        else { const f = SW.drag * dt; v = Math.abs(v) <= f ? 0 : v - Math.sign(v) * f; }
        return v;
      };
      p.vx = ax(p.vx, dx, SW.maxX);
      p.vy = ax(p.vy, dy, SW.maxY);
      if (!dy && p.vy < SW.sink) p.vy = Math.min(SW.sink, p.vy + SW.drag * 0.25 * dt);
      let cx = 0, cy = 0;
      const box = { x: p.x, y: p.y, w: p.w, h: p.h };
      for (const C of this.currents) if (this.hit(box, C.rect)) { cx += C.vx || 0; cy += C.vy || 0; }
      p.cur = (cx || cy) ? 1 : 0;
      // οριζόντια
      p.x += (p.vx + cx) * dt;
      if (p.x < wt.x0 - p.w * 0.5) p.x = wt.x0 - p.w * 0.5;
      const maxX = this.W * T - p.w; if (p.x > maxX) p.x = maxX;
      {
        const ty0 = Math.floor(p.y / T), ty1 = Math.floor((p.y + p.h - 0.01) / T);
        const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 0.01) / T);
        if (p.vx + cx > 0) { for (let ty = ty0; ty <= ty1; ty++) if (this.solid(tx1, ty)) { p.x = tx1 * T - p.w; p.vx = 0; break; } }
        else if (p.vx + cx < 0) { for (let ty = ty0; ty <= ty1; ty++) if (this.solid(tx0, ty)) { p.x = (tx0 + 1) * T; p.vx = 0; break; } }
      }
      // κατακόρυφη
      const vyT = p.vy + cy;
      p.y += vyT * dt;
      p.onGround = false;
      {
        const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 0.01) / T);
        if (vyT > 0) { const ty = Math.floor((p.y + p.h) / T); for (let tx = tx0; tx <= tx1; tx++) if (this.solid(tx, ty)) { p.y = ty * T - p.h; p.vy = Math.min(p.vy, 0); p.onGround = true; break; } }
        else if (vyT < 0) { const ty = Math.floor(p.y / T); for (let tx = tx0; tx <= tx1; tx++) if (this.solid(tx, ty)) { p.y = (ty + 1) * T; p.vy = Math.max(p.vy, 0); break; } }
      }
      // δεν βγαίνει από το νερό: το κεφάλι μόλις πάνω από την επιφάνεια
      if (p.y < wt.y - 8) { p.y = wt.y - 8; if (p.vy < 0) p.vy = 0; }
    }

    // Κατάσταση laser την ώρα t: 0 σβηστό, 1 προειδοποίηση, 2 ΕΝΕΡΓΟ (σκοτώνει)
    laserState(L, t) {
      const u = (((t + (L.phase || 0)) % L.period) + L.period) % L.period;
      return u < L.off ? 0 : u < L.off + L.warn ? 1 : 2;
    }
    // Άκρα ράβδου zapper την ώρα t (σε px). cx,cy,len σε tiles, ang/spin σε μοίρες
    zapEnds(Z, t) {
      const a = ((Z.ang || 0) + (Z.spin || 0) * t) * Math.PI / 180, hl = Z.len * T / 2;
      const cx = Z.cx * T, cy = Z.cy * T, dx = Math.cos(a) * hl, dy = Math.sin(a) * hl;
      return { x0: cx - dx, y0: cy - dy, x1: cx + dx, y1: cy + dy };
    }
    zapHit(Z, box, t) {
      const e = this.zapEnds(Z, t), n = Math.max(2, Math.ceil(Z.len * T / 4));
      for (let i = 0; i <= n; i++) {
        const f = i / n, x = e.x0 + (e.x1 - e.x0) * f, y = e.y0 + (e.y1 - e.y0) * f;
        if (x >= box.x - 1 && x <= box.x + box.w + 1 && y >= box.y - 1 && y <= box.y + box.h + 1) return true;
      }
      return false;
    }

    // ------------------------------------------------------------- Φυσική ---
    // inp: {left,right,jumpHeld,jumpPressed}. Επιστρέφει λίστα γεγονότων.
    step(p, inp, dt) {
      const P = CFG.PLAYER, ev = [];
      // κινούμενες πλατφόρμες: ανανέωση και μεταφορά της παίκτριας
      this.time += dt;
      for (const pl of this.platforms) this.placePlatform(pl);
      if (p.ride) { p.x += p.ride.dx; p.y += p.ride.dy; }
      p.ride = null;
      // είσοδος στο νερό
      const wt = this.water;
      if (wt && !p.swim && p.x + p.w / 2 >= wt.x0 && p.y + p.h * 0.5 > wt.y) {
        p.swim = true; ev.push('splash');
        const nh = CFG.SWIM.h; p.y += p.h - nh; p.h = nh; p.crouch = false;
        p.vy *= 0.3; p.vx *= 0.6; p.onGround = false; p.jumping = false;
      }
      if (p.swim) this.swimMove(p, inp, dt, ev);
      else {
      // σκύψιμο
      if (inp.down && p.onGround && !p.crouch) { p.crouch = true; p.y += p.h - P.crouchH; p.h = P.crouchH; }
      else if (p.crouch && (!inp.down || !p.onGround)) this.tryStand(p);
      if (p.crouch && (inp.jumpPressed || p.buffer > 0) && p.coyote > 0 && !this.tryStand(p)) { p.buffer = 0; inp = Object.assign({}, inp, { jumpPressed: false }); }
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const ctrl = p.onGround ? 1 : P.airControl;
      if (dir !== 0) {
        p.facing = dir;
        const turning = p.vx !== 0 && Math.sign(p.vx) !== dir;
        p.vx += dir * (turning ? P.decel : P.accel) * ctrl * dt;
        const vmax = p.crouch ? P.speed * P.crouchSpeed : P.speed;
        if (Math.abs(p.vx) > vmax) p.vx = dir * vmax;
      } else {
        const f = (p.onGround ? P.decel : P.decel * 0.3) * dt;
        p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
      }
      // χρονιστές χάρης
      p.coyote = p.onGround ? P.coyote : p.coyote - dt;
      p.buffer -= dt;
      if (inp.jumpPressed) p.buffer = P.buffer;
      if (p.buffer > 0 && p.coyote > 0) {
        p.vy = -P.jump; p.onGround = false; p.coyote = 0; p.buffer = 0; p.jumping = true;
        ev.push('jump');
      }
      // βαρύτητα
      let g = P.gravity;
      if (p.vy > 0) g *= P.fallGravityMul;
      else if (!inp.jumpHeld) g *= 2.3;
      p.vy = Math.min(P.maxFall, p.vy + g * dt);

      // --- Οριζόντια κίνηση
      p.x += p.vx * dt;
      if (p.x < 0) { p.x = 0; p.vx = 0; }
      const maxX = this.W * T - p.w;
      if (p.x > maxX) { p.x = maxX; p.vx = 0; }
      {
        const ty0 = Math.floor(p.y / T), ty1 = Math.floor((p.y + p.h - 0.01) / T);
        const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 0.01) / T);
        if (p.vx > 0) {
          for (let ty = ty0; ty <= ty1; ty++) if (this.solid(tx1, ty)) { p.x = tx1 * T - p.w; p.vx = 0; break; }
        } else if (p.vx < 0) {
          for (let ty = ty0; ty <= ty1; ty++) if (this.solid(tx0, ty)) { p.x = (tx0 + 1) * T; p.vx = 0; break; }
        }
      }
      for (const b of this.beams) if (this.hit(p, b)) {
        if (p.vx > 0) { p.x = b.x - p.w; p.vx = 0; } else if (p.vx < 0) { p.x = b.x + b.w; p.vx = 0; }
      }
      if (p.crouch && Math.abs(p.vx) > P.speed * P.crouchSpeed) p.vx = Math.sign(p.vx) * P.speed * P.crouchSpeed;
      // --- Κατακόρυφη κίνηση
      const wasGround = p.onGround;
      const y0 = p.y;
      p.y += p.vy * dt;
      p.onGround = false;
      {
        const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 0.01) / T);
        if (p.vy > 0) {
          const ty = Math.floor((p.y + p.h) / T);
          for (let tx = tx0; tx <= tx1; tx++) if (this.solid(tx, ty)) {
            p.y = ty * T - p.h; p.onGround = true;
            if (p.vy > 220) ev.push('land');
            p.vy = 0; p.jumping = false; break;
          }
        } else if (p.vy < 0) {
          const ty = Math.floor(p.y / T);
          for (let tx = tx0; tx <= tx1; tx++) if (this.solid(tx, ty)) {
            p.y = (ty + 1) * T; p.vy = 0; ev.push('bump'); break;
          }
        }
      }
      for (const b of this.beams) if (this.hit(p, b)) {
        if (p.vy < 0 && y0 >= b.y + b.h - 2) { p.y = b.y + b.h; p.vy = 0; ev.push('bump'); }
        else if (p.vy >= 0 && y0 + p.h <= b.y + 2) { p.y = b.y - p.h; p.onGround = true; if (p.vy > 220) ev.push('land'); p.vy = 0; p.jumping = false; }
      }
      if (!p.onGround && p.vy >= 0) {
        for (const pl of this.platforms) {
          if (p.x + p.w > pl.x + 2 && p.x < pl.x + pl.w - 2 && y0 + p.h <= pl.y + 4 && p.y + p.h >= pl.y) {
            p.y = pl.y - p.h; p.onGround = true; p.ride = pl;
            if (p.vy > 220) ev.push('land');
            p.vy = 0; p.jumping = false; break;
          }
        }
      }
      }
      p.animT += dt;

      // --- Γεγονότα κόσμου
      const box = p.swim ? { x: p.x - 3, y: p.y + 2, w: p.w + 6, h: p.h - 4 } : { x: p.x + 3, y: p.y + 4, w: p.w - 6, h: p.h - 6 };
      for (const J of this.jellies) { const j = this.jellyPos(J, this.time); if (this.circleHit(j.x, j.y, 9, box) || this.hit(box, { x: j.x - 6, y: j.y + 2, w: 12, h: 14 })) { ev.push('hurt:spike'); break; } }
      for (const F of this.puffers) { const f = this.pufferState(F, this.time); if (this.circleHit(f.x, f.y, f.r - (f.k > 0.5 ? 3 : 2), box)) { ev.push('hurt:spike'); break; } }
      for (const s of this.spikes) if (this.hit(box, s)) { ev.push('hurt:spike'); break; }
      for (const L of this.lasers) if (this.laserState(L, this.time) === 2 && this.hit(box, L.rect)) { ev.push('hurt:spike'); break; }
      for (const Z of this.zaps) if (this.zapHit(Z, box, this.time)) { ev.push('hurt:spike'); break; }
      if (this.portal && this.hit(p, this.portal.rect)) ev.push({ type: 'portal' });
      if (p.y > this.H * T + 36) ev.push('hurt:fall');
      for (const h of this.hearts) {
        if (h.got) continue;
        if (this.hit(p, { x: h.x - 10, y: h.y - 10, w: 20, h: 20 })) { h.got = true; ev.push({ type: 'heart', ref: h }); }
      }
      for (const s of this.specials) {
        if (s.got) continue;
        if (this.hit(p, { x: s.x - 14, y: s.y - 14, w: 28, h: 28 })) { s.got = true; ev.push({ type: 'special', ref: s }); }
      }
      for (const cp of this.checkpoints) {
        if (!cp.active && p.x + p.w / 2 >= cp.x - 4 && (p.swim || Math.abs((p.y + p.h) - cp.y) < 120)) {
          cp.active = true;
          this.spawn = { x: cp.x - p.w / 2, y: cp.y - p.h };
          ev.push({ type: 'checkpoint', ref: cp });
        }
      }
      if (this.sensei0 && !this.senseiOpen && (p.onGround || p.swim) && p.x + p.w >= this.sensei0.x - 4.5 * T && p.x + p.w < this.sensei0.x) ev.push({ type: 'sensei' });
      if (this.exit && this.hit(p, this.def.exitGate === 'kaiki' ? { x: this.exit.x - 40, y: this.exit.y - 70, w: 80, h: 140 } : { x: this.exit.x - 14, y: this.exit.y - 70, w: 28, h: 70 })) ev.push('exit');
      return ev;
    }

    // Προσπαθεί να σηκωθεί όρθια (αν υπάρχει χώρος από πάνω). Επιστρέφει true αν στέκεται.
    tryStand(p) {
      const P = CFG.PLAYER, up = P.hitH - p.h;
      if (!p.crouch) return true;
      const top = p.y - up;
      const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 0.01) / T);
      const ty0 = Math.floor(top / T), ty1 = Math.floor((p.y - 0.01) / T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (this.solid(tx, ty)) return false;
      const box = { x: p.x, y: top, w: p.w, h: P.hitH };
      for (const b of this.beams) if (this.hit(box, b)) return false;
      p.y = top; p.h = P.hitH; p.crouch = false;
      return true;
    }

    hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  }

  window.World = World;
  window.Levels = window.Levels || {};
})();
