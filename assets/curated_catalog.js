'use strict'
// Curated local-document metadata. No network calls, Drive identifiers, URIs or ROM bytes.
// Catalog inclusion means an exact inventory filename matched, not that a ROM was inspected,
// an emulator is installed, the game has launched, or the title is authenticated.
const curatedCatalog=Object.freeze([
 {id:'mario',name:'Mario',system:'SNES',color:'#ef826d',primary:true,files:[
  {name:'Super Mario World (USA).sfc',size:524288,title:'Super Mario World',system:'SNES'},
  {name:'Super Mario Land (World) (Rev 1).gb',size:65536,title:'Super Mario Land',system:'Game Boy'},
  {name:'Super Mario All-Stars (USA).sfc',size:2097152,title:'Super Mario All-Stars',system:'SNES'}
 ],description:'Start with Super Mario World. Super Mario Land is the smaller handheld alternative; All-Stars is a classic collection.'},
 {id:'sonic',name:'Sonic',system:'Mega Drive / Genesis',color:'#79b9fa',primary:true,files:[
  {name:'Sonic The Hedgehog 2 (World) (Rev B).md',size:1048576,title:'Sonic the Hedgehog 2',system:'Mega Drive / Genesis'},
  {name:'Sonic The Hedgehog (USA, Europe).md',size:524288,title:'Sonic the Hedgehog',system:'Mega Drive / Genesis'}
 ],description:'Sonic 2 is preferred when available; the original Mega Drive / Genesis Sonic is the fallback or an explicit additional cabinet. Neither is the distinct handheld version.'},
 {id:'pokemon',name:'Pokémon',system:'Game Boy',color:'#ffdc77',primary:true,files:[
  {name:'Pokemon - Yellow Version - Special Pikachu Edition (USA, Europe) (CGB+SGB Enhanced).gb',size:1048576,title:'Pokémon Yellow',system:'Game Boy'},
  {name:'Pokemon - FireRed Version (USA, Europe) (Rev 1).gba',size:16777216,title:'Pokémon FireRed',system:'Game Boy Advance'},
  {name:'Pokemon - Red Version (USA, Europe) (SGB Enhanced).gb',size:1048576,title:'Pokémon Red',system:'Game Boy'}
 ],description:'Yellow is the introductory pick. FireRed and the original Red are alternatives from different local game files.'},
 {id:'pacman',name:'Pac-Man',system:'SNES',color:'#ffe26b',primary:true,files:[
  {name:'Pac-Man 2 - The New Adventures (USA).sfc',size:1572864,title:'Pac-Man 2: The New Adventures',system:'SNES'}
 ],description:'The actual inventory has Pac-Man 2: The New Adventures; it is not the original arcade maze game.'},
 {id:'zelda',name:'Zelda',system:'SNES',color:'#9fdb99',primary:true,files:[
  {name:'Legend of Zelda, The - A Link to the Past (USA).sfc',size:1048576,title:'The Legend of Zelda: A Link to the Past',system:'SNES'}
 ],description:'The SNES entry, rather than the GBA combination with Four Swords.'},
 {id:'streetfighter',name:'Street Fighter',system:'SNES',color:'#f5a361',primary:true,files:[
  {name:'Street Fighter II Turbo (USA) (Rev 1).sfc',size:2621440,title:'Street Fighter II Turbo',system:'SNES'}
 ],description:'A fighting-game cabinet with the exact Turbo revision in the inventory.'},
 {id:'donkeykong',name:'Donkey Kong',system:'SNES',color:'#bd986b',primary:true,files:[
  {name:'Donkey Kong Country (USA) (Rev 2).sfc',size:4194304,title:'Donkey Kong Country',system:'SNES'}
 ],description:'The SNES original, not a sequel or the Game Boy Color port.'},
 {id:'kirby',name:'Kirby',system:'SNES',color:'#f7a1c0',primary:true,files:[
  {name:'Kirby Super Star (USA).sfc',size:4194304,title:'Kirby Super Star',system:'SNES'}
 ],description:'A varied collection of shorter platforming activities in the SNES entry.'},
 {id:'gta',name:'Grand Theft Auto',system:'PSP',color:'#a4b8b6',primary:false,files:[
  {name:'Grand Theft Auto - Chinatown Wars (Europe) (En,Fr,De,Es,It).iso',size:904232960,title:'Grand Theft Auto: Chinatown Wars',system:'PSP'},
  {name:'Grand Theft Auto - Vice City Stories (Europe) (En,Fr,De,Es,It).iso',size:1696006144,title:'Grand Theft Auto: Vice City Stories',system:'PSP'}
 ],description:'Optional PSP entries only. Chinatown Wars is the smaller ISO; phone performance and emulator handoff are unverified. ZIP packaging is not a second cabinet.'},
 {id:'megaman',name:'Mega Man',system:'SNES',color:'#7bc4d6',primary:false,files:[
  {name:'Mega Man X (USA) (Rev 1).sfc',size:1572864,title:'Mega Man X',system:'SNES'}
 ],description:'Optional action-platformer; the first Mega Man X entry rather than a sequel or Xtreme handheld title.'},
 {id:'warioware',name:'WarioWare',system:'Game Boy Advance',color:'#d6a6ed',primary:false,files:[
  {name:'WarioWare, Inc. - Mega Microgame$! (USA).gba',size:8388608,title:'WarioWare, Inc.: Mega Microgame$!',system:'Game Boy Advance'}
 ],description:'Optional short microgame sessions. Choose this standard entry instead of the distinct Twisted! title.'},
 {id:'mariokart',name:'Mario Kart',system:'SNES',color:'#efb86d',primary:false,files:[
  {name:'Super Mario Kart (USA).sfc',size:524288,title:'Super Mario Kart',system:'SNES'}
 ],description:'Optional racing cabinet. It is distinct from the flagship Mario platforming group and stays in the full vault unless explicitly featured.'}
].map(g=>Object.freeze({...g,files:Object.freeze(g.files.map(f=>Object.freeze(f)))})))

