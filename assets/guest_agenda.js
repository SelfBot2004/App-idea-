'use strict'
// Device-clock fictional guest programmes. No third-party game monitoring,
// background service, audio, downloads or consequences for missed meetings.
const GuestAgenda=(()=>{
 const KEY='nightshift-guest-agenda-v1',MAX_RECENT=24,MAX_TOTAL=1000000000
 const LANES=Object.freeze([
  Object.freeze({id:'chat',label:'Socket-side chats',venue:8,venueName:'Power Junction',period:240000,offset:0,min:1,max:120000}),
  Object.freeze({id:'meeting',label:'Visiting guest meetings',venue:9,venueName:'Off-Duty Lounge',period:480000,offset:120000,min:120001,max:450000})
 ])
 const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000
 const mod=(a,n)=>((a%n)+n)%n
 function freezeKey(frozen){
  if(!frozen||typeof frozen!=='object')return ''
  return JSON.stringify(Object.entries(frozen).sort((a,b)=>a[0].localeCompare(b[0])))
 }
 function eligible(rows,lane){
  const used=new Set()
  return (Array.isArray(rows)?rows:[]).filter(q=>{
   if(!q||typeof q.id!=='string'||!q.id||q.id.length>128||typeof q.title!=='string'||!q.title||q.title.length>120||used.has(q.id)||!Number.isSafeInteger(q.pace)||q.pace<=0||!Number.isSafeInteger(q.lines)||q.lines<=0||!Number.isSafeInteger(q.duration)||q.duration!==q.pace*q.lines||q.duration<lane.min||q.duration>lane.max||q.duration>=lane.period||!q.frozen||!Object.keys(q.frozen).length)return false
   if(!Object.entries(q.frozen).every(([key,v])=>typeof key==='string'&&typeof v==='string'&&v.length>0))return false
   used.add(q.id);return true
  }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
 }
 function event(lane,cycle,rows){
  if(!Number.isSafeInteger(cycle)||cycle<0||!rows.length)return null
  const scene=rows[mod(cycle,rows.length)],start=cycle*lane.period+lane.offset,end=start+scene.duration
  if(!time(start)||!time(end))return null
  return {lane:lane.id,label:lane.label,venue:lane.venue,venueName:lane.venueName,cycle,start,end,pace:scene.pace,lines:scene.lines,duration:scene.duration,sceneId:scene.id,title:scene.title,groups:scene.groups?.slice()||[],cabinetTitles:scene.cabinetTitles?.slice()||[],frozen:{...scene.frozen},key:JSON.stringify([lane.id,cycle,scene.id,start,end,freezeKey(scene.frozen)])}
 }
 // Absolute slots are deterministic across reloads and local timezone changes.
 // Display uses the device locale; availability comes from the real station map.
 function board(rows,now,venues){
  if(!time(now))return []
  return LANES.map(lane=>{
   const candidates=eligible(rows,lane)
   const available=Array.isArray(venues)&&venues.includes(lane.venue)
   if(!available||!candidates.length)return {lane,available,count:candidates.length,active:null,next:null}
   const cycle=Math.floor((now-lane.offset)/lane.period)
   const current=event(lane,cycle,candidates),active=current&&now>=current.start&&now<current.end?current:null
   const next=event(lane,Math.max(0,cycle+1),candidates)
   return {lane,available,count:candidates.length,active,next}
  })
 }
 function frame(e,now){
  if(!e||!time(now)||!time(e.start)||!time(e.end)||!Number.isSafeInteger(e.lines)||e.lines<=0||!Number.isSafeInteger(e.pace)||e.pace<=0||e.end-e.start!==e.lines*e.pace||now<e.start||now>=e.end)return null
  const elapsed=now-e.start,index=Math.floor(elapsed/e.pace)
  if(index<0||index>=e.lines)return null
  return {index,wait:Math.min(e.end-now,e.pace-elapsed%e.pace),remaining:e.end-now}
 }
 const empty=()=>({schema:1,total:0,last:{chat:-1,meeting:-1},recent:[]})
 function decode(raw){
  if(raw===null||raw===undefined)return empty()
  if(typeof raw!=='string'||raw.length>65536)throw Error('Invalid history')
  const a=JSON.parse(raw)
  if(!a||a.schema!==1||!Number.isInteger(a.total)||a.total<0||a.total>MAX_TOTAL||!Array.isArray(a.recent)||a.recent.length>MAX_RECENT)throw Error('Invalid history')
  const last={};for(const lane of LANES){const cycle=a.last?.[lane.id];if(!Number.isSafeInteger(cycle)||cycle< -1)throw Error('Invalid history');last[lane.id]=cycle}
  const seen=new Set(),recent=[]
  for(const r of a.recent){
   const lane=LANES.find(q=>q.id===r?.lane)
   if(!lane||!Number.isSafeInteger(r.cycle)||r.cycle<0||r.cycle>last[r.lane]||r.venue!==lane.venue||!time(r.at)||!time(r.start)||r.at<r.start||r.at>=r.start+lane.period||r.start!==r.cycle*lane.period+lane.offset||typeof r.sceneId!=='string'||!r.sceneId||r.sceneId.length>128||typeof r.title!=='string'||!r.title||r.title.length>120||seen.has(r.lane+':'+r.cycle))throw Error('Invalid history')
   seen.add(r.lane+':'+r.cycle);recent.push({lane:r.lane,cycle:r.cycle,venue:r.venue,at:r.at,start:r.start,sceneId:r.sceneId,title:r.title})
  }
  if(a.total<recent.length)throw Error('Invalid history')
  return {schema:1,total:a.total,last,recent}
 }
 function read(storage){
  try{return {state:decode(storage.getItem(KEY))}}catch(e){return {error:'Local guest attendance is unavailable. Meetings can still be joined.'}}
 }
 function attend(storage,e,now){
  const lane=LANES.find(q=>q.id===e?.lane),f=frame(e,now)
  if(!lane||!f||!Number.isSafeInteger(e.cycle)||e.cycle<0||e.venue!==lane.venue||e.start!==e.cycle*lane.period+lane.offset||e.duration!==e.end-e.start||e.duration!==e.lines*e.pace||e.duration<lane.min||e.duration>lane.max)return {error:'This scheduled slot is not active.'}
  const r=read(storage);if(r.error)return r
  const s=r.state
  if(e.cycle<=s.last[e.lane])return {state:s,recorded:false}
  const row={lane:e.lane,cycle:e.cycle,venue:lane.venue,at:now,start:e.start,sceneId:e.sceneId,title:e.title}
  const next={schema:1,total:Math.min(MAX_TOTAL,s.total+1),last:{...s.last,[e.lane]:e.cycle},recent:[row,...s.recent].slice(0,MAX_RECENT)}
  try{const raw=JSON.stringify(next);decode(raw);storage.setItem(KEY,raw);return {state:next,recorded:true}}catch(e){return {error:'Unable to save guest attendance. You can still enjoy the meeting.'}}
 }
 return Object.freeze({KEY,LANES,MAX_RECENT,freezeKey,eligible,board,frame,empty,decode,read,attend})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=GuestAgenda

// The app has exactly two physically traversable guest-programme venues. Only
// actual room descriptors are admitted; nothing is projected into a fake room.
function guestAgendaVenues(){
 if(typeof places==='undefined'||typeof powerRoomNames==='undefined'||typeof travel!=='function')return []
 return GuestAgenda.LANES.filter(l=>places[l.venue]?.name===l.venueName&&powerRoomNames[l.venue-8]===l.venueName).map(l=>l.venue)
}
function guestAgendaCandidates(){
 if(typeof guestAvailableScenes!=='function'||typeof guestSceneCabinets!=='function'||typeof guestFreezeCabinets!=='function')return []
 const rows=[]
 for(const scene of guestAvailableScenes()){
  if(scene.longProgramme)continue // extended chapter replays are explicitly on-demand, not scheduled slots
  const cabins=guestSceneCabinets(scene)
  if(!cabins)continue
  const frozen=guestFreezeCabinets(cabins),pace=guestPace[scene.pace],duration=guestDuration(scene)
  if(Object.keys(frozen).length!==scene.groups.length)continue
  rows.push({id:scene.id,title:scene.title,pace,lines:scene.lines.length,duration,groups:scene.groups,cabinetTitles:Object.values(cabins).map(c=>c.title),frozen})
 }
 return rows
}
function guestAgendaStorage(){try{return window.localStorage}catch(e){return null}}
function guestAgendaDuration(ms){const s=Math.ceil(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function guestAgendaClock(ms){if(typeof StationUKClock!=='undefined')return StationUKClock.formatTime(ms,true)+' '+StationUKClock.zone(ms);const d=new Date(ms);return d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function guestAgendaCurrentBoard(now=Date.now(),refreshRoster=true){
 if(refreshRoster&&typeof guestRefreshRoster==='function')guestRefreshRoster()
 return GuestAgenda.board(guestAgendaCandidates(),now,guestAgendaVenues())
}
function guestAgendaButton(label,fn,root=body){const b=add('button',label,root);b.onclick=fn;return b}
function guestAgendaCard(root=body){const d=add('div','',root);d.className='guest-agenda-card';return d}
function guestAgendaStatus(msg,root=body){const p=add('p',msg,root);p.setAttribute('role','status');p.className='guest-agenda-notice';return p}
function guestAgendaMatch(e,refreshRoster=true){
 if(!e||typeof guestFrozenCabinets!=='function')return null
 if(refreshRoster)guestRefreshRoster()
 const scene=guestScenes.find(q=>q.id===e.sceneId),cabins=guestFrozenCabinets(e.frozen)
 if(!scene||!cabins||!scene.groups.every(g=>cabins[g]&&(!scene.titles?.[g]||scene.titles[g].includes(cabins[g].title)))||Object.keys(cabins).length!==scene.groups.length||scene.lines.length!==e.lines||guestPace[scene.pace]!==e.pace||guestDuration(scene)!==e.duration)return null
 return {scene,cabins}
}
function guestAgendaActive(e,now=Date.now()){
 const list=guestAgendaCurrentBoard(now)
 const event=list.find(q=>q.lane.id===e?.lane)?.active
 return event&&event.key===e.key&&guestAgendaMatch(e,false)?event:null
}
function guestAgendaUnavailable(msg='The scheduled cabinet or venue changed. Choose a currently available meeting.'){
 guestAgendaMenu(msg)
}
function guestAgendaTransition(e){
 // Match before and after express travel. A stale button must never launch a
 // different programme, cabinet, revision or expired slot.
 let live=guestAgendaActive(e)
 if(!live)return guestAgendaUnavailable()
 if(area!==e.venue){travel(e.venue);live=guestAgendaActive(e)}
 if(area!==e.venue||!live)return guestAgendaUnavailable('That slot ended or changed during your trip. Replay it any time.')
 const now=Date.now()
 if(!GuestAgenda.frame(live,now))return guestAgendaUnavailable('That slot just ended. Replay it any time.')
 guestAgendaLive(live)
}
function guestAgendaReplay(e){
 const admitted=guestAgendaMatch(e)
 if(!admitted)return guestAgendaUnavailable('The exact cabinet for that conversation changed or is inactive.')
 panel('Replay · '+admitted.scene.title)
 add('small','FICTIONAL GUEST CONVERSATION / OFF-SHIFT REPLAY')
 add('p',e.cabinetTitles.join(' + ')+' · '+guestAgendaDuration(e.duration)+' at the normal caption pace')
 add('p','Replay starts at the beginning. No live attendance, game progress, time played or achievement is recorded.')
 function launch(mode){
  const current=guestAgendaMatch(e)
  const selected=current&&guestSceneCabinets(current.scene)
  if(!current||!selected||GuestAgenda.freezeKey(guestFreezeCabinets(selected))!==GuestAgenda.freezeKey(e.frozen))return guestAgendaUnavailable('The exact replay lineup changed. Please select it again.')
  // Keep the existing guest player, including its own local media/pause/advice
  // controls. It freezes the same current cabinet set at its admission boundary.
  guestStartStory(e.sceneId,mode)
 }
 btn('Read replay manually',()=>launch('manual')).className='go'
 btn('Play replay automatically',()=>launch('auto'))
 btn('Guest timetable',guestAgendaMenu)
}
let currentGuestAgendaView=null
function guestAgendaMenu(message=''){
 if(typeof guestClear==='function')guestClear()
 const rows=guestAgendaCurrentBoard()
 panel('Guest timetable')
 const viewToken=token,valid=()=>dlg.open&&token===viewToken
 add('small','THE STATION’S FICTIONAL LIVE PROGRAMME')
 add('p','Fictional chats and longer meetings follow your device clock. Join in progress or replay any time; missing a slot changes nothing.')
 const count=GuestAgenda.read(guestAgendaStorage())
 if(count.state)add('small',count.state.total+' unique station guest slot'+(count.state.total===1?'':'s')+' attended · no emulator achievements')
 if(count.error)guestAgendaStatus(count.error)
 if(typeof message==='string'&&message)guestAgendaStatus(message)
 const times=[],grid=add('div','');grid.className='guest-agenda-grid'
 function eventCard(e,live,root){
  if(!e)return
  const card=guestAgendaCard(root),badge=add('small',live?'● ON NOW · '+e.venueName:'NEXT · '+e.venueName,card)
  badge.className=live?'guest-agenda-live':'guest-agenda-next'
  add('h3',e.title,card)
  add('p',e.cabinetTitles.join(' + ')+' · '+guestAgendaDuration(e.duration)+' paced captions',card)
  const clock=add('p','',card);clock.className='guest-agenda-clock'
  times.push({e,live,clock})
  if(live)guestAgendaButton(area===e.venue?'Join live here':'Express & join live',()=>{if(valid())guestAgendaTransition(e)},card).className='go'
  guestAgendaButton('Replay from start',()=>{if(valid())guestAgendaReplay(e)},card)
 }
 for(const row of rows){
  const lane=row.lane,col=add('div','',grid);col.className='guest-agenda-column'
  add('h3',lane.label,col).className='guest-agenda-heading'
  if(!row.available){add('p',lane.venueName+' is not available in the current station layout.',col);continue}
  if(!row.count){add('p','No matching '+(lane.id==='chat'?'short chat':'longer meeting')+' among your currently featured readable exact cabinets.',col);continue}
  eventCard(row.active,true,col);eventCard(row.next,false,col)
 }
 if(!rows.some(q=>q.count&&q.available))add('p','Link and activate a matching local game in the vault to meet its fictional visitors.')
 btn('All available replays',guestMeetingsMenu)
 btn('Game vault',()=>library('all'))
 btn('Attendance history',guestAgendaHistory)
 btn('What’s on',eventsMenu)
 // Update only the clocks while the panel is visible; don't poll Drive, ROMs,
 // native grant status, or rebuild DOM every second. Recheck exact grants on
 // every user admission and resume after backgrounding.
 const sigOf=list=>JSON.stringify(list.map(q=>[q.available,q.count,q.active?.key||'',q.next?.key||'']))
 const signature=sigOf(rows);let lastClock=Date.now()
 function tick(force=false){
  if(!valid()||document.hidden)return
  const now=Date.now(),boundary=times.some(q=>(q.live?q.e.end:q.e.start)<=now)
  if(force||boundary||now<lastClock){const current=guestAgendaCurrentBoard(now,true);if(sigOf(current)!==signature){guestAgendaMenu();return}}
  lastClock=now
  for(const {e,live,clock} of times)clock.textContent=live?guestAgendaDuration(e.end-now)+' left · ends '+guestAgendaClock(e.end):'Starts in '+guestAgendaDuration(e.start-now)+' · '+guestAgendaClock(e.start)
  clearTimeout(active)
  if(times.length){const next=times.map(q=>(q.live?q.e.end:q.e.start)-now).filter(n=>n>0);active=setTimeout(()=>tick(false),Math.max(1,Math.min(1000,...next)))}
 }
 currentGuestAgendaView={valid,hide(){clearTimeout(active)},resume(){tick(true)}}
 tick(false)
}
function guestAgendaHistory(){
 const r=GuestAgenda.read(guestAgendaStorage())
 panel('Guest attendance')
 if(r.state){
  add('p',r.state.total+' unique scheduled station slots attended. Only deliberate live joins count. Replays are always available and missing an event changes nothing.')
  if(!r.state.recent.length)add('p','No scheduled guest visits recorded yet.')
  for(const q of r.state.recent){
   const card=guestAgendaCard();add('h3',q.title,card);add('small',(GuestAgenda.LANES.find(l=>l.id===q.lane)?.venueName||'Station')+' · '+(typeof StationUKClock!=='undefined'?StationUKClock.formatDateTime(q.at):new Date(q.at).toLocaleString()),card)
  }
 }else guestAgendaStatus(r.error)
 add('p','This is an offline station record, not emulator scores, gameplay or play time. The last '+GuestAgenda.MAX_RECENT+' attendance entries are retained.')
 btn('Guest timetable',guestAgendaMenu)
}
function appendGuestAgendaJournal(){
 const r=GuestAgenda.read(guestAgendaStorage())
 if(r.state)add('p',r.state.total+' scheduled guest slot'+(r.state.total===1?'':'s')+' attended · no missed-event penalty')
 btn('Guest timetable',guestAgendaMenu)
}
function guestAgendaLive(e){
 const validCabinets=guestAgendaMatch(e)
 if(!validCabinets||area!==e.venue||!guestAgendaVenues().includes(e.venue))return guestAgendaUnavailable()
 let current=-1,viewToken=-1,ended=false
 const view={valid(){return !ended&&dlg.open&&token===viewToken},hide(){if(view.valid())clearTimeout(active)},resume(){if(view.valid())draw(true)}}
 currentGuestAgendaView=view
 let speaker,portrait,caption,status
 function finish(msg){
  ended=true;panel('Guest meeting ended');add('p',msg)
  add('p','There is no missed-event penalty. Replay the conversation from its start if the required local cabinets are still featured.')
  btn('Replay from start',()=>guestAgendaReplay(e)).className='go';btn('Guest timetable',guestAgendaMenu)
 }
 function draw(revalidate=true){
  if(ended||document.hidden)return
  const now=Date.now(),f=GuestAgenda.frame(e,now)
  const admitted=guestAgendaMatch(e,revalidate||!!f&&current!==f.index)
  if(!admitted||area!==e.venue||!guestAgendaVenues().includes(e.venue)){finish('The exact linked cabinet or meeting venue is no longer available. Playback stopped; no replacement was substituted.');return}
  if(!f){finish('The scheduled slot has finished.');return}
  if(!speaker){
   const record=GuestAgenda.attend(guestAgendaStorage(),e,now)
   const receipt=record.error||(!record.recorded?'This visit does not add another attendance record.':'')
   panel(e.title);viewToken=token
   add('small','● LIVE FICTIONAL CAPTIONS · '+e.venueName).className='guest-agenda-live'
   if(receipt)guestAgendaStatus(receipt)
   const card=guestAgendaCard();speaker=add('b','',card);speaker.id='guest-agenda-speaker'
   portrait=add('div','',card);portrait.id='guest-agenda-portrait'
   caption=add('p','',card);caption.id='guest-agenda-caption';caption.setAttribute('aria-live','polite')
   status=add('small','');status.id='guest-agenda-status'
   add('p','Following station wall-clock captions. The station does not observe real game activity, scores or official character audio.')
   if(admitted.scene.groups.includes('gta'))add('p','Fictional PSP visit; text-only by default. Linked document metadata does not authenticate the ISO or any separately assigned local media.')
   btn('Replay from start',()=>{if(view.valid())guestAgendaReplay(e)})
   btn('Leave live meeting',()=>{if(view.valid())guestAgendaMenu()}).className='go'
  }
  if(current!==f.index){
   current=f.index;const line=admitted.scene.lines[f.index]
   speaker.textContent=line[0];caption.textContent=line[1]
   // Detach the prior host so late async portrait loads cannot paint a new speaker.
   const fresh=document.createElement('div');fresh.id='guest-agenda-portrait';portrait.replaceWith(fresh);portrait=fresh
   const group=typeof guestSpeakerGroup!=='undefined'?guestSpeakerGroup[line[0]]:null,c=group&&admitted.cabins[group]
   if(c&&typeof guestPortrait==='function'){try{guestPortrait(c.profile.id,line[0],portrait)}catch(e){portrait.replaceChildren()}}
  }
  status.textContent='CAPTION '+(f.index+1)+' / '+e.lines+' · '+guestAgendaDuration(f.remaining)+' left'
  clearTimeout(active);active=setTimeout(()=>{if(view.valid()&&!document.hidden)draw(false)},Math.max(1,Math.min(f.wait,1000)))
 }
 draw(false)
}
if(typeof document!=='undefined')document.addEventListener?.('visibilitychange',()=>{
 const v=currentGuestAgendaView
 if(!v?.valid())return
 if(document.hidden)v.hide();else v.resume()
})
