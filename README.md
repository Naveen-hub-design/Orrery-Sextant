# Orrery Sextant

**Orrery Sextant** is a 2D steampunk celestial arcade navigation game built with HTML5 Canvas 2D and vanilla JavaScript. You pilot a brass clockwork explorer inside a vast astronomical orrery, calibrating interconnected epicycle sextant arms to chart safe sea lanes while evading patrolling reef shoals, reversing planetary arms, and escaping unstable floor tiles before they collapse.

---

## Setup & Launch Instructions

Because the project uses standard ES Modules (`<script type="module">`), serve the directory over a local HTTP server rather than opening `index.html` directly via `file://`:

### Option 1: Python (built-in)
```bash
cd "d:\2DGames\Orrery Sextant"
python -m http.server 8080
```
Then open `http://localhost:8080` in a modern desktop browser (Chrome, Edge, Firefox).

### Option 2: Node.js
```bash
npx serve .
```
Then open the printed `localhost` URL in your browser.

---

## Controls

### Keyboard
- **`W` / `A` / `S` / `D`** or **Arrow Keys**: Steer the brass explorer vessel across decks and active sea lanes.
- **`Shift`**: Hold while steering for precision low-speed navigation (`0.55x` speed) around tight shoals and planetary arms.
- **`Q` / `E`**: Rotate the currently selected sextant arm counterclockwise / clockwise at any time without interrupting movement.
- **`1` / `2` / `3` / `4`** or **`Tab`**: Cycle or select individual epicycle sextant arms.
- **`Space`**:
  - When the selected arm is within tolerance (`±5.5°`), confirms and locks alignment immediately.
  - Otherwise, toggles **Calibration Lock** mode so `A`/`D` and `Left`/`Right` arrows adjust the selected arm cleanly without moving the vessel (`W`/`S` or `Space` exits Calibration Lock).
- **`R`**: Instant restart of the current chart (resets all tiles, shoals, arms, and score).
- **`Esc`**: Pause or resume gameplay.

### Mouse
- **Click & Drag** any sextant arm pivot, beam, or prism handle to rotate it directly toward your cursor.
- **Click HUD `PAUSE` / `SFX`** buttons or menu UI controls to navigate menus and adjust audio settings.

---

## Architecture Overview

- `index.html` & `style.css`: Responsive viewport shell (`1280x720` aspect-locked Canvas + steampunk brass menu/modal overlays).
- `src/main.js`: Entry point, high-DPI (`devicePixelRatio`) responsive scaling, and `requestAnimationFrame` delta-time game loop.
- `src/constants.js`: Centralized `GAME_STATES` (`MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `PLAYING`, `PAUSED`, `LEVEL_COMPLETE`, `GAME_OVER`, `VICTORY`), palette, and tuning constants.
- `src/game.js`: Central state machine, scoring & accuracy tracking, screen shake, particle bursts, and render pipeline.
- `src/input.js`: Unified keyboard and logical-coordinate mouse/pointer input manager with scroll prevention.
- `src/sextant.js`: Interconnected epicycle-arm sextant network (`parentId` chaining, graduated degree rings, tolerance detection, sighting beams, and safe sea lane unlocking).
- `src/shoals.js`: Moving reef shoal hazards patrolling predictable linear and elliptical tracks.
- `src/tiles.js`: Exact `2.0`-second delta-time unstable floor tile countdown, trembling fissure animations, shrinking radial/square indicators, and collapse/escape detection.
- `src/planetaryArms.js`: Orbital planetary booms with telegraphed prograde-to-retrograde phase countdown rings, trails, and capsule collision checks.
- `src/player.js`: Smooth acceleration/damping explorer movement, `Shift` precision steering, solid deck/lane support checks, and active barrier collision resolution.
- `src/levelManager.js` & `src/levels/level1.js`–`level5.js`: Five level definitions, floor annotations, and deterministic reset/progression logic.
- `src/progression.js`: Strict sequential level unlocking and `localStorage` persistence (highest unlocked chart, completed charts, best scores, and best completion times).
- `src/hud.js` & `src/ui.js`: Canvas-rendered HUD (with alignment precision meter & interactive buttons) and DOM-based menu screens.
- `src/audio.js`: Procedural Web Audio API synthesizer for ambient celestial music and mechanical/navigation SFX with separate volume controls.
- `src/particles.js`: Twinkling starfield, drifting brass dust motes, engine wake, shockwave rings, alignment sparks, and collapse debris.

---

## Implemented Features

- **Five Complete Playable Levels** with strict sequential unlocking & `localStorage` persistence:
  - **Chart I — The Celestial Chamber**: Tutorial-paced observatory introducing epicycle alignment, slow patrol shoals, and a 2-second unstable tile bridge.
  - **Chart II — Retrograde Gauntlet**: 3 coupled epicycle arms, faster linear/elliptical shoals, multi-segment unstable tile crossings, and 2 reversing retrograde planetary arms.
  - **Chart III — The Ecliptic Labyrinth**: 4-arm triple-epicycle chain, serpentine meridian decks, vertical sea lane drop, and multi-pattern patrolling shoals.
  - **Chart IV — Tidal Chronometer**: 5 unstable 2.0-second tiles across dual causeways, 4 aggressive shoals, and twin reversing retrograde planetary arms.
  - **Chart V — Grand Astrolabe Finale**: 4 coupled arms, dual tile gauntlets, 4 shoals, and twin retrograde planetary sweeps leading to the Celestial Crown.
- **Genuine Sextant Progression**: Unaligned sea lanes remain blocked by Astral Reef Barriers until their linked epicycle arms are calibrated within `±5.5°`.
- **Exact 2.0-Second Tile Collapse**: Uses delta-time accumulation with visible countdown ring, shrinking square frame, HUD alert bar, and audio warning ticks.
- **Full Game States & Scoring**: Main menu with campaign mastery badge, 5-chart level select with summary stats and locked/unlocked/completed states, interactive manual, audio/shake settings (with two-click campaign reset), pause menu, win/victory statistics (time, accuracy, collapses avoided, score), and failure reason reporting.
- **Procedural Web Audio**: Zero external asset dependencies; handles browser autoplay restrictions gracefully.
- **Performance Optimization**: Cached static celestial backdrop canvas and O(1) pooled particle updates.

---

## Repository

Source repository: https://github.com/Naveen-hub-design/Orrery-Sextant

---

## Known Limitations

- Audio requires an initial user click or keypress before browsers permit `AudioContext` playback (handled automatically via `audio.unlock()`).
- Designed for desktop browser keyboard + mouse play; mobile touch joysticks are not included.
