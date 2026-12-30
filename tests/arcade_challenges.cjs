'use strict'
const assert=require('node:assert/strict'),A=require('../assets/arcade_challenges.js')
let checks=0;const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++}
const date='2026-12-30'
eq(A.day(Date.parse('2026-07-01T23:30:00Z')),'2026-07-01','host fallback UTC')
global.StationUKClock={dayKey:now=>now===123?'2026-07-02':'bad'}
eq(A.day(123),'2026-07-02','uses supplied UK clock')
delete global.StationUKClock
eq(A.validDate('2026-02-30'),false);eq(A.validDate('2028-02-29'),true)
eq(A.season('2026-01-01').name,'Winter Lanterns');eq(A.season('2026-04-01').name,'Spring Glow');eq(A.season('2026-07-01').name,'Summer Current');eq(A.season(date).name,'Autumn Spark')
const p=A.pulse(date)
eq(p.gates.length,12);eq(p.gates.every((v,i)=>v>=0&&v<4&&(i===0||v!==p.gates[i-1])),true);eq(A.pulse(date).gates,p.gates)
eq(A.pulse('2026-12-31').gates.join('')!==p.gates.join(''),true)
let s=A.pulseHit(p,p.gates[0],A.PULSE_READY-1)
eq(s.trace.length,0,'early hit ignored');eq(A.pulsePhase(s).ready,true)
s=A.pulseHit(s,p.gates[0],A.PULSE_READY)
eq(s.trace.length,1);eq(A.pulsePoints(s).hits,1)
eq(A.pulseHit(s,p.gates[0],A.PULSE_READY+50).trace.length,1,'repeat response ignored')
eq(A.pulseHit(s,p.gates[1],A.PULSE_CYCLE).trace.length,1,'new round early ignored')
eq(A.pulseHit(s,p.gates[1],0),s,'nonmonotonic elapsed rejected')
function pulseRun(d,delay=0,wrong=0){let s=A.pulse(d);for(let i=0;i<A.PULSE_ROUNDS;i++)s=A.pulseHit(s,i<wrong?(s.gates[i]+1)%4:s.gates[i],i*A.PULSE_CYCLE+A.PULSE_READY+delay);return A.advance(s,A.PULSE_TOTAL)}
const perfect=pulseRun(date)
eq(A.result(perfect).metric,12);eq(A.result(perfect).score,1512);eq(A.result(perfect).reward,true);eq(A.result(p),null)
eq(A.result(pulseRun(date,100,5)).reward,false);eq(A.result(A.advance(A.pulse(date),A.PULSE_TOTAL)).score,0)
eq(A.pulseHit(perfect,0,A.PULSE_TOTAL+10),perfect,'done no mutation')
eq(A.cleanRecord({...A.result(perfect),score:999999}).score,1512,'stored summary claims recomputed')
const corrupt={...A.result(perfect),trace:[...perfect.trace,perfect.trace[0]]};eq(A.cleanRecord(corrupt),null)
eq(A.cleanRecord({...A.result(perfect),trace:[{round:2,lane:0,at:10}]}),null)
const directionNames=['up','left','right','down']
function shortest(course,start,finish){
 const queue=[[start,[]]],seen=new Set([start])
 while(queue.length){const [pos,path]=queue.shift();if(pos===finish)return path
  for(const dir of directionNames){const next=A.neighbor(course,pos,dir);if(next!==null&&!seen.has(next)){seen.add(next);queue.push([next,[...path,dir]])}}
 }
 throw Error('unreachable')
}
function courierRun(d,delay=100){
 let s=A.courier(d),at=0
 for(const target of [...s.course.checkpoints,s.course.exit])for(const dir of shortest(s.course,s.pos,target)){at+=delay;s=A.courierMove(s,dir,at)}
 return s
}
const modes=new Set()
for(let day=1;day<=28;day++){
 const d='2026-11-'+String(day).padStart(2,'0'),c=A.courier(d),end=courierRun(d)
 modes.add(c.course.mode)
 eq(new Set([c.course.start,...c.course.checkpoints,c.course.exit,...c.course.blocked]).size,10,'all course cells unique')
 eq(end.won,true,'route solvable');eq(end.moves,16,'same optimal move count under transform');eq(end.next,3)
}
eq(modes.size,8,'all rotations appeared')
const c=A.courier(date)
eq(A.courierMove(c,'bogus',100),c,'unknown direction rejected')
const invalid=directionNames.find(d=>A.neighbor(c.course,c.pos,d)===null)
eq(A.courierMove(c,invalid,100).moves,0,'blocked/outside move rejected')
const finish=courierRun(date)
eq(finish.won,true);eq(A.result(finish).metric,16);eq(A.result(finish).elapsed,1600);eq(A.result(finish).score,1184)
eq(A.result(A.advance(c,A.COURIER_TOTAL)),null,'timeout not a completed score')
let quick=A.courier(date);const first=shortest(quick.course,quick.pos,quick.course.checkpoints[0])[0];quick=A.courierMove(quick,first,100)
const dir=directionNames.find(d=>A.neighbor(quick.course,quick.pos,d)!==null)
eq(A.courierMove(quick,dir,101).moves,1,'too-fast input does not double-move')
let early=A.courier(date),at=0;for(const d of shortest(early.course,early.pos,early.course.exit)){at+=100;early=A.courierMove(early,d,at)}
eq(early.won,false,'exit before checkpoints cannot win')
const r=A.result(finish);eq(A.cleanRecord(r),r)
eq(A.cleanRecord({...r,trace:r.trace.map((x,i)=>i===0?{...x,pos:99}:x)}),null,'invalid position cannot be replayed')
eq(A.cleanRecord({...r,trace:r.trace.slice(0,-1)}),null,'abandoned run cannot be recorded')
eq(A.ghost(r,0).pos,c.course.start)
for(const item of r.trace)eq(A.ghost(r,item.at).pos,item.pos,'ghost position matches recorded move')
eq(A.ghost(r,r.elapsed).complete,true)
let ledger=A.ledger({v:123})
eq(ledger,{v:1,boards:[],daily:[]})
for(let i=0;i<10;i++)ledger=A.register(ledger,pulseRun(date,i*100))
eq(A.board(ledger,'pulse',date).length,5,'top five bounded')
eq(A.best(ledger,'pulse',date).score,1512)
eq(A.board(ledger,'pulse',date).map(r=>r.score),[1512,1500,1476,1464,1440])
eq(A.register(ledger,pulseRun(date)),ledger,'same run cannot duplicate a score record')
ledger=A.register(ledger,finish);eq(A.best(ledger,'courier',date).score,1184)
for(let day=1;day<=28;day++)ledger=A.register(ledger,courierRun('2026-12-'+String(day).padStart(2,'0')))
eq(ledger.daily.filter(r=>r.game==='courier').length,14,'daily replay records bounded')
for(const year of [2022,2023,2024,2025,2026,2027])ledger=A.register(ledger,pulseRun(year+'-03-01'))
eq(new Set(ledger.boards.map(r=>r.season)).size<=4,true,'season storage bounded')
eq(A.stamp('pulse',date),'nightarcade-pulse-2026-12-30')
eq(A.stamp('external',date),'');eq(A.stamp('courier','2026-02-30'),'')
console.log('NIGHTSHIFT_ARCADE_CHALLENGES_PASS',checks,'daily/season, pulse timing, route, saved trace, personal boards/ghost and bounded storage assertions')
