'use strict';
const VERSION = '84176a836ccab188f038';
const PRECACHE = [
  "index.html",
  "style.css",
  "manifest.json",
  "sw.js",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "srs.js",
  "store.js",
  "session.js",
  "today.js",
  "speech.js",
  "curriculum.js",
  "placement.js",
  "backup.js",
  "app.js",
  "backup-ui.js",
  "register-sw.js",
  "content/lesson-001.json",
  "content/lesson-002.json",
  "content/lesson-003.json",
  "content/lesson-004.json",
  "content/lesson-005.json",
  "content/lesson-006.json",
  "content/lesson-007.json",
  "content/lesson-008.json",
  "content/lesson-009.json",
  "content/lesson-010.json",
  "content/placement.json",
  "content/words.json",
  "content/ATTRIBUTION.md"
];
const cacheName = version => 'daily-spanish-' + version;
if (typeof module !== 'undefined') module.exports = {PRECACHE, VERSION, cacheName};
if (typeof self !== 'undefined' && self.addEventListener) {
  const name = cacheName(VERSION);
  self.addEventListener('install', event => {
    event.waitUntil(caches.open(name).then(cache => cache.addAll(PRECACHE.map(url => new Request(url, {cache: 'reload'})))).then(() => self.skipWaiting()));
  });
  self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('daily-spanish-') && key !== name).map(key => caches.delete(key)))).then(() => self.clients.claim()));
  });
  self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    const base = new URL(self.registration.scope);
    if (url.origin !== base.origin) { event.respondWith(Promise.resolve(Response.error())); return; }
    const relative = url.pathname.slice(base.pathname.length) || 'index.html';
    if (!url.pathname.startsWith(base.pathname) || !PRECACHE.includes(relative) || event.request.method !== 'GET') {
      event.respondWith(Promise.resolve(Response.error())); return;
    }
    event.respondWith(caches.open(name).then(cache => cache.match(new URL(relative, base).href)).then(response => response || Response.error()));
  });
}
