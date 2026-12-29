'use strict'
let hits=[],stick=[0,0],keys=new Set(),prior=[],last=0,frameTime=0,buttonTime=0
function visit(i){
 if(area===i){back();walkTo(points[1]);return}
 if(area>=0)travel(-1)
 walkTo(points[i])
}
function mapMenu(){
 panel('Central Station')
 let m=add('div','');m.id='roomMap'
 places.forEach((p,i)=>{
  let el=add('button',p.name,m);el.style.setProperty('--accent',p.col)
  add('span',i===area?'Inside':save.visits.includes(i)?'Visited':'Explore',el)
  el.onclick=()=>{panel(p.name);add('p',p.action)
   btn('Walk there',()=>visit(i));btn('Express',()=>travel(i)).className='go'
   btn('Back to map',mapMenu)}
 })
 let home=add('button','Central',m);home.onclick=()=>travel(-1,0)
 add('p',save.visits.length+'/7 visited   ·   '+save.coins+' tickets   ·   '+save.collected.length+' flowers')
 btn('Night book',journal);btn('Favourites',()=>favourites())
 btn(save.zoom?'Wider view':'Closer view',()=>{save.zoom=save.zoom?0:1;persist();back()})
 btn('Controls',()=>{panel('Getting around');add('p','Use the stick or tap the floor. Tap signs and neighbours to walk over. The express pads open the map. Select a venue for a walk or an instant ride.');add('p','Controller: left stick to walk, A to interact, B to go back and Y for the map. Use the D-pad to cycle menu items. Keyboard: WASD, Enter and M.')})
}
function projectFloor(x,z){
 if(gl)return project(x,0,z)
 let k=height/17
 return [width/2+(x-view.x)*k,height*.54+z*k,k]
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
 const a=actors.find(p=>p.i===+raw[0])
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
function paintMarkers(){
 hits=[]
 
 const ordered=points.slice().sort((a,b)=>a.x-b.x)
 for(let p of ordered){
  const [u,v,k]=projectFloor(p.x,p.z)
  let active=target===p||near===p,door=area<0&&p.z<0
  if(u<-k*2.4||u>width+k*2.4||v>height*1.2)continue
  if(door&&gl){
   let top=project(p.x,3.96,-4.27)[1]
   hits.push([u-k*3.14,top,u+k*3.14,v,p])
   if(active){pen.fillStyle=p.col;pen.fillRect(u-k*.76,top-2*ratio,k*1.52,2*ratio)}
  }else{
   let y=gl?project(p.x,p.sign,p.z)[1]:v-.65*k
   if(gl&&area>=0&&p.sign<2.25)y=v+k*.39
   if(area>=0&&area<7&&p===points[0])continue
   if(area>=0&&area!==7&&p===points[1]&&gl){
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
 const [u,v,k]=projectFloor(player.x,player.z)
 pen.fillStyle=ice;pen.beginPath();pen.moveTo(u-5*ratio,v-1.98*k);pen.lineTo(u+5*ratio,v-1.98*k);pen.lineTo(u,v-1.98*k+6*ratio);pen.fill()
}
function choose(){
 near=null
 let distance=Infinity
 for(let p of [...points,...actors]){
  let d=dist(player,p)
  if(d<=p.reach&&d<distance){near=p;distance=d}
 }
 if(!near)near=area===7?points[0]:area<0?points[limit(Math.round(player.x/8)+3,0,6)]:points[1]
}
function use(){
 if(dlg.open)return
 if(target){halt();return}
 choose()
 if(dist(player,near)<=near.reach){halt();near.action()}else walkTo(near)
}
$('#enter').onclick=use
glass.onpointerdown=e=>{
 if(dlg.open)return
 let u=e.clientX*ratio,v=e.clientY*ratio
 for(let j=hits.length-1;j>=0;j--){
  let [l,b,r,f,p]=hits[j]
  if(u>=l&&u<=r&&v>=b&&v<=f){
   if(p.broadcast||(p.i!==undefined&&area<0)){halt();p.action()}
   else walkTo(p)
   return
  }
 }
 let [x,z]=gl?ground(u,v):[(u-width/2)*17/height+view.x,(v/height-.54)*17]
 walkTo({x:limit(x,bounds[0],bounds[1]),z:limit(z,bounds[2],bounds[3])},false)
}
const joystick=$('#stick')
function steer(e){
 let b=joystick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
 let r=Math.max(b.width*.32,Math.hypot(x,z));stick=[x/r,z/r]
 $('#nub').style.transform='translate('+stick[0]*65+'%,'+stick[1]*65+'%)'
}
joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);steer(e)}
joystick.onpointermove=e=>{if(joystick.hasPointerCapture(e.pointerId))steer(e)}
function release(){stick=[0,0];$('#nub').style.transform='';keys.clear()}
joystick.onlostpointercapture=release
window.onblur=release
document.addEventListener?.('visibilitychange',()=>{
 if(document.hidden){
  release();if(playing)playing.pause()
  if(lastRadio!==null)clearTimeout(active)
 }else if(lastRadio!==null&&dlg.open)join(lastRadio)
})
window.onresize=size
window.onkeydown=e=>{
 if(dlg.open||e.repeat)return
 keys.add(e.key.toLowerCase())
 if(e.key==='Enter')use()
 if(e.key.toLowerCase()==='m')mapMenu()
 if(e.key==='Escape')back()
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
function control(dt){
 const pad=navigator.getGamepads?.()?.find?.(p=>p&&p.connected)
 const held=i=>!!pad?.buttons[i]?.pressed
 const edge=i=>held(i)&&!prior[i]
 if(edge(1)){if(target||paths.length)halt();else back()}
 else if(edge(3))mapMenu()
 else if(dlg.open){
  const items=[...dlg.querySelectorAll('button:not(:disabled),input,summary')]
  let delta=edge(12)||edge(14)?-1:edge(13)||edge(15)?1:0
  if(delta&&items.length)items[(items.indexOf(document.activeElement)+items.length+delta)%items.length].focus()
  if(edge(0)&&dlg.contains(document.activeElement))document.activeElement.click()
 }else if(edge(0))use()
 prior=pad?Array.from(pad.buttons,b=>b.pressed):[]
 if(dlg.open)return
 const key=(a,b)=>+(keys.has(a)||keys.has(b))
 let x=stick[0]+key('d','arrowright')-key('a','arrowleft')+held(15)-held(14)+(pad?.axes[0]||0)
 let z=stick[1]+key('s','arrowdown')-key('w','arrowup')+held(13)-held(12)+(pad?.axes[1]||0)
 move(dt,x,z,held(2)||keys.has('shift'))
}
function tick(ms){
 requestAnimationFrame(tick)
 if(document.hidden||ms-frameTime<15)return
 let dt=Math.min(.05,(ms-frameTime)/1000);frameTime=ms;t=ms/1000
 control(dt)
 if(dlg.open){if(stage)meeting();return}
 if(journey&&Date.now()-journey.start>=journey.duration)arrive()
 commute(Date.now()/1000);camera(1-Math.exp(-dt*8));choose()
 render();paintMarkers();chatter()
 if(area>=0&&area<7){
  let [a,b,k]=projectFloor(0,5.08)
  if(b<height*.94&&dist(player,points[0])>1.12){
   const rect=badge(a,b,'Central',cream,false)
   hits.unshift([...rect,points[0]])
  }
 }
 if(ms-buttonTime>115){
  $('#clock').textContent=new Date().toTimeString().slice(0,5)
  $('#enter').textContent=target?'Stop':(near.i!==undefined?'Talk · ':'')+near.name.slice(0,24)
  buttonTime=ms
 }
}
refresh();layout();populate();camera(1);bake();choose()
$('#enter').textContent='Bad Company'
if(!save.visits.length)note('Tap a sign to enter · Drag the stick to walk')
requestAnimationFrame(tick)

