/* ------------------------------------------------------------------
   GAME SETTINGS  (edit this file to tune the game, no other file needed)
   ------------------------------------------------------------------ */
window.QUIZ_CONFIG = {
  title: 'HoloCheck',

  timer: 10,            // default seconds to answer in timed mode
  bonusTimer: 10,       // seconds to type the song title after the singer is right (Blitz bonus round)
  defaultRounds: 10,
  roundOptions: [5, 10, 20],

  typoTolerance: true,  // accept small spelling slips, e.g. "Pekora Usda"
  sfx: true,            // small beeps for right / wrong answers

  scoring: {
    songBonus: 50,      // extra points for naming the song in Blitz
    streakBonus: 10,    // per consecutive right answer, starting from the 2nd
    streakCap: 5        // streak bonus stops growing after this many
  },

  audio: {
    volume: 0.8,              // starting volume, 0 to 1
    startRange: [0.15, 0.6],  // when a song has no `start`, pick a random point inside this share of the track
    safeSpan: 25,             // keep the random start at least this many seconds before the end
    bonusPlaySeconds: 12,     // how long the song keeps playing while you type the bonus answer
    revealPlaySeconds: 10     // how long it keeps playing on the answer screen
  },

  /* ---- MODES ----
     Blitz:       type 'blitz' — plays one 10s clip on a 10s clock, then gives graceTimer (3s)
                  as a final moment to guess before timing out, plus a song-title bonus round.
     Progressive: type 'progressive' — Songdle/Audyn style. Search by song title or artist/singer
                  with NO timer. Starts with a short snippet and unlocks more duration on each
                  wrong guess or skip (5 tries total). Shorter duration scores more.
  */
  modes: [
    {
      id: 'blitz',
      type: 'blitz',
      name: 'Blitz',
      tagline: '10 seconds to guess the singer. Name the song for a bonus.',
      stages: [10],
      singerPoints: [100],
      timer: 10,
      graceTimer: 3,
      timeBonusPerSecond: 10
    },
    {
      id: 'progressive',
      type: 'progressive',
      name: 'Progressive',
      tagline: 'Search title or artist. Wrong guesses or skips unlock more of the song. 5 tries, no timer.',
      stages: [1, 2, 4, 7, 12],
      stagePoints: [500, 400, 300, 200, 100],
      timer: 0
    }
  ]
};
