'use strict'
// Original Nightshift-local visual skill games. No audio, wagers, real-world
// stakes, emulator data, other players or network. Scores are device-local.
const NightArcade=(()=>{
 const PULSE_ROUNDS=12,PULSE_CYCLE=2200,PULSE_READY=350,PULSE_TOTAL=PULSE_ROUNDS*PULSE_CYCLE;
 const COURIER_TOTAL=45000,COURIER_MOVE_MIN=80,COURIER_MOVES_MAX=120,SIDE=5;
 const THEME=Object.freeze(['Winter Lanterns','Spring Glow','Summer Current','Autumn Spark']);
 const GAMES=Object.freeze(['pulse','courier']);
 const DIRECTIONS=Object.freeze({up:[0,-1],left:[-1,0],right:[1,0],down:[0,1]});
 function day(now=Date.now()){
  // App-wide UK civil date, including GMT/BST and London midnight. Pure
  // standalone host tests may run without the station clock and use UTC.
  try{if(typeof StationUKClock!=='undefined'&&typeof StationUKClock.dayKey==='function'){const key=StationUKClock.dayKey(now);if(validDate(key))return key}}catch{}
  const d=new Date(now);return Number.isFinite(+d)?d.toISOString().slice(0,10):'1970-01-01';
 }
 function validDate(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false
  const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s
 }
 function season(date){
  if(!validDate(date))return null
  const q=Math.floor((Number(date.slice(5,7))-1)/3);
  return {key:date.slice(0,4)+'-Q'+(q+1),name:THEME[q],quarter:q+1}
 }
 function hash(value){let n=2166136261;for(const c of String(value).slice(0,160)){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0}
 function pulseCourse(date){
  if(!validDate(date))return []
  const gates=[];let seed=hash('nightshift-pulse-v1|'+date)||1
  for(let i=0;i<PULSE_ROUNDS;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const p=(seed>>>16)%4;gates.push(i>0&&p===gates[i-1]?(p+1+((seed>>>8)%3))%4:p)}
  return gates
 }
 function pulse(date){return {game:'pulse',date,gates:pulseCourse(date),trace:[],elapsed:0,done:false}}
 function advance(s,ms){
  if(!s||s.done||!Number.isFinite(ms)||ms<s.elapsed)return s
  const total=s.game==='pulse'?PULSE_TOTAL:COURIER_TOTAL,elapsed=Math.min(total,Math.max(0,Math.floor(ms)))
  if(elapsed===s.elapsed)return s
  return {...s,elapsed,done:elapsed>=total}
 }
 function pulsePhase(s){
  const round=Math.min(PULSE_ROUNDS-1,Math.floor(s.elapsed/PULSE_CYCLE)),phase=s.elapsed%PULSE_CYCLE;
  return {round,gate:s.gates[round],ready:!s.done&&phase<PULSE_READY,open:!s.done&&phase>=PULSE_READY,locked:s.trace.some(r=>r.round===round),remaining:Math.max(0,PULSE_TOTAL-s.elapsed)}
 }
 function pulseHit(s,lane,ms){
  if(!s||s.game!=='pulse'||s.done||!Number.isInteger(lane)||lane<0||lane>3||!Number.isFinite(ms)||ms<s.elapsed)return s
  const next=advance(s,ms),phase=pulsePhase(next);
  if(!phase.open||phase.locked)return next
  return {...next,trace:[...next.trace,{round:phase.round,lane,at:next.elapsed}]}
 }
 function pulsePoints(s){
  let hits=0,score=0
  for(const r of s.trace)if(s.gates[r.round]===r.lane){hits++;score+=100+Math.max(0,Math.floor((PULSE_CYCLE-r.at%PULSE_CYCLE)/70))}
  return {score,hits,misses:PULSE_ROUNDS-hits}
 }
 function transform(cell,mode){
  let x=cell%SIDE,y=Math.floor(cell/SIDE)
  if(mode>=4)x=SIDE-1-x
  for(let j=0;j<mode%4;j++){const tx=x;x=SIDE-1-y;y=tx}
  return y*SIDE+x
 }
 function courierCourse(date){
  if(!validDate(date))return null
  const mode=hash('nightshift-courier-v1|'+date)%8,t=i=>transform(i,mode)
  return {start:t(20),checkpoints:[0,4,24].map(t),exit:t(12),blocked:[6,7,8,16,18].map(t),mode,optimalMoves:16}
 }
 function courier(date){
  const course=courierCourse(date);return {game:'courier',date,course,pos:course?.start??0,next:0,moves:0,elapsed:0,trace:[],done:false,won:false}
 }
 function neighbor(course,pos,dir){
  if(!course||!Object.prototype.hasOwnProperty.call(DIRECTIONS,dir))return null
  const [dx,dy]=DIRECTIONS[dir],x=pos%SIDE+dx,y=Math.floor(pos/SIDE)+dy
  if(x<0||x>=SIDE||y<0||y>=SIDE)return null
  const target=y*SIDE+x;return course.blocked.includes(target)?null:target
 }
 function courierMove(s,dir,ms){
  if(!s||s.game!=='courier'||s.done||!Number.isFinite(ms)||ms<s.elapsed||!Object.prototype.hasOwnProperty.call(DIRECTIONS,dir))return s
  const n=advance(s,ms);if(n.done||!n.course)return n
  if(n.elapsed-(n.trace.at(-1)?.at??-COURIER_MOVE_MIN)<COURIER_MOVE_MIN)return n
  const pos=neighbor(n.course,n.pos,dir);if(pos===null)return n
  const next=n.next+Number(n.course.checkpoints[n.next]===pos),moves=n.moves+1,won=next===n.course.checkpoints.length&&pos===n.course.exit
  return {...n,pos,next,moves,trace:[...n.trace,{dir,pos,at:n.elapsed}],won,done:won||moves>=COURIER_MOVES_MAX}
 }
 function result(s){
  if(!s?.done||!validDate(s.date))return null
  if(s.game==='pulse'){
   const p=pulsePoints(s);return {game:s.game,date:s.date,season:season(s.date).key,score:p.score,metric:p.hits,elapsed:PULSE_TOTAL,trace:s.trace.slice(),reward:p.hits>=8}
  }
  if(s.game==='courier'&&s.won){
   const score=Math.max(1,1200-Math.floor(s.elapsed/100)-10*Math.max(0,s.moves-s.course.optimalMoves))
   return {game:s.game,date:s.date,season:season(s.date).key,score,metric:s.moves,elapsed:s.elapsed,trace:s.trace.slice(),reward:true}
  }
  return null
 }
 // Validate persisted traces by replaying the exact deterministic local course,
 // recomputing scores and ignoring supplied summary claims. Bound input lengths.
 function cleanRecord(r){
  if(!r||!GAMES.includes(r.game)||!validDate(r.date)||!Array.isArray(r.trace))return null
  if(r.game==='pulse'){
   if(r.trace.length>PULSE_ROUNDS)return null
   let s=pulse(r.date)
   for(const a of r.trace){
    if(!a||!Number.isInteger(a.at)||!Number.isInteger(a.round)||a.round!==Math.floor(a.at/PULSE_CYCLE))return null
    const n=pulseHit(s,a.lane,a.at)
    if(n.trace.length!==s.trace.length+1)return null
    s=n
   }
   return result(advance(s,PULSE_TOTAL))
  }
  if(r.trace.length>COURIER_MOVES_MAX||!r.trace.length)return null
  let s=courier(r.date)
  for(const a of r.trace){
   if(!a||!Number.isInteger(a.at)||!Number.isInteger(a.pos))return null
   const n=courierMove(s,a.dir,a.at)
   if(n.trace.length!==s.trace.length+1||n.pos!==a.pos)return null
   s=n
  }
  return result(s)
 }
 const sortRuns=(a,b)=>b.score-a.score||a.elapsed-b.elapsed||a.date.localeCompare(b.date)
 const signature=r=>JSON.stringify([r.game,r.date,r.elapsed,r.trace])
 function ledger(raw){
  const source=raw&&raw.v===1?raw:null;
  const boards=new Map(),daily=new Map(),seen=new Set()
  const candidates=[...(Array.isArray(source?.boards)?source.boards.slice(0,80):[]),...(Array.isArray(source?.daily)?source.daily.slice(0,40):[])]
  for(const value of candidates){
   const r=cleanRecord(value);if(!r)continue
   const key=r.game+'|'+r.season,sig=signature(r),datekey=r.game+'|'+r.date
   if(!seen.has(sig)){seen.add(sig);if(!boards.has(key))boards.set(key,[]);boards.get(key).push(r)}
   const prev=daily.get(datekey);if(!prev||sortRuns(r,prev)<0)daily.set(datekey,r)
  }
  const latestSeasons=[...new Set([...boards.values()].map(v=>v[0].season))].sort().slice(-4)
  return {v:1,boards:[...boards.values()].filter(v=>latestSeasons.includes(v[0].season)).flatMap(v=>v.sort(sortRuns).slice(0,5)),
   daily:GAMES.flatMap(g=>[...daily.values()].filter(r=>r.game===g).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,14))}
 }
 function register(raw,state){
  const previous=ledger(raw),r=cleanRecord(result(state));
  if(!r)return previous
  return ledger({v:1,boards:[r,...previous.boards],daily:[r,...previous.daily]})
 }
 function best(raw,game,date){return ledger(raw).daily.find(r=>r.game===game&&r.date===date)||null}
 function board(raw,game,date){const s=season(date);return ledger(raw).boards.filter(r=>r.game===game&&r.season===s?.key).sort(sortRuns)}
 function ghost(record,ms){
  if(!record||record.game!=='courier'||!Number.isFinite(ms))return null
  const c=courierCourse(record.date);if(!c)return null
  let pos=c.start,next=0,moves=0
  for(const a of record.trace){if(a.at>ms)break;pos=a.pos;moves++;if(c.checkpoints[next]===pos)next++}
  return {pos,next,moves,complete:ms>=record.elapsed}
 }
 function stamp(game,date){return GAMES.includes(game)&&validDate(date)?'nightarcade-'+game+'-'+date:''}
 return Object.freeze({PULSE_ROUNDS,PULSE_CYCLE,PULSE_READY,PULSE_TOTAL,COURIER_TOTAL,COURIER_MOVE_MIN,COURIER_MOVES_MAX,SIDE,DIRECTIONS,GAMES,day,validDate,season,pulseCourse,pulse,advance,pulsePhase,pulseHit,pulsePoints,transform,courierCourse,courier,neighbor,courierMove,result,cleanRecord,ledger,register,best,board,ghost,stamp});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=NightArcade;

// Shared dialog lifecycle. A single timer owned by the active modal; leaving
// invalidates its token. Hidden/unfocused runs are abandoned, never credited.
let arcadeAbortCurrent=null
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden&&typeof arcadeAbortCurrent==='function')arcadeAbortCurrent()})
if(typeof window!=='undefined'&&typeof window.addEventListener==='function')window.addEventListener('blur',()=>{if(typeof arcadeAbortCurrent==='function')arcadeAbortCurrent()})
function arcadeContainer(){
 const root=add('div','');root.className='arcade-shell';return root
}
function arcadeAdd(root,tag,text,cls){const node=add(tag,text,root);if(cls)node.className=cls;return node}
function arcadeButton(root,text,fn,primary=false){const b=arcadeAdd(root,'button',text,primary?'go':'');b.type='button';b.onclick=fn;return b}
function arcadeRunning(root,mode=''){
 if(mode)root.dataset.running=mode;else delete root.dataset.running
 dlg.scrollTop=0
}
function arcadeStatus(root){const el=arcadeAdd(root,'p','','arcade-status');el.setAttribute('role','status');el.setAttribute('aria-live','polite');return el}
function arcadeSeasonText(root,date){const s=NightArcade.season(date);root.dataset.arcadeQuarter=String(s.quarter);arcadeAdd(root,'small',s.name+' · '+s.key+' · '+date+' · UK','arcade-season')}
function arcadeCommit(state){
 const r=NightArcade.result(state);if(!r)return 'No completed run was recorded.'
 save.arcade=NightArcade.register(save.arcade,state);persist()
 let saved=false
 try{saved=JSON.stringify(JSON.parse(localStorage.night2||'{}').arcade)===JSON.stringify(save.arcade)}catch{}
 if(!saved)return 'Completed this session. Local scoreboards could not be confirmed saved; no daily tickets issued.'
 const id=NightArcade.stamp(r.game,r.date)
 if(!r.reward)return 'Personal scoreboards updated. Daily tickets require 8 correct gates.'
 if(r.date!==NightArcade.day())return 'Personal scoreboards updated for the starting day. Start today’s course for today’s tickets.'
 if(!Array.isArray(save.stamps)||!Number.isFinite(save.coins))return 'Personal scoreboards updated. Station ticket records are unavailable.'
 if(save.stamps.includes(id))return 'Personal scoreboards updated · daily station tickets already collected.'
 award(id,(r.game==='pulse'?'Pulse Gates':'Courier Circuit')+' daily station challenge complete',2)
 let ticketSaved=false;try{ticketSaved=JSON.parse(localStorage.night2||'{}').stamps?.includes(id)===true}catch{}
 return ticketSaved?'Personal scoreboards updated · earned 2 Nightshift station tickets.':'2 station tickets credited this session; saving them could not be confirmed.'
}
function arcadeMenu(){
 panel('Off-Duty Lounge · Arcade challenges')
 const root=arcadeContainer(),date=NightArcade.day();arcadeSeasonText(root,date)
 arcadeAdd(root,'p','Two station-made visual skill games. Courses rotate with the local day; the scoreboards are your own runs on this device. Nothing is read from or awarded inside linked games.')
 const pulse=arcadeAdd(root,'div','','arcade-card')
 arcadeAdd(pulse,'h3','Pulse Gates');arcadeAdd(pulse,'p','React to 12 visual gate signals. Every correct response scores points; speed adds a small bonus. No soundtrack or rhythm matching.')
 arcadeButton(pulse,'Play Pulse Gates',arcadePulse,true)
 const courier=arcadeAdd(root,'div','','arcade-card')
 arcadeAdd(courier,'h3','Courier Circuit');arcadeAdd(courier,'p','Carry the station message through three numbered checkpoints and reach the exit in 45 seconds. Blocked tiles and wrong order do not count.')
 arcadeButton(courier,'Play Courier Circuit',arcadeCourier,true)
 arcadeAdd(root,'small','Optional daily reward: 2 station tickets for 8 correct gates or a finished circuit. No entry fee, stake, real money or lost ticket.')
 if(NightArcade.best(save.arcade,'courier',date))arcadeButton(root,'Watch my best circuit replay',()=>arcadeReplay(date))
 arcadeButton(root,'Local scoreboards',arcadeScoreboards)
 arcadeButton(root,'Back to lounge',powerLounge)
}
function arcadeScoreboards(){
 panel('Local arcade scoreboards')
 const root=arcadeContainer(),date=NightArcade.day();arcadeSeasonText(root,date)
 arcadeAdd(root,'p','Personal runs on this device, not online rankings or emulator achievements. Each board retains the best five completed runs for the current season.')
 for(const [game,name] of [['pulse','Pulse Gates'],['courier','Courier Circuit']]){
  const card=arcadeAdd(root,'div','','arcade-card');arcadeAdd(card,'h3',name)
  const records=NightArcade.board(save.arcade,game,date)
  if(!records.length)arcadeAdd(card,'p','No completed local runs yet.')
  for(const [i,r] of records.entries())arcadeAdd(card,'p',(i+1)+'. '+r.score+' points · '+r.date+' · '+(game==='pulse'?r.metric+'/12 correct':r.metric+' moves · '+(r.elapsed/1000).toFixed(2)+'s'))
 }
 if(NightArcade.best(save.arcade,'courier',date))arcadeButton(root,'Watch my best circuit replay',()=>arcadeReplay(date))
 arcadeButton(root,'Back to arcade',arcadeMenu)
}
function arcadePulse(){
 const A=NightArcade,date=A.day();panel('Pulse Gates')
 const root=arcadeContainer(),view=token;arcadeSeasonText(root,date)
 arcadeAdd(root,'p','Wait for a gate to light, then activate it before the next signal. Tap a gate or move controller focus with the D-pad and press A. Early taps do not count; one response per signal.')
 const header=arcadeAdd(root,'h3','Ready','arcade-live'),score=arcadeAdd(root,'p','12 signals · Not started','arcade-score')
 const meter=arcadeAdd(root,'div','','arcade-meter'),fill=arcadeAdd(meter,'div','')
 const grid=arcadeAdd(root,'div','','arcade-gates'),status=arcadeStatus(root)
 let state=null,start=0,running=false,recorded=false
 const valid=()=>dlg.open&&token===view
 const gates=Array.from({length:4},(_,i)=>{
  const b=arcadeButton(grid,'Gate '+(i+1),()=>{if(!valid()||!running)return;state=A.pulseHit(state,i,performance.now()-start);render()})
  b.classList.add('arcade-gate');b.dataset.arcadeGate=String(i);b.disabled=true;return b
 })
 const launch=arcadeButton(root,'Start pulse course',()=>{if(!valid()||running)return;state=A.pulse(date);start=performance.now();running=true;recorded=false;launch.disabled=true;arcadeRunning(root,'pulse');gates.forEach(b=>b.disabled=false);status.textContent='Wait for the first signal.';gates[0].focus({preventScroll:true});loop()},true)
 arcadeButton(root,'Local scoreboards',arcadeScoreboards)
 arcadeButton(root,'Back to arcade',arcadeMenu)
 function abort(){if(!valid()||!running)return;running=false;clearTimeout(active);arcadeRunning(root);gates.forEach(b=>{b.disabled=true;b.classList.remove('lit')});launch.disabled=false;launch.textContent='Restart pulse course';header.textContent='Run stopped';status.textContent='App focus was interrupted. Incomplete runs earn no score or tickets.'}
 arcadeAbortCurrent=abort
 function loop(){if(!valid()||!running)return;if(document.hidden)return abort();state=A.advance(state,performance.now()-start);render();if(running)active=setTimeout(loop,80)}
 function render(){
  if(!valid()||!state)return
  const phase=A.pulsePhase(state),s=A.pulsePoints(state)
  score.textContent=s.score+' points · '+s.hits+'/'+A.PULSE_ROUNDS+' correct · '+(phase.remaining/1000).toFixed(1)+'s'
  fill.style.width=(state.elapsed/A.PULSE_TOTAL*100)+'%'
  for(const [i,b] of gates.entries()){b.classList.toggle('lit',phase.open&&!phase.locked&&phase.gate===i);b.classList.toggle('locked',phase.locked)}
  if(state.done){
   running=false;clearTimeout(active);arcadeRunning(root);gates.forEach(b=>{b.disabled=true;b.classList.remove('lit')});launch.disabled=false;launch.textContent='Replay pulse course';header.textContent='Course complete'
   if(!recorded){recorded=true;status.textContent=arcadeCommit(state)}
   return
  }
  const prompt=phase.ready?'Signal '+(phase.round+1)+' · Wait':phase.locked?'Signal '+(phase.round+1)+' · Response locked':'Signal '+(phase.round+1)+' · Gate '+(phase.gate+1)
  if(header.textContent!==prompt)header.textContent=prompt
  if(phase.locked){const r=state.trace.find(r=>r.round===phase.round);const msg=r?.lane===phase.gate?'Correct gate.':'Wrong gate. Wait for the next signal.';if(status.textContent!==msg)status.textContent=msg}
 }
}
function arcadeCourierGrid(root,course){
 const grid=arcadeAdd(root,'div','','arcade-circuit');grid.setAttribute('aria-label','Courier Circuit 5 by 5 map')
 const cells=Array.from({length:25},(_,i)=>{const e=arcadeAdd(grid,'div','','arcade-cell');e.dataset.arcadeCell=String(i);return e})
 let last=''
 function paint(pos,next,ghost=false){
  const key=pos+'|'+next+'|'+ghost;if(key===last)return;last=key
  cells.forEach((cell,i)=>{
   const blocked=course.blocked.includes(i),k=course.checkpoints.indexOf(i),exit=course.exit===i,player=i===pos
   cell.className='arcade-cell'+(blocked?' blocked':'')+(k>=0?(k<next?' reached':k===next?' next':' checkpoint'):'')+(exit?' exit':'')+(player?(ghost?' ghost':' player'):'')
   const marker=player?(ghost?'◇':'●'):blocked?'×':k>=0?(k<next?'✓':String(k+1)):exit?'EXIT':i===course.start?'S':'·'
   cell.textContent=marker
   cell.setAttribute('aria-label','Row '+(Math.floor(i/5)+1)+', column '+(i%5+1)+(blocked?' blocked':k>=0?' checkpoint '+(k+1)+(k<next?' reached':''):exit?' exit':'')+(player?(ghost?', replay courier':', you'):''))
  })
 }
 return paint
}
function arcadeCourier(){
 const A=NightArcade,date=A.day(),course=A.courierCourse(date);panel('Courier Circuit')
 const root=arcadeContainer(),view=token;arcadeSeasonText(root,date)
 arcadeAdd(root,'p','Visit checkpoints 1, 2 and 3 in order, then reach EXIT. Use the direction buttons (or D-pad focus and A). Crosses are blocked; the dot is you. You have 45 seconds.')
 const header=arcadeAdd(root,'h3','Ready','arcade-live'),score=arcadeAdd(root,'p','45s · 0/3 checkpoints','arcade-score')
 const meter=arcadeAdd(root,'div','','arcade-meter'),fill=arcadeAdd(meter,'div','')
 const paint=arcadeCourierGrid(root,course);paint(course.start,0)
 const moves=arcadeAdd(root,'div','','arcade-directions'),status=arcadeStatus(root)
 let state=null,start=0,running=false,recorded=false
 const valid=()=>dlg.open&&token===view
 const buttons=Object.entries({up:'↑ Up',left:'← Left',right:'→ Right',down:'↓ Down'}).map(([dir,label])=>{
  const b=arcadeButton(moves,label,()=>{
   if(!valid()||!running)return;const previous=state.moves
   state=A.courierMove(state,dir,performance.now()-start)
   if(state.moves===previous&&!state.done)status.textContent=A.neighbor(course,state.pos,dir)===null?'Blocked route. Try another direction.':'Wait a moment before moving again.'
   else if(!state.done)status.textContent=state.next===3?'All checkpoints reached. Head to EXIT.':'Checkpoint '+(state.next+1)+' is next.'
   render()
  });b.dataset.arcadeDirection=dir;b.disabled=true;return b
 })
 const launch=arcadeButton(root,'Start timed circuit',()=>{
  if(!valid()||running)return;state=A.courier(date);start=performance.now();running=true;recorded=false;launch.disabled=true;arcadeRunning(root,'courier')
  replay.hidden=true;buttons.forEach(b=>b.disabled=false);status.textContent='Checkpoint 1 is next.';buttons[0].focus({preventScroll:true});loop()
 },true)
 const replay=arcadeButton(root,'Watch my best circuit replay',()=>arcadeReplay(date));replay.hidden=!A.best(save.arcade,'courier',date)
 arcadeButton(root,'Local scoreboards',arcadeScoreboards);arcadeButton(root,'Back to arcade',arcadeMenu)
 function abort(){
  if(!valid()||!running)return;running=false;clearTimeout(active);arcadeRunning(root);buttons.forEach(b=>b.disabled=true);launch.disabled=false;launch.textContent='Restart circuit';header.textContent='Run stopped'
  replay.hidden=!A.best(save.arcade,'courier',date);status.textContent='App focus was interrupted. Incomplete runs earn no score or tickets.'
 }
 arcadeAbortCurrent=abort
 function loop(){if(!valid()||!running)return;if(document.hidden)return abort();state=A.advance(state,performance.now()-start);render();if(running)active=setTimeout(loop,100)}
 function render(){
  if(!valid()||!state)return
  paint(state.pos,state.next)
  score.textContent=((A.COURIER_TOTAL-state.elapsed)/1000).toFixed(1)+'s · '+state.next+'/3 checkpoints · '+state.moves+' moves'
  fill.style.width=state.elapsed/A.COURIER_TOTAL*100+'%'
  if(state.done){
   running=false;clearTimeout(active);arcadeRunning(root);buttons.forEach(b=>b.disabled=true);launch.disabled=false;launch.textContent='Replay circuit'
   if(state.won){header.textContent='Circuit complete';if(!recorded){recorded=true;status.textContent=A.result(state).score+' points · '+arcadeCommit(state)}}
   else{header.textContent='Circuit stopped';status.textContent='Time or move limit reached. No completed score or tickets.'}
   replay.hidden=!A.best(save.arcade,'courier',date);return
  }
  header.textContent=state.next===3?'Reach EXIT':'Find checkpoint '+(state.next+1)
 }
}
function arcadeReplay(date=NightArcade.day()){
 const A=NightArcade,r=A.best(save.arcade,'courier',date)
 if(!r)return arcadeMenu()
 panel('My Courier Circuit replay')
 const root=arcadeContainer(),view=token;arcadeSeasonText(root,date)
 arcadeAdd(root,'p','This is your own saved best completed circuit, shown from its recorded move timings. Watching it does not update scores, award tickets or create another run.')
 const clock=arcadeAdd(root,'h3','','arcade-live'),paint=arcadeCourierGrid(root,A.courierCourse(date)),status=arcadeStatus(root)
 let cursor=0,started=0,playing=false
 const valid=()=>dlg.open&&token===view
 const play=arcadeButton(root,'Play replay',()=>{if(!valid()||playing)return;if(cursor>=r.elapsed)cursor=0;started=performance.now()-cursor;playing=true;loop()},true)
 const pause=arcadeButton(root,'Pause replay',()=>{if(!valid()||!playing)return;cursor=Math.min(r.elapsed,performance.now()-started);playing=false;clearTimeout(active);render()})
 const step=arcadeButton(root,'Next recorded move',()=>{if(!valid())return;playing=false;clearTimeout(active);cursor=r.trace.find(a=>a.at>cursor)?.at??r.elapsed;render()})
 arcadeButton(root,'Restart replay',()=>{if(!valid())return;playing=false;clearTimeout(active);cursor=0;render()})
 arcadeButton(root,'Back to arcade',arcadeMenu)
 function loop(){if(!valid()||!playing)return;if(document.hidden){playing=false;render();return}cursor=Math.min(r.elapsed,performance.now()-started);if(cursor>=r.elapsed)playing=false;render();if(playing)active=setTimeout(loop,80)}
 function render(){
  const g=A.ghost(r,cursor);paint(g.pos,g.next,true)
  clock.textContent=(cursor/1000).toFixed(2)+'s / '+(r.elapsed/1000).toFixed(2)+'s · '+g.moves+' recorded moves'
  status.textContent=g.complete?'Replay complete. No new score.':'Recorded courier · '+g.next+'/3 checkpoints'
  play.disabled=playing;pause.disabled=!playing;step.disabled=cursor>=r.elapsed
 }
 arcadeAbortCurrent=()=>{if(valid()&&playing){playing=false;clearTimeout(active);render()}}
 render()
}

