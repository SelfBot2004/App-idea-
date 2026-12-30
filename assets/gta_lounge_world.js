'use strict';
// Optional ORIGINAL wardrobe interpretations, not official GTA models or
// extracted likenesses. Current featured local title metadata is the only
// invitation gate. No ROM bytes, media reads, downloads or new grants.
const GTALoungeWorld=(()=>{
 const anchors=Object.freeze([
  Object.freeze({name:'Huang Lee',preset:'casual-visitor',x:-1.45,z:-1.95,approachZ:-1.10,angle:.14,colour:'#b4d4e5'}),
  Object.freeze({name:'Victor Vance',preset:'field-visitor',x:1.45,z:-1.95,approachZ:-1.10,angle:-.14,colour:'#eac9b4'})
 ])
 const POLL_MS=4000
 function select(profiles,featured){
  if(typeof GTAGuest==='undefined'||!Array.isArray(profiles)||!Array.isArray(featured))return []
  const ids=new Set(featured.filter(q=>Array.isArray(q)&&typeof q[0]==='string').map(q=>q[0]))
  const rows=[]
  for(const a of anchors){
   // At most one visitor per named title; duplicate active documents do not
   // duplicate models. Prefer deterministic ID order, not editable title text.
   const candidates=profiles.filter(p=>ids.has(p?.id)&&GTAGuest.match(p)?.name===a.name).sort((a,b)=>a.id.localeCompare(b.id))
   if(candidates.length){const p=candidates[0];rows.push({...a,id:p.id,key:GTAGuest.key(p)})}
  }
  return rows
 }
 return Object.freeze({anchors,POLL_MS,select})
})()
let gtaLoungeLastPoll=-Infinity,gtaLoungeRendered=0
function gtaLoungeCurrentPoints(){return typeof points!=='undefined'?points.filter(p=>p.gtaVisitor===true):[]}
function gtaLoungeAvailable(){
 return typeof area!=='undefined'&&area===9&&typeof gl!=='undefined'&&!!gl&&typeof drawStationHumanPreset==='function'&&typeof StationHumanArt!=='undefined'&&GTALoungeWorld.anchors.every(a=>StationHumanArt.presets.includes(a.preset))&&typeof getPowerRoms==='function'&&typeof cabinetProfiles!=='undefined'
}
function gtaLoungeReconcile(){
 if(typeof area==='undefined'||area!==9||typeof points==='undefined')return
 const old=gtaLoungeCurrentPoints(),base=points.filter(p=>!p.gtaVisitor)
 const expected=gtaLoungeAvailable()?GTALoungeWorld.select(cabinetProfiles,getPowerRoms()).filter(a=>clear(a.x,a.z)&&clear(a.x,a.approachZ)&&base.every(p=>Math.hypot(a.x-p.x,a.approachZ-p.z)>1.2&&Math.hypot(a.x-p.x,a.z-p.z)>.9)):[]
 const next=[]
 for(const a of expected){
  const same=old.find(p=>p.gtaKey===a.key&&p.gtaName===a.name)
  if(same){next.push(same);continue}
  const p={x:a.x,z:a.approachZ,name:a.name,action:null,col:a.colour,reach:1.00,sign:1.6,gtaVisitor:true,gtaName:a.name,gtaId:a.id,gtaKey:a.key,gtaPreset:a.preset,bodyX:a.x,bodyZ:a.z,bodyAngle:a.angle}
  p.action=()=>gtaLoungeInteract(p)
  next.push(p)
 }
 if(old.length===next.length&&old.every((p,i)=>p===next[i]))return
 if(target?.gtaVisitor&&!next.includes(target)){halt();note('That visiting guest has moved on. Check the Lounge again.')}
 // Remove stale point and hit targets in the same metadata reconciliation.
 // No collision or nav-grid changes; models stand behind approach markers.
 if(typeof hits!=='undefined')hits=hits.filter(h=>!h[4]?.gtaVisitor||next.includes(h[4]))
 points=points.filter(p=>!p.gtaVisitor).concat(next)
 if(near?.gtaVisitor&&!next.includes(near))near=null
}
function gtaLoungeLayout(){
 gtaLoungeLastPoll=-Infinity
 gtaLoungeReconcile()
}
function gtaLoungeFrame(ms){
 if(area!==9){gtaLoungeLastPoll=-Infinity;gtaLoungeRendered=0;return}
 if(!Number.isFinite(ms)||ms-gtaLoungeLastPoll<GTALoungeWorld.POLL_MS)return
 // No repeated native metadata scan when neither optional visitor is present.
 // Explicit linking/feature changes already call refresh(), and room entry
 // always revalidates before the first rendered frame.
 if(gtaLoungeLastPoll!==-Infinity&&!gtaLoungeCurrentPoints().length)return
 gtaLoungeLastPoll=ms
 // Existing native profiles() returns metadata/recorded permission only;
 // it never opens either PSP ISO. Bounded room-visible polling, no timer
 // or background work. A tap still independently revalidates immediately.
 refresh()
}
function gtaLoungeInteract(p){
 if(area!==9||!p?.gtaVisitor||!gtaLoungeCurrentPoints().includes(p)||dist(player,p)>p.reach+.22){note('Walk to the visiting guest first.');return}
 refresh()
 const live=profileFor(p.gtaId)
 if(!gtaLoungeCurrentPoints().includes(p)||!powerActive(p.gtaId)||GTAGuest.key(live)!==p.gtaKey){note('The exact local guest link changed. Choose the current cabinet again.');return}
 guestMeetingsMenu(p.gtaId)
}
function gtaLoungeWalk(p){
 if(area!==9||!p?.gtaVisitor||!gtaLoungeCurrentPoints().includes(p))return false
 refresh()
 if(!gtaLoungeCurrentPoints().includes(p)||GTAGuest.key(profileFor(p.gtaId))!==p.gtaKey||!powerActive(p.gtaId)){note('The exact local guest link changed.');return false}
 walkTo(p);return true
}
function drawGTALounge(){
 gtaLoungeRendered=0
 if(!gtaLoungeAvailable())return
 for(const p of gtaLoungeCurrentPoints()){
  // Render directly in the real streamed WebGL geometry; no canvas sprite.
  if(drawStationHumanPreset(p.gtaPreset,p.bodyX,p.bodyZ,p.bodyAngle,0,false,Math.hypot(p.bodyX-view.x,p.bodyZ-view.z)>4.7))gtaLoungeRendered++
 }
}
function gtaLoungeBodyHit(p){
 if(!p?.gtaVisitor||!gl||!gtaLoungeCurrentPoints().includes(p))return
 const foot=project(p.bodyX,0,p.bodyZ),head=project(p.bodyX,1.65,p.bodyZ)
 if(!Number.isFinite(foot[2])||foot[2]<=0)return
 const left=foot[0]-.40*foot[2],right=foot[0]+.40*foot[2],top=head[1]-.04*foot[2],bottom=foot[1]+.04*foot[2]
 hits.push([left,top,right,bottom,p])
}
