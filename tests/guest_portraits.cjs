'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx={console,atob:global.atob,Uint8ClampedArray,encodeURIComponent,Uint8Array,Number,Error}
vm.createContext(ctx)
for(const name of ['curated_catalog.js','rom_sprite_ui.js','guest_portraits.js'])vm.runInContext(fs.readFileSync('assets/'+name,'utf8'),ctx)
let checks=0
const check=(c)=>{assert.ok(c);checks++}
const profile={id:'fixture',file:'Super Mario Land (World) (Rev 1).gb',size:65536,readable:true,grantRevision:'1'}
const pixels=Uint8Array.from({length:256},(_,i)=>i%4)
const r={width:16,height:16,label:'Mario · Super Mario Land (World) (Rev 1)',pixels:Buffer.from(pixels).toString('base64'),grantRevision:'1'}
const e=(name,...args)=>ctx[name](...args)
const b=e('guestSpriteBinding',profile,r)
check(b.speaker==='Mario');check(b.revision==='1');check(e('guestSpriteRecordMatches',profile,'Mario',b))
for(const p of [{...profile,size:65535},{...profile,file:'Super Mario World (USA).sfc'},{...profile,grantRevision:'2'},{...profile,readable:false},{...profile,id:''}])check(e('guestSpriteBinding',p,r)===null)
for(const q of [{...r,grantRevision:'2'},{...r,pixels:'bad'},{...r,label:'Luigi'},{...r,width:32},{...r,pixels:Buffer.alloc(256,4).toString('base64')}])check(e('guestSpriteBinding',profile,q)===null)
check(!e('guestSpriteRecordMatches',profile,'Luigi',b));check(!e('guestSpriteRecordMatches',{...profile,grantRevision:'2'},'Mario',b));check(!e('guestSpriteRecordMatches',{...profile,id:'replacement'},'Mario',b))
// Native unlink/relink of the identical stable ID advances its grant generation.
const relinked={...profile,grantRevision:'2'}
check(!e('guestSpriteRecordMatches',relinked,'Mario',b))
check(e('guestSpriteBinding',relinked,{...r,grantRevision:'2'})?.revision==='2')
check(e('guestSpriteKey','a:b','c')!==e('guestSpriteKey','a','b:c'))
const yp={...profile,id:'yellow',file:'Pokemon - Yellow Version - Special Pikachu Edition (USA, Europe) (CGB+SGB Enhanced).gb',size:1048576}
const yr={...r,label:'Pikachu · Pokémon Yellow',palette:'DMG-D0'}
const yb=e('guestSpriteBinding',yp,yr)
check(yb?.speaker==='Pikachu'&&yb.palette==='DMG-D0')
check(e('guestSpriteRecordMatches',yp,'Pikachu',yb))
check(!e('guestSpriteRecordMatches',{...yp,grantRevision:'2'},'Pikachu',yb))
check(!e('guestSpriteRecordMatches',yp,'Mario',yb))
check(e('guestSpriteBinding',yp,{...yr,palette:'DMG-E4'})===null)
check(e('guestSpriteBinding',yp,{...yr,palette:undefined})===null)
check(e('guestSpriteBinding',yp,{...yr,label:r.label})===null)
check(e('guestSpriteBinding',profile,yr)===null)
console.log('GUEST_PORTRAIT_PASS '+checks+' synthetic binding/revision/identity checks; no artwork fixture embedded')
