/* ==========================================================================
   main.js — Σύνδεση όλων: διάταξη οθόνης, μενού παύσης, ροή ημιεπιπέδων,
   ειδοποιήσεις, αποθήκευση. Για δοκιμές: πρόσθεσε στο URL ?debug=1
   (πλέγμα και συντεταγμένες), &tp=120 (ξεκίνα στη στήλη 120), &god=1.
   ========================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const T = CFG.TILE;
  const params = new URLSearchParams(location.search);

  const Boot = { game: null, started: false, ready: false };
  window.Boot = Boot;

  const root = $('game-root'), stage = $('stage'), cv = $('game-canvas');
  let toastTimer = null, hintTimer = null, layoutInfo = { s: 3, dpr: 1 };

  // ------------------------------------------------------------ Διάταξη ----
  function isTouchDevice() {
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }
  function layout() {
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth, H = window.innerHeight;
    const portrait = H > W * 1.05;
    const touch = document.body.classList.contains('touch');
    document.body.classList.toggle('portrait', portrait);

    let stageH = H;
    if (touch && portrait) stageH = Math.max(Math.round(H - Math.min(250, H * 0.32)), 240);
    stage.style.height = stageH + 'px';
    root.style.setProperty('--stageH', stageH + 'px');
    const btn = touch && portrait ? Math.min(96, Math.round(W * 0.23)) : Math.min(88, Math.round(Math.min(W, H) * 0.2));
    root.style.setProperty('--btn', btn + 'px');

    const devW = Math.floor(W * dpr), devH = Math.floor(stageH * dpr);
    let s = Math.floor(Math.min(devW / (CFG.MIN_TILES_W * T), devH / CFG.VIEW_H_MIN));
    s = Math.max(1, s);
    let viewW = Math.floor(devW / s);
    viewW = Math.min(viewW, 30 * T);
    let viewH = U.clamp(Math.floor(devH / s), CFG.VIEW_H_MIN, CFG.VIEW_H_MAX);
    layoutInfo = { s, dpr, viewW, viewH };
    cv.style.width = (viewW * s / dpr) + 'px';
    cv.style.height = (viewH * s / dpr) + 'px';
    if (Boot.game) Boot.game.setView(viewW, viewH);
    else { cv.width = viewW; cv.height = viewH; }

    // Υπόδειξη περιστροφής (μόνο κάθετα σε κινητό, μη επιβλητική)
    if (touch && portrait && !Boot.hintShown && Boot.started) showRotateHint();
  }
  function hudRight() {
    // χώρος για το κουμπί παύσης (CSS px -> λογικά px)
    return Math.ceil(60 * layoutInfo.dpr / layoutInfo.s) + 4;
  }

  function showRotateHint() {
    Boot.hintShown = true;
    const el = $('rotate-hint');
    el.textContent = CFG.TEXT.rotateHint;
    el.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => el.classList.remove('show'), 7000);
    el.onclick = () => el.classList.remove('show');
  }

  // ------------------------------------------------------- Ειδοποιήσεις ----
  function toast(text, iconCanvas, ms) {
    const el = $('toast');
    $('toast-text').textContent = text;
    const ic = $('toast-icon'), x = ic.getContext('2d');
    x.clearRect(0, 0, ic.width, ic.height);
    if (iconCanvas) { ic.style.display = 'block'; x.imageSmoothingEnabled = false; x.drawImage(iconCanvas, 0, 0); } else ic.style.display = 'none';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || 3200);
  }
  function showMessage(t) { $('message-text').textContent = t; $('message').classList.add('show'); }
  function hideMessage() { $('message').classList.remove('show'); }

  // --------------------------------------------------------- Μενού παύσης ---
  function openPause() {
    if (!Boot.game || Boot.game.state === 'done' || $('interlude').classList.contains('show')) return;
    Boot.game.setPaused(true);
    $('vol-music').value = Math.round(Save.data.vol.music * 100);
    $('vol-sfx').value = Math.round(Save.data.vol.sfx * 100);
    $('confirm').classList.remove('show');
    $('pause-menu').classList.add('show');
  }
  function closePause() {
    $('pause-menu').classList.remove('show');
    if (Boot.game) Boot.game.setPaused(false);
  }
  function wireMenu() {
    const T_ = CFG.TEXT;
    $('pm-title').textContent = T_.pause;
    $('pm-music').textContent = T_.music;
    $('pm-sfx').textContent = T_.sfx;
    $('btn-resume').textContent = T_.resume;
    $('btn-restart').textContent = T_.restartHalf;
    $('btn-new').textContent = T_.newGame;
    $('confirm-text').textContent = T_.newGameConfirm;
    $('confirm-yes').textContent = T_.yes;
    $('confirm-no').textContent = T_.no;

    $('pause-btn').addEventListener('click', e => { e.stopPropagation(); GameAudio.sfx('click'); openPause(); });
    $('pause-btn').addEventListener('pointerdown', e => e.stopPropagation());
    $('btn-resume').addEventListener('click', () => { GameAudio.sfx('click'); closePause(); });
    $('btn-restart').addEventListener('click', () => { closePause(); Boot.game.restart(false); });
    $('btn-new').addEventListener('click', () => $('confirm').classList.add('show'));
    $('confirm-no').addEventListener('click', () => $('confirm').classList.remove('show'));
    $('confirm-yes').addEventListener('click', () => {
      Save.reset();
      GameAudio.setVolume('music', Save.data.vol.music); GameAudio.setVolume('sfx', Save.data.vol.sfx);
      closePause();
      Boot.game.loadHalf(Save.data.half, Save.data);
    });
    $('vol-music').addEventListener('input', e => { Save.data.vol.music = e.target.value / 100; GameAudio.setVolume('music', Save.data.vol.music); });
    $('vol-sfx').addEventListener('input', e => { Save.data.vol.sfx = e.target.value / 100; GameAudio.setVolume('sfx', Save.data.vol.sfx); });
    $('vol-sfx').addEventListener('change', () => { GameAudio.sfx('heart'); Save.write(); });
    $('vol-music').addEventListener('change', () => Save.write());
    // να μη "διαρρέουν" τα touch/click του μενού προς το παιχνίδι
    $('pause-menu').addEventListener('pointerdown', e => e.stopPropagation());
  }

  // ---------------------------------------------------- Ροή ημιεπιπέδων ----
  function onComplete(info) {
    const idx = CFG.SEQUENCE.indexOf(info.id);
    const next = CFG.SEQUENCE[idx + 1];
    const best = Save.data.best[info.id] || 0;
    if (info.hearts > best) Save.data.best[info.id] = info.hearts;
    if (next) Save.data.half = next;
    Save.write();
    if (next && Levels[next]) {
      Boot.game.loadHalf(next, Save.data, { cross: true });
      GameAudio.playMusic(Boot.game.def.music);
    } else {
      showLoading();
    }
  }
  function hasNext(id) {
    const n = CFG.SEQUENCE[CFG.SEQUENCE.indexOf(id) + 1];
    return !!(n && Levels[n]);
  }
  // Οθόνη φόρτωσης Επίπεδο 1 -> Επίπεδο 2 (1ος χρόνος -> 2ος χρόνος).
  // Το Επίπεδο 2 δεν υπάρχει ακόμα: στο τέλος εμφανίζεται «Σύντομα...».
  function showLoading() {
    const el = $('interlude'), TT = CFG.TEXT;
    el.innerHTML = '';
    el.style.background = 'linear-gradient(#12040f, #3b0a24)';
    const mk = (cls, txt) => { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt; return d; };
    const years = document.createElement('div');
    years.style.cssText = 'display:flex;gap:14px;align-items:center;font-size:clamp(11px,3.6vw,18px);color:#ff80b8';
    years.innerHTML = '<span style="color:#fff">1</span><span>&#9829;</span><span style="color:#ffd0e2;opacity:.5">2</span>';
    el.appendChild(years);
    el.appendChild(mk('big', TT.loadingTitle));
    const sub = mk('sub', TT.loadingSub);
    el.appendChild(sub);
    const bar = document.createElement('div');
    bar.style.cssText = 'width:min(70vw,360px);height:18px;border:3px solid #fff;padding:2px;box-sizing:border-box';
    const fill = document.createElement('div');
    fill.style.cssText = 'height:100%;width:0%;background:repeating-linear-gradient(90deg,#ff4f82 0 8px,#c2185b 8px 10px)';
    bar.appendChild(fill);
    el.appendChild(bar);
    el.classList.add('show');
    Boot.game.setPaused(true);
    let pct = 0;
    const iv = setInterval(() => {
      pct = Math.min(100, pct + 2 + Math.random() * 3);
      fill.style.width = Math.floor(pct / 5) * 5 + '%';
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          el.innerHTML = '';
          el.appendChild(mk('big', TT.soonTitle));
          el.appendChild(mk('sub', TT.soonSub));
          const b = document.createElement('button');
          b.textContent = TT.replay;
          b.onclick = () => {
            el.classList.remove('show'); el.style.background = '#000';
            Save.data.half = CFG.SEQUENCE[0]; Save.write();
            Boot.game.loadHalf(CFG.SEQUENCE[0], Save.data);
            GameAudio.playMusic(Boot.game.def.music);
            Boot.game.setPaused(false);
          };
          el.appendChild(b);
        }, 500);
      }
    }, 120);
  }
  // (παλιά προσωρινή οθόνη, κρατιέται για χρήση αργότερα)
  function showInterlude(next) {
    const el = $('interlude');
    el.innerHTML = '';
    const mk = (cls, txt) => { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt; return d; };
    el.appendChild(mk('big', next ? 'Σύντομα...' : 'Τέλος'));
    el.appendChild(mk('sub', next ? 'Το επόμενο ημιεπίπεδο ετοιμάζεται!' : ''));
    const b = document.createElement('button');
    b.textContent = 'Παίξε ξανά το Άλσος';
    b.onclick = () => {
      el.classList.remove('show');
      Save.data.half = CFG.SEQUENCE[0]; Save.write();
      Boot.game.loadHalf(CFG.SEQUENCE[0], Save.data);
    };
    el.appendChild(b);
    el.classList.add('show');
    Boot.game.setPaused(true);
  }

  function onSpecial(id, item) {
    const spr = Sprites.items[id];
    toast(item.popup, spr ? spr.c : null, 3800);
  }

  // ------------------------------------------------------------ Εκκίνηση ----
  function init() {
    if (isTouchDevice()) document.body.classList.add('touch');
    window.addEventListener('touchstart', () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); layout(); } }, { once: true, passive: true });
    Save.load();
    GameAudio.init(Save.data.vol);
    Sprites.build();
    Input.initTouch();
    wireMenu();

    const game = new Game(cv, {
      onComplete, special: onSpecial, showMessage, hideMessage, hudRight, hasNext,
      save: () => Save.write()
    });
    Boot.game = game;
    game.debug = params.get('debug') === '1';
    game.god = params.get('god') === '1';
    layout();
    // πάτημα/άγγιγμα στον καμβά (διάλογος sensei)
    cv.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect();
      game.pointer((e.clientX - r.left) * game.viewW / r.width, (e.clientY - r.top) * game.viewH / r.height);
    });
    game.loadHalf(Save.data.half, Save.data);
    if (params.get('tp')) game.teleportToCol(parseInt(params.get('tp'), 10) || 0);
    Boot.ready = true;

    window.addEventListener('resize', () => { clearTimeout(Boot._rt); Boot._rt = setTimeout(layout, 120); });
    window.addEventListener('orientationchange', () => setTimeout(layout, 250));
    document.addEventListener('visibilitychange', () => { if (document.hidden && Boot.started && !game.paused) openPause(); });

    let last = performance.now();
    function frame(now) {
      const dt = (now - last) / 1000; last = now;
      if (Boot.started) {
        if (Input.consumePause()) {
          if ($('pause-menu').classList.contains('show')) closePause(); else openPause();
        }
        game.update(dt);
        updateGuide(now);
      }
      game.render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.__game = game; // βοηθά στον έλεγχο/εντοπισμό σφαλμάτων
  }

  Boot.onStart = function () {
    if (Boot.started) return;
    if (!Boot.game) init();
    Boot.started = true;
    GameAudio.unlock();
    GameAudio.playMusic(Boot.game.def.music);
    Boot.game.setPaused(false);
    Boot.game.startFade(-1, 1.2);
    if (document.body.classList.contains('touch') && document.body.classList.contains('portrait')) showRotateHint();
    showGuide();
  };

  // Οδηγός χειρισμού: φεύγει όταν κινηθεί και πηδήξει (ή μετά από 14 s)
  const guide = { el: null, t0: 0, moved: false, jumped: false };
  function showGuide() {
    const el = guide.el = $('guide');
    if (!el) return;
    const touch = document.body.classList.contains('touch');
    el.innerHTML = touch
      ? 'ΚΡΑΤΑ ΤΑ ΒΕΛΗ ΓΙΑ ΚΙΝΗΣΗ<br>ΠΑΤΑ ΤΟ ΚΟΥΜΠΙ ΓΙΑ ΑΛΜΑ<br>ΜΠΛΕ ΚΟΥΜΠΙ : ΣΚΥΨΙΜΟ'
      : 'A / D Ή ΒΕΛΗ : ΚΙΝΗΣΗ<br>SPACE / W / ΠΑΝΩ ΒΕΛΟΣ : ΑΛΜΑ<br>S / ΚΑΤΩ ΒΕΛΟΣ : ΣΚΥΨΙΜΟ';
    guide.t0 = performance.now(); guide.moved = guide.jumped = false;
    el.classList.add('show');
  }
  function updateGuide(now) {
    if (!guide.el || !guide.el.classList.contains('show')) return;
    if (Input.left || Input.right) guide.moved = true;
    if (Input.jumpHeld) guide.jumped = true;
    if ((guide.moved && guide.jumped) || now - guide.t0 > 14000) guide.el.classList.remove('show');
  }

  // Στήσιμο μετά το πρώτο frame ώστε το intro να ξεκινήσει ομαλά
  window.addEventListener('load', () => setTimeout(init, 30));
})();
