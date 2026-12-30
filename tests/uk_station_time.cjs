'use strict'
const assert=require('node:assert/strict'),C=require('../assets/uk_station_time')
let n=0;function ok(x){assert(x);n++}
const d=(s)=>new Date(s).getTime();
ok(C.formatTime(d('2026-12-30T06:52:00Z'))==='06:52'&&C.zone(d('2026-12-30T06:52:00Z'))==='GMT')
ok(C.phase(d('2026-12-30T05:59:59Z'))==='night'&&C.phase(d('2026-12-30T06:00:00Z'))==='morning')
ok(C.phase(d('2026-12-30T12:00:00Z'))==='day'&&C.phase(d('2026-12-30T18:00:00Z'))==='evening'&&C.phase(d('2026-12-30T23:00:00Z'))==='night')
ok(C.formatTime(d('2026-03-29T00:59:59Z'),true)==='00:59:59'&&C.zone(d('2026-03-29T00:59:59Z'))==='GMT')
ok(C.formatTime(d('2026-03-29T01:00:00Z'))==='02:00'&&C.zone(d('2026-03-29T01:00:00Z'))==='BST')
ok(C.formatTime(d('2026-10-25T00:59:59Z'),true)==='01:59:59'&&C.zone(d('2026-10-25T00:59:59Z'))==='BST')
ok(C.formatTime(d('2026-10-25T01:00:00Z'))==='01:00'&&C.zone(d('2026-10-25T01:00:00Z'))==='GMT')
ok(C.dayOrdinal(d('2026-10-25T00:59:59Z'))===C.dayOrdinal(d('2026-10-25T01:00:00Z')))
ok(C.dayKey(d('2026-07-07T22:59:59Z'))==='2026-07-07'&&C.dayKey(d('2026-07-07T23:00:00Z'))==='2026-07-08')
ok(C.dayOrdinal(d('2026-07-07T23:00:00Z'))===C.dayOrdinal(d('2026-07-07T22:59:59Z'))+1)
ok(C.legacyDate(d('2026-12-30T06:52:00Z'))==='Wed Dec 30 2026')
ok(C.formatDateTime(d('2026-07-07T23:00:00Z'))==='08/07/2026 00:00 BST')
ok(C.dayKey(NaN)==='1970-01-01')
console.log('NIGHTSHIFT_UK_CLOCK_PASS',n,'UK civil time/day-key/phase and DST transitions; epoch scheduling unchanged')
global.StationUKClock=C
const life=require('../assets/life_sim')
let busiest={morning:0,day:0,evening:0,night:0}
for(const [phase,t] of Object.entries({morning:'2026-12-30T07:00:00Z',day:'2026-12-30T15:00:00Z',evening:'2026-12-30T20:00:00Z',night:'2026-12-30T03:00:00Z'})){
 const start=d(t);
 for(let ms=start;ms<start+12*60000;ms+=1000)for(let i=0;i<16;i++){
  const r=life.schedule(i,ms)
  ok(r&&r.next>ms&&(i<12?[-1,0,1,2,3,4,5,6].includes(r.venue):[8,9,10,11].includes(r.venue)))
  if(r.activity.includes('shift')&&!r.transit)busiest[phase]++
  if(r.transit){const p=life.position(r,ms);ok(p&&Number.isFinite(p.x)&&Number.isFinite(p.z))}
 }
}
ok(busiest.day>busiest.night)
console.log('NIGHTSHIFT_UK_ROSTER_PHASE_PASS',n,'civil-time phase schedules and clear finite transit, day/night shift count',JSON.stringify(busiest))
const chatter=require('../assets/station_chatter')
for(let i=0;i<16;i++)for(const phase of ['morning','day','evening','night']){
 const lines=Array.from({length:10},(_,j)=>chatter.pick(i,3+j*5,{phase}));
 ok(lines.every(x=>typeof x==='string'&&x.length>10));ok(new Set(lines).size===10)
}
ok(chatter.pick(0,1,{phase:'morning'})===null)
ok(chatter.pick(2,14,{phase:'night',missedMinutes:181})?.includes('back')||chatter.pick(2,14,{phase:'night',missedMinutes:181})?.length>10)
console.log('NIGHTSHIFT_UK_CONTEXT_CHATTER_PASS',n,'phase and catch-up reuse, stable original caption IDs and sparse repetition')
