const NAME = 'paint-a-fish';

const finished = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open() {
  const request = indexedDB.open(NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore('fish', { autoIncrement: true });
  return finished(request);
}

// Opens the database for each use, because iPads drop the connections of apps in the background.
async function use(mode, work) {
  const database = await open();
  try {
    return await work(database.transaction('fish', mode).objectStore('fish'));
  } finally {
    database.close();
  }
}

// Fish that stay between visits, each as `{ species, image }`: the id of its species and a PNG in an ArrayBuffer.
// Safari cannot store a Blob in private windows.
export const loadFish = () => use('readonly', (fish) => finished(fish.getAll()));

export async function saveFish(species, image) {
  await use('readwrite', (fish) => {
    fish.add({ species, image });
    return new Promise((resolve, reject) => {
      fish.transaction.oncomplete = resolve;
      fish.transaction.onabort = () => reject(fish.transaction.error);
    });
  });
  // Asks the browser not to clear this site's data on its own.
  await navigator.storage.persist();
}
