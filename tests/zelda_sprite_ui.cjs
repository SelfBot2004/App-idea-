// Synthetic index data only. This test verifies exact identity/dimensions and transparent palette.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const root=process.env.NIGHTSHIFT_TEST_ROOT||path.resolve(__dirname,'..')
const ctx={atob:s=>Buffer.from(s,'base64').toString('binary'),Uint8ClampedArray,console}
vm.createContext(ctx)
for(const name of ['curated_catalog.js','rom_sprite_ui.js','guest_portraits.js'])vm.runInContext(fs.readFileSync(path.join(root,'assets',name),'utf8'),ctx)
const fixture={id:'zelda',file:'Legend of Zelda, The - A Link to the Past (USA).sfc',size:1048576,grantRevision:'1',readable:true}
const response={width:16,height:24,label:'Link · The Legend of Zelda: A Link to the Past',palette:'SNES-RGB5',grantRevision:'1',
 pixels:Buffer.from(Array.from({length:384},(_,i)=>i%16)).toString('base64'),
 rgb:Buffer.from(Array.from({length:48},(_,i)=>i)).toString('base64')}
assert(ctx.hasVerifiedSpriteCandidate(fixture))
const rgba=ctx.verifiedSpritePixels(response);assert.equal(rgba.length,1536)
assert.deepEqual(Array.from(rgba.slice(0,16)),[0,1,2,0,3,4,5,255,6,7,8,255,9,10,11,255])
assert.throws(()=>ctx.verifiedSpritePixels({...response,height:32}))
assert.throws(()=>ctx.verifiedSpritePixels({...response,label:'Mario · Super Mario World'}))
assert.throws(()=>ctx.verifiedSpritePixels({...response,label:'Link · unknown game'}))
const binding=ctx.guestSpriteBinding(fixture,response);assert.equal(binding.speaker,'Link');assert.equal(binding.rgb,response.rgb)
assert(ctx.guestSpriteRecordMatches(fixture,'Link',binding))
assert(!ctx.guestSpriteRecordMatches({...fixture,grantRevision:'2'},'Link',binding))
assert(!ctx.guestSpriteRecordMatches({...fixture,readable:false},'Link',binding))
assert(!ctx.guestSpriteRecordMatches(fixture,'Mario',binding))
assert(!ctx.guestSpriteBinding({...fixture,size:65536},response))
assert(!ctx.guestSpriteBinding({...fixture,file:'Legend of Zelda, The - A Link to the Past & Four Swords (USA).gba'},response))
console.log('NIGHTSHIFT_ZELDA_SPRITE_UI_PASS · exact local title, 16×24 palette/index decode, identity and stale guards; synthetic pixels only')
