import { describe, expect, it } from 'vitest';
import { RAMP_HEIGHT, RAMP_LENGTH, courseFor } from '../src/course.js';
import { LEVELS, trackFor } from '../src/levels.js';
import { pointAt, wrapDelta } from '../src/track.js';

describe.each(LEVELS)('course of $name', (level) => {
  const track = trackFor(level);
  const course = courseFor(track, level);
  const things = Object.entries(course).flatMap(([kind, list]) => list.map((thing) => ({ kind, ...thing })));

  it('puts everything on the road', () => {
    for (const thing of things) expect(Math.abs(thing.offset) + (thing.sway ?? 0), thing.kind).toBeLessThan(level.halfWidth);
  });

  it('gives everything a place in the world', () => {
    for (const { s, offset, x, z } of things) {
      const spot = pointAt(track, s, offset);
      expect(Math.hypot(x - spot.x, z - spot.z)).toBeCloseTo(0);
    }
  });

  it('leaves a gap between boxes, pads, ramps, critters and rows of coins', () => {
    const solid = things.filter((thing) => !thing.height);
    for (const a of solid) {
      for (const b of solid) {
        if (a.kind !== b.kind) expect(Math.abs(wrapDelta(a.s - b.s, track.n)), `${a.kind} and ${b.kind}`).toBeGreaterThan(5);
      }
    }
  });

  it('keeps the grid and the start line clear', () => {
    for (const { kind, s } of things) expect(Math.abs(wrapDelta(s, track.n)), kind).toBeGreaterThan(20);
  });

  it('lays each row of boxes across the road', () => {
    const rows = Map.groupBy(course.boxes, ({ s }) => s);
    expect(rows.size).toBe(4);
    for (const row of rows.values()) {
      const offsets = row.map(({ offset }) => offset);
      expect(new Set(offsets).size).toBe(4);
      expect(Math.max(...offsets) - Math.min(...offsets)).toBeGreaterThan(level.halfWidth);
    }
  });

  it('puts pads and ramps on both sides of the road', () => {
    for (const list of [course.pads, course.ramps]) expect(new Set(list.map(({ offset }) => Math.sign(offset))).size).toBe(2);
  });

  it('puts ramps where the road runs straight enough to land on', () => {
    for (const ramp of course.ramps) {
      const takeOff = pointAt(track, ramp.s + RAMP_LENGTH, ramp.offset);
      const flight = 22;
      const dx = Math.sin(takeOff.heading) * flight * track.spacing;
      const dz = Math.cos(takeOff.heading) * flight * track.spacing;
      const centre = pointAt(track, ramp.s + RAMP_LENGTH + flight);
      expect(Math.hypot(takeOff.x + dx - centre.x, takeOff.z + dz - centre.z)).toBeLessThan(level.halfWidth + level.shoulder);
    }
  });

  it('puts ramps where the road does not fall as fast as they rise', () => {
    for (const { s, offset } of course.ramps) {
      const fall = pointAt(track, s, offset).y - pointAt(track, s + RAMP_LENGTH, offset).y;
      expect(RAMP_HEIGHT - fall).toBeGreaterThan(RAMP_HEIGHT / 2);
    }
  });

  it('hangs coins in the air after each ramp', () => {
    for (const ramp of course.ramps) {
      const jumpCoins = course.coins.filter((coin) => coin.height > 0 && wrapDelta(coin.s - ramp.s, track.n) > 0 && wrapDelta(coin.s - ramp.s, track.n) < 25);
      expect(jumpCoins).toHaveLength(3);
    }
  });
});
