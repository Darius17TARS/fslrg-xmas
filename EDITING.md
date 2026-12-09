# FSLRG Weihnachts-Infoscreen

Live: https://www.dariusruecker.com/fslrg-xmas/  (open fullscreen on the TV: F11)

## Edit
- **Bus times**: `js/departures.js`, one line per bus. Times after midnight count as the same party night.
- **Title, programme, facts, good-night text**: `js/config.js`. Add programme items like
  `{ time: '20:00', title: 'Buffet' }` and a "Programm" slide appears automatically.
- After pushing a change, bump `version.json` (any new string). Running screens reload within ~3 minutes.

## Test
- `?time=22:05` simulate the clock (Europe/Berlin), `&date=2026-12-17`, `&speed=60` (fast-forward)
- `?events=1` launch the rocket and the sleigh right away, `?slide=3` start at a given info slide

## Credits
- FSLRG logo: fslrg.de (recoloured white)
- Fonts: Pixelify Sans, Silkscreen (SIL OFL 1.1, see fonts/); FSLRG Pixel Numerals and all sprites hand-made for this screen.
