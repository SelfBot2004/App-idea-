'use strict'
// Fictional station stories, separate from actual emulator state. No timers, network
// requests, file writes or fabricated ROM achievements; only explicit player choices.
const NightGazette=(()=>{
 const DAY=86400000, TRAINING='station-service-training'
 const localDay=(now=Date.now())=>{if(typeof StationUKClock!=='undefined')return StationUKClock.dayKey(now);let d=new Date(now);return Number.isFinite(+d)?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):'1970-01-01'}
 function hash(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
 const headlines=[
 ['Bolt’s spare parts drawer has been reorganised','The last ten screws have formed a union. The drawer remains open.'],
 ['Bad Company revises the door policy','Knocking is encouraged; the large dent is being retained as a training aid.'],
 ['Moon Café announces the late-shift special','June promises it is soup, not the contents of a spare cartridge.'],
 ['Rook finds a ticket to Yesterday','The station desk will accept it tomorrow, provided yesterday has not already left.'],
 ['Winter Garden awards a nervous plant a window seat','Pip says the transplant is going well; the plant has declined comment.'],
 ['Sound Booth schedules a quiet hour','Luma requests that every resident brings exactly one minute of silence.'],
 ['A friendly arcade tournament is on the board','The original station residents are comparing high scores and offering coaching.']
 ]
 const pairs=items=>Array.isArray(items)?items.filter(p=>Array.isArray(p)&&typeof p[0]==='string'&&typeof p[1]==='string'&&p[0]!==TRAINING).slice(0,3000).sort((a,b)=>a[0].localeCompare(b[0])):[]
 function daily(items,now){
  const day=localDay(now),list=pairs(items),n=hash(day+'|service')
  // Every day has a voluntary station maintenance exercise; genuine story
  // outages are less frequent. A story never changes the real ROM's availability.
  const p=list.length&&n%3===0?list[n%list.length]:[TRAINING,'Station training cabinet']
  return {day,id:p[0],name:p[1],kind:p[0]===TRAINING?'practice':'story',stage:0}
 }
 function current(save,items,now,restrictFeatured=false){
  const next=daily(items,now),old=save&&save.serviceStory
  if(old&&old.day===next.day&&typeof old.id==='string'&&typeof old.name==='string'&&Number.isInteger(old.stage)&&old.stage>=0&&old.stage<=3&&['practice','story'].includes(old.kind)&&(!restrictFeatured||old.kind==='practice'||pairs(items).some(p=>p[0]===old.id)))return {...old}
  return next
 }
 function service(save,items,now,id,restrictFeatured=false){
  let s=current(save,items,now,restrictFeatured);if(s.id!==id||s.stage>=3)return null
  let next={...s,stage:s.stage+1};save.serviceStory=next;return next
 }
 function report(save,items,life,now,restrictFeatured=false){
  let s=save||{},day=localDay(now),list=pairs(items),h=headlines[hash(day+'|news')%headlines.length]
  const finite=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0
  return {day,fiction:{title:h[0],body:h[1]},local:[
   list.length+' locally linked game '+(list.length===1?'door':'doors')+'. No emulator achievements have been inferred.',
   (Array.isArray(s.visits)?s.visits.length:0)+'/'+(typeof places!=='undefined'?places.filter(Boolean).length:7)+' station venues discovered.',
   'Signal Rush best: '+finite(s.bests)+' rounds.',
   (Array.isArray(s.seen)?s.seen.length:0)+' scripted scenes heard.',
   'Midnight delivery: '+Math.min(5,finite(s.quests))+'/5 stops.',
   finite(life?.attended)+' activities explicitly attended; '+finite(life?.friends)+' station friendships.'
  ],now:{working:finite(life?.working),commuting:finite(life?.commuting),active:Array.isArray(life?.active)?life.active.map(x=>String(x.name)).slice(0,7):[],next:life?.next?.name||''},service:current(s,items,now,restrictFeatured)}
 }
 return Object.freeze({localDay,hash,daily,current,service,report,TRAINING})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=NightGazette
// Parked collection titles are not participants in current arcade stories.
function stationFeaturedCabinets(){return typeof getPowerRoms==='function'?getPowerRoms():roms}
function gazette(){
 panel('Night Gazette');refresh()
 const life=typeof lifeSummary==='function'?lifeSummary(Date.now()):null,report=NightGazette.report(save,stationFeaturedCabinets(),life,Date.now(),true)
 add('small','NIGHT EDITION  /  '+report.day)
 add('h3',report.fiction.title);add('p',report.fiction.body);add('small','FICTIONAL STATION NEWS')
 add('h3','Your station record');add('p',stationFeaturedCabinets().length+' active arcade machines · '+roms.length+' linked library documents.');report.local.forEach(v=>add('p',v))
 add('h3','Closing shift watch');add('p',report.now.working+' residents on shift · '+report.now.commuting+' commuting.')
 report.now.active.forEach(v=>add('p','Live · '+v))
 if(report.now.next)add('p','Next · '+report.now.next)
 add('h3','Bolt’s service desk')
 add('p',report.service.stage===3?'Today’s cabinet story is resolved.':report.service.kind==='story'?report.service.name+' has a fictional station outage. Actual game launch is unaffected.':'The practice cabinet is ready for a maintenance exercise.')
 btn(report.service.stage===3?'View repair record':'Help at the service desk',()=>cabinetService(report.service.id))
 btn('What’s on',eventsMenu);btn('Night book',journal)
}
function cabinetService(id){
 refresh();let s=NightGazette.current(save,stationFeaturedCabinets(),Date.now(),true)
 panel('Bolt’s service desk')
 add('small',s.kind==='story'?'FICTIONAL CABINET STORY · NOT A REAL ROM ERROR':'STATION TRAINING · FICTIONAL')
 if(id!==s.id){add('p','There is no current service story for this cabinet. Actual emulators and files are unaffected.');btn('Back to Gazette',gazette);return}
 add('h3',s.name)
 const messages=[
  'Bolt: The station switchboard says this cabinet’s fictional signal is down. Switch has set out spare signs. Could you check the label before we start?',
  'Switch: Good. The label matches. I’ve put an imaginary replacement fuse on the desk. Take it over to Bolt.',
  'Bolt: Nice work. Everyone can head back after the signal board is reset. One final check on the story console?',
  'Bolt: All clear. The residents can go back to their shift. Your real linked game was never altered.'
 ]
 add('p',messages[s.stage]);add('p','Service steps: '+s.stage+'/3')
 if(s.stage<3)btn(['Check label','Hand over the fictional spare','Reset story console'][s.stage],()=>{
  const expected={day:s.day,id:s.id,stage:s.stage}
  function finishStep(){
   const now=Date.now(),current=NightGazette.current(save,stationFeaturedCabinets(),now,true)
   if(current.day!==expected.day||current.id!==expected.id||current.stage!==expected.stage){cabinetService(id);return}
   let step=NightGazette.service(save,stationFeaturedCabinets(),now,id,true)
   if(!step){cabinetService(id);return}
   persist();if(step.stage===3)award('service-'+step.day,'Station maintenance complete',3)
   cabinetService(id)
  }
  if(s.stage===2){showServicePuzzle(finishStep,s.day+'|'+id);return}
  finishStep()
 }).className='go'
 else btn('Back to Gazette',gazette)
 add('p','This is an optional story, not real maintenance. Original files and actual game access are unchanged.')
}
function appendCabinetStory(id,name){
 let s=NightGazette.current(save,stationFeaturedCabinets(),Date.now(),true)
 if(s.id!==id)return
 add('p',s.stage===3?'Station service story: resolved.':'Station service story: optional fictional outage. Launch still available.')
 btn(s.stage===3?'Service record':'Help Bolt',()=>cabinetService(id))
}
// A cabinet label is a shelf keepsake, not evidence of completing a ROM.
function collectionShelf(){
 refresh();panel('Flat 07 · Collection shelf')
 add('p','Station keepsakes and labels from your active arcade machines. Your emulator achievements are not guessed.')
 add('h3','Earned station memorabilia')
 add('p','Pressed flowers: '+save.collected.length+' · venues: '+save.visits.length+'/'+places.filter(Boolean).length)
 add('p','Midnight delivery badge: '+(save.quests===5?'Earned':'Not earned yet'))
 add('p','Signal Rush record: '+save.bests+' rounds')
 if(typeof appendPassportKeepsake==='function')appendPassportKeepsake()
 const featured=stationFeaturedCabinets(),selected=featured.find(([id])=>id===save.displayCabinet)
 add('h3','Cabinet label on display')
 add('p',selected?selected[1]:'No linked cabinet selected.')
 if(selected)btn('Clear display',()=>{delete save.displayCabinet;persist();collectionShelf()})
 if(featured.length){
  const pick=add('select','');pick.setAttribute('aria-label','Cabinet label to display')
  for(const [id,name] of featured){let option=add('option',name,pick);option.value=id;option.selected=id===save.displayCabinet}
  btn('Display label',()=>{if(featured.some(([id])=>id===pick.value)){save.displayCabinet=pick.value;persist()}collectionShelf()}).className='go'
 }else btn('Link a game',library)
 if(typeof appendGuestGalleryShelf==='function')appendGuestGalleryShelf()
 if(typeof appendDiscoveryShelf==='function')appendDiscoveryShelf()
 btn('Night book',journal)
}
