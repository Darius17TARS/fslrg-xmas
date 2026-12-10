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
- Messages travel over ntfy.sh as signed JSON; the TV ignores anything not signed with the key from the link.
- Change the password: `INFOSCREEN_ADMIN_PASSWORD=... node tools/make-verifier.js ctrl-<random>/control.js` (updates only the verifier), push, and open a new TV link.
- Modes: Normal, Teaching Award countdown (T-minus to `awards.time`, flips to live by itself), Teaching Award live, MDTF countdown (T-minus until MDTF takes the stage at `mdtf.time`, A340 takes off at T-0, flips to the on-stage screen by itself), MDTF on stage (the artist at the decks), DJ / Party. MDTF is the artist, not an event.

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
