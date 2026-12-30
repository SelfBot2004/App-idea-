'use strict'
// Optional user-supplied local clips only. Never fetch, generate, authenticate
// or represent a recording as the official source of a fictional caption.
// Isolated namespace in the existing private clips store. Each dialogue clip is
// bound to an immutable caption; each cue is bound to a speaker within a scene.
const GUEST_AUDIO_NS='guest-audio-v1:'
const GUEST_AUDIO_LIMIT=Object.freeze({dialogue:2000000,cue:400000,total:64000000,count:512})
const GUEST_AUDIO_ACCEPT='.wav,.ogg,.mp3,.m4a,audio/wav,audio/ogg,audio/mpeg,audio/mp4'
let guestAudioRun=null
const guestAudioChecks=new Set()
function guestAudioScope(frozen){
 return JSON.stringify(Object.keys(frozen).sort().map(g=>[g,frozen[g]]))
}
function guestAudioRef(scene,branch,index,item,frozen,kind){
 const scope=guestAudioScope(frozen)
 const captionId='guest-'+scene.id+'--'+(branch===null?'base':'ending-'+branch)+'-'+index
 const lineId=kind==='cue'?'guest-'+scene.id+'--cue-'+encodeURIComponent(item[0]):captionId
 const seconds=kind==='cue'?2:guestPace[scene.pace]/1000
 return Object.freeze({v:1,key:GUEST_AUDIO_NS+lineId+':'+encodeURIComponent(scope),lineId,scope,scene:scene.id,speaker:item[0],
  kind,caption:kind==='dialogue'?item[1]:null,maxSeconds:seconds,maxBytes:GUEST_AUDIO_LIMIT[kind]})
}
function guestAudioFileOK(file,maxBytes){
 return file instanceof Blob&&Number.isSafeInteger(file.size)&&file.size>0&&file.size<=maxBytes&&
  (file.type===''||file.type==='application/octet-stream'||file.type.startsWith('audio/'))
}
function guestAudioRecord(ref,r){
 if(!r||r.v!==1||r.lineId!==ref.lineId||r.scope!==ref.scope||r.scene!==ref.scene||r.speaker!==ref.speaker||
  r.kind!==ref.kind||r.caption!==ref.caption||typeof r.name!=='string'||!/\.(wav|ogg|mp3|m4a)$/i.test(r.name)||
  !guestAudioFileOK(r.blob,ref.maxBytes)||!Number.isFinite(r.duration)||r.duration<=0||r.duration>ref.maxSeconds)return null
 return r
}
function guestAudioStopPlayback(reason=null){
 const run=guestAudioRun;if(!run)return
 guestAudioRun=null;clearInterval(run.poll);clearTimeout(run.until)
 run.audio.onended=run.audio.onerror=run.audio.onloadedmetadata=null
 try{run.audio.pause();run.audio.removeAttribute('src');run.audio.load()}catch(_){}
 if(typeof playing!=='undefined'&&playing===run.audio)playing=null
 URL.revokeObjectURL(run.url)
 if(reason&&run.status?.isConnected)run.status.textContent=reason
}
function guestAudioStop(reason=null){
 guestAudioStopPlayback(typeof reason==='string'?reason:null)
 // Pending import validation uses detached media; leaving cancels it too.
 for(const cancel of [...guestAudioChecks])cancel()
}
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)guestAudioStop('Audio stopped while the app was hidden. Use Play to listen again.')})
window.addEventListener?.('pagehide',guestAudioStop)
function guestAudioCheckFile(file,ref){
 if(!file||typeof file.name!=='string'||file.name.length>180||!/\.(wav|ogg|mp3|m4a)$/i.test(file.name)||
  !guestAudioFileOK(file,ref.maxBytes))return Promise.reject(Error('Choose one WAV, OGG, MP3 or M4A recording with a short filename within the displayed size limit.'))
 // Metadata is decoded by the local WebView; no network or speaker output.
 return new Promise((resolve,reject)=>{
  const media=new Audio(),url=URL.createObjectURL(file)
  let done=false,timer=null
  const finish=(duration,error)=>{
   if(done)return;done=true;guestAudioChecks.delete(cancel);clearTimeout(timer)
   media.onloadedmetadata=media.onerror=null
   try{media.pause();media.removeAttribute('src');media.load()}catch(_){}
   URL.revokeObjectURL(url)
   if(error)reject(Error(error));else resolve(duration)
  }
  const cancel=()=>finish(null,'Recording check cancelled; nothing imported.')
  guestAudioChecks.add(cancel)
  media.preload='metadata'
  media.onloadedmetadata=()=>{
   const seconds=media.duration
   if(!Number.isFinite(seconds)||seconds<=0||seconds>ref.maxSeconds)return finish(null,'Recording is longer than this slot allows, or its duration cannot be verified.')
   finish(seconds,null)
  }
  media.onerror=()=>finish(null,'This audio file could not be read by the local audio player.')
  timer=setTimeout(()=>finish(null,'The audio duration could not be verified in time.'),5000)
  media.src=url
 })
}
function guestAudioRange(){return IDBKeyRange.bound(GUEST_AUDIO_NS,'guest-audio-v1;',false,true)}
function guestAudioRead(ref){
 return new Promise(resolve=>{
  try{
   const read=db.transaction('clips').objectStore('clips').get(ref.key)
   read.onsuccess=()=>resolve(guestAudioRecord(ref,read.result))
   read.onerror=()=>resolve(null)
  }catch(_){resolve(null)}
 })
}
function guestAudioSave(ref,file,duration,guard,replace){
 return new Promise((resolve,reject)=>{
  let tx,why='Could not save this recording in local storage.'
  try{
   tx=db.transaction('clips','readwrite');const store=tx.objectStore('clips')
   let n=0,total=0,existing=false
   // Count this namespace only, with no reading/re-encoding of media bytes.
   const scan=store.openCursor(guestAudioRange())
   scan.onsuccess=()=>{
    const cursor=scan.result
    if(cursor){
     if(cursor.key===ref.key)existing=true
     else{n++;const b=cursor.value?.blob;total+=b instanceof Blob?b.size:GUEST_AUDIO_LIMIT.total}
     if(n>=GUEST_AUDIO_LIMIT.count||total>=GUEST_AUDIO_LIMIT.total){why='Guest audio storage is full. Remove old recordings in Manage saved guest audio.';tx.abort();return}
     cursor.continue();return
    }
    if(!guard()){why='Linked cabinet or caption changed; recording was not saved.';tx.abort();return}
    if(existing&&!replace){why='A recording already exists for this slot. Reload and use the labelled replacement option.';tx.abort();return}
    if(n+1>GUEST_AUDIO_LIMIT.count||total+file.size>GUEST_AUDIO_LIMIT.total){why='Guest audio storage is full. Remove old recordings in Manage saved guest audio.';tx.abort();return}
    store.put({v:1,lineId:ref.lineId,scope:ref.scope,scene:ref.scene,speaker:ref.speaker,kind:ref.kind,caption:ref.caption,
     name:file.name.slice(0,180),duration,blob:file},ref.key)
   }
   tx.oncomplete=()=>resolve(true)
   tx.onabort=tx.onerror=()=>reject(Error(why))
  }catch(_){reject(Error(why))}
 })
}
function guestAudioRemove(key){
 if(typeof key!=='string'||!key.startsWith(GUEST_AUDIO_NS))return Promise.reject(Error('Invalid guest recording.'))
 return new Promise((resolve,reject)=>{
  try{const tx=db.transaction('clips','readwrite');tx.objectStore('clips').delete(key)
   tx.oncomplete=()=>resolve(true);tx.onabort=tx.onerror=()=>reject(Error('Could not remove the local recording.'))
  }catch(_){reject(Error('Local recording storage is unavailable.'))}
 })
}
function guestAudioInventory(){
 return new Promise((resolve,reject)=>{
  const rows=[]
  try{
   const tx=db.transaction('clips'),read=tx.objectStore('clips').openCursor(guestAudioRange())
   read.onsuccess=()=>{
    const c=read.result;if(!c||rows.length>=GUEST_AUDIO_LIMIT.count){resolve(rows);return}
    const r=c.value,b=r?.blob
    rows.push({key:c.key,id:typeof r?.lineId==='string'?r.lineId:'Unknown recording',name:typeof r?.name==='string'?r.name:'Unnamed local recording',
     kind:r?.kind==='cue'?'Speaker cue (not dialogue)':'Caption recording',bytes:b instanceof Blob?b.size:0})
    c.continue()
   }
   read.onerror=()=>reject(Error('Could not read saved guest audio.'))
  }catch(_){reject(Error('Local recording storage is unavailable.'))}
 })
}
function guestAudioPlay(ref,record,guard,status){
 const r=guestAudioRecord(ref,record)
 if(!r||document.hidden||!guard())return false
 guestAudioStopPlayback()
 const audio=new Audio(),url=URL.createObjectURL(r.blob)
 const run={audio,url,status,poll:null,until:null}
 guestAudioRun=run
 // Share the normal hub's playback slot so every existing stop/pause path also
 // knows about local guest media, without touching resident recording keys.
 playing=audio
 function end(message){
  if(guestAudioRun!==run)return
  guestAudioStopPlayback()
  if(guard()&&!document.hidden)status.textContent=message
 }
 const source=ref.kind==='cue'?'User-supplied speaker cue (not spoken dialogue)':'User-supplied caption recording'
 audio.preload='auto';audio.src=url
 audio.onloadedmetadata=()=>{
  if(!guard()||!Number.isFinite(audio.duration)||audio.duration<=0||audio.duration>ref.maxSeconds)
   end('Clip unavailable; captions remain visible.')
 }
 audio.onerror=()=>end('Clip could not play; captions remain visible.')
 audio.onended=()=>end(source+' ended. Captions remain available.')
 run.poll=setInterval(()=>{
  if(document.hidden||!guard())end('Playback stopped; captions remain available.')
 },1000)
 run.until=setTimeout(()=>end('Playback limit reached; captions remain available.'),Math.ceil(ref.maxSeconds*1000)+250)
 status.textContent=source+' · playing'
 try{
  const promise=audio.play()
  promise?.catch?.(()=>end('Audio was blocked or could not play. Use the manual play button; captions remain available.'))
 }catch(_){end('Audio could not play; captions remain available.')}
 return true
}
// This panel is attached to the live caption. Every callback also checks the
// admitted cabinet fingerprint and panel token; no stale IDB completion
// can attach media to a different caption, scene or cabinet.
function guestAudioControls(ctx){
 const settings=ctx.settings
 const details=add('details','');details.id='guest-audio'
 const summary=add('summary','Local guest audio · optional',details);summary.style.cssText='min-height:44px;box-sizing:border-box;cursor:pointer;padding:10px 6px'
 details.open=!!settings.open
 const stamp=token
 details.ontoggle=()=>{if(stamp===token&&details.isConnected&&ctx.valid())settings.open=details.open}
 add('p','Only recordings you supply from local files. A caption recording should match this fan-written text. A short speaker cue is not spoken dialogue. Nightshift does not verify official source provenance, generate audio or download it; captions always remain.',details)
 const hint=add('small','',details);hint.id='guest-audio-line-id'
 if(ctx.auto)add('p','Pause auto or switch to manual before importing or removing a recording.',details)
 const lbl=add('label','Automatic-caption audio (this meeting only)',details)
 const select=document.createElement('select');select.id='guest-audio-mode';select.setAttribute('aria-label','Automatic-caption audio');lbl.append(select)
 for(const [value,text] of [['manual','Manual listening only (default)'],['dialogue','Local dialogue with auto captions'],['with-cues','Local dialogue or speaker cue with auto captions']]){
  const o=add('option',text,select);o.value=value
 }
 select.value=settings.mode
 const status=add('p','Checking local recording slots…',details);status.id='guest-audio-status';status.setAttribute('role','status')
 const controls=add('div','',details)
 controls.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:5px;align-items:start'
 const refs=['dialogue','cue'].map(kind=>guestAudioRef(ctx.scene,ctx.branch,ctx.index,ctx.item,ctx.frozen,kind))
 hint.textContent='Caption ID: '+refs[0].lineId
 let serial=0,importing=false,suppressAuto=false
 const slots=[]
 function live(){return stamp===token&&ctx.valid()&&details.isConnected}
 function linked(cancelOnStale=false){return live()&&ctx.checkLink(cancelOnStale)}
 function guard(){return linked(true)&&!document.hidden}
 function button(text,fn,root){
  const b=add('button',text,root);b.type='button';b.onclick=fn;return b
 }
 function setStatus(s){if(live())status.textContent=s}
 select.onchange=()=>{
  if(!guard())return
  settings.mode=select.value;suppressAuto=true
  guestAudioStopPlayback()
  setStatus(settings.mode==='manual'?'Automatic audio is off. You can play recordings manually.':'Opted in for the next automatic caption in this meeting. Audio never starts just from opening a new meeting.')
 }
 const stop=button('Stop this audio',()=>{
  if(!live())return
  suppressAuto=true;guestAudioStopPlayback();setStatus('Audio stopped. Captions remain available.')
 },details)
 for(const ref of refs){
  const block=add('div','',controls)
  block.style.cssText='min-width:0;border:1px solid #626b8755;border-radius:10px;padding:8px;overflow-wrap:anywhere'
  add('b',ref.kind==='cue'?'SPEAKER CUE (NOT DIALOGUE)':'CAPTION RECORDING',block)
  add('small',(ref.kind==='cue'?'Scene + speaker: '+ref.speaker:'This exact caption')+' · ≤ '+ref.maxSeconds+'s · ≤ '+(ref.maxBytes/1000000)+' MB',block).style.display='block'
  const info=add('p','Checking…',block)
  const play=button(ref.kind==='cue'?'Play speaker cue (not dialogue)':'Play caption recording',()=>{if(slot.record)guestAudioPlay(ref,slot.record,guard,status)},block);play.disabled=true
  const label=add('label','Import local recording',block);label.style.display='block'
  const input=document.createElement('input');input.type='file';input.accept=GUEST_AUDIO_ACCEPT
  input.setAttribute('aria-label',ref.kind==='cue'?'Import speaker cue':'Import caption recording');input.style.cssText='width:100%;box-sizing:border-box;margin:4px 0';input.disabled=true;label.append(input)
  const remove=button('Remove local copy',async()=>{
   if(!guard()||!slot.record||ctx.auto||importing)return
   if(remove.dataset.confirm!=='yes'){remove.dataset.confirm='yes';remove.textContent='Confirm remove local copy';setStatus('This removes only your saved Nightshift copy, not the original file.');return}
   remove.disabled=true
   try{guestAudioStopPlayback();await guestAudioRemove(ref.key);if(live()){setStatus('Local copy removed.');await reload(false)}}catch(e){setStatus(e.message);remove.disabled=false}
  },block);remove.hidden=true
  const slot={ref,record:null,play,input,info,label,remove};slots.push(slot)
  input.onchange=async()=>{
   const file=input.files?.[0],replace=!!slot.record;input.value=''
   if(!file||!guard()||ctx.auto||importing)return
   importing=true;guestAudioStopPlayback();for(const x of slots)x.input.disabled=true;setStatus('Checking local audio duration…')
   try{
    const duration=await guestAudioCheckFile(file,ref)
    if(!guard()){importing=false;if(live())for(const x of slots)x.input.disabled=ctx.auto;return}
    await guestAudioSave(ref,file,duration,guard,replace)
    importing=false;if(!live())return
    setStatus(ref.kind==='cue'?'Saved local speaker cue (not dialogue).':'Saved local caption recording. Use Play to listen.')
    await reload(false)
   }catch(e){importing=false;if(live()){setStatus(e.message);for(const x of slots)x.input.disabled=ctx.auto}}
  }
 }
 async function reload(allowAuto){
  const seq=++serial
  const records=await Promise.all(refs.map(guestAudioRead))
  if(seq!==serial||!live())return
  // A passive metadata read never changes the guest panel by itself; it simply
  // withholds all local audio if the exact grant changed. User actions or a
  // running playback still use the cancelling guard.
  if(!linked()){
   for(const slot of slots){slot.record=null;slot.play.disabled=true;slot.input.disabled=true;slot.remove.hidden=true}
   setStatus('Linked cabinet changed; local audio is unavailable. Use the meeting controls to continue or leave.')
   return
  }
  for(let i=0;i<slots.length;i++){
   const slot=slots[i],r=records[i];slot.record=r;slot.play.disabled=!r
   slot.input.disabled=ctx.auto||importing;slot.remove.hidden=!r;slot.remove.disabled=ctx.auto;delete slot.remove.dataset.confirm;slot.remove.textContent='Remove local copy'
   slot.info.textContent=r?r.name+' · '+r.duration.toFixed(2)+'s · local copy':'No recording saved. Captions only.'
   const name=slot.ref.kind==='cue'?'speaker cue':'caption recording'
   // Stable aria label keeps touch and D-pad navigation predictable.
   slot.label.firstChild.textContent=(r?'Replace local ':'Import local ')+name
  }
  summary.textContent='Local guest audio · '+(records[0]?'caption saved':records[1]?'cue saved (not dialogue)':'captions only')
  if(allowAuto){
   setStatus(records.some(Boolean)?'Local audio ready. Automatic audio is opt-in.':'No recording for this caption or speaker. Captions remain available.')
   if(ctx.auto&&!suppressAuto&&settings.mode!=='manual'&&!document.hidden){
    const i=records[0]?0:settings.mode==='with-cues'&&records[1]?1:-1
    if(i>=0)guestAudioPlay(refs[i],records[i],guard,status)
   }
  }
 }
 if(typeof db==='undefined'||!db){status.textContent='Local audio storage is not available yet. Reopen the caption to retry.';return}
 reload(true)
}
function guestAudioManager(){
 panel('Saved guest audio')
 add('p','Local guest caption recordings and scene speaker cues. These are your private Nightshift copies, bound to the exact linked game revision when imported. Removing a copy never modifies the original source file.')
 const stamp=token,live=()=>stamp===token&&dlg.open
 const status=add('p','Reading local guest recordings…');status.setAttribute('role','status')
 const list=add('div','');let page=0,rows=[]
 btn('Back to guest meetings',()=>guestMeetingsMenu())
 function paint(){
  if(!live())return
  list.replaceChildren();page=Math.max(0,Math.min(page,Math.ceil(rows.length/24)-1))
  const bytes=rows.reduce((n,r)=>n+r.bytes,0)
  status.textContent=rows.length+' / '+GUEST_AUDIO_LIMIT.count+' local clips · '+(bytes/1000000).toFixed(2)+' / '+(GUEST_AUDIO_LIMIT.total/1000000)+' MB'
  for(const r of rows.slice(page*24,page*24+24)){
   const block=add('div','',list);block.style.cssText='margin:8px 0;padding:8px;border:1px solid #727a9255;border-radius:10px'
   add('b',r.kind,block);add('p',r.id,block);add('small',r.name+' · '+(r.bytes/1000).toFixed(1)+' kB',block)
   const button=add('button','Remove this local copy',block);button.onclick=async()=>{
    if(!live())return
    if(button.dataset.confirm!=='yes'){button.dataset.confirm='yes';button.textContent='Confirm remove this copy';return}
    button.disabled=true
    try{await guestAudioRemove(r.key);if(live()){rows=rows.filter(x=>x.key!==r.key);paint()}}catch(e){if(live()){status.textContent=e.message;button.disabled=false}}
   }
  }
  if(page>0){const b=add('button','Previous page',list);b.onclick=()=>{page--;paint()}}
  if((page+1)*24<rows.length){const b=add('button','Next page',list);b.onclick=()=>{page++;paint()}}
 }
 if(typeof db==='undefined'||!db){status.textContent='Local guest audio storage is unavailable.';return}
 guestAudioInventory().then(r=>{rows=r;paint()}).catch(e=>{if(live())status.textContent=e.message})
}
