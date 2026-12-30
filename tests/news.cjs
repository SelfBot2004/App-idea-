const assert=require('node:assert/strict'),N=require('../assets/news.js')
const now=new Date(2026,11,30,18).getTime(),games=[['c2','Game B'],['c1','Game A']],s={visits:[1,2],bests:8,quests:5,seen:['chairs'],stamps:[]}
const report=N.report(s,games,{attended:2,friends:1,working:5,commuting:2,active:[{name:'Support circle'}],next:{name:'Quiz'}},now)
assert.equal(report.day,'2026-12-30')
assert.equal(report.local[0],'2 locally linked game doors. No emulator achievements have been inferred.')
assert.match(report.local[2],/8 rounds/)
assert.equal(report.now.working,5)
assert.equal(N.daily(games,now).id,N.daily([...games].reverse(),now).id)
assert.equal(N.daily([],now).id,N.TRAINING)
const id=N.current(s,games,now).id
assert.equal(N.service(s,games,now,'unrelated'),null)
for(let i=1;i<=3;i++){let step=N.service(s,games,now,id);assert.equal(step.stage,i);s.serviceStory=JSON.parse(JSON.stringify(step))}
assert.equal(N.service(s,games,now,id),null)
assert.equal(N.current(s,[],now).stage,3)
assert.equal(N.current(s,games,now+86400000).stage,0)
assert.equal(N.current({serviceStory:{day:'2026-12-30',id:'x',stage:99}},games,now).stage,0)
assert.deepEqual(games,[['c2','Game B'],['c1','Game A']])
let hasStory=false,practice=false
for(let d=0;d<100;d++){let q=N.daily(games,now+d*86400000);if(q.kind==='story')hasStory=true;else practice=true}
assert.ok(hasStory&&practice)
console.log('NEWS_PASS: deterministic local editions, real local metrics, optional bounded story, persistence and unchanged ROM list')
const dated={serviceStory:{day:'2026-12-30',id:'parked',name:'Parked title',kind:'story',stage:1}}
const restricted=N.current(dated,games,now,true)
assert.notEqual(restricted.id,'parked')
assert.equal(N.service(dated,games,now,'parked',true),null)
assert.equal(dated.serviceStory.stage,1)
assert.equal(N.current(dated,[['parked','Parked title']],now,true).stage,1)
assert.equal(N.report(dated,games,null,now,true).service.id,restricted.id)
console.log('NEWS_FEATURED_PASS: parked titles excluded from active stories without losing stored progress')
