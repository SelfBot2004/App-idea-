// Original mesh helper invariant tests. No user or source character images.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const points=[],ctx={shiftX:0,shiftZ:0,view:{x:0,z:0},t:1,colors:Array(16).fill('#abcdef'),coats:['#fff8e6'],save:{coat:0},portraits:{},pillar(){}}
ctx.vertex=(a,col,light)=>points.push([a[0]+ctx.shiftX,a[1],a[2]+ctx.shiftZ,col,light])
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/character_art.js'),'utf8'),ctx)
let checks=0;const ck=(v,msg)=>{assert.ok(v,msg);checks++}
let maxR=0,maxY=0,minY=Infinity,nearMax=0,farMax=0,heights=[]
const draw=(x,z,i,a,s,w)=>{points.length=0;ctx.drawStationHuman(x,z,i,a,s,w);return points.map(q=>q.slice())}
for(let i=-1;i<16;i++){
 const first=draw(0,0,i,0,0,false),far=draw(9,0,i,0,0,false)
 ck(first.length>=1500&&first.length<=2200,'near budget')
 if(i>=0)ck(far.length<=1320&&far.length<first.length,'far LOD')
 nearMax=Math.max(nearMax,first.length);if(i>=0)farMax=Math.max(farMax,far.length)
 heights.push(Math.max(...first.map(p=>p[1])))
 ck(JSON.stringify(first)!==JSON.stringify(draw(0,0,i,Math.PI/2,0,false)),'full yaw')
 ck(JSON.stringify(first)!==JSON.stringify(draw(0,0,i,0,Math.PI/2,true)),'articulation')
 for(const phase of [0,Math.PI/2,Math.PI*1.5]){
  const v=draw(0,0,i,Math.PI/3,phase,true)
  ck(v.every(q=>q.slice(0,3).every(Number.isFinite)&&Number.isFinite(q[4])),'finite mesh')
  for(const q of v){maxR=Math.max(maxR,Math.hypot(q[0],q[2]));maxY=Math.max(maxY,q[1]);minY=Math.min(minY,q[1])}
 }
}
ck(maxR<=.48&&maxY<=1.70&&minY>=0,'existing hit/height envelope');ck(Math.max(...heights)-Math.min(...heights)>=.14,'body height variety')
ctx.shiftX=12;ctx.shiftZ=34;draw(0,0,0,0,0,false);ck(ctx.shiftX===12&&ctx.shiftZ===34,'existing mesh shift restored')
ctx.shiftX=0;ctx.shiftZ=0
for(const name of vm.runInContext('StationHumanArt.presets',ctx)){points.length=0;ck(ctx.drawStationHumanPreset(name,0,0,0,0,false,true)&&points.length<=1320,'bounded forced far original visitor preset')}
ck(!ctx.drawStationHumanPreset('not-a-preset',0,0,0,0,false),'unknown preset rejected')
ctx.portraits[0]={};points.length=0;ck(ctx.drawStationHuman(0,0,0,0,0,false)&&points.length===0&&vm.runInContext('StationHumanArt.stats().portrait',ctx),'preserve local portrait override')
console.log('NIGHTSHIFT_CHARACTER_ART_PURE_PASS',checks,'checks; near max',nearMax,'far max',farMax,'radial',maxR.toFixed(4),'height',maxY.toFixed(4))
