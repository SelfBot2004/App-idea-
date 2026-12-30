'use strict'
// Native document links only. Profiles and packs remain local; cabinet status does not
// imply an emulator ran the game. This script loads after hub.js and before travel.js.
let cabinetMode='',cabinetId=null,cabinetStatus='',cabinetProfiles=[],cabinetArtDb=null,cabinetArtFailed=false,cabinetArtUrls=[],cabinetArtElements=[]
const cabinetSystems=['Auto / unknown','NES','SNES','Nintendo 64','Game Boy','Game Boy Color','Game Boy Advance','Nintendo DS','Nintendo 3DS','GameCube / Wii','Switch','Master System','Mega Drive / Genesis','Game Gear','Saturn','Dreamcast','PlayStation','PlayStation 2','PSP','Arcade','PC / other']
function cabinetRead(method,args=[],fallback=null){
 try{if(native&&typeof native[method]==='function')return JSON.parse(native[method](...args));}catch(e){}return fallback
}
function profileFor(id){return cabinetProfiles.find(p=>p.id===id)}
function cabinetResetMedia(){for(let e of cabinetArtElements){if(typeof e.pause==='function')e.pause();e.removeAttribute?.('src')}for(let u of cabinetArtUrls)URL.revokeObjectURL(u);cabinetArtUrls=[];cabinetArtElements=[]}
function cabinetSafeString(value,fallback='',limit=240){return typeof value==='string'?value.slice(0,limit):fallback}
function refresh(){
 const before=typeof roms!=='undefined'?JSON.stringify(roms):''
 let all=cabinetRead('profiles',[],null)
 if(!Array.isArray(all)){
  let legacy=cabinetRead('titles',[],{})
  all=legacy&&typeof legacy==='object'?Object.entries(legacy).map(([id,title])=>({id,title,file:title,system:'Auto / unknown',readable:true,emulator:''})):[]
 }
 const ids=new Set()
 cabinetProfiles=all.filter(p=>p&&typeof p.id==='string'&&typeof p.title==='string'&&!ids.has(p.id)&&ids.add(p.id)).map(p=>({...p,title:cabinetSafeString(p.title,'Game document',120)||'Game document'}))
 cabinetProfiles.sort((a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id))
 const names=new Map()
 for(let p of cabinetProfiles)names.set(p.title,(names.get(p.title)||0)+1)
 const used=new Set()
 roms=cabinetProfiles.map(p=>{
  let name=p.title, i=2
  // Every label is unique, including titles which already contain a [2] suffix.
  if(used.has(name)){while(used.has(p.title+' ['+i+']')||names.has(p.title+' ['+i+']'))i++;name=p.title+' ['+i+']'}
  used.add(name);return [p.id,name]
 })
 // Align geometry page and selected cabinet with the new native list.
 pageIndex=Math.max(0,Math.min(pageIndex,Math.max(0,Math.ceil(roms.length/8)-1)))
 if(typeof area!=='undefined'&&area===4)layout()
 // Power junction is rebuilt only when cabinet IDs/titles actually change, never recursively.
 if(typeof area!=='undefined'&&area===8&&before!==JSON.stringify(roms)&&typeof refreshPowerVisuals==='function')refreshPowerVisuals()
}
function cabinetState(p){
 if(p.readable===false)return 'Access missing · relink document'
 if(p.handoff==='failed')return 'Last handoff failed'
 if(p.handoff==='sent')return 'Link sent · game start not confirmed'
 if(p.handoff==='chooser')return 'Chooser requested · game start not confirmed'
 return 'Linked document'
}
function cabinetAction(method,args=[]){
 try{if(native&&typeof native[method]==='function'){return native[method](...args)}}
 catch(e){stationResult('Android could not complete the request.','error')}
 return false
}
function stationResult(message,kind){
 cabinetStatus=cabinetSafeString(message,'',300)
 if(dlg.open&&cabinetMode==='vault'&&body.dataset.cabinetPanel==='vault')library()
 else if(dlg.open&&cabinetMode==='profile'&&body.dataset.cabinetPanel==='profile'&&cabinetId){refresh();const p=profileFor(cabinetId);if(p)game(cabinetId,p.title);else library()}
 else if(typeof note==='function')note(cabinetStatus)
}
function cabinetRefreshStatus(){
 if(dlg.open&&body.dataset.cabinetPanel==='profile'&&cabinetMode==='profile'&&cabinetId){
  // Return from an emulator or picker: reread actual grant/handler state.
  const id=cabinetId;refresh();const p=profileFor(id);if(p)game(id,p.title);else library()
 }else if(dlg.open&&body.dataset.cabinetPanel==='vault'&&cabinetMode==='vault')library()
}
function cabinetPanel(title,mode,id=null){
 cabinetResetMedia();panel(title);cabinetMode=mode;cabinetId=id;body.dataset.cabinetPanel=mode
 const status=add('p',cabinetStatus);status.hidden=!cabinetStatus;status.setAttribute('role','status')
 status.dataset.cabinetStatus='1';cabinetStatus=''
}
function library(){
 refresh();cabinetPanel('Game vault','vault')
 add('p','Link your own game files. Nightshift hands the selected document to a compatible installed app; game support and saves belong to that app.')
 if(native){btn('＋ Link ROM',()=>cabinetAction('pick')).className='go';if(typeof native.pickFolder==='function')btn('＋ Link ROM folder',()=>cabinetAction('pickFolder'))}
 else add('p','File linking is available in the Android app.')
 add('p',roms.length+' local cabinet'+(roms.length===1?'':'s')+' · '+(roms.length?Math.ceil(roms.length/8):0)+' banks')
 if(!roms.length){add('p','No games linked yet. Add a document from your Android Files picker.');return}
 const search=add('input','');search.placeholder='Search titles or systems';search.setAttribute('aria-label','Search linked games')
 const systems=[...new Set(cabinetProfiles.flatMap(p=>[p.system||'Auto / unknown',p.header?.family].filter(Boolean)))].sort()
 const platform=cabinetSelect('Platform filter',[{value:'',label:'All platforms'},...systems.map(x=>({value:x,label:x}))],'')
 add('p','Platform labels may be user-selected or from the last local header inspection; unknown is not unsupported.')

 const list=add('div',''),pager=add('div',''),bankSize=48
 let listPage=0
 const rows=roms.map(([id,name],i)=>({id,name,i,p:profileFor(id)}))
 function display(){
  const query=search.value.toLowerCase().trim(),filtered=rows.filter(r=>(!platform.value||r.p.system===platform.value||r.p.header?.family===platform.value)&&[r.name,r.p.file,r.p.system,r.p.header?.title,r.p.header?.product,r.p.header?.region,r.p.header?.status].filter(Boolean).join(' ').toLowerCase().includes(query))
  const pages=Math.max(1,Math.ceil(filtered.length/bankSize))
  listPage=Math.max(0,Math.min(listPage,pages-1));list.replaceChildren();pager.replaceChildren()
  for(const {id,name,i,p} of filtered.slice(listPage*bankSize,(listPage+1)*bankSize)){
   const row=add('div','',list);row.className='cabinet-library-row'
   add('small',cabinetState(p)+' · '+(p.system||'Auto / unknown'),row)
   if(p.header?.format)add('small','Last header: '+cabinetSafeString(p.header.format,'',100),row)
   const a=add('button',name,row);a.onclick=()=>game(id,name)
   if(typeof locatePowerCabinet==='function'){const socket=add('button','Locate socket',row);socket.className='go';socket.onclick=()=>locatePowerCabinet(id)}
   const b=add('button','Locate '+(i+1),row);b.onclick=()=>{pageIndex=Math.floor(i/8);travel(4);walkTo(points[4+i%8])}
  }
  if(!filtered.length)add('p','No matching titles.',list)
  if(pages>1){
   add('p','Page '+(listPage+1)+' of '+pages+' · '+filtered.length+' matches',pager)
   const prev=add('button','Previous page',pager),next=add('button','Next page',pager)
   prev.disabled=listPage===0;next.disabled=listPage===pages-1
   prev.onclick=()=>{listPage--;display();search.focus()};next.onclick=()=>{listPage++;display();search.focus()}
  }
 }
 search.oninput=platform.onchange=()=>{listPage=0;display()}
 display()
}
function game(id,name){
 refresh();const p=profileFor(id)
 if(!p){cabinetStatus='Cabinet not found.';return library()}
 cabinetPanel(p.title||name,'profile',id)
 add('p',cabinetState(p))
 add('small',p.source==='folder'?'FOLDER DOCUMENT':'DOCUMENT');add('p',p.file||p.title)
 add('small','SYSTEM');add('p',p.system||'Auto / unknown')
 if(p.handoffMessage)add('p',cabinetSafeString(p.handoffMessage,'',240))
 if(p.header?.format){add('small','LAST LOCAL HEADER INSPECTION');add('p',cabinetSafeString(p.header.format,'',120)+' · '+cabinetSafeString(p.header.status,'',100));if(p.header.title)add('p','Internal title: '+cabinetSafeString(p.header.title,'',120))}
 if(Array.isArray(p.history)&&p.history.length){
  const log=add('details','');add('summary','Recent handoff requests · '+Math.min(12,p.history.length),log)
  add('p','Only Android launch requests and failures, not proof of emulator execution or play time.',log)
  for(let h of p.history.slice(0,12)){if(!h||!['sent','chooser','failed'].includes(h.state))continue
   const when=Number.isFinite(h.at)?new Date(h.at).toLocaleString():'Time unavailable';add('p',when+' · '+cabinetSafeString(h.message,h.state,240),log)
  }
 }

 if(p.emulator){
  const choices=cabinetRead('handlers',[id],[]);const saved=Array.isArray(choices)?choices.find(c=>c.package===p.emulator):null
  add('small','PREFERRED APP');add('p',saved?saved.label:'Saved app unavailable / not advertised for this file')
  if(saved&&p.readable!==false)btn('Play with '+saved.label,()=>cabinetAction('playProfile',[id])).className='go'
 }
 const open=btn('Open with…',()=>cabinetAction('play',[id]));open.className='go';open.disabled=p.readable===false
 if(native&&typeof native.updateProfile==='function'){
  btn('Edit cabinet profile',()=>cabinetEdit(p))
  btn(p.readable===false?'Relink document to restore access':'Relink document',()=>cabinetAction('relink',[id]))
 }
 if(native&&typeof native.inspectVisual==='function'&&p.readable!==false){
  btn('Inspect local game graphics',()=>cabinetInspect(p))
 }
 if(native&&typeof native.updateProfile==='function')btn('Local sprite / voice pack',()=>cabinetPack(p))
 btn('Unlink door',()=>cabinetUnlink(p))
 btn('All cabinets',library)
 if(typeof appendCabinetStory==='function')appendCabinetStory(id,p.title||name)
}
function cabinetSelect(label,opts,value){
 add('small',label);let s=add('select','');s.setAttribute('aria-label',label)
 s.style.cssText='display:block;max-width:100%;min-height:44px;margin:6px 0 12px;padding:8px;background:#232843;color:inherit;border:1px solid #757893;border-radius:9px;font:inherit'
 for(let o of opts){let x=add('option',o.label,s);x.value=o.value}
 s.value=value;return s
}
function cabinetEdit(p){
 cabinetPanel('Cabinet profile','edit',p.id)
 add('small','CABINET TITLE');const title=add('input','');title.setAttribute('aria-label','Cabinet title');title.maxLength=120;title.value=p.title
 const systems=cabinetRead('systems',[],cabinetSystems);const opts=(Array.isArray(systems)?systems:cabinetSystems).map(s=>({label:s,value:s}))
 const system=cabinetSelect('Platform label',opts,p.system||'Auto / unknown')
 const handlers=cabinetRead('handlers',[p.id],[]);const choices=[{label:'Ask Android each time',value:''}]
 if(Array.isArray(handlers))for(let h of handlers)if(h&&typeof h.package==='string'&&typeof h.label==='string')choices.push({label:h.label+' · '+h.package,value:h.package})
 if(p.emulator&&!choices.some(h=>h.value===p.emulator))add('p','The previous handler is unavailable. Save a different choice or use Android’s chooser.')
 const app=cabinetSelect('Preferred file handler',choices,choices.some(h=>h.value===p.emulator)?p.emulator:'')
 add('p','Apps listed advertise this document MIME type, not guaranteed emulator compatibility. The platform label is yours and does not change the ROM format.')
 btn('Save profile',()=>{
  if(cabinetAction('updateProfile',[p.id,title.value,system.value,app.value])){
   cabinetStatus='Profile saved on this device.';game(p.id,title.value)
  }else{let st=body.querySelector('[data-cabinet-status]');st.hidden=false;st.textContent='Could not save. The selected handler may no longer be available.'}
 }).className='go'
 btn('Cancel',()=>game(p.id,p.title))
}
function cabinetUnlink(p){
 cabinetPanel('Unlink '+p.title+'?','confirm',p.id)
 add('p','Removes this cabinet link only. The game document, emulator save files and optional locally imported asset pack are not deleted.')
 btn('Keep cabinet',()=>game(p.id,p.title)).className='go'
 btn('Unlink only',()=>{cabinetAction('forget',[p.id]);library()})
}
function cabinetInspect(p){
 cabinetPanel('Local ROM header & graphics','inspect',p.id)
 add('p','Checks a bounded local prefix (up to 66,048 bytes) for conventional iNES, GB/GBC, GBA, Mega Drive/Genesis and common SNES headers. Only classic iNES CHR-ROM tiles can be previewed. No game execution, title lookup, audio extraction, unpacking or file changes.')
 btn('Read local ROM header',()=>{
  const h=cabinetRead('inspectVisual',[p.id],{error:'Header unavailable'})
  if(!h||h.error){add('p',h?.error||'Could not read the file.');return}
  add('p',h.format||'Unknown file')
  if(h.status)add('small',cabinetSafeString(h.status,'',120))
  if(h.title)add('p','Internal title: '+cabinetSafeString(h.title,'',120))
  if(h.product)add('p','Product code: '+cabinetSafeString(h.product,'',120))
  if(h.region)add('p','Region field: '+cabinetSafeString(h.region,'',120))
  if(Number.isFinite(h.size)&&h.size>=0)add('p','Document size: '+h.size.toLocaleString()+' bytes')
  if(Number.isFinite(h.prefixBytes))add('p','Examined prefix: '+h.prefixBytes.toLocaleString()+' bytes')
  if(h.detail)add('p',cabinetSafeString(h.detail,'',500))
  if(h.reason)add('p',h.reason)
  if(h.family&&h.family!=='Auto / unknown'&&cabinetSystems.includes(h.family)&&typeof native.updateProfile==='function'){
   btn('Use '+h.family+' platform label',()=>{
    if(cabinetAction('updateProfile',[p.id,p.title,h.family,p.emulator||''])){cabinetStatus='Platform label saved; header check is not game authentication.';game(p.id,p.title)}
    else add('p','Could not save the platform label. Edit the profile manually.')
   })
  }
  if(h.canPreview)btn('Preview first CHR bank (512 tiles)',()=>{
   const r=cabinetRead('previewNesTiles',[p.id],{error:'Preview unavailable'})
   if(!r||r.error){add('p',r?.error||'Could not read tiles');return}
   if(r.width!==128||r.height!==256||typeof r.pixels!=='string'){add('p','Unexpected tile format');return}
   try{
    let pix=atob(r.pixels);if(pix.length!==32768)throw Error()
    cabinetTileRegion(p,pix)
   }catch(e){add('p','Tile preview could not be decoded.')}
  }).className='go'
 })
 btn('Back to cabinet',()=>game(p.id,p.title))
}
// Local classic iNES CHR-ROM visual preview only. The user manually selects a tile-aligned
// square of raw tile indices, in a neutral (not original game) four-colour palette.
function cabinetTileRegion(p,pix){
 const raw=new Uint8Array(32768)
 for(let i=0;i<raw.length;i++){let v=pix.charCodeAt(i);if(v>3)throw Error('Invalid tile index');raw[i]=v}
 const colors=[12,90,167,245],sheet=add('canvas','');sheet.width=128;sheet.height=256
 sheet.setAttribute('aria-label','Neutral CHR-ROM tile sheet');sheet.style.cssText='width:min(256px,100%);height:auto;image-rendering:pixelated;position:static;touch-action:manipulation'
 const ctx=sheet.getContext('2d'),image=ctx.createImageData(128,256)
 for(let i=0;i<raw.length;i++){const color=colors[raw[i]];image.data.set([color,color,color,255],4*i)}
 add('p','Raw tile indices shown in a neutral palette. This is not assembled game artwork or an original game palette.')
 const size=cabinetSelect('Tile region size',[8,16,32].map(n=>({value:String(n),label:n+' × '+n+' pixels'})),'16')
 let tx=0,ty=0
 const coords=add('p','');coords.setAttribute('role','status')
 const controls=add('div','')
 for(const [name,dx,dy] of [['Tile left',-1,0],['Tile right',1,0],['Tile up',0,-1],['Tile down',0,1]]){
  const b=add('button',name,controls);b.onclick=()=>{tx+=dx;ty+=dy;draw()}
 }
 const alpha=add('input','');alpha.type='checkbox';alpha.style.cssText='width:auto;min-height:0;margin:8px';alpha.id='tile-index-zero-transparent';alpha.setAttribute('aria-label','Make index zero transparent')
 const label=add('label','Make index 0 transparent');label.htmlFor=alpha.id
 const preview=add('canvas','');preview.setAttribute('aria-label','Selected tile region preview');preview.style.cssText='width:min(128px,100%);height:auto;image-rendering:pixelated;position:static;background:repeating-conic-gradient(#30334a 0% 25%,#50536a 0% 50%) 0 0 / 16px 16px'
 function draw(){
  const n=[8,16,32].includes(Number(size.value))?Number(size.value):16
  tx=Math.max(0,Math.min(16-n/8,tx));ty=Math.max(0,Math.min(32-n/8,ty))
  ctx.putImageData(image,0,0);ctx.strokeStyle='#83ffda';ctx.lineWidth=1;ctx.strokeRect(tx*8+.5,ty*8+.5,n-1,n-1)
  preview.width=n;preview.height=n
  let pc=preview.getContext('2d'),out=pc.createImageData(n,n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const idx=raw[(ty*8+y)*128+tx*8+x],col=colors[idx]
   out.data.set([col,col,col,alpha.checked&&idx===0?0:255],4*(y*n+x))
  }
  pc.putImageData(out,0,0);coords.textContent='Tile column '+tx+' · row '+ty+' · '+n+' × '+n+' pixels'
 }
 size.onchange=draw;alpha.onchange=draw
 sheet.onclick=e=>{const rect=sheet.getBoundingClientRect();if(rect.width>0&&rect.height>0){tx=Math.floor((e.clientX-rect.left)/rect.width*16);ty=Math.floor((e.clientY-rect.top)/rect.height*32);draw()}}
 const assign=btn('Assign selected tile region as portrait',()=>{
  const id=p.id,n=preview.width,row={id:'Selected CHR region '+tx+','+ty+' · '+n+'px',file:'selected-chr-region.png'}
  assign.disabled=true;preview.toBlob(blob=>{
   if(!dlg.open||cabinetMode!=='inspect'||cabinetId!==id||!document.contains(assign))return
   if(!blob){assign.disabled=false;coords.textContent='Unable to create the local PNG.';return}
   cabinetAssign(p,row,blob,true,()=>game(id,p.title))
  },'image/png')
 });assign.className='go'
 draw()
}
// Pack manifest references only locally supplied filenames. No remote URLs, folder traversal,
// executable scripts, or implicit use of arbitrary assets. Import uses a separate local DB.
function cabinetPackManifest(raw){
 if(!raw||raw.schema!==1||Object.keys(raw).some(k=>!['schema','sprites','voiceClips'].includes(k)))throw Error('Manifest must use schema 1, sprites and voiceClips.')
 const result={schema:1,sprites:[],voiceClips:[]},ids=new Set(),files=new Set()
 for(let group of ['sprites','voiceClips']){
  let list=raw[group]||[];if(!Array.isArray(list)||list.length>50)throw Error('Each category accepts up to 50 entries.')
  for(let row of list){
   if(!row||Object.keys(row).some(k=>!['id','file'].includes(k))||typeof row.id!=='string'||!row.id.match(/^[A-Za-z0-9_-]{1,64}$/)||typeof row.file!=='string'||!row.file.match(/^[A-Za-z0-9_-][A-Za-z0-9_. -]{0,99}$/)||row.file.includes('..'))throw Error('Use short IDs and local base filenames only.')
   if(ids.has(row.id)||files.has(row.file))throw Error('Duplicate asset ID or filename.')
   if(!(group==='sprites'?/\.(png|webp|jpe?g)$/i:/\.(ogg|wav|mp3|m4a)$/i).test(row.file))throw Error('Asset extension does not match category.')
   ids.add(row.id);files.add(row.file);result[group].push({id:row.id,file:row.file})
  }
 }
 if(!ids.size)throw Error('Manifest contains no assets.')
 return result
}
function cabinetOpenArtDb(){
 if(cabinetArtDb||cabinetArtFailed)return
 try{let req=indexedDB.open('nightshift-cabinet-packs',1)
  req.onupgradeneeded=()=>{req.result.createObjectStore('packs')}
  req.onsuccess=()=>{cabinetArtDb=req.result;cabinetArtDb.onversionchange=()=>{cabinetArtDb.close();cabinetArtDb=null}}
  req.onerror=()=>cabinetArtFailed=true
 }catch(e){cabinetArtFailed=true}
}
function cabinetPack(p){
 cabinetPanel('Local asset pack','pack',p.id)
 cabinetOpenArtDb()
 add('p','Select one JSON manifest and matching local assets together. The manifest maps named sprites and voice clips for this cabinet only. Assets remain local. Preview them or manually assign a sprite to a resident portrait or a voice clip to an exact existing hub dialogue line. Nothing is assigned automatically.')
 let sample=add('pre','{"schema":1,\n "sprites":[{"id":"sprite1","file":"sprite1.png"}],\n "voiceClips":[{"id":"line1","file":"line1.ogg"}]}');sample.style.whiteSpace='pre-wrap'
 const input=add('input','');input.type='file';input.multiple=true;input.accept='.json,.png,.webp,.jpg,.jpeg,.ogg,.wav,.mp3,.m4a';input.setAttribute('aria-label','Local manifest and matching assets')
 const status=add('p','');status.setAttribute('role','status')
 const list=add('div','')
 function showPack(pack){
  if(!dlg.open||cabinetMode!=='pack'||cabinetId!==p.id||!document.contains(list))return
  list.replaceChildren();if(!pack){add('p','No pack imported.',list);return}
  add('small',pack.manifest.sprites.length+' sprites · '+pack.manifest.voiceClips.length+' voice clips',list)
  for(let row of [...pack.manifest.sprites,...pack.manifest.voiceClips]){
   let isSprite=pack.manifest.sprites.includes(row),button=add('button','Preview '+row.id,list)
   button.onclick=()=>{
    const blob=pack.assets[row.file];if(!blob)return
    for(let e of cabinetArtElements)e.remove?.();cabinetResetMedia();const url=URL.createObjectURL(blob);cabinetArtUrls.push(url);const el=add(isSprite?'img':'audio','',list);cabinetArtElements.push(el)
    if(isSprite){el.alt=row.id;el.style.maxWidth='160px';el.style.maxHeight='160px'}else el.controls=true
    el.src=url
   }
   const assign=add('button',(isSprite?'Assign portrait · ':'Assign voice line · ')+row.id,list)
   assign.onclick=()=>{const blob=pack.assets[row.file];if(blob)cabinetAssign(p,row,blob,isSprite)}
  }
 }
 function load(){
  if(!cabinetArtDb){if(cabinetArtFailed)status.textContent='Local asset storage unavailable.';else status.textContent='Storage opening; return to this panel if needed.';return}
  let q=cabinetArtDb.transaction('packs').objectStore('packs').get(p.id)
  q.onsuccess=()=>{status.textContent='';showPack(q.result)};q.onerror=()=>{status.textContent='Could not read local pack.'}
 }
 input.onchange=async()=>{
  try{
   if(!cabinetArtDb)throw Error('Local asset storage not ready. Return to this panel.')
   const files=Array.from(input.files),manifestFiles=files.filter(f=>/\.json$/i.test(f.name));if(manifestFiles.length!==1||manifestFiles[0].size>65536)throw Error('Choose exactly one small JSON manifest.')
   const manifest=cabinetPackManifest(JSON.parse(await manifestFiles[0].text())),assets=Object.create(null),expected=[...manifest.sprites,...manifest.voiceClips]
   let total=0
   for(let row of expected){
    let matches=files.filter(f=>f.name===row.file)
    if(matches.length!==1)throw Error('Missing or duplicate selected file: '+row.file)
    const f=matches[0],sprite=manifest.sprites.includes(row)
    if(f.size<1||f.size>(sprite?2:5)*1024*1024)throw Error('Size limit exceeded: '+row.file)
    if(sprite){
     let bitmap=await createImageBitmap(f);let tooLarge=bitmap.width>2048||bitmap.height>2048;bitmap.close();if(tooLarge)throw Error('Image exceeds 2048 pixels.')
    }else if(!f.type.startsWith('audio/')&&f.type!==''&&f.type!=='application/octet-stream')throw Error('Voice clip is not an audio file.')
    total+=f.size;if(total>20*1024*1024)throw Error('Pack exceeds 20 MiB.')
    assets[row.file]=f
   }
   let tx=cabinetArtDb.transaction('packs','readwrite'),pack={manifest,assets}
   tx.objectStore('packs').put(pack,p.id);tx.oncomplete=()=>{status.textContent='Pack saved locally.';showPack(pack)}
   tx.onabort=tx.onerror=()=>status.textContent='Could not save pack. Check local storage.'
  }catch(e){status.textContent=e.message||'Local pack import failed.'}
 }
 btn('Refresh saved pack',load)
 btn('Remove imported pack',()=>{
  if(!cabinetArtDb)return
  if(!confirm('Remove this cabinet’s local copy of the asset pack? Original files and already assigned resident portraits/voice clips are not changed.'))return
  let tx=cabinetArtDb.transaction('packs','readwrite');tx.objectStore('packs').delete(p.id)
  tx.oncomplete=()=>{cabinetResetMedia();status.textContent='Pack removed from Nightshift only.';showPack(null)}
  tx.onabort=tx.onerror=()=>{status.textContent='Could not remove the local pack.'}
 })
 btn('Back to cabinet',()=>game(p.id,p.title));load()
}

