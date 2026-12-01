(function (root) {
  'use strict';
  const srs = typeof module !== 'undefined' ? require('./srs.js') : root.SRS;
  function localDate(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }
  function buildQueue(ids, cards, today, limit = 8, newLimit = 5) {
    return [...srs.dueCards(cards, today).filter(c => ids.includes(c.id)).slice(0, limit),
      ...srs.pickNew(ids, cards, newLimit).map(id => srs.newCard(id, today))];
  }
  async function applyGrade(store, card, correct, today) {
    const state = await store.read();
    const graded = { ...srs.grade(card, correct, today), learned: card.learned || today, reviewed: today };
    state.cards = [...state.cards.filter(c => c.id !== card.id), graded];
    await store.write(state);
    return graded;
  }
  const api = { localDate, buildQueue, applyGrade };
  if (typeof module !== 'undefined') module.exports = api; else root.Session = api;
})(globalThis);
