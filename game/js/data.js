const REG_DATA = {
  LOCATIONS: [
    { id: 'tavern',   name: 'The Gilded Boar',   desc: 'A smoky tavern full of knights and rumors.', x: 60,  y: 60 },
    { id: 'market',   name: 'Market Square',    desc: 'Stalls, carts, and very persistent grandmothers.', x: 300, y: 60 },
    { id: 'forge',    name: 'Anvil & Sons Forge',desc: 'Hot metal, louder hammers.', x: 60,  y: 240 },
    { id: 'forest',   name: 'Whisperwood Edge',  desc: 'Trees that whisper about your business.', x: 300, y: 240 },
    { id: 'castle',   name: 'Castle Gate',       desc: 'Home of the King and his many edicts.', x: 180, y: 400 },
  ],
  // quests: sequential chain. fetch = item id; giver/deliverer locations.
  QUESTS: [
    { id: 'bread',  giver: 'marta',   giverLoc: 'market', fetchLoc: 'tavern',   item: 'loaf',      name: 'A Loaf for Marta',     giverLine: 'My boy! The taverner swears she will not serve me another stew until I bring HER a proper loaf. The Gilded Boar has fresh bread — if you can stomach the decor.', doneLine: 'Bless your boots, child. The stew has never tasted so noble.' },
    { id: 'horseshoe', giver: 'borin', giverLoc: 'forge', fetchLoc: 'market',   item: 'horseshoe', name: 'A Lucky Horseshoe',    giverLine: 'A commission! Fetch me a horseshoe from the market ironmongers — lucky, mind, not the bent ones. My customers deserve quality.', doneLine: 'HA! Fit as a royal parade horse. You have an eye, errand-runner.' },
    { id: 'herb',   giver: 'sister',  giverLoc: 'forest', fetchLoc: 'castle',   item: 'royal_herb',name: 'The Abbot\'s Herb',      giverLine: 'The castle gardens grow a herb only nobles may touch. Bring me a sprig from the royal beds — gently, the guards bite.', doneLine: 'Ahh. The Abbot sends his regards, and a penny for your discretion.' },
    { id: 'letter', giver: 'king',    giverLoc: 'castle',fetchLoc: 'tavern',   item: 'sealed_letter', name: 'The Sealed Letter', giverLine: 'I require a letter delivered... to myself. It is important. Very important. Do not read it.', doneLine: 'Delivered by my own hand, returned by my own hand. Efficient. Unusual.' },
  ],
  ITEMS: {
    loaf:          { name: 'Warm Loaf',       loc: 'tavern',   desc: 'Still warm. Suspiciously large.' },
    horseshoe:     { name: 'Lucky Horseshoe', loc: 'market',   desc: 'Shiny side up. Very lucky.' },
    royal_herb:    { name: 'Royal Herb',      loc: 'castle',   desc: 'Smells like expensive decisions.' },
    sealed_letter: { name: 'Sealed Letter',   loc: 'tavern',   desc: 'Sealed with a suspiciously royal crest.' },
  },
  NPCS: {
    marta:  { name: 'Widow Marta',    loc: 'market', greet: 'Oh, a knight! How novel.' },
    borin:  { name: 'Borin the Smith',loc: 'forge',  greet: 'Mind the sparks, lad.' },
    sister: { name: 'Sister Anselm',  loc: 'forest', greet: 'The woods approve of you today.' },
    king:   { name: 'King Aldwin',loc: 'castle', greet: 'You are... an errand-runner? How DREADFULLY efficient.' },
    taverner:{ name: 'The Taverner',  loc: 'tavern', greet: 'Bread is two coppers. Or one favor.' },
    guard:  { name: 'Castle Guard',   loc: 'castle', greet: 'State your business!' },
    hermit: { name: 'Hermit Odo',     loc: 'forest', greet: 'I have seen your kind before. They always come back.' },
  },
  // politeness choices: +1 or -1 chivalry
  TOPIC_CHOICES: {
    greet: [
      { text: 'A polite greeting', chivalry: 1 },
      { text: 'A grunt and a nod', chivalry: -1 },
    ],
    quest_accept: [
      { text: '"Consider it done, my liege of chores."', chivalry: 1 },
      { text: '"Fine. But I bill double for royal herbs."', chivalry: -1 },
    ],
    quest_decline: [
      { text: '"Another day, perhaps."', chivalry: 0 },
      { text: '"Your requests are beneath me."', chivalry: -1 },
    ],
  },
};
if (typeof module !== 'undefined') module.exports = REG_DATA;
if (typeof window !== 'undefined') window.REG_DATA = REG_DATA;
