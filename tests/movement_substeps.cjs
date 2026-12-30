'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const noop=()=>{}
const el=()=>({style:{setProperty:noop},append:noop,addEventListener:noop,getContext:()=>null,showModal(){this.open=true},close(){this.open=false},animate:noop,replaceChildren:noop})
const env={document:{querySelector:el,createElement:el},window:{},indexedDB:{open:el},innerWidth:920,innerHeight:414,devicePixelRatio:1,requestAnimationFrame:noop,localStorage:{},setTimeout:noop,clearTimeout:noop,console,assert}
vm.createContext(env)
for(const m of fs.readFileSync('assets/index.html','utf8').matchAll(/src="(\w+\.js)"/g))vm.runInContext(fs.readFileSync('assets/'+m[1],'utf8'),env)
vm.runInContext(`
let checks=0
const ck=(value,msg)=>{assert.ok(value,msg);checks++}
for(const dt of [1/60,1/30,.1,.2]){
 for(const a of [-1,8,9,10,11]){
  travel(a,0);const start={...player},pointsHere=points.slice()
  for(const p of pointsHere){
   player={...start};halt();walkTo(p,false);ck(paths.length,'real route '+a+' '+p.name)
   let frames=0
   while(paths.length&&frames++<Math.ceil(90/dt)){
    move(dt,0,0,false);ck(clear(player.x,player.z),'frame position clear')
   }
   ck(!paths.length&&dist(p,player)<.42,'route arrived '+a+' '+p.name)
  }
 }
}
travel(8);player={x:0,z:0};halt()
let before={...player};move(100,1,0,false);ck(dist(before,player)<=4.7*.2+1e-6,'stall capped in wrapper');ck(clear(player.x,player.z),'manual capped, clear')
travel(8);let callCount=0;const q=points.find(x=>clear(x.x,x.z));player={x:q.x,z:q.z};target={...q,action(){callCount++}};paths=[];move(.2,0,0,false);ck(callCount===1,'action once after many substeps')
console.log('NIGHTSHIFT_MOVEMENT_SUBSTEPS_PASS',checks,'valid route frames, 5–60fps and bounded stalled frame action')
`,env,{timeout:90000})
