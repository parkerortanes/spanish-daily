(function(root){
'use strict';
// Compatibility for progress saved before duplicate greeting entries became word references.
const aliases={'lesson-001-item-01':'word-00088','lesson-001-item-09':'word-00070'};
function catalog(words,lessons){
 const byId=new Map(words.map(w=>[w.id,w]));
 for(const l of lessons) for(const i of l.items) if(i.es) byId.set(i.id,i);
 for(const [old,id] of Object.entries(aliases)) if(byId.has(id)) byId.set(old,byId.get(id));
 return byId;
}
function select(words,lessons,state){
 const seen=new Set([...(state.known||[]),...state.cards.map(c=>c.id)]);
 for(const [old,id] of Object.entries(aliases)) if(seen.has(old)) seen.add(id);
 const lesson=lessons.find(l=>l.items.some(i=>!seen.has(i.id)))||lessons[lessons.length-1];
 const all=[...lessons.flatMap(l=>l.items.map(i=>i.id)),...words.slice().sort((a,b)=>a.rank-b.rank).map(w=>w.id)];
 // Keep learned ids available to review, but exclude placement-known ids from new learning.
 const known=new Set(state.known||[]);
 const replaced=new Set(Object.entries(aliases).filter(([old])=>state.cards.some(c=>c.id===old)).map(([,id])=>id));
 all.push(...state.cards.filter(c=>aliases[c.id]).map(c=>c.id));
 const ids=[...new Set(all)].filter(id=>!replaced.has(id)).filter(id=>!known.has(id)||state.cards.some(c=>c.id===id));
 return {lesson,ids,byId:catalog(words,lessons)};
}
const api={catalog,select};if(typeof module!=='undefined')module.exports=api;else root.Curriculum=api;
})(globalThis);
