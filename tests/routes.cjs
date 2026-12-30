// Finite traversal and script tests. No browser, phone or network required.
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
let n=0
for(let i=-1;i<7;i++){
 travel(i,0);commute(47053.29);resetMesh();movingParts()
 console.log(i,points.length,fixedScene.data.length/18,vertices.length/18)
 assert.ok(fixedScene.data.every(Number.isFinite)&&vertices.every(Number.isFinite))
 for(let p of points){
  const start={...player}
  assert.ok(clear(p.x,p.z),p.name+" inside wall")
  walkTo(p,false)
  assert.ok(paths.length,p.name+" unreachable")
  for(let j=0;j<900&&paths.length;j++)move(1/60,0,0,false)
  assert.ok(dist(p,player)<.42,p.name+" route ends "+JSON.stringify(player))
  assert.ok(clear(player.x,player.z))
  player=start;n++
 }
}
for(let i=0;i<tasks.length;i++){
 save.quests=i
 travel(tasks[i][0])
 let p=points.at(-1)
 assert.equal(p.name,tasks[i][2])
 walkTo(p)
 for(let j=0;j<500&&target;j++)move(1/60,0,0,false)
 assert.equal(save.quests,i+1)
}
roms=Array.from({length:19},(_,i)=>['id'+i,'Game '+i])
for(let i=0;i<3;i++){
 pageIndex=i;travel(4)
 for(let p of points.slice(4,4+Math.min(8,19-i*8))){
  assert.ok(clear(p.x,p.z)&&route(player,p).length,p.name)
 }
}
for(let stop of [16,-16,0]){
 board(stop)
 assert.equal(area,7);assert.equal(points.length,3)
 resetMesh();movingParts()
 assert.ok(vertices.every(Number.isFinite)&&fixedScene.data.every(Number.isFinite))
 arrive();assert.equal(player.x,stop);assert.equal(journey,null)
}
for(let k in scripts)for(let s of scripts[k])assert.ok(cast[parseInt(s[0],36)]&&s.length>1)
for(let i=0;i<2;i++)for(let j=0;j<7200;j++){
 let s=slot(i,j*1000);assert.ok(scripts[s.key][s.index]&&s.wait>0)
}
console.log(n,'stops;',Object.keys(scripts).length,'scenes;',Object.values(scripts).flat().length,'lines')
`,env,{timeout:15000})

