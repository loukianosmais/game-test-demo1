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
    sensei: false,               // λύθηκε το ερώτημα του sensei (για το 1.2)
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
