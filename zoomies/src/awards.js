const TITLES = {
  coins: 'Coin collector',
  hits: 'Sharpest shooter',
  airtime: 'High flyer',
  knocks: 'Best bumper',
  honks: 'Loudest horn',
  pickups: 'Power-up fan',
  spins: 'Dizziest driver',
};
const FALLBACK = 'Super racer';

// Maps each player to an award of their own, for whatever they did the largest share of.
export function awardsFor(racers) {
  const claims = Object.keys(TITLES).flatMap((stat) => {
    const total = racers.reduce((sum, racer) => sum + racer.stats[stat], 0);
    return racers.filter((racer) => racer.human && total > 0).map((racer) => ({ racer, stat, share: racer.stats[stat] / total }));
  });
  const awards = new Map();
  const taken = new Set();
  for (const { racer, stat, share } of claims.toSorted((a, b) => b.share - a.share)) {
    if (share === 0 || awards.has(racer) || taken.has(stat)) continue;
    awards.set(racer, TITLES[stat]);
    taken.add(stat);
  }
  for (const racer of racers) if (racer.human && !awards.has(racer)) awards.set(racer, FALLBACK);
  return awards;
}
