// Run from repo root: node tests/life.cjs. Pure engine plus full original app VM entrypoint.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const root=process.argv[2]||'.',override=process.argv[3]||path.join(root,'assets')
const Life=require(path.resolve(override,'life_sim.js'))
const t=1700000000000,save={talks:{0:5},coins:8};let s=Life.state(save,t)
assert.equal(s.residents[0].chats,5);assert.equal(s.residents[0].points,10);assert.equal(save.coins,8)
let r=Life.chat(s,0,t);assert.equal(r.points,14);assert.equal(r.metDays,1);assert.ok(Life.invite(s,0,t));assert.equal(Life.visitor(s,t).active,false);assert.equal(Life.visitor(s,t+15000).active,true);assert.equal(Life.schedule(0,t+15000,s).venue,6);assert.equal(Life.visitor(s,t+195000),null)
for(let i=0;i<20;i++)Life.chat(s,0,t)
assert.equal(r.points,16);assert.equal(r.todayChats,3);assert.equal(r.metDays,1)
Life.chat(s,0,t+Life.DAY);assert.equal(r.metDays,2);assert.equal(r.streak,2);assert.equal(r.points,20)
Life.chat(s,0,t+3*Life.DAY);assert.equal(r.streak,1);assert.equal(r.metDays,3)
let active=Life.agenda(t).find(q=>q.active);assert.ok(active);const oldTotal=s.attended;assert.equal(Life.attend(s,active.id,t),true);assert.equal(Life.attend(s,active.id,t),false);assert.equal(s.attended,oldTotal+1)
const inviteEnd=s.invite.end;Life.advance(s,inviteEnd-1);const expire=Life.advance(s,inviteEnd);assert.ok(expire.changed);assert.equal(s.invite,null);assert.equal(Life.visitor(s,t+20000),null);assert.notEqual(Life.schedule(0,t+20000,s).activity,'visiting Flat 07 by invitation')
const initial=s.lastSlot;const advance=Life.advance(s,t+100*Life.DAY);assert.ok(advance.changed&&advance.elapsedMinutes<=7*1440&&s.lastSlot>initial);assert.equal(save.coins,8);assert.equal(Life.advance(s,t).changed,false)
const other=Life.agenda(t).find(q=>q.active&&q.id!==active.id);assert.ok(other);assert.equal(Life.attend(s,other.id,t),false);assert.equal(s.attended,oldTotal+1)
const sub=Life.state({talks:{}},t);assert.equal(Life.advance(sub,t+1000).changed,false);assert.equal(sub.lastSeen,t+1000);assert.equal(sub.lastAccounted,t);assert.equal(Life.attend(sub,active.id,t),false);assert.equal(Life.advance(sub,t+Life.SLOT).elapsedMinutes,1)
let saved=JSON.parse(JSON.stringify(save)),st=Life.state(saved,t+100*Life.DAY);assert.equal(st.attended,s.attended);assert.equal(st.residents[0].chats,r.chats);assert.equal(st.residents[0].points,r.points);assert.equal(st.invite,null);assert.equal(Life.visitor(st,t+20000),null)
assert.equal(Life.state({life:{schema:1,residents:[{points:999,lastDay:-4,chats:Infinity}],recent:[null,{id:'fake'}]}},t).residents[0].points,100)
let count=0,visits=new Set(),activity=new Set();for(let dt=0;dt<720000;dt+=1000){const time=t+dt,list=Array.from({length:12},(_,i)=>Life.schedule(i,time));assert.equal(list.length,12);assert.equal(new Set(list.map(x=>x.i)).size,12);for(const q of list){visits.add(q.i+':'+q.venue);activity.add(q.activity);if(q.transit){let p=Life.position(q,time);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=-24&&p.x<=24)}}count++}
assert.ok(visits.size>50&&activity.has('clocking off and commuting')&&activity.has('on shift'))
console.log('Pure life simulation:',count,'sampled seconds,',visits.size,'resident/venue pairs')
const noop=()=>{},el=()=>({style:{setProperty:noop},append:noop,addEventListener:noop,getContext:()=>null,showModal(){this.open=true},close(){this.open=false},animate:noop,replaceChildren:noop})
const env={document:{querySelector:el,createElement:el},window:{},indexedDB:{open:el},innerWidth:920,innerHeight:414,devicePixelRatio:1,requestAnimationFrame:noop,localStorage:{},setTimeout:noop,clearTimeout:noop,console,assert}
let names=[...fs.readFileSync(path.join(root,'assets/index.html'),'utf8').matchAll(/src="(\w+\.js)"/g)].map(m=>m[1]);if(!names.includes('life_sim.js'))names.splice(names.indexOf('life.js'),0,'life_sim.js');vm.createContext(env)
for(const name of names){const candidate=path.join(override,name),source=fs.existsSync(candidate)?candidate:path.join(root,'assets',name);vm.runInContext(fs.readFileSync(source,'utf8'),env,{filename:name})}
vm.runInContext(`
let actorChecks=0
for(let room=-1;room<7;room++){
 travel(room);for(let k=0;k<96;k++){
  let time=1700000000+k*7.5;populate(time);commute(time+.1)
  assert.equal(new Set(actors.map(a=>a.i)).size,actors.length)
  for(let a of actors){assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.z));assert.ok(clear(a.x,a.z),'actor outside walkable floor '+room+' '+a.i+' '+a.x+' '+a.z);actorChecks++}
  resetMesh();movingParts();assert.ok(vertices.every(Number.isFinite))
 }
}
let stable=0,moved=0,departed=0
for(let room=0;room<7;room++){
 travel(room);populate(1700000000)
 for(let k=1;k<=720;k++){
  let old=actors.map(a=>({i:a.i,x:a.x,z:a.z,ref:a}));const selected=old[0];if(selected)target=selected.ref
  commute(1700000000+k)
  for(let a of actors){const b=old.find(q=>q.i===a.i);if(b){stable++;const displacement=Math.hypot(a.x-b.x,a.z-b.z);if(displacement>1.22)moved++;assert.equal(displacement,0,'retained NPC teleport');assert.equal(a,b.ref)}}
  if(selected&&!actors.includes(selected.ref)){assert.equal(target,null,'departed interaction not cancelled');departed++}else if(selected)assert.equal(target,selected.ref,'retained interaction cancelled');halt()
 }
}
assert.ok(stable>1000&&departed>0);assert.equal(moved,0);console.log('Retained poses:',stable,'zero displaced;',departed,'departed interactions cleared')
travel(2);talk(3);assert.ok(save.talks[3]>0);assert.equal(save.life.residents[3].chats,save.talks[3]);assert.ok(JSON.parse(localStorage.night2).life.schema===1)
back();journal();back();assert.ok(lifeSummary().residents.length===12)
console.log('Full app VM:',actorChecks,'valid live actor poses, actual chat persistence and render exercised')
`,env,{timeout:20000})
