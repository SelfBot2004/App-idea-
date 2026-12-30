'use strict'
// Original anonymous station walkers. Decorative only: never included in
// actors, navigation hit points, dialogue, save state, rewards or ROM activity.
const StationAmbient=(()=>{
 const MAX=4,MAX_POINTS=360,MAX_DISTANCE=100,STEP=.075,SPEED=1.08
 const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const at=(a,b,u)=>({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u})
 const safe=(a,b,clear)=>{
  if(!finite(a)||!finite(b)||d(a,b)>MAX_DISTANCE)return false
  const n=Math.max(1,Math.ceil(d(a,b)/STEP))
  for(let j=0;j<=n;j++){const p=at(a,b,j/n);if(!clear(p.x,p.z))return false}
  return true
 }
 function path(from,to,clear,route){
  if(!finite(from)||!finite(to)||!clear(from.x,from.z)||!clear(to.x,to.z))return null
  let nodes
  if(safe(from,to,clear))nodes=[from,to]
  else{
   const found=route(from,to)
   if(!Array.isArray(found)||!found.length||found.length>MAX_POINTS)return null
   if(found.some(p=>!finite(p)))return null
   nodes=[from,...found,to].filter((p,i,a)=>i===0||d(a[i-1],p)>.0001)
   if(nodes.length>MAX_POINTS||nodes.some((p,i)=>!finite(p)||i>0&&!safe(nodes[i-1],p,clear)))return null
   // Bounded line of sight smoothing; each proposed segment is checked against
   // the actual station collision geometry, never walks by visual guess.
   const simplified=[nodes[0]]
   for(let i=0;i<nodes.length-1;){
    let j=Math.min(nodes.length-1,i+20)
    while(j>i+1&&!safe(nodes[i],nodes[j],clear))j--
    simplified.push(nodes[j]);i=j
   }
   nodes=simplified
  }
  let length=0
  const sections=[]
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i],len=d(a,b)
   if(len>.0001){sections.push({a,b,start:length,end:length+len,angle:Math.atan2(b.x-a.x,b.z-a.z)});length+=len}
  }
  return sections.length&&length<=MAX_DISTANCE?{sections,length,from:nodes[0],to:nodes.at(-1)}:null
 }
 function sample(p,distance,reverse=false){
  const target=Math.max(0,Math.min(p.length,reverse?p.length-distance:distance))
  const s=p.sections.find(q=>target<=q.end)||p.sections.at(-1)
  return {...at(s.a,s.b,(target-s.start)/(s.end-s.start)),angle:s.angle+(reverse?Math.PI:0)}
 }
 function approach(p,clear){
  if(!finite(p)||!Array.isArray(p.doorFace)||p.doorFace.length!==4||
   p.doorFace.some(v=>!Array.isArray(v)||!Number.isFinite(v[0])||!Number.isFinite(v[2])))return null
  const center=p.doorFace.reduce((s,v)=>({x:s.x+v[0]/4,z:s.z+v[2]/4}),{x:0,z:0})
  const dx=p.x-center.x,dz=p.z-center.z,len=Math.hypot(dx,dz)
  if(len<.05)return null
  // Offset inwards from actual portal point to keep entrance hit-marker area clear.
  const x=p.x+dx/len*.85,z=p.z+dz/len*.85
  if(!clear(x,z))return null
  return {x,z,axis:Math.abs(dx)>Math.abs(dz)?'x':'z',side:Math.sign(Math.abs(dx)>Math.abs(dz)?dx:dz),source:p.socketSlot!==undefined?'portal-'+p.socketSlot:'venue-'+p.venueId}
 }
 function benchApproach(f,clear){
  if(!finite(f)||f.kind!=='bench'||!Number.isFinite(f.d)||!Number.isFinite(f.w)||f.w<=0||f.d<=0)return null
  const side=f.facing===-1?-1:1,cross=f.d>f.w
  for(const offset of [0,-.65,.65]){
   const p=cross?{x:f.x+side*(f.w/2+.92),z:f.z+offset}:{x:f.x+offset,z:f.z+side*(f.d/2+.92)}
   if(clear(p.x,p.z))return p
  }
  return null
 }
 function compile(points,furniture,clear,route){
  if(!Array.isArray(points)||!Array.isArray(furniture)||points.length>100||furniture.length>100)return []
  const doors=points.filter(p=>p&&(Number.isInteger(p.socketSlot)||[-1,9,10,11].includes(p.venueId))).map(p=>approach(p,clear)).filter(Boolean)
  const sorted=furniture.filter(f=>f?.kind==='bench').map(f=>benchApproach(f,clear)).filter(Boolean).sort((a,b)=>b.z-a.z||a.x-b.x)
  const benches=[];while(sorted.length){benches.push(sorted.shift());if(sorted.length)benches.push(sorted.pop())}
  // Select up to four actual, separated bench approaches; admit only a verified
  // opposite-facing pair. No guessed geometry or phantom door fallback.
  const plans=[]
  for(const b of benches.slice(0,MAX)){
   if(plans.some(q=>d(q.bench,b)<1.45))continue
   const pairs=[]
   for(const a of doors)for(const c of doors)if(a.axis===c.axis&&a.side===-c.side&&a.side>0&&d(a,c)>4){
    pairs.push({a,c,score:d(a,b)+d(c,b)+Math.abs(d(a,b)-d(c,b))*.25})
   }
   pairs.sort((u,v)=>u.score-v.score||u.a.source.localeCompare(v.a.source)||u.c.source.localeCompare(v.c.source))
   // At most 2 candidate pairs/bench, 16 planner queries over a layout rebuild.
   for(const pair of pairs.slice(0,2)){
    const reverse=plans.length%2===1,a=reverse?pair.c:pair.a,c=reverse?pair.a:pair.c
    const first=path(a,b,clear,route),second=path(b,c,clear,route)
    if(!first||!second||first.length+second.length>MAX_DISTANCE)continue
    const index=plans.length,speed=SPEED+index*.035,pause=5+index*1.25,endPause=2.5
    const firstTime=first.length/speed,secondTime=second.length/speed
    const legs=[[firstTime,first,false,'to bench'],[pause,null,false,'rest'],[secondTime,second,false,'to door'],[endPause,null,false,'door rest'],
     [secondTime,second,true,'to bench'],[pause,null,true,'rest'],[firstTime,first,true,'to door'],[endPause,null,true,'door rest']]
    const period=2*(firstTime+secondTime+pause+endPause)
    plans.push({index,first,second,bench:b,a,c,speed,pause,endPause,legs,period,phaseOffset:(first.length+second.length)/speed*index*.31+index*3})
    break
   }
  }
  return plans
 }
 function count(phase,low,reduced){if(reduced)return 1;const n=phase==='night'?2:phase==='day'?3:4;return low?phase==='night'?1:2:n}
 function position(plan,seconds,reduced=false){
  const q=plan,{period,legs}=q
  if(reduced)return {...q.bench,angle:sample(q.first,q.first.length).angle,walk:false,index:q.index,step:0,stage:'rest'}
  let u=((seconds+q.phaseOffset)%period+period)%period
  let p,walk=false,stage
  for(let i=0;i<legs.length;i++){
   const [duration,leg,reverse,label]=legs[i]
   if(u<duration||i===legs.length-1){
    stage=label
    if(leg){p=sample(leg,u*q.speed,reverse);walk=true}
    else if(label==='rest')p={...q.bench,angle:reverse?sample(q.second,q.second.length,true).angle:sample(q.first,q.first.length).angle}
    else p=reverse?sample(q.first,q.first.length,true):sample(q.second,q.second.length)
    break
   }
   u-=duration
  }
  return {...p,walk,index:q.index,step:walk?u*q.speed*5.4:0,stage}
 }
 return Object.freeze({MAX,count,path,sample,approach,benchApproach,compile,position})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=StationAmbient
