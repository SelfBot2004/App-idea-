// Actual script-library and live wall-clock engine regression, no network or phone required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const noop=()=>{}
const el=()=>({style:{setProperty:noop},append:noop,addEventListener:noop,getContext:()=>null,showModal(){this.open=true},close(){this.open=false},animate:noop,replaceChildren:noop})
const env={document:{querySelector:el,createElement:el},window:{},indexedDB:{open:el},innerWidth:920,innerHeight:414,devicePixelRatio:1,requestAnimationFrame:noop,localStorage:{},setTimeout:noop,clearTimeout:noop,console,assert,hash:s=>crypto.createHash('sha256').update(JSON.stringify(s)).digest('hex'),baseline:JSON.parse(fs.readFileSync('tests/dialogue_baseline.json','utf8'))}
vm.createContext(env)
for(const m of fs.readFileSync('assets/index.html','utf8').matchAll(/src="([\w-]+\.js)"/g))vm.runInContext(fs.readFileSync('assets/'+m[1],'utf8'),env)
vm.runInContext(`
assert.equal(extraNightScenes.length,43)
assert.equal(Object.keys(advice).length,14)
assert.equal(residentDialogue.length,12)
for(let [key,sha] of Object.entries(baseline.scripts)) assert.equal(hash(scripts[key]),sha,'recording IDs/old line text changed: '+key)
for(let [key,sha] of Object.entries(baseline.advice)) assert.equal(hash(advice[key]),sha,'old advice choices changed: '+key)
let tested=0,words=new Set(),durations=[]
for(let [room,key,title,lines] of extraNightScenes){
 assert.ok(/^[a-z]+$/.test(key),'unimportable clip ID: '+key)
 assert.ok(rooms[room].includes(key)&&sceneNames[key]===title)
 assert.deepEqual(scripts[key],lines)
 assert.ok(lines.length>=5&&lines.length<=30)
 assert.ok(new Set(lines.map(s=>s[0])).size<=4)
 for(let [i,s] of lines.entries()){
  assert.ok(cast[+s[0]]&&s.slice(1).trim(),key+'-'+i)
  assert.ok(!words.has(s), 'duplicate authored line '+s);words.add(s)
  assert.ok(s.slice(1).split(/\\s+/).length<=(room?17:24),'line too long for normal pacing '+key+'-'+i)
  tested++
 }
 durations.push(lines.length*(room?5500:8000))
}
assert.ok(Math.max(...durations)>3*Math.min(...durations))
// Boundaries across actual full wall-clock room cycles. Join in middle and loop from end to start.
let slots=0
for(let room=0;room<2;room++){
 let at=0,pace=room?5500:8000
 for(let key of rooms[room]){
  for(let i=0;i<scripts[key].length;i++){
   for(let off of [0,Math.floor(pace/2),pace-1]){
    let v=slot(room,at+i*pace+off);assert.equal(v.key,key);assert.equal(v.index,i);assert.ok(v.wait>0&&v.wait<=pace);slots++
   }
  }
  at+=scripts[key].length*pace
 }
 let v=slot(room,at);assert.equal(v.key,rooms[room][0]);assert.equal(v.index,0)
}
for(let [input,key] of [['my game','build'],['argument with a friend','friend'],['feel left out','lonely'],['too much work','overload'],['criticism on my work','feedback'],['can’t decide','choice'],['need to say no','boundaries'],['awkward moment','embarrassment'],['start tomorrow','tomorrow'],['progress taking ages','pacing'],['learn a new skill','stuck'],['nervous about it','confidence'],['good news','celebration'],['nothing recognised','open']])assert.equal(adviceSceneFor(input),key,input)
for(let [key,opts] of Object.entries(advice)){
 assert.ok(scripts[key]&&opts.length===5)
 for(let i of [2,4])assert.ok(scripts[opts[i]], 'missing branch '+opts[i])
}
let chats=0
for(let i=0;i<residentDialogue.length;i++){
 assert.equal(residentLine(i,0),citizens[i][2]);assert.equal(residentLine(i,1),citizens[i][3])
 let seen=new Set()
 for(let n=2;n<30;n++){
  let s=residentLine(i,n,{metDays:5,missedMinutes:2500,venue:2});assert.equal(typeof s,'string');assert.ok(s.trim());seen.add(s);chats++
 }
 assert.ok(seen.size>=12,'not enough conversation variation for '+cast[i])
}
assert.equal(cast.length,16)
for(let i=12;i<16;i++){let unique=new Set();for(let n=2;n<26;n++){let line=districtResidentLine(i,n,{metDays:5,missedMinutes:2500,venue:8});assert.ok(typeof line==='string'&&line.trim());unique.add(line)}assert.ok(unique.size>=12)}
console.log('NIGHTSHIFT_DIALOGUE_PASS', tested, 'new live lines', slots,'wall-clock boundary slots',chats,'resident visits',Object.keys(baseline.scripts).length,'original scene IDs preserved');
`,env,{timeout:20000})
