import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createQuiz } from '../src/quiz.js';

const PICTURES = {
  intro: { time: 1 },
  options: [
    { id: 'wrong', rest: 0.5, preview: 2, oops: { time: 1.5 } },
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

  test('a tap skips the introduction and the mistake, but not before they were seen', () => {
    const skips = () => {
      const { phase } = quiz;
      quiz.hurry();
      quiz.step(0.02);
      return quiz.phase !== phase;
    };
    expect(skips()).toBe(false);
    run(0.9);
    expect(skips()).toBe(true);
    run(0.4);
    quiz.choose(WRONG);
    expect(skips()).toBe(false);
    runUntil('oops');
    expect(skips()).toBe(false);
    run(0.9);
    expect(skips()).toBe(true);
    expect(quiz.phase).toBe('choose');
  });

  test('the tap that skips the introduction chooses nothing', () => {
    run(0.9);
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
    expect(quiz.rounds).toBe(Math.floor((shown.length - 1) / 3));
  });

  test('a picture that a controller points at plays alone', () => {
    runUntil('choose');
    quiz.point(SILLY);
    expect(quiz.showing).toBe(SILLY);
    const most = PICTURES.options.map(() => 0);
    for (let i = 0; i < 500; i++) {
      quiz.step(0.02);
      quiz.times.forEach((time, option) => (most[option] = Math.max(most[option], time)));
    }
    expect(most).toEqual([0.5, 1, 1]);
    quiz.point(WRONG);
    expect(quiz.showing).toBe(WRONG);
    quiz.choose(WRONG);
    runUntil('oops');
    runUntil('choose');
    run(2);
    expect(quiz.showing).toBe(RIGHT);
    quiz.point(WRONG);
    expect(quiz.showing).toBe(RIGHT);
  });

  test('each preview plays from its start to its end, and then rests', () => {
    runUntil('choose');
    run(0.4);
    let [lowest, highest, held] = [Infinity, 0, 0];
    while (quiz.showing !== RIGHT) {
      quiz.step(0.02);
      if (quiz.times[WRONG] === 2) held += 0.02;
      lowest = Math.min(lowest, quiz.times[WRONG]);
      highest = Math.max(highest, quiz.times[WRONG]);
    }
    expect([lowest, highest]).toEqual([0, 2]);
    expect(held).toBeGreaterThan(0.4);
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
    run(3);
    expect([RIGHT, SILLY]).toContain(quiz.showing);
    run(10);
    expect(quiz.showing).not.toBe(WRONG);
    expect(quiz.choose(RIGHT)).toBe(true);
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
  quiz.step(0.02);
  expect(quiz.phase).toBe('done');
  expect(quiz.times[RIGHT]).toBe(4);
});
