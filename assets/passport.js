'use strict'
// Personal arcade notebook and retained Android launch-request history. No launch,
// emulator time, achievement, score, save or game execution is inferred or tracked.
const ArcadePassport=(()=>{
 const KEY='nightshift-arcade-passport-v1',MAX_NOTES=256,MAX_NOTE=400,MAX_JSON=1024*1024
 const validTime=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000
 const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):''
 const states=Object.freeze({sent:'Link sent · game start unconfirmed',chooser:'Android chooser requested · selection unconfirmed',failed:'Launch request failed'})
 const empty=()=>({version:1,next:1,notes:[]})
 function identity(p){
  if(!p||typeof p.id!=='string'||!p.id||p.id.length>256)return null
  const revision=(typeof p.grantRevision==='string'&&p.grantRevision.length>0)||Number.isSafeInteger(p.grantRevision)?p.grantRevision:null
  if(revision===null)return null
  // The exact local document identity, not a title or an inferred game identity.
  const key=JSON.stringify([p.id,p.source||'document',p.file||'',Number.isSafeInteger(p.size)?p.size:null,revision])
  return key.length<=2048?key:null
 }
 function validEntry(row){
  return row&&Number.isSafeInteger(row.id)&&row.id>0&&typeof row.key==='string'&&row.key.length>0&&row.key.length<=2048&&typeof row.title==='string'&&row.title.length>0&&row.title.length<=120&&validTime(row.at)&&validTime(row.updated)&&Number.isInteger(row.rating)&&row.rating>=0&&row.rating<=5&&typeof row.note==='string'&&row.note.length<=MAX_NOTE&&(row.rating>0||row.note.trim().length>0)
 }
 function decode(raw){
  if(raw===null||raw===undefined)return empty()
  if(typeof raw!=='string'||raw.length>MAX_JSON)throw Error('Notebook data is too large.')
  const v=JSON.parse(raw)
  if(!v||v.version!==1||!Number.isSafeInteger(v.next)||v.next<1||!Array.isArray(v.notes)||v.notes.length>MAX_NOTES)throw Error('Notebook format is invalid.')
  const ids=new Set()
  for(const row of v.notes){if(!validEntry(row)||row.id>=v.next||ids.has(row.id))throw Error('Notebook entry is invalid.');ids.add(row.id)}
  return {version:1,next:v.next,notes:v.notes.map(({id,key,title,at,updated,rating,note})=>({id,key,title,at,updated,rating,note}))}
 }
 function draft(rating,note){
  if(!Number.isInteger(rating)||rating<0||rating>5||typeof note!=='string'||note.length>MAX_NOTE)return {error:'Choose a rating from 1 to 5, or write a note of up to '+MAX_NOTE+' characters.'}
  note=note.trim()
  if(!rating&&!note)return {error:'Add a rating or a few words first.'}
  return {rating,note}
 }
 function read(storage){
  try{return {state:decode(storage.getItem(KEY))}}catch(e){return {error:'Unable to read the local notebook. Existing data has not been changed.'}}
 }
 function write(storage,state){
  try{
   const raw=JSON.stringify(state);decode(raw);storage.setItem(KEY,raw)
   return {state}
  }catch(e){return {error:'Unable to save the local notebook. Nothing was removed or replaced.'}}
 }
 function addNote(storage,p,rating,note,now=Date.now()){
  const d=draft(rating,note);if(d.error)return d
  const key=identity(p),title=text(p?.title,120)
  if(!key||!title||!validTime(now))return {error:'This cabinet or date is unavailable.'}
  const r=read(storage);if(r.error)return r
  if(r.state.notes.length>=MAX_NOTES||r.state.next>=Number.MAX_SAFE_INTEGER)return {error:'Notebook is full. Remove a personal entry before adding another.'}
  const row={id:r.state.next,key,title,at:now,updated:now,...d}
  return write(storage,{version:1,next:r.state.next+1,notes:[row,...r.state.notes]})
 }
 function editNote(storage,id,rating,note,now=Date.now()){
  const d=draft(rating,note);if(d.error)return d
  if(!validTime(now))return {error:'Date is unavailable.'}
  const r=read(storage);if(r.error)return r
  if(!r.state.notes.some(q=>q.id===id))return {error:'This entry no longer exists.'}
  return write(storage,{...r.state,notes:r.state.notes.map(q=>q.id===id?{...q,...d,updated:now}:q)})
 }
 function removeNote(storage,id){
  const r=read(storage);if(r.error)return r
  if(!r.state.notes.some(q=>q.id===id))return {error:'This entry no longer exists.'}
  return write(storage,{...r.state,notes:r.state.notes.filter(q=>q.id!==id)})
 }
 // Recovery only after explicit user confirmation; does not touch ROMs, settings,
 // imported media or Android's retained handoff records.
 function reset(storage){try{storage.removeItem(KEY);return {state:empty()}}catch(e){return {error:'Unable to erase the local notebook.'}}}
 function newest(rows){return [...rows].sort((a,b)=>b.at-a.at||b.id-a.id)}
 function notesFor(state,p){const key=identity(p);return key?newest(state.notes.filter(q=>q.key===key)):[]}
 function stamps(state){return new Set(state.notes.map(q=>q.key)).size}
 function requests(profiles){
  // Native profiles retain at most 12 handoff outcomes each. Do not duplicate
  // records, invent sessions, convert outcomes to playtime or store them again.
  const rows=[],seen=new Set()
  for(const p of Array.isArray(profiles)?profiles:[]){
   if(!p||typeof p.id!=='string'||seen.has(p.id))continue
   seen.add(p.id)
   if(!Array.isArray(p.history))continue
   for(const [ordinal,h] of p.history.slice(0,12).entries()){
    if(!h||!validTime(h.at)||!Object.prototype.hasOwnProperty.call(states,h.state))continue
    rows.push({cabinetId:p.id,title:text(p.title,120)||'Linked cabinet',at:h.at,state:h.state,label:states[h.state],ordinal})
   }
  }
  return rows.sort((a,b)=>b.at-a.at||a.cabinetId.localeCompare(b.cabinetId)||a.ordinal-b.ordinal)
 }
 return Object.freeze({KEY,MAX_NOTES,MAX_NOTE,empty,identity,decode,draft,read,addNote,editNote,removeNote,reset,newest,notesFor,stamps,requests})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=ArcadePassport

// WebView presentation. Manual notes are opt-in; no auto-session counter or
// activity observer. Snapshot identity guards stale forms after a relink.
function passportStorage(){try{return window.localStorage}catch(e){return null}}
function passportRead(){return ArcadePassport.read(passportStorage())}
function passportButton(label,fn,root=body){const b=add('button',label,root);b.onclick=fn;return b}
function passportCard(root=body){const e=add('div','',root);e.className='passport-card';return e}
function passportDate(at){if(typeof StationUKClock!=='undefined')return StationUKClock.formatDateTime(at);const d=new Date(at);try{return d.toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}catch(e){return d.toLocaleString()}}
function passportMetric(root,count,label){const box=add('div','',root);add('strong',String(count),box);add('small',label,box)}
function passportStatus(message,root=body){const p=add('p',message,root);p.setAttribute('role','status');p.className='passport-status';return p}
function passportSummary(state,rows){
 const grid=add('div','');grid.className='passport-metrics'
 const total=ArcadePassport.stamps(state)
 passportMetric(grid,total,total===1?'PERSONAL STAMP':'PERSONAL STAMPS');passportMetric(grid,state.notes.length,state.notes.length===1?'PRIVATE ENTRY':'PRIVATE ENTRIES');passportMetric(grid,rows.length,rows.length===1?'RETAINED REQUEST':'RETAINED REQUESTS')
 add('p','A stamp means a personal entry for one document version, not a game trophy or achievement.')
}
function passportRecover(message,backTo){
 passportStatus(message)
 add('p','You can still read Android launch requests. Only erase the notebook if you want to remove its local personal entries.')
 passportButton('Erase notebook…',()=>{panel('Erase arcade notebook?');add('p','This removes all your private passport notes and ratings on this device. Linked games, emulator saves, station keepsakes and Android request histories are unchanged.');passportButton('Keep notebook',backTo);passportButton('Erase all notebook entries',()=>{const r=ArcadePassport.reset(passportStorage());if(r.error)passportStatus(r.error);else backTo()})})
}
function arcadePassport(tab='notes',notice=''){
 refresh();const data=passportRead(),requests=ArcadePassport.requests(cabinetProfiles)
 panel('Arcade passport')
 add('small','PERSONAL JOURNAL / OFFLINE')
 if(data.state)passportSummary(data.state,requests)
 if(notice)passportStatus(notice)
 const tabs=add('div','');tabs.className='passport-tabs'
 const book=passportButton('Personal notebook',()=>arcadePassport('notes'),tabs);book.setAttribute('aria-pressed',String(tab==='notes'))
 const log=passportButton('Launch requests',()=>arcadePassport('requests'),tabs);log.setAttribute('aria-pressed',String(tab==='requests'))
 if(tab==='requests'){
  passportRequestList(requests)
 }else if(data.error){
  passportRecover(data.error,()=>arcadePassport('notes'))
 }else{
  add('p','Only entries you choose to save appear here. No emulator activity or play time is monitored.')
  if(!data.state.notes.length){const card=passportCard();add('h3','Your passport is blank',card);add('p','Open a linked cabinet and choose Arcade passport to add a personal rating or note.',card);passportButton('Open games',()=>library('all'),card).className='go'}
  else passportNotebookList(ArcadePassport.newest(data.state.notes),()=>arcadePassport('notes'),null)
 }
 passportButton('Game vault',()=>library('all'))
 passportButton('Night book',journal)
}
function passportRequestList(rows,root=body){
 add('p','These are Android launch requests only. A sent link or chooser does not confirm emulator execution, game progress, time played or achievements. Records may include earlier revisions of a cabinet.',root)
 const bad=rows.filter(q=>q.state==='failed').length
 add('p',rows.length+' retained requests · '+bad+' failed · at most the 12 latest per linked cabinet.',root)
 if(!rows.length){const card=passportCard(root);add('p','No retained Android handoff records.',card);return}
 passportPager(rows,root,(q,list)=>{
  const card=passportCard(list);add('strong',q.title,card);add('small',passportDate(q.at),card)
  const status=add('p',q.label,card);status.className=q.state==='failed'?'passport-failed':'passport-unconfirmed'
 })
}
function passportPager(rows,root,render){
 const list=add('div','',root),pager=add('div','',root);pager.className='passport-pagination'
 const size=8,pages=Math.max(1,Math.ceil(rows.length/size));let current=0
 const redraw=()=>{
  list.replaceChildren();pager.replaceChildren()
  for(const q of rows.slice(current*size,current*size+size))render(q,list)
  if(pages>1){const back=passportButton('Previous page',()=>{current--;redraw()},pager),forward=passportButton('Next page',()=>{current++;redraw()},pager);back.disabled=current===0;forward.disabled=current===pages-1;add('small','Page '+(current+1)+' / '+pages,pager)}
 }
 redraw()
}
function passportNotebookList(rows,returnTo,currentProfile){
 const linked=new Map(cabinetProfiles.map(p=>[ArcadePassport.identity(p),p]))
 passportPager(rows,body,(q,list)=>{
  const p=linked.get(q.key),card=passportCard(list),title=add('strong',p?.title||q.title,card)
  title.className='passport-note-title'
  add('small',passportDate(q.at)+(p?' · PERSONAL ENTRY':' · ARCHIVED LINK VERSION'),card)
  if(q.rating){const r=add('p',q.rating+' / 5 personal rating',card);r.className='passport-rating'}
  if(q.note){const note=add('p',q.note,card);note.className='passport-note-text'}
  if(q.updated!==q.at)add('small','Edited '+passportDate(q.updated),card)
  passportButton('Edit entry',()=>passportEditor(null,q,returnTo),card)
  passportButton('Remove entry…',()=>passportDelete(q,returnTo),card)
  if(!currentProfile&&p)passportButton('Cabinet passport',()=>passportProfile(p.id),card)
 })
}
function appendPassportProfile(p){
 const r=passportRead(),entries=r.state?ArcadePassport.notesFor(r.state,p):[]
 add('small','PERSONAL ARCADE PASSPORT')
 if(entries.length)add('p',entries.length+' personal '+(entries.length===1?'entry':'entries')+' · '+(entries[0].rating?'latest rating '+entries[0].rating+'/5':'private notebook'))
 else add('p','Keep your own ratings and notes. No emulator progress is guessed.')
 passportButton('Arcade passport',()=>passportProfile(p.id))
}
function appendPassportKeepsake(){
 const r=passportRead()
 if(r.state){const stamps=ArcadePassport.stamps(r.state),entries=r.state.notes.length;add('p',stamps+' personal passport stamp'+(stamps===1?'':'s')+' · '+entries+' notebook '+(entries===1?'entry':'entries')+'. Personal records, not emulator achievements.')}
 passportButton('Arcade passport',()=>arcadePassport('notes'))
}
function passportProfile(id,notice=''){
 refresh();const p=profileFor(id)
 if(!p){return arcadePassport('notes','Cabinet link is no longer available. Personal entries remain in the notebook.')}
 const data=passportRead(),entries=data.state?ArcadePassport.notesFor(data.state,p):[],history=ArcadePassport.requests([p])
 panel('Cabinet passport')
 add('h3',p.title);add('small','LOCAL DOCUMENT / PRIVATE NOTEBOOK')
 if(notice)passportStatus(notice)
 const grid=add('div','');grid.className='passport-metrics'
 passportMetric(grid,entries.length?1:0,'PERSONAL STAMP');passportMetric(grid,entries.length,entries.length===1?'ENTRY':'ENTRIES');passportMetric(grid,history.length,history.length===1?'LAUNCH REQUEST':'LAUNCH REQUESTS')
 add('p','Log your own opinion or memory. A passport stamp is earned by writing a personal entry, not playing or completing the ROM.')
 if(data.error)passportRecover(data.error,()=>passportProfile(id))
 else{
  if(ArcadePassport.identity(p))passportButton('Add personal entry',()=>passportEditor(p,null,()=>passportProfile(id))).className='go'
  else add('p','A stable local document revision is required to add a personal entry. Reopen or relink the cabinet first.')
  if(entries.length)passportNotebookList(entries,()=>passportProfile(id),p)
  else add('p','No personal entries for this linked document version.')
 }
 if(history.length){const details=add('details','');add('summary','Retained Android launch requests',details);passportRequestList(history,details)}
 passportButton('Back to cabinet',()=>game(id,p.title));passportButton('All passport entries',()=>arcadePassport('notes'))
}
function passportEditor(p,entry,returnTo){
 const key=p?ArcadePassport.identity(p):null
 panel(entry?'Edit private entry':'New private entry')
 add('h3',entry?.title||p.title);add('p','Your words and rating are saved on this device only. No game completion, score or time played is inferred.')
 const form=passportCard()
 const label=add('label','Personal rating (optional)',form);label.htmlFor='passport-rating'
 const rating=add('select','',form);rating.id='passport-rating'
 for(let i=0;i<=5;i++){const o=add('option',i?String(i)+' / 5':'No rating',rating);o.value=String(i)}
 rating.value=String(entry?.rating||0)
 const noteLabel=add('label','Personal note (optional)',form);noteLabel.htmlFor='passport-note'
 const memo=add('textarea','',form);memo.id='passport-note';memo.maxLength=ArcadePassport.MAX_NOTE;memo.rows=4;memo.placeholder='What did you think?';memo.value=entry?.note||'';memo.autocomplete='off'
 const count=add('small',memo.value.length+' / '+ArcadePassport.MAX_NOTE,form);memo.oninput=()=>count.textContent=memo.value.length+' / '+ArcadePassport.MAX_NOTE
 const status=passportStatus('',form);status.hidden=true
 passportButton('Save private entry',()=>{
  let result
  if(entry)result=ArcadePassport.editNote(passportStorage(),entry.id,Number(rating.value),memo.value)
  else{
   refresh();const live=profileFor(p.id)
   result=!key||!live||ArcadePassport.identity(live)!==key?{error:'Cabinet link changed. Reopen it before adding an entry.'}:ArcadePassport.addNote(passportStorage(),live,Number(rating.value),memo.value)
  }
  if(result.error){status.textContent=result.error;status.hidden=false;return}
  returnTo()
 }).className='go'
 passportButton('Cancel',returnTo)
}
function passportDelete(entry,returnTo){
 panel('Remove personal entry?')
 add('p','Remove this rating and note for '+entry.title+'? The linked document, emulator files and Android handoff history will stay unchanged.')
 passportButton('Keep entry',returnTo).className='go'
 passportButton('Remove this entry',()=>{
  const r=ArcadePassport.removeNote(passportStorage(),entry.id)
  if(r.error){passportStatus(r.error);return}
  returnTo()
 })
}
