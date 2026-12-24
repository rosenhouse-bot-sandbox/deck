import { COINS_PER_BOOST } from './race.js';

export const ITEM_HELP = {
  turbo: 'Go super fast',
  shield: 'Block one hit',
  spring: 'Leap over everything',
  goo: 'Drop a slippery trap',
  ball: 'Bonk the racer ahead',
  giant: 'Grow and squash',
  splat: 'Paint their screens',
  bees: 'Sting the leader',
  zap: 'Shrink everyone',
};

const DID = { goo: 'slimed', ball: 'bonked', bees: 'stung', giant: 'squashed', splat: 'splatted', zap: 'shrank' };
// These hit many racers at once, so their user hears about it once.
const SWEEPING = { splat: 'Splat!', zap: 'Zap!' };

function everyMessage(event, laps) {
  const { type, item, racer, by } = event;
  if (type === 'hit') {
    if (racer === by) return [{ racer, text: `You ${DID[item]} yourself!` }];
    const toVictim = { racer, text: `${by.name} ${DID[item]} you!` };
    return SWEEPING[item] ? [toVictim] : [toVictim, { racer: by, text: `You ${DID[item]} ${racer.name}!` }];
  }
  if (type === 'block') {
    const toVictim = { racer, text: 'Blocked!' };
    return SWEEPING[item] || racer === by ? [toVictim] : [toVictim, { racer: by, text: `${racer.name} blocked it!` }];
  }
  if (type === 'use' && SWEEPING[item]) return [{ racer, text: SWEEPING[item] }];
  if (type === 'use' && event.target) return [{ racer: event.target, text: 'Bees are after you!' }];
  if (type === 'lap' && event.lap === laps) return [{ racer, text: 'Final lap!' }];
  if (type === 'jackpot') return [{ racer, text: `${COINS_PER_BOOST} coins: boost!` }];
  return [];
}

// Returns what to tell each player about a race event, as { racer, text }.
export const messagesFor = (event, laps) => everyMessage(event, laps).filter(({ racer }) => racer.human);

// Returns a function like `messagesFor` that explains each power-up to a player who gets it for the first time.
export function createItemTips() {
  const explained = new Set();
  return ({ type, racer }) => {
    if (type !== 'pickup' || !racer.human || explained.has(racer.item)) return [];
    explained.add(racer.item);
    return [{ racer, text: ITEM_HELP[racer.item] }];
  };
}