const ambientStationPresets=Object.freeze(['ambient-porter','ambient-commuter','ambient-porter','ambient-commuter'])
const ambientStationOcclusion=[],ambientStationEmpty=Object.freeze([])
let ambientStationNav=null,ambientStationPlans=[],ambientStationClock=-1,ambientStationPhase='night',ambientStationDrawn=0,ambientStationVertices=0
function ambientStationRender(now=Date.now()){
 ambientStationDrawn=0;ambientStationVertices=0;ambientStationOcclusion.length=0
 if(area!==8||typeof drawStationHumanPreset!=='function'||typeof powerFurniture==='undefined'||!nav){ambientStationNav=null;ambientStationPlans=[];return}
 if(ambientStationNav!==nav){
  ambientStationNav=nav;ambientStationPlans=StationAmbient.compile(points,powerFurniture,clear,route)
 }
 const second=Math.floor(now/1000)
 if(second!==ambientStationClock){ambientStationClock=second;ambientStationPhase=typeof StationUKClock!=='undefined'?StationUKClock.phase(now):'night'}
 const reduced=typeof renderReduce!=='undefined'&&!!renderReduce?.matches
 const low=typeof renderLowEnd==='undefined'||renderLowEnd
 const n=Math.min(ambientStationPlans.length,StationAmbient.count(ambientStationPhase,low,reduced))
 for(let i=0;i<n;i++){
  const p=StationAmbient.position(ambientStationPlans[i],t,reduced)
  if(!clear(p.x,p.z))continue
  const before=typeof streamSize==='number'?streamSize:0
  if(drawStationHumanPreset(ambientStationPresets[p.index],p.x,p.z,p.angle,p.step,p.walk,true)!==false){
   ambientStationDrawn++;ambientStationOcclusion.push({x:p.x,z:p.z,height:1.65,halfWidth:.40})
  }
  if(typeof streamSize==='number')ambientStationVertices+=Math.max(0,(streamSize-before)/6)
 }
}
function ambientStationStats(){return {planned:ambientStationPlans.length,drawn:ambientStationDrawn,vertices:ambientStationVertices,phase:ambientStationPhase}}

// Read-only per-render silhouettes for the optional exact guest overlay.
function ambientGuestOccluders(){return area===8?ambientStationOcclusion:ambientStationEmpty}
