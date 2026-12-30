'use strict'
const assert=require('node:assert/strict'),A=require('../assets/guest_agenda.js'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
let n=0;const eq=(x,y,m)=>{assert.deepEqual(x,y,m);n++},ok=(x,m)=>{assert.ok(x,m);n++}
const make=(id,pace,lines)=>({id,title:'Scene '+id,pace,lines,duration:pace*lines,groups:['a'],cabinetTitles:['Local A'],frozen:{a:'revA:'+id}})
const rows=[make('short-2',7000,14),make('short-1',5000,12),make('long-2',9000,32),make('long-1',9000,16)]
const venues=[8,9],base=480000*200
const snapshot=(now,list=rows,locs=venues)=>A.board(list,now,locs)
const chat=t=>snapshot(t)[0],meeting=t=>snapshot(t)[1]
const c0=chat(base).active
ok(c0&&c0.venue===8,'chat is at actual junction')
eq(c0.start,base);eq(c0.cycle,base/240000);eq(c0.sceneId,'short-1')
eq(chat(base-1).next.start,base,'upcoming immediately before exact start')
eq(chat(base-1).active,null);eq(chat(c0.end-1).active.key,c0.key)
eq(chat(c0.end).active,null,'exact end excluded')
eq(chat(c0.end).next.start,base+240000)
eq(chat(base+240000).active.sceneId,'short-2','consecutive slot rotates')
eq(chat(base+480000).active.sceneId,'short-1','cycle wraps')
eq(A.frame(c0,base-1),null);eq(A.frame(c0,base),{index:0,wait:c0.pace,remaining:c0.duration})
eq(A.frame(c0,base+c0.pace-1).index,0);eq(A.frame(c0,base+c0.pace-1).wait,1)
eq(A.frame(c0,base+c0.pace).index,1);eq(A.frame(c0,c0.end-1).index,c0.lines-1);eq(A.frame(c0,c0.end),null)
eq(A.frame({...c0,lines:0},base),null,'malformed event rejected')
eq(A.frame({...c0,start:undefined},base),null)
const before=meeting(base+119999);eq(before.active,null);eq(before.next.start,base+120000)
const m0=meeting(base+120000).active
ok(m0&&m0.venue===9&&m0.duration>120000)
eq(m0.sceneId,'long-1');eq(meeting(m0.end-1).active.key,m0.key);eq(meeting(m0.end).active,null)
eq(meeting(base+600000).active.sceneId,'long-2')
eq(snapshot(base,rows.slice().reverse()),snapshot(base),'roster order stable')
eq(snapshot(base,[],venues).map(q=>[q.active,q.next]),[[null,null],[null,null]],'no current featured exact scene no event')
eq(snapshot(base,rows,[8])[1].available,false);eq(snapshot(base,rows,[8])[1].active,null)
eq(snapshot(base,[rows[0]],[8,9])[1].count,0)
eq(snapshot(-1),[])
eq(A.board(rows,0,venues)[1].next.start,120000,'initial negative cycle handled')
eq(A.eligible([make('too-long',9000,60)],A.LANES[1]),[])
eq(A.eligible([{...rows[0],frozen:{}},rows[1],rows[1]],A.LANES[0]).length,1,'missing grant snapshots and duplicate scene ids filtered')
ok(c0.key!==snapshot(base,[{...rows[1],frozen:{a:'changed-grant'}}])[0].active.key,'stale revision changes exact event identity')
eq(A.freezeKey({b:'2',a:'1'}),A.freezeKey({a:'1',b:'2'}),'fingerprint order stable')
let raw=null,fail=false
const store={getItem:k=>{eq(k,A.KEY);return raw},setItem:(k,v)=>{eq(k,A.KEY);if(fail)throw Error('quota');raw=v}}
eq(A.read(store).state,A.empty())
ok(A.attend(store,c0,base-1).error,'cannot record before event')
ok(A.attend(store,c0,c0.end).error,'cannot record after end')
let visit=A.attend(store,c0,base);eq(visit.recorded,true);eq(visit.state.total,1)
visit=A.attend(store,c0,base+1);eq(visit.recorded,false);eq(visit.state.total,1)
visit=A.attend(store,{...c0,sceneId:'altered-candidate',title:'Another scene'},base+2);eq(visit.recorded,false,'one unique attendance per lane slot even if roster changed')
visit=A.attend(store,m0,m0.start);eq(visit.state.total,2,'different venue/lane counts separately')
visit=A.attend(store,chat(base+240000).active,base+240001);eq(visit.state.total,3)
visit=A.attend(store,c0,base+1);eq(visit.state.total,3,'clock rollback never duplicates earlier slot')
let retained=raw;fail=true
ok(A.attend(store,chat(base+480000).active,base+480001).error);eq(raw,retained,'failed write preserves previous data')
fail=false
for(let i=3;i<=35;i++){const now=base+240000*i;ok(A.attend(store,chat(now).active,now).recorded)}
const saved=A.read(store).state
eq(saved.recent.length,A.MAX_RECENT,'bounded recent history');eq(saved.total,36)
ok(A.attend(store,{...m0,start:m0.start+1,end:m0.end+1},m0.start+1).error,'not authored slot boundary')
raw='invalid';ok(A.read(store).error);ok(A.attend(store,c0,base).error);eq(raw,'invalid','corrupt store never overwritten')
ok(A.read(null).error)
console.log('NIGHTSHIFT_GUEST_AGENDA_CORE_PASS',n,'assertions; exact wall-clock/venue/scene/attendance boundaries, no game progress')
