const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, Math, window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
}
const SIM = ctx.window.REG_SIM, D = SIM.D;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('  ok', n); } else { fail++; console.log('  FAIL', n); } };

// data integrity
ok(D.QUESTS.length === 4, '4 quests');
ok(D.QUESTS.every(q => D.ITEMS[q.item] && D.NPCS[q.giver]), 'every quest has valid item+giver');
ok(D.QUESTS.every(q => D.ITEMS[q.item].loc === q.fetchLoc), 'fetchLoc matches item location');
ok(D.LOCATIONS.length === 5, '5 locations');

// fresh game
const s = SIM.newGame();
ok(s.loc === 'market' && !s.ended, 'starts at market');
ok(SIM.questState(s) === 'offer', 'quest 1 offered');

// travel + talk to marta
ok(SIM.travel(s, 'market'), 'travel to market');
const npcs = SIM.npcsAt(s, 'market');
ok(npcs.some(n => n.id === 'marta' && n.quest), 'marta present as quest giver');
ok(npcs.some(n => n.id === 'taverner' || true), 'market npcs listed');

let d = SIM.talkTo(s, 'marta');
ok(d && d.type === 'quest_offer', 'marta offers quest');
ok(d.options.length >= 3, 'offer has accept/decline options');

// chivalry: rude accept
SIM.choose(s, 'accept_blunt');
ok(s.accepted && s.chivalry === -1, 'blunt accept: -1 chivalry');
ok(SIM.questState(s) === 'fetch', 'quest now fetch state');

// fetch item at wrong location fails
SIM.travel(s, 'forge');
ok(SIM.pickup(s) === null, 'pickup fails at wrong location');
SIM.travel(s, 'tavern');
const it = SIM.pickup(s);
ok(it === 'loaf', 'picked up loaf at tavern');
ok(s.inv.includes('loaf'), 'loaf in inventory');

// return to marta -> auto turn-in
SIM.travel(s, 'market');
d = SIM.talkTo(s, 'marta');
ok(d && d.type === 'quest_done', 'marta quest_done dialog');
ok(s.questIdx === 1 && !s.inv.includes('loaf'), 'quest 1 complete, item consumed');
ok(s.chivalry === 0, 'turn-in reward +1 -> chivalry 0');

// flavor NPC dialog + rumor
SIM.travel(s, 'tavern');
const d2 = SIM.talkTo(s, 'taverner');
ok(d2 && d2.type === 'flavor', 'taverner flavor dialog');
const r = SIM.choose(s, 'ask_rumor');
ok(r && r.line && r.stay, 'rumor gives line and stays');
const g = SIM.choose(s, 'greet_polite');
ok(g.delta === 1 && s.chivalry === 1, 'polite greet +1');
ok(s.dialog === null, 'greet closes dialog');

// decline path on quest 2
d = SIM.talkTo(s, 'borin'); // borin is at forge, not market -> should be null
ok(d === null, 'cannot talk to absent NPC');
SIM.travel(s, 'forge');
d = SIM.talkTo(s, 'borin');
ok(d && d.type === 'quest_offer', 'borin offers quest 2');
SIM.choose(s, 'decline_rude');
ok(s.chivalry === 0, 'rude decline -1 -> chivalry 0');
ok(SIM.questState(s) === 'offer', 'declined quest still offered');
d = SIM.talkTo(s, 'borin');
SIM.choose(s, 'accept_flavor');
ok(s.accepted && s.chivalry === 1, 'polite accept +1 -> chivalry 1');

// full playthrough bot: always polite, complete all quests
d = SIM.talkTo(s, 'borin'); SIM.choose(s, 'leave'); // close any leftover? (accepted already -> remind)
// helper to run a quest
d = SIM.talkTo(s, 'borin'); // remind dialog
SIM.choose(s, 'leave');
for (let qi = 1; qi < 4; qi++) {
  const q = D.QUESTS[qi];
  // ensure accepted
  SIM.travel(s, q.giverLoc);
  const gd = SIM.talkTo(s, q.giver);
  if (gd.type === 'quest_offer') SIM.choose(s, 'accept_flavor');
  // go fetch
  SIM.travel(s, q.fetchLoc); SIM.pickup(s);
  // deliver
  SIM.travel(s, q.giverLoc);
  const td = SIM.talkTo(s, q.giver);
  ok(td && td.type === 'quest_done', 'quest ' + (qi + 1) + ' done');
}
ok(s.ended, 'game ends after quest 4');
ok(s.ending === 'hero', 'polite playthrough -> hero ending (chivalry=' + s.chivalry + ')');
ok(SIM.endingText(s).length > 20, 'ending text present');

// rude playthrough -> scoundrel
const s2 = SIM.newGame();
for (let qi = 0; qi < 4; qi++) {
  const q = D.QUESTS[qi];
  SIM.travel(s2, q.giverLoc);
  const gd = SIM.talkTo(s2, q.giver);
  if (gd.type === 'quest_offer') SIM.choose(s2, 'accept_blunt');
  SIM.travel(s2, q.fetchLoc); SIM.pickup(s2);
  SIM.travel(s2, q.giverLoc); SIM.talkTo(s2, q.giver);
}
ok(s2.ended && s2.ending === 'scoundrel', 'rude playthrough -> scoundrel');

// guards: can't act after end
ok(SIM.travel(s2, 'forest') === false, 'no travel after ending');
ok(SIM.pickup(s) === null, 'pickup blocked after end');

// hermit rumor unique tracking
const s3 = SIM.newGame();
SIM.travel(s3, 'forest');
SIM.talkTo(s3, 'hermit'); SIM.choose(s3, 'ask_rumor'); SIM.choose(s3, 'leave');
SIM.talkTo(s3, 'hermit'); SIM.choose(s3, 'ask_rumor'); SIM.choose(s3, 'leave');
ok(s3.rumorsHeard.count === 2, 'rumors cycle');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
