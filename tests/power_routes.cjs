// Independent finite geometry and route scope checks for v0.4.
// Execute from exact frozen project root.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const noop=()=>{}
const el=()=>({style:{setProperty:noop},append:noop,addEventListener:noop,getContext:()=>null,
 showModal(){this.open=true},close(){this.open=false},animate:noop,replaceChildren:noop})
const env={document:{querySelector:el,createElement:el},window:{},indexedDB:{open:el},innerWidth:920,innerHeight:414,
 devicePixelRatio:1,requestAnimationFrame:noop,localStorage:{},setTimeout:noop,clearTimeout:noop,console,assert}
const source=[...fs.readFileSync('assets/index.html','utf8').matchAll(/src="(\w+\.js)"/g)]
 .map(m=>fs.readFileSync('assets/'+m[1],'utf8'))
vm.createContext(env)
for(const script of source)vm.runInContext(script,env)
vm.runInContext(`
let checks=0,stops=0
function ck(a,label){checks++;assert.ok(a,label)}
function allPoints(){
 resetMesh();movingParts()
 ck(fixedScene.data.every(Number.isFinite)&&vertices.every(Number.isFinite),'finite scene area '+area)
 ck(clear(player.x,player.z),'valid spawn '+area)
 for(let p of points){
  const start={...player}
  ck(clear(p.x,p.z),p.name+' inside wall area '+area)
  walkTo(p,false)
  ck(paths.length,p.name+' unreachable area '+area)
  for(let j=0;j<2000&&paths.length;j++)move(1/60,0,0,false)
  ck(dist(p,player)<.42,p.name+' route ends '+JSON.stringify(player))
  ck(clear(player.x,player.z),p.name+' endpoint')
  player=start;stops++
 }
}
ck(area===8,'fresh VM startup junction')
for(let a of [-1,0,1,2,3,4,5,6,8,9,10,11]){travel(a,0);allPoints()}
for(let n of [0,8,19,65]){
 roms=Array.from({length:n},(_,i)=>['qa-rom-'+i,'Local game '+i])
 powerRoms=roms.slice() // synthetic legacy/manual active fixture; curated metadata tested separately
 for(let b=0;b<Math.max(1,Math.ceil(n/8));b++){
  powerPage=b;travel(8);allPoints()
  const expected=roms.slice(b*8,b*8+8).map(r=>r[0])
  const actual=points.filter(p=>p.romId).map(p=>p.romId)
  ck(actual.length===expected.length,'socket count n='+n+' bank '+b)
  ck(new Set(actual).size===actual.length && expected.every(id=>actual.includes(id)),'exact nonduplicated ROM IDs')
 }
}
for(let i=0;i<tasks.length;i++){
 save.quests=i
 travel(tasks[i][0])
 let p=points.find(p=>p.name===tasks[i][2])
 ck(!!p,'legacy quest point exists')
 walkTo(p)
 for(let j=0;j<700&&target;j++)move(1/60,0,0,false)
 ck(save.quests===i+1,'legacy quest increments once')
}
for(let stop of [16,-16,0]){
 board(stop)
 ck(area===7&&points.length===3,'legacy train area')
 resetMesh();movingParts();ck(vertices.every(Number.isFinite)&&fixedScene.data.every(Number.isFinite),'finite train')
 arrive();ck(player.x===stop&&!journey&&area===-1,'legacy train arrival')
}
console.log('NIGHTSHIFT_POWER_ROUTES_PASS',checks,'checks',stops,'actual point routes, 0/8/19/65 local game banks and original quest/train')
`,env,{timeout:60000})
