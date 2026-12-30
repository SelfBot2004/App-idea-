'use strict'
// Original, voluntary station discoveries and visible apartment keepsakes.
// No emulator reads, achievement inference, currency purchases, timers or grind.
const StationDiscovery=(()=>{
 const KEY='nightshift-discoveries-v1',ROOM=12
 const ITEMS=Object.freeze([
  Object.freeze({id:'route-tag',area:8,x:-3.35,z:2.0,name:'Forgotten route tag',keepsake:'Route desk token',colour:'#e5c47d',hint:'Power Junction · something brass beside the front cable stripe.',story:'A retired junction porter left a route tag marked “one more cup”. It makes a small desk token for your flat.'}),
  Object.freeze({id:'coaster',area:9,x:-2.6,z:-.48,name:'Unclaimed coaster',keepsake:'Midnight woven rug',colour:'#e8b698',hint:'Off-Duty Lounge · the quiet booth has a spare coaster.',story:'Someone stitched a little woven pattern onto the coaster. The lounge host left its matching small rug for Flat 07.'}),
  Object.freeze({id:'ticket',area:10,x:.9,z:2.6,name:'Old cinema ticket',keepsake:'Late Edition poster',colour:'#c9b2f1',hint:'Newsreel Cinema · look beside the rear end of the centre aisle.',story:'A ticket for “The Late Edition”, an original station film. There is a spare miniature poster for your wall.'}),
  Object.freeze({id:'ledger',area:11,x:-3.4,z:-.4,name:'Workshop ledger',keepsake:'Amber desk lamp',colour:'#f6c777',hint:'Maintenance Workshop · check the old ledger at the west workbench.',story:'The ledger lists a spare meeting room behind the old east wall panel. Its last page says visitors are welcome. A little amber lamp has been left for your flat.'}),
  Object.freeze({id:'club-pennant',area:12,x:0,z:-.45,name:'Club table keepsake',keepsake:'Last Bell pennant',colour:'#a4e7cf',hint:'Follow the workshop ledger’s clue to the quiet door.',story:'The Last Bell Club left a small pennant for anyone who finds a seat. Hang it in Flat 07 if you like. Nothing more is required.'})
 ])
 const IDS=new Set(ITEMS.map(q=>q.id))
 const empty=()=>({schema:1,found:[],placed:[],lantern:'amber'})
 function decode(raw){
  if(raw===null||raw===undefined)return empty()
  if(typeof raw!=='string'||raw.length>4096)throw Error('Invalid discovery record')
  const a=JSON.parse(raw)
  if(!a||a.schema!==1||!Array.isArray(a.found)||!Array.isArray(a.placed)||a.found.length>ITEMS.length||a.placed.length>ITEMS.length||!['amber','violet'].includes(a.lantern))throw Error('Invalid discovery record')
  const f=new Set(a.found),p=new Set(a.placed)
  if(f.size!==a.found.length||p.size!==a.placed.length||a.found.some(q=>!IDS.has(q))||a.placed.some(q=>!f.has(q))||f.has('club-pennant')&&!f.has('ledger'))throw Error('Invalid discovery record')
  return {schema:1,found:[...f],placed:[...p],lantern:a.lantern}
 }
 function read(storage){try{return {state:decode(storage.getItem(KEY))}}catch(e){return {error:'The discovery notebook could not be read. Your previous data has not been erased.'}}}
 function commit(storage,state){
  try{const raw=JSON.stringify(state);decode(raw);storage.setItem(KEY,raw);return {state}}catch(e){return {error:'The discovery notebook could not be saved. No new keepsake or decoration was recorded.'}}
 }
 const unlocked=s=>!!s&&s.found.includes('ledger')
 function claim(storage,id){
  const r=read(storage);if(r.error)return r
  const state=r.state
  if(!IDS.has(id)||id==='club-pennant'&&!unlocked(state))return {error:'This discovery is not available.'}
  if(state.found.includes(id))return {state,added:false}
  const saved=commit(storage,{...state,found:[...state.found,id]});return saved.error?saved:{...saved,added:true}
 }
 function place(storage,id,on){
  const r=read(storage);if(r.error)return r
  const state=r.state
  if(!IDS.has(id)||!state.found.includes(id)||typeof on!=='boolean')return {error:'Find this keepsake before placing its decoration.'}
  const next=on?[...new Set([...state.placed,id])]:state.placed.filter(q=>q!==id)
  if(next.length===state.placed.length&&next.every((q,i)=>q===state.placed[i]))return {state,changed:false}
  const saved=commit(storage,{...state,placed:next});return saved.error?saved:{...saved,changed:true}
 }
 function lantern(storage){
  const r=read(storage);if(r.error)return r
  if(!unlocked(r.state))return {error:'The club room is not available.'}
  return commit(storage,{...r.state,lantern:r.state.lantern==='amber'?'violet':'amber'})
 }
 return Object.freeze({KEY,ROOM,ITEMS,empty,decode,read,claim,place,unlocked,lantern})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=StationDiscovery
function discoveryStorage(){try{return window.localStorage}catch(e){return null}}
let discoveryState=StationDiscovery.empty()
let discoveryError=''
function discoveryReload(){
 const r=StationDiscovery.read(discoveryStorage())
 if(r.state){discoveryState=r.state;discoveryError='';return true}
 discoveryError=r.error;return false
}
if(typeof window!=='undefined')discoveryReload()
const discoveryDoorPoint=Object.freeze({x:6.65,z:2.8})
const discoveryExitPoint=Object.freeze({x:0,z:4.0})
const discoveryRoom=StationDiscovery.ROOM
if(typeof places!=='undefined')places[discoveryRoom]={name:'Last Bell Club',col:'#a4e7cf',action:'A quiet room via the workshop',x:0,secret:true,use:()=>discoveryNotebook()}
function discoveryFound(id){return discoveryState.found.includes(id)}
function discoveryPlaced(id){return discoveryState.placed.includes(id)}
function discoveryDoorOpen(){return StationDiscovery.unlocked(discoveryState)}
function discoveryNear(id){
 if(typeof points==='undefined'||typeof player==='undefined')return false
 const p=points.find(q=>q.discoveryId===id)
 return !!p&&dist(player,p)<=1.22
}
function discoveryAddPoint(x,z,name,id,action,col,reach=1.2,sign=.65){
 point(x,z,name,action,col,reach,sign);points.at(-1).discoveryId=id
}
// Called after normal room points, before nav grid construction; no new
// obstacles in existing areas. Existing route/near/touch/controller mechanics
// handle every discovery exactly like a physical station interaction.
function discoveryAppendPoints(room){
 for(const q of StationDiscovery.ITEMS.filter(q=>q.area===room&&room!==discoveryRoom)){
  discoveryAddPoint(q.x,q.z,discoveryFound(q.id)?q.name+' · found':q.name,q.id,()=>discoveryInspect(q.id),q.colour)
 }
 if(room===11){
  discoveryAddPoint(discoveryDoorPoint.x,discoveryDoorPoint.z,discoveryDoorOpen()?'Quiet door':'Faded wall panel','club-door',discoveryDoorAction,discoveryDoorOpen()?'#a4e7cf':'#788aa0',1.2,1.1)
 }
}
function discoveryRoomLayout(room){
 if(room!==discoveryRoom)return false
 bounds=[-5.5,5.5,-4.1,4.4]
 // Bench envelopes and low central table match the actual authored geometry.
 for(const x of [-4.15,4.15])wall(x,-.3,1.85,2.7)
 wall(0,-1.65,1.6,1.2)
 discoveryAddPoint(discoveryExitPoint.x,discoveryExitPoint.z,'Workshop return','club-exit',()=>travel(11),'#a4e7cf',1.12,.55)
 const q=StationDiscovery.ITEMS.find(item=>item.id==='club-pennant')
 discoveryAddPoint(q.x,q.z,discoveryFound(q.id)?q.name+' · found':q.name,q.id,()=>discoveryInspect(q.id),q.colour,1.15,1)
 discoveryAddPoint(-2.3,1.55,'Table lantern','club-lantern',discoveryToggleLantern,'#f2bf78',1.1,.65)
 return true
}
function discoveryPermitTravel(next){
 // Both sides of the hidden doorway are physically walkable; an Express,
 // direct menu call or wrong room may never bypass the approach/clue.
 if(next===discoveryRoom){
  if(area===11&&discoveryNear('club-door')&&discoveryReload()&&discoveryDoorOpen())return true
  note('Find the workshop clue, then walk to the quiet door.');return false
 }
 if(area===discoveryRoom){
  if(next===11&&discoveryNear('club-exit'))return true
  note('Walk to the workshop return door first.');return false
 }
 return true
}
function discoveryArrival(old,next){
 if(old===discoveryRoom&&next===11)return {x:6.3,z:2.8}
 if(next===discoveryRoom)return {x:0,z:3.2}
 return null
}
function discoveryWalkExit(){
 if(area!==discoveryRoom)return false
 const p=points.find(q=>q.discoveryId==='club-exit')
 if(p)walkTo(p);else note('Workshop return is unavailable.')
 return true
}
function discoveryWalkToClub(){
 if(area===discoveryRoom){discoveryWalkExit();return}
 if(area===11){const p=points.find(q=>q.discoveryId==='club-door');if(p)walkTo(p);return}
 visit(11)
}
function discoveryDoorAction(){
 if(area!==11||!discoveryNear('club-door'))return note('Walk to the panel first.')
 if(discoveryReload()&&discoveryDoorOpen()){travel(discoveryRoom);return}
 panel('Faded wall panel')
 add('p',discoveryError||'The old door has a hand-painted lantern mark. A note in the workshop ledger might explain where it leads.')
 btn('Leave it for now',back)
}
function discoveryInspect(id){
 const item=StationDiscovery.ITEMS.find(q=>q.id===id)
 if(!item||area!==item.area||!discoveryNear(id)){note('Walk to the keepsake first.');return}
 const r=StationDiscovery.claim(discoveryStorage(),id)
 if(r.state){discoveryState=r.state;discoveryError='';layout();bake();if(typeof choose==='function')choose()}
 else discoveryError=r.error
 panel(item.name)
 add('small','ORIGINAL STATION DISCOVERY / OPTIONAL')
 add('p',item.story)
 if(r.error){add('p',r.error).setAttribute('role','status')}
 else{
  add('h3',r.added?'Keepsake unlocked':'Already in your notebook')
  add('p',item.keepsake+' can be placed or removed at your Flat 07 collection shelf. No tickets needed.')
  if(id==='ledger')add('p','The faded east wall panel is now a quiet door. Walk there when you feel like exploring.')
  if(id==='club-pennant')add('p','Enjoy the little club, or use the workshop return near the entrance. You can come back anytime.')
 }
 btn('Back to room',back).className='go'
 btn('Discovery notebook',discoveryNotebook)
}
function discoveryToggleLantern(){
 if(area!==discoveryRoom||!discoveryNear('club-lantern'))return note('Walk to the lantern switch first.')
 const r=StationDiscovery.lantern(discoveryStorage())
 if(r.error){note(r.error);return}
 discoveryState=r.state;discoveryError='';bake();note(discoveryState.lantern==='amber'?'The club glows amber.':'The club glows violet.')
}
function discoveryCard(root=body){const d=add('div','',root);d.className='discovery-card';return d}
function discoveryStatus(msg,root=body){const p=add('p',msg,root);p.setAttribute('role','status');p.className='discovery-status';return p}
function discoveryNotebook(){
 discoveryReload();panel('Station discoveries')
 add('small','A FEW SMALL SECRETS / NO GRIND')
 add('p',discoveryState.found.length+' / '+StationDiscovery.ITEMS.length+' original keepsakes found · '+discoveryState.placed.length+' decorations on display in Flat 07.')
 add('p','Explore the marked objects whenever you like. Each keepsake is added once; no repeating a task, no timed streak and no emulator achievements are involved.')
 if(discoveryError)discoveryStatus(discoveryError)
 const grid=add('div','');grid.className='discovery-grid'
 for(const item of StationDiscovery.ITEMS){
  const card=discoveryCard(grid),found=discoveryFound(item.id)
  card.style.setProperty('--discovery-accent',item.colour)
  add('small',found?'FOUND':'HINT',card);add('h3',found?item.keepsake:item.name==='Club table keepsake'?'A quiet room':item.name,card)
  add('p',found?(discoveryPlaced(item.id)?'On display in Flat 07':'Available to place at your Flat 07 shelf'):item.hint,card)
 }
 if(discoveryDoorOpen())add('p','A quiet room is accessible through the east wall of Maintenance Workshop. It has a physical return door.')
 if(area===discoveryRoom)btn('Return to room',back).className='go'
 else btn('Station map',mapMenu)
 btn('Night book',journal)
}
function appendDiscoveryJournal(){
 add('p',discoveryState.found.length+' station discoveries · '+discoveryState.placed.length+' apartment decorations')
 btn('Discovery notebook',discoveryNotebook)
}
function discoveryAtShelf(){
 if(area!==6)return false
 const p=points.find(q=>q.name==='Collection shelf')
 return !!p&&dist(player,p)<=1.22
}
function appendDiscoveryShelf(){
 add('h3','Found decorations')
 add('p',discoveryState.found.length+' unlocked · '+discoveryState.placed.length+' on display · no tickets needed.')
 if(discoveryAtShelf())btn('Decorate Flat 07',discoveryDecorMenu)
 else add('p','Walk to the actual collection shelf in Flat 07 to place decorations.')
 if(typeof appendKeepsakeExchange==='function')appendKeepsakeExchange()
}
function discoveryDecorMenu(msg=''){
 if(!discoveryAtShelf()){note('Walk to the Flat 07 collection shelf first.');return}
 discoveryReload();panel('Decorate Flat 07')
 add('p','Place or remove the original decorations you discovered. Their artwork appears in the actual room when you close this panel. No purchases or lost keepsakes.')
 if(discoveryError||msg)discoveryStatus(discoveryError||msg)
 const grid=add('div','');grid.className='discovery-grid'
 for(const item of StationDiscovery.ITEMS){
  const card=discoveryCard(grid);card.style.setProperty('--discovery-accent',item.colour)
  add('h3',item.keepsake,card)
  if(!discoveryFound(item.id)){add('p','Not discovered yet.',card);continue}
  const placed=discoveryPlaced(item.id)
  add('small',placed?'ON DISPLAY':'UNLOCKED',card)
  const b=add('button',(placed?'Remove ':'Place ')+item.keepsake,card);b.className=placed?'':'go'
  const current=token
  b.onclick=()=>{
   if(!dlg.open||token!==current||!document.contains(b)||!discoveryAtShelf())return
   const r=StationDiscovery.place(discoveryStorage(),item.id,!placed)
   if(r.error){discoveryDecorMenu(r.error);return}
   discoveryState=r.state;discoveryError='';bake()
   discoveryDecorMenu(placed?'Decoration removed; keepsake retained.':'Decoration placed in Flat 07.')
  }
 }
 btn('View room',back).className='go'
 btn('Collection shelf',collectionShelf)
}
// Original visual geometry only; props on existing surfaces/flat floor plates
// never introduce untracked collision. The secret room has explicit furniture
// collision envelopes in discoveryRoomLayout above.
function discoveryClubArchitecture(room){
 if(room!==discoveryRoom)return false
 const c=discoveryState.lantern==='amber'?'#ffd18b':'#c7b0fa'
 powerRoomShell(12,9,'#453c50',c)
 // Rounded original title and low wall art, not an external image.
 block(0,3.1,-4.14,7.0,.82,.28,navy)
 rect(0,3.17,-3.98,6.8,.045,c);label(0,3.6,-3.96,'LAST BELL CLUB',c,.38,6.4,'900')
 rect(0,1.68,-4.28,4.7,.84,'#382d42');label(0,2.15,-4.26,'THE LAST CHAIR IS ALWAYS FREE',cream,.21,4.36,'750')
 tile(0,.026,.7,5.0,5.7,'#5d3f58')
 for(let z=-1.95;z<3.35;z+=.42){tile(2.37,.03,z,.055,.29,c);tile(-2.37,.03,z,.055,.29,c)}
 for(const s of [-1,1]){
  const x=s*4.15
  block(x,.02,-.3,1.8,.36,2.68,navy);block(x,.38,-.3,1.58,.17,2.6,'#90637b')
  block(x+s*.78,.53,-.3,.16,.65,2.6,'#68485f')
  for(let z of [-1.12,0,.82])block(x-s*.42,.53,z,.59,.29,.62,'#b48d84')
 }
 block(0,.025,-1.65,1.52,.09,1.12,navy);pillar(0,.115,-1.65,.12,.63,brass,12)
 block(0,.745,-1.65,1.6,.13,1.2,'#9c715d')
 pillar(-.42,.88,-1.61,.105,.20,cream,12);tile(.27,.88,-1.62,.33,.23,'#ded0ad')
 block(.32,.88,-1.91,.37,.16,.29,'#384a59')
 rect(.32,.95,-1.755,.28,.063,discoveryFound('club-pennant')?'#638179':c)
 // The lantern is wall/furniture-mounted; its floor approach stays clear.
 pillar(-4.15,.58,1.04,.14,.13,brass,12);pillar(-4.15,.71,1.04,.068,.54,navy,12)
 pillar(-4.15,1.25,1.04,.255,.30,c,12,.17);light(-4.15,1.45,1.04,1.9,c,.34)
 for(const s of [-1,1]){pillar(s*3.65,2.95,-2.75,.075,.65,brass,10);pillar(s*3.65,2.8,-2.75,.28,.19,c,12);light(s*3.65,2.72,-2.75,1.4,c,.21)}
 tile(0,.025,4.0,2.75,.7,navy);tile(0,.03,3.75,2.55,.06,c);label(0,.23,3.67,'← WORKSHOP',c,.16,2.45,'900')
 return true
}
function discoveryFloorTag(x,z,col,found=false){
 tile(x,.039,z,.34,.25,navy);tile(x,.041,z,.29,.18,found?'#6c7886':col)
 tile(x-.07,.044,z,.037,.13,navy);tile(x+.06,.044,z,.037,.13,navy)
}
function discoveryPropsGeometry(room){
 if(room===8){discoveryFloorTag(-3.35,2.0,'#e4c278',discoveryFound('route-tag'));light(-3.35,.06,2.0,.45,'#efc777',discoveryFound('route-tag')?.06:.2)}
 if(room===9){tile(-5.1,.855,-.15,.26,.2,discoveryFound('coaster')?'#715160':'#d7ad91');tile(-5.1,.86,-.15,.17,.12,'#9d7180')}
 if(room===10){discoveryFloorTag(.9,2.6,'#c9b2f1',discoveryFound('ticket'))}
 if(room===11){
  tile(-5.65,1.075,-.9,.48,.34,'#d3b98c');tile(-5.65,1.08,-.9,.08,.28,'#735c68');rect(-5.65,1.11,-.72,.41,.07,discoveryFound('ledger')?'#768b87':'#f2d8a6')
  // Inset fictional service door on east wall, not a real electrical device.
  const c=discoveryDoorOpen()?'#a4e7cf':'#606f84'
  block(8.29,.045,2.8,.24,2.68,1.68,'#293447')
  block(8.14,.18,2.8,.045,2.39,1.42,'#505a6b')
  block(8.095,.17,2.8,.025,.065,1.38,c)
  block(8.095,2.48,2.8,.025,.065,1.38,c)
  block(8.09,1.02,2.25,.07,.15,.12,'#c8b37c')
  label(7.6,2.55,2.8,discoveryDoorOpen()?'LAST BELL':'PANEL',c,.16,1.7,'850')
  tile(6.65,.029,2.8,1.16,1.02,navy);tile(6.65,.034,2.39,1,.055,c)
 }
 if(room===6)discoveryFlatGeometry()
}
function discoveryFlatGeometry(){
 if(typeof keepsakeExchangeGeometry==='function')keepsakeExchangeGeometry()
 if(discoveryPlaced('coaster')){
  // Overlay the full original carpet footprint, not a new obstacle.
  tile(0,.036,.6,5.2,5.1,'#683f63');tile(0,.039,.6,4.82,4.65,'#986c85')
  for(let z=-1.5;z<=2.72;z+=.34)tile(0,.042,z,4.57,.055,'#f0c58e')
  for(let x of [-2.34,2.34])tile(x,.043,.6,.055,4.55,'#f0c58e')
  tile(0,.046,.6,1.2,1.2,'#76516c');tile(0,.049,.6,.88,.88,'#c5a179')
 }
 if(discoveryPlaced('ledger')){
  pillar(1.12,1.21,-3.04,.17,.06,brass,12);pillar(1.12,1.27,-3.04,.061,.35,navy,12)
  pillar(1.12,1.62,-3.04,.235,.25,'#e9bb75',12,.17);light(1.12,1.78,-3.0,1.3,'#ffc37a',.3)
 }
 if(discoveryPlaced('ticket')){
  // Replace the leftmost original art frame's visible insert, in front of
  // its existing front face (z=-5.52) and motif (z=-5.48).
  rect(-2.35,1.56,-5.43,.95,1.13,'#282337')
  rect(-2.35,1.63,-5.415,.83,.97,'#e2ba8d','#bc665b')
  label(-2.35,2.35,-5.40,'LATE EDITION',navy,.105,.79,'900')
  powerIcon(-2.35,1.84,-5.395,1,navy)
  rect(-2.35,1.70,-5.38,.66,.05,'#fae2bf')
 }
 if(discoveryPlaced('route-tag')){
  block(-1.12,1.21,-2.98,.46,.07,.27,navy)
  arch(-1.12,1.49,-2.825,0,.20,'#e5c47d',0,tau,20)
  arch(-1.12,1.49,-2.816,.10,.04,'#9e734f',0,tau,16)
  rect(-1.12,1.46,-2.81,.17,.06,navy)
 }
 if(discoveryPlaced('club-pennant')){
  // Rightmost art frame also gets a distinct foreground pennant insert.
  rect(2.37,1.56,-5.43,.95,1.13,'#263a4f')
  rect(2.37,1.63,-5.415,.83,.97,'#396e69','#224a4c')
  rect(2.37,2.56,-5.40,.85,.06,brass);rect(2.37,1.67,-5.40,.82,.075,'#9bdbc1')
  label(2.37,2.34,-5.39,'LAST BELL','#d9f8d1',.105,.80,'900')
  arch(2.37,2.01,-5.385,.012,.23,'#c9e4a5',0,tau,16)
 }
}
