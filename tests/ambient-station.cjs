'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const A=require('../assets/ambient_station.js')
const root=path.join(__dirname,'../assets')
const read=n=>fs.readFileSync(path.join(root,n),'utf8')
const source=read('travel.js')
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b))
const sandbox={area:8,points:[],walls:[],bounds:null,nav:null,roms:[],powerPage:0,sky:'#fff',cream:'#fff',ice:'#fff',powerBankNext:()=>{},library:()=>{},travel:()=>{},console,document:{addEventListener:()=>{}}}
sandbox.globalThis=sandbox;vm.createContext(sandbox)
vm.runInContext(cut('function wall(','function layout('),sandbox)
vm.runInContext(cut('function buildGrid(','function halt('),sandbox)
vm.runInContext(read('power_junction.js'),sandbox)
vm.runInContext(read('ambient_station.js'),sandbox)
vm.runInContext('powerLayout();buildGrid();globalThis.plans=StationAmbient.compile(points,powerFurniture,clear,route)',sandbox)
const plans=sandbox.plans
assert.equal(plans.length,4,'four real bench/end/portal path pairs on the two-sided concourse')
assert.equal(new Set(plans.map(p=>p.bench.x+','+p.bench.z)).size,4)
let samples=0,maxStep=0
for(const p of plans){
 assert.equal(p.a.axis,p.c.axis);assert.equal(p.a.side,-p.c.side)
 const period=2*((p.first.length+p.second.length)/p.speed+p.pause+p.endPause)
 assert.ok(period>0&&period<240)
 let previous=null,stages=new Set()
 for(let t=-1;t<period*2;t+=.025){
  const q=A.position(p,t);samples++;stages.add(q.stage)
  assert.ok(sandbox.clear(q.x,q.z),'sample on real collision-clear floor')
  assert.ok(Number.isFinite(q.angle)&&Number.isFinite(q.step))
  if(previous){const step=Math.hypot(q.x-previous.x,q.z-previous.z);maxStep=Math.max(maxStep,step);assert.ok(step<=p.speed*.025+1e-7,'no discontinuous motion')}
  previous=q
 }
 assert.deepEqual([...stages].sort(),['door rest','rest','to bench','to door'])
 assert.deepEqual(A.position(p,0,true),A.position(p,4689,true))
 assert.equal(A.position(p,0,true).walk,false)
}
assert.equal(A.count('morning',false,false),4)
assert.equal(A.count('day',false,false),3)
assert.equal(A.count('night',false,false),2)
assert.equal(A.count('night',true,false),1)
assert.equal(A.count('day',true,false),2)
assert.equal(A.count('morning',false,true),1)
assert.equal(A.compile([],[],()=>true,()=>[]).length,0)
assert.equal(A.path({x:0,z:0},{x:1,z:0},()=>false,()=>[]),null)
assert.equal(A.path({x:0,z:0},{x:1,z:0},(x)=>x<.4||x>.6,()=>[{x:NaN,z:0}]),null)
assert.equal(A.path({x:0,z:0},{x:1,z:0},(x)=>x<.4||x>.6,()=>[]),null)
assert.equal(A.approach({x:0,z:0},()=>true),null)
console.log('NIGHTSHIFT_AMBIENT_CORE_PASS',plans.length,'verified plans;',samples,'sampled actual clear continuous positions; max step',maxStep.toFixed(5),'m; UK phase density, reduced motion, fail closed')