// Exact normalized filename equality: case and canonical Unicode only; no path stripping,
// fuzzy substring, guessed revision, display-title matching, extension conversion or wildcard.
function curatedFilenameKey(value){
 if(typeof value!=='string'||value.length<1||value.length>512||/[\\/\u0000-\u001f\u007f]/.test(value))return ''
 return value.normalize('NFC').toLowerCase()
}
function curatedKnownSize(value){
 // Missing/empty/zero is unknown metadata. Nonzero malformed values are rejected.
 if(value===undefined||value===null||value===''||value===0||value==='0')return null
 if(typeof value==='string'){if(!/^\d+$/.test(value))return NaN;value=Number(value)}
 return Number.isSafeInteger(value)&&value>0?value:NaN
}
const curatedFileIndex=new Map()
for(const group of curatedCatalog)for(let rank=0;rank<group.files.length;rank++){
 const file=group.files[rank],key=curatedFilenameKey(file.name)
 if(!key||curatedFileIndex.has(key)||!Number.isSafeInteger(file.size)||file.size<=0)throw Error('Invalid curated catalog metadata')
 curatedFileIndex.set(key,{group,file,rank})
}
function curatedFileMatch(profile){
 if(!profile||typeof profile!=='object'||Array.isArray(profile))return null
 const key=curatedFilenameKey(profile.file),hit=curatedFileIndex.get(key)
 if(!hit)return null
 const size=curatedKnownSize(profile.size)
 if(Number.isNaN(size)||(size!==null&&size!==hit.file.size))return null
 return hit
}
function curatedMatch(profile){return curatedFileMatch(profile)?.group||null}
function curatedTitleName(profile){
 const hit=curatedFileMatch(profile)
 if(hit)return hit.file.title
 if(!profile||typeof profile!=='object')return ''
 return typeof profile.title==='string'&&profile.title.trim()?profile.title.slice(0,120):typeof profile.file==='string'?profile.file.slice(0,240):''
}
function curatedPrimaryEntries(profiles){
 if(!Array.isArray(profiles))return []
 const candidates=new Map(),seenIds=new Map(),conflicting=new Set()
 for(const p of profiles){
  if(!p||typeof p.id!=='string'||!p.id||p.id.length>256)continue
  const hit=curatedFileMatch(p)
  const fingerprint=curatedFilenameKey(p.file)+'\u0000'+String(curatedKnownSize(p.size))
  if(seenIds.has(p.id)&&seenIds.get(p.id)!==fingerprint)conflicting.add(p.id)
  else seenIds.set(p.id,fingerprint)
  // Browsing can recognize name-only metadata, but automatic selection never can.
  if(!hit||!hit.group.primary||curatedKnownSize(p.size)!==hit.file.size)continue
  if(!candidates.has(hit.group.id))candidates.set(hit.group.id,[])
  candidates.get(hit.group.id).push({p,rank:hit.rank})
 }
 const selected=[]
 for(const group of curatedCatalog){
  if(!group.primary)continue
  const pool=(candidates.get(group.id)||[]).filter(x=>!conflicting.has(x.p.id))
  // Policy: preferred exact inventory file first, then lowest stable ID by code-unit order.
  // Revoked grants still get a slot so the user can relink; this is not compatibility ranking.
  pool.sort((a,b)=>a.rank-b.rank||(a.p.id<b.p.id?-1:a.p.id>b.p.id?1:0))
  if(pool.length)selected.push(pool[0].p)
 }
 return selected
}
if(typeof module!=='undefined'&&module.exports)module.exports={curatedCatalog,curatedMatch,curatedPrimaryEntries,curatedTitleName,curatedFileMatch,curatedFilenameKey,curatedKnownSize}
