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
    { time: '19:45', title: 'FSLRG Awards · HS10' },
    { time: '21:00', title: 'MDTF live on stage · HS11' },
    { time: '23:55', title: 'Program ends' }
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

  // MDTF countdown mode: counts down to this time (the artist takes the stage), the plane takes off, then the on-stage screen
  // stays on for 'minutes' minutes and falls back to normal.
  // leadMinutes: the T-minus reaches zero this many minutes BEFORE the start time ("Head to HS11 now" until then),
  // so people can walk to the room. 0 = zero exactly at the start.
  mdtf: { time: '21:00', minutes: 120, leadMinutes: 2 },

  // Awards countdown mode: counts down to this time, flips to "live" by itself
  // and falls back to normal 'minutes' minutes later.
  awards: { time: '19:45', minutes: 20, leadMinutes: 2 },

  // MDTF's trumpet meme: he picks up the trumpet and plays a few bars. first = seconds after the on-stage screen appears,
  // then every min..max seconds.
  trumpet: { first: 8, min: 30, max: 60 },

  // Rooms (shown on the countdowns, the live screens, the party slide and the program)
  rooms: { awards: 'HS10', karaoke: 'HS10', mdtf: 'HS11', party: 'HS11' },

  // Rotating info panel (bottom left)
  slideSeconds: 12,
  greeting: { title: 'Merry Christmas!', text: 'Great to have you here. Enjoy the evening!' },
  about: {
    title: 'FSLRG',
    text: 'Your student council for aerospace and geodesy at TUM.',
    socials: 'fslrg.de · Instagram @fslrg_tum'
  },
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

  // ---------------- /demo/ page: the whole night in about three minutes ----------------
  // Segments play one after another and loop. speed = simulated seconds per real second.
  demo: {
    segments: [
      { from: '18:15', to: '19:30', speed: 300 },   // doors open, departures list starts late
      { from: '19:30', to: '20:05', speed: 150 },   // Awards countdown -> liftoff -> Awards live
      { from: '20:05', to: '20:45', speed: 330 },   // DJ
      { from: '20:45', to: '21:00', speed: 120 },   // MDTF countdown
      { from: '21:00', to: '23:00', speed: 330 },   // MDTF on stage
      { from: '23:00', to: '23:55', speed: 330 },   // DJ
      { from: '23:55', to: '01:20', speed: 150 },   // buses roll off the board
      { from: '01:20', to: '02:45', speed: 150 }    // last bus, then "no more departures"
    ],
    // Which show mode is on at which simulated time (the live screen takes it from the control page instead)
    schedule: [
      { from: '19:30', to: '20:05', mode: 'countdown' },   // T-0 at 19:43, go to HS10, Awards live at 19:45
      { from: '20:05', to: '20:45', mode: 'dj' },
      { from: '20:45', to: '23:00', mode: 'mdtfcount' },   // T-0 at 20:58, go to HS11, MDTF on stage at 21:00
      { from: '23:00', to: '23:55', mode: 'dj' }
    ],
    // Slow-motion around every mode switch so the changes are easy to see (preset 'switch' = ~x2.5 for about 25 s either side,
    // 'zero' = ~real time around T-0 of a countdown). Only the demo does this; the real screen runs at real time.
    slow: [
      { at: '19:30', preset: 'switch' },    // normal -> Awards countdown
      { at: '19:43', preset: 'zero' },      // T-0 (2 min early): rocket lifts off, then "Head to HS10 now"
      { at: '19:45', preset: 'live' },      // Awards go live
      { at: '20:05', preset: 'switch' },    // Awards -> DJ
      { at: '20:45', preset: 'switch' },    // DJ -> MDTF countdown
      { at: '20:58', preset: 'zero' },      // T-0 (2 min early): the A340 takes off, then "Head to HS11 now"
      { at: '21:00', preset: 'live' },      // MDTF takes the stage
      { at: '23:00', preset: 'switch' }     // MDTF -> DJ
    ],
    uBahn: true,
    slideSeconds: 5,
    trumpet: { first: 5, min: 30, max: 60 },
    events: { timing: { sleigh: [28, 12], rocket: [42, 12] }, firstSleigh: 4, firstRocket: 14 }
  }
};
