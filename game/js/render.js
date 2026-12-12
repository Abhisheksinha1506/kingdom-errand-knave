const REG_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).REG_DATA;
  const SIM = (typeof window !== 'undefined' ? window : globalThis).REG_SIM;
  const LOC_COLORS = { tavern: '#8a5a2b', market: '#b8860b', forge: '#a33', forest: '#2d6a2d', castle: '#556' };

  const MAP = { mx: 40, my: 70, sx: 2.2, sy: 0.9 };
  const locXY = id => { const l = D.LOCATIONS.find(x => x.id === id); return [MAP.mx + l.x * MAP.sx, MAP.my + l.y * MAP.sy]; };

  function draw(s, cv) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#241c12'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3a2f21'; ctx.fillRect(8, 8, W - 16, H - 16);
    ctx.strokeStyle = '#6b5a3e'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, W - 16, H - 16);

    ctx.fillStyle = '#e8c86a'; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'left';
    ctx.fillText('KINGDOM ERRAND KNAVE — a comic errand tale', 24, 36);

    // roads
    ctx.strokeStyle = '#54452f'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    [['market', 'tavern'], ['market', 'forge'], ['tavern', 'forest'], ['forge', 'forest'], ['market', 'castle'], ['forest', 'castle'], ['tavern', 'castle']].forEach(([a, b]) => {
      const [ax, ay] = locXY(a), [bx, by] = locXY(b); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
    });
    ctx.stroke();

    // location nodes
    D.LOCATIONS.forEach(l => {
      const [x, y] = locXY(l.id), here = s.loc === l.id;
      ctx.fillStyle = LOC_COLORS[l.id] || '#888';
      ctx.beginPath(); ctx.arc(x, y, here ? 23 : 16, 0, Math.PI * 2); ctx.fill();
      if (here) { ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(l.name, x, y + 36);
    });

    // side panel: NPCs at current location
    const px = W - 250;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, 60, 230, 130);
    ctx.strokeStyle = '#6b5a3e'; ctx.strokeRect(px, 60, 230, 130);
    ctx.fillStyle = '#cbb98a'; ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'left';
    const loc = D.LOCATIONS.find(l => l.id === s.loc);
    ctx.fillText(loc.name, px + 10, 78);
    ctx.fillStyle = '#9a8a6a'; ctx.font = '10px Georgia';
    wrap(ctx, loc.desc, px + 10, 94, 210, 13);
    ctx.fillStyle = '#cbb98a'; ctx.font = 'bold 11px Georgia';
    ctx.fillText('Here:', px + 10, 132);
    const npcs = SIM.npcsAt(s, s.loc);
    npcs.forEach((n, i) => {
      const ny = 148 + i * 20;
      const name = D.NPCS[n.id].name + (n.quest ? ' *' : '');
      ctx.fillStyle = n.id === (s.dialog ? s.dialog.npc : null) ? '#ffe9a8' : '#b8a888';
      ctx.fillText((i + 1) + '. ' + name.slice(0, 24), px + 10, ny);
    });
    // search button area when fetch available
    const st = SIM.questState(s);
    if (st === 'fetch' && s.loc === SIM.activeQuest(s).fetchLoc) {
      ctx.fillStyle = '#3d5a2d'; ctx.fillRect(px + 10, 60 + 130 - 30, 210, 22);
      ctx.fillStyle = '#cfe8b0'; ctx.font = '11px Georgia';
      ctx.fillText('E — Search for: ' + D.ITEMS[SIM.activeQuest(s).item].name, px + 16, 60 + 130 - 15);
    }

    // quest tracker bottom-left
    const q = s.ended ? null : SIM.activeQuest(s);
    ctx.fillStyle = '#cbb98a'; ctx.font = '13px Georgia'; ctx.textAlign = 'left';
    ctx.fillText('Quest: ' + (q ? q.name : '— all errands done —'), 24, H - 128);
    ctx.fillStyle = s.chivalry >= 0 ? '#b8d88a' : '#d88a8a';
    ctx.fillText('Chivalry: ' + (s.chivalry >= 0 ? '+' : '') + s.chivalry, 24, H - 110);
    ctx.fillStyle = '#cbb98a';
    ctx.fillText('Satchel: ' + (s.inv.length ? s.inv.map(i => D.ITEMS[i].name).join(', ') : 'empty'), 24, H - 92);
    if (s.ended) { ctx.fillStyle = '#ffd700'; ctx.font = 'bold 15px Georgia'; ctx.fillText('ENDING: ' + s.ending.toUpperCase() + ' — press R', 24, H - 72); }
    // log
    ctx.fillStyle = '#9a8a6a'; ctx.font = '11px monospace';
    s.log.slice(-5).forEach((m, i) => ctx.fillText(m.slice(0, 90), 24, H - 52 + i * 13));

    // dialog panel
    if (s.dialog) {
      const dy = H - 158, dh = 118;
      ctx.fillStyle = 'rgba(10,8,5,0.94)'; ctx.fillRect(20, dy - 18, W - 40, dh);
      ctx.strokeStyle = '#c9a86a'; ctx.strokeRect(20, dy - 18, W - 40, dh);
      const npc = D.NPCS[s.dialog.npc];
      ctx.fillStyle = '#ffd700'; ctx.font = 'bold 14px Georgia';
      ctx.fillText(npc.name, 36, dy);
      ctx.fillStyle = '#e8dcc0'; ctx.font = '13px Georgia';
      wrap(ctx, s.dialog.line, 36, dy + 22, W - 330, 18);
      ctx.font = '13px Georgia';
      s.dialog.options.forEach((o, i) => {
        const oy = dy + 62 + i * 20;
        ctx.fillStyle = i === (s.dialog.sel || 0) ? '#ffe9a8' : '#b8a888';
        ctx.fillText((i + 1) + '. ' + o.label + (o.chivalry ? '  [' + o.chivalry + ']' : ''), 36, oy);
      });
      ctx.fillStyle = '#776'; ctx.font = '10px sans-serif';
      ctx.fillText('1-' + s.dialog.options.length + ' choose · Esc leave', 36, dy + dh - 8);
    } else {
      ctx.fillStyle = '#887'; ctx.font = '12px Georgia';
      ctx.fillText('Click a location to travel · click an NPC (or press 1-9) to talk · E to search', 24, H - 14);
    }
  }

  function wrap(ctx, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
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
    const rel = py - 148;
    if (rel >= 0 && rel / 20 < npcs.length && rel % 20 < 18) return npcs[Math.floor(rel / 20)].id;
    return null;
  }
  function searchAt(cv, py) {
    return py >= 158 && py <= 180; // approx the E-search strip region
  }

  return { draw, locAt, npcRowAt, locXY, MAP };
})();
if (typeof window !== 'undefined') window.REG_RENDER = REG_RENDER;
if (typeof module !== 'undefined') module.exports = REG_RENDER;
