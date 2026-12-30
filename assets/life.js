'use strict'
cast.push('Pip','Switch','Luma','Nell','Bolt','Rook','Mica','Finch','Tess','Glint')
colors.push('#f9ed94','#7acefa','#fb95b4','#9de679','#e2adff','#ff995a','#d6a5ff','#ffc987','#9ef3cf','#89bfff')
const citizens=[
 ['Kit','Chair of Bad Company','Everyone wants the speaking stick until someone asks a follow-up question.','Could you put the kettle on next time? I want to hear how that story ends.'],
 ['Brass','Bridge keeper','I guard the old bridge. The new one’s got a bypass.','They finally put a sign up for my bridge. It says “No through road.”'],
 ['Dot','End boss','They moved my fight to the tutorial. I have to lose politely now.','I taught somebody to parry yesterday. First time I was proud of losing.'],
 ['Moss','Quiz setter','I can do any accent if the question’s written down.','Got a new round ready. All the answers are types of gravy.'],
 ['June','Night cook','Last orders are at sunrise. After that it’s breakfast.','Same again? I’ve kept your favourite mug out.'],
 ['Vic','Parcel runner','I carry the bits that fall out of save files. Heavy on Sundays.','That parcel you helped with? Somebody finally signed for it.'],
 ['Pip','Botanist','The plants lean towards the high scores. I think it’s the light.','Have a look at the garden fountain. Something’s flowering in there.'],
 ['Switch','Signal engineer','Two trains, one platform. I like a puzzle.','That rattling overhead? I fixed it. This is a different rattle.'],
 ['Luma','Sound engineer','If you can hear me across the hall, the door seal’s gone again.','I saved that bit of silence. It’s got a lovely texture to it.'],
 ['Nell','Night cleaner','Every token in that fountain buys me another ten minutes with the net.','I found your footprint by the arcade. Very distinctive.'],
 ['Bolt','Cabinet repair','A loose button tells you exactly which game people love.','I’ve swapped the springs. Give Signal Rush another go.'],
 ['Rook','Ticket collector','I keep every ticket with a funny destination.','Here’s my best one. Single to Yesterday, valid tomorrow.'],
 ['Mica','Off-duty lounge host','This is where the station clocks off. Leave your high score at the door; there’s a seat for you.','I saved the squashy chair. Somebody finally stopped using it as a coat rack.'],
 ['Finch','Newsreel projectionist','I run the evening newsreel. The projector squeaks when it gets to the funny bits.','The screen is warmed up. I’ve got a fresh reel about the station, not the world outside it.'],
 ['Tess','Maintenance workshop tinkerer','A good repair leaves no spare screws. An interesting repair leaves a very good story.','Found your dropped token under the workbench. It was propping up my toolbox.'],
 ['Glint','Power junction dispatcher','Every cabinet has a place in this junction. Follow the glowing cords if you lose your way.','The late shift is clocking off. I’ve marked a quiet moment on the timetable.']
]
// Pure engine is loaded before this file. The original save key remains stable.
const lifeState=NightLife.state(save,Date.now())
let lifeSecond=-1,lifeArea=null,lifeSignature=''
function syncLife(now=Date.now()){
 const tick=NightLife.advance(lifeState,now)
 if(tick.changed)persist()
 return tick
}
function lifeEvent(id,now=Date.now()){
 syncLife(now)
 if(!NightLife.attend(lifeState,id,now))return false
 persist();return true
}

