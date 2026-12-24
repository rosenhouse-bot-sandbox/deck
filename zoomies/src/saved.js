const KEY = 'zoomies';
const DEFAULTS = { levelIndex: 0, laps: 3 };

// Remembers the suggested track and the number of laps between visits.
// Storage can hold anything, or be blocked, and then the defaults apply.
export function createSaved(getStorage = () => localStorage) {
  return {
    read(levels, maxLaps) {
      try {
        const { levelIndex, laps } = JSON.parse(getStorage().getItem(KEY));
        const fits = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
        return {
          levelIndex: fits(levelIndex, 0, levels - 1) ? levelIndex : DEFAULTS.levelIndex,
          laps: fits(laps, 1, maxLaps) ? laps : DEFAULTS.laps,
        };
      } catch {
        return { ...DEFAULTS };
      }
    },
    write(values) {
      try {
        getStorage().setItem(KEY, JSON.stringify(values));
      } catch {
        // The game plays on without a memory.
      }
    },
  };
}
