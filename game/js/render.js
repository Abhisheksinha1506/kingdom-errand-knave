// Kingdom Errand Knave — canvas renderer.
// The kingdom is a hand-inked parchment map: winding dirt roads between five
// illustrated places (tavern, market stalls, forge, forest, castle), with the
// knave standing at the current one. A wooden notice board on the right lists
// who is here; a scroll at the bottom holds the current errand, the
// chivalry scale, the satchel and the travel log. Conversations open in a
// framed panel with a portrait of the speaker; each answer is drawn as a row
// exactly where game.js reads the click. game.js redraws only after input,
// so the picture is still between moves.
//
// The map positions, the notice-board rows and the hit tests are the same as
// before, because game.js uses them to read clicks.
const REG_RENDER = (() => {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const D = G.REG_DATA;
  const SIM = G.REG_SIM;
  const FONT = "Georgia,'Times New Roman',serif";
  const INK = '#2b1d0e';
  const GOLD = '#ffd54f';
  const LOC_COLORS = { tavern: '#8a5a2b', market: '#b8860b', forge: '#a33', forest: '#2d6a2d', castle: '#556' };
  const ROADS = [['market', 'tavern'], ['market', 'forge'], ['tavern', 'forest'], ['forge', 'forest'], ['market', 'castle'], ['forest', 'castle'], ['tavern', 'castle']];
  const PORTRAIT = { marta: ['#7b5ea7', '#d9d9d9', 'shawl'], borin: ['#6d4c41', '#8d5524', 'beard'], sister: ['#3e2723', '#5d4037', 'hood'], king: ['#b71c1c', '#ffd54f', 'crown'], taverner: ['#8a5a2b', '#bf360c', 'apron'], guard: ['#546e7a', '#90a4ae', 'helm'], hermit: ['#5d4037', '#bdbdbd', 'beard'] };

  const MAP = { mx: 40, my: 70, sx: 2.2, sy: 0.9 };
  const locXY = id => { const l = D.LOCATIONS.find(x => x.id === id); return [MAP.mx + l.x * MAP.sx, MAP.my + l.y * MAP.sy]; };
  const NPC_TOP = 148, NPC_ROW = 20;               // notice-board rows read by npcRowAt()
  const DIALOG_FROM_BOTTOM = 158, OPTION_TOP = 62, OPTION_ROW = 20;   // dialog rows read by game.js

  let ctx = null;
  const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
  const rnd = n => FX.rnd(n);

  // ---------- parchment and map ----------
  function parchment(x, y, w, h, seed) {
    FX.box(ctx, x, y, w, h, 6); ctx.fillStyle = FX.fade(ctx, x, y, x + w, y + h, ['#f1dfb4', '#e8d09a', '#d9bb7c']); ctx.fill();
    ctx.save(); FX.box(ctx, x, y, w, h, 6); ctx.clip();
    for (let i = 0; i < 70; i++) { ctx.fillStyle = i % 2 ? 'rgba(120,80,30,.06)' : 'rgba(255,255,255,.08)'; FX.disc(ctx, x + rnd(seed + i) * w, y + rnd(seed + i * 3) * h, 10 + rnd(seed + i * 5) * 40, 6 + rnd(seed + i * 7) * 20); ctx.fill(); }
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(110,70,20,.35)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.restore();
    FX.box(ctx, x, y, w, h, 6); ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  function road(a, b, i) {
    const [ax, ay] = locXY(a), [bx, by] = locXY(b), mx = (ax + bx) / 2 + (rnd(i) - 0.5) * 60, my = (ay + by) / 2 + (rnd(i * 3) - 0.5) * 40;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by);
    ctx.strokeStyle = 'rgba(90,60,25,.45)'; ctx.lineWidth = 13; ctx.stroke();
    ctx.strokeStyle = '#c9a466'; ctx.lineWidth = 9; ctx.stroke();
    ctx.setLineDash([2, 9]); ctx.strokeStyle = 'rgba(90,60,25,.5)'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  function scenery(W, H) {
    for (let i = 0; i < 26; i++) {
      const x = 30 + rnd(i * 7 + 3) * (W - 320), y = 60 + rnd(i * 11 + 5) * 400;
      if (D.LOCATIONS.some(l => { const [lx, ly] = locXY(l.id); return Math.hypot(lx - x, ly - y) < 70; })) continue;
      if (i % 3 === 0) { ctx.strokeStyle = 'rgba(90,60,25,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 10, y + 4); ctx.lineTo(x, y - 8); ctx.lineTo(x + 10, y + 4); ctx.stroke(); }   // hills
      else { FX.disc(ctx, x, y, 6); ctx.fillStyle = 'rgba(60,100,40,.55)'; ctx.fill(); ctx.strokeStyle = 'rgba(60,40,20,.5)'; ctx.lineWidth = 1; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 11); ctx.stroke(); }
    }
    // compass rose
    const cx = W - 300, cy = 420;
    if (cx > 480) {
      ctx.save(); ctx.translate(cx, cy);
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); FX.poly(ctx, [0, -26, 6, -4, -6, -4]); fill(i % 2 ? '#e8d09a' : '#8d6e3f', 1.2); }
      FX.text(ctx, 'N', 0, -30, { size: 12, weight: 700, font: FONT, color: INK });
      ctx.restore();
    }
  }
  const ICON = {
    tavern(x, y) {
      FX.box(ctx, x - 22, y - 10, 44, 26, 2); fill('#c89b5e');
      ctx.strokeStyle = 'rgba(43,29,14,.5)'; ctx.lineWidth = 1; for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 10); ctx.lineTo(x + dx, y + 16); ctx.stroke(); }
      FX.poly(ctx, [x - 28, y - 8, x, y - 30, x + 28, y - 8]); fill('#8a5a2b');
      FX.box(ctx, x - 5, y + 2, 10, 14, 2); fill('#5d3a1a', 1.5);
      FX.box(ctx, x + 10, y - 4, 8, 7, 1); fill('#ffe082', 1.2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 22, y - 6); ctx.lineTo(x + 32, y - 6); ctx.stroke();
      FX.box(ctx, x + 26, y - 4, 10, 9, 2); fill('#ffd54f', 1.2);                                         // hanging sign
    },
    market(x, y) {
      for (const [dx, c] of [[-18, '#c62828'], [6, '#1565c0'], [26, '#2e7d32']]) {
        FX.box(ctx, x + dx - 10, y - 2, 20, 16, 1); fill('#c89b5e', 1.5);
        FX.poly(ctx, [x + dx - 13, y - 2, x + dx - 9, y - 14, x + dx + 9, y - 14, x + dx + 13, y - 2]); fill(c, 1.5);
        ctx.fillStyle = '#fafafa'; ctx.fillRect(x + dx - 3, y - 14, 4, 12);
      }
      FX.disc(ctx, x - 20, y + 10, 4); fill('#ff7043', 1); FX.disc(ctx, x + 6, y + 10, 4); fill('#ffca28', 1);
    },
    forge(x, y) {
      FX.box(ctx, x - 22, y - 12, 44, 28, 2); fill('#7b6a5a');
      ctx.strokeStyle = 'rgba(43,29,14,.4)'; ctx.lineWidth = 1; for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.moveTo(x - 22, y - 4 + r * 8); ctx.lineTo(x + 22, y - 4 + r * 8); ctx.stroke(); }
      FX.box(ctx, x + 8, y - 28, 9, 18, 1); fill('#5d4037', 1.5);
      for (let i = 0; i < 3; i++) { FX.disc(ctx, x + 14 + i * 5, y - 34 - i * 8, 4 + i * 2); ctx.fillStyle = 'rgba(120,120,120,.4)'; ctx.fill(); }
      FX.box(ctx, x - 14, y, 14, 16, 2); fill('#ff7043', 1.5); FX.glow(ctx, x - 7, y + 8, 16, '#ff9800', 0.5);
      FX.poly(ctx, [x - 30, y + 20, x - 14, y + 20, x - 16, y + 24, x - 28, y + 24]); fill('#37474f', 1.2);     // anvil
    },
    forest(x, y) {
      for (const [dx, dy, s] of [[-18, 4, 1], [16, 6, 0.9], [0, -6, 1.2], [-6, 12, 0.8], [24, -4, 0.8]]) {
        FX.box(ctx, x + dx - 2, y + dy + 6 * s, 4, 10 * s, 1); fill('#5d4037', 1);
        FX.poly(ctx, [x + dx, y + dy - 22 * s, x + dx + 12 * s, y + dy + 8 * s, x + dx - 12 * s, y + dy + 8 * s]); fill(s > 1 ? '#2e7d32' : '#388e3c', 1.5);
      }
    },
    castle(x, y) {
      FX.box(ctx, x - 26, y - 12, 52, 28, 1); fill('#9e9e9e');
      for (const dx of [-30, 20]) { FX.box(ctx, x + dx, y - 26, 12, 42, 1); fill('#8d8d8d'); for (let i = 0; i < 3; i++) ctx.fillStyle = INK, ctx.fillRect(x + dx + i * 4, y - 30, 3, 4); FX.poly(ctx, [x + dx - 1, y - 26, x + dx + 6, y - 38, x + dx + 13, y - 26]); fill('#1565c0', 1.5); }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = INK; ctx.fillRect(x - 24 + i * 9, y - 16, 5, 4); }
      ctx.beginPath(); ctx.moveTo(x - 7, y + 16); ctx.lineTo(x - 7, y + 4); ctx.arc(x, y + 4, 7, Math.PI, 0); ctx.lineTo(x + 7, y + 16); ctx.closePath(); fill('#5d3a1a', 1.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y - 30); ctx.stroke();
      FX.poly(ctx, [x, y - 30, x + 12, y - 26, x, y - 22]); fill('#c62828', 1.2);
    },
  };
  function knave(x, y) {
    FX.shadow(ctx, x, y + 14, 10, 3, 0.4);
    FX.box(ctx, x - 6, y - 6, 12, 18, 4); fill('#c62828', 1.5);
    FX.poly(ctx, [x - 6, y - 4, x + 6, y - 4, x + 6, y + 4, x - 6, y + 4]); ctx.fillStyle = '#ffd54f'; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1;
    FX.disc(ctx, x, y - 12, 6); fill('#f1c9a5', 1.5);
    FX.poly(ctx, [x - 7, y - 15, x + 7, y - 15, x + 10, y - 24, x, y - 19, x - 10, y - 24]); fill('#2e7d32', 1.5);       // jester cap
    FX.disc(ctx, x + 10, y - 24, 2.2); fill(GOLD, 1); FX.disc(ctx, x - 10, y - 24, 2.2); fill(GOLD, 1);
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 9, y + 10); ctx.lineTo(x + 13, y - 8); ctx.stroke();
  }
  function place(l, s, quest) {
    const [x, y] = locXY(l.id), here = s.loc === l.id;
    const wanted = quest && !s.ended && ((SIM.questState(s) === 'fetch' && quest.fetchLoc === l.id) || (SIM.questState(s) !== 'fetch' && quest.giverLoc === l.id));
    FX.disc(ctx, x, y + 8, 30, 14); ctx.fillStyle = here ? 'rgba(255,213,79,.45)' : 'rgba(120,80,30,.18)'; ctx.fill();
    if (here) { ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); FX.disc(ctx, x, y + 8, 33, 16); ctx.stroke(); ctx.setLineDash([]); }
    ICON[l.id] ? ICON[l.id](x, y) : (FX.disc(ctx, x, y, 16), fill(LOC_COLORS[l.id] || '#888'));
    const tw = Math.max(80, l.name.length * 7 + 16);
    FX.box(ctx, x - tw / 2, y + 26, tw, 18, 4); fill(here ? '#fff3c4' : '#f4e4bc', 1.5);
    FX.text(ctx, l.name, x, y + 39, { size: 11, weight: 700, font: FONT, color: INK });
    if (wanted) { FX.text(ctx, '!', x + 28, y - 18, { size: 22, weight: 900, font: FONT, color: '#c62828', line: '#fff3c4', width: 4 }); }
    if (here) knave(x - 36, y + 2);
  }

  // ---------- panels ----------
  function board(s, W) {
    const pw = 200, px = W - pw - 10, py = 60, ph = 130;               // narrower than before so the market icon stays visible
    FX.box(ctx, px - 6, py - 6, pw + 12, ph + 12, 6); fill('#6d4c2a', 2.5);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px - 6, py - 6 + i * (ph + 12) / 4, pw + 12, 1.5); }
    FX.box(ctx, px, py, pw, ph, 3); ctx.fillStyle = '#f4e4bc'; ctx.fill();
    for (const [dx, dy] of [[6, 6], [pw - 6, 6], [6, ph - 6], [pw - 6, ph - 6]]) { FX.disc(ctx, px + dx, py + dy, 2.5); fill('#9e9e9e', 1); }
    const loc = D.LOCATIONS.find(l => l.id === s.loc);
    FX.text(ctx, loc.name, px + 12, py + 19, { size: 13, weight: 700, font: FONT, color: INK, align: 'left' });
    ctx.font = `italic 10px ${FONT}`; ctx.fillStyle = '#6d4c2a'; ctx.textAlign = 'left'; wrap(loc.desc, px + 12, py + 34, pw - 24, 12);
    FX.text(ctx, 'Here:', px + 12, py + 74, { size: 11, weight: 700, font: FONT, color: '#6d4c2a', align: 'left' });
    const npcs = SIM.npcsAt(s, s.loc), talking = s.dialog ? s.dialog.npc : null;
    npcs.forEach((n, i) => {
      const top = NPC_TOP + i * NPC_ROW;
      if (top + 18 > py + ph + 60) return;
      const on = n.id === talking;
      FX.box(ctx, px + 8, top, pw - 16, 18, 4); fill(on ? '#ffe082' : n.quest ? '#fff3c4' : 'rgba(255,255,255,.55)', 1.2);
      FX.text(ctx, `${i + 1}. ${D.NPCS[n.id].name}`, px + 16, top + 13, { size: 11, weight: on ? 700 : 400, font: FONT, color: INK, align: 'left', fit: pw - 48 });
      if (n.quest) FX.text(ctx, '!', px + pw - 18, top + 14, { size: 14, weight: 900, font: FONT, color: '#c62828' });
    });
    const st = SIM.questState(s);
    if (st === 'fetch' && s.loc === SIM.activeQuest(s).fetchLoc) {
      // game.js reads a search click at y 158-182 only where no name row is, so with one
      // name the button sits in that free strip; with more, E is the only way and the
      // hint goes under the board.
      const name = D.ITEMS[SIM.activeQuest(s).item].name, free = npcs.length <= 1, by = free ? NPC_TOP + NPC_ROW - 1 : py + ph + 10;
      FX.box(ctx, px + 8, by, pw - 16, free ? 16 : 22, 5); fill('#558b2f', 1.5);
      FX.text(ctx, `${free ? 'Search' : 'Press E to search'} for: ${name}`, px + pw / 2, by + (free ? 12 : 15), { size: 11, weight: 700, font: FONT, color: '#f1f8e9', fit: pw - 26 });
    }
  }
  function itemIcon(id, x, y) {
    if (id === 'loaf') { FX.disc(ctx, x, y, 11, 7); fill('#d7a24a', 1.5); ctx.strokeStyle = INK; ctx.lineWidth = 1; for (const d of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(x + d - 2, y - 4); ctx.lineTo(x + d + 2, y + 2); ctx.stroke(); } }
    else if (id === 'horseshoe') { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y + 2, 8, Math.PI * 0.95, Math.PI * 2.05, true); ctx.stroke(); ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 3.5; ctx.stroke(); }
    else if (id === 'royal_herb') { ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x, y - 8); ctx.stroke(); for (const d of [-1, 1]) { FX.disc(ctx, x + d * 5, y - 2, 5, 2.5); fill('#66bb6a', 1); } FX.disc(ctx, x, y - 9, 3); fill('#ab47bc', 1); }
    else { FX.box(ctx, x - 10, y - 7, 20, 14, 2); fill('#fff8e1', 1.5); FX.poly(ctx, [x - 10, y - 7, x, y + 1, x + 10, y - 7]); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); FX.disc(ctx, x, y + 1, 3); fill('#c62828', 1); }
  }
  function scroll(s, W, H) {
    const x = 18, y = H - 146, w = W - 36, h = 132;
    parchment(x, y, w, h, 77);
    for (const ex of [x, x + w]) { FX.box(ctx, ex - 8, y - 4, 16, h + 8, 8); fill('#8d6e3f', 2); }
    const q = s.ended ? null : SIM.activeQuest(s);
    FX.text(ctx, 'Errand:', x + 18, y + 22, { size: 13, weight: 700, font: FONT, color: '#6d4c2a', align: 'left' });
    FX.text(ctx, q ? q.name : '— all errands done —', x + 78, y + 22, { size: 14, weight: 700, font: FONT, color: INK, align: 'left' });
    if (q && !s.ended) {
      const st = SIM.questState(s), steps = st === 'fetch' ? `Find it at ${D.LOCATIONS.find(l => l.id === q.fetchLoc).name}` : st === 'deliver' || st === 'return' ? `Bring it to ${D.NPCS[q.giver].name}` : `Speak with ${D.NPCS[q.giver].name}`;
      FX.text(ctx, steps, x + 78, y + 38, { size: 11, weight: 400, font: FONT, color: '#6d4c2a', align: 'left' });
    }
    // chivalry scale
    const cx = x + 18, cy = y + 60, cwid = 180, v = Math.max(-5, Math.min(5, s.chivalry));
    FX.text(ctx, 'Chivalry', cx, cy, { size: 12, weight: 700, font: FONT, color: '#6d4c2a', align: 'left' });
    FX.box(ctx, cx + 62, cy - 10, cwid, 12, 6); ctx.fillStyle = FX.fade(ctx, cx + 62, 0, cx + 62 + cwid, 0, ['#c62828', '#e8d09a', '#2e7d32']); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    const mxp = cx + 62 + cwid / 2 + v / 5 * (cwid / 2 - 6);
    FX.poly(ctx, [mxp, cy + 1, mxp - 6, cy + 9, mxp + 6, cy + 9]); fill(GOLD, 1.5);
    FX.text(ctx, (s.chivalry >= 0 ? '+' : '') + s.chivalry, cx + 62 + cwid + 22, cy, { size: 14, weight: 900, font: FONT, color: s.chivalry >= 0 ? '#2e7d32' : '#c62828' });
    // satchel
    FX.text(ctx, 'Satchel', cx, cy + 30, { size: 12, weight: 700, font: FONT, color: '#6d4c2a', align: 'left' });
    if (!s.inv.length) FX.text(ctx, 'empty', cx + 62, cy + 30, { size: 11, weight: 400, font: FONT, color: '#8d6e3f', align: 'left' });
    s.inv.forEach((it, i) => { const ix = cx + 74 + i * 110; FX.box(ctx, ix - 12, cy + 16, 24, 22, 5); fill('rgba(255,255,255,.5)', 1.2); itemIcon(it, ix, cy + 27); FX.text(ctx, D.ITEMS[it].name, ix + 16, cy + 31, { size: 11, weight: 400, font: FONT, color: INK, align: 'left' }); });
    // log
    const lx = Math.max(x + 330, x + w * 0.45), lw = x + w - 18 - lx;
    FX.text(ctx, 'Travel log', lx, y + 22, { size: 12, weight: 700, font: FONT, color: '#6d4c2a', align: 'left' });
    s.log.slice(-5).forEach((m, i) => FX.text(ctx, '· ' + m, lx, y + 42 + i * 16, { size: 11, weight: 400, font: FONT, color: i === Math.min(4, s.log.length - 1) ? INK : '#6d4c2a', align: 'left', fit: lw }));
    if (s.ended) {
      FX.text(ctx, `ENDING: ${s.ending.toUpperCase()}`, cx, y + h - 12, { size: 14, weight: 900, font: FONT, color: '#b8860b', align: 'left' });
    } else if (!s.dialog) FX.text(ctx, 'Click a location to travel · click a name (or 1-9) to talk · E to search', x + w / 2, y + h - 8, { size: 11, weight: 400, font: FONT, color: '#8d6e3f', fit: w - 40 });
  }
  function portrait(id, x, y) {
    const [cloth, hair, kind] = PORTRAIT[id] || ['#6d4c41', '#5d4037', ''];
    FX.box(ctx, x - 34, y - 34, 68, 76, 8); fill('#e8d09a', 2); ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; FX.box(ctx, x - 30, y - 30, 60, 68, 6); ctx.stroke();
    ctx.save(); FX.box(ctx, x - 30, y - 30, 60, 68, 6); ctx.clip();
    FX.disc(ctx, x, y + 40, 28, 22); fill(cloth, 2);
    if (kind === 'hood') { FX.disc(ctx, x, y - 2, 20, 22); fill(cloth, 2); }
    FX.disc(ctx, x, y, 14, 16); fill('#f1c9a5', 2);
    for (const d of [-5, 5]) { FX.disc(ctx, x + d, y - 2, 1.8, 2.4); ctx.fillStyle = INK; ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y + 6, 4, 0.3, Math.PI - 0.3); ctx.stroke();
    if (kind === 'beard') { ctx.beginPath(); ctx.moveTo(x - 13, y + 2); ctx.quadraticCurveTo(x, y + 26, x + 13, y + 2); ctx.quadraticCurveTo(x, y + 12, x - 13, y + 2); fill(hair, 1.5); }
    if (kind === 'crown') { FX.poly(ctx, [x - 13, y - 12, x - 13, y - 24, x - 7, y - 18, x, y - 27, x + 7, y - 18, x + 13, y - 24, x + 13, y - 12]); fill(GOLD, 1.5); }
    else if (kind === 'helm') { ctx.beginPath(); ctx.arc(x, y - 4, 16, Math.PI, 0); ctx.closePath(); fill(hair, 2); }
    else if (kind === 'shawl') { ctx.beginPath(); ctx.arc(x, y - 4, 15, Math.PI * 1.05, -0.05); ctx.closePath(); fill(hair, 1.5); }
    else if (kind !== 'hood') { ctx.beginPath(); ctx.arc(x, y - 6, 14, Math.PI * 1.05, -0.05); ctx.closePath(); fill(hair, 1.5); }
    if (kind === 'apron') { FX.box(ctx, x - 10, y + 22, 20, 14, 2); fill('#fafafa', 1.2); }
    ctx.restore();
  }
  function dialog(s, W, H) {
    const dy = H - DIALOG_FROM_BOTTOM, top = dy - 30, h = DIALOG_FROM_BOTTOM + 30 - 12;
    FX.box(ctx, 14, top, W - 28, h, 10); fill('rgba(30,20,10,.95)', 2.5);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; FX.box(ctx, 20, top + 6, W - 40, h - 12, 7); ctx.stroke();
    const npc = D.NPCS[s.dialog.npc];
    portrait(s.dialog.npc, 64, top + 52);
    const tx = 112;
    FX.text(ctx, npc.name, tx, dy - 6, { size: 15, weight: 700, font: FONT, color: GOLD, align: 'left' });
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#f3e5c8'; ctx.textAlign = 'left'; wrap(s.dialog.line, tx, dy + 13, W - tx - 40, 16);
    s.dialog.options.forEach((o, i) => {
      const ry = dy + OPTION_TOP + i * OPTION_ROW, sel = i === (s.dialog.sel || 0);
      FX.box(ctx, tx - 6, ry, Math.min(W - tx - 30, 520), OPTION_ROW - 2, 5); fill(sel ? 'rgba(255,213,79,.22)' : 'rgba(255,255,255,.07)', 1.2);
      FX.text(ctx, `${i + 1}. ${o.label}`, tx + 4, ry + 13, { size: 12, weight: sel ? 700 : 400, font: FONT, color: sel ? '#ffe9a8' : '#d7c7a3', align: 'left' });
      if (o.chivalry) FX.text(ctx, o.chivalry, tx + Math.min(W - tx - 30, 520) - 26, ry + 13, { size: 12, weight: 900, font: FONT, color: String(o.chivalry).startsWith('+') ? '#9ccc65' : '#ef5350' });
    });
    FX.text(ctx, `1-${s.dialog.options.length} choose · Esc leave`, W - 34, top + h - 12, { size: 10, weight: 400, font: FONT, color: '#a1887f', align: 'right' });
  }
  function ending(s, W, H) {
    ctx.fillStyle = 'rgba(30,20,10,.5)'; ctx.fillRect(0, 0, W, H - 150);
    const w = Math.min(520, W - 40), x = W / 2 - w / 2, y = 120;
    parchment(x, y, w, 190, 31);
    const hero = s.ending === 'hero';
    FX.text(ctx, hero ? 'A True Hero!' : 'A Lovable Scoundrel', W / 2, y + 56, { size: 34, weight: 700, font: FONT, color: hero ? '#2e7d32' : '#8d3a1a', line: '#fff3c4', width: 4 });
    const text = SIM.endingText ? SIM.endingText(s) : '';
    ctx.font = `italic 14px ${FONT}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; wrap(String(text || ''), W / 2, y + 90, w - 50, 18, true);
    FX.text(ctx, `Chivalry ${(s.chivalry >= 0 ? '+' : '') + s.chivalry}`, W / 2, y + 150, { size: 15, weight: 700, font: FONT, color: '#6d4c2a' });
    FX.box(ctx, W / 2 - 150, H - 84, 300, 30, 15); fill('#b8860b', 2);
    FX.text(ctx, 'Click here or press R to play again', W / 2, H - 64, { size: 13, weight: 700, font: FONT, color: '#fff8e1' });
  }

  function draw(s, cv) {
    ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    FX.view.x = 0; FX.view.y = 0; FX.view.w = W; FX.view.h = H; FX.view.k = 1;
    ctx.fillStyle = '#3a2a18'; ctx.fillRect(0, 0, W, H);
    parchment(8, 8, W - 16, H - 16, 5);
    // title cartouche
    FX.box(ctx, 18, 14, Math.min(560, W - 36), 34, 6); fill('#6d4c2a', 2);
    FX.text(ctx, 'KINGDOM ERRAND KNAVE', 34, 38, { size: 19, weight: 700, font: FONT, color: GOLD, align: 'left', line: INK, width: 3 });
    if (W > 520) FX.text(ctx, 'a comic errand tale', 322, 37, { size: 13, weight: 400, font: FONT, color: '#f1dfb4', align: 'left' });
    scenery(W, H);
    ROADS.forEach(([a, b], i) => road(a, b, i));
    const q = s.ended ? null : SIM.activeQuest(s);
    D.LOCATIONS.forEach(l => place(l, s, q));
    board(s, W);
    scroll(s, W, H);
    if (s.dialog) dialog(s, W, H);
    if (s.ended) ending(s, W, H);
  }

  function wrap(text, x, y, maxW, lh) {
    const words = String(text).split(' '); let line = '', yy = y;
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
      else line = t;
    }
    ctx.fillText(line, x, yy);
  }

  // hit tests (canvas pixel coords)
  function locAt(px, py) {
    for (const l of D.LOCATIONS) {
      const [x, y] = locXY(l.id);
      if (Math.hypot(px - x, py - y) < 26) return l.id;
    }
    return null;
  }
  function npcRowAt(cv, s, py) {
    const npcs = SIM.npcsAt(s, s.loc);
    const rel = py - NPC_TOP;
    if (rel >= 0 && rel / NPC_ROW < npcs.length && rel % NPC_ROW < 18) return npcs[Math.floor(rel / NPC_ROW)].id;
    return null;
  }

  return { draw, locAt, npcRowAt, locXY, MAP };
})();
if (typeof window !== 'undefined') window.REG_RENDER = REG_RENDER;
if (typeof module !== 'undefined') module.exports = REG_RENDER;