const tasks=[
 [5,0,'Pick up Vic’s parcel','It’s addressed to the café, but the label says “do not feed after midnight”.'],
 [2,1,'Deliver the parcel','It’s my sourdough starter! Take this spare key over to the garden.'],
 [1,0,'Unlock the greenhouse','The key fits. A tiny envelope under the pot is addressed to the sound engineer.'],
 [5,1,'Hand over the envelope','It’s the missing end of a recording. I owe you one. Tell the club they can start.'],
 [3,0,'Report to the chair','Thanks for helping. We’ve put your name down as an honorary night porter.']
]
function mission(){
 let q=tasks[save.quests]
 if(!q)return
 let room=q[0]
 point(room===2?-3.2:2.25,2.43,q[2],()=>{
  if(q!==tasks[save.quests])return
  panel(q[2]);add('p',q[3])
  save.quests++;award('task'+save.quests,'Errand complete',4)
  if(tasks[save.quests])btn('Head to '+places[tasks[save.quests][0]].name,()=>travel(tasks[save.quests][0]))
  else add('p','The midnight delivery is complete. The porter coat is unlocked.')
  layout()
 },orange,.98,.8)
}
function journal(){
 panel('Night book')
 add('p',save.coins+' tickets   ·   '+save.visits.length+'/'+places.filter(Boolean).length+' venues   ·   '+Object.keys(save.talks).length+'/'+cast.length+' neighbours')
 let q=tasks[save.quests]
 if(q){
  add('small','MIDNIGHT DELIVERY   '+(save.quests+1)+'/5')
  add('p',q[2]+' at '+places[q[0]].name+'.')
  btn('Go to errand',()=>{travel(q[0]);walkTo(points.find(p=>p.name===q[2]))}).className='go'
 }else add('p','✓ Midnight delivery completed')
 syncLife();add('p','Signal Rush best: '+save.bests+'   ·   Scenes heard: '+save.seen.length)
 add('p',lifeState.attended+' event visits · '+lifeState.residents.filter(r=>r.points>=30).length+' friends')
 btn('What’s on',eventsMenu)
 if(typeof appendPassportKeepsake==='function')appendPassportKeepsake()
 if(typeof appendGuestAgendaJournal==='function')appendGuestAgendaJournal()
 if(typeof appendDiscoveryJournal==='function')appendDiscoveryJournal()
 const visitor=NightLife.visitor(lifeState,Date.now());if(visitor)add('p',cast[visitor.i]+(visitor.active?' is visiting Flat 07.':' is coming to Flat 07 shortly.'))
 btn('Invite a neighbour',inviteNeighbour)
 if(typeof appendGuestGalleryJournal==='function')appendGuestGalleryJournal()
 btn('Wardrobe',wardrobe);btn('Station map',mapMenu)
 for(let i=0;i<cast.length;i++)if(save.talks[i]){
  const r=lifeState.residents[i],schedule=NightLife.schedule(i,Date.now(),lifeState),where=schedule.venue
  add('p',cast[i]+' / '+citizens[i][1]+' · '+NightLife.relation(r.points)+' · '+r.chats+' chats · '+(where<0?'on the concourse':places[where]?.name||({8:'Power junction',9:'Off-Duty Lounge',10:'Newsreel Cinema',11:'Maintenance Workshop'}[where]||'around the station'))+' · '+schedule.activity)
 }
}
function inviteNeighbour(){
 panel('Invite to Flat 07');add('p','Invite a familiar neighbour to your apartment. No messages leave this app.')
 const now=Date.now(),v=NightLife.visitor(lifeState,now)
 if(v){add('p',cast[v.i]+(v.active?' is already visiting.':' is on the way.'));return}
 for(let i=0;i<citizens.length;i++){
  const r=lifeState.residents[i],b=btn(cast[i]+(r.points<12?' · Get to know them':' · Invite'),()=>{
   if(NightLife.invite(lifeState,i,Date.now())){persist();note(cast[i]+' will arrive in 15 seconds.');journal()}else inviteNeighbour()
  });b.disabled=r.points<12
 }
}
function lifeSummary(now=Date.now()){return NightLife.summary(lifeState,now)}
const coats=['#fff8e6',rose,sky,ice,'#ffc356']
function wardrobe(){
 panel('Wardrobe')
 add('p','Pick a coat. Your total tickets unlock colours.')
 ;['Snow','Raspberry','Lagoon','Mint','Night porter'].forEach((s,i)=>{
  let unlocked=i===4?save.quests===5:(typeof keepsakeLifetimeTickets==='function'?keepsakeLifetimeTickets():save.coins)>=i*4
  let b=btn((save.coat===i?'✓ ':'')+s+(unlocked?'':i===4?' · Finish delivery':' · '+i*4+' tickets'),()=>{save.coat=i;persist();back()})
  b.disabled=!unlocked;b.style.borderColor=coats[i]
 })
}
function talk(i){
 let [name,job,a,b]=citizens[i]
 const now=Date.now();syncLife(now)
 const r=lifeState.residents[i],n=Math.max(save.talks[i]||0,r.chats),context=NightLife.context(lifeState,i,now,area)
 panel(name);add('small',job.toUpperCase())
 const speech=n===0?a:n===1?b:i>=12?(typeof districtResidentLine==='function'?districtResidentLine(i,n,context):(n%2?b:a)):typeof residentLine==='function'?residentLine(i,n,context):(n%2?b:a)
 add('p',speech)
 NightLife.chat(lifeState,i,now);save.talks[i]=r.chats;persist();award('friend'+i,'Met '+name,2)
 add('small',NightLife.relation(r.points)+' · '+r.metDays+' visit day'+(r.metDays===1?'':'s'))
 if(i<5)btn('Listen in',()=>join(i<3?0:1))
 if(i===10)btn('Play Signal Rush',rush)
 if(i===8)btn('Sound booth',booth)
 btn('See you later',back)
}
// Authored room seat anchors first, then safe floor positions. These are virtual
// neighbours, not collision obstacles. Always respect the existing walkable grid.
const lifeSeats=[
 [[1.55,-3.37],[-4,2.33]], [[-2.33,-1.42],[3.8,1.1]], [[-4.08,.31],[.28,-3.52]],
 [[0,-2.46],[-2.03,-2.22],[2.03,-2.22]], [[-2.32,-.85]], [[1.33,-3.77]], [[2.9,1.2],[-2.6,2.1]],[],[],
 [[-1.7,2.2],[1.7,2.2]], [[-.7,2.8],[.7,2.8],[-5.9,3.4],[5.9,3.4]], [[-1.7,2.2],[1.7,2.2]]
]
function lifeRosterKey(roster){return roster.map(r=>area===8?r.i+':'+r.transit+':'+r.from+':'+r.to:r.i).join(',')}
function populate(now=Date.now()/1000){
 const at=Math.floor(now*1000),sameRoom=lifeArea===area;syncLife(at)
 const roster=area===7?[]:NightLife.roster(area,at,lifeState)
 lifeArea=area;lifeSecond=Math.floor(now);lifeSignature=lifeRosterKey(roster)
 const old=actors,tracked=target&&old.includes(target)?{x:target.x,z:target.z,walk:target.walk}:null;actors=[]
 function place(i,x,z,travel=null){const a=old.find(q=>q.i===i)||{i,action:()=>talk(i),name:cast[i],reach:1.26,col:colors[i]};Object.assign(a,{x,z,walk:false,angle:0,travel});actors.push(a)}
 if(area===7){place(11,-2.9,-1.9);place(7,2.9,-1.9);return}
 if(area<0){for(const r of roster){const q=NightLife.position(r,at);if(q)place(r.i,q.x,q.z,r)}if(target&&old.includes(target)&&!actors.includes(target)){halt();note('That neighbour has moved on. Check the night book.')}return}
 if(area===8){
  for(const r of roster){const q=r.transit?NightLife.position(r,at):NightLife.districtIdle(r.i);if(q&&clear(q.x,q.z)){place(r.i,q.x,q.z,r);Object.assign(actors.at(-1),q)}}
  if(tracked&&(!actors.includes(target)||(!tracked.walk&&target.walk)||Math.hypot(target.x-tracked.x,target.z-tracked.z)>.01)){halt();note('That neighbour is on the move. Meet them near their destination.')}
  return
 }
 const used=[];const candidates=[...(lifeSeats[area]||[])]
 for(let z of [-3.8,-1.8,.8,2.4,3.8])for(let x of [-6.2,-4.4,-2.6,.0,2.6,4.4,6.2])candidates.push([x,z])
 const fits=([x,z])=>clear(x,z)&&used.every(p=>Math.hypot(p[0]-x,p[1]-z)>1.15)&&points.every(p=>Math.hypot(p.x-x,p.z-z)>.78)
 // Reserve existing same-venue poses first: arrival/departure of another
 // resident must never teleport this one or invalidate a pending walk target.
 const retained=new Set()
 if(sameRoom)for(const r of roster){
  const previous=old.find(a=>a.i===r.i)
  if(previous&&fits([previous.x,previous.z])){used.push([previous.x,previous.z]);place(r.i,previous.x,previous.z);retained.add(r.i)}
 }
 for(const r of roster){
  if(retained.has(r.i))continue
  const choice=candidates.find(fits)
  if(choice){used.push(choice);place(r.i,...choice)}
 }
 if(tracked&&(!actors.includes(target)||Math.hypot(target.x-tracked.x,target.z-tracked.z)>.01)){halt();note('That neighbour has moved on. Check the night book.')}
}
function commute(now){
 if(area===7)return
 const at=Math.floor(now*1000),second=Math.floor(now)
 if(area!==lifeArea||second!==lifeSecond){
  syncLife(at)
  const roster=NightLife.roster(area,at,lifeState),signature=lifeRosterKey(roster)
  if(area!==lifeArea||signature!==lifeSignature)populate(now)
  else{lifeSecond=second;if(area<0||area===8)for(const a of actors)a.travel=roster.find(r=>r.i===a.i)}
 }
 if(area<0||area===8)for(const a of actors){const q=NightLife.position(a.travel,at);if(q)Object.assign(a,q)}
}
function robot(x,z,i,angle,step,walk){
 let col=i<0?coats[save.coat]:colors[i],sway=walk?sin(step):0,bob=walk?Math.abs(sway)*.065:sin(t*2.7+i)*.017
 shiftX=x;shiftZ=z
 pillar(0,.046,0,.42,0,'#242038',10)
 if(i>=0&&portraits[i]){shiftX=shiftZ=0;return}
 const sign=sin(angle),dir=cos(angle)
 for(let s of [-1,1]){
  let leg=s*sway*.145
  block(s*.127+leg*sign,.055+Math.max(0,leg)*.65,leg*dir,.202,.31,.255,navy)
  block(s*.127+leg*sign,.051+Math.max(0,leg)*.65,leg*dir+.052,.215,.105,.313,'#111627')
  block(s*.3,.41+bob-s*sway*.09,-leg*dir,.136,.32,.212,col)
  block(s*.3,.36+bob-s*sway*.09,-leg*dir,.139,.116,.217,navy)
 }
 block(0,.3+bob,0,.486,.5,.35,col)
 block(0,.31+bob,0,.503,.087,.37,navy)
 rect(0,.44+bob,.18,.037,.3,navy)
 rect(.115,.57+bob,.182,.074,.059,brass)
 block(0,.77+bob,0,.33,.12,.32,'#a24a52')
 block(0,.86+bob,0,.64,.53,.492,col)
 block(0,.929+bob,.228,.579,.314,.1,'#101632')
 for(let s of [-1,1])rect(s*.127+sign*.06,1.018+bob,.283,.057,(t+i*.9)%5<.095?.025:.12,ice)
 block(0,.856+bob,0,.53,.04,.51,navy)
 if(i===1||i===3||i===6){
  for(let s of [-1,1])pillar(s*.216,1.39+bob,0,.096,.221,col,5,.035)
 }else if(i===2||i===5||i===10){
  pillar(0,1.39+bob,0,.023,.19,navy);block(0,1.55+bob,0,.11,.11,.11,rose)
 }else if(i===0||i===4||i===11||i<0){
  block(0,1.356+bob,.042,.756,.075,.64,navy)
  block(0,1.43+bob,0,.538,.125,.412,col)
  block(0,1.445+bob,.208,.53,.044,.024,brass)
 }else for(let s of [-1,1])block(.34*s,1+bob,0,.12,.25,.33,navy)
 shiftX=shiftZ=0
}
function movingParts(){
 shimmer()
 if(area===8&&typeof powerJunctionMotion==='function')powerJunctionMotion()
 if(area<0)tram();else if(area===7)movingRail()
 if(area===5)for(let j=0;j<33;j++)rect(-2.56+j*.16,1.63,-5.91,.082,.25+.72*Math.abs(sin(j*.58+t*2.7)),j%4===0?rose:ice)
 if(area===1)for(let j=0;j<20;j++){
  let u=(t*.68+j*.17)%1
  pillar(cos(j*4)*u,1.44+1.54*u-2.3*u*u,-2.15+sin(j*4)*u,.046,.069,ice,4)
 }
 if(typeof ambientStationRender==='function')ambientStationRender()
 for(let a of actors)if(typeof drawStationHuman!=='function'||!drawStationHuman(a.x,a.z,a.i,a.angle,t*8+a.i,a.walk))robot(a.x,a.z,a.i,a.angle,t*8+a.i,a.walk)
 if(typeof drawStationHuman!=='function'||!drawStationHuman(player.x,player.z,-1,heading,stride,speed>.001))robot(player.x,player.z,-1,heading,stride,speed>.001)
 rim(player.x,.055,player.z,.476,.036,ice,18)
 if(paths.length){
  for(let i=1;i<paths.length;i+=2)tile(paths[i].x,.058,paths[i].z,.088,.088,ice)
  let p=paths.at(-1);rim(p.x,.05,p.z,.26,.03,cream,12)
 }
 for(let p of points){
  if(area>=0&&p.sign<2.25&&p.name!=='Central'){
   rim(p.x,.055,p.z,.45,.032,p.col,16)
   if(p.name===tasks[save.quests]?.[2])block(p.x,.42+.088*sin(t*3),p.z,.31,.31,.31,orange)
  }
 }
}
function drawSprites(){
 pen.imageSmoothingEnabled=false
 for(let a of actors){
  let [u,v,k]=project(a.x,0,a.z)
  if(portraits[a.i])pen.drawImage(portraits[a.i],u-.82*k,v-1.64*k,1.64*k,1.64*k)
 }
}

