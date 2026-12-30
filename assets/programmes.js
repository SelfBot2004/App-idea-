'use strict'
// Bounded on-demand programmes: references only, no copied dialogue or new clip IDs.
// Load after dialogue.js. Line playback remains in hub.js.
const sessionProgrammes=Object.freeze([
 {id:'grudge',title:'Putting old scores to bed',description:'A dented door, an old rivalry and several cups of tea. Brass and Dot try to make things right.',keys:['receipt','oldscore','rematch','baggage','borrowed','mending','longnight']},
 {id:'gazette',title:'The Gazette after deadline',description:'The station’s fictional newspaper goes from its front page to the biscuit scandal and the imaginary tournament.',keys:['headlines','correction','letters','scandal','classifieds','stoppress','crossword','tournament']},
 {id:'outage',title:'The night the screens went dark',description:'Neighbours make room for each other when an imaginary cabinet is unavailable. Nothing here claims your installed games are broken.',keys:['blackcabinet','offlinebridge','newarrivals','outage','repairtea','newregular','afterhours']},
 {id:'closing',title:'One last cup before closing',description:'Join the last few conversations at the club and café as the staff count down to the end of the shift.',keys:['overtime','lastorders','washup','closingbell','quietfloor','longtable','warmseat','cup']},
 {id:'flat07',title:'A chair by the window',description:'The residents of Flat 07 share visits, small favours and the pleasures of being known by name.',keys:['sparekey','windowseat','apartmenttea','visitflat','bakers','raincheck','nameplate','quietclub']},
 {id:'club',title:'The long Thursday meeting',description:'Start with the awkward first meetings and stay for small victories, time off and the empty chair.',keys:['chairs','credit','breaks','knock','understudy','dayoff','quietwin','tinyvictory','emptychair']}
].map(q=>Object.freeze({...q,keys:Object.freeze(q.keys)})))
function availableProgrammes(){return typeof districtProgrammes!=='undefined'?sessionProgrammes.concat(districtProgrammes):sessionProgrammes}
function programmePlan(id){
 const p=availableProgrammes().find(q=>q.id===id);if(!p)return null
 const tracks=[],lines=[]
 let total=0
 for(const key of p.keys){
  const existing=rooms.findIndex(r=>r.includes(key)),room=existing>=0?existing:typeof districtSceneRoom==='function'?districtSceneRoom(key):-1,list=scripts[key]
  if(room<0||!Array.isArray(list)||!list.length||tracks.some(t=>t.key===key))return null
  const pace=room?5500:8000,chapter=tracks.length,start=total
  tracks.push({key,room,pace,start,count:list.length})
  list.forEach((_,i)=>{lines.push({key,i,chapter,pace,start:total});total+=pace})
 }
 return {programme:p,tracks,lines,total}
}
function programmeTime(ms){
 const s=Math.ceil(Math.max(0,ms)/1000)
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
let currentProgramme=null
function programmeMenu(){
 currentProgramme=null
 panel('Extended sessions')
 add('p','Curated station stories. Choose to read at your pace or follow a timed programme. Auto stops at the last caption and pauses when the app is hidden.')
 for(const p of availableProgrammes()){
  const plan=programmePlan(p.id);if(!plan)continue
  btn(p.title+' · '+programmeTime(plan.total),()=>programmeDetails(p.id))
  add('small',p.description)
 }
 btn('Back to all sessions',archive)
 if(typeof v06ProgrammePolishMenu==='function')v06ProgrammePolishMenu()
}
function programmeDetails(id){
 currentProgramme=null
 const plan=programmePlan(id);if(!plan)return programmeMenu()
 panel(plan.programme.title)
 add('p',plan.programme.description)
 add('p',plan.tracks.length+' scenes · '+plan.lines.length+' captions · '+programmeTime(plan.total)+' at normal auto pace')
 plan.tracks.forEach(t=>add('p',sceneNames[t.key]+' · '+programmeTime(t.pace*t.count)))
 btn('Read manually',()=>startProgramme(id,'manual')).className='go'
 btn('Play automatically',()=>startProgramme(id,'auto'))
 btn('Choose another programme',programmeMenu)
}
function startProgramme(id,mode){
 const plan=programmePlan(id)
 if(!plan||!['manual','auto'].includes(mode))return programmeMenu()
 let index=0,viewToken=-1
 let state=mode
 const session={
  canPlay(){return token===viewToken&&dlg.open&&!document.hidden&&state!=='paused'},
  controls(current){
   viewToken=current
   const item=plan.lines[index]
   const progress=add('small','PROGRAMME · '+plan.programme.title+' · SCENE '+(item.chapter+1)+' OF '+plan.tracks.length)
   progress.id='programme-progress'
   add('p',sceneNames[item.key]+' · Caption '+(index+1)+'/'+plan.lines.length+' · '+programmeTime(plan.total-item.start)+' paced remaining')
   const status=add('small',state==='auto'?'AUTO · advances at the normal caption pace':state==='paused'?'PAUSED · resume restarts this caption’s slot':'MANUAL · advance whenever ready')
   status.id='programme-status'
   if(index>0)btn('Previous caption',()=>advance(-1))
   btn(index+1===plan.lines.length?'Finish programme':'Next caption →',()=>advance(1)).className='go'
   if(item.chapter!==0)btn('Previous scene',()=>seek(plan.tracks[item.chapter-1].key))
   if(item.chapter+1<plan.tracks.length)btn('Next scene',()=>seek(plan.tracks[item.chapter+1].key))
   if(state==='auto')btn('Pause auto',()=>pause())
   else btn(state==='paused'?'Resume auto':'Start auto',()=>setMode('auto'))
   if(state!=='manual')btn('Switch to manual',()=>setMode('manual'))
   btn('Programme list',programmeMenu)
   if(state==='auto'&&!document.hidden)active=setTimeout(()=>{if(valid()&&state==='auto'&&!document.hidden)advance(1)},item.pace)
  },
  hide(){if(valid()&&state==='auto')pause()}
 }
 function valid(){return currentProgramme===session&&token===viewToken&&dlg.open}
 function draw(){
  currentProgramme=session
  const item=plan.lines[index]
  line(item.key,item.i,null,0,session)
 }
 function setMode(m){if(!valid())return;state=m;draw()}
 function pause(){if(!valid())return;state='paused';draw()}
 function advance(delta){
  if(!valid())return
  const next=index+delta
  if(next>=plan.lines.length){
   currentProgramme=null
   panel('Programme ended')
   add('p',plan.programme.title+' · '+plan.tracks.length+' scenes · '+programmeTime(plan.total)+' scheduled runtime.')
   add('p','You have reached the end of the programme. Playback has stopped.')
   btn('Choose another programme',programmeMenu).className='go'
   btn('Replay manually',()=>startProgramme(id,'manual'))
   return
  }
  if(next<0)return
  index=next;draw()
 }
 function seek(key){if(!valid())return;const at=plan.lines.findIndex(q=>q.key===key);if(at>=0){index=at;draw()}}
 draw()
}
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)currentProgramme?.hide()})
