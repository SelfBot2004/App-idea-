'use strict'
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const noop=()=>{};let checks=0
const ok=(v,msg)=>{assert.ok(v,msg);checks++}
class Elem{
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.style={};this.hidden=false;this.disabled=false;this.value=''}
 append(e){this.children.push(e)}
 replaceChildren(){this.children=[]}
 focus(){this.focused=true}
 setAttribute(k,v){this[k]=v}
 querySelector(s){return flatten(this).find(e=>s==='[data-cabinet-status]'&&e.dataset.cabinetStatus)}
 getContext(){return{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>{checks++},strokeRect:()=>{}}}
}
const flatten=e=>[e,...e.children.flatMap(flatten)]
let data=Array.from({length:19},(_,i)=>({id:'rom'+i,title:'Cart '+String(i).padStart(2,'0'),file:'cart'+i+'.nes',system:'NES',emulator:i===16?'demo.emu':'',readable:i!==2,source:i===2?'folder':'document',handoff:i===4?'failed':'linked'}))
data[1].title=data[0].title
const root=new Elem('section'),dialog={open:false},state={};let ctx
const native={profiles:()=>JSON.stringify(data),titles:()=>JSON.stringify({}),pick:()=>state.picked=true,pickFolder:()=>state.folder=true,play:id=>state.opened=id,playProfile:id=>state.preferred=id,
 handlers:()=>JSON.stringify([{package:'demo.emu',label:'Demo emulator'}]),systems:()=>JSON.stringify(['Auto / unknown','NES','SNES']),
 updateProfile:(id,title,system,emulator)=>{Object.assign(data.find(p=>p.id===id),{title,system,emulator});return true},
 relink:id=>state.relinked=id,forget:id=>{state.forgotten=id;data=data.filter(p=>p.id!==id)},
 inspectVisual:()=>JSON.stringify({format:'Classic iNES',canPreview:true}),previewNesTiles:()=>JSON.stringify({width:128,height:256,pixels:Buffer.alloc(32768).toString('base64')})}
const add=(tag,s,el=root)=>{let n=new Elem(tag,s);el.append(n);return n}
const env={native,body:root,dlg:dialog,window:{},document:{contains:()=>true},URL:{revokeObjectURL:noop},indexedDB:{open:()=>({})},
 roms:[],pageIndex:0,area:0,points:Array.from({length:20},(_,i)=>i),layout:noop,travel:(i)=>env.area=i,walkTo:p=>state.walked=p,add,btn:(s,fn)=>{let e=add('button',s);e.onclick=fn;return e},
 panel:s=>{root.replaceChildren();delete root.dataset.cabinetPanel;dialog.open=true;add('h2',s)},atob:s=>Buffer.from(s,'base64').toString('binary'),Uint8ClampedArray,Array,Set,Map,JSON,console,confirm:()=>true,note:noop}
ctx=vm.createContext(env);vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/library.js'),'utf8'),ctx)
const run=s=>vm.runInContext(s,ctx),find=(name,tag='button')=>flatten(root).find(e=>e.tag===tag&&e.textContent===name)
const click=(name)=>{let e=find(name);ok(!!e,'missing '+name);ok(!e.disabled);e.onclick();return e}
env.locatePowerCabinet=id=>state.socket=id
env.refreshPowerVisuals=()=>{state.powerRefresh=(state.powerRefresh||0)+1}
// The actual power room update reacts to a changed cabinet list, not repeated reads.
run('area=8;roms=[];refresh();refresh()');ok(state.powerRefresh===1)
run('area=0;library()');click('Locate socket');ok(state.socket==='rom0')
data[0].header={format:'Game Boy Advance cartridge header',family:'Game Boy Advance',title:'Synthetic GBA',status:'Header consistency checks passed'}
run('library()');let pf=flatten(root).find(e=>e['aria-label']==='Platform filter');pf.value='Game Boy Advance';pf.onchange()
ok(flatten(root).filter(e=>e.className==='cabinet-library-row').length===1);pf.value='';pf.onchange()
click('＋ Link ROM folder');ok(state.folder);click('＋ Link ROM');ok(state.picked)
ok(run('new Set(roms.map(r=>r[1])).size===19'))
click('Cart 02');ok(find('Open with…').disabled);click('Relink document to restore access');ok(state.relinked==='rom2')
click('All cabinets');click('Cart 16');click('Play with Demo emulator');ok(state.preferred==='rom16');click('Open with…');ok(state.opened==='rom16')
click('Edit cabinet profile');let input=flatten(root).find(e=>e['aria-label']==='Cabinet title');input.value='Changed title'
flatten(root).find(e=>e['aria-label']==='Platform label').value='SNES';flatten(root).find(e=>e['aria-label']==='Preferred file handler').value=''
click('Save profile');ok(find('Changed title','h2'));ok(data[16].title==='Changed title'&&data[16].system==='SNES'&&data[16].emulator==='')
click('Inspect local game graphics');click('Read local ROM header');click('Preview first CHR bank (512 tiles)');ok(flatten(root).some(e=>e.tag==='canvas'));click('Back to cabinet')
click('Local sprite / voice pack');ok(run('cabinetPackManifest({schema:1,sprites:[{id:"one",file:"one.png"}],voiceClips:[{id:"two",file:"two.ogg"}]}).sprites.length===1'))
for(let file of ['../asset.png','https://example.com/a.png','x.exe','..\\bad.png']){
 try{run('cabinetPackManifest({schema:1,sprites:[{id:"x",file:'+JSON.stringify(file)+'}]})');throw Error('unexpected manifest acceptance')}catch(e){ok(!e.message.includes('unexpected'))}
}
click('Back to cabinet');click('Unlink door');click('Keep cabinet');ok(state.forgotten===undefined);click('Unlink door');click('Unlink only');ok(state.forgotten==='rom16'&&run('roms.length===18'))
click('Locate 17');ok(run('pageIndex===2')&&state.walked===4)
run('panel("Other");cabinetRefreshStatus()');ok(find('Other','h2'))
// Legacy title-only bridge fallback, including original mock Locate 17 behavior.
delete native.profiles;native.titles=()=>JSON.stringify(Object.fromEntries(Array.from({length:19},(_,i)=>['id'+i,'Legacy '+String(i).padStart(2,'0')])))
run('library()');click('Locate 17');ok(run('pageIndex===2'));run('game("id16","Legacy 16")');click('Open with…');ok(state.opened==='id16')
// Large local folder library stays bounded; search and Locate use the full list.
native.profiles=()=>JSON.stringify(Array.from({length:120},(_,i)=>({id:'bulk'+i,title:'Bulk '+String(i).padStart(3,'0'),file:'bulk'+i+'.nes',system:'NES',readable:true})))
run('library()')
ok(flatten(root).filter(e=>e.className==='cabinet-library-row').length===48)
click('Next page');ok(flatten(root).filter(e=>e.className==='cabinet-library-row').length===48)
click('Next page');ok(flatten(root).filter(e=>e.className==='cabinet-library-row').length===24)
let search=flatten(root).find(e=>e['aria-label']==='Search linked games');search.value='Bulk 119';search.oninput()
ok(flatten(root).filter(e=>e.className==='cabinet-library-row').length===1)
click('Locate 120');ok(run('pageIndex===14')&&state.walked===11)
console.log('NIGHTSHIFT_PROFILE_UI_PASS '+checks+' exact DOM/controller-action mock checks')
