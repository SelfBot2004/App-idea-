'use strict'
const D=require('../assets/discovery.js'),assert=require('node:assert/strict')
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++},eq=(x,y,m)=>{assert.deepEqual(x,y,m);n++}
let raw=null,fail=false,writes=0
const store={getItem:k=>{assert.equal(k,D.KEY);return raw},setItem:(k,v)=>{assert.equal(k,D.KEY);if(fail)throw Error('quota');raw=v;writes++}}
eq(D.ITEMS.length,5);eq(new Set(D.ITEMS.map(q=>q.id)).size,5)
eq(D.read(store).state,D.empty());ok(!D.unlocked(D.empty()))
ok(D.claim(store,'club-pennant').error);eq(writes,0)
ok(D.claim(store,'fake-emulator-score').error);eq(writes,0)
ok(D.place(store,'route-tag',true).error);eq(writes,0)
ok(D.lantern(store).error);eq(writes,0)
let r=D.claim(store,'route-tag');ok(r.added);eq(r.state.found,['route-tag']);eq(writes,1)
r=D.claim(store,'route-tag');eq(r.added,false);eq(writes,1,'already found never writes/adds a reward')
r=D.place(store,'route-tag',true);ok(r.changed);eq(r.state.placed,['route-tag'])
r=D.place(store,'route-tag',true);eq(r.changed,false);eq(writes,2)
r=D.place(store,'route-tag',false);ok(r.changed);eq(r.state.placed,[]);eq(r.state.found,['route-tag'],'remove decor keeps collectible')
r=D.claim(store,'ledger');ok(D.unlocked(r.state),'single ledger clue unlocks door, no grind')
r=D.claim(store,'club-pennant');ok(r.added);ok(r.state.found.includes('club-pennant'))
r=D.lantern(store);eq(r.state.lantern,'violet');r=D.lantern(store);eq(r.state.lantern,'amber')
r=D.claim(store,'coaster');ok(r.added);r=D.claim(store,'ticket');ok(r.added)
for(const q of D.ITEMS)ok(D.place(store,q.id,true).changed)
eq(new Set(D.read(store).state.placed),new Set(D.ITEMS.map(q=>q.id)),'all original decorations can be placed together')
const before=raw;fail=true;ok(D.place(store,'route-tag',false).error);eq(raw,before);ok(D.lantern(store).error);eq(raw,before)
fail=false;raw='invalid';ok(D.read(store).error);ok(D.claim(store,'ledger').error);eq(raw,'invalid')
ok(D.read(null).error)
for(const invalid of [{schema:1,found:['route-tag','route-tag'],placed:[],lantern:'amber'},{schema:1,found:[],placed:['route-tag'],lantern:'amber'},{schema:1,found:['club-pennant'],placed:[],lantern:'amber'},{schema:1,found:['fake'],placed:[],lantern:'amber'},{schema:1,found:[],placed:[],lantern:'bad'}])assert.throws(()=>D.decode(JSON.stringify(invalid)));n+=5
console.log('NIGHTSHIFT_DISCOVERY_CORE_PASS',n,'assertions; bounded original one-time collectible state, clue gate, decor and lantern persistence, no gameplay/currency claims')
