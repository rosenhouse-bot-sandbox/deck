import { describe, expect, it } from 'vitest';
import { createTouchPad, firstMode } from '../src/touch.js';

const finger = (id, x, time = 0, y = 0) => ({ id, x, y, time });

describe('createTouchPad', () => {
  it('slides with the finger, wherever it started', () => {
    for (const start of [10, 500]) {
      const pad = createTouchPad();
      pad.down(finger(1, start));
      pad.move(finger(1, start + 30));
      pad.move(finger(1, start + 110));
      expect(pad.read().slide).toBeCloseTo(0.5);
      expect(pad.read().slide).toBe(0);
      pad.move(finger(1, start));
      expect(pad.read().slide).toBeCloseTo(-0.5);
    }
  });

  it('keeps still between two drags', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 0));
    pad.up(finger(1, 0, 900));
    pad.down(finger(1, 400));
    expect(pad.read().slide).toBe(0);
  });

  it('presses once for a tap', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 100));
    expect(pad.read().pressed.x).toBe(false);
    pad.move(finger(1, 104, 50, 3));
    pad.up(finger(1, 104, 100, 3));
    expect(pad.read().pressed.x).toBe(true);
    expect(pad.read().pressed.x).toBe(false);
  });

  it('does not take a drag, a long touch or a lost finger for a tap', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 100));
    pad.move(finger(1, 130));
    pad.move(finger(1, 100));
    pad.up(finger(1, 100, 100));
    pad.down(finger(1, 100, 0));
    pad.up(finger(1, 100, 400));
    pad.down(finger(1, 100, 0));
    pad.cancel(finger(1, 100, 100));
    pad.up(finger(1, 100, 100));
    expect(pad.read().pressed.x).toBe(false);
  });

  it('allows a tap some time and some reach, in any direction', () => {
    const tapped = (reach, time) => {
      const pad = createTouchPad();
      pad.down(finger(1, 0));
      pad.move(finger(1, 0, 10, reach));
      pad.up(finger(1, 0, time, reach));
      return pad.read().pressed.x;
    };
    expect(tapped(11, 240)).toBe(true);
    expect(tapped(14, 240)).toBe(false);
    expect(tapped(11, 260)).toBe(false);
  });

  it('uses the item as soon as a finger lands on its button, once, and still steers', () => {
    const pad = createTouchPad();
    pad.down({ ...finger(1, 0), onItem: true });
    expect(pad.read().pressed.x).toBe(true);
    pad.move(finger(1, 110));
    expect(pad.read()).toEqual({ slide: 0.5, pressed: { x: false } });
    pad.up(finger(1, 110, 100));
    pad.down({ ...finger(1, 0), onItem: true });
    pad.read();
    pad.up(finger(1, 0, 100));
    expect(pad.read().pressed.x).toBe(false);
  });

  it('taps with a second finger while the first one steers', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 0));
    pad.move(finger(1, 110));
    pad.down(finger(2, 700, 1000));
    pad.move(finger(2, 706, 1010));
    pad.up(finger(2, 706, 1100));
    pad.move(finger(1, 220));
    expect(pad.read()).toEqual({ slide: 1, pressed: { x: true } });
  });

  it('hands the steering to the finger that stays', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 0));
    pad.down(finger(2, 300));
    pad.move(finger(2, 350));
    pad.up(finger(1, 0, 900));
    expect(pad.read().slide).toBe(0);
    pad.move(finger(2, 460));
    expect(pad.read().slide).toBeCloseTo(0.5);
  });

  it('knows whether the player has learned to drag', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 0));
    pad.move(finger(1, 0, 0, 50));
    pad.up(finger(1, 0));
    expect(pad.hasDragged()).toBe(false);
    pad.down(finger(1, 0));
    pad.move(finger(1, 50));
    expect(pad.hasDragged()).toBe(true);
    pad.reset();
    expect(pad.hasDragged()).toBe(true);
  });

  it('forgets everything on reset', () => {
    const pad = createTouchPad();
    pad.down(finger(1, 0));
    pad.move(finger(1, 50));
    pad.down(finger(2, 0));
    pad.up(finger(2, 0));
    pad.reset();
    pad.move(finger(1, 100));
    pad.up(finger(1, 100));
    expect(pad.read()).toEqual({ slide: 0, pressed: { x: false } });
    pad.down(finger(3, 0));
    pad.move(finger(3, 110));
    expect(pad.read().slide).toBeCloseTo(0.5);
  });
});

describe('firstMode', () => {
  it('starts in touch mode only on a touch screen with no hovering pointer', () => {
    expect(firstMode({ touchScreen: true, hover: false })).toBe('touch');
    expect(firstMode({ touchScreen: true, hover: true })).toBe('pad');
    expect(firstMode({ touchScreen: false, hover: false })).toBe('pad');
  });

  it('starts an iPhone or iPad in touch mode, even with a trackpad', () => {
    expect(firstMode({ touchScreen: true, hover: true, ios: true })).toBe('touch');
  });
});
