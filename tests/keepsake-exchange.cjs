'use strict'
const E=require('../assets/keepsake_exchange.js'),a=require('node:assert/strict')
let disk={coins:12,quests:2,stamps:['visit6'],other:{x:2}},n=0,fail=false
const storage={getItem:k=>{a.equal(k,E.KEY);return JSON.stringify(disk)},setItem:(k,v)=>{a.equal(k,E.KEY);if(fail)throw Error('quota');disk=JSON.parse(v);n++}}
const original=structuredClone(disk)
a.equal(E.lifetime(disk),12);a.equal(E.PRICE,3)
a.ok(E.exchange(storage,{...disk,coins:2}).error);a.equal(n,0)
a.ok(E.exchange(storage,{...disk,coins:15}).error);a.equal(n,0)
fail=true;a.ok(E.exchange(storage,disk).error);a.deepEqual(disk,original);fail=false
const r=E.exchange(storage,disk)
a.equal(n,1);a.equal(r.state.coins,9);a.equal(r.state.keepsakeExchange,E.ID)
a.deepEqual(r.state.stamps,original.stamps);a.deepEqual(r.state.other,original.other);a.equal(r.state.quests,2)
a.equal(E.lifetime(r.state),12);a.equal(E.owned(disk),true)
a.ok(E.exchange(storage,r.state).error);a.ok(E.exchange(storage,original).error);a.equal(n,1)
a.ok(E.exchange(storage,{coins:-1}).error);a.ok(E.exchange(storage,{coins:12,keepsakeExchange:'bad'}).error)
a.ok(E.exchange({getItem:()=>'{broken'},original).error);a.equal(n,1)
console.log('NIGHTSHIFT_KEEPSAKE_EXCHANGE_PASS atomic one-time 3-ticket ornament, fail closed, lifetime coat unlocks preserved')
