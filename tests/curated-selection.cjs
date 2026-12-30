'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const root=process.env.NIGHTSHIFT_TEST_ROOT||path.join(__dirname,'..')
let data=[],storage={},fail=false,reads=0,changes=0,checks=0
const ctx=vm.createContext({native:{profiles:()=>{reads++;return JSON.stringify(data)}},roms:[],pageIndex:0,powerPage:0,area:8,layout:()=>{},refreshPowerVisuals:()=>changes++,localStorage:{
 getItem:k=>storage[k]||null,setItem:(k,v)=>{if(fail)throw Error('storage full');storage[k]=v}
}})
for(const s of ['curated_catalog.js','library.js'])vm.runInContext(fs.readFileSync(path.join(root,'assets',s),'utf8'),ctx)
const run=s=>vm.runInContext(s,ctx),eq=(x,y,label)=>{assert.deepEqual(JSON.parse(JSON.stringify(x)),JSON.parse(JSON.stringify(y)),label);checks++}
const ids=()=>run('getPowerRoms().map(r=>r[0])')
const catalog=run('JSON.stringify(curatedCatalog)')
for(const g of JSON.parse(catalog))for(const [i,f] of g.files.entries())data.push({id:g.id+i,title:f.name,file:f.name,size:f.size,source:'folder',grantRevision:'1',readable:true})
data.push({...data[0],id:'duplicate'},{...data[0],id:'bad-size',size:1},{...data[0],id:'unknown-size',size:null},{id:'legacy',title:'Legacy',file:'Legacy',readable:true})
run('refresh()')
eq(ids(),['duplicate','sonic0','pokemon0','pacman0','zelda0','streetfighter0','donkeykong0','kirby0','legacy'],'catalog fixed order deterministic duplicate stable ID')
const baseline=changes;run('refresh()');eq(changes,baseline,'no unnecessary visual rebuild')
const count=reads;run('for(let i=0;i<500;i++)getPowerRoms()');eq(reads,count,'no native reads during cached getter')
run("setPowerPreference('duplicate',powerIdentity(profileFor('duplicate')),false)")
eq(ids().includes('duplicate'),false,'hide primary')
eq(ids().includes('mario0'),false,'do not auto-substitute')
run("setPowerPreference('gta0',powerIdentity(profileFor('gta0')),true)")
eq(ids().includes('gta0'),true,'explicit opt-in')
const old=storage['nightshift-power-selection-v1']
run('powerOverrides.clear();readPowerOverrides();refresh()')
eq(ids().includes('gta0'),true,'preference round trip')
data.find(p=>p.id==='gta0').readable=false;run('refresh()');eq(ids().includes('gta0'),false,'revoked missing')
data.find(p=>p.id==='gta0').readable=true;run('refresh()');eq(ids().includes('gta0'),true,'same grant resumes')
data.find(p=>p.id==='gta0').grantRevision='2';run('refresh()');eq(ids().includes('gta0'),false,'old preference revision no longer valid')
const identity=run("powerIdentity(profileFor('gta0'))")
data.find(p=>p.id==='gta0').grantRevision='3'
eq(run("setPowerPreference('gta0',"+JSON.stringify(identity)+",true)"),false,'stale action rejected')
eq(storage['nightshift-power-selection-v1'],old,'stale action does not change storage')
fail=true
eq(run("setPowerPreference('gta0',powerIdentity(profileFor('gta0')),true)"),false,'storage failure reported')
eq(ids().includes('gta0'),false,'storage failure preserves active list')
fail=false
data.push({...data.find(p=>p.id==='mario0'),size:1})
run('refresh()')
eq(run("profileFor('mario0')===undefined"),true,'conflicting duplicate native profile fails closed')
eq(ids().includes('bad-size')||ids().includes('unknown-size'),false,'size gate')
data.find(p=>p.id==='sonic0').file=data.find(p=>p.id==='sonic0').file.toUpperCase()
run('refresh()')
eq(ids().includes('sonic0'),true,'canonical case-normalized exact filename and size')
console.log('NIGHTSHIFT_CURATED_SELECTION_PASS',checks,'pure profile preference checks')
