# EXPLOITER8: portfolio, Aurora Runner and N64 Arcade (EmulatorJS)

Static site (HTML, CSS, JavaScript, Three.js). `python3 server.py` is an optional dev server; production only needs static hosting.

## How it works
- `index.html` portfolio + Aurora Runner (local high score) + **N64 Arcade** library (`assets/js/arcade.js`). It never loads EmulatorJS.
- `play.html` + `assets/js/emulator-player.js` is the **only** emulator integration. EmulatorJS (official stable release) is loaded lazily when you press Play, using the documented `EJS_*` variables and `loader.js`.
- `config.js` holds the EmulatorJS data path, core list, volume, colors and limits.
- `games.json` is the library source of truth (static, no Python needed at runtime).

## Cores
`mupen64plus_next` and `parallel_n64` (EmulatorJS's n64 list). "Automatic" uses EmulatorJS's own default (Mupen64Plus Next; Parallel-N64 on iOS). Compatibility and speed vary by game, device and browser. Switching core restarts the game.

## CDN / self-hosting
Default: `https://cdn.emulatorjs.org/stable/data/`. To self-host, download the EmulatorJS data folder (https://github.com/EmulatorJS/EmulatorJS) next to the site and set `emulatorDataPath` in `config.js` (must end with `/`).

## Adding games
1. Copy `.z64`, `.n64` or `.v64` files into `games/` (letters, numbers, space . _ - ( ) in names).
2. Run `python3 scripts/generate-game-manifest.py` (the dev server does it at start). It checks ROM headers, skips bad files, reports duplicates, and keeps your edits.
3. Cover art: put `images/covers/<game file name>.png|jpg|webp`, or set `"cover"` in `games.json`.
4. Edit `games.json` for `description`, `genre`, `category`, `players` (number, only if you know it) and `tags`.
Gallery pictures: `images/img1.png`, `img2.png`, ... (see `images/README.txt`).
No games are bundled. Only add games you have the right to use.

## Local ROM upload
Arcade → "Load local ROM" (or `play.html?local=1`): choose or drop a file. The header is checked in your browser and the file is handed to EmulatorJS as a File object. It is never uploaded.

## Playing
- Keyboard / controller: open EmulatorJS's toolbar control settings to remap per player. Connect USB/Bluetooth pads and press a button; the top bar shows detection. Support varies by browser and pad.
- Touch: EmulatorJS's virtual gamepad appears automatically on phones and tablets.
- Saves: toolbar Save State / Load State, state files can be downloaded as backups and dropped back onto the emulator; in-game saves (SRAM) are separate. There is no cloud save.
- Fullscreen: top bar button (not supported on iPhone Safari) or the toolbar.
- Screenshots, recording, cheats, cache manager: EmulatorJS toolbar. Recording and some features depend on the browser.
- Online multiplayer is not offered (EmulatorJS stable does not enable netplay).

## Editing Projects and Research (portfolio sections)
Both live as plain JS arrays near the top of the `<script>` block in `index.html`:
- `D.projects` — each item is `{t:title, c:category, d:description, k:[tags], url:"https://..." (optional)}`. Add `url` to show a "View repository" link.
- `D.research` — each item is `{t:title, y:year, c:category, s:short summary, f:"key findings" shown when the card is opened, k:[tags], link:"research/your-page.html" (optional)}`.
- Research categories are filtered by the buttons built from the array right after `drawR()` (currently `['all','security','technology','experiments','jailbreak']`) — add your new category string there too if you want its own filter tab.
- For a long write-up, keep the card's `s`/`f` short and put the full piece in its own file under `research/` (see `research/ios-jailbreak-research.html` for the pattern: it links `../assets/css/emulator-theme.css` for the matching theme and a `← Back to Research` bar), then point `link` at it.
- Just edit the array literal directly — no build step, refresh the page to see changes.

## Theme
AMOLED-style: a true-black `--bg` with dark green-black surfaces and a mint `--accent`, defined once in `assets/css/emulator-theme.css` and shared by every page. A few spots use motion for a "dynamic" feel: `.dyn-text` animates a mint→white→mint gradient across text (used on the hero name and research-page title), `.btn`/`.primary` get a white light sweep on hover, and `.gcard` gets a soft white highlight on hover. Adjust or remove any of these in the "Dynamic colour" / "Shiny light" comments near the top of `emulator-theme.css`.

## Troubleshooting
Open the site through a server (not by double-clicking). Check the browser console and your connection to the data path. Confirm the file has a valid N64 header, try the other core, and try Chrome or Firefox on desktop.

## Run / deploy
Local: `python3 server.py`, open the "Same WiFi" address on other devices. Deploy: upload everything except `server.py` and `scripts/` to any static host over HTTPS, with `games.json` generated beforehand.

## Licensing
EmulatorJS (https://emulatorjs.org/, https://github.com/EmulatorJS/EmulatorJS) is GPL-3.0 licensed; cores have their own licenses (Mupen64Plus Next, Parallel-N64). Keep the attribution if you self-host. Three.js: MIT.
