const database = new Promise((resolve, reject) => {
  const open = indexedDB.open('neptune');
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});

async function run(mode, action) {
  const transaction = (await database).transaction('files', mode);
  const request = action(transaction.objectStore('files'));
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export const get = (key) => run('readonly', (files) => files.get(key));
export const put = (key, value) => run('readwrite', (files) => files.put(value, key));
