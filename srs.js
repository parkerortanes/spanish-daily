/* Pure Leitner scheduling. Callers supply their local calendar date; no clock or storage. */
(function (root) {
  'use strict';
  const INTERVALS = Object.freeze([0, 1, 2, 4, 8, 16]);

  function dateNumber(today) {
    if (typeof today !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(today)) {
      throw new TypeError('Expected a YYYY-MM-DD date');
    }
    // UTC is calendar arithmetic only: local midnight and DST never enter scheduling.
    const date = new Date(today + 'T00:00:00.000Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== today) {
      throw new RangeError('Invalid calendar date: ' + today);
    }
    return date.getTime();
  }

  function addDays(today, days) {
    return new Date(dateNumber(today) + days * 86400000).toISOString().slice(0, 10);
  }

  function checkId(id) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('Card id must be nonempty');
  }

  function checkCard(card) {
    if (!card || typeof card !== 'object') throw new TypeError('Expected a card');
    checkId(card.id);
    if (!Number.isInteger(card.box) || card.box < 0 || card.box > 5) {
      throw new RangeError('Card box must be 0-5');
    }
    dateNumber(card.due);
  }

  function newCard(id, today) {
    checkId(id);
    dateNumber(today);
    return { id, box: 0, due: today };
  }

  function grade(card, correct, today) {
    checkCard(card);
    dateNumber(today);
    if (typeof correct !== 'boolean') throw new TypeError('correct must be a boolean');
    const box = correct ? Math.min(card.box + 1, 5) : 1;
    return { ...card, box, due: addDays(today, INTERVALS[box]) };
  }

  function isDue(card, today) {
    checkCard(card);
    dateNumber(today);
    return card.due <= today;
  }

  function dueCards(cards, today) {
    dateNumber(today);
    // filter creates a new array; sorting never rearranges the caller's cards.
    // Equal dates keep their input order.
    return cards.filter(card => isDue(card, today))
      .sort((a, b) => a.due.localeCompare(b.due));
  }

  function pickNew(allWordIds, cards, n) {
    if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a nonnegative integer');
    const seen = new Set(cards.map(card => {
      checkCard(card);
      return card.id;
    }));
    const result = [];
    // allWordIds is already in content rank order. Box 0 still counts as seen.
    for (const id of allWordIds) {
      checkId(id);
      if (result.length === n) break;
      if (!seen.has(id)) {
        result.push(id);
        seen.add(id);
      }
    }
    return result;
  }

  const api = Object.freeze({ newCard, grade, isDue, dueCards, pickNew });
  if (typeof module !== 'undefined') module.exports = api;
  else root.SRS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
