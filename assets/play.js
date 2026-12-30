'use strict'
let hits=[],stick=[0,0],keys=new Set(),prior=[],last=0,frameTime=0,buttonTime=0
const PAD_DEADZONE=.18;let padOwner=null,padMoveArmed=true,padActionsArmed=true,padMenuArmed=true,wasModal=false,joystickPointer=null
const nativePads=new Map()
function visit(i){
 if(area===12&&typeof discoveryWalkExit==='function'){discoveryWalkExit();return}
 if(i===8){if(area===8){back();return}if(area>8){travel(8);return}
  if(area>=0)travel(-1)
  let gate=points.find(p=>p.name==='Power Junction');if(gate)walkTo(gate);return}
 if(i>8){
  if(area===i){back();walkTo(points[1]);return}
  const finish=()=>{travel(8);let q=points.find(p=>p.venueId===i||p.name===places[i].name);if(q)walkTo(q)}
  if(area===8){let q=points.find(p=>p.venueId===i||p.name===places[i].name);if(q)walkTo(q)}
  else if(area>8)finish()
  else{if(area>=0)travel(-1);let gate=points.find(p=>p.name==='Power Junction');if(gate)walkTo({...gate,action:finish})}
  return
 }
 if(area===i){back();walkTo(points[1]);return}
 if(area===8){const gate=points.find(p=>p.name==='Community'||p.venueId===-1)
  if(gate){walkTo({...gate,action:()=>{travel(-1,26.3);walkTo(points[i])}});return}}
 if(area>=0)travel(-1)
 walkTo(points[i])
}
function mapMenu(){
 panel('Arcade network')
 let m=add('div','');m.id='roomMap'
 places.forEach((p,i)=>{
  if(p.secret&&!save.visits.includes(i))return
  let el=add('button',p.name,m);el.style.setProperty('--accent',p.col)
  add('span',i===area?'Inside':save.visits.includes(i)?'Visited':'Explore',el)
  el.onclick=()=>{panel(p.name);add('p',p.action)
   if(p.secret)btn('Walk to workshop',()=>{if(typeof discoveryWalkToClub==='function')discoveryWalkToClub();else visit(11)}).className='go'
   else{btn('Walk there',()=>visit(i));btn('Express',()=>travel(i)).className='go'}
   btn('Back to map',mapMenu)}
 })
 let home=add('button','Community station',m);home.onclick=()=>travel(-1,0)
 add('p',save.visits.length+'/'+places.filter(Boolean).length+' visited   ·   '+save.coins+' tickets   ·   '+save.collected.length+' flowers')
 btn('Night book',journal);btn('Favourites',()=>favourites())
 if(typeof diagnosticsMenu==='function')btn('Station diagnostics',()=>diagnosticsMenu())
 btn(save.zoom?'Wider view':'Closer view',()=>{save.zoom=save.zoom?0:1;persist();back()})
 btn('Controls',()=>{panel('Getting around');add('p','Use the stick or tap the floor. Tap signs and neighbours to walk over. The express pads open the map. Select a venue for a walk or an instant ride.');add('p','Controller: left stick / D-pad to walk, A interact, B back, Y map, hold X to run. D-pad moves between visible menu items; left/right changes a focused option list. A selects. Touch overrides the stick. Keyboard: WASD, Enter, Escape and M.')})
}
function projectFloor(x,z){
 if(gl)return project(x,0,z)
 let k=height/17
 return [width/2+(x-view.x)*k,height*.54+(z-(area===8?view.z:0))*k,k]
}
function planFallback(){
 let p=pen
 p.fillStyle=navy;p.fillRect(0,0,width,height)
 for(let [l,b,r,f] of walls){
  let [x,y,k]=projectFloor(l,b);p.fillStyle=blue;p.fillRect(x,y,(r-l)*k,(f-b)*k)
 }
 for(let a of [...actors,player]){
  let [x,y,k]=projectFloor(a.x,a.z)
  p.fillStyle=a===player?cream:colors[a.i];p.fillRect(x-k*.32,y-k*.44,k*.64,k*.8)
 }
}
function badge(u,v,str,col,selected){
 let font=limit(height*.029,11*ratio,17*ratio)
 pen.font='bold '+font+'px sans-serif';pen.textAlign='center';pen.textBaseline='middle'
 let w=Math.min(pen.measureText(str).width+font*1.5,width*.26),h=font*1.96
 pen.fillStyle=selected?col:'#0c112bea';pen.beginPath();pen.roundRect(u-w/2,v-h/2,w,h,h*.35);pen.fill()
 pen.fillStyle=selected?navy:col;pen.fillText(str,u,v,w-font)
 return [u-w*.5,v-h*.5,u+w*.5,v+h*.5]
}
function chatter(){
 if(area!==3&&area!==2)return
 const s=slot(area===3?0:1),raw=scripts[s.key][s.index]
 const a=actors.find(p=>p.i===parseInt(raw[0],36))
 if(!a||dist(a,player)>6.2)return
 const [u,v,k]=projectFloor(a.x,a.z)
 if(u<0||u>width||v<height*.27||v>height)return
 const font=Math.max(11*ratio,height*.028),w=Math.min(width*.45,font*31)
 pen.font='600 '+font+'px sans-serif'
 const lines=['']
 for(const word of raw.slice(1).split(' ')){
  if(pen.measureText(lines.at(-1)+word).width>w-font*2)lines.push('')
  lines[lines.length-1]+=word+' '
 }
 const h=(lines.length+1)*font*1.32+font*.72
 const x=limit(u,width*.02+w/2,width*.98-w/2)
 const y=Math.max(57*ratio,height*.14)
 pen.fillStyle='#111328f0';pen.beginPath();pen.roundRect(x-w/2,y,w,h,font*.6);pen.fill()
 pen.textAlign='left';pen.textBaseline='middle'
 pen.fillStyle=a.col;pen.fillText(cast[a.i]+'  ·  LIVE',x-w*.5+font,y+font*1.02)
 pen.fillStyle='#fff7df'
 lines.forEach((l,i)=>pen.fillText(l,x-w*.5+font,y+font*(2.32+i*1.32)))
 hits.push([x-w/2,y,x+w/2,y+h,{i:a.i,action:()=>join(area===3?0:1),broadcast:true}])
}
// Door faces on opposing walls are projected quadrilaterals, not their
// overlapping rectangle envelopes. Keep the legacy hit tuple for every other
// marker and give actual nearer visible door planes priority.
function hitContains(h,u,v){
 if(u<h[0]||u>h[2]||v<h[1]||v>h[3])return false;
 if(!h.poly)return true;
 let sign=0;for(let j=0;j<4;j++){
  const a=h.poly[j],b=h.poly[(j+1)%4],cross=(b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0]);
  if(Math.abs(cross)<1e-5)continue;
  if(sign&&Math.sign(cross)!==sign)return false;sign=Math.sign(cross)
 }
 return !!sign
}
function hitPick(u,v){
 let found=null,face=null;
 for(let j=hits.length-1;j>=0;j--){
  const h=hits[j];if(!hitContains(h,u,v))continue;
  if(h.poly){if(!face||h.depth<face.depth)face=h;continue}
  found=h;break
 }
 return found||face;
}
function paintMarkers(){
 hits=[]
 
 const ordered=points.slice().sort((a,b)=>a.x-b.x)
 for(let p of ordered){
  const [u,v,k]=projectFloor(p.x,p.z)
  let active=target===p||(near===p&&(area<8||dist(player,p)<=p.reach)),door=area<0&&p.z<0&&places.some(q=>q.name===p.name&&q.x===p.x)
  if(k<=0||u<-k*2.4||u>width+k*2.4||v>height*1.2)continue
  if(area===8&&Array.isArray(p.doorFace)&&gl){
   // The door facade itself is the hit target. Rear and side entrances use
   // the actual four world-space corners authored in the concourse layout.
   const corners=p.doorFace.map(q=>project(...q));
   if(corners.every(c=>c[3]>.25)){
    const hit=[Math.min(...corners.map(q=>q[0])),Math.min(...corners.map(q=>q[1])),Math.max(...corners.map(q=>q[0])),Math.max(...corners.map(q=>q[1])),p];
    hit.poly=[corners[0],corners[1],corners[3],corners[2]];hit.depth=corners.reduce((n,c)=>n+c[3],0)/4;hits.push(hit)
   }
   hits.push([u-k*.50,v-k*.36,u+k*.50,v+k*.40,p]);
   if(active){let r=badge(u,v+k*.38,p.name,p.col,true);hits.push([...r,p])}
   continue
  }
  if(area===8&&Number.isInteger(p.socketSlot)){
   let text=active?p.name:'Port '+(powerPage*8+p.socketSlot+1);
   let r=badge(u,v-.55*k,text,p.col,active);hits.push([...r,p],[u-k*.46,v-k*.3,u+k*.46,v+k*.3,p]);
   continue
  }
  if(p.gtaVisitor&&typeof gtaLoungeBodyHit==='function')gtaLoungeBodyHit(p)
  if(door&&gl){
   let top=project(p.x,3.96,-4.27)[1]
   hits.push([u-k*3.14,top,u+k*3.14,v,p])
   if(active){pen.fillStyle=p.col;pen.fillRect(u-k*.76,top-2*ratio,k*1.52,2*ratio)}
  }else{
   let y=gl?project(p.x,p.sign,p.z)[1]:v-.65*k
   if(gl&&area>=0&&p.sign<2.25)y=v+k*.39
   if(area>=0&&area<7&&p===points[0])continue
   if(area>=0&&area<7&&p===points[1]&&gl){
    const off=limit(width*.107,k*2.4,k*3.3)
    const tagX=u+(player.x>0?-off:off)
    if(Math.abs(player.x-p.x)<1.2&&dist(player,p)>1.1){
     let r=badge(tagX,v+k*.18,p.name,p.col,active)
     hits.push([...r,p],[u-k*.52,v-k*.45,u+k*.52,v+k*.45,p]);continue
    }
   }
   if(gl&&area>=0&&dist(player,p)<.88&&!target&&p.name!=='Central')continue
   let text=p.name
   if(area===4&&p.sign>2.25)text=String(roms.findIndex(a=>a[1]===p.name)+1)
   if(area>=8&&!active&&dist(player,p)>2.7){hits.push([u-k*.5,v-k*.4,u+k*.5,v+k*.5,p]);continue}
   if(!active&&Math.abs(p.x-player.x)>6.7&&!door)continue
   let r=badge(u,y,text,p.col,active)
   hits.push([...r,p]);hits.push([u-k*.5,v-k*.4,u+k*.5,v+k*.5,p])
  }
 }
 for(let a of actors){
  let [u,v,k]=projectFloor(a.x,a.z)
  if(u<0||u>width)continue
  hits.push([u-.48*k,v-1.61*k,u+.48*k,v+.06*k,a])
  if((near===a||target===a)&&dist(a,player)>.65)badge(u,v-1.97*k,a.name,a.col,true)
 }
 if(typeof guestWorldSocialMarkers==='function')guestWorldSocialMarkers()
 const [u,v,k]=projectFloor(player.x,player.z)
 pen.fillStyle=ice;pen.beginPath();pen.moveTo(u-5*ratio,v-1.98*k);pen.lineTo(u+5*ratio,v-1.98*k);pen.lineTo(u,v-1.98*k+6*ratio);pen.fill()
}
function choose(){
 near=null
 let distance=Infinity
 for(let p of [...points,...actors,...(typeof guestWorldSocialPoints==='function'?guestWorldSocialPoints():[])]){
  let d=dist(player,p)
  if(d<=p.reach&&d<distance){near=p;distance=d}
 }
 if(!near)near=area===8?(points.filter(p=>Number.isInteger(p.socketSlot)).reduce((best,p)=>!best||dist(player,p)<dist(player,best)?p:best,null)||points[0]):area===7?points[0]:area<0?points[limit(Math.round(player.x/8)+3,0,6)]:points[1]
}
function use(){
 if(dlg.open)return
 if(target){halt();return}
 choose()
 if(dist(player,near)<=near.reach){halt();near.action()}else walkTo(near)
}
$('#enter').onclick=use
glass.onpointerdown=e=>{
 if(dlg.open||joystickPointer!==null||(e.pointerType==="mouse"&&e.button!==0))return
 let u=e.clientX*ratio,v=e.clientY*ratio
 const picked=hitPick(u,v);
 if(picked){
  const p=picked[4];
  if(p.broadcast||(p.i!==undefined&&area<0)||(p.guestSocial&&dist(player,p)<=p.reach)){halt();p.action()}
  else walkTo(p)
  return
 }
 let [x,z]=gl?ground(u,v):[(u-width/2)*17/height+view.x,(v/height-.54)*17+(area===8?view.z:0)]
 walkTo({x:limit(x,bounds[0],bounds[1]),z:limit(z,bounds[2],bounds[3])},false)
}
const joystick=$('#stick')
function steer(e){
 let b=joystick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
 let r=Math.max(b.width*.32,Math.hypot(x,z));stick=[x/r,z/r]
 $('#nub').style.transform='translate('+stick[0]*65+'%,'+stick[1]*65+'%)'
}
function stopTouch(){
 const id=joystickPointer;joystickPointer=null;stick=[0,0];$('#nub').style.transform=''
 if(id!==null&&joystick.hasPointerCapture(id))joystick.releasePointerCapture(id)
}
function release(){stopTouch();keys.clear();padMoveArmed=false}
joystick.onpointerdown=e=>{
 if(dlg.open||joystickPointer!==null||(e.pointerType==='mouse'&&e.button!==0))return
 joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);halt();padMoveArmed=false;steer(e)
 e.preventDefault()
}
joystick.onpointermove=e=>{if(e.pointerId===joystickPointer&&joystick.hasPointerCapture(e.pointerId))steer(e)}
function releaseTouch(e){if(e.pointerId===joystickPointer){stopTouch();padMoveArmed=false}}
joystick.onpointerup=releaseTouch
joystick.onpointercancel=releaseTouch
joystick.onlostpointercapture=releaseTouch
function clearInput(){release();padActionsArmed=false;padMenuArmed=false;prior=[]}
window.onblur=clearInput
document.addEventListener?.('visibilitychange',()=>{
 if(document.hidden){
  clearInput();if(playing)playing.pause()
  if(lastRadio!==null)clearTimeout(active)
 }else if(lastRadio!==null&&dlg.open)join(lastRadio)
})
function updateViewport(){
 if(!document.documentElement?.style)return
 let v=window.visualViewport
 document.documentElement.style.setProperty('--visual-height',(v?.height||innerHeight)+'px')
 document.documentElement.style.setProperty('--visual-top',(v?.offsetTop||0)+'px')
}
window.onresize=()=>{size();updateViewport()}
window.visualViewport?.addEventListener('resize',updateViewport)
window.visualViewport?.addEventListener('scroll',updateViewport)
updateViewport()
function syncModal(){
 if(dlg.open===wasModal)return
 wasModal=dlg.open;release();padMenuArmed=false
}
if(typeof MutationObserver!=='undefined')new MutationObserver(syncModal).observe(dlg,{attributes:true,attributeFilter:['open']})
window.onkeydown=e=>{
 const k=e.key.toLowerCase()
 if(k==='escape'&&!e.repeat){e.preventDefault();back();return}
 if(dlg.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift','enter','m'].includes(k)){
  e.preventDefault();keys.add(k)
  if(k==='enter')use()
  if(k==='m')mapMenu()
 }
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
function axisValue(v){return Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0}
function radial(x,z){
 x=axisValue(x);z=axisValue(z)
 const length=Math.hypot(x,z)
 if(length<=PAD_DEADZONE)return [0,0]
 // The existing walking solver ignores magnitudes <=.13; preserve conscious
 // low-speed movement just beyond the deadzone instead of adding dead travel.
 const power=Math.max(.14,(Math.min(length,1)-PAD_DEADZONE)/(1-PAD_DEADZONE))
 return [x/length*power,z/length*power]
}
function nativeState(id){
 if(!Number.isInteger(id))return null
 if(!nativePads.has(id))nativePads.set(id,{id:'native:'+id,axes:[0,0],hat:[0,0],buttons:Array(17).fill(false)})
 return nativePads.get(id)
}
// Android Activity fallback. Native pad events are consumed in the Activity;
// if both APIs expose the same hardware, choose the native owner once active.
window.NightshiftNativePad={
 button(id,index,pressed){
  let p=nativeState(id)
  if(p&&Number.isInteger(index)&&index>=0&&index<p.buttons.length){p.buttons[index]=!!pressed;if(typeof diagnosticsNativePadObserved==='function')diagnosticsNativePadObserved()}
 },
 axes(id,x,z,hx,hy){
  let p=nativeState(id)
  if(p){p.axes=[axisValue(x),axisValue(z)];p.hat=[axisValue(hx),axisValue(hy)];if(typeof diagnosticsNativePadObserved==='function')diagnosticsNativePadObserved()}
 },
 disconnect(id){
  nativePads.delete(id)
  if(padOwner==='native:'+id){padOwner=null;prior=[];padMoveArmed=false;padActionsArmed=false}
 },
 reset(){nativePads.clear();padOwner=null;clearInput()}
}
function nativeSnapshot(p){
 const buttons=p.buttons.slice(),[x,z]=p.hat
 if(x<-.5)buttons[14]=true;if(x>.5)buttons[15]=true
 if(z<-.5)buttons[12]=true;if(z>.5)buttons[13]=true
 return {...p,buttons}
}
function browserPads(){
 try{
  return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected).map(p=>({
   id:'web:'+p.index,axes:[axisValue(p.axes?.[0]),axisValue(p.axes?.[1])],
   buttons:Array.from(p.buttons||[],b=>!!b?.pressed)
  }))
 }catch{return []}
}
function padActive(p){return p.buttons.some(Boolean)||Math.hypot(...p.axes)>PAD_DEADZONE}
function readPad(){
 const locals=[...nativePads.values()].map(nativeSnapshot),web=browserPads()
 let available=locals.length?locals:web
 let current=available.find(p=>p.id===padOwner)
 if(!current){
  const had=padOwner!==null
  current=available.find(padActive)||null
  if(had){padMoveArmed=false;padActionsArmed=false;padMenuArmed=false;prior=[]}
  padOwner=current?.id||null
 }
 return current
}
function menuItems(){
 return [...dlg.querySelectorAll('button,input,summary,select,textarea,[tabindex]')].filter(el=>
  !el.disabled&&!el.closest('[hidden],[inert],[aria-hidden="true"]')&&el.getClientRects().length>0&&
  getComputedStyle(el).visibility!=='hidden'&&el.tabIndex>=0)
}
function clearPadFocus(){dlg.querySelectorAll(".pad-focus").forEach(el=>el.classList.remove("pad-focus"))}
document.addEventListener?.("pointerdown",clearPadFocus,true)
function focusMenu(delta){
 let items=menuItems();if(!items.length)return
 let i=items.indexOf(document.activeElement)
 const j=i<0?(delta<0?items.length-1:0):(i+items.length+delta)%items.length
 clearPadFocus();items[j].classList.add("pad-focus");items[j].focus();items[j].scrollIntoView({block:'nearest',inline:'nearest'})
}
function stepMenu(delta,horizontal){
 const active=document.activeElement
 if(!horizontal||active?.tagName!=='SELECT'||!menuItems().includes(active)){focusMenu(delta);return}
 // A controller cannot reliably open the platform select picker through an
 // untrusted WebView JS click. Keep focus and step the enabled options instead.
 const options=Array.from(active.options)
 let next=active.selectedIndex+(delta<0?-1:1)
 while(next>=0&&next<options.length){
  const o=options[next]
  if(!o.disabled&&!o.hidden&&!(o.parentElement?.tagName==='OPTGROUP'&&o.parentElement.disabled)){
   active.selectedIndex=next
   active.dispatchEvent(new Event('input',{bubbles:true}))
   active.dispatchEvent(new Event('change',{bubbles:true}))
   break
  }
  next+=delta<0?-1:1
 }
 clearPadFocus();active.classList.add("pad-focus")
}
function activateMenu(){
 const active=document.activeElement
 if(!menuItems().includes(active)){focusMenu(1);return}
 if(active.tagName==='SELECT'){active.focus();return}
 if(active.tagName==='INPUT'&&!['button','submit','checkbox','radio','file'].includes(active.type)){active.focus();return}
 active.click()
}
let navRepeat=0,navDirection=0
function control(dt,worldDt=dt){
 syncModal()
 if(typeof diagnosticsCaptureControllerTick==='function'&&diagnosticsCaptureControllerTick()){prior=[];padMoveArmed=false;padActionsArmed=false;padMenuArmed=false;navRepeat=0;navDirection=0;return}
 const pad=readPad(),held=i=>!!pad?.buttons[i]
 const axis=radial(pad?.axes[0],pad?.axes[1])
 const moveHeld=Math.hypot(...axis)>0||held(12)||held(13)||held(14)||held(15)
 const anyHeld=!!pad?.buttons.some(Boolean)
 if(joystickPointer===null&&pad&&(anyHeld||moveHeld)&&typeof v10HudInput==='function')v10HudInput('controller')
 if(!moveHeld&&joystickPointer===null)padMoveArmed=true
 if(!anyHeld)padActionsArmed=true
 const edge=i=>padActionsArmed&&held(i)&&!prior[i]
 if(joystickPointer!==null)padMoveArmed=false
 if(edge(1)){if(target||paths.length)halt();else back()}
 else if(edge(3))mapMenu()
 else if(dlg.open){
  const vertical=held(12)?-1:held(13)?1:0
  const horizontal=held(14)?-1:held(15)?1:0
  const d=vertical||horizontal,selectStep=!vertical&&!!horizontal
  const fresh=edge(12)||edge(14)||edge(13)||edge(15)
  if(!d){navRepeat=0;navDirection=0;padMenuArmed=true}
  else if(padActionsArmed&&padMenuArmed){
   if(fresh||d!==navDirection){stepMenu(d,selectStep);navRepeat=.36;navDirection=d}
   else if((navRepeat-=Math.max(0,dt))<=0){stepMenu(d,selectStep);navRepeat=.13}
  }
  if(edge(0))activateMenu()
 }else if(edge(0))use()
 prior=pad?pad.buttons.slice():[]
 syncModal()
 if(dlg.open)return
 navRepeat=0;navDirection=0
 const key=(a,b)=>+(keys.has(a)||keys.has(b))
 const kx=key('d','arrowright')-key('a','arrowleft'),kz=key('s','arrowdown')-key('w','arrowup')
 let x=kx,z=kz
 if(joystickPointer!==null){x=stick[0];z=stick[1]}
 else if(padMoveArmed){x+=held(15)-held(14)+axis[0];z+=held(13)-held(12)+axis[1]}
 const running=keys.has('shift')||(joystickPointer===null&&padMoveArmed&&held(2))
 move(worldDt,x,z,running)
}
function tick(ms){
 requestAnimationFrame(tick)
 if(document.hidden||ms-frameTime<15)return
 const elapsed=(ms-frameTime)/1000;let dt=Math.min(.05,elapsed);frameTime=ms;t=ms/1000
 control(dt,elapsed>.75?dt:Math.min(.2,elapsed))
 if(dlg.open){if(typeof diagnosticsWorldBlocked==='function')diagnosticsWorldBlocked();if(stage)meeting();return}
 if(journey&&Date.now()-journey.start>=journey.duration)arrive()
 if(typeof gtaLoungeFrame==='function')gtaLoungeFrame(ms)
 commute(Date.now()/1000);camera(1-Math.exp(-dt*8));choose()
 render();paintMarkers();chatter()
 if(typeof diagnosticsWorldFrame==='function')diagnosticsWorldFrame(ms)
 if(area>=0&&area<7){
  let [a,b,k]=projectFloor(0,5.08)
  if(b<height*.94&&dist(player,points[0])>1.12){
   const rect=badge(a,b,'Central',cream,false)
   hits.unshift([...rect,points[0]])
  }
 }
 if(ms-buttonTime>115){
  if(typeof v10HudClock==='function')v10HudClock();else $('#clock').textContent=typeof StationUKClock!=='undefined'?StationUKClock.formatTime()+' '+StationUKClock.zone():new Date().toTimeString().slice(0,5)
  if(typeof v10HudPrompt==='function')v10HudPrompt(near,target)
  else $('#enter').textContent=target?'Stop':(near.i!==undefined||near.guestSocial?'Talk · ':'')+near.name.slice(0,24)
  buttonTime=ms
 }
}
refresh();layout();populate();camera(1);bake();choose()
if(typeof v10HudClock==='function')v10HudClock()
if(typeof v10HudPrompt==='function')v10HudPrompt(near,target)
else $('#enter').textContent=near?.name||'Games'
$('#leave').hidden=false;$('#leave').textContent='Community'
if(!save.visits.length)note('Tap a socket to enter · Link your ROM folder in Games')
requestAnimationFrame(tick)

