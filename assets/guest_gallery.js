'use strict'
// Flat 07's local gallery reads only explicit guest assignments from IndexedDB.
// It never inspects cartridges or publishes pixels. Current exact-link verification
// is delegated to guestSpriteRecordMatches / verifiedSpritePixels.
const GUEST_GALLERY_PREFIX='guest-portrait-v1:'
const GUEST_GALLERY_DISPLAY='nightshift-flat07-portrait-display-v1'
const GUEST_GALLERY_LIMIT=2048,GUEST_GALLERY_PAGE=12
let guestGalleryView='all',guestGalleryPage=0
function guestGalleryEl(tag,css,text,root=body){
 const el=document.createElement(tag);if(css)el.className=css
 if(typeof text==='string')el.textContent=text
 if(root)root.append(el);return el
}
function guestGalleryButton(root,name,fn,css=''){
 const e=guestGalleryEl('button',css,name,root);e.type='button';e.onclick=fn;return e
}
function guestGalleryBounded(key,r){
 // Do not expose or delete other clip keys, future unknown versions or malformed
 // records. Valid-looking metadata alone does not authorize drawing its pixels.
 if(typeof key!=='string'||!key.startsWith(GUEST_GALLERY_PREFIX)||key.length>2048||!r||r.v!==1)return false
 if(typeof r.id!=='string'||!r.id||r.id.length>256||typeof r.speaker!=='string'||!r.speaker||r.speaker.length>100)return false
 if(typeof r.revision!=='string'||!r.revision||r.revision.length>20||verifiedSpriteRevision({grantRevision:r.revision})!==r.revision)return false
 if(typeof r.file!=='string'||!r.file||r.file.length>512||typeof r.label!=='string'||!r.label||r.label.length>150)return false
 if(typeof r.pixels!=='string'||!r.pixels||r.pixels.length>65536||!Number.isInteger(r.width)||!Number.isInteger(r.height)||r.width<1||r.height<1||r.width>128||r.height>128)return false
 if(r.palette!==undefined&&(typeof r.palette!=='string'||r.palette.length>120)||r.rgb!==undefined&&(typeof r.rgb!=='string'||r.rgb.length>4096))return false
 try{return guestSpriteKey(r.id,r.speaker)===key}catch{return false}
}
function guestGalleryReference(key,r){return {key,id:r.id,speaker:r.speaker,revision:r.revision,file:r.file}}
function guestGallerySame(a,b){
 return !!a&&!!b&&['v','id','revision','file','speaker','label','palette','rgb','pixels','width','height'].every(k=>a[k]===b[k])
}
function guestGalleryReferenceMatches(ref,key,r){
 return !!ref&&!!r&&ref.key===key&&ref.id===r.id&&ref.speaker===r.speaker&&ref.revision===r.revision&&ref.file===r.file
}
function guestGalleryReadDisplay(){
 try{
  const raw=localStorage.getItem(GUEST_GALLERY_DISPLAY);if(!raw||raw.length>4096)return null
  const v=JSON.parse(raw)
  if(!v||typeof v.key!=='string'||typeof v.id!=='string'||typeof v.speaker!=='string'||typeof v.file!=='string'||typeof v.revision!=='string'||v.key!==guestSpriteKey(v.id,v.speaker))return null
  if(!v.key.startsWith(GUEST_GALLERY_PREFIX)||v.key.length>2048||v.id.length>256||v.speaker.length>100||v.file.length>512||verifiedSpriteRevision({grantRevision:v.revision})!==v.revision)return null
  return v
 }catch{return null}
}
function guestGalleryWriteDisplay(ref){
 try{if(ref)localStorage.setItem(GUEST_GALLERY_DISPLAY,JSON.stringify(ref));else localStorage.removeItem(GUEST_GALLERY_DISPLAY);return true}catch{return false}
}
function guestGalleryState(key,record){
 if(!guestGalleryBounded(key,record))return {code:'invalid',label:'Unrecognized assignment',p:null,display:false}
 const p=profileFor(record.id)
 if(!p)return {code:'missing',label:'Source no longer linked',p:null,display:false}
 if(p.readable!==true)return {code:'revoked',label:p.readable===false?'Source access missing':'Source access not confirmed',p,display:false}
 if(!guestSpriteRecordMatches(p,record.speaker,record))return {code:'changed',label:'Source or revision no longer matches',p,display:false}
 const active=typeof powerActive==='function'&&powerActive(record.id)
 return {code:active?'active':'parked',label:active?'Verified · active socket':'Verified · parked in Game vault',p,display:true}
}
function guestGalleryScan(done){
 if(typeof db==='undefined'||!db){done({error:'Local portrait storage is unavailable. Retry after the app has loaded.'});return}
 try{
  const tx=db.transaction('clips','readonly'),store=tx.objectStore('clips')
  const range=IDBKeyRange.bound(GUEST_GALLERY_PREFIX,GUEST_GALLERY_PREFIX+'\uffff')
  const request=store.openCursor(range)
  const records=[];let scanned=0,invalid=0,limited=false,settled=false
  const finish=result=>{if(!settled){settled=true;done(result)}}
  request.onsuccess=()=>{
   const c=request.result
   if(!c)return
   if(scanned>=GUEST_GALLERY_LIMIT){limited=true;return}
   scanned++
   if(guestGalleryBounded(c.key,c.value))records.push({key:c.key,record:c.value})
   else invalid++
   c.continue()
  }
  tx.oncomplete=()=>finish({records,invalid,limited})
  tx.onerror=tx.onabort=()=>finish({error:'Could not read local portrait assignments.'})
 }catch{done({error:'Could not read local portrait assignments.'})}
}
function guestGalleryRead(key,done){
 if(typeof key!=='string'||!key.startsWith(GUEST_GALLERY_PREFIX)||typeof db==='undefined'||!db){done(null);return}
 try{
  const req=db.transaction('clips','readonly').objectStore('clips').get(key)
  req.onsuccess=()=>done(guestGalleryBounded(key,req.result)?req.result:null)
  req.onerror=()=>done(null)
 }catch{done(null)}
}
function guestGalleryCanvas(host,key,record){
 // Always resolve the current source before drawing. No placeholder sprite,
 // guessed palette, downloaded art, or enlarged source resolution.
 const state=guestGalleryState(key,record)
 if(!state.display||document.hidden)return false
 try{
  const pixels=verifiedSpritePixels(record),canvas=guestGalleryEl('canvas','guest-gallery-pixels',null,null)
  canvas.width=record.width;canvas.height=record.height
  canvas.setAttribute('aria-label',record.speaker+' verified local portrait · '+record.width+' by '+record.height)
  const ctx=canvas.getContext('2d'),frame=ctx.createImageData(record.width,record.height)
  frame.data.set(pixels);ctx.putImageData(frame,0,0);host.append(canvas)
  return true
 }catch{return false}
}
function guestGalleryLive(host,stamp){return !!host?.isConnected&&dlg.open&&stamp===token}
function guestGalleryVerifyEntry(entry,host,stamp,done){
 guestGalleryRead(entry.key,record=>{
  if(!guestGalleryLive(host,stamp))return
  refresh()
  if(!record||!guestGallerySame(record,entry.record)){done(null,null,'That assignment changed. Refresh the gallery before choosing it again.');return}
  done(record,guestGalleryState(entry.key,record),null)
 })
}
function guestGalleryStatus(root,message){
 const box=guestGalleryEl('p','guest-gallery-status',message,root);box.setAttribute('role','status');return box
}
function guestGalleryCard(root,entry,stamp){
 const state=guestGalleryState(entry.key,entry.record),r=entry.record
 const card=guestGalleryEl('article','guest-gallery-card gallery-'+state.code,null,root)
 card.dataset.galleryStatus=state.code;card.dataset.galleryId=r.id
 const badge=guestGalleryEl('div','guest-gallery-badge',state.label,card)
 const frame=guestGalleryEl('div','guest-gallery-frame',null,card)
 if(!guestGalleryCanvas(frame,entry.key,r))guestGalleryEl('span','guest-gallery-empty-frame','Pixels hidden',frame)
 guestGalleryEl('h3','guest-gallery-speaker',r.speaker,card)
 // The stored source name is still only a stored label for unavailable records.
 guestGalleryEl('p','guest-gallery-source',state.display?r.label:'Saved source: '+r.file,card)
 guestGalleryEl('p','guest-gallery-revision','Linked revision '+r.revision+(state.display?' · '+r.width+' × '+r.height+' source pixels':''),card)
 const ref=guestGalleryReadDisplay()
 if(guestGalleryReferenceMatches(ref,entry.key,r))guestGalleryEl('p','guest-gallery-on-shelf',state.display?'Selected for the collection shelf':'Shelf selection unavailable until source matches',card)
 const actions=guestGalleryEl('div','guest-gallery-actions',null,card)
 guestGalleryButton(actions,state.display?'Preview portrait':'Review assignment',()=>guestGalleryDetail(entry,stamp))
 if(state.p)guestGalleryButton(actions,'Open cabinet',()=>guestGalleryVerifyEntry(entry,card,stamp,(record,live,error)=>{
  if(error){guestGallery(guestGalleryView,error);return}
  if(!live?.p){guestGallery(guestGalleryView,'That source link is no longer available.');return}
  game(record.id,live.p.title)
 }))
 return card
}
function guestGallery(view=guestGalleryView,message=''){
 guestGalleryView=['all','ready','unavailable'].includes(view)?view:'all'
 panel('Flat 07 · Guest Gallery')
 const root=guestGalleryEl('div','guest-gallery',null,body);root.dataset.guestGallery='list'
 const stamp=token
 guestGalleryEl('p','guest-gallery-intro','Your saved local portraits · exact linked revisions only.',root)
 const statusRow=guestGalleryEl('div','guest-gallery-status-row',null,root)
 const status=guestGalleryStatus(statusRow,message||'Checking local assignments…')
 guestGalleryButton(statusRow,'Refresh gallery',()=>guestGallery(guestGalleryView))
 const content=guestGalleryEl('div','guest-gallery-content',null,root)
 const about=guestGalleryEl('details','guest-gallery-about',null,root)
 guestGalleryEl('summary','','About local portraits',about)
 guestGalleryEl('p','guest-gallery-source','Your explicitly assigned local guest portraits. Matching readable revisions only; parked portraits remain viewable here but do not appear in meetings. Source pixels are enlarged with nearest-neighbour rendering and the stored palette is unchanged.',about)
 const top=guestGalleryEl('div','guest-gallery-actions',null,root)
 guestGalleryButton(top,'Game vault',()=>library('all'))
 guestGalleryButton(top,'Collection shelf',collectionShelf)
 guestGalleryScan(result=>{
  if(!guestGalleryLive(root,stamp))return
  if(result.error){status.textContent=result.error;return}
  refresh()
  const entries=result.records.map(e=>({...e,state:guestGalleryState(e.key,e.record)})).sort((a,b)=>a.record.speaker.localeCompare(b.record.speaker)||a.record.file.localeCompare(b.record.file)||a.key.localeCompare(b.key))
  const ready=entries.filter(e=>e.state.display),unavailable=entries.filter(e=>!e.state.display)
  const counts={all:entries.length,ready:ready.length,unavailable:unavailable.length}
  status.textContent=(message?message+' · ':'')+(entries.length?entries.length+' local assignment'+(entries.length===1?'':'s'):'No local guest portraits saved yet.')+(result.invalid?' · '+result.invalid+' unrecognized record(s) left untouched':'')+(result.limited?' · First '+GUEST_GALLERY_LIMIT+' records checked':'')
  const filters=guestGalleryEl('div','guest-gallery-tabs',null,content);filters.setAttribute('role','group');filters.setAttribute('aria-label','Gallery view')
  const modes=[['all','All portraits'],['ready','Ready to view'],['unavailable','Unavailable']]
  const buttons=new Map()
  for(const [id,label] of modes){
   const b=guestGalleryButton(filters,'',()=>{guestGalleryView=id;guestGalleryPage=0;display()})
   b.setAttribute('aria-label',label);guestGalleryEl('span','',id==='unavailable'?'Needs source':label,b)
   const count=guestGalleryEl('strong','',String(counts[id]),b);count.id='guest-gallery-count-'+id;b.setAttribute('aria-describedby',count.id)
   buttons.set(id,b)
  }
  const pager=guestGalleryEl('div','guest-gallery-pager',null,content)
  const label=guestGalleryEl('p','',null,pager);label.setAttribute('role','status')
  const prev=guestGalleryButton(pager,'Previous gallery page',()=>{guestGalleryPage--;display()})
  const next=guestGalleryButton(pager,'Next gallery page',()=>{guestGalleryPage++;display()})
  const list=guestGalleryEl('div','guest-gallery-grid',null,content)
  function display(){
   const filtered=guestGalleryView==='ready'?ready:guestGalleryView==='unavailable'?unavailable:entries
   const pages=Math.max(1,Math.ceil(filtered.length/GUEST_GALLERY_PAGE));guestGalleryPage=Math.max(0,Math.min(guestGalleryPage,pages-1))
   for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===guestGalleryView))
   label.textContent='Page '+(guestGalleryPage+1)+' of '+pages+' · '+filtered.length+' assignment'+(filtered.length===1?'':'s')
   prev.disabled=guestGalleryPage===0;next.disabled=guestGalleryPage===pages-1;prev.hidden=next.hidden=pages===1
   list.replaceChildren()
   if(!filtered.length){
    const empty=guestGalleryEl('div','guest-gallery-empty',null,list)
    guestGalleryEl('h3','',guestGalleryView==='all'?'Nothing displayed yet':guestGalleryView==='ready'?'No matching readable portraits':'No unavailable assignments',empty)
    guestGalleryEl('p','','Open a supported linked cabinet, verify its exact local sprite, then explicitly select “Use in guest meetings”. Only those saved assignments appear here.',empty)
    return
   }
   for(const e of filtered.slice(guestGalleryPage*GUEST_GALLERY_PAGE,(guestGalleryPage+1)*GUEST_GALLERY_PAGE))guestGalleryCard(list,e,stamp)
  }
  display()
 })
}
function guestGalleryDetail(entry,oldStamp){
 if(oldStamp!==token)return
 panel('Flat 07 · Guest portrait')
 const root=guestGalleryEl('div','guest-gallery',null,body);root.dataset.guestGallery='detail'
 const stamp=token,status=guestGalleryStatus(root,'Checking the saved assignment and current source…')
 const back=guestGalleryButton(root,'Back to guest gallery',()=>guestGallery())
 guestGalleryVerifyEntry(entry,root,stamp,(r,state,error)=>{
  if(error){status.textContent=error;return}
  status.textContent=state.label
  const cover=guestGalleryEl('div','guest-gallery-detail',null,root)
  const frame=guestGalleryEl('div','guest-gallery-frame guest-gallery-detail-frame',null,cover)
  if(!guestGalleryCanvas(frame,entry.key,r))guestGalleryEl('span','guest-gallery-empty-frame','Pixels hidden',frame)
  const text=guestGalleryEl('div','guest-gallery-detail-info',null,cover)
  guestGalleryEl('h3','',r.speaker,text);guestGalleryEl('p','guest-gallery-source',state.display?r.label:'Saved source: '+r.file,text)
  guestGalleryEl('p','guest-gallery-revision','Stored linked revision '+r.revision,text)
  if(state.display)guestGalleryEl('p','','Source pixels: '+r.width+' × '+r.height+' · original stored palette',text)
  else guestGalleryEl('p','','This saved assignment cannot be displayed from the current linked source. Restore the same source, verify again, or remove this local assignment.',text)
  const actions=guestGalleryEl('div','guest-gallery-actions',null,root)
  if(state.display){
   guestGalleryButton(actions,'Display on collection shelf',()=>guestGalleryVerifyEntry(entry,root,stamp,(live,now,err)=>{
    if(err||!now?.display){status.textContent=err||'Source no longer matches. No display selected.';frame.replaceChildren();guestGalleryEl('span','guest-gallery-empty-frame','Pixels hidden',frame);return}
    if(!guestGalleryWriteDisplay(guestGalleryReference(entry.key,live))){status.textContent='Could not save the display selection.';return}
    collectionShelf()
   }),'go')
  }
  if(state.p)guestGalleryButton(actions,'Open source cabinet',()=>guestGalleryVerifyEntry(entry,root,stamp,(live,now,err)=>{
   if(err||!now?.p){status.textContent=err||'Source link is unavailable.';return}
   game(live.id,now.p.title)
  }))
  guestGalleryButton(actions,'Remove saved assignment',()=>guestGalleryConfirmRemove(entry,stamp),'guest-gallery-danger')
  root.append(back)
 })
}
function guestGalleryConfirmRemove(entry,oldStamp){
 if(oldStamp!==token)return
 panel('Remove guest portrait?')
 const root=guestGalleryEl('div','guest-gallery',null,body);root.dataset.guestGallery='confirm'
 const stamp=token,r=entry.record
 guestGalleryEl('p','',r.speaker+' · saved source '+r.file+' · linked revision '+r.revision,root)
 guestGalleryEl('p','','Removes only this local guest portrait assignment. Your ROM, document link, emulator saves, resident portraits and imported audio are not changed.',root)
 const status=guestGalleryStatus(root,'Confirm to remove this exact saved record.')
 const actions=guestGalleryEl('div','guest-gallery-actions',null,root)
 guestGalleryButton(actions,'Keep assignment',()=>guestGalleryDetail(entry,stamp),'go')
 const remove=guestGalleryButton(actions,'Remove this assignment',()=>{
  if(!guestGalleryLive(root,stamp))return
  if(!db){status.textContent='Local storage unavailable.';return}
  remove.disabled=true
  try{
   const tx=db.transaction('clips','readwrite'),store=tx.objectStore('clips'),req=store.get(entry.key)
   let removed=false
   req.onsuccess=()=>{
    if(!guestGalleryLive(root,stamp)||!guestGalleryBounded(entry.key,req.result)||!guestGallerySame(req.result,r))return
    store.delete(entry.key);removed=true
   }
   tx.oncomplete=()=>{
    if(removed&&typeof guestWorldInvalidate==='function')guestWorldInvalidate(r.id)
    if(removed&&guestGalleryReferenceMatches(guestGalleryReadDisplay(),entry.key,r))guestGalleryWriteDisplay(null)
    if(!guestGalleryLive(root,stamp))return
    if(!removed){status.textContent='Assignment changed or is no longer present. Nothing was removed.';return}
    guestGallery(guestGalleryView,'Local guest portrait assignment removed.')
   }
   tx.onerror=tx.onabort=()=>{if(guestGalleryLive(root,stamp)){remove.disabled=false;status.textContent='Could not remove the local assignment.'}}
  }catch{remove.disabled=false;status.textContent='Could not remove the local assignment.'}
 },'guest-gallery-danger')
}
function guestGalleryRenderShelf(host){
 if(!host?.isConnected)return
 host.replaceChildren()
 const stamp=token,ref=guestGalleryReadDisplay()
 guestGalleryEl('h3','','Guest portraits on display',host)
 const actions=guestGalleryEl('div','guest-gallery-actions',null,host)
 guestGalleryButton(actions,'Open Guest Gallery',()=>guestGallery('all'),'go')
 if(!ref){guestGalleryEl('p','guest-gallery-source','No local guest portrait selected for the shelf.',host);return}
 guestGalleryButton(actions,'Clear portrait display',()=>{if(guestGalleryWriteDisplay(null))guestGalleryRenderShelf(host);else guestGalleryStatus(host,'Could not clear the display selection.')})
 const detail=guestGalleryEl('div','guest-gallery-shelf-frame',null,host)
 guestGalleryStatus(detail,'Checking the current source…')
 guestGalleryRead(ref.key,r=>{
  if(!guestGalleryLive(host,stamp)||!detail.isConnected)return
  refresh()
  detail.replaceChildren()
  if(!guestGalleryReferenceMatches(ref,ref.key,r)){
   guestGalleryStatus(detail,'Selected assignment is unavailable or changed. No pixels displayed.');return
  }
  const state=guestGalleryState(ref.key,r)
  if(!state.display||!guestGalleryCanvas(detail,ref.key,r)){
   guestGalleryStatus(detail,state.label+' · no pixels displayed.');return
  }
  guestGalleryEl('p','guest-gallery-on-shelf',r.speaker+' · '+state.label,detail)
 })
}
function appendGuestGalleryShelf(){
 if(typeof HTMLElement==='undefined'||!(body instanceof HTMLElement))return
 const host=guestGalleryEl('div','guest-gallery guest-gallery-shelf',null,body);host.dataset.guestGalleryShelf='1'
 guestGalleryRenderShelf(host)
}
function appendGuestGalleryJournal(){
 if(typeof area!=='undefined'&&area===6)btn('Guest Gallery',()=>guestGallery('all'))
}
function guestGalleryRefreshVisible(){
 // Called on resume/visibility change. Never retain stale art when foregrounded.
 if(typeof HTMLElement==='undefined'||!(body instanceof HTMLElement)||typeof dlg==='undefined'||!dlg.open||document.hidden)return false
 const gallery=body.querySelector('[data-guest-gallery]')
 if(gallery&&gallery.dataset.guestGallery!=='confirm'){
  guestGallery(guestGalleryView,'Current source links checked again.');return true
 }
 const shelf=body.querySelector('[data-guest-gallery-shelf]')
 if(shelf){guestGalleryRenderShelf(shelf);return true}
 return false
}
document.addEventListener?.('visibilitychange',()=>{
 if(document.hidden){
  document.querySelectorAll?.('.guest-gallery-pixels').forEach(c=>c.remove())
 }else guestGalleryRefreshVisible()
})
