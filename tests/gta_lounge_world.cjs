'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const c=vm.createContext({})
for(const f of ['gta_guests.js','gta_lounge_world.js'])vm.runInContext(fs.readFileSync('assets/'+f,'utf8'),c)
const result=vm.runInContext(`(()=>{
 let checks=0;function ok(v){if(!v)throw Error('GTA lounge core invariant '+checks);checks++}
 const G=GTAGuest,W=GTALoungeWorld,profiles=G.identities.map((q,i)=>({id:'gta-'+i,file:q.file,size:q.size,grantRevision:'1',readable:true,source:'folder'})),active=profiles.map(p=>[p.id,p.file]);
 ok(W.select(profiles,[]).length===0);ok(W.select([],active).length===0)
 const both=W.select(profiles,active)
 ok(both.length===2);ok(both[0].preset==='casual-visitor'&&both[1].preset==='field-visitor')
 ok(both.every(q=>q.key===G.key(profiles.find(p=>p.id===q.id))))
 for(const bad of [{readable:false},{grantRevision:''},{grantRevision:'0'},{size:0},{size:null},{file:'Grand Theft Auto - San Andreas.iso'}]){
  ok(W.select([{...profiles[0],...bad},profiles[1]],active).length===1)
 }
 const copy={...profiles[0],id:'zzz'}
 ok(W.select([...profiles,copy],[...active,[copy.id,'Duplicate']]).length===2)
 ok(W.select([...profiles,copy],[...active,[copy.id,'Duplicate']])[0].id===profiles[0].id)
 ok(W.select([{...profiles[0],grantRevision:'2'},profiles[1]],active)[0].key!==both[0].key)
 ok(W.anchors.every(a=>a.approachZ-a.z>.8));ok(W.POLL_MS>=4000)
 return checks
})()`,c)
assert.equal(result,16)
console.log('NIGHTSHIFT_GTA_LOUNGE_CORE_PASS',result,'bounded exact featured roster, missing/revoked/changed/unknown/duplicate rejection')
