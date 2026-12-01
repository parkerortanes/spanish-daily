'use strict';
const store = ProgressStore.createStore();
const app = document.querySelector('#app');
const speaker = Speech.createSpeaker();
let appBusy = 0;
async function play(lines) {
  const result = await speaker.speak(lines);
  if (!result.ok && !result.cancelled) document.querySelector('#error').textContent = result.message;
  return result;
}
function speakerButton(spanish) { button('Listen in Spanish', () => play(spanish)).className = 'audio'; }
function text(tag, value, lang) {
  const el = document.createElement(tag); el.textContent = value;
  if (lang) el.lang = lang;
  app.append(el); return el;
}
function button(label, action) {
  const el = text('button', label); el.type = 'button';
  el.className = /^(Show answer|Learn this|Continue|Finish|Retry|Use this|Start|I knew)/.test(label) ? 'primary' : '';
  if (label === 'I knew it' || label === 'Missed it') el.classList.add('grade');
  el.onclick = async () => {
    const controls = [...app.querySelectorAll('button')];
    controls.forEach(control => { control.disabled = true; });
    document.querySelector('#error').textContent = '';
    appBusy++;
    try { await action(); } catch (error) {
      document.querySelector('#error').textContent = 'Could not continue: ' + error.message;
    } finally { appBusy--; controls.forEach(control => { control.disabled = false; }); }
  };
  return el;
}
async function start() {
  const urls = ['content/words.json', ...Array.from({length:10},(_,i)=>'content/lesson-'+String(i+1).padStart(3,'0')+'.json'), 'content/placement.json'];
  const data = await Promise.all(urls.map(async url => {
    const response = await fetch(url); if (!response.ok) throw new Error('Content could not load'); return response.json();
  }));
  const words=data[0], lessons=data.slice(1,11), questions=data[11];
  const state = await store.read();
  if (!store.persistent) document.querySelector('#storage').textContent = 'Storage is unavailable. Progress lasts only while this page stays open.';
  if (!state.placement && !state.cards.length && !state.history.length) {
    showPlacement(words, lessons, questions); return;
  }
  const {lesson,ids,byId}=Curriculum.select(words,lessons,state);
  const plan = await Today.dailyPlan(store, ids, Session.localDate());
  let part = 0, index = 0, reached = [];
  let say = [];
  async function next() {
    speaker.cancel();
    part++; index = 0;
    if (part === 3) say = Today.plan(ids, (await store.read()).cards, Session.localDate()).say;
    await show();
  }
  function heading() {
    app.replaceChildren(); app.className = 'study part-' + part;
    document.querySelector('#location').textContent = Today.parts[part] + ' \u00b7 ' + (part + 1) + ' / 4';
    text('p', 'Part ' + (part + 1) + ' of 4'); text('h2', Today.parts[part]);
    if (!reached.includes(part)) reached.push(part);
  }
  async function show() {
    if (part === 4) {
      app.replaceChildren(); text('h2', 'Saving today’s session');
      try {
        const streak = await Today.complete(store, reached, Session.localDate());
        app.replaceChildren(); app.className = 'done'; document.querySelector('#location').textContent = 'Today \u00b7 Complete'; text('p', 'Session complete'); text('p', String(streak)).className = 'big-number'; text('h2', streak === 1 ? 'day of Spanish.' : 'days in a row.'); text('p', 'A small habit. A little more confidence.'); text('h3', 'Done for today');
      } catch (error) {
        text('p', 'Your session could not be marked complete. Please retry.');
        document.querySelector('#error').textContent = 'Could not save: ' + error.message;
        button('Retry', show);
      }
      return;
    }
    heading();
    if (part === 2) {
      const lines = lesson.dialogues[0].lines;
      text('p', 'First listen with no text. Try to catch familiar words.');
      button('Play dialogue', async () => {
        await play(lines.map(line => line.es));
        if (app.querySelector('[data-transcript]')) return;
        const reveal = button('Show text and translation', () => {
          app.replaceChildren(); heading();
          for (const line of lines) {
            text('p', line.speaker + ': ' + line.es, 'es'); text('p', line.en);
            speakerButton(line.es);
          }
          button('Listen again', () => play(lines.map(line => line.es)));
          button('Continue to say-it-back', next);
        });
        reveal.dataset.transcript = 'true';
      }); return;
    }
    if (part === 1) {
      const id = plan.newIds[index];
      if (!id) { text('p', 'No new items left.'); button('Continue to listening', next); return; }
      const item = byId.get(id);
      text('p', (index + 1) + ' of ' + plan.newIds.length);
      text('h3', item.es, 'es').className = 'word'; text('p', item.example_es, 'es'); text('p', item.en); text('p', item.example_en);
      speakerButton(item.es + '. ' + item.example_es);
      button('Learn this item', async () => {
        await Today.learn(store, id, Session.localDate()); index++;
        if (index === plan.newIds.length) await next(); else await show();
      }); return;
    }
    const queue = part === 0 ? plan.review : say;
    const card = queue[index];
    if (!card) {
      text('p', part === 0 ? 'Nothing due' : 'No learned items yet.');
      if (part === 0 && !state.cards.length) { await next(); return; }
      button(part === 0 ? 'Continue to new items' : 'Finish today', next); return;
    }
    const item = byId.get(card.id), reverse = part === 3;
    if (reverse && Today.practiceOnly(card, Session.localDate())) text('p', 'Practice only — already learned or reviewed today. This will not change your schedule.').className = 'quiet';
    text('p', (index + 1) + ' of ' + queue.length).className = 'counter';
    document.querySelector('#location').textContent = Today.parts[part] + ' \u00b7 ' + (index + 1) + ' / ' + queue.length;
    const progress = text('progress', ''); progress.max = queue.length; progress.value = index + 1; progress.setAttribute('aria-label', 'Cards in this part');
    text('h3', reverse ? item.en : item.es, reverse ? 'en' : 'es').className = 'word';
    text('p', reverse ? item.example_en : item.example_es, reverse ? 'en' : 'es');
    text('p', reverse ? 'Say the Spanish aloud or in your head, then check.' : 'Recall the meaning before revealing it.');
    const reveal = button('Show answer', () => {
      reveal.remove();
      text('p', reverse ? item.es : item.en, reverse ? 'es' : 'en');
      text('p', reverse ? item.example_es : item.example_en, reverse ? 'es' : 'en');
      if (reverse) speakerButton(item.es + '. ' + item.example_es);
      for (const [label, correct] of [['I knew it', true], ['Missed it', false]]) button(label, async () => {
        if (reverse) await Today.gradeSay(store, card, correct, Session.localDate());
        else await Session.applyGrade(store, card, correct, Session.localDate());
        index++;
        if (index === queue.length) await next(); else await show();
      });
    });
    if (!reverse) speakerButton(item.es + '. ' + item.example_es);
  }
  app.replaceChildren(); app.className = 'today';
  document.querySelector('#location').textContent = 'Today \u00b7 10 min';
  text('p', new Date().toLocaleDateString('en-GB', {weekday:'long', day:'numeric', month:'long'}));
  text('h2', 'A little Spanish. Every day.');
  text('p', 'Your next conversation starts here.');
  const stats = text('div', ''); stats.className = 'stats';
  const today = Session.localDate();
  const streak = Math.max(0, Today.updateStreak(state.history, today).streak - (state.history.includes(today) ? 0 : 1));
  for (const [value, label] of [[streak + ' days', 'Your streak'], [plan.review.length + ' cards', 'Due today']]) {
    const stat = document.createElement('div'); const strong = document.createElement('strong'); strong.textContent = value;
    const caption = document.createElement('span'); caption.textContent = label; stat.append(strong, caption); stats.append(stat);
  }
  const steps = text('ol', ''); steps.className = 'steps';
  Today.parts.forEach((name, i) => { const li = document.createElement('li'); const label = document.createElement('span'); label.textContent = name; const duration = document.createElement('small'); duration.textContent = [4,2,3,1][i] + ' min'; li.append(label, duration); steps.append(li); });
  button('Start \u00b7 10 minutes', show).className = 'primary start';
}
async function load() {
  appBusy++;
  app.replaceChildren(); text('p', 'Loading…');
  document.querySelector('#error').textContent = '';
  try { await start(); } catch (error) {
    app.replaceChildren(); text('h2', 'Could not load today’s session');
    document.querySelector('#error').textContent = error.message;
    button('Retry', load);
  } finally { appBusy--; }
}
function showPlacement(words,lessons,questions) {
  app.replaceChildren(); app.className = 'placement'; document.querySelector('#location').textContent = 'Your starting point'; text('h2','Choose your starting point');
  async function save(points) {
    const state=await store.read();
    await store.write(Placement.apply(state,Placement.result(points,words,lessons)));
    await load();
  }
  button("I'm a complete beginner (skip)",()=>save(0));
  button('Take the 15-question check',()=>question(0,[]));
  function question(i,answers) {
    app.replaceChildren();
    if(i===questions.length) {
      const points=Placement.score(questions,answers), result=Placement.result(points,words,lessons);
      text('h2',result.label);text('p',points+' of 15. You can start here or begin from the beginning.');
      button('Use this starting point',()=>save(points));button('Start from the beginning',()=>save(0));return;
    }
    const q=questions[i];text('p','Question '+(i+1)+' of 15');text('h2',q.prompt);
    q.options.forEach((option,n)=>button(option,()=>question(i+1,[...answers,n])));
  }
}
load();
