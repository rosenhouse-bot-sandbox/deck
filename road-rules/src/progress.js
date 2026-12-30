const KEY = 'road-rules';

// Remembers the finished scenes between visits.
// Storage can hold anything, or be blocked, and then the game plays on without a memory.
export function createProgress(ids, getStorage = () => localStorage) {
  const done = new Set();
  try {
    for (const id of JSON.parse(getStorage().getItem(KEY))) if (ids.includes(id)) done.add(id);
  } catch {}
  return {
    has: (id) => done.has(id),
    get complete() {
      return done.size === ids.length;
    },
    // The first scene after `id` that is not finished, or else the one after it.
    next(id) {
      const from = ids.indexOf(id) + 1;
      const order = [...ids.slice(from), ...ids.slice(0, from)];
      return order.find((each) => !done.has(each)) ?? order[0];
    },
    finish(id) {
      done.add(id);
      try {
        getStorage().setItem(KEY, JSON.stringify([...done]));
      } catch {}
    },
  };
}
