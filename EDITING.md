# FSLRG Christmas Party infoscreen

- Live TV page: https://darius17tars.github.io/fslrg-xmas/  (open fullscreen with F11; open the TV link from the control page once)
- Demo (whole night in ~2.5 min, loops): https://darius17tars.github.io/fslrg-xmas/demo/

## Edit
- **Bus times**: `js/departures.js`, one line per bus. Times after midnight count as the same party night.
- **Title, highlights, facts, good-night text, awards time, demo timeline**: `js/config.js`.
- After pushing a change, put any new string into `version.json`. Running screens reload within ~3 minutes.

## Remote control (no server)
- Control page: `ctrl-<random>/` (password protected, noindex). After login it shows the **TV link** (it contains the secret channel).
- The TV remembers the channel in localStorage; reloads keep the last mode. Without the link the TV simply runs in Normal mode.
- Messages travel over ntfy.sh as signed JSON; the TV ignores anything not signed with the key from the link.
- Change the password: `INFOSCREEN_ADMIN_PASSWORD=... node tools/make-verifier.js ctrl-<random>/control.js` (updates only the verifier), push, and open a new TV link.
- Modes: Normal, Awards countdown (T-minus to `awards.time`, flips to live by itself), Awards live, MDTF live, DJ / Party.

## Test
- `?time=22:05`, `&date=2026-12-17`, `&speed=60`: simulate the clock; `?mode=awards` preview a mode (only when no TV link is paired); `?events=1` launch rocket and sleigh at once.

## Credits
- FSLRG logo: fslrg.de (recoloured white)
- Fonts: Pixelify Sans, Silkscreen (SIL OFL 1.1, see fonts/); FSLRG Pixel Numerals and all sprites are hand-made for this screen.
