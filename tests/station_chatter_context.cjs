'use strict'
const assert=require('node:assert/strict')
const chat=require('../assets/station_chatter')
const phases=['morning','day','evening','night']
let n=0
for(let i=0;i<16;i++)for(let v=-1;v<=12;v++)for(const phase of phases){
 const ctx={phase,venue:v},a=Array.from({length:12},(_,k)=>chat.pick(i,3+k*5,ctx)),b=chat.pick(i,8,ctx),c=chat.pick(i,13,ctx)
 assert(a.every(x=>typeof x==='string'&&x.length>10));assert.equal(new Set(a).size,12)
 assert(chat.roles[i].includes(b));assert(chat.venues[v].includes(c));assert.equal(chat.pick(i,1,ctx),null)
 for(let j=2;j<60;j++)if(j%5!==3)assert.equal(chat.pick(i,j,ctx),null)
 n+=5
}
assert.equal(chat.roles.flat().length,64);assert.equal(Object.values(chat.venues).flat().length,56)
assert.equal(new Set([...chat.roles.flat(),...Object.values(chat.venues).flat()]).size,120)
console.log('NIGHTSHIFT_STATION_CONTEXT_PASS',n,'per-resident and per-venue checks; 120 new authored original reusable lines')
