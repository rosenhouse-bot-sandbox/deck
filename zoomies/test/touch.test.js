import { describe, expect, it } from 'vitest';
import { createTouchPad, firstMode, steerFrom } from '../src/touch.js';

describe('createTouchPad', () => {
  it('drives with held GO and BRAKE and the stick', () => {
    const pad = createTouchPad();
    expect(pad.read()).toMatchObject({ steer: 0, throttle: 0, brake: 0 });
    pad.hold('a', true);
    pad.hold('b', true);
    pad.steer(-0.4);
    expect(pad.read()).toMatchObject({ steer: -0.4, throttle: 1, brake: 1 });
  });

  it('reports a held button as pressed only on the first read', () => {
    const pad = createTouchPad();
    pad.hold('a', true);
    expect(pad.read().pressed.a).toBe(true);
    expect(pad.read().pressed.a).toBe(false);
    pad.hold('a', false);
    expect(pad.read().held.a).toBe(false);
  });

  it('reports a tap as pressed once, even if it was released before the read', () => {
    const pad = createTouchPad();
    pad.tap('start');
    expect(pad.read()).toMatchObject({ pressed: { start: true }, held: { start: false } });
    expect(pad.read().pressed.start).toBe(false);
  });

  it('lets go of everything', () => {
    const pad = createTouchPad();
    pad.hold('a', true);
    pad.steer(1);
    pad.releaseAll();
    expect(pad.read()).toMatchObject({ steer: 0, throttle: 0 });
  });
});

describe('steerFrom', () => {
  it('ignores a finger that only wobbles', () => {
    expect(steerFrom(8, 200)).toBe(0);
    expect(steerFrom(-8, 200)).toBe(0);
  });

  it('steers gently for a small drag and fully at the end of the range', () => {
    expect(steerFrom(60, 200)).toBeGreaterThan(0);
    expect(steerFrom(60, 200)).toBeLessThan(0.1);
    expect(steerFrom(100, 200)).toBeLessThan(0.25);
    expect(steerFrom(200, 200)).toBe(1);
    expect(steerFrom(-400, 200)).toBe(-1);
  });

  it('steers left and right alike, more for a longer drag', () => {
    const drags = [20, 60, 100, 140, 180];
    const steers = drags.map((dx) => steerFrom(dx, 200));
    expect(steers).toEqual([...steers].sort((a, b) => a - b));
    expect(drags.map((dx) => -steerFrom(-dx, 200))).toEqual(steers);
  });

  it('does not steer when the stick has no size', () => {
    expect(steerFrom(0, 0)).toBe(0);
  });
});

describe('firstMode', () => {
  it('starts in touch mode only on a touch screen with no hovering pointer', () => {
    expect(firstMode({ touchScreen: true, hover: false })).toBe('touch');
    expect(firstMode({ touchScreen: true, hover: true })).toBe('pad');
    expect(firstMode({ touchScreen: false, hover: false })).toBe('pad');
  });
});
