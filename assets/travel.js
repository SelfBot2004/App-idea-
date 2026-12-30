'use strict'
const places=[
 {name:'Departures',col:sky,action:'Open apps',use:apps},
 {name:'Winter Garden',col:ice,action:'Collect petals',use:()=>garden()},
 {name:'Moon Café',col:cream,action:'Join the table',use:()=>join(1)},
 {name:'Bad Company',col:rose,action:'Join the circle',use:()=>join(0)},
 {name:'Game Vault',col:ice,action:'Link a ROM',use:library},
 {name:'Sound Booth',col:violet,action:'Import recordings',use:booth},
 {name:'Flat 07',col:sky,action:'Open journal',use:()=>journal()}
].map((p,i)=>({...p,x:(i-3)*8}))
// 7 remains the legacy Night Express. 8 is the new primary indoor power strip.
places[8]={name:'Power Junction',col:ice,action:'Featured arcade machine sockets',use:()=>library('featured'),x:26.3}
places[9]={name:'Off-Duty Lounge',col:rose,action:'Night shift activities',x:-6.4,use:()=>powerRoomAction(9)}
places[10]={name:'Newsreel Cinema',col:violet,action:'Original station newsreels',x:0,use:()=>powerRoomAction(10)}
places[11]={name:'Maintenance Workshop',col:orange,action:'Signal and cable repair',x:6.4,use:()=>powerRoomAction(11)}
let powerPage=0
let area=8,player={x:0,z:1.25},paths=[],target=null,heading=0,stride=0,speed=0,t=0,near=null
let points=[],walls=[],bounds,nav,actors=[],notifications=[],roms=[]
let save={visits:[],coins:0,bests:0,coat:0,stamps:[],talks:{},quests:0,seen:[],pins:[],collected:[],zoom:0}
try{Object.assign(save,JSON.parse(localStorage.night2||'{}'))}catch{}
function persist(){try{localStorage.night2=JSON.stringify(save)}catch{}}
function note(str){$('#toast').textContent=str;$('#toast').hidden=false;clearTimeout(note.timer);note.timer=setTimeout(()=>$('#toast').hidden=true,3200)}
function award(id,msg,amount=1){
 if(save.stamps.includes(id))return
 save.stamps.push(id);save.coins+=amount;persist();note(msg+'   +'+amount+' tickets')
}
function wall(x,z,w,d){walls.push([x-w/2-.27,z-d/2-.27,x+w/2+.27,z+d/2+.27])}
function clear(x,z){
 if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3])return false
 return !walls.some(b=>x>b[0]&&z>b[1]&&x<b[2]&&z<b[3])
}
function point(x,z,name,action,col=ice,reach=1.4,sign=1.5){
 points.push({x,z,name,action,col,reach,sign})
}
function layout(){
 points=[];walls=[]
 bounds=area<0?[-28,28,-3.35,6.25]:[-7.7,7.7,-4.75,5.5]
 if(area>=8){powerLayout();buildGrid();return}
 if(area===7){
  bounds=[-7.4,7.4,-1.4,2.89]
  point(0,2.64,'Arrive',arrive,cream,.96,.21)
  point(-4,.32,'Timetable',eventsMenu,ice,1,.4)
  point(4,.32,'Night book',journal,ice,1,.4)
 }else if(area<0){
  places.slice(0,7).forEach((p,i)=>point(p.x,-3.12,p.name,()=>travel(i),p.col,1.55,3.4))
  point(26.3,1.2,'Power Junction',()=>travel(8),ice,1.15,1.7)
  point(-21.52,-3.12,'Night Gazette',gazette,cream,1.02,1.7)
  for(let a=-28;a<=28;a+=8){
   wall(a,-1.61,[-4,12,-20,28].includes(a)?1.84:.5,[-4,12,-20,28].includes(a)?1.84:.5)
   wall(a,4.94,2.28,.77)
   if(a%16===4||a===-12)wall(a+1.8,4.94,.83,.83)
  }
  for(let a of [-24,-8,8,24])wall(a,5.58,.5,.5)
  for(let a of [-16,0,16])point(a,4.96,'Express',departureBoard,ice,1.25,.52)
  for(let s of [-1,1])wall(8+s*2.58,-3.97,1.25,.9)
 }else{
  point(0,5.08,'Central',()=>travel(-1),cream,1.4,.55)
  for(let s of [-1,1])wall(s*7.46,3.86,1,1)
  let p=places[area]
  point(0,area===3?.48:area===4?-2.45:-.78,p.action,p.use,p.col,1.45,1.96)
  if(area===3){
   wall(0,-1.12,1.6,1.57);wall(0,-2.74,.8,.75)
   for(let s of [-1,1]){wall(s*2,-2.48,.85,.73);wall(3.08*s,-1.69,.85,.73);wall(5.68*s,-.24,1.6,2.12);wall(s*5.75,-4.99,2.4,.7)}
   point(-4,1.5,'Ask the group',ask,cream)
   point(4,1.5,'Past meetings',archive,rose)
  }else if(area===2){
   wall(0,-2.32,6.1,1.1);wall(0,-5.21,5.4,.75)
   for(let s of [-1,1]){wall(5.2*s,.25,1.61,2.84);wall(s*6.9,-4,1,1)}
   point(3.33,1.33,'Quiz night',quizGame,orange)
  }else if(area===4){
   wall(0,-4.36,14.3,1.19)
   for(let s of [-1,1])for(let j=0;j<3;j++)wall(s*5.6,-1.2+j*1.9,1.25,1.09)
   point(-3.8,1.5,'Signal Rush',rush,rose)
   point(3.8,1.5,'Cartridges',library,sky)
   roms.slice(pageIndex*8,pageIndex*8+8).forEach(([id,name],i)=>{
    let x=(i<4?i-4:i-3)*1.58
    point(x,-3.2,name,()=>game(id,name),violet,.92,2.29)
   })
   if(roms.length>8)point(0,2.4,'Next bank',()=>{pageIndex=(pageIndex+1)%Math.ceil(roms.length/8);layout();note('Bank '+(pageIndex+1))})
  }else if(area===5){
   wall(0,-2.54,5.2,1.18)
   for(let s of [-1,1]){wall(s*4.9,-3,1.56,.93);wall(6.15*s,.67,2.33,.8)}
   point(-3.8,1.5,'On air',eventsMenu,violet)
  }else if(area===6){
   wall(-5.3,-2.18,3.66,3.7);wall(5.5,-4.83,2.4,.7);wall(5.4,-.26,1.71,2.18)
   wall(2.72,-4.85,1,1);wall(0,-3.11,3.36,1.14)
   point(-4.1,1.5,'Wardrobe',wardrobe,rose)
   point(3.85,2.2,'Collection shelf',collectionShelf,cream,1.15,1.5)
  }else if(area===1){
   wall(0,-2.15,2.95,2.93)
   points[1].z=.13
   for(let s of [-1,1]){wall(5.4*s,-3.88,4.5,1.52);wall(5.5*s,1.5,2.22,.7)}
  }else{
   wall(0,-2.43,5.8,1.16)
   for(let s of [-1,1]){wall(5*s,1.12,2.34,.7);wall(5.5*s,-4,1.25,.95)}
   point(-3,1.5,'Favourites',favourites,cream)
  }
 }
 if(area===tasks[save.quests]?.[0])mission()
 buildGrid()
}
function buildGrid(){
 const [l,r,b,f]=bounds,w=Math.floor((r-l)*2)+1,h=Math.floor((f-b)*2)+1
 const cells=Array.from({length:w*h},(_,i)=>{
  let x=l+(i%w)*.5,z=b+Math.floor(i/w)*.5
  return clear(x,z)?{x,z,i}:null
 })
 nav={cells,w}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function closestCell(p){
 let result=null,best=Infinity
 for(let c of nav.cells)if(c){let d=(c.x-p.x)**2+(c.z-p.z)**2;if(d<best){result=c;best=d}}
 return result
}
// A finite queue visits each free half-metre cell at most once, only on a new tap.
function route(from,to){
 const start=closestCell(from),end=closestCell(to),{cells,w}=nav
 const prev=new Int32Array(cells.length).fill(-1),queue=[start.i]
 prev[start.i]=start.i
 for(let j=0;j<queue.length&&prev[end.i]<0;j++){
  const i=queue[j]
  for(let k of [-w,w,1,-1,-w-1,-w+1,w-1,w+1]){
   const a=cells[i],b=cells[i+k]
   if(!b||prev[i+k]>=0||Math.abs(a.x-b.x)>.51)continue
   if(a.x!==b.x&&a.z!==b.z&&(!clear(a.x,b.z)||!clear(b.x,a.z)))continue
   prev[i+k]=i;queue.push(i+k)
  }
 }
 if(prev[end.i]<0)return []
 const path=[]
 for(let v=end.i;v!==start.i;v=prev[v])path.push(cells[v])
 return path.length?path.reverse():[start]
}
function halt(){paths=[];target=null;speed=0}
function walkTo(p,activate=true){
 if(dlg.open)back()
 halt();paths=route(player,p);target=activate?p:null
 if(!paths.length){note('Try the other side');target=null}
}
function travel(next,arrival=null){
 if(dlg.open)back()
 let old=area;journey=null;$('#leave').textContent='Exit';area=next;halt();release()
 if(area===8)player={x:old>8?places[old].x:0,z:old>8?2.7:1.25}
 else if(area<0)player={x:arrival??(old>=8?26.3:places[old]?.x??0),z:old>=8?1.2:-2.14}
 else player={x:0,z:3.36}
 heading=area<0||area===8?0:pi
 layout();bake();camera(1);populate()
 $('#where').textContent=next<0?'Central':places[next].name
 $('#leave').hidden=next<0
 $('#leave').textContent=next===8?'Community':next>8?'Junction':'Exit'
 $('#fade').animate([{opacity:.85},{opacity:0}],{duration:310})
 if(next>=0&&!save.visits.includes(next)){
  save.visits.push(next);award('room'+next,places[next].name+' discovered',2)
 }
}
function camera(blend){
 const zoom=save.zoom
 const corridor=area<0||area===8
 view.back=(corridor?10.75:10.35)-zoom*1.25
 view.height=(corridor?4.91:5.16)-zoom*.27
 view.tilt=corridor?.286:.32
 const x=corridor?player.x:player.x*.85,z=corridor?limit(player.z-.65,-1.85,3.22):limit(player.z-.71,-2.6,2.15)
 view.x+=(x-view.x)*blend;view.z+=(z-view.z)*blend
}
function move(dt,dx,dz,run){
 let range=Math.hypot(dx,dz),p=player
 if(range>.13){halt();dx/=Math.max(1,range);dz/=Math.max(1,range)}
 else if(paths.length){
  let next=paths[0],d=dist(next,p)
  if(d<.035){p.x=next.x;p.z=next.z;paths.shift();return}
  dx=(next.x-p.x)/d;dz=(next.z-p.z)/d;run=true
  dt=Math.min(dt,d/6.6)
 }else{
  speed=0
  if(target){let item=target;target=null;if(dist(item,p)<1.22)item.action()}
  return
 }
 let v=(run?6.6:4.7)*dt,x=p.x+dx*v,z=p.z+dz*v
 let before={...p}
 if(clear(x,p.z))p.x=x
 if(clear(p.x,z))p.z=z
 speed=dist(p,before)
 if(speed<.0001&&paths.length){halt();return}
 stride+=speed*4.7;heading=Math.atan2(dx,dz)
}


// Power Junction uses real linked cabinet IDs, not fabricated game destinations.
function leaveArea(){
 if(journey){arrive();return}
 if(area>8)travel(8)
 else if(area===8)travel(-1,26.3)
 else if(area>=0)travel(-1)
}
function refreshPowerVisuals(){
 if(area!==8||!fixedScene)return
 const max=Math.max(0,Math.ceil(getPowerRoms().length/8)-1)
 powerPage=Math.max(0,Math.min(powerPage,max))
 // Library refresh may happen with an open panel or active route. Rebuild all
 // socket points for the actual current bank without moving the player.
 if(target&&Number.isInteger(target.socketSlot))halt()
 layout();bake();choose()
}
function powerBankNext(){
 const pages=Math.max(1,Math.ceil(getPowerRoms().length/8))
 if(pages<=1){library('featured');return}
 powerPage=(powerPage+1)%pages;halt();layout();bake();choose();note('Socket bank '+(powerPage+1)+' / '+pages)
}
function locatePowerCabinet(id){
 refresh()
 const i=getPowerRoms().findIndex(q=>q[0]===id)
 if(i<0)return offerPowerCabinet(id)
 powerPage=Math.floor(i/8);travel(8)
 const p=points.find(q=>q.romId===id)
 if(p)walkTo(p);else note('Socket unavailable. Open the game library.')
}
// A short, skippable, in-world cable trip ends at the cabinet's real launch
// panel. The player must still explicitly choose an Android emulator handoff.
function enterPowerSocket(id,name){
 refresh()
 if(!getPowerRoms().some(q=>q[0]===id)){note('This socket is no longer featured or accessible.');return library('featured')}
 const linked=profileFor(id),identity=powerIdentity(linked)
 panel('Through the cord')
 const current=token
 add('p','Routing through the indoor power strip to '+name+'.')
 const track=add('div','');track.style.cssText='height:16px;border-radius:10px;background:#0c1029;border:1px solid #686d90;overflow:hidden;margin:16px 0'
 const pulse=add('div','',track);pulse.style.cssText='width:24%;height:100%;border-radius:10px;background:linear-gradient(90deg,#83ffda,#d2b5ff);box-shadow:0 0 16px #83ffda'
 if(typeof pulse.animate==='function')pulse.animate([{transform:'translateX(-24%)'},{transform:'translateX(420%)'}],{duration:850,fill:'forwards',easing:'ease-in-out'})
 let completed=false
 function finish(){
  if(completed||token!==current||!dlg.open||document.hidden)return
  completed=true;clearTimeout(active);refresh();if(!powerActive(id)||!profileFor(id)||powerIdentity(profileFor(id))!==identity){cabinetStatus='The cabinet link changed during travel. Select the current game again.';return library('featured')}game(id,name)
 }
 btn('Skip to cabinet',finish).className='go'
 btn('Return to junction',back)
 active=setTimeout(finish,850)
}
