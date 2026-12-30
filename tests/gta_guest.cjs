'use strict'
const assert=require('node:assert/strict'),G=require('../assets/gta_guests.js')
let n=0;function ok(v){assert.ok(v);n++}
for(const q of G.identities){
 const p={id:q.name,title:'Arbitrary editable title',file:q.file,size:q.size,grantRevision:'1',readable:true,source:'folder'}
 ok(G.match(p)===q);ok(G.key(p)!==null);ok(G.key({...p,grantRevision:'2'})!==G.key(p))
 for(const changed of [{size:0},{size:null},{size:q.size+1},{size:String(q.size)},{readable:false},{readable:undefined},{grantRevision:'0'},{grantRevision:'garbage'},{grantRevision:''},{grantRevision:1},{file:q.file+'.zip'},{file:'Anything.iso'},{id:''}]){ok(G.match({...p,...changed})===null);ok(G.key({...p,...changed})===null)}
}
ok(G.identities.length===2)
console.log('NIGHTSHIFT_GTA_GUEST_PASS',n,'exact known-size local grant identity and revision rejection')
