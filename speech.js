(function (root) {
  'use strict';
  const missing = 'No Spanish voice found on this device';
  function pickVoice(voices = []) {
    return voices.find(v => /^es[-_]es$/i.test(v.lang)) || voices.find(v => /^es(?:[-_]|$)/i.test(v.lang)) || null;
  }
  function createSpeaker(synth = root.speechSynthesis, Utterance = root.SpeechSynthesisUtterance) {
    let pending = null;
    function cancel() {
      const finish = pending;
      if (finish) finish({ ok: false, cancelled: true });
      try { if (synth) synth.cancel(); } catch (_) { /* Device cancellation is best-effort. */ }
    }
    async function voices() {
      if (!synth) return [];
      const current = synth.getVoices();
      if (current.length) return current;
      return new Promise(resolve => {
        const done = () => {
          clearTimeout(timer);
          if (synth.removeEventListener) synth.removeEventListener('voiceschanged', done);
          resolve(synth.getVoices());
        };
        const timer = setTimeout(done, 1200);
        if (synth.addEventListener) synth.addEventListener('voiceschanged', done);
      });
    }
    async function speak(lines) {
      cancel();
      const voice = pickVoice(await voices());
      if (!voice || !Utterance) return { ok: false, message: missing };
      // One utterance keeps dialogue playback inside the original tap on iPhone.
      return new Promise(resolve => {
        const utterance = new Utterance(Array.isArray(lines) ? lines.join(' … ') : lines);
        utterance.voice = voice; utterance.lang = voice.lang; utterance.rate = 0.85;
        const finish = result => {
          if (pending !== finish) return;
          pending = null; resolve(result);
        };
        pending = finish;
        utterance.onend = () => finish({ ok: true });
        utterance.onerror = () => finish({ ok: false, message: 'Could not play audio. Try again.' });
        try { synth.speak(utterance); } catch (_) { finish({ ok: false, message: 'Could not play audio. Try again.' }); }
      });
    }
    return { speak, cancel };
  }
  const api = { pickVoice, createSpeaker, missing };
  if (typeof module !== 'undefined') module.exports = api; else root.Speech = api;
})(globalThis);
