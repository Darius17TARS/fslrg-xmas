/* ============================================================
   DEPARTURES — Bus stop Lilienthalstraße
   One line per bus. Keep times as "HH:MM". Times after midnight
   ("00:13") automatically count as the same party night.
   conn = connection at the bus's final stop
   via  = alternative connection at an intermediate stop (optional)
   ============================================================ */
window.DEPARTURES = {
  stop: 'Lilienthalstraße',
  disclaimer: 'Timetable without guarantee',
  list: [
    { time: '22:00', line: 'X200', to: 'Ostbahnhof (U)(S)(R)',  conn: { time: '22:23', line: 'S5', to: 'München-Pasing' }, via: { stop: 'Karl-Preis-Platz (U)', time: '22:17', line: 'U2', to: 'Feldmoching' } },
    { time: '22:11', line: '241',  to: 'Haar (S)',              conn: { time: '22:50', line: 'S6', to: 'Tutzing' },        via: { stop: 'Ottobrunn (S)',        time: '22:28', line: 'S5', to: 'München-Pasing' } },
    { time: '22:13', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '22:36', line: 'U5', to: 'Laimer Platz' } },
    { time: '22:20', line: 'X200', to: 'Ostbahnhof (U)(S)(R)',  conn: { time: '22:46', line: 'S2', to: "Petershausen (Obb)" }, via: { stop: 'Karl-Preis-Platz (U)', time: '22:37', line: 'U2', to: 'Feldmoching' } },
    { time: '22:31', line: '241',  to: 'Haar (S)',              conn: { time: '23:10', line: 'S6', to: 'Tutzing' },        via: { stop: 'Ottobrunn (S)',        time: '22:48', line: 'S5', to: 'München-Pasing' } },
    { time: '22:33', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '22:56', line: 'U5', to: 'Laimer Platz' } },
    { time: '22:40', line: 'X200', to: 'Ostbahnhof (U)(S)(R)',  conn: { time: '23:08', line: 'RE5', op: 'BRB', to: 'München Hbf' }, via: { stop: 'Karl-Preis-Platz (U)', time: '22:57', line: 'U2', to: 'Feldmoching' } },
    { time: '22:51', line: '241',  to: 'Haar (S)',              conn: { time: '23:30', line: 'S6', to: 'Tutzing' },        via: { stop: 'Ottobrunn (S)',        time: '23:08', line: 'S5', to: 'München-Pasing' } },
    { time: '22:53', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '23:16', line: 'U5', to: 'Laimer Platz' } },
    { time: '23:11', line: '241',  to: 'Haar (S)',              conn: { time: '23:50', line: 'S6', to: 'Tutzing' },        via: { stop: 'Ottobrunn (S)',        time: '23:48', line: 'S5', to: 'München-Pasing' } },
    { time: '23:13', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '23:36', line: 'U5', to: 'Laimer Platz' } },
    { time: '23:31', line: '241',  to: 'Haar (S)',              conn: { time: '00:30', line: 'S6', to: 'Tutzing' },        via: { stop: 'Ottobrunn (S)',        time: '00:28', line: 'S5', to: 'München-Pasing' } },
    { time: '23:33', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '23:56', line: 'U5', to: 'Laimer Platz' } },
    { time: '23:51', line: '241',  to: 'Haar (S)',              conn: { time: '00:30', line: 'S6', to: 'Tutzing' },        via: { stop: 'Ottobrunn (S)',        time: '00:28', line: 'S5', to: 'München-Pasing' } },
    { time: '23:53', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '00:16', line: 'U5', to: 'Laimer Platz' } },
    { time: '00:13', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '00:36', line: 'U5', to: 'Laimer Platz' } },
    { time: '00:33', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '01:08', line: 'U5', to: 'Laimer Platz' } },
    { time: '00:53', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '01:38', line: 'U5', to: 'Laimer Platz' } },
    { time: '01:33', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '02:08', line: 'U5', to: 'Laimer Platz' } },
    { time: '02:13', line: '210',  to: 'Neuperlach Süd (U)(S)', conn: { time: '02:38', line: 'U5', to: 'Laimer Platz' } }
  ],

  // Badge colours (MVV-style). Add lines here if you add new ones.
  colors: {
    bus: '#00586a',
    S1: '#16b4e2', S2: '#76b82a', S3: '#951b81', S4: '#e30613', S5: '#005e82', S6: '#00975f',
    S7: '#943126', S8: '#2d2b29', S20: '#ed6b83',
    U1: '#52822f', U2: '#c3022d', U3: '#ec6726', U4: '#00a984', U5: '#bc7a00', U6: '#0065ae',
    RE: '#4b5563', U: '#0065ae', S: '#408335', R: '#6b7280'
  }
};