// Physical source-original challenge cabinet. Layout point and collision are
// separately registered in the lounge so it is reachable by the real walking solver.
function arcadeLoungeLayout(){
 wall(2.6,.55,.96,.72)
 point(2.6,1.8,'Arcade challenges',arcadeMenu,'#9cead8',1.08,1.65)
 points.at(-1).arcadeVenue=true
}
function arcadeLoungeGeometry(){
 const x=2.6,z=.55,c='#9cead8',dark='#243149'
 tile(x,.024,1.55,1.4,.88,'#252b3d');tile(x,.028,1.97,1.28,.07,c)
 block(x,.03,z,.96,.78,.72,'#253249')
 block(x,.81,z,.97,1.04,.72,'#405368')
 block(x,1.85,z,.98,.24,.72,'#b4c4c4')
 block(x,.92,z+.22,.98,.18,.59,'#596f79')
 rect(x,1.22,z+.367,.78,.49,'#15213a')
 for(let j=0;j<2;j++)for(let i=0;i<2;i++)rect(x+(i-.5)*.20,1.32+j*.17,z+.375,.13,.12,(i+j)%2===0?c:'#6e88b9')
 for(let i=0;i<3;i++){tile(x+(i-1)*.17,1.015,z+.43,.10,.105,i===0?'#ffd891':c)}
 rect(x,1.91,z+.377,.89,.12,dark)
 label(x,1.98,z+.383,'CHALLENGE BAY',c,.085,.88,'900')
 rect(x,.16,z+.364,.68,.31,dark)
 label(x,.367,z+.37,'LOCAL ARCADE',c,.075,.64,'900')
 light(x,1.50,z+.39,.36,c,.12)
}
