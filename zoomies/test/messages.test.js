import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/items.js';
import { ITEM_HELP, createItemTips, messagesFor } from '../src/messages.js';
import { COINS_PER_BOOST } from '../src/race.js';

const P1 = { name: 'P1', human: true };
const P2 = { name: 'P2', human: true };
const BOT = { name: 'Bot 1', human: false };

describe('messages', () => {
  it('tell both players about a hit', () => {
    expect(messagesFor({ type: 'hit', item: 'goo', racer: P1, by: P2 }, 3)).toEqual([
      { racer: P1, text: 'P2 slimed you!' },
      { racer: P2, text: 'You slimed P1!' },
    ]);
  });

  it('leave bots out', () => {
    expect(messagesFor({ type: 'hit', item: 'ball', racer: BOT, by: P1 }, 3)).toEqual([{ racer: P1, text: 'You bonked Bot 1!' }]);
    expect(messagesFor({ type: 'hit', item: 'ball', racer: BOT, by: BOT }, 3)).toEqual([]);
  });

  it('tease a player who hits themselves', () => {
    expect(messagesFor({ type: 'hit', item: 'goo', racer: P1, by: P1 }, 3)).toEqual([{ racer: P1, text: 'You slimed yourself!' }]);
  });

  it('tell the user of an item that hits everyone just once', () => {
    for (const item of ['zap', 'splat']) {
      expect(messagesFor({ type: 'hit', item, racer: BOT, by: P1 }, 3)).toEqual([]);
      expect(messagesFor({ type: 'use', item, racer: P1 }, 3)).toHaveLength(1);
    }
  });

  it('praise a block', () => {
    expect(messagesFor({ type: 'block', item: 'ball', racer: P1, by: P2 }, 3)).toEqual([
      { racer: P1, text: 'Blocked!' },
      { racer: P2, text: 'P1 blocked it!' },
    ]);
  });

  it('praise a block of your own item, or of one that hits everyone, just once', () => {
    expect(messagesFor({ type: 'block', item: 'goo', racer: P1, by: P1 }, 3)).toEqual([{ racer: P1, text: 'Blocked!' }]);
    for (const item of ['zap', 'splat']) {
      expect(messagesFor({ type: 'block', item, racer: P1, by: P2 }, 3)).toEqual([{ racer: P1, text: 'Blocked!' }]);
    }
  });

  it('warn whoever the bees are after', () => {
    expect(messagesFor({ type: 'use', item: 'bees', racer: BOT, target: P1 }, 3)).toEqual([{ racer: P1, text: 'Bees are after you!' }]);
    expect(messagesFor({ type: 'use', item: 'bees', racer: P1, target: undefined }, 3)).toEqual([]);
  });

  it('announce the last lap and a coin boost', () => {
    expect(messagesFor({ type: 'lap', racer: P1, lap: 2 }, 3)).toEqual([]);
    expect(messagesFor({ type: 'lap', racer: P1, lap: 3 }, 3)).toEqual([{ racer: P1, text: 'Final lap!' }]);
    expect(messagesFor({ type: 'jackpot', racer: P1 }, 3)).toEqual([{ racer: P1, text: `${COINS_PER_BOOST} coins: boost!` }]);
  });

  it('say nothing about other events', () => {
    expect(messagesFor({ type: 'go' }, 3)).toEqual([]);
    expect(messagesFor({ type: 'pickup', racer: P1 }, 3)).toEqual([]);
  });

  it('have a word for every item that hits', () => {
    for (const item of Object.keys(ITEMS).filter((name) => ITEMS[name].hits)) {
      expect(messagesFor({ type: 'hit', item, racer: P1, by: BOT }, 3)[0].text, item).toMatch(/^Bot 1 \w+ you!$/);
    }
  });
});

describe('item tips', () => {
  const pickup = (item, human = true) => ({ type: 'pickup', item, racer: { human, item: null } });

  it('explain every power-up, once', () => {
    const tips = createItemTips();
    for (const item of Object.keys(ITEMS)) {
      const event = pickup(item);
      expect(tips(event)).toEqual([{ racer: event.racer, text: ITEM_HELP[item] }]);
      expect(ITEM_HELP[item]).toBeTruthy();
      expect(tips(event)).toEqual([]);
    }
  });

  it('leave out bots and other events', () => {
    const tips = createItemTips();
    expect(tips(pickup('goo', false))).toEqual([]);
    expect(tips({ ...pickup('goo'), type: 'use' })).toEqual([]);
    expect(tips(pickup('goo'))).toHaveLength(1);
  });
});
