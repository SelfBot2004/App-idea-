'use strict'
// Presentation-only library view. Linked profiles, grant checks and power preference
// updates remain owned by library.js; no file, emulator or save changes occur here.
function v07VaultEl(tag,css,label,root){
 const el=document.createElement(tag);if(css)el.className=css
 if(typeof label==='string')el.textContent=label
 if(root)root.append(el);return el
}
function v07VaultButton(root,name,handler,css=''){
 const el=v07VaultEl('button',css,name,root);el.type='button';el.onclick=handler;return el
}
function v07VaultSearchKey(value){
 return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
}
function v07VaultModel(){
 const active=new Map(powerRoms),byId=new Map(cabinetProfiles.map(p=>[p.id,p]))
 const rows=roms.map(([id,name],i)=>{
  const p=byId.get(id);if(!p)return null
  const group=exactCurated(p),systems=[...new Set([p.system||'Auto / unknown',p.header?.family].filter(s=>typeof s==='string'&&s))]
  const state=p.readable===false?'missing':active.has(id)?'featured':'parked'
  const actualName=active.get(id)||name
  const title=group&&typeof curatedTitleName==='function'?curatedTitleName(p):''
  const haystack=v07VaultSearchKey([actualName,name,p.title,p.file,...systems,title,group?.name,p.header?.title,p.header?.product,p.header?.region,p.header?.status].filter(Boolean).join(' '))
  const key=typeof p.file==='string'&&p.file&&Number.isSafeInteger(p.size)&&p.size>0?JSON.stringify([p.file.normalize('NFC').toLowerCase(),p.size]):null
  return{id,name:actualName,i,p,group,systems,state,haystack,key,identity:powerIdentity(p)}
 }).filter(Boolean)
 const counts={all:rows.length,featured:0,parked:0,missing:0}
 for(const row of rows)counts[row.state]++
 // Preserve the presentation order of active power sockets, never catalog sort guess.
 const rowsById=new Map(rows.map(r=>[r.id,r]))
 const ordered=powerRoms.map(([id])=>rowsById.get(id)).filter(Boolean)
 return {rows,ordered,counts}
}
function v07Vault(currentView){
 const model=v07VaultModel(),rows=currentView==='featured'?model.ordered:currentView==='all'?model.rows:model.rows.filter(r=>r.state===currentView)
 const root=v07VaultEl('div','v07-vault',null,body)
 const links=v07VaultEl('div','v07-vault-links',null,root)
 if(native){
  if(typeof native.pickFolder==='function')v07VaultButton(links,'＋ Link ROM folder',()=>cabinetAction('pickFolder'),'go')
  v07VaultButton(links,'＋ Link ROM',()=>cabinetAction('pick'))
 }else v07VaultEl('p','v07-vault-note','File linking is available in the Android app.',links)
 if(typeof arcadePassport==='function')v07VaultButton(links,'Arcade passport',()=>arcadePassport('notes'))
 const details=v07VaultEl('details','v07-vault-about',null,root)
 v07VaultEl('summary','','About linked games and filters',details)
 v07VaultEl('p','','Link your own game files. Nightshift hands the selected document to a compatible installed app; game support and saves belong to that app. Folder links use the curated selection; manual links remain featured unless you choose otherwise. Parked titles stay linked. Access missing means a revoked or unavailable document, not a deleted game. Platform labels may be user-selected or from the last local header inspection; unknown is not unsupported. Franchise filters require an exact curated filename and reported size.',details)
 const tabs=v07VaultEl('div','v07-vault-tabs',null,root);tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Library view')
 for(const [view,name] of [['featured','Featured arcade'],['all','Full library'],['parked','Parked only'],['missing','Access missing']]){
  const tab=v07VaultButton(tabs,'',()=>library(view),'v07-vault-tab');tab.setAttribute('aria-label',name);tab.setAttribute('aria-pressed',String(view===currentView))
  v07VaultEl('span','v07-vault-tab-label',name,tab)
  const count=v07VaultEl('strong','v07-vault-tab-count',String(model.counts[view]),tab);count.id='v07-vault-count-'+view
  tab.setAttribute('aria-describedby',count.id)
 }
 if(!model.counts.all){
  const empty=v07VaultEl('div','v07-vault-empty',null,root);v07VaultEl('h3','','No games linked yet',empty);v07VaultEl('p','','Add a document or folder from your Android Files picker. Nothing is installed, copied or modified by this list.',empty);return
 }
 const filters=v07VaultEl('div','v07-vault-filters',null,root)
 const searchRow=v07VaultEl('div','v07-vault-search-row',null,filters)
 const search=v07VaultEl('input','v07-vault-search',null,searchRow)
 search.type='text';search.inputMode='search';search.placeholder='Search games…';search.setAttribute('aria-label','Search linked games');search.autocomplete='off';search.spellcheck=false
 const clear=v07VaultButton(searchRow,'Clear',()=>resetFilters(),'v07-vault-clear');clear.setAttribute('aria-label','Clear filters')
 const selects=v07VaultEl('div','v07-vault-selects',null,filters)
 const bySystem=new Map(),byGroup=new Map()
 for(const r of rows){
  for(const system of r.systems)bySystem.set(system,(bySystem.get(system)||0)+1)
  const id=r.group?.id||'other',entry=byGroup.get(id)||{name:r.group?.name||'Unclassified',count:0}
  entry.count++;byGroup.set(id,entry)
 }
 function select(name,empty,options){
  const label=v07VaultEl('label','v07-vault-filter',null,selects);v07VaultEl('span','',name,label)
  const s=v07VaultEl('select','',null,label);s.setAttribute('aria-label',name)
  for(const [value,text] of [['',empty],...options]){const o=v07VaultEl('option','',text,s);o.value=value}
  return s
 }
 const platform=select('Platform filter','All',[...bySystem].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,count])=>[name,name+' · '+count]))
 const franchise=select('Franchise filter','All',[...byGroup].sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,g])=>[id,g.name+' · '+g.count]))
 const pager=v07VaultEl('div','v07-vault-pager',null,root)
 const result=v07VaultEl('p','v07-vault-result','',pager);result.setAttribute('role','status');result.setAttribute('aria-live','polite')
 const pagesBtns=v07VaultEl('div','v07-vault-pages',null,pager)
 const prev=v07VaultButton(pagesBtns,'Previous page',()=>changePage(-1))
 const next=v07VaultButton(pagesBtns,'Next page',()=>changePage(1))
 const list=v07VaultEl('div','v07-vault-list',null,root)
 const footer=v07VaultEl('div','v07-vault-footer',null,root)
 // Populated vaults put browsing first. The top jump still makes file linking,
 // passport and the full explanatory disclosure reachable in one interaction.
 root.append(links,details)
 const manage=v07VaultButton(pager,'Manage linked files',()=>{const first=links.querySelector('button');(first||links).scrollIntoView({block:'center',inline:'nearest'});if(first)first.focus()})
 const backToFilters=v07VaultButton(footer,'Back to search & filters',()=>{search.focus();search.scrollIntoView({block:'center',inline:'nearest'})})
 let listPage=0,totalPages=1
 const bankSize=48
 function validate(row,callback,expectedState=false){
  // Resolve the current ID and revision, not a stale displayed title or numeric index.
  refresh();const p=profileFor(row.id)
  const liveState=p?.readable===false?'missing':powerActive(row.id)?'featured':'parked'
  if(!p||powerIdentity(p)!==row.identity||liveState==='missing'&&row.state!=='missing'||expectedState&&liveState!==row.state){
   cabinetStatus='That cabinet link or arcade selection changed. Review the refreshed vault before choosing it again.'
   return library(currentView)
  }
  callback(p)
 }
 function rowElement(r,host){
  const row=v07VaultEl('div','cabinet-library-row v07-vault-row v07-state-'+r.state,null,host);row.dataset.vaultId=r.id
  const meta=v07VaultEl('div','v07-vault-row-meta',null,row)
  const badge=v07VaultEl('span','v07-vault-row-badge',r.state==='featured'?'FEATURED':r.state==='missing'?'ACCESS MISSING':'PARKED',meta)
  const system=v07VaultEl('span','v07-vault-row-system',r.p.system||'Auto / unknown',meta)
  if(r.group)v07VaultEl('span','v07-vault-row-franchise',r.group.name,meta)
  const defaultTitle=r.p.title===r.p.file||r.p.title===r.p.file?.replace(/\.[^.]+$/,'')
  const display=defaultTitle&&r.group&&typeof curatedTitleName==='function'?curatedTitleName(r.p):r.name
  const title=v07VaultButton(row,display,()=>validate(r,p=>game(r.id,p.title)),'v07-vault-row-title')
  if(display!==r.name)title.setAttribute('aria-label',r.name)
  if(display!==r.p.file&&defaultTitle&&r.group){
   const file=v07VaultEl('p','v07-vault-row-filename',r.p.file,row);file.setAttribute('aria-label','Linked filename: '+r.p.file)
  }
  const status=v07VaultEl('p','v07-vault-row-status',cabinetState(r.p),row)
  if(r.p.header?.format)v07VaultEl('p','v07-vault-row-header','Last header: '+cabinetSafeString(r.p.header.format,'',100),row)
  const actions=v07VaultEl('div','v07-vault-row-actions',null,row)
  if(typeof locatePowerCabinet==='function'){
   const socket=v07VaultButton(actions,r.state==='featured'?'Locate socket':'Add / locate socket',()=>validate(r,()=>r.state==='featured'?locatePowerCabinet(r.id):offerPowerCabinet(r.id),true),r.state==='featured'?'go':'')
   socket.disabled=r.state==='missing'
  }
  const legacy=v07VaultButton(actions,'Locate '+(r.i+1),()=>validate(r,()=>{
   const i=roms.findIndex(([id])=>id===r.id)
   if(i<0){cabinetStatus='Cabinet is no longer linked.';return library(currentView)}
   pageIndex=Math.floor(i/8);travel(4);walkTo(points[4+i%8])
  }))
  return row
 }
 function display(){
  const words=v07VaultSearchKey(search.value).trim().split(/\s+/).filter(Boolean)
  const filtered=rows.filter(r=>(!platform.value||r.systems.includes(platform.value))&&(!franchise.value||(r.group?.id||'other')===franchise.value)&&words.every(w=>r.haystack.includes(w)))
  totalPages=Math.max(1,Math.ceil(filtered.length/bankSize));listPage=Math.max(0,Math.min(listPage,totalPages-1))
  result.textContent=filtered.length+' match'+(filtered.length===1?'':'es')+' · Page '+(listPage+1)+' of '+totalPages
  prev.disabled=listPage===0;next.disabled=listPage>=totalPages-1;pagesBtns.hidden=totalPages===1
  clear.disabled=!search.value&&!platform.value&&!franchise.value
  backToFilters.hidden=filtered.length<6
  list.replaceChildren()
  if(!filtered.length){
   const empty=v07VaultEl('div','v07-vault-empty',null,list)
   const unfiltered=!words.length&&!platform.value&&!franchise.value
   const label=unfiltered&&currentView==='featured'?'No featured games yet. Open Full library to add a linked title.':unfiltered&&currentView==='parked'?'No parked games. Every readable link is featured.':unfiltered&&currentView==='missing'?'No links need access restored.':'No matching titles.'
   v07VaultEl('h3','',label,empty)
   if(!unfiltered)v07VaultButton(empty,'Clear filters',()=>resetFilters(),'go')
   else if(currentView!=='all')v07VaultButton(empty,'Open full library',()=>library('all'),'go')
   return
  }
  const page=filtered.slice(listPage*bankSize,(listPage+1)*bankSize)
  const buckets=new Map(),shown=new Set()
  for(const r of page)if(r.key){if(!buckets.has(r.key))buckets.set(r.key,[]);buckets.get(r.key).push(r)}
  for(const r of page){
   if(shown.has(r.id))continue
   rowElement(r,list);shown.add(r.id)
   const rest=r.key?buckets.get(r.key).filter(x=>!shown.has(x.id)):[]
   if(rest.length){
    const duplicate=v07VaultEl('details','v07-vault-duplicates',null,list)
    const s=v07VaultEl('summary','',rest.length+' more local link'+(rest.length===1?'':'s')+' · matching filename and reported size',duplicate)
    s.setAttribute('aria-label',s.textContent)
    v07VaultEl('p','v07-vault-note','Separate document links. Matching metadata does not prove identical game bytes.',duplicate)
    for(const other of rest){rowElement(other,duplicate);shown.add(other.id)}
   }
  }
 }
 function resetFilters(){search.value='';platform.value='';franchise.value='';listPage=0;display();search.focus()}
 function changePage(delta){
  listPage+=delta;display()
  const focus=delta<0?(prev.disabled?next:prev):(next.disabled?prev:next)
  if(!focus.disabled){focus.focus();focus.scrollIntoView({block:'nearest'})}
 }
 function filterChanged(){listPage=0;display()}
 search.oninput=platform.onchange=franchise.onchange=filterChanged
 display()
}
