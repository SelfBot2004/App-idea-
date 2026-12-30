'use strict'
const assert=require('node:assert/strict');
const P=require('../assets/power_activities.js');
let days=0,work=0,dominoes=0,darts=0,quiz=0,reels=0;
const validThrows=[];
for(let s=0;s<=25;s++)for(let m=1;m<=3;m++){let n=P.dartScore(s,m);if(n!==null)validThrows.push([s,m,n]);}
function dartSolution(state){
 if(state.done)return state.won?state:null;
 for(let [s,m] of validThrows){let next=P.throwDart(state,s,m);let result=next===state?null:dartSolution(next);if(result)return result}return null;
}
function dominoSolution(state){
 if(state.done)return state.won?state:null;
 for(let i=0;i<state.tiles.length;i++)if(P.dominoLegal(state,i)){let result=dominoSolution(P.placeDomino(state,i));if(result)return result}return null;
}
function cableSolution(state){
 if(state.done)return state.won?state:null;
 for(let i=0;i<25;i++)if(P.cableLegal(state,i)){let result=cableSolution(P.cableStep(state,i));if(result)return result}return null;
}
for(let k=0;k<366;k++){
 let date=String(new Date(Date.UTC(2026,0,1+k)).toISOString()).slice(0,10);days++;
 let d=P.darts(date),copy=JSON.stringify(d);assert.deepEqual(P.darts(date),d);assert.strictEqual(P.throwDart(d,25,3),d);assert.strictEqual(P.throwDart(d,21,1),d);
 let ds=dartSolution(d);assert.ok(ds&&ds.won&&ds.done&&ds.total===d.target&&ds.throws.length<=3);assert.equal(JSON.stringify(d),copy);assert.strictEqual(P.throwDart(ds,20,1),ds);
 for(let t=0;t<3;t++)d=P.throwDart(d,0,1);assert.ok(d.done&&!d.won);darts++;
 let q=P.quiz(date);assert.equal(new Set(q.questions.map(x=>x.q)).size,5);assert.strictEqual(P.nextQuiz(q),q);assert.strictEqual(P.answerQuiz(q,-1),q);
 let perfect=q;
 for(let i=0;i<5;i++){let old=perfect;perfect=P.answerQuiz(perfect,perfect.questions[i].correct);assert.notStrictEqual(old,perfect);assert.strictEqual(P.answerQuiz(perfect,perfect.questions[i].correct),perfect);perfect=P.nextQuiz(perfect)}
 assert.equal(perfect.score,5);assert.ok(perfect.done&&perfect.won);assert.strictEqual(P.nextQuiz(perfect),perfect);
 let fail=q;for(let i=0;i<5;i++){fail=P.nextQuiz(P.answerQuiz(fail,(fail.questions[i].correct+1)%4))}
 assert.equal(fail.score,0);assert.ok(fail.done&&!fail.won);quiz++;
 let t=P.domino(date),ts=dominoSolution(t);assert.ok(ts&&ts.won&&ts.used.length===6&&ts.exposed===t.finish);
 let t1=P.placeDomino(t,t.tiles.findIndex((_,i)=>P.dominoLegal(t,i)));assert.notStrictEqual(t,t1);assert.strictEqual(P.placeDomino(t1,t1.used[0]),t1);assert.deepEqual(P.undoDomino(t1),t);assert.strictEqual(P.undoDomino(ts),ts);dominoes++;
 let c=P.cable(date),cs=cableSolution(c);assert.ok(cs&&cs.won&&cs.path.length<=c.budget+1&&cs.path.at(-1)===c.end);assert.equal(new Set(cs.path).size,cs.path.length);
 assert.ok(cs.path.indexOf(c.relays[0])<cs.path.indexOf(c.relays[1]));assert.strictEqual(P.cableStep(c,c.blocked[0]),c);assert.strictEqual(P.cableStep(c,c.end),c);
 let c1=P.cableStep(c,Array.from({length:25},(_,i)=>i).find(i=>P.cableLegal(c,i)));assert.notStrictEqual(c,c1);assert.strictEqual(P.cableStep(c1,c1.start),c1);assert.deepEqual(P.cableUndo(c1),c);assert.strictEqual(P.cableUndo(cs),cs);work++;
 for(let choice of ['workshop','lounge']){
  let r=P.cinema();assert.strictEqual(P.reelFinish(r),r);r=P.reelStep(P.reelStep(r,1),1);assert.strictEqual(P.reelStep(r,1),r);assert.strictEqual(P.reelChoice(r,'unknown'),r);r=P.reelChoice(r,choice);r=P.reelStep(P.reelStep(r,1),1);r=P.reelFinish(r);assert.ok(r.won&&r.done&&r.seen.length===5);assert.strictEqual(P.reelFinish(r),r);reels++;
 }
 assert.equal(new Set(Object.keys(P.REWARDS).map(k=>P.stamp(k,date))).size,5);
 assert.equal(P.stamp('not-a-reward',date),'');assert.equal(P.stamp('darts','bad'),'');
}
console.log('POWER_ACTIVITIES_PURE_PASS',JSON.stringify({days,darts,quiz,dominoes,workshop:work,reels}));
