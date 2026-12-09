/* ============================================================
   FSLRG Weihnachts-Infoscreen — EASY CONFIG
   Edit freely; everything here is plain text. Save + push, and
   any running screen reloads itself within a few minutes
   (bump the number in version.json so screens notice).
   ============================================================ */
window.INFOSCREEN_CONFIG = {
  kicker: 'FSLRG präsentiert',
  title: 'Weihnachtsfeier',
  subtitle: 'Fachschaft Luftfahrt, Raumfahrt & Geodäsie',

  // Party programme. Leave empty [] to hide the programme slide.
  // Times after midnight are fine ("00:30"), the evening is treated as one night.
  // Example:
  //   { time: '19:00', title: 'Einlass & Glühwein' },
  //   { time: '20:00', title: 'Buffet' },
  //   { time: '21:30', title: 'Wichteln' },
  program: [],

  // Rotating info panel (bottom left)
  slideSeconds: 12,
  greeting: { title: 'Frohe Weihnachten!', text: 'Schön, dass ihr da seid. Genießt den Abend!' },
  about: {
    title: 'Fachschaft LRG',
    text: 'Eure Studierendenvertretung für Luftfahrt, Raumfahrt und Geodäsie an der TUM.',
    socials: 'fslrg.de · Instagram @fslrg_tum'
  },
  facts: [
    { title: 'Apollo 8, 1968', text: 'An Heiligabend 1968 umkreisten die ersten Menschen den Mond. Dabei entstand das berühmte Foto „Earthrise“.' },
    { title: 'Jingle Bells im Orbit', text: 'Im Dezember 1965 spielte die Crew von Gemini 6A „Jingle Bells“ auf Mundharmonika und Glöckchen: die erste Musik im All.' },
    { title: 'Weihnachts-Launch', text: 'Am 25. Dezember 2021 startete das James-Webb-Weltraumteleskop auf einer Ariane 5 von Kourou aus ins All.' },
    { title: '16 Sonnenaufgänge', text: 'Die ISS umrundet die Erde rund 16-mal am Tag. Ihre Crew sieht also auch an Weihnachten 16 Sonnenaufgänge.' },
    { title: 'NORAD trackt Santa', text: 'Seit 1955 verfolgt die US-Luftverteidigung (heute NORAD) jedes Jahr den Weihnachtsmann. Auslöser war eine falsch gedruckte Telefonnummer.' }
  ],

  // Shown after the last bus of the night
  goodNight: {
    title: 'Keine Abfahrten mehr',
    text: 'Für heute fährt hier kein Bus mehr. Kommt gut heim!',
    hint: 'Taxi München · 089 21610'
  },

  // Show the "listed service starts at ..." hint until this time
  earlyHintUntil: '21:45',

  // How often running screens look for a new deployment (minutes)
  versionCheckMinutes: 3
};
