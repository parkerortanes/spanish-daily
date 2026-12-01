'use strict';
if ('serviceWorker' in navigator && (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || new URLSearchParams(location.search).get('sw') === '1')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.querySelector('#storage').textContent += ' Offline setup failed. Keep this page open online and reload to retry.';
  });
}
