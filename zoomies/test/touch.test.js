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
  it('scales a drag to the range and caps it', () => {
    expect(steerFrom(50, 100)).toBe(0.5);
    expect(steerFrom(-300, 100)).toBe(-1);
    expect(steerFrom(300, 100)).toBe(1);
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
