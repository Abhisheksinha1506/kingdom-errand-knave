# Kingdom Errand Knave

![Concept art: A hapless errand knight juggles parcels between a tavern, a forge and the castle gate.](docs/concept-art.svg)

Comic medieval errands: fetch odd items in five places, choose your manners and earn one of two endings.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://kingdom-errand-knave.vercel.app

![kingdom-errand-knave Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["parchment, road, scenery, begin"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Four sequential errand quests** — a fetch-and-deliver loop that sends you between the Gilded Boar tavern, Market Square, Anvil & Sons Forge, the Whisperwood Edge, and the Castle Gate.
- **A Chivalry score** — every dialogue choice matters. Polite greetings and courteous acceptance earn +1; curtnods, blunt demands, and rude declines cost −1. Each completed errand adds a reward point.
- **Two endings** — finish all errands with Chivalry ≥ 2 to become the *Knight of the Errands*, or barrel through with bad manners and earn the considerably less flattering *Disgraced Errand Runner* title.
- **Flavor NPCs and rumors** — the Taverner, Castle Guard, and Hermit Odo each offer rotating kingdom gossip.
- **Zero dependencies** — plain HTML5 canvas and vanilla JavaScript. No build step, no assets, no frameworks.

## Getting Started

No installation is required.

```bash
# Option 1 — open directly
open game/index.html          # macOS
xdg-open game/index.html      # Linux

# Option 2 — serve locally
cd game
python3 -m http.server 8000
# then visit http://localhost:8000
```

Any modern browser works.

## How to Play / Controls

- **Travel**: click a location node on the map (tavern, market, forge, forest, castle).
- **Talk**: click an NPC in the right-hand panel, or press `1`–`9` matching their number.
- **Dialog**: numbered options at the bottom — pick with mouse or number keys; `Esc` or the Leave option closes.
- **Search**: when a quest says to fetch something, travel to the named location and press `E` (or click the green strip) to pick the item up.
- **Turn in**: return to the quest giver and talk to them — the item is handed over automatically.
- **Restart**: after the ending, press `R` for a fresh run.

Quest givers show a `*` next to their name. The tracker at bottom-left shows your current quest, Chivalry score, and satchel contents.

## Game Content

| Location | Who you'll meet | What happens there |
|---|---|---|
| Market Square | Widow Marta, merchants | Quest 1 giver; horseshoe pickup |
| Gilded Boar (tavern) | The Taverner, cooks | Bread pickup; sealed-letter pickup |
| Anvil & Sons Forge | Borin the Smith | Quest 2 giver |
| Whisperwood Edge | Sister Anselm, Hermit Odo | Quest 3 giver; rumors |
| Castle Gate | King Aldwin, guards | Quest 4 giver; herb pickup |

## Project Structure

```
game/
  index.html        entry point
  js/data.js        locations, NPCs, quests, items, dialogue data
  js/sim.js         game state machine: quests, chivalry, endings
  js/render.js      canvas renderer: map, panels, dialog
  js/game.js        input handling and scene flow
  tests/smoke.js    headless Node smoke test (38 checks)
wiki/               project wiki pages
docs/               build plan, known issues, playtest notes
```

## Roadmap / Known Issues

Known limitations:

- **Invented gameplay** — the real Kingdom Errand Knave's genre, controls, and objectives are undocumented; the errand-runner design is an educated guess.
- **Text-and-map presentation** — no sprites, animation, or sound.
- **No save/load** — each run is a single sitting.
- **Linear quest chain** — the four errands always play in the same order.

See `docs/KNOWN_ISSUES.md` for details and `docs/BUILD_PLAN.md` for the design rationale.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
