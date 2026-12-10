/* ==========================================================================
   input.js — Πληκτρολόγιο και touch (μεγάλα ημιδιαφανή κουμπιά).
   ========================================================================== */
(function () {
  const I = {
    left: false, right: false, jumpHeld: false, down: false,
    jumpEdge: false,      // true μόνο στο πρώτο πάτημα (καταναλώνεται από τη μηχανή)
    pauseEdge: false, enabled: true
  };
  const keys = {};
  const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], DOWN = ['ArrowDown', 'KeyS'];
  const JUMP = ['Space', 'ArrowUp', 'KeyW'];

  function recompute() {
    const touchL = I._touch.left, touchR = I._touch.right, touchJ = I._touch.jump;
    I.down = DOWN.some(k => keys[k]) || I._touch.duck;
    I.left = LEFT.some(k => keys[k]) || touchL;
    I.right = RIGHT.some(k => keys[k]) || touchR;
    const j = JUMP.some(k => keys[k]) || touchJ;
    if (j && !I.jumpHeld) I.jumpEdge = true;
    I.jumpHeld = j;
  }
  I._touch = { left: false, right: false, jump: false, duck: false };

  window.addEventListener('keydown', e => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { I.pauseEdge = true; return; }
    keys[e.code] = true; recompute();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; recompute(); });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; I._touch = { left: false, right: false, jump: false, duck: false }; recompute(); });

  // ---- Touch: κάθε δάχτυλο αντιστοιχίζεται στο κουμπί που βρίσκεται από κάτω του ----
  const pointers = new Map();
  function buttonAt(x, y) {
    const els = document.querySelectorAll('#touch-controls [data-key]');
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const pad = 10;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return el.dataset.key;
    }
    return null;
  }
  function refresh() {
    const t = { left: false, right: false, jump: false, duck: false };
    for (const k of pointers.values()) if (k) t[k] = true;
    I._touch = t;
    document.querySelectorAll('#touch-controls [data-key]').forEach(el => el.classList.toggle('down', !!t[el.dataset.key]));
    recompute();
  }
  I.initTouch = function () {
    const root = document.getElementById('touch-controls');
    root.addEventListener('pointerdown', e => {
      e.preventDefault();
      pointers.set(e.pointerId, buttonAt(e.clientX, e.clientY));
      try { root.setPointerCapture(e.pointerId); } catch (_) {}
      refresh();
    });
    root.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, buttonAt(e.clientX, e.clientY));
      refresh();
    });
    const up = e => { pointers.delete(e.pointerId); refresh(); };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('lostpointercapture', up);
    // να μην κάνει zoom / scroll / μενού κρατήματος το κινητό
    ['touchstart', 'touchmove', 'gesturestart', 'contextmenu'].forEach(ev =>
      document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('#game-root') && !e.target.closest('#pause-menu, #interlude, #pause-btn, #rotate-hint')) e.preventDefault(); }, { passive: false }));
  };

  I.consumeJump = function () { const v = I.jumpEdge; I.jumpEdge = false; return v; };
  I.consumePause = function () { const v = I.pauseEdge; I.pauseEdge = false; return v; };
  I.clear = function () {
    for (const k in keys) keys[k] = false;
    pointers.clear(); I._touch = { left: false, right: false, jump: false, duck: false };
    I.left = I.right = I.jumpHeld = I.down = false; I.jumpEdge = false;
    document.querySelectorAll('#touch-controls [data-key]').forEach(el => el.classList.remove('down'));
  };

  window.Input = I;
})();
