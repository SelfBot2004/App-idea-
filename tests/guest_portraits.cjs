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
const sp={...profile,id:'sonic1',file:'Sonic The Hedgehog (USA, Europe).md',size:524288}
const sr={width:32,height:40,label:'Sonic · Sonic the Hedgehog',palette:'MD-RGB3',pixels:Buffer.from(Array.from({length:1280},(_,i)=>i%16)).toString('base64'),rgb:Buffer.from(Array.from({length:48},(_,i)=>i)).toString('base64'),grantRevision:'1'}
const sb=e('guestSpriteBinding',sp,sr)
check(sb?.speaker==='Sonic'&&sb.palette==='MD-RGB3'&&sb.rgb===sr.rgb)
check(e('guestSpriteRecordMatches',sp,'Sonic',sb))
check(!e('guestSpriteRecordMatches',{...sp,grantRevision:'2'},'Sonic',sb))
check(!e('guestSpriteRecordMatches',sp,'Pikachu',sb))
check(e('guestSpriteBinding',{...sp,file:'Sonic The Hedgehog 2 (World) (Rev B).md',size:1048576},sr)===null)
check(e('guestSpriteBinding',sp,{...sr,rgb:''})===null)
check(e('guestSpriteBinding',sp,{...sr,pixels:Buffer.alloc(1280,16).toString('base64')})===null)
check(e('guestSpriteBinding',yp,sr)===null)
const mp={...profile,id:'smw',file:'Super Mario World (USA).sfc',size:524288}
const mr={width:16,height:32,label:'Mario · Super Mario World',palette:'SNES-RGB5',pixels:Buffer.from(Array.from({length:512},(_,i)=>i%16)).toString('base64'),rgb:sr.rgb,grantRevision:'1'}
const mb=e('guestSpriteBinding',mp,mr)
check(mb?.speaker==='Mario'&&mb.palette==='SNES-RGB5'&&mb.rgb===mr.rgb)
check(e('guestSpriteRecordMatches',mp,'Mario',mb))
check(!e('guestSpriteRecordMatches',{...mp,grantRevision:'2'},'Mario',mb))
check(!e('guestSpriteRecordMatches',profile,'Mario',mb))
check(e('guestSpriteBinding',profile,mr)===null)
check(e('guestSpriteBinding',mp,r)===null)
check(e('guestSpriteBinding',mp,{...mr,palette:'MD-RGB3'})===null)
check(e('guestSpriteBinding',mp,{...mr,pixels:Buffer.alloc(512,16).toString('base64')})===null)
check(e('guestSpriteBinding',mp,{...mr,rgb:''})===null)
const s2p={...sp,id:'sonic2',file:'Sonic The Hedgehog 2 (World) (Rev B).md',size:1048576}
const s2r={...sr,width:32,height:48,label:'Sonic · Sonic the Hedgehog 2',pixels:Buffer.from(Array.from({length:1536},(_,i)=>i%16)).toString('base64')}
const s2b=e('guestSpriteBinding',s2p,s2r)
check(s2b?.speaker==='Sonic'&&s2b.palette==='MD-RGB3'&&s2b.rgb===sr.rgb)
check(e('guestSpriteRecordMatches',s2p,'Sonic',s2b))
check(!e('guestSpriteRecordMatches',{...s2p,grantRevision:'2'},'Sonic',s2b))
check(!e('guestSpriteRecordMatches',sp,'Sonic',s2b))
check(e('guestSpriteBinding',sp,s2r)===null)
check(e('guestSpriteBinding',s2p,sr)===null)
check(e('guestSpriteBinding',s2p,{...s2r,height:40})===null)
check(e('guestSpriteBinding',s2p,{...s2r,rgb:''})===null)
console.log('GUEST_PORTRAIT_PASS '+checks+' synthetic binding/revision/identity checks; no artwork fixture embedded')