// Explicit copy to the existing hub's private clips store. Keep the cabinet pack intact.
function cabinetAssignmentTargets(sprite){
 if(sprite)return Array.isArray(cast)?cast.map(name=>({value:name,label:name})):[]
 let targets=[]
 if(typeof scripts!=='undefined'&&scripts)for(const [key,rows] of Object.entries(scripts))if(Array.isArray(rows))rows.forEach((line,i)=>{
  if(typeof line==='string'&&cast[+line[0]])targets.push({value:key+'-'+i,label:key+'-'+i+' · '+cast[+line[0]]})
 })
 return targets
}
function cabinetVoiceDuration(blob){
 return new Promise((resolve,reject)=>{
  let url=URL.createObjectURL(blob),a=new Audio(),done=false
  let timer=setTimeout(()=>finish(null),4000)
  function finish(duration){
   if(done)return;done=true;clearTimeout(timer);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');URL.revokeObjectURL(url)
   if(typeof duration==='number'&&Number.isFinite(duration)&&duration>0)resolve(duration)
   else reject(Error('This voice clip could not be decoded. Use a supported local recording.'))
  }
  a.preload='metadata';a.onloadedmetadata=()=>finish(a.duration);a.onerror=()=>finish(null);a.src=url
 })
}
function cabinetAssign(p,row,blob,sprite,returnPanel=()=>cabinetPack(p)){
 cabinetPanel(sprite?'Assign resident portrait':'Assign exact dialogue line','assign',p.id)
 add('p',row.id+' · '+row.file)
 add('p',sprite?'Choose the resident whose portrait should use this local sprite.':'Choose the exact hub line ID. It will use this local clip on its next replay or live slot.')
 add('p','Assign only artwork or recordings you are authorised to use. This copies the selected asset locally; your game document is not changed.')
 const targets=cabinetAssignmentTargets(sprite),target=cabinetSelect(sprite?'Resident portrait':'Dialogue line ID',[{value:'',label:sprite?'Choose a resident…':'Choose a line…'},...targets],'')
 const status=add('p','');status.setAttribute('role','status')
 const actions=add('div','')
 const commit=add('button',sprite?'Use selected portrait':'Use selected voice clip',actions);commit.className='go'
 function onPanel(){return dlg.open&&cabinetMode==='assign'&&cabinetId===p.id&&body.dataset.cabinetPanel==='assign'&&document.contains(actions)}
 function valid(id){return cabinetAssignmentTargets(sprite).some(t=>t.value===id)}
 function setStatus(msg){if(onPanel())status.textContent=msg}
 function save(id,replace){
  // Transaction check prevents a concurrent assignment from silently overwriting a clip.
  if(!onPanel())return
  if(typeof db==='undefined'||!db){setStatus('Hub asset store is unavailable. Try again after opening the Sound booth.');return}
  if(!valid(id)){setStatus('Choose a current resident or dialogue line.');return}
  let tx,store,exists=false,needsConfirm=false,wrote=false
  try{tx=db.transaction('clips','readwrite');store=tx.objectStore('clips')}
  catch(e){setStatus('Hub asset store could not be opened.');return}
  let q=store.get(id)
  q.onsuccess=()=>{
   if(!onPanel()||!valid(id)){tx.abort();return}
   exists=q.result!==undefined
   if(exists&&!replace){needsConfirm=true;return}
   store.put(blob,id);wrote=true
  }
  tx.oncomplete=()=>{
   if(wrote&&sprite&&typeof loadArt==='function')loadArt()
   if(!onPanel())return
   if(needsConfirm){
    actions.replaceChildren()
    setStatus('An asset already exists for '+id+'. Keep it or explicitly replace it?')
    const keep=add('button','Keep existing asset',actions);keep.onclick=()=>cabinetAssign(p,row,blob,sprite,returnPanel)
    const overwrite=add('button','Replace existing asset for '+id,actions);overwrite.onclick=()=>{overwrite.disabled=true;save(id,true)}
   }else if(wrote){
    setStatus((sprite?'Resident portrait assigned to ':'Voice clip assigned to ')+id+'. '+(sprite?'The hub has been updated.':'The next replay or live slot will use it.'))
    actions.replaceChildren();const done=add('button','Done',actions);done.className='go';done.onclick=returnPanel
   }
  }
  tx.onabort=tx.onerror=()=>setStatus('Could not save this assignment. The existing hub asset has not been deliberately replaced.')
 }
 commit.onclick=async()=>{
  const id=target.value
  if(!valid(id)){setStatus('Select a current '+(sprite?'resident':'line ID')+' first.');return}
  commit.disabled=true;target.disabled=true;setStatus('Checking local asset…')
  try{
   if(!(blob instanceof Blob)||blob.size<1||blob.size>(sprite?2000000:5*1024*1024))throw Error('Asset is outside the hub size limit.')
   if(sprite){
    if(!/\.(png|webp|jpe?g)$/i.test(row.file))throw Error('Unsupported portrait file type.')
    let bitmap=await createImageBitmap(blob),ok=bitmap.width===bitmap.height&&bitmap.width<=2048;bitmap.close()
    if(!ok)throw Error('Choose a square portrait no larger than 2048 pixels.')
   }else{
    if(!/\.(ogg|wav|mp3|m4a)$/i.test(row.file)||(!blob.type.startsWith('audio/')&&blob.type!==''&&blob.type!=='application/octet-stream'))throw Error('Unsupported voice clip file type.')
    const duration=await cabinetVoiceDuration(blob),key=id.slice(0,id.lastIndexOf('-'))
    const max=typeof rooms!=='undefined'&&rooms[1]?.includes(key)?5.5:typeof rooms!=='undefined'&&rooms[0]?.includes(key)?8:30
    if(duration>max+.05)throw Error('This line accepts a clip up to '+max+' seconds.')
   }
   if(onPanel())save(id,false)
  }catch(e){setStatus(e.message||'Could not validate asset.');if(onPanel()){commit.disabled=false;target.disabled=false}}
 }
 btn(row.file==='selected-chr-region.png'?'Back to cabinet':'Back to asset pack',returnPanel)
}
if(typeof window!=='undefined')window.stationResult=stationResult
