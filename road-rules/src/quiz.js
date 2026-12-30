import { clamp } from './motion.js';

const LOOK_TIME = 0.9; // The introduction stands still for this long.
// The second tap of a double tap must not choose what has just appeared there.
const SETTLE_TIME = 0.35;
const FIRST_WAIT = 1.2;
const NEXT_WAIT = 1.4;
const HOLD_TIME = 0.5;
const OOPS_TIME = 2.6;
// Nobody can skip something before they saw it.
const SEEN_TIME = 0.8;
const REWIND = 5;

// Runs one scene: it plays, asks, shows every option in turn, and then plays the chosen one to its end.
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
    rounds: 0,
    get open() {
      return quiz.phase === 'choose' && quiz.time >= SETTLE_TIME;
    },
    get seen() {
      return quiz.time >= SEEN_TIME;
    },
  };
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
    quiz.showing = null;
    pointed = null;
    wait = seconds;
    enter('choose');
  }

  function show(from) {
    const order = options.map((_, i) => (from + 1 + i) % options.length);
    quiz.showing = pointed ?? order.find((i) => !quiz.tried.has(i));
    if (quiz.showing <= from) quiz.rounds++;
    rewinding = true;
  }

  function preview(dt) {
    if (!previews || calm) return;
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) show(-1);
    }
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
        if (hold <= 0) show(i);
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
      else if (quiz.phase === 'oops' && quiz.time >= OOPS_TIME) {
        quiz.tried.add(quiz.chosen);
        ask(NEXT_WAIT);
      }
    },
    // Returns whether the option was chosen.
    choose(i) {
      if (!quiz.open || quiz.tried.has(i)) return false;
      quiz.chosen = i;
      quiz.showing = null;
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
