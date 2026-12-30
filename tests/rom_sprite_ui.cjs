const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(require('path').join(__dirname,'../assets/rom_sprite_ui.js'),'utf8')
const c={Uint8ClampedArray,atob};vm.createContext(c);vm.runInContext(source,c);
const p=Buffer.alloc(256);p[0]=0;p[1]=1;p[2]=2;p[3]=3;
const good={width:16,height:16,label:'Synthetic example',pixels:p.toString('base64'),grantRevision:'1'};
assert.deepStrictEqual(Array.from(c.verifiedSpritePixels(good).slice(0,16)),[0,0,0,0,153,153,153,255,85,85,85,255,0,0,0,255]);
assert.deepStrictEqual(Array.from(c.verifiedSpritePixels({...good,palette:'DMG-D0'}).slice(0,16)),[0,0,0,0,255,255,255,255,153,153,153,255,0,0,0,255]);
assert.deepStrictEqual(Array.from(c.verifiedSpritePixels({...good,palette:'DMG-E4'}).slice(0,16)),[0,0,0,0,153,153,153,255,85,85,85,255,0,0,0,255]);
assert.throws(()=>c.verifiedSpritePixels({...good,palette:'bad'}));
for(const bad of [{...good,width:15},{...good,pixels:''},{...good,label:''},{...good, pixels:Buffer.alloc(256,4).toString('base64')}])assert.throws(()=>c.verifiedSpritePixels(bad));
for(const invalid of [null,undefined,'0','01','-1',0,1.5,Number.MAX_SAFE_INTEGER+1,{},'0x1'])assert.strictEqual(c.verifiedSpriteRevision({grantRevision:invalid}),null)
assert.strictEqual(c.verifiedSpriteRevision({grantRevision:'123'}),'123')
assert.strictEqual(c.verifiedSpriteRevision({grantRevision:123}),'123')
const md={width:32,height:40,label:'Sonic · Sonic the Hedgehog',palette:'MD-RGB3',pixels:Buffer.from(Array.from({length:1280},(_,i)=>i%16)).toString('base64'),rgb:Buffer.from(Array.from({length:48},(_,i)=>i)).toString('base64')};
assert.deepStrictEqual(Array.from(c.verifiedSpritePixels(md).slice(0,16)),[0,1,2,0,3,4,5,255,6,7,8,255,9,10,11,255]);
for(const bad of [{...md,width:31},{...md,height:16},{...md,rgb:''},{...md,rgb:'?'.repeat(64)},{...md,pixels:Buffer.alloc(1280,16).toString('base64')},{...md,label:'Other'},{...md,palette:'DMG-D0'}])assert.throws(()=>c.verifiedSpritePixels(bad));
const sn={width:16,height:32,label:'Mario · Super Mario World',palette:'SNES-RGB5',pixels:Buffer.from(Array.from({length:512},(_,i)=>i%16)).toString('base64'),rgb:Buffer.from(Array.from({length:48},(_,i)=>i)).toString('base64')};
assert.deepStrictEqual(Array.from(c.verifiedSpritePixels(sn).slice(0,16)),[0,1,2,0,3,4,5,255,6,7,8,255,9,10,11,255]);
for(const bad of [{...sn,width:32},{...sn,height:16},{...sn,rgb:''},{...sn,pixels:Buffer.alloc(512,16).toString('base64')},{...sn,label:'Other'},{...sn,palette:'MD-RGB3'}])assert.throws(()=>c.verifiedSpritePixels(bad));
const md2={...md,width:32,height:48,label:'Sonic · Sonic the Hedgehog 2',pixels:Buffer.from(Array.from({length:1536},(_,i)=>i%16)).toString('base64')};
assert.deepStrictEqual(Array.from(c.verifiedSpritePixels(md2).slice(0,16)),[0,1,2,0,3,4,5,255,6,7,8,255,9,10,11,255]);
for(const bad of [{...md2,height:40},{...md2,label:md.label},{...md2,rgb:''},{...md2,pixels:Buffer.alloc(1536,16).toString('base64')},{...md2,palette:'SNES-RGB5'}])assert.throws(()=>c.verifiedSpritePixels(bad));
console.log('NIGHTSHIFT_ROM_SPRITE_UI_PASS synthetic index palette, malformed response/revision guards')
