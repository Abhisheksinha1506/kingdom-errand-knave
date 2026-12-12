const REG_SIM = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).REG_DATA;

  function newGame() {
    return {
      loc: 'market', inv: [], questIdx: 0, accepted: false,
      chivalry: 0, dialog: null, log: [], ended: false, ending: null,
      rumorsHeard: {},
    };
  }

  const activeQuest = s => D.QUESTS[s.questIdx] || null;
  const questState = s => {
    if (s.ended) return 'ended';
    const q = activeQuest(s);
    if (!q) return 'ended';
    if (!s.accepted) return 'offer';
    return s.inv.includes(q.item) ? 'deliver' : 'fetch';
  };

  function log(s, msg) { s.log.push(msg); if (s.log.length > 60) s.log.shift(); }

  function travel(s, locId) {
    if (s.ended) return false;
    const loc = D.LOCATIONS.find(l => l.id === locId);
    if (!loc) return false;
    s.loc = locId; s.dialog = null;
    log(s, 'Travel to ' + loc.name);
    return true;
  }

  // NPCs present at a location: quest giver (if quest active & matches) + locals
  function npcsAt(s, locId) {
    const out = [];
    const q = activeQuest(s);
    if (q && q.giverLoc === locId && !s.ended) {
      const g = D.NPCS[q.giver]; if (g) out.push({ id: q.giver, quest: true });
    }
    for (const id in D.NPCS) if (D.NPCS[id].loc === locId && !out.find(n => n.id === id)) out.push({ id, quest: false });
    return out;
  }

  const CHOICE_EFFECT = { greet_polite: 1, greet_curtnod: -1, accept_flavor: 1, accept_blunt: -1, decline_polite: 0, decline_rude: -1 };

  function applyChivalry(s, key) { const v = CHOICE_EFFECT[key] || 0; s.chivalry += v; if (v) log(s, 'Chivalry ' + (v > 0 ? '+' : '') + v); return v; }

  // talkTo returns dialog object or null
  function talkTo(s, npcId) {
    if (s.ended) return null;
    const npc = D.NPCS[npcId];
    if (!npc || npc.loc !== s.loc) return null;
    const q = activeQuest(s);
    const st = questState(s);
    if (q && npcId === q.giver) {
      if (st === 'offer') {
        return s.dialog = { type: 'quest_offer', npc: npcId, line: q.giverLine,
          options: [
            { key: 'accept_flavor', label: '"Consider it done."', chivalry: '+1' },
            { key: 'accept_blunt', label: '"Fine. Double rates for herbs."', chivalry: '-1' },
            { key: 'decline_polite', label: '"Another day, perhaps."' },
            { key: 'decline_rude', label: '"This is beneath me."', chivalry: '-1' },
          ] };
      }
      if (st === 'fetch') {
        const it = D.ITEMS[q.item];
        return s.dialog = { type: 'quest_remind', npc: npcId,
          line: 'Still need the ' + it.name + ' from ' + locName(q.fetchLoc) + '.',
          options: [{ key: 'leave', label: 'Leave' }] };
      }
      if (st === 'deliver') {
        // turn-in
        s.inv = s.inv.filter(i => i !== q.item);
        s.questIdx++; s.accepted = false;
        s.chivalry += 1; log(s, 'Chivalry +1 (quest reward)');
        log(s, 'Completed: ' + q.name);
        if (s.questIdx >= D.QUESTS.length) {
          s.ended = true;
          s.ending = s.chivalry >= 2 ? 'hero' : 'scoundrel';
          log(s, 'Ending: ' + s.ending);
        }
        const more = activeQuest(s);
        return s.dialog = { type: 'quest_done', npc: npcId, line: q.doneLine + (more ? ' Next: ' + more.name + '.' : ' The kingdom is quiet again.'),
          options: [{ key: 'leave', label: 'Leave' }] };
      }
    }
    // flavor NPC
    const opts = [
      { key: 'greet_polite', label: 'Greet politely' },
      { key: 'greet_curtnod', label: 'Nod curtly' },
      { key: 'ask_rumor', label: 'Ask for rumors' },
    ];
    return s.dialog = { type: 'flavor', npc: npcId, line: npc.greet, options: opts };
  }

  function locName(id) { const l = D.LOCATIONS.find(x => x.id === id); return l ? l.name : id; }

  // choose a dialog option by key; returns {chivalryDelta, line?}
  function choose(s, key) {
    const d = s.dialog; if (!d) return null;
    if (key === 'leave') { s.dialog = null; return { ok: true }; }
    if (key === 'ask_rumor') {
      const rumors = [
        'They say the king once rode a goose into battle. Allegedly.',
        'Merchant caravans avoid the Whisperwood since the tax man moved in.',
        'The Gilded Boar\'s stew is 40% ambition, 60% cabbage.',
        'A knight was seen returning a horse. Twice. In one day.',
      ];
      const i = (s.rumorsHeard.count || 0) % rumors.length; s.rumorsHeard.count = i + 1;
      return { ok: true, line: rumors[i], stay: true };
    }
    const opt = d.options.find(o => o.key === key); if (!opt) return null;
    const delta = applyChivalry(s, key);
    if (d.type === 'quest_offer' && (key === 'accept_flavor' || key === 'accept_blunt')) {
      s.accepted = true; s.dialog = null;
      const q = activeQuest(s); log(s, 'Accepted: ' + q.name);
      return { ok: true, delta };
    }
    if (d.type === 'quest_offer' && (key === 'decline_polite' || key === 'decline_rude')) {
      s.dialog = null; log(s, 'Declined the quest');
      return { ok: true, delta };
    }
    s.dialog = null;
    return { ok: true, delta };
  }

  // pickup at current location: if active quest is in 'fetch' and we're at fetchLoc
  function pickup(s) {
    if (s.ended || questState(s) !== 'fetch') return null;
    const q = activeQuest(s);
    if (s.loc !== q.fetchLoc) return null;
    if (s.inv.includes(q.item)) return null;
    s.inv.push(q.item);
    log(s, 'Picked up: ' + D.ITEMS[q.item].name);
    return q.item;
  }

  function endingText(s) {
    if (s.ending === 'hero') return 'HERO: Knight of the Errands — the kingdom sings of your courtesy and coin purses open before you.';
    if (s.ending === 'scoundrel') return 'SCOUNDREL: Disgraced Errand Runner — the quests are done, but the kingdom remembers your manners... or lack thereof.';
    return null;
  }

  return { D, newGame, travel, npcsAt, talkTo, choose, pickup, questState, activeQuest, endingText, locName };
})();
if (typeof module !== 'undefined') module.exports = REG_SIM;
if (typeof window !== 'undefined') window.REG_SIM = REG_SIM;
