'use strict'
const $=s=>document.querySelector(s),dlg=$('dialog'),body=$('section'),native=window.Station
let lastRadio=null,portraits={},stage=null,c,active=null,playing=null,token=0,pageIndex=0
const mint='#83ffda',warm='#ffca79',pink='#ff829f',ink='#10112b',colors=[mint,warm,pink,'#caa6ff','#87c6ff','#fc885c']
function box(a,b,w,h,f){c.fillStyle=f;c.fillRect(Math.round(a),Math.round(b),w,h)}
function txt(s,a,b,f,n=9){c.textAlign='center';c.fillStyle=f;c.font='bold '+n+'px monospace';c.fillText(s,Math.round(a),Math.round(b))}
function actor(u,v,i,walking){
 let f=i<0?'#fbfbff':colors[i],bob=walking?Math.floor(Math.sin(t*15)*1.5):Math.round(Math.sin(t*3+i)*.6)
 if(portraits[i]){
  box(u-11,v-2,22,4,'#10112ba0')
  c.drawImage(portraits[i],Math.round(u)-20,Math.round(v)-40+bob,40,40)
  return
 }
 if(typeof drawStationHumanThumbnail==='function'&&drawStationHumanThumbnail(u,v,i,walking))return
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
 stage=null;lastRadio=null
 token++;clearTimeout(active);if(typeof guestAudioStop==='function')guestAudioStop();if(playing){playing.pause();URL.revokeObjectURL(playing.src);playing=null}
}
function back(){if(dlg.open){if(typeof cabinetResetMedia==='function')cabinetResetMedia();if(body.dataset)delete body.dataset.cabinetPanel;stop();dlg.close();body.replaceChildren()}else if(target||paths.length)halt();else if(journey)arrive();else if(area>=0)leaveArea()}
dlg.oncancel=e=>{e.preventDefault();back()}
function add(tag,s,root=body){let e=document.createElement(tag);e.textContent=s;root.append(e);return e}
function btn(s,fn){let e=add('button',s);e.onclick=fn;return e}
function panel(s){
 if(typeof cabinetResetMedia==='function')cabinetResetMedia();if(body.dataset)delete body.dataset.cabinetPanel;stop();halt();body.replaceChildren()
 add('small','NIGHTSHIFT  /  CENTRAL');add('h2',s)
 if(typeof v10PanelChrome==='function')v10PanelChrome()
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function apps(){
 panel('Departures')
 if(typeof diagnosticsMenu==='function')btn('Station diagnostics',()=>diagnosticsMenu())
 if(!native)return add('p','Installed apps are available in the Android build.')
 let list=Object.entries(JSON.parse(native.apps())).sort((a,b)=>a[1].localeCompare(b[1]))
 let q=add('input','');q.placeholder='Find an app'
 let items=list.map(([id,name])=>{
  let item=btn(name,()=>native.launch(id))
  return item
 })
 btn('Edit favourites',()=>favourites(true))
 q.oninput=()=>items.forEach(e=>e.hidden=!e.textContent.toLowerCase().includes(q.value.toLowerCase()))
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
 if(typeof diagnosticsMenu==='function')btn('Station diagnostics',()=>diagnosticsMenu())
 titles.forEach((name,i)=>{
 let s=slot(i);add('p',name+'  ·  '+sceneNames[s.key]+'  ·  '+s.left+'s left')
 btn('Walk there',()=>visit(i?2:3));btn('Listen live',()=>join(i))
 })
 if(typeof appendLifeAgenda==='function')appendLifeAgenda()
 if(area>=8&&typeof appendDistrictSessions==='function')appendDistrictSessions(area)
 if(typeof guestMeetingsMenu==='function')btn('Visiting game characters',guestMeetingsMenu);
 if(typeof guestAgendaMenu==='function')btn('Guest timetable',()=>guestAgendaMenu());
 btn('Ask the group',ask);btn('Extended sessions',programmeMenu);btn('All sessions',archive);btn('Night Gazette',gazette)
}
function join(room){
 let s=slot(room)
 line(s.key,s.index,room,s.wait)
}
function line(key,i,room=null,remaining=0,programme=null){
 const live=room!==null,list=scripts[key],id=key+'-'+i,raw=list[i]
 if(!save.seen.includes(key)){save.seen.push(key);persist()}
 panel(live?titles[room]:'After hours');lastRadio=room
 let surface=add('canvas','');surface.width=206;surface.height=60
 surface.style.cssText='position:static;width:100%;height:min(20vh,132px);object-fit:contain'
 stage=[surface,parseInt(raw[0],36),[...new Set(list.map(v=>parseInt(v[0],36)))]]
 meeting()
 let current=token
 add('b',cast[parseInt(raw[0],36)].toUpperCase()+'  /  '+(live?'LIVE':'TAKE '+(i+1)+' OF '+list.length))
 add('p',raw.slice(1)).id='speech'
 let status=add('small',(sceneNames[key]||'Advice')+' · CAPTIONS')
 add('br','')
 if(programme){programme.controls(current)}else if(live){
 btn('From the start',()=>line(key,0));btn('Ask the group',ask)
 active=setTimeout(()=>join(room),remaining+15)
 }else{
 if(i)btn('Previous',()=>line(key,i-1))
 if(i+1<list.length)btn('Next →',()=>line(key,i+1)).className='go'
 else if(advice[key]){
 let a=advice[key];btn(a[1],()=>line(a[2],0));btn(a[3],()=>line(a[4],0))
 }else if(typeof districtScenePlace==='function'&&districtScenePlace(key)!==null){btn('Back to local stories',()=>districtSessions(districtScenePlace(key)))}
 else{btn('Another topic',ask);btn('Back to live',()=>join(rooms[1].includes(key)?1:0))}
 }
 if(db){
 let r=db.transaction('clips').objectStore('clips').get(id)
 r.onsuccess=()=>{
 if(!r.result||current!==token||document.hidden)return
 playing=new Audio(URL.createObjectURL(r.result))
 status.textContent=id+' · ORIGINAL CLIP'
 if(live)playing.onloadedmetadata=()=>{
  if(current!==token||!playing)return
  const offset=(room===0?8:5.5)-remaining/1000
  if(offset>0&&offset<playing.duration)playing.currentTime=offset
 }
 if(!programme||programme.canPlay())playing.play().catch(()=>{if(current===token)status.textContent=id+' · TAP REPLAY'})
 btn('Replay',()=>{playing.currentTime=0;playing.play().catch(()=>status.textContent='Unable to play clip')})
 }
 }
}
function ask(){
 panel('Take a chair')
 add('p','Pick a subject or describe it briefly. Keywords choose a scripted scene. Your words stay here and are discarded when you leave.')
 let q=add('input','');q.placeholder='What’s on your mind?';q.autocomplete='off'
 btn('Find a scene',()=>line(adviceSceneFor(q.value),0))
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
 scripts[k].forEach((s,i)=>add('p',k+'-'+i+' / '+cast[parseInt(s[0],36)]+' — '+s.slice(1),d))
 }
}
