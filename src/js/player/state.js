/* Everything that changes while playing. Only the files of this folder read or change it; the rest of the app calls their functions. */
export const P = {
  // what comes after what
  queue: [],
  source: [], // the same songs in their own order, for when shuffling stops
  ready: null, // {id, url}: the next song, fetched early
  sleep: null, // a time, or 'end' for the end of what is playing
  // the sound in the player now
  url: null, // of a whole song; released when the sound changes
  cut: false, // it is a couplet's own sound, not the whole song
  off: 0, // where that sound begins in the song
  turn: 0, // raised at every change, so that a slower, older one gives up
  counted: false,
  second: -1,
  // The place. S.pos is the truth: it follows the song every second, and every deliberate move goes through jump() or
  // load(). iPhone loads a song only on the first tap and may ignore an early seek, so `want` holds the place until the
  // player really gets there.
  want: null,
  tries: 0,
  slips: 0,
  drag: false,
  // couplets being played one after another: {q: [{t: song id, c: couplet}], i, wait, key}
  run: null,
  // Where to go back after a couplet that was only being tried: {id, pos, on, run, until}.
  // until 'end': when the couplet ends. until 'sheet': when the open sheet closes, however many are tried in it.
  home: null,
  timer: 0,
};
