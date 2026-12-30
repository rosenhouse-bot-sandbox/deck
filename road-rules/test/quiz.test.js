import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createQuiz } from '../src/quiz.js';

const PICTURES = {
  intro: { time: 1 },
  options: [
    { id: 'wrong', rest: 0.5, preview: 2, oops: { time: 1.5 }, why: 'Because.' },
    { id: 'right', right: true, rest: 1, preview: 2, end: 4 },
    { id: 'silly', rest: 0.2, preview: 1, oops: { time: 1 } },
  ],
};
const CARDS = { intro: { time: 1 }, options: PICTURES.options.map(({ preview, rest, ...option }) => option) };
const [WRONG, RIGHT, SILLY] = [0, 1, 2];

let quiz;
let onChange;
function start(scene, options) {
  onChange = vi.fn();
  quiz = createQuiz(scene, { onChange, ...options });
}
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 50); i++) quiz.step(0.02);
}
function runUntil(phase) {
  for (let i = 0; i < 1000 && quiz.phase !== phase; i++) quiz.step(0.02);
  expect(quiz.phase).toBe(phase);
}

describe('pictures', () => {
  beforeEach(() => start(PICTURES));

  test('the scene plays before it asks', () => {
    run(1.5);
    expect(quiz.phase).toBe('intro');
    expect(quiz.choose(RIGHT)).toBe(false);
    run(1);
    expect(quiz.phase).toBe('choose');
    expect(quiz.times).toEqual([0.5, 1, 0.2]);
  });

  test('a tap skips the introduction', () => {
    quiz.hurry();
    quiz.step(0.02);
    expect(quiz.phase).toBe('choose');
  });

  test('the tap that skips the introduction chooses nothing', () => {
    quiz.hurry();
    quiz.step(0.02);
    expect(quiz.choose(RIGHT)).toBe(false);
    run(0.4);
    expect(quiz.choose(RIGHT)).toBe(true);
  });

  test('every picture shows what it means, one after the other, again and again', () => {
    runUntil('choose');
    run(0.4);
    const shown = [];
    for (let i = 0; i < 1000; i++) {
      quiz.step(0.02);
      if (quiz.showing !== null && shown.at(-1) !== quiz.showing) shown.push(quiz.showing);
      quiz.times.forEach((time, option) => option !== quiz.showing && shown.length < 2 && expect(time).toBe(PICTURES.options[option].rest));
    }
    expect(shown.slice(0, 5)).toEqual([WRONG, RIGHT, SILLY, WRONG, RIGHT]);
    expect(quiz.rounds).toBeGreaterThan(0);
  });

  test('each preview plays from its start to its end, and then rests', () => {
    runUntil('choose');
    run(0.4);
    let [lowest, highest] = [Infinity, 0];
    while (quiz.showing !== RIGHT) {
      quiz.step(0.02);
      lowest = Math.min(lowest, quiz.times[WRONG]);
      highest = Math.max(highest, quiz.times[WRONG]);
    }
    expect([lowest, highest]).toEqual([0, 2]);
    run(1);
    expect(quiz.times[WRONG]).toBe(0.5);
  });

  test('the right choice plays to its end', () => {
    runUntil('choose');
    run(0.4);
    expect(quiz.choose(RIGHT)).toBe(true);
    expect(quiz.phase).toBe('play');
    run(3.9);
    expect(quiz.phase).toBe('play');
    runUntil('done');
    expect(quiz.times[RIGHT]).toBe(4);
    expect(onChange.mock.lastCall).toEqual(['done', PICTURES.options[RIGHT]]);
    run(5);
    expect(quiz.phase).toBe('done');
  });

  test('a wrong choice stops at its mistake, and then the others can be chosen', () => {
    runUntil('choose');
    run(0.4);
    quiz.choose(WRONG);
    runUntil('oops');
    expect(quiz.times[WRONG]).toBe(1.5);
    expect(onChange.mock.lastCall).toEqual(['oops', PICTURES.options[WRONG]]);
    runUntil('choose');
    run(0.4);
    expect(quiz.choose(WRONG)).toBe(false);
    run(10);
    expect(quiz.showing).not.toBe(WRONG);
    expect(quiz.choose(RIGHT)).toBe(true);
  });

  test('a mistake with words to read stays longer', () => {
    const oopsTime = (option) => {
      start(PICTURES);
      runUntil('choose');
    run(0.4);
      quiz.choose(option);
      runUntil('oops');
      let time = 0;
      for (; quiz.phase === 'oops'; time += 0.02) quiz.step(0.02);
      return time;
    };
    expect(oopsTime(WRONG)).toBeGreaterThan(oopsTime(SILLY) + 1);
  });

  test('no second choice counts while the first one plays', () => {
    runUntil('choose');
    run(0.4);
    quiz.choose(WRONG);
    expect(quiz.choose(RIGHT)).toBe(false);
    expect(quiz.chosen).toBe(WRONG);
  });
});

test('cards wait still to be chosen', () => {
  start(CARDS);
  runUntil('choose');
    run(0.4);
  run(10);
  expect(quiz.showing).toBeNull();
  expect(quiz.times).toEqual([0, 0, 0]);
  quiz.choose(RIGHT);
  run(1);
  expect(quiz.times[RIGHT]).toBeCloseTo(1, 1);
});

test('nothing moves on its own for players who want less motion', () => {
  start(PICTURES, { calm: true });
  quiz.step(0.02);
  expect(quiz.phase).toBe('choose');
  run(10);
  expect(quiz.times).toEqual([0.5, 1, 0.2]);
  quiz.choose(RIGHT);
  run(0.5);
  expect(quiz.phase).toBe('done');
  expect(quiz.times[RIGHT]).toBe(4);
});
