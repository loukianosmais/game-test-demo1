/* ==========================================================================
   save.js — Αποθήκευση προόδου στον browser (localStorage).
   Αν το localStorage δεν είναι διαθέσιμο (π.χ. ιδιωτική περιήγηση), το
   παιχνίδι δουλεύει κανονικά, απλά χωρίς αποθήκευση.
   ========================================================================== */
(function () {
  const defaults = () => ({
    half: CFG.SEQUENCE[0],       // ποιο ημιεπίπεδο παίζει τώρα
    found: {},                   // special items που βρέθηκαν { id: true }
    best: {},                    // καλύτερο σκορ καρδιών ανά ημιεπίπεδο
    proctor: { solved: false, wrong: [] },   // γρίφος επιτηρητή (2.1)
    sensei: { solved: false, wrong: [] },   // ερώτημα sensei (1.2): λύθηκε; ποιες λάθος απαντήσεις δοκιμάστηκαν
    vol: { music: CFG.AUDIO.music, sfx: CFG.AUDIO.sfx }
  });
  const Save = {
    data: defaults(),
    load() {
      try {
        const raw = localStorage.getItem(CFG.SAVE_KEY);
        if (raw) {
          const d = JSON.parse(raw);
          this.data = Object.assign(defaults(), d);
          this.data.vol = Object.assign(defaults().vol, d.vol || {});
          if (!CFG.SEQUENCE.includes(this.data.half)) this.data.half = CFG.SEQUENCE[0];
          const sn = this.data.sensei;
          this.data.sensei = (sn && typeof sn === 'object') ? { solved: !!sn.solved, wrong: Array.isArray(sn.wrong) ? sn.wrong.filter(n => n >= 0 && n < 4) : [] } : { solved: !!sn, wrong: [] };
        }
      } catch (e) { this.data = defaults(); }
      return this.data;
    },
    write() {
      try { localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* αγνόησε */ }
    },
    // νέο παιχνίδι: σβήνει την πρόοδο αλλά κρατά τις ρυθμίσεις ήχου
    reset() {
      const vol = this.data.vol;
      this.data = defaults();
      this.data.vol = vol;
      this.write();
    }
  };
  window.Save = Save;
})();
