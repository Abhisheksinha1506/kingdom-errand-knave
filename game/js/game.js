(() => {
  const cv = document.getElementById('game');
  cv.width = Math.min(980, innerWidth - 20); cv.height = Math.min(720, innerHeight - 20);
  const ctx = cv.getContext('2d');
  let s = REG_SIM.newGame();

  function redraw() { REG_RENDER.draw(s, cv); }

  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    if (s.ended) { if (py > cv.height - 90) { s = REG_SIM.newGame(); } redraw(); return; }
    // dialog options first (bottom panel)
    if (s.dialog) {
      const dy = cv.height - 158;
      const idx = Math.floor((py - (dy + 62)) / 20);
      if (idx >= 0 && idx < s.dialog.options.length && py > dy + 55 && py < dy + 62 + s.dialog.options.length * 20) {
        const res = REG_SIM.choose(s, s.dialog.options[idx].key);
        if (res && res.line) s.dialog.line = res.line; // rumor swap
      }
      redraw(); return;
    }
    const lid = REG_RENDER.locAt(px, py);
    if (lid) { REG_SIM.travel(s, lid); redraw(); return; }
    const nid = REG_RENDER.npcRowAt(cv, s, py);
    if (nid) { REG_SIM.talkTo(s, nid); redraw(); return; }
    // search strip
    const st = REG_SIM.questState(s);
    if (st === 'fetch' && s.loc === REG_SIM.activeQuest(s).fetchLoc && py >= 158 && py <= 182) {
      REG_SIM.pickup(s); redraw();
    }
  });

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (s.ended && (k === 'r' || k === 'enter')) { s = REG_SIM.newGame(); redraw(); return; }
    if (s.dialog) {
      const n = parseInt(k);
      if (n >= 1 && n <= s.dialog.options.length) {
        const res = REG_SIM.choose(s, s.dialog.options[n - 1].key);
        if (res && res.line && res.stay) { s.dialog.line = res.line; }
      } else if (k === 'escape') REG_SIM.choose(s, 'leave');
      redraw(); return;
    }
    if (k === 'e') {
      const st = REG_SIM.questState(s);
      if (st === 'fetch') REG_SIM.pickup(s);
      redraw(); return;
    }
    const npcs = REG_SIM.npcsAt(s, s.loc);
    const n = parseInt(k);
    if (n >= 1 && n <= npcs.length) { REG_SIM.talkTo(s, npcs[n - 1].id); redraw(); }
  });

  redraw();
})();
