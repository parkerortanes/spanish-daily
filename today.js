(function (root) {
  'use strict';
  const srs = typeof module !== 'undefined' ? require('./srs.js') : root.SRS;
  const session = typeof module !== 'undefined' ? require('./session.js') : root.Session;
  const parts = Object.freeze(['Review', 'New items', 'Listen', 'Say-it-back']);
  function plan(ids, cards, date) {
    return {
      review: srs.dueCards(cards, date).filter(c => ids.includes(c.id)).slice(0, 8),
      newIds: srs.pickNew(ids, cards, 5),
      say: cards.filter(c => ids.includes(c.id)).slice().sort((a, b) =>
        (b.learned || b.due).localeCompare(a.learned || a.due)).slice(0, 5)
    };
  }
  function updateStreak(history, date) {
    srs.newCard('validate', date);
    const dates = [...new Set([...history, date])].sort();
    let streak = 1, cursor = date;
    while (true) {
      const yesterday = new Date(Date.parse(cursor + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
      if (!dates.includes(yesterday)) break;
      streak++; cursor = yesterday;
    }
    return { history: dates, streak };
  }
  async function learn(store, id, date) {
    const state = await store.read();
    if (state.cards.some(c => c.id === id)) return;
    state.cards.push({ ...srs.grade(srs.newCard(id, date), true, date), learned: date });
    await store.write(state);
  }
  async function dailyPlan(store, ids, date) {
    const state = await store.read();
    if (!state.day || state.day.date !== date) {
      // Include items learned before this version, then fill only the remaining slots.
      const learned = state.cards.filter(c => c.learned === date).map(c => c.id);
      state.day = { date, newIds: [...learned, ...srs.pickNew(ids, state.cards, Math.max(0, 5 - learned.length))].slice(0, 5) };
      await store.write(state);
    }
    return { ...plan(ids, state.cards, date), newIds: state.day.newIds.filter(id => ids.includes(id)) };
  }
  function practiceOnly(card, date) { return card.reviewed === date || card.learned === date; }
  async function gradeSay(store, card, correct, date) {
    const current = (await store.read()).cards.find(c => c.id === card.id) || card;
    if (practiceOnly(current, date)) return current;
    return session.applyGrade(store, current, correct, date);
  }
  async function complete(store, reached, date) {
    if (!parts.every((_, i) => reached.includes(i))) throw new Error('Reach all four parts first');
    const state = await store.read();
    const result = updateStreak(state.history, date);
    await store.write({ ...state, history: result.history });
    return result.streak;
  }
  const api = { parts, plan, dailyPlan, practiceOnly, gradeSay, updateStreak, learn, complete };
  if (typeof module !== 'undefined') module.exports = api; else root.Today = api;
})(globalThis);
