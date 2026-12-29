'use strict'
const $=s=>document.querySelector(s),cv=$('canvas'),dlg=$('dialog'),body=$('section'),native=window.Station
let c=cv.getContext("2d"),portraits={},stage=null
let W,H=300,x=460,y=244,goal=x,gy=y,cam=0,held=0,last=0,t=0,auto=null,active=null,playing=null,token=0
const mint='#83ffda',warm='#ffca79',pink='#ff829f',ink='#10112b',colors=[mint,warm,pink,'#caa6ff','#87c6ff','#fc885c']
function resize(){W=Math.round(innerWidth/innerHeight*H);cv.width=W;cv.height=H;c.imageSmoothingEnabled=false}
resize();onresize=resize
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function box(a,b,w,h,f){c.fillStyle=f;c.fillRect(Math.round(a),Math.round(b),w,h)}
function txt(s,a,b,f,n=9){c.textAlign='center';c.fillStyle=f;c.font='bold '+n+'px monospace';c.fillText(s,Math.round(a),Math.round(b))}
let doors=[[120,'APPS',colors[4],apps],[290,'MOON CAFÉ',warm,()=>join(1)],[460,'BAD COMPANY',pink,()=>join(0)],[630,'GAME VAULT',mint,library],[800,'SOUND BOOTH',colors[3],booth]]
function refresh(){
 doors.length=5
 if(native)Object.entries(JSON.parse(native.titles())).forEach(([id,name],i)=>doors.push([970+i*170,name.slice(0,15),colors[i%6],()=>game(id,name)]))
}
refresh()
function nearest(){return doors.reduce((a,b)=>Math.abs(a[0]-x)<Math.abs(b[0]-x)?a:b)}
function go(d){goal=d[0];gy=221;auto=d}
function use(){if(!dlg.open)go(nearest())}
$('#enter').onclick=use
for(let [el,dir] of [['#left',-1],['#right',1]]){
 let e=$(el);e.onpointerdown=a=>{e.setPointerCapture(a.pointerId);held=dir;auto=null}
 e.onlostpointercapture=()=>held=0
}
cv.onpointerdown=e=>{
 let u=e.clientX*W/innerWidth+cam,v=e.clientY*H/innerHeight
 let d=doors.find(a=>Math.abs(a[0]-u)<76)
 if(d&&v>108&&v<215)go(d)
 else{goal=clamp(u,45,doors.at(-1)[0]+80);gy=clamp(v,216,267);auto=null}
}
onkeydown=e=>{
 if(dlg.open)return
 if(['ArrowLeft','a','ArrowRight','d'].includes(e.key)){held=['a','ArrowLeft'].includes(e.key)?-1:1;auto=null}
 if(e.key==='Enter')use()
}
onkeyup=()=>held=0;onblur=()=>held=0
function actor(u,v,i,walking){
 let f=i<0?'#fbfbff':colors[i],bob=walking?Math.floor(Math.sin(t*15)*1.5):Math.round(Math.sin(t*3+i)*.6)
 if(portraits[i]){
  box(u-11,v-2,22,4,'#10112ba0')
  c.drawImage(portraits[i],Math.round(u)-20,Math.round(v)-40+bob,40,40)
  return
 }
 box(u-10,v-2,21,4,'#10112ba0')
 for(let s of [-1,1])box(u+s*4-2,v-7,5,7+(walking?s*bob:0),ink)
 v+=bob
 box(u-8,v-19,16,14,ink);box(u-6,v-18,12,10,f);box(u-2,v-17,4,8,'#404269')
 box(u-10,v-33,20,16,ink);box(u-8,v-31,16,12,f);box(u-7,v-28,14,7,ink)
 for(let s of [-1,1]){box(u+s*4-1,v-26,2,3,'white');box(u+s*9-2,v-16,4,7,f)}
 if(i===1||i===3){box(u-9,v-37,4,6,f);box(u+5,v-37,4,6,f)}
 else if(i===2){box(u-2,v-39,3,8,ink);box(u-3,v-40,6,4,f)}
 else if(i===0||i===4){box(u-12,v-32,24,3,f);box(u-6,v-37,12,5,f)}
 if(i<0)txt('▼',u,v-39,mint,11)
}
function paint(){
 let g=c.createLinearGradient(0,0,0,145);g.addColorStop(0,'#141030');g.addColorStop(.65,'#63478b');g.addColorStop(1,'#fd8b8e');box(0,0,W,H,g)
 for(let i=0;i<90;i++)box((i*197+W*2-cam*.05)%W,i*31%99,1,1,'#ffefd9')
 c.fillStyle='#ffe7b2';c.beginPath();c.arc(W*.7-cam*.035,69,22,0,7);c.fill()
 for(let i=-2;i<(W+cam*.25)/22+3;i++){
 let a=i*22-cam*.25,h=26+Math.abs(i*47%51)
 box(a,146-h,21,h,'#322858');box(a+4,141-h,8,6,'#322858')
 for(let j=0;j<h-8;j+=7)for(let k=2;k<17;k+=5)if((j+k+i)%3)box(a+k,149-h+j,2,3,(j+i)%4?'#83619a':warm)
 }
 for(let i=-1;i<W/105+1;i++){
 let a=i*105+(t*31-cam*.65)%105
 box(a,104,102,36,ink);box(a+2,106,98,3,pink)
 for(let j=5;j<94;j+=19)box(a+j,111,15,12,'#ffbf8b')
 }
 box(0,132,W,82,'#201c40');box(0,210,W,90,'#37375e')
 for(let j=0;j<90;j+=16){box(0,210+j,W,1,'#242447');for(let a=-cam%54-(j%32);a<W;a+=54)box(a,210+j,1,16,'#242447')}
 for(let [p,name,f] of doors){
 let a=p-cam;if(a<-100||a>W+100)continue
 box(a-85,95,9,116,ink);box(a-87,91,13,9,'#635287')
 box(a-74,130,149,81,ink);box(a-70,135,141,72,'#41365e')
 box(a-74,132,149,2,f);box(a-64,139,128,25,ink)
 c.shadowBlur=7;c.shadowColor=f;txt(name,a,155,f,12);c.shadowBlur=0
 for(let s of [-1,1]){
 box(a+s*47-15,171,30,28,ink);box(a+s*47-13,173,26,23,f)
 for(let j=0;j<4;j++)box(a+s*47-13,175+j*6,26,2,'#24234577')
 box(a+s*47-2,172,3,25,ink)
 }
 box(a-24,167,48,44,ink);box(a-20,169,40,42,f);box(a-18,171,36,40,'#211937')
 txt('◆',a,193,f,12);box(a-22,208,44,3,f)
 for(let j=0;j<6;j++)box(a-23-j*3,212+j*6,46+j*6,5,f+'22')
 }
 let people=[ [x,y,-1,Math.abs(goal-x)>1] ]
 for(let i=0;i<6;i++)people.push([410+i*24+Math.sin(t*.32+i*4)*(125+i*29),222+i%3*19,i,true])
 people.sort((a,b)=>a[1]-b[1]).forEach(([u,v,i,m])=>actor(u-cam,v,i,m))
 box(0,277,W,23,ink);box(0,277,W,2,'#9786bb')
 for(let i=-cam%27;i<W;i+=27)box(i,273,15,3,warm)
}
let pressed=false
function tick(ms){
 t=ms/1000;let dt=Math.min(.05,t-last);last=t
 let pad=navigator.getGamepads?.()[0],down=pad?.buttons[0]?.pressed
 if(!dlg.open){
 let dir=held||(pad?.buttons[14]?.pressed?-1:pad?.buttons[15]?.pressed?1:Math.abs(pad?.axes[0])>.25?pad.axes[0]:0)
 if(dir){auto=null;goal=clamp(x+dir*40,45,doors.at(-1)[0]+80)}
 if(down&&!pressed)use()
 let step=dt*128;x+=clamp(goal-x,-step,step);y+=clamp(gy-y,-step,step)
 if(auto&&x===goal&&y===gy){let d=auto;auto=null;d[3]()}
 cam=x-W/2;paint()
 $('#enter').textContent='Enter · '+nearest()[1]
 $('#hint').hidden=t>9
 $('#clock').textContent=new Date().toTimeString().slice(0,5)
 }
 if(stage)meeting()
 pressed=down;requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
function meeting(){
 let [surface,speaker,group]=stage,old=c
 c=surface.getContext("2d");c.imageSmoothingEnabled=false
 box(0,0,206,60,'#30274b');box(0,39,206,21,'#514164')
 for(let u=4;u<205;u+=12)box(u,0,2,38,'#473557')
 group.forEach((member,j)=>{
  let u=103+(j-(group.length-1)/2)*55
  let lit=member===speaker
  box(u-18,2,36,2,lit?colors[member]:'#655468')
  if(lit)box(u-17,4,34,48,colors[member]+'25')
  box(u-13,30,26,22,ink)
  actor(u,53,member,false)
  if(lit)txt('▼',u,11,colors[member],7)
 })
 box(18,51,170,9,ink);box(18,51,170,2,warm)
 c=old
}
function stop(){
 stage=null
 token++;clearTimeout(active);if(playing){playing.pause();URL.revokeObjectURL(playing.src);playing=null}
}
function back(){stop();dlg.close()}
dlg.oncancel=stop
function add(tag,s,root=body){let e=document.createElement(tag);e.textContent=s;root.append(e);return e}
function btn(s,fn){let e=add('button',s);e.onclick=fn;return e}
function panel(s){
 stop();held=0;auto=null;goal=x;body.replaceChildren()
 add('small','NIGHTSHIFT  /  CENTRAL');add('h2',s)
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function apps(){
 panel('Departures')
 if(!native)return add('p','Installed apps are available in the Android build.')
 let list=Object.entries(JSON.parse(native.apps())).sort((a,b)=>a[1].localeCompare(b[1]))
 let q=add('input','');q.placeholder='Find an app'
 let items=list.map(([id,name])=>btn(name,()=>native.launch(id)))
 q.oninput=()=>items.forEach(e=>e.hidden=!e.textContent.toLowerCase().includes(q.value.toLowerCase()))
}
function library(){
 panel('Game vault');refresh()
 add('p','Link a game file to add a door. Opening it needs an installed emulator that accepts Android file links.')
 if(native)btn('＋ Link ROM',()=>native.pick()).className='go'
 else add('p','File linking is available on Android.')
 for(let d of doors.slice(5))btn(d[1],()=>{back();go(d)})
}
function game(id,name){
 panel(name);btn('Open with…',()=>native.play(id)).className='go'
 btn('Unlink door',()=>{native.forget(id);library()})
}
const rooms=[['chairs','credit','breaks'],['tea','quiz']],titles=['Villains Anonymous','Midnight café']
function slot(room,now=Date.now()){
 const keys=rooms[room],dur=keys.map(k=>scripts[k].length*(room?5500:8000)),total=dur.reduce((a,b)=>a+b)
 let n=now%total,i=0
 while(n>=dur[i])n-=dur[i++]
 let pace=room?5500:8000
 return {key:keys[i],index:Math.floor(n/pace),wait:pace-n%pace,left:Math.ceil((dur[i]-n)/1000)}
}
function eventsMenu(){
 panel('On air')
 titles.forEach((name,i)=>{
 let s=slot(i);add('p',name+'  ·  '+s.key+'  ·  '+s.left+'s left')
 btn('Walk there',()=>{back();go(doors[i?1:2])});btn('Listen live',()=>join(i))
 })
 btn('Ask the group',ask)
}
function join(room){
 let s=slot(room)
 line(s.key,s.index,room)
}
function line(key,i,room=null){
 const live=room!==null,list=scripts[key],id=key+'-'+i,raw=list[i]
 panel(live?titles[room]:'After hours')
 let surface=add('canvas','');surface.width=206;surface.height=60
 surface.style.cssText='position:static;width:100%;height:min(24vh,145px);object-fit:contain'
 stage=[surface,+raw[0],room===1||['tea','quiz'].includes(key)?[3,4]:[0,1,2]]
 meeting()
 let current=token
 add('b',cast[+raw[0]].toUpperCase()+'  /  '+(live?'LIVE':'TAKE '+(i+1)+' OF '+list.length))
 add('p',raw.slice(1)).id='speech'
 let status=add('small',id+' · CAPTIONS')
 add('p','')
 if(live){
 btn('From the start',()=>line(key,0));btn('Ask the group',ask)
 active=setTimeout(()=>join(room),slot(room).wait+15)
 }else{
 if(i)btn('Previous',()=>line(key,i-1))
 if(i+1<list.length)btn('Next →',()=>line(key,i+1)).className='go'
 else if(advice[key]){
 let a=advice[key];btn(a[1],()=>line(a[2],0));btn(a[3],()=>line(a[4],0))
 }else{btn('Another topic',ask);btn('Back to live',()=>join(0))}
 }
 if(db){
 let r=db.transaction('clips').objectStore('clips').get(id)
 r.onsuccess=()=>{
 if(!r.result||current!==token)return
 playing=new Audio(URL.createObjectURL(r.result))
 status.textContent=id+' · ORIGINAL CLIP'
 playing.play().catch(()=>{if(current===token)status.textContent=id+' · TAP REPLAY'})
 btn('Replay',()=>{playing.currentTime=0;playing.play()})
 }
 }
}
function ask(){
 panel('Take a chair')
 add('p','Pick a subject or describe it briefly. Keywords choose a scripted scene. Your words stay here and are discarded when you leave.')
 let q=add('input','');q.placeholder='What’s on your mind?';q.autocomplete='off'
 btn('Find a scene',()=>line(/friend|argu|fight|row\b/i.test(q.value)?'friend':/lonely|alone|left out/i.test(q.value)?'lonely':/work|build|game|project|making/i.test(q.value)?'build':'open',0))
 add('p','')
 for(let k in advice)btn(advice[k][0],()=>line(k,0))
}
let db
const req=indexedDB.open('nightshift',1)
req.onupgradeneeded=()=>req.result.createObjectStore('clips')
function loadArt(){
 cast.forEach((name,i)=>{
 let r=db.transaction('clips').objectStore('clips').get(name)
 r.onsuccess=()=>{if(r.result){
 let pic=new Image(),url=URL.createObjectURL(r.result)
 pic.onload=()=>{portraits[i]=pic;URL.revokeObjectURL(url)}
 pic.onerror=()=>URL.revokeObjectURL(url)
 pic.src=url
 }}
 })
}
req.onsuccess=()=>{db=req.result;loadArt()}
function booth(){
 panel('Sound booth')
 add('p','Import your original recordings by line ID, e.g. chairs-0.ogg. Missing lines use captions. Live slots last 8s at the club and 5.5s at the café.')
 if(!db)return add('p','Local audio storage unavailable.')
 let files=add('input','');files.type='file';files.multiple=true;files.accept='audio/*,image/png'
 add('p','Optional square sprite portraits · '+cast.map(n=>n+'.png').join(', '))
 let status=add('p','')
 files.onchange=()=>{
 let tr=db.transaction('clips','readwrite'),n=0
 for(let f of files.files){
 let name=cast.find(n=>n+'.png'===f.name)
 if(name&&f.size<=2000000){tr.objectStore('clips').put(f,name);n++;continue}
 let m=f.name.match(/^([a-z]+)-(\d+)\.(ogg|mp3|wav|m4a)$/i)
 if(!m||!Object.hasOwn(scripts,m[1])||!scripts[m[1]][+m[2]])continue
 tr.objectStore('clips').put(f,m[1]+'-'+Number(m[2]));n++
 }
 tr.oncomplete=()=>{loadArt();status.textContent=n+' files saved'}
 tr.onabort=()=>status.textContent='Import failed. Check storage.'
 }
 for(let k in scripts){
 let d=add('details','');add('summary',k+' · '+scripts[k].length+' lines',d)
 scripts[k].forEach((s,i)=>add('p',k+'-'+i+' / '+cast[s[0]]+' — '+s.slice(1),d))
 }
}
