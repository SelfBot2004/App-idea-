'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx={console,atob:global.atob,Uint8ClampedArray,encodeURIComponent,Uint8Array,Number,Error}
vm.createContext(ctx)
for(const name of ['curated_catalog.js','rom_sprite_ui.js','guest_portraits.js'])vm.runInContext(fs.readFileSync('assets/'+name,'utf8'),ctx)
const rows=[
 ['sonic','Sonic The Hedgehog 2 (World) (Rev B).md',1048576,'Sonic','Sonic · Sonic the Hedgehog 2',32,48,'MD-RGB3'],
 ['zelda','Legend of Zelda, The - A Link to the Past (USA).sfc',1048576,'Link','Link · The Legend of Zelda: A Link to the Past',16,24,'SNES-RGB5'],
 ['pacman','Pac-Man 2 - The New Adventures (USA).sfc',1572864,'Pac-Man','Pac-Man · Pac-Man 2: The New Adventures',32,32,'SNES-RGB5'],
 ['donkeykong','Donkey Kong Country (USA) (Rev 2).sfc',4194304,'Donkey Kong','Donkey Kong · Donkey Kong Country',38,40,'SNES-RGB5'],
 ['kirby','Kirby Super Star (USA).sfc',4194304,'Kirby','Kirby · Kirby Super Star',24,24,'SNES-RGB5'],
 ['streetfighter','Street Fighter II Turbo (USA) (Rev 1).sfc',2621440,'Ryu','Ryu · Street Fighter II Turbo',40,80,'SNES-RGB5'],
]
let checks=0;function ok(value){assert(value);checks++}
for(const [id,file,size,speaker,label,width,height,palette] of rows){
 const p={id,file,size,grantRevision:'1',readable:true}
 const r={label,width,height,palette,grantRevision:'1',pixels:Buffer.from(Array.from({length:width*height},(_,i)=>i%16)).toString('base64'),rgb:Buffer.from(Array.from({length:48},(_,i)=>i)).toString('base64')}
 ok(ctx.hasVerifiedSpriteCandidate(p));const rgba=ctx.verifiedSpritePixels(r);ok(rgba.length===4*width*height);ok(rgba[3]===0&&rgba[7]===255)
 const b=ctx.guestSpriteBinding(p,r);ok(b&&b.speaker===speaker&&b.label===label);ok(ctx.guestSpriteRecordMatches(p,speaker,b))
 for(const other of [{...p,readable:false},{...p,grantRevision:'2'},{...p,size:size-1},{...p,file:file+'.different'}])ok(!ctx.guestSpriteRecordMatches(other,speaker,b))
 ok(!ctx.guestSpriteRecordMatches(p,'not '+speaker,b));ok(ctx.guestSpriteBinding(p,{...r,label:'unrecognized'})===null);ok(ctx.guestSpriteBinding(p,{...r,width:width+1})===null);ok(ctx.guestSpriteBinding(p,{...r,pixels:Buffer.alloc(width*height,16).toString('base64')})===null)
}
console.log('NIGHTSHIFT_ROSTER_SPRITE_UI_PASS',checks,'exact filename/size/label/projected pixel and grant guards; synthetic inputs only')
