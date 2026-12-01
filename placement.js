(function(root){
'use strict';
function score(questions,answers){
 if(questions.length!==15||answers.length!==15)throw Error('Answer all 15 questions');
 return questions.reduce((n,q,i)=>{if(!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.options.length)throw Error('Invalid answer');return n+(answers[i]===q.correct?1:0);},0);
}
function result(points,words,lessons){
 if(!Number.isInteger(points)||points<0||points>15)throw Error('Invalid placement score');
 // A short quiz cannot establish mastery of specialist situations: only skip greetings.
 const count=points>=13?100:points>=10?50:0;
 const skip=points>=7?1:0;
 return {label:points<7?'Absolute beginner':count===0?'Knows greetings and numbers':`Knows about ${count} common words`,known:[...new Set([...lessons.slice(0,skip).flatMap(l=>l.items.map(i=>i.id)),...words.slice(0,count).map(w=>w.id)])],score:points};
}
function apply(state,placement){return {...state,known:[...new Set([...(state.known||[]),...placement.known])],placement:{score:placement.score,label:placement.label}};}
const api={score,result,apply};if(typeof module!=='undefined')module.exports=api;else root.Placement=api;
})(globalThis);
