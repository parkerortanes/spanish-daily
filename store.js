(function (root) {
  'use strict';
  function createStore(factory = root.indexedDB) {
    let memory = { cards: [], history: [] };
    let persistent = false;
    const ready = factory ? new Promise(resolve => {
      let request;
      try { request = factory.open('spanish-learning', 1); } catch (_) { resolve(null); return; }
      request.onupgradeneeded = () => request.result.createObjectStore('progress');
      request.onsuccess = () => { persistent = true; resolve(request.result); };
      request.onerror = request.onblocked = () => resolve(null);
    }) : Promise.resolve(null);
    const copy = value => JSON.parse(JSON.stringify(value));
    async function read() {
      const db = await ready;
      if (!db) return copy(memory);
      return new Promise((resolve, reject) => {
        const request = db.transaction('progress').objectStore('progress').get('state');
        request.onsuccess = () => resolve(copy(request.result || memory));
        request.onerror = () => reject(request.error);
      });
    }
    async function write(state) {
      const db = await ready;
      if (!db) { memory = copy(state); return; }
      return new Promise((resolve, reject) => {
        const tx = db.transaction('progress', 'readwrite');
        tx.objectStore('progress').put(copy(state), 'state');
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => reject(tx.error || new Error('Saving failed'));
      });
    }
    return { read, write, get persistent() { return persistent; } };
  }
  const api = { createStore };
  if (typeof module !== 'undefined') module.exports = api; else root.ProgressStore = api;
})(globalThis);
