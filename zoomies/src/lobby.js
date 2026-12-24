import { TOUCH } from './touch.js';

const GRID_SIZE = 6;
const PLAYER_COLORS = [0xff4d4d, 0x3d8bff, 0xffd23d, 0x4ddb6a];
const BOT_COLORS = [0xb06bff, 0xff8c2e, 0x35d6c8, 0xff7ac8, 0x9aa3ad];

// A slot holds the gamepad index of the player who joined it.
export const createSlots = () => PLAYER_COLORS.map((color) => ({ color, joined: false, pad: null, assist: false }));

// Frees the slots of players whose pads are gone. Returns whether any slot was freed.
export function dropMissing(slots, pads) {
  const gone = slots.filter((slot) => slot.joined && !pads.has(slot.pad));
  for (const slot of gone) slot.joined = false;
  return gone.length > 0;
}

// Applies one frame of presses to the join screen.
// Returns 'hub' or 'start' when a player asks to leave the screen, 'changed' when a slot changed, else null.
export function updateLobby(slots, pads) {
  let outcome = dropMissing(slots, pads) ? 'changed' : null;
  const change = (slot, fields) => {
    Object.assign(slot, fields);
    outcome = 'changed';
  };
  for (const [index, pad] of pads) {
    const slot = slots.find((s) => s.joined && s.pad === index);
    const free = slots.find((s) => !s.joined);
    // B goes back, so with nobody joined it leaves the game.
    if (pad.pressed.y || (pad.pressed.b && !slots.some((s) => s.joined))) return 'hub';
    if (slot && pad.pressed.start) return 'start';
    if (slot && pad.pressed.b) change(slot, { joined: false });
    else if (slot && pad.pressed.x) change(slot, { assist: !slot.assist });
    else if (!slot && free && pad.pressed.a) change(free, { joined: true, pad: index, assist: false });
  }
  return outcome;
}

const bots = (count, slowest, step) => BOT_COLORS.slice(0, count).map((color, i) => ({ human: false, name: `Bot ${i + 1}`, color, skill: slowest + step * i }));

// Lists the racers for the grid: joined players first, then bots of rising skill.
export function entrantsFor(slots) {
  const humans = slots
    .filter((slot) => slot.joined)
    .map((slot) => ({ human: true, name: `P${slots.indexOf(slot) + 1}`, color: slot.color, pad: slot.pad, assist: slot.assist }));
  return [...humans, ...bots(GRID_SIZE - humans.length, 0.86, 0.03)];
}

// Lists the racers for a touch screen's one player. A guided racer rarely leaves the road, so the bots are faster.
export const soloEntrants = () => [{ human: true, name: 'You', color: PLAYER_COLORS[0], pad: TOUCH, guided: true }, ...bots(GRID_SIZE - 1, 0.95, 0.02)];
