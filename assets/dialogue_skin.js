'use strict'
// Visual-only, opt-in helpers. Existing view functions own all state and callbacks.
// The helpers move existing live controls, never replace their event handlers.
function v06Element(tag,css,text){
 const el=document.createElement(tag);if(css)el.className=css
 if(typeof text==='string')el.textContent=text
 return el
}
function v06Group(css,nodes,root=body){
 const items=nodes.filter(n=>n&&n.parentNode===root)
 if(!items.length)return null
 const box=v06Element('div',css);root.insertBefore(box,items[0]);items.forEach(n=>box.append(n))
 return box
}
function v06MenuCard(b,title,duration,metadata,key){
 // Keep the prior accessible name, and expose secondary text as a description.
 const name=b.getAttribute('aria-label')||b.textContent
 b.classList.add('v06-meeting-card')
 b.setAttribute('aria-label',name)
 const head=v06Element('span','v06-card-head')
 const titleNode=v06Element('span','v06-card-title',title)
 const time=v06Element('span','v06-card-duration',duration)
 head.append(titleNode,time)
 const description=v06Element('span','v06-card-meta',metadata)
 description.id='v06-description-'+key
 b.setAttribute('aria-describedby',description.id)
 b.replaceChildren(head,description)
}
function v06CardGroups(cards){
 // Preserve section headings, search widgets and guide/story separation.
 let run=[]
 function flush(){if(run.length)v06Group('v06-meeting-grid',run,run[0].parentNode);run=[]}
 for(const b of cards){if(run.length&&run[run.length-1].nextElementSibling!==b)flush();run.push(b)}
 flush()
}
function v06GuestPolishMenu(scenes,matches){
 if(!Array.isArray(scenes)||!Array.isArray(matches))return
 const byId=new Map(scenes.map(s=>[s.id,s]))
 const buttons=Array.from(body.querySelectorAll('button[data-guest-scene]')).filter(b=>byId.has(b.dataset.guestScene)&&b.parentNode&&!b.classList.contains('v06-meeting-card'))
 if(!buttons.length)return
 for(const b of buttons){
  const s=byId.get(b.dataset.guestScene)
  const oldMeta=b.nextElementSibling
  let metadata=s.topic+' · '+s.groups.map(g=>matches.find(c=>c.row.id===g)?.row.name||g).join(' + ')+(s.choices.length?' · two optional advice endings':' · short visit')
  // The old layout's trailing label is redundant; leave unrelated metadata alone.
  if(oldMeta?.tagName==='SMALL'&&(oldMeta.textContent===metadata||oldMeta.textContent.startsWith(s.topic+' · '))){metadata=oldMeta.textContent;oldMeta.remove()}
  v06MenuCard(b,s.title,guestTime(guestDuration(s)),metadata,s.id)
 }
 // Guide entries (if supplied by the story module) stay visibly separate.
 const guide=buttons.find(b=>byId.get(b.dataset.guestScene)?.guide)
 const regular=buttons.find(b=>!byId.get(b.dataset.guestScene)?.guide)
 if(guide&&regular){
  guide.before(v06Element('h3','v06-subheading','Pokémon Yellow · starter guide'))
  regular.before(v06Element('h3','v06-subheading','Guest conversations'))
 }
 v06CardGroups(buttons)
 const paragraphs=Array.from(body.children).filter(n=>n.tagName==='P')
 if(paragraphs[0]){
  paragraphs[0].classList.add('v06-meeting-intro')
  // Preserve the actual original disclosure. Summarize it in the closed state
  // so small landscape screens show conversations rather than a wall of copy.
  if(paragraphs[0].textContent.startsWith('Original fictional fan-written conversations')){
   const disclosure=v06Element('details','v06-guest-about')
   disclosure.append(v06Element('summary','','Fictional fan-written scenes · About local assets'))
   paragraphs[0].before(disclosure);disclosure.append(paragraphs[0])
  }
 }
 if(paragraphs[1]){
  paragraphs[1].classList.add('v06-meeting-summary')
  const all=Array.from(body.children).find(n=>n.tagName==='BUTTON'&&n.textContent==='All guest meetings')
  if(all)v06Group('v06-meeting-summary-row',[paragraphs[1],all])
 }
}
function v06ProgrammePolishMenu(){
 const buttons=Array.from(body.children).filter(n=>n.tagName==='BUTTON')
 const cards=[]
 for(const p of availableProgrammes()){
  const plan=programmePlan(p.id)
  if(!plan)continue
  const b=buttons.find(x=>x.textContent===p.title+' · '+programmeTime(plan.total))
  if(!b)continue
  const m=b.nextElementSibling
  if(m?.tagName==='SMALL'&&m.textContent===p.description)m.remove()
  v06MenuCard(b,p.title,programmeTime(plan.total),p.description,'programme-'+p.id)
  cards.push(b)
 }
 v06Group('v06-meeting-grid',cards)
 body.querySelector(':scope > p')?.classList.add('v06-meeting-intro')
}
function v06GuestPolishDetails(){
 const parts=Array.from(body.children).filter(el=>el.tagName==='P')
 const label=Array.from(body.children).find(el=>el.tagName==='SMALL'&&el.textContent.startsWith('ORIGINAL FICTIONAL GUEST SCENE'))
 v06Group('v06-detail-summary',[label,...parts.slice(0,2)])
 parts.slice(2).forEach(n=>n.classList.add('v06-meeting-intro'))
 v06Group('v06-action-grid',Array.from(body.children).filter(el=>el.tagName==='BUTTON'))
}
function v06GuestFocusCapture(){
 const current=document.activeElement
 if(!current||!body.contains(current)||!current.closest('.v06-guest-controls'))return null
 const pad=current.classList.contains('pad-focus')
 if(!pad&&!current.matches(':focus-visible'))return null
 return {label:current.textContent.trim(),pad}
}
function v06GuestPolishPlayer(focus){
 const speaker=body.querySelector('#guest-speaker'),portrait=body.querySelector('#guest-portrait'),caption=body.querySelector('#guest-caption'),status=body.querySelector('#guest-status')
 if(!speaker||!portrait||!caption||!status)return
 const label=Array.from(body.children).find(el=>el.tagName==='SMALL'&&el.textContent.startsWith('FICTIONAL GUEST STORY'))
 label?.classList.add('v06-guest-progress')
 const group=v06Group('v06-guest-dialogue',[speaker,portrait,caption])
 if(group){
  // The live portrait host is retained, including asynchronous IndexedDB painting.
  const text=v06Element('div','v06-guest-text')
  group.prepend(text);text.append(speaker,caption);group.append(portrait)
 }
 status.classList.add('v06-guest-status')
 const controls=v06Group('v06-action-grid v06-guest-controls',Array.from(body.children).filter(el=>el.tagName==='BUTTON'))
 if(!focus||!controls)return
 const items=Array.from(controls.querySelectorAll('button')).filter(b=>!b.disabled)
 let next=items.find(b=>b.textContent.trim()===focus.label)
 if(!next&&['Pause auto','Resume auto','Start auto'].includes(focus.label))next=items.find(b=>['Pause auto','Resume auto','Start auto'].includes(b.textContent.trim()))
 // Repeated Next remains Next if possible, or advances focus to first actual advice/finish action.
 if(!next&&focus.label==='Next caption →')next=items.find(b=>!['Previous caption','Back to advice choice','Leave meeting'].includes(b.textContent.trim()))
 if(!next&&focus.label==='Previous caption')next=items.find(b=>b.textContent.trim()==='Next caption →')
 if(!next)next=items.find(b=>b.classList.contains('go'))||items[0]
 if(next){
  if(focus.pad){if(typeof clearPadFocus==='function')clearPadFocus();next.classList.add('pad-focus')}
  next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'})
 }
}
function v06CabinetPolish(){
 if(body.dataset.cabinetPanel!=='profile')return
 const direct=Array.from(body.children),buttons=direct.filter(n=>n.tagName==='BUTTON')
 const title=direct.find(n=>n.tagName==='H2')
 if(!title)return
 const launches=buttons.filter(b=>b.textContent==='Open with…'||b.textContent.startsWith('Play with ')||b.textContent==='Relink document to restore access'||b.hasAttribute('data-manual-emulator-option')||b.hasAttribute('data-document-access-option'))
 const controls=buttons.filter(b=>!launches.includes(b))
 const launch=v06Group('v06-action-grid v06-launch-actions',launches)
 let launchBox=null
 if(launch){
  const relink=launches.find(b=>b.textContent==='Relink document to restore access')
  const alternate=launches.find(b=>b.textContent==='Open with…')
  const hasPreferred=launches.some(b=>b.textContent.startsWith('Play with '))
  const manual=launches.find(b=>b.hasAttribute('data-manual-emulator-option'))
  const manualPrimary=manual?.classList.contains('go')
  if(relink){relink.classList.add('go');launch.prepend(relink)}
  if(manualPrimary&&!relink)launch.prepend(manual)
  if(alternate&&(hasPreferred||relink||manualPrimary))alternate.classList.add('v06-secondary-launch')
  const label=v06Element('h3','v06-subheading',relink?'Restore local access':'Play linked game')
  launchBox=v06Element('div','v06-cabinet-launch');launchBox.append(label)
  const routeStatus=direct.find(n=>n.hasAttribute('data-direct-file-status'))
  if(routeStatus)launchBox.append(routeStatus)
  launchBox.append(launch)
  const status=body.querySelector('[data-cabinet-status]')
  ;(status||title).after(launchBox)
 }
 const info=direct.filter(n=>n.tagName==='P'||(n.tagName==='SMALL'&&n!==direct[0]))
 // Status messages remain in their live region and never move into decorative metadata.
 const meta=info.filter(n=>!n.hasAttribute('data-cabinet-status')&&!n.hasAttribute('data-direct-file-status'))
 const grid=v06Group('v06-cabinet-information',meta)
 if(grid){
  for(const n of meta){
   if(n.tagName==='SMALL'){
    n.classList.add('v06-cabinet-label')
    const value=n.nextElementSibling
    if(value?.tagName==='P'){
     const field=v06Element('div','v06-cabinet-field')
     n.before(field);field.append(n,value)
    }
   }
  }
 }
 const sockets=controls.filter(b=>['Remove from power junction','Add to power junction','Locate socket','Add / locate socket'].includes(b.textContent))
 const socket=v06Group('v06-action-grid v06-socket-actions',sockets)
 let quick=null
 if(socket){const label=v06Element('h3','v06-subheading','Arcade connection');quick=v06Element('div','v06-cabinet-quick');quick.append(label,socket);if(launchBox)launchBox.after(quick);else title.after(quick)}
 const stories=controls.filter(b=>!sockets.includes(b)&&/conversation|meeting|story|passport/i.test(b.textContent))
 const story=v06Group('v06-action-grid',stories)
 if(story){
  const label=v06Element('h3','v06-subheading','Life after hours')
  if(quick)quick.append(label,story)
  else{quick=v06Element('div','v06-cabinet-quick');quick.append(label,story);(launchBox||title).after(quick)}
 }
 const rest=controls.filter(b=>!sockets.includes(b)&&!stories.includes(b))
 const manage=v06Group('v06-action-grid',rest)
 if(manage){manage.before(v06Element('h3','v06-subheading','Cabinet settings'));for(const b of rest)if(b.textContent==='Unlink door')b.classList.add('v06-danger')}
}
