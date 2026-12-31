import { clamp } from './motion.js';

const LOOK_TIME = 0.9; // The introduction stands still for this long.
// The second tap of a double tap must not choose what has just appeared there.
const SETTLE_TIME = 0.35;
const FIRST_WAIT = 1.2;
const NEXT_WAIT = 1.4;
const HOLD_TIME = 0.5;
const OOPS_TIME = 3;
const WORD_TIME = 0.45; // It is long enough to read aloud.
// Nobody can skip something before they saw it.
const SEEN_TIME = 0.8;
const REWIND = 5;
// After every option was shown, they stand still so that the player can think. Then they hop together.
const THINK_TIME = 1.3;
const HOP_TIME = 0.6;
const HOPS = 3;
const HOPPING_TIME = 5;

const readingTime = ({ why = '' }) => Math.max(OOPS_TIME, why.split(' ').length * WORD_TIME);

// Runs one scene: it plays, asks, shows every option in turn, lets the player think, and then plays the chosen one to its end.
// A wrong choice shows its mistake, and the player chooses again.
// `calm` is for players who want less motion: nothing moves on its own.
export function createQuiz(scene, { calm = false, onChange = () => {} } = {}) {
  const { options, intro } = scene;
  const previews = options.every(({ preview }) => preview);
  const quiz = {
    phase: 'intro',
    time: 0,
    times: options.map(({ rest = 0 }) => rest),
    chosen: null,
    tried: new Set(),
    showing: null,
    get open() {
      return quiz.phase === 'choose' && quiz.time >= SETTLE_TIME;
    },
    get seen() {
      return quiz.time >= SEEN_TIME;
    },
    // How high the options are above the page, from 0 to 1.
    get hop() {
      const hops = (sinceShown - THINK_TIME) / HOP_TIME;
      return hops > 0 && hops < HOPS ? Math.abs(Math.sin(hops * Math.PI)) : 0;
    },
  };
  let sinceShown = -Infinity; // Seconds since every option was shown.
  let wait = 0;
  let hold = 0;
  let rewinding = false;
  let pointed = null;

  function enter(phase) {
    quiz.phase = phase;
    quiz.time = 0;
    onChange(phase, options[quiz.chosen]);
  }

  function ask(seconds) {
    quiz.chosen = null;
    pointed = null;
    if (previews) pause(seconds);
    else askForTap();
    enter('choose');
  }

  function pause(seconds) {
    quiz.showing = null;
    wait = seconds;
  }

  function askForTap() {
    sinceShown = 0;
    pause(HOPPING_TIME);
  }

  function show(i) {
    quiz.showing = i;
    rewinding = true;
    sinceShown = -Infinity;
  }

  function showAfter(from) {
    const next = options.findIndex((_, i) => previews && i > from && !quiz.tried.has(i));
    if (pointed !== null) show(pointed);
    else if (next >= 0) show(next);
    else askForTap();
  }

  function preview(dt) {
    if (calm) return;
    sinceShown += dt;
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) showAfter(-1);
    }
    if (!previews) return;
    options.forEach(({ rest, preview: end }, i) => {
      const time = quiz.times[i];
      if (i !== quiz.showing) {
        quiz.times[i] = time < rest ? Math.min(rest, time + 2 * dt) : Math.max(rest, time - REWIND * dt);
      } else if (rewinding) {
        quiz.times[i] = Math.max(0, time - REWIND * dt);
        rewinding = quiz.times[i] > 0;
      } else if (time < end) {
        quiz.times[i] = Math.min(end, time + dt);
        hold = HOLD_TIME;
      } else {
        hold -= dt;
        if (hold <= 0) showAfter(i);
      }
    });
  }

  function play(dt) {
    const { right, end, oops } = options[quiz.chosen];
    const last = right ? end : oops.time;
    const time = quiz.times[quiz.chosen];
    if (rewinding) {
      quiz.times[quiz.chosen] = Math.max(0, time - REWIND * dt);
      rewinding = quiz.times[quiz.chosen] > 0;
    } else {
      quiz.times[quiz.chosen] = calm ? last : clamp(time + dt, 0, last);
      if (quiz.times[quiz.chosen] === last) enter(right ? 'done' : 'oops');
    }
  }

  return Object.assign(quiz, {
    step(dt) {
      quiz.time += dt;
      if (quiz.phase === 'intro' && (calm || quiz.time >= intro.time + (previews ? LOOK_TIME : 0))) ask(FIRST_WAIT);
      else if (quiz.phase === 'choose') preview(dt);
      else if (quiz.phase === 'play') play(dt);
      else if (quiz.phase === 'oops' && quiz.time >= readingTime(options[quiz.chosen])) {
        quiz.tried.add(quiz.chosen);
        ask(NEXT_WAIT);
      }
    },
    // Returns whether the option was chosen.
    choose(i) {
      if (!quiz.open || quiz.tried.has(i)) return false;
      quiz.chosen = i;
      quiz.showing = null;
      sinceShown = -Infinity;
      rewinding = !calm;
      enter('play');
      return true;
    },
    // Shows only this option, until the player points at another one or chooses.
    point(i) {
      if (quiz.phase !== 'choose' || quiz.tried.has(i) || i === pointed) return;
      pointed = i;
      wait = 0;
      show(i);
    },
    hurry() {
      if (quiz.seen && (quiz.phase === 'intro' || quiz.phase === 'oops')) quiz.time = Infinity;
    },
  });
}
