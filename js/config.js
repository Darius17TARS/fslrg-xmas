/* ============================================================
   FSLRG Christmas Party infoscreen: EASY CONFIG
   Edit freely; everything here is plain text. Save + push, and
   any running screen reloads itself within a few minutes
   (put any new string into version.json so screens notice).
   ============================================================ */
window.INFOSCREEN_CONFIG = {
  kicker: 'FSLRG presents',
  title: 'Christmas Party',
  subtitle: 'Student Council Aerospace & Geodesy',

  // A few highlights for the rotating "Tonight" slide (not a full schedule).
  // Times after midnight are fine ("00:30"); the evening counts as one night.
  // Leave empty [] to hide the slide.
  program: [
    { time: '19:30', title: 'Teaching Award · HS11' },
    { time: '20:00', title: 'Karaoke · HS11' },
    { time: '21:00', title: 'MDTF live on stage · HS10' },
    { time: '22:30', title: 'MDTF closes · party in HS10' }
  ],

  // Venue: TUM campus Ottobrunn/Taufkirchen (geocoded with OpenStreetMap Nominatim: "TUM Hörsaalgebäude OTN", Willy-Messerschmitt-Straße 5)
  venue: { name: 'TUM Campus Ottobrunn', address: 'Willy-Messerschmitt-Straße 5', lat: 48.04879, lon: 11.6566 },

  // Walking distance and time from the venue to the S-Bahn stations. Computed once (not live) with the OpenStreetMap
  // foot router (routing.openstreetmap.de/routed-foot, OSRM foot profile) on 2026-12-09 from the venue to the station nodes.
  walk: {
    items: [
      { name: 'Neuperlach Süd', km: 5.1, min: 63 },
      { name: 'Neubiberg', km: 3.9, min: 51 },
      { name: 'Ottobrunn', km: 3.1, min: 41 }
    ]
  },

  // Outside temperature from Open-Meteo (no key needed), refreshed every few minutes. Hidden if it can't be loaded.
  weather: { enabled: true, refreshMinutes: 10 },

  // U-Bahn notice. MVG runs the U-Bahn all night in the nights Friday to Saturday, Saturday to Sunday and before public holidays
  // (U1-U6 every 30 min since 3 Jan 2025; source: muenchen.de, SZ). mode 'auto' shows it only when the party night starts on a
  // Friday or Saturday evening (the date is read from the clock, nothing hardcoded), 'on' always shows it, 'off' never.
  uBahn: { mode: 'auto', detail: 'U1 to U6 every 30 min' },

  // The artist playing on stage (MDTF is the name of the DJ / live act)
  artist: 'MDTF',

  // Automatic schedule on the live TV and in the demo (no button needed):
  // each countdown screen starts countdownStartMinutes BEFORE its event (Teaching Award 19:30 -> 19:15, MDTF 21:00 -> 20:45),
  // T-0 is leadMinutes before the event, then "Head to HSxx", the live screen until start + minutes, then DJ / Party.
  countdownStartMinutes: 15,
  djUntil: '23:55',          // after this the DJ / Party screen gives way to the normal rotating slides
  // Party date 'YYYY-MM-DD' = the evening the party starts. Empty = the automatic schedule runs every day.
  partyDate: '',

  // MDTF countdown mode: counts down to this time (the artist takes the stage), the plane takes off, then the on-stage screen
  // stays on for 'minutes' minutes and falls back to normal.
  // leadMinutes: the T-minus reaches zero this many minutes BEFORE the start time ("Head to HS10 now" until then),
  // so people can walk to the room. 0 = zero exactly at the start.
  mdtf: { time: '21:00', minutes: 90, leadMinutes: 2 },   // MDTF takes the stage 21:00; T-0 at 20:58; on-stage screen until 22:30 (MDTF end)

  // Awards countdown mode: counts down to this time, flips to "live" by itself
  // and falls back to normal 'minutes' minutes later.
  awards: { time: '19:30', minutes: 30, leadMinutes: 2 },   // Teaching Award starts 19:30; T-0 at 19:28; live screen until 20:00 (karaoke)

  // MDTF's trumpet meme: he picks up the trumpet and plays a few bars. first = seconds after the on-stage screen appears,
  // then every min..max seconds.
  trumpet: { first: 8, min: 30, max: 60 },

  // Rooms (shown on the countdowns, the live screens, the party slide and the program)
  rooms: { awards: 'HS11', karaoke: 'HS11', mdtf: 'HS10', party: 'HS10' },

  // Rotating info panel (bottom left)
  slideSeconds: 12,
  greeting: { title: 'Merry Christmas!', text: 'Great to have you here. Enjoy the evening!' },
  about: {
    title: 'FSLRG',
    text: 'Your student council for aerospace and geodesy at TUM.',
    socials: 'fslrg.de · Instagram @fslrg_tum'
  },
  // Party menu (rotating info panel; also in the DJ / Party screen's rotation). One entry per slide.
  // icon = pixel sprite name (js/menuart.js), price = text as shown, note = small line under the item, steam = calm steam animation.
  // Leave pages empty [] to hide the menu slides.
  menu: {
    dwellFactor: 1.3,        // menu slides stay this much longer than a normal slide (slideSeconds x factor)
    pages: [
      { title: 'Menu · Food', items: [
        { icon: 'waffle', name: 'Waffle', price: '€1.00' },
        { icon: 'crepe', name: 'Crêpe', price: '€1.00', note: 'Banana, Nutella or cherry: +€0.25 each' },
        { icon: 'hotdog', name: 'Hot Dog', price: '€1.50' }
      ] },
      { title: 'Menu · Drinks', cols: 2, items: [
        { icon: 'longdrink', name: 'Longdrinks', price: '€2.00', hh: '€1.00' },
        { icon: 'beer', name: 'Beer', price: '€1.50', hh: '€1.00' },
        { icon: 'spezi', name: 'Spezi', price: '€1.50', hh: '€1.00' },
        { icon: 'shot', name: 'Shots', price: '€1.50', hh: '€1.00' }
      ] },
      { title: 'Menu · Warm and punch', items: [
        { icon: 'gluehwein', name: 'Glühwein', price: '€1.50', hh: '€1.00', note: 'With a shot: +€0.50', steam: true },
        { icon: 'cocoa', name: 'Hot Chocolate', price: '€1.50', hh: '€1.00', steam: true },
        { icon: 'punch', name: 'Punch', price: '€1.00', hh: '€1.00' }
      ] }
    ],
    notes: { title: 'Good to know', items: [
      { icon: 'card', name: 'Only card payments!' },
      { icon: 'drop', name: 'Tap water is free.' }
    ] }
  },

  // Happy Hour: switched on/off from the control page. While on, the screen turns gold/red and drinks with an hh price
  // show it (old price struck through). It switches itself off maxMinutes after it was started.
  happyHour: { maxMinutes: 180, title: 'All drinks', price: '€1', text: 'Bar cleared for launch' },

  facts: [
    { title: 'Apollo 8, 1968', text: 'On Christmas Eve 1968 the first humans orbited the Moon. It gave us the famous "Earthrise" photo.' },
    { title: 'Jingle Bells in orbit', text: 'In December 1965 the crew of Gemini 6A played "Jingle Bells" on harmonica and bells: the first music in space.' },
    { title: 'Christmas launch', text: 'On 25 December 2021 the James Webb Space Telescope lifted off on an Ariane 5 from Kourou.' },
    { title: '16 sunrises', text: 'The ISS circles Earth about 16 times a day, so its crew sees 16 sunrises even on Christmas.' },
    { title: 'NORAD tracks Santa', text: 'Since 1955 US air defence (today NORAD) has tracked Santa every year. It started with a misprinted phone number.' }
  ],

  // Shown after the last bus of the night
  goodNight: {
    title: 'No more departures tonight',
    text: 'The last bus has left. Get home safe!',
    hint: 'Taxi Munich · 089 21610'
  },

  // Show the "listed service starts at ..." hint until this time
  earlyHintUntil: '21:45',

  // How often running screens look for a new deployment (minutes)
  versionCheckMinutes: 3,

  // ---------------- /demo/ page: the whole night in about two minutes ----------------
  // Segments play one after another and loop. speed = simulated seconds per real second.
  // Quiet stretches fly by; the "slow" list below eases the speed down around the moments worth watching.
  demo: {
    segments: [
      { from: '18:15', to: '19:30', speed: 1500 },
      { from: '19:30', to: '20:05', speed: 1500 },
      { from: '20:05', to: '20:45', speed: 2000 },
      { from: '20:45', to: '21:00', speed: 1500 },
      { from: '21:00', to: '23:00', speed: 2000 },
      { from: '23:00', to: '23:55', speed: 2000 },
      { from: '23:55', to: '01:20', speed: 1500 },
      { from: '01:20', to: '02:45', speed: 1500 }
    ],
    // The demo follows the same automatic schedule as the live TV (built in app.js from the event times,
    // countdownStartMinutes and djUntil).
    // Slow-motion windows. knots: [simulated seconds from 'at', speed]; the speed eases smoothly between knots and is
    // capped by the segment speed. Only the demo does this; the real screen runs at real time.
    slow: [
      { at: '19:28', knots: [[-600, 1e5], [-30, 80], [-12, 12], [-6, 2.5], [-3.2, 1], [3.0, 1], [6, 6], [16, 8], [24, 20], [40, 1e5]] },     // rocket lifts off, "Head to HS11 now"
      { at: '19:30', knots: [[-600, 1e5], [-16, 40], [-4, 6], [0, 3], [6, 3], [12, 10], [30, 1e5]] },                          // Awards live
      { at: '20:58', knots: [[-600, 1e5], [-60, 100], [-36, 25], [-24, 7], [-18, 2.2], [-14.6, 1], [3.2, 1], [7, 6], [18, 9], [28, 25], [45, 1e5]] }, // A340 roll, rotation, take-off, "Head to HS10 now"
      { at: '21:00', knots: [[-600, 1e5], [-14, 40], [-6, 6], [-2.5, 1.6], [-0.8, 1], [10.2, 1], [15, 6], [22, 15], [40, 1e5]] },                          // MDTF on stage + trumpet
      { at: '22:01', knots: [[-600, 1e5], [-22, 60], [-8, 10], [-3, 3.5], [0, 3], [4, 3.5], [9, 12], [20, 60], [36, 1e5]] },                              // the 22:00 row slides off
      { at: '22:30', knots: [[-600, 1e5], [-22, 60], [-8, 10], [-3, 3.5], [0, 3], [4, 3.5], [9, 12], [20, 60], [36, 1e5]] },                              // back to DJ
      { at: '02:13', knots: [[-600, 1e5], [-22, 60], [-8, 10], [-3, 3.5], [0, 3], [4, 3.5], [9, 12], [20, 60], [36, 1e5]] },                              // last bus
      { at: '02:15', knots: [[-600, 1e5], [-22, 60], [-8, 10], [-3, 3.5], [0, 3], [4, 3.5], [9, 12], [20, 60], [36, 1e5]] }                               // no more departures
    ],
    uBahn: true,
    happyHour: { from: '22:30', to: '23:55' },   // the demo shows Happy Hour during the late DJ / party block
    slideSeconds: 5,
    trumpet: { first: 1, min: 30, max: 60 },
    events: { timing: { sleigh: [28, 12], rocket: [42, 12] }, firstSleigh: 4, firstRocket: 14 }
  }

};
