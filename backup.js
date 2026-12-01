(function(root){
'use strict';
const clone=value=>JSON.parse(JSON.stringify(value));
function fail(message){throw Error('Invalid backup: '+message);}
function object(value,label,allowed){
 if(!value||typeof value!=='object'||Array.isArray(value))fail(label+' must be an object');
 if(Object.keys(value).some(k=>!allowed.includes(k)))fail(label+' has unexpected fields');
}
function id(value){if(typeof value!=='string'||!value.trim()||value.length>200)fail('item id must be nonempty text');}
function date(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail('expected YYYY-MM-DD date');
 const d=new Date(value+'T00:00:00.000Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)fail('invalid calendar date');
}
function ids(values,label){
 if(!Array.isArray(values))fail(label+' must be an array');values.forEach(id);
 if(new Set(values).size!==values.length)fail(label+' contains duplicates');
}
function validateState(state){
 object(state,'state',['cards','history','known','placement','day']);
 if(!Array.isArray(state.cards)||!Array.isArray(state.history))fail('cards and history must be arrays');
 const seen=new Set();
 for(const c of state.cards){
  object(c,'card',['id','box','due','learned','reviewed']);id(c.id);
  if(seen.has(c.id))fail('duplicate card id');seen.add(c.id);
  if(!Number.isInteger(c.box)||c.box<1||c.box>5)fail('card box must be 1-5');
  date(c.due);for(const field of ['learned','reviewed'])if(field in c)date(c[field]);
 }
 state.history.forEach(date);if(new Set(state.history).size!==state.history.length)fail('duplicate history date');
 if('known' in state)ids(state.known,'known');
 if('day' in state){object(state.day,'day',['date','newIds']);date(state.day.date);ids(state.day.newIds,'day.newIds');if(state.day.newIds.length>5)fail('day can contain at most five new items');}
 if('placement' in state){
  object(state.placement,'placement',['score','label']);
  if(!Number.isInteger(state.placement.score)||state.placement.score<0||state.placement.score>15)fail('placement score must be 0-15');
  if(typeof state.placement.label!=='string'||!state.placement.label.trim())fail('placement label is missing');
 }
 return clone(state);
}
function validateEnvelope(value){
 object(value,'backup',['app','version','exportedAt','state']);
 if(value.app!=='spanish-learning')fail('file belongs to another app');
 if(value.version!==1)fail('unsupported version; expected version 1');
 if(typeof value.exportedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.exportedAt))fail('exportedAt must be a UTC timestamp');
 const timestamp=new Date(value.exportedAt);if(!Number.isFinite(timestamp.getTime())||timestamp.toISOString()!==value.exportedAt)fail('invalid export date');
 return {...value,state:validateState(value.state)};
}
function exportState(state,now){
 const d=new Date(now);if(!Number.isFinite(d.getTime()))fail('invalid export time');
 return JSON.stringify(validateEnvelope({app:'spanish-learning',version:1,exportedAt:d.toISOString(),state}),null,2);
}
function parseBackup(text){
 if(typeof text!=='string')fail('expected JSON text');
 let value;try{value=JSON.parse(text);}catch(_){fail('file is not valid JSON');}
 return validateEnvelope(value);
}
function importState(current,backup){return validateEnvelope(backup).state;}
const api={exportState,parseBackup,importState};if(typeof module!=='undefined')module.exports=api;else root.Backup=api;
})(globalThis);
