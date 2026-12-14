> **At rest since 14 Dec 2026.** After the party, main serves a static Thanks

for

coming page (index.html + css/rest.css) with no scripts and no network calls. demo/ and ctrl-bbe5db98/ redirect to the root. The full party version is kept on branch archive-party-2026 and tag party-2026. To bring it back: git checkout party-2026 -- . ; bump version.json; commit; push to main. The notes below describe the archived party version.

# FSLRG Christmas Party infoscreen

- Live TV page: https://darius17tars.github.io/fslrg-xmas/  (open fullscreen with F11; open the TV link from the control page once)
- Demo (whole night in ~2 min, loops; the clock eases down to about real time around every mode change so the T-minus animations are visible; `?from=20:50` jumps to a moment): https://darius17tars.github.io/fslrg-xmas/demo/

## Edit
- **Bus times**: `js/departures.js`, one line per bus. Times after midnight count as the same party night.
- **Title, highlights, facts, good-night text, awards time, demo timeline**: `js/config.js`.
- After pushing a change, put any new string into `version.json`. Running screens reload within ~3 minutes.

## Remote control (no server)
- Control page: `ctrl-<random>/` (password protected, noindex). After login it shows the **TV link** (it contains the secret channel).
- The TV remembers the channel in localStorage; reloads keep the last mode. Without the link the TV simply runs in Normal mode.
- Messages travel over ntfy.sh as signed JSON; the TV ignores anything not signed with the key from the link. On load every page fetches the last 12 h of messages (so a TV switched on later still gets the current state), then listens live and also polls every 6 s (30 s while the live stream is healthy).
- Change the password: `INFOSCREEN_ADMIN_PASSWORD=... node tools/make-verifier.js ctrl-<random>/control.js` (updates only the verifier), push, and open a new TV link.
- **Happy Hour** is the only remote switch: Start / End Happy Hour on the control page. While on, the TV turns gold/red (gold fairy lights, confetti, gold banner instead of the date, Happy Hour slide) and drinks show their `hh` price from `menu` in `js/config.js` (old price struck through). It switches itself off after 3 h (`happyHour.maxMinutes`; 180 in the control page). The control page confirms each press in 3 steps: sent (ntfy accepted it), read back from the channel, TV confirmed (every TV acknowledges what it shows). Countdowns, T-0 and the live screens are automatic from the timetable; there are no mode buttons any more (`?mode=` still previews a screen for testing, `?hh=1` previews Happy Hour).

## Extras (all in `js/config.js`)
- **Rooms and the 2-minute head start**: `rooms` in `js/config.js` (Teaching Award + karaoke = HS11, MDTF + party = HS10) are shown on the countdowns, live screens, party slide and program. `awards.leadMinutes` / `mdtf.leadMinutes` (default 2): the T-minus reaches zero that many minutes BEFORE `time` (rocket lift-off / A340 take-off), then "Head to HSxx now" with a live "starts in" timer until `time`, then the live screen. Set 0 to count down exactly to the start. `trumpet`: when MDTF grabs his trumpet on the stage screen (first / min / max seconds).
- **Party menu** (menu in js/config.js): items, prices and notes, one entry per slide (Food / Drinks / Warm and punch / Good to know). Icons are pixel sprites in js/menuart.js (name them with icon); steam: true adds a calm steam animation. The menu slides rotate with the other info slides and also on the DJ / Party screen; they stay dwellFactor times longer than normal slides. Empty pages: [] hides them.
- **Network time** (js/nettime.js): the TV's own clock is corrected from the internet (GitHub Pages Date header, timeapi.io, Cloudflare) on load and every 10 min, so a wrong TV clock cannot break the schedule.
- **Walk** (label "Walk"; `walk.items`, shown on the full departures board only: normal, last bus, no more departures, DJ; hidden while the slim strip is up) (`walk.items`): hardcoded, NOT live. Routed once on 2026-12-09 with routing.openstreetmap.de (routed-foot, OSRM) from Willy-Messerschmitt-Straße 5 to Neuperlach Süd, Neubiberg and Ottobrunn (S). Times are the router's, not a promise.
- **Outside temperature** (`venue`, `weather`): live from Open-Meteo (no key), refreshed every 10 min; hourly forecast is used for the simulated time. If it cannot be reached the temperature is hidden (or shown with its age after a while).
- **U-Bahn notice** (`uBahn`): MVG runs the U-Bahn all night on Friday and Saturday nights (and before holidays), every 30 min, since 3 Jan 2025 (muenchen.de, SZ.de). `mode: 'auto'` shows it when the party evening is a Friday or Saturday according to the TV's clock; `'on'` / `'off'` force it. No date is hardcoded.
- **Sprites**: `js/art.js` paints the rocket, trophy, neon letters, bus and the A340 at the native pixel grid (no upscaling).
- `demo/index.html` is `index.html` plus a `<base href="../">`, the `INFOSCREEN_DEMO` flag and a DEMO title; regenerate it after editing `index.html`.

## Test
- `?time=22:05`, `&date=2026-12-17`, `&speed=60`: simulate the clock; `?mode=awards|countdown|mdtf|mdtfcount|dj` preview a mode (only when no TV link is paired); `?events=1` launch rocket and sleigh at once.

## Credits
- FSLRG logo: fslrg.de (recoloured white)
- Fonts: Pixelify Sans, Silkscreen (SIL OFL 1.1, see fonts/); FSLRG Pixel Numerals and all sprites are hand-made for this screen.
