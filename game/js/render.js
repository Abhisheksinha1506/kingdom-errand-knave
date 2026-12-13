const REG_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).REG_DATA;
  const SIM = (typeof window !== 'undefined' ? window : globalThis).REG_SIM;
  const FX = (typeof window !== 'undefined' ? window : globalThis).FX;
  const LOC_COLORS = { tavern: '#8a5a2b', market: '#b8860b', forge: '#a33', forest: '#2d6a2d', castle: '#556' };

  const MAP = { mx: 40, my: 70, sx: 2.2, sy: 0.9 };
  const locXY = id => { const l = D.LOCATIONS.find(x => x.id === id); return [MAP.mx + l.x * MAP.sx, MAP.my + l.y * MAP.sy]; };

  // decorative scatter seeded per location id (stable)
  const scatter = {};
  for (const l of D.LOCATIONS) {
    scatter[l.id] = [];
    let seed = l.id.length * 131 + l.x;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 10; i++) scatter[l.id].push({ dx: (rnd() - 0.5) * 130, dy: (rnd() - 0.5) * 100, r: 3 + rnd() * 5, k: (rnd() * 3) | 0 });
  }

  function parchment(ctx, x, y, w, h, r) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#f2e3c1'); g.addColorStop(1, '#e0c999');
    FX.roundRect(ctx, x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#6b5a3e'; ctx.lineWidth = 2.5; ctx.stroke();
    // inner border
    FX.roundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(2, r - 3));
    ctx.strokeStyle = 'rgba(107,90,62,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  }

  function locIcon(ctx, id, x, y, r) {
    ctx.save(); ctx.translate(x, y);
    if (id === 'tavern') {
      // mug + foam
      ctx.fillStyle = '#f5f0e1'; ctx.fillRect(-r * 0.45, -r * 0.2, r * 0.7, r * 0.7);
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-r * 0.55, -r * 0.32, r * 0.9, r * 0.14);
      ctx.strokeStyle = '#f5f0e1'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r * 0.42, r * 0.1, r * 0.28, -1.2, 1.2); ctx.stroke();
    } else if (id === 'market') {
      // awning stripes
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 ? '#c0392b' : '#f5f0e1';
        ctx.beginPath(); ctx.moveTo(i * r * 0.3 - r * 0.15, -r * 0.55); ctx.lineTo(i * r * 0.3 + r * 0.15, -r * 0.55);
        ctx.lineTo(i * r * 0.3 + r * 0.3, r * 0.5); ctx.lineTo(i * r * 0.3, r * 0.5); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#b8860b'; ctx.fillRect(-r * 0.7, r * 0.5, r * 1.4, r * 0.12);
    } else if (id === 'forge') {
      // anvil
      ctx.fillStyle = '#4a4a55';
      ctx.fillRect(-r * 0.6, -r * 0.1, r * 1.2, r * 0.3);
      ctx.fillRect(-r * 0.15, r * 0.2, r * 0.3, r * 0.4);
      ctx.fillRect(-r * 0.5, r * 0.6, r * 1.0, r * 0.12);
      // sparks
      ctx.fillStyle = '#ffb347';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-r * 0.4 + i * r * 0.28, -r * 0.5 - (i % 2) * r * 0.2, 2, 0, 7); ctx.fill(); }
    } else if (id === 'forest') {
      // pine
      ctx.fillStyle = '#6d4c41'; ctx.fillRect(-r * 0.08, r * 0.1, r * 0.16, r * 0.6);
      ctx.fillStyle = '#2d6a2d';
      for (let i = 0; i < 3; i++) {
        const ty = -r * 0.15 - i * r * 0.3, tw = r * (0.7 - i * 0.18);
        ctx.beginPath(); ctx.moveTo(-tw, ty + r * 0.35); ctx.lineTo(0, ty - r * 0.25); ctx.lineTo(tw, ty + r * 0.35); ctx.closePath(); ctx.fill();
      }
    } else if (id === 'castle') {
      // battlements
      ctx.fillStyle = '#778';
      ctx.fillRect(-r * 0.6, -r * 0.1, r * 1.2, r * 0.8);
      for (let i = -2; i <= 2; i++) ctx.fillRect(i * r * 0.3 - r * 0.1, -r * 0.45, r * 0.2, r * 0.4);
      ctx.fillStyle = '#3a4a6a'; ctx.beginPath(); ctx.arc(0, -r * 0.15, r * 0.18, 0, 7); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, -r * 0.33); ctx.lineTo(r * 0.18, -r * 0.2); ctx.lineTo(-r * 0.18, -r * 0.2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function draw(s, cv) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;

    // ---- parchment map background ----
    const bg = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, Math.max(W, H) * 0.75);
    bg.addColorStop(0, '#f4e6c8'); bg.addColorStop(1, '#dcc493');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // parchment stains
    ctx.fillStyle = 'rgba(160,120,60,0.08)';
    [[120, 90, 60], [W - 160, H - 120, 80], [W / 2, 40, 45], [80, H - 90, 55]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    });
    // compass rose
    ctx.save(); ctx.translate(W - 60, 60);
    ctx.strokeStyle = 'rgba(107,90,62,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(5, 5); ctx.lineTo(0, 0); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fillStyle = '#8a5a2b'; ctx.fill();
    ctx.fillStyle = '#6b5a3e'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText('N', 0, -30); ctx.textAlign = 'left';
    ctx.restore();

    ctx.fillStyle = '#4a3a22'; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'left';
    ctx.fillText('KINGDOM ERRAND KNAVE', 26, 38);
    ctx.fillStyle = '#7a6a48'; ctx.font = 'italic 12px Georgia';
    ctx.fillText('— a comic errand tale —', 26, 56);

    // roads: dashed dirt paths with border
    ctx.lineCap = 'round';
    const edges = [['market', 'tavern'], ['market', 'forge'], ['tavern', 'forest'], ['forge', 'forest'], ['market', 'castle'], ['forest', 'castle'], ['tavern', 'castle']];
    ctx.strokeStyle = '#8a6a40'; ctx.lineWidth = 12;
    ctx.beginPath();
    edges.forEach(([a, b]) => { const [ax, ay] = locXY(a), [bx, by] = locXY(b); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); });
    ctx.stroke();
    ctx.strokeStyle = '#b08d52'; ctx.lineWidth = 7; ctx.setLineDash([10, 8]);
    ctx.beginPath();
    edges.forEach(([a, b]) => { const [ax, ay] = locXY(a), [bx, by] = locXY(b); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); });
    ctx.stroke();
    ctx.setLineDash([]);

    // location nodes with icons + scatter decoration
    D.LOCATIONS.forEach(l => {
      const [x, y] = locXY(l.id), here = s.loc === l.id;
      // soft ground shadow
      ctx.fillStyle = 'rgba(90,60,20,0.25)';
      ctx.beginPath(); ctx.ellipse(x, y + 30, 40, 12, 0, 0, 7); ctx.fill();
      // scatter flora/props
      scatter[l.id].forEach((d, i) => {
        const sx = x + d.dx, sy = y + d.dy;
        if (d.k === 0) { // tuft
          ctx.strokeStyle = 'rgba(80,110,50,0.6)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 2, sy - 6); ctx.moveTo(sx + 2, sy); ctx.lineTo(sx + 3, sy - 7); ctx.stroke();
        } else if (d.k === 1) { // pebble/flower
          ctx.fillStyle = i % 2 ? '#c9a86a' : '#b56576';
          ctx.beginPath(); ctx.arc(sx, sy, d.r * 0.6, 0, 7); ctx.fill();
        } else { // small bush
          ctx.fillStyle = 'rgba(70,110,55,0.7)';
          ctx.beginPath(); ctx.arc(sx, sy, d.r, 0, 7); ctx.fill();
        }
      });
      // badge
      FX.glow(ctx, x, y, here ? 40 : 30, LOC_COLORS[l.id] || '#888', here ? 0.5 : 0.2);
      ctx.fillStyle = '#f5e6c8';
      ctx.beginPath(); ctx.arc(x, y, here ? 27 : 21, 0, 7); ctx.fill();
      ctx.strokeStyle = LOC_COLORS[l.id] || '#888'; ctx.lineWidth = here ? 4 : 2.5; ctx.stroke();
      locIcon(ctx, l.id, x, y, here ? 17 : 14);
      if (here) {
        ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(x, y, 32, 0, 7); ctx.stroke();
        ctx.setLineDash([]);
      }
      // name plate
      ctx.fillStyle = '#4a3a22'; ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(l.name, x, y + 44);
      ctx.textAlign = 'left';
    });

    // side panel: NPCs at current location
    const px = W - 250;
    parchment(ctx, px, 60, 230, 130, 10);
    ctx.fillStyle = '#4a3a22'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'left';
    const loc = D.LOCATIONS.find(l => l.id === s.loc);
    ctx.fillText(loc.name, px + 12, 80);
    ctx.fillStyle = '#7a6a48'; ctx.font = 'italic 10px Georgia';
    wrap(ctx, loc.desc, px + 12, 95, 206, 13);
    ctx.fillStyle = '#4a3a22'; ctx.font = 'bold 11px Georgia';
    ctx.fillText('Here:', px + 12, 136);
    const npcs = SIM.npcsAt(s, s.loc);
    npcs.forEach((n, i) => {
      const ny = 150 + i * 20;
      const name = D.NPCS[n.id].name + (n.quest ? ' *' : '');
      const talking = n.id === (s.dialog ? s.dialog.npc : null);
      if (talking) {
        FX.roundRect(ctx, px + 8, ny - 12, 214, 18, 6);
        ctx.fillStyle = 'rgba(255,233,168,0.7)'; ctx.fill();
      }
      ctx.fillStyle = talking ? '#8a6a10' : n.quest ? '#7a5a1a' : '#6a5a3a';
      ctx.font = (n.quest ? 'bold ' : '') + '11px Georgia';
      ctx.fillText((i + 1) + '. ' + name.slice(0, 24), px + 12, ny);
    });
    // search button area when fetch available — KEEP geometry (hit test py 158-182)
    const st = SIM.questState(s);
    if (st === 'fetch' && s.loc === SIM.activeQuest(s).fetchLoc) {
      ctx.fillStyle = '#3d5a2d'; ctx.fillRect(px + 10, 160, 210, 20);
      ctx.strokeStyle = '#6a8a4a'; ctx.lineWidth = 1.5; ctx.strokeRect(px + 10, 160, 210, 20);
      ctx.fillStyle = '#cfe8b0'; ctx.font = 'bold 11px Georgia';
      ctx.fillText('E — Search for: ' + D.ITEMS[SIM.activeQuest(s).item].name, px + 16, 174);
    }

    // quest tracker bottom-left
    const q = s.ended ? null : SIM.activeQuest(s);
    parchment(ctx, 16, H - 142, Math.min(430, W - 300), 118, 10);
    ctx.fillStyle = '#4a3a22'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'left';
    ctx.fillText('Quest: ' + (q ? q.name : '— all errands done —'), 28, H - 116);
    ctx.fillStyle = s.chivalry >= 0 ? '#4a7a2a' : '#a03a3a';
    ctx.fillText('Chivalry: ' + (s.chivalry >= 0 ? '+' : '') + s.chivalry, 28, H - 98);
    ctx.fillStyle = '#7a6a48'; ctx.font = '11px Georgia';
    ctx.fillText('Satchel: ' + (s.inv.length ? s.inv.map(i => D.ITEMS[i].name).join(', ') : 'empty'), 28, H - 82);
    if (s.ended) { ctx.fillStyle = '#8a6a10'; ctx.font = 'bold 14px Georgia'; ctx.fillText('ENDING: ' + s.ending.toUpperCase() + ' — press R', 28, H - 62); }
    // log
    ctx.fillStyle = '#8a7a5a'; ctx.font = '10px monospace';
    s.log.slice(-5).forEach((m, i) => ctx.fillText(m.slice(0, 90), 28, H - 40 + i * 13));

    // dialog panel
    if (s.dialog) {
      const dy = H - 158, dh = 118;
      parchment(ctx, 20, dy - 18, W - 40, dh, 12);
      const npc = D.NPCS[s.dialog.npc];
      ctx.fillStyle = '#8a6a10'; ctx.font = 'bold 14px Georgia';
      ctx.fillText(npc.name, 38, dy);
      ctx.fillStyle = '#4a3a22'; ctx.font = '13px Georgia';
      wrap(ctx, s.dialog.line, 38, dy + 22, W - 330, 18);
      ctx.font = 'bold 13px Georgia';
      s.dialog.options.forEach((o, i) => {
        const oy = dy + 62 + i * 20;
        const sel = i === (s.dialog.sel || 0);
        if (sel) { FX.roundRect(ctx, 32, oy - 13, W - 380, 18, 5); ctx.fillStyle = 'rgba(255,233,168,0.8)'; ctx.fill(); }
        ctx.fillStyle = sel ? '#8a6a10' : '#6a5a3a';
        ctx.fillText((i + 1) + '. ' + o.label + (o.chivalry ? '  [' + o.chivalry + ']' : ''), 38, oy);
      });
      ctx.fillStyle = '#998'; ctx.font = '10px sans-serif';
      ctx.fillText('1-' + s.dialog.options.length + ' choose · Esc leave', 38, dy + dh - 8);
    } else {
      ctx.fillStyle = '#8a7a5a'; ctx.font = 'italic 12px Georgia';
      ctx.fillText('Click a location to travel · click an NPC (or press 1-9) to talk · E to search', 24, H - 12);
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
    return py >= 158 && py <= 180;
  }

  return { draw, locAt, npcRowAt, locXY, MAP };
})();
if (typeof window !== 'undefined') window.REG_RENDER = REG_RENDER;
if (typeof module !== 'undefined') module.exports = REG_RENDER;
