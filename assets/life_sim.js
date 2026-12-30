'use strict'
// Offline, original station residents. No timers, network or background jobs.
const NightLife=(()=>{
 const SLOT=90000,DAY=86400000,TRANSIT=12000,MAX_CATCHUP=7*DAY,MAX_CHAT=1000000
 const pattern=[ // distinct resident timetables, 12-minute station cycle
  [3,3,2,3,6,3,1,3], [3,3,1,0,3,2,3,6], [3,4,3,2,3,1,6,3],
  [2,2,3,2,4,2,6,2], [2,2,2,6,2,2,1,2], [5,0,2,5,1,0,3,6],
  [1,1,2,6,1,5,1,3], [0,5,0,4,0,1,2,0], [5,5,2,4,5,3,6,5],
  [1,4,0,2,1,3,6,5], [4,4,5,4,2,0,6,4], [0,0,2,5,0,3,4,0],
  [9,9,10,9,11,9,8,10], [10,10,9,10,11,8,10,9], [11,11,8,11,9,10,11,8], [8,8,9,8,10,11,8,9]
 ]
 const work=[3,3,3,2,2,5,1,0,5,1,4,0,9,10,11,8]
 // Actual power-junction entrances coordinated with district layout. Four
 // district offsets are separated by 20 s, longer than the 12 s transit.
 const doors={9:[-6.4,3.5],10:[0,3.5],11:[6.4,3.5]}
 const idleX=[-5.5,-1.8,1.8,5.5]
 const districtIdle=i=>i>=12&&i<16?{x:idleX[i-12],z:-.9,walk:false,angle:0}:null
 const plans=[
  {id:'circle',name:'Bad Company support circle',venue:3,period:480000,offset:0,duration:175000},
  {id:'cafe',name:'Midnight café table',venue:2,period:360000,offset:30000,duration:160000},
  {id:'quiz',name:'Moss’s pub quiz',venue:2,period:600000,offset:120000,duration:155000},
  {id:'advice',name:'Neighbour advice circle',venue:3,period:540000,offset:220000,duration:140000},
  {id:'garden',name:'Winter Garden flower watch',venue:1,period:480000,offset:240000,duration:150000},
  {id:'arcade',name:'Arcade challenge',venue:4,period:420000,offset:110000,duration:145000},
  {id:'sound',name:'Quiet listening hour',venue:5,period:510000,offset:295000,duration:130000}
 ]
 const mod=(n,m)=>((n%m)+m)%m
 const safe=(n,d=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):d
 const clock=n=>safe(n,0,8640000000000000)
 const bounded=(x,max=100)=>safe(x,0,max)
 function schedule(i,now,s=null){
  const p=pattern[i];if(!p)return null
  const shifted=clock(now)+(i<12?(i*7913)%SLOT:4000+(i-12)*20000),phase=Math.floor(shifted/SLOT),into=mod(shifted,SLOT),from=p[mod(phase-1,p.length)],to=p[mod(phase,p.length)]
  const transit=from!==to&&into<TRANSIT
  const invite=s?.invite
  if(invite&&invite.i===i&&clock(now)>=invite.arrives&&clock(now)<invite.end&&s.lastSeen<invite.end)return {i,venue:6,from,to:6,transit:false,depart:invite.arrives,arrive:invite.arrives,next:invite.end,activity:'visiting Flat 07 by invitation'}
  const activity=transit?(from===work[i]?'clocking off and commuting':'walking between venues'):to===work[i]?'on shift':to===6?'visiting Flat 07':to===2?'having a café break':to===3?'meeting neighbours':to===9?'relaxing after work':to===10?'watching the newsreel':to===11?'visiting the workshop':'off-duty social time'
  return {i,venue:transit?(i<12?-1:8):to,from,to,transit,depart:clock(now)-into,arrive:clock(now)-into+TRANSIT,next:clock(now)-into+SLOT,activity}
 }
 function roster(area,now,s=null){return pattern.map((_,i)=>schedule(i,now,s)).filter(r=>r.venue===area)}
 function position(r,now){
  if(!r||!r.transit)return null
  const f=Math.min(1,Math.max(0,(clock(now)-r.depart)/TRANSIT))
  let pts
  if(r.i>=12){
   const idle=districtIdle(r.i);const [ax,az]=r.from===8?[idle.x,idle.z]:doors[r.from], [bx,bz]=r.to===8?[idle.x,idle.z]:doors[r.to]
   // Stay on the verified central aisle (z=.4), and approach the actual portals.
   const route=[[ax,az],[ax,.4],[bx,.4],[bx,bz]];const lengths=[];let total=0
   for(let k=1;k<route.length;k++){total+=Math.hypot(route[k][0]-route[k-1][0],route[k][1]-route[k-1][1]);lengths.push(total)}
   if(total<.001)return {x:ax,z:az,walk:false,angle:0}
   pts=[[0,ax,az]];for(let k=1;k<route.length;k++)if(lengths[k-1]>pts.at(-1)[0]*total+1e-6)pts.push([lengths[k-1]/total,...route[k]])
  }else{
   const a=(r.from-3)*8,b=(r.to-3)*8,lane=.7+(r.i%4)*.62
   pts=[[0,a,-3.05],[.18,a,lane],[.82,b,lane],[1,b,-3.05]]
  }
  let k=1;while(k<pts.length-1&&f>pts[k][0])k++
  const [u,x,z]=pts[k-1],[v,y,w]=pts[k],d=(f-u)/(v-u)
  return {x:x+(y-x)*d,z:z+(w-z)*d,walk:true,angle:Math.atan2(y-x,w-z)}
 }
 function agenda(now){return plans.map(p=>{
  const cycle=Math.floor((clock(now)-p.offset)/p.period),start=cycle*p.period+p.offset,end=start+p.duration,active=clock(now)>=start&&clock(now)<end&&cycle>=0
  const next=active?start:start+p.period
  return {id:p.id,name:p.name,venue:p.venue,active,cycle,start:next,end:active?end:next+p.duration,remaining:Math.max(0,(active?end:next)-clock(now))}
 })}
 function relation(n){return n>=60?'Close friend':n>=30?'Friend':n>=12?'Familiar':'New neighbour'}
 function state(save,now){
  const at=clock(now),old=save.life&&save.life.schema===1?save.life:{},entries=Array.isArray(old.residents)?old.residents:[]
  const residents=pattern.map((_,i)=>{
   const r=entries[i]||{},legacy=safe(save.talks?.[i],0,MAX_CHAT)
   return {chats:Math.max(legacy,safe(r.chats,0,MAX_CHAT)),points:bounded(r.points===undefined?Math.min(24,legacy*2):r.points),lastSeen:clock(r.lastSeen),lastDay:Number.isInteger(r.lastDay)&&r.lastDay>=0?r.lastDay:-1,metDays:safe(r.metDays,0,365000),streak:safe(r.streak,0,365000),todayChats:safe(r.todayChats,0,3)}
  })
  const eventLast={};for(const p of plans){const n=old.eventLast?.[p.id];if(Number.isInteger(n)&&n>=0)eventLast[p.id]=n}
  const result={schema:1,lastSeen:Math.min(at,clock(old.lastSeen)||at),lastSlot:safe(old.lastSlot,Math.floor(at/SLOT)),observedMinutes:safe(old.observedMinutes,0,1e9),residents,eventLast,attended:safe(old.attended,0,1e9),recent:Array.isArray(old.recent)?old.recent.filter(q=>q&&plans.some(p=>p.id===q.id)&&Number.isInteger(q.cycle)&&q.cycle>=0&&Number.isFinite(q.at)).slice(-32).map(q=>({id:q.id,cycle:q.cycle,at:clock(q.at)})):[]}
  // Retain monotonic wall-clock anchors on clock rollback; never mint catch-up rewards.
  if(clock(old.lastSeen)>at)result.lastSeen=clock(old.lastSeen)
  result.lastAccounted=Math.min(result.lastSeen,clock(old.lastAccounted)||result.lastSeen)
  const invitation=old.invite
  result.invite=invitation&&Number.isInteger(invitation.i)&&invitation.i>=0&&invitation.i<pattern.length&&Number.isFinite(invitation.arrives)&&Number.isFinite(invitation.end)&&invitation.end>invitation.arrives&&invitation.end-invitation.arrives===180000?{i:invitation.i,arrives:clock(invitation.arrives),end:clock(invitation.end)}:null
  if(result.invite&&result.invite.end<=Math.max(at,result.lastSeen))result.invite=null
  save.life=result;return result
 }
 function advance(s,now){
  const at=clock(now),slot=Math.floor(at/SLOT)
  // Expire against the monotonic observed anchor before the slot guard.
  // Persist even if expiry falls in the same 90s slot as the last observation.
  const expired=!!(s.invite&&s.invite.end<=Math.max(at,s.lastSeen))
  if(expired)s.invite=null
  if(at<s.lastSeen)return {changed:expired,elapsedMinutes:0,slots:0}
  // Track live wall-clock progression even inside a slot, but persist/account
  // only on slot boundaries or explicit gameplay/expiry changes.
  s.lastSeen=at
  if(slot<=s.lastSlot)return {changed:expired,elapsedMinutes:0,slots:0}
  const elapsedMinutes=Math.floor(Math.min(MAX_CATCHUP,at-(s.lastAccounted??at))/60000),slots=slot-s.lastSlot
  s.observedMinutes=Math.min(1e9,s.observedMinutes+elapsedMinutes);s.lastAccounted=at;s.lastSlot=slot
  return {changed:true,elapsedMinutes,slots}
 }
 function context(s,i,now,venue){
  const r=s.residents[i];if(!r)return {}
  return {level:relation(r.points),metDays:r.metDays,streak:r.streak,lastSeen:r.lastSeen,venue,attended:s.attended,relationship:r.points,missedMinutes:r.lastSeen?Math.floor(Math.max(0,Math.min(MAX_CATCHUP,clock(now)-r.lastSeen))/60000):0}
 }
 function chat(s,i,now){
  const r=s.residents[i];if(!r)return null
  const at=Math.max(clock(now),r.lastSeen),day=Math.floor(at/DAY),newDay=day>r.lastDay
  if(newDay){r.metDays=Math.min(365000,r.metDays+1);r.streak=r.lastDay===day-1?Math.min(365000,r.streak+1):1;r.lastDay=day;r.todayChats=0;r.points=Math.min(100,r.points+3)}
  if(r.todayChats<3){r.todayChats++;r.points=Math.min(100,r.points+1)}
  r.chats=Math.min(MAX_CHAT,r.chats+1);r.lastSeen=at;return r
 }
 function invite(s,i,now){
  const at=clock(now),r=s.residents[i]
  if(!r||r.points<12||s.invite&&s.invite.end>at||at<s.lastSeen)return false
  s.invite={i,arrives:at+15000,end:at+195000};return true
 }
 function visitor(s,now){
  const at=clock(now),v=s?.invite
  if(!v||Math.max(at,s.lastSeen)>=v.end)return null
  return {i:v.i,active:at>=v.arrives,remaining:(at>=v.arrives?v.end:v.arrives)-at}
 }
 function summary(s,now){
  const active=agenda(now).filter(p=>p.active),next=agenda(now).filter(p=>!p.active).sort((a,b)=>a.remaining-b.remaining)[0]||null
  const residents=pattern.map((_,i)=>schedule(i,now,s))
  return {active,next,residents,working:residents.filter(r=>r.activity==='on shift').length,commuting:residents.filter(r=>r.transit).length,visitor:visitor(s,now),attended:s.attended,friends:s.residents.filter(r=>r.points>=30).length}
 }
 function attend(s,id,now){
  if(clock(now)<s.lastSeen)return false
  const event=agenda(now).find(q=>q.id===id&&q.active)
  if(!event||event.cycle<=(s.eventLast[id]??-1))return false
  s.eventLast[id]=event.cycle;s.attended=Math.min(1e9,s.attended+1);s.recent.push({id,cycle:event.cycle,at:clock(now)});if(s.recent.length>32)s.recent.shift();return true
 }
 return Object.freeze({SLOT,DAY,TRANSIT,schedule,roster,position,agenda,state,advance,context,chat,attend,relation,invite,visitor,summary,districtIdle})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=NightLife
