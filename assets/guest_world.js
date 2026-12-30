'use strict';
// Original station guest billboard drawn from an explicitly assigned, exact
// linked local sprite record only. No guest pixels or recordings are embedded.
// At most one canvas per current bank socket; leaving the bank releases it.
const guestWorldMax=8,guestWorldMaxSide=64,guestWorldKeyLimit=4;
let guestWorldCache=new Map(),guestWorldEpoch=0,guestWorldStamp='';
let guestWorldRefs=null,guestWorldForced=false;
// Saving a local assignment makes the visible bank's next render revalidate.
// A pending request from the prior generation cannot install its old pixels.
function guestWorldInvalidate(id){
 guestWorldForced=true;guestWorldEpoch++;
 if(guestWorldCache.has(id))guestWorldCache.delete(id)
}
function guestWorldClear(){
 if(guestWorldCache.size||guestWorldRefs){guestWorldEpoch++;guestWorldCache=new Map();}
 guestWorldStamp='';guestWorldRefs=null;guestWorldForced=false
}
function guestWorldDescriptor(id,slot,identity){
 const p=profileFor(id),rev=typeof verifiedSpriteRevision==='function'?verifiedSpriteRevision(p):null;
 if(!p||!rev||p.readable===false||typeof id!=='string'||!id||id.length>256)return null;
 if(typeof hasVerifiedSpriteCandidate!=='function'||!hasVerifiedSpriteCandidate(p))return null;
 return {id,slot,rev,file:p.file,size:p.size,identity:identity??powerIdentity(p)}
}
function guestWorldCurrent(e,epoch,database){
 if(area!==8||db!==database||guestWorldEpoch!==epoch||guestWorldCache.get(e.id)!==e)return false;
 const q=getPowerRoms()[powerPage*8+e.slot];
 if(!q||q[0]!==e.id)return false;
 const p=guestWorldDescriptor(e.id,e.slot);
 return !!p&&p.rev===e.rev&&p.file===e.file&&p.size===e.size&&p.identity===e.identity
}
function guestWorldDecode(e,speaker,record){
 // Bound dimensions BEFORE calling the versioned record validator/decoder.
 if(!record||typeof speaker!=='string'||!speaker||speaker.length>80||
   !Number.isInteger(record.width)||!Number.isInteger(record.height)||record.width<1||record.height<1||
   record.width>guestWorldMaxSide||record.height>guestWorldMaxSide||
   typeof record.pixels!=='string'||record.pixels.length>guestWorldMaxSide*guestWorldMaxSide*4)return null;
 const p=profileFor(e.id);
 if(!guestSpriteRecordMatches(p,speaker,record))return null;
 try{
  const pixels=verifiedSpritePixels(record);
  if(pixels.length!==record.width*record.height*4)return null;
  const canvas=document.createElement('canvas');canvas.width=record.width;canvas.height=record.height;
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  const frame=ctx.createImageData(record.width,record.height);frame.data.set(pixels);ctx.putImageData(frame,0,0);
  return {canvas,speaker}
 }catch{return null}
}
function guestWorldLoad(e,epoch,database){
 // Read keys only in this exact ID's private portrait namespace. No scan of
 // unrelated audio, resident clips, game data, titles or stored records.
 let prefix;
 try{
  prefix=guestSpriteKey(e.id,'');
  const tx=database.transaction('clips'),store=tx.objectStore('clips');
  const keys=store.getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff'),guestWorldKeyLimit);
  function missing(){
   if(guestWorldCurrent(e,epoch,database))e.status='missing'
  }
  keys.onerror=tx.onabort=tx.onerror=missing;
  keys.onsuccess=()=>{
   if(!guestWorldCurrent(e,epoch,database))return;
   const list=Array.isArray(keys.result)?keys.result.slice(0,guestWorldKeyLimit):[];
   function next(i){
    if(!guestWorldCurrent(e,epoch,database))return;
    if(i>=list.length){missing();return}
    const key=list[i];
    if(typeof key!=='string'||!key.startsWith(prefix)){next(i+1);return}
    let speaker;try{speaker=decodeURIComponent(key.slice(prefix.length))}catch{next(i+1);return}
    if(!speaker||speaker.length>80||guestSpriteKey(e.id,speaker)!==key){next(i+1);return}
    let read;
    try{read=store.get(key)}catch{missing();return}
    read.onerror=missing;
    read.onsuccess=()=>{
     if(!guestWorldCurrent(e,epoch,database))return;
     const visual=guestWorldDecode(e,speaker,read.result);
     if(!visual){next(i+1);return}
     if(!guestWorldCurrent(e,epoch,database))return;
     e.canvas=visual.canvas;e.speaker=visual.speaker;e.status='ready';
    };
   }
   next(0)
  }
 }catch{
  if(guestWorldCurrent(e,epoch,database))e.status='missing'
 }
}
function guestWorldSync(){
 if(typeof area==='undefined'||area!==8||typeof db==='undefined'||!db||
   typeof getPowerRoms!=='function'||typeof powerJunctionLanes==='undefined'||
   typeof guestSpriteRecordMatches!=='function'||typeof guestSpriteKey!=='function'||
   typeof IDBKeyRange==='undefined'){guestWorldClear();return}
 const active=getPowerRoms(),profiles=cabinetProfiles,lanes=powerJunctionLanes;
 // Rebuild only on the same authoritative profile/layout changes as the hall.
 // No native bridge or IndexedDB reads occur per rendered frame.
 if(!guestWorldForced&&guestWorldRefs&&guestWorldRefs.active===active&&guestWorldRefs.profiles===profiles&&
   guestWorldRefs.lanes===lanes&&guestWorldRefs.bank===powerPage&&guestWorldRefs.db===db)return;
 const database=db,bank=powerPage,descriptors=[];
 const sameDatabase=guestWorldRefs?.db===database;
 guestWorldRefs={active,profiles,lanes,bank,db:database};
 for(const lane of lanes.slice(0,guestWorldMax)){
  if(!Number.isInteger(lane.slot)||lane.slot<0||lane.slot>=guestWorldMax||
    active[bank*8+lane.slot]?.[0]!==lane.id)continue;
  const e=guestWorldDescriptor(lane.id,lane.slot);if(e)descriptors.push(e)
 }
 const stamp=JSON.stringify([bank,descriptors.map(e=>[e.id,e.slot,e.identity,e.rev])]);
 if(!guestWorldForced&&sameDatabase&&stamp===guestWorldStamp)return;
 guestWorldForced=false;guestWorldStamp=stamp;guestWorldEpoch++;
 const epoch=guestWorldEpoch;
 guestWorldCache=new Map(descriptors.map(e=>[e.id,{...e,status:'pending',canvas:null,speaker:null}]));
 for(const entry of guestWorldCache.values())guestWorldLoad(entry,epoch,database)
}
function guestWorldPosition(e,seconds=t){
 const lane=powerJunctionLanes.find(q=>q.id===e.id&&q.slot===e.slot);
 if(!lane||!Number.isFinite(seconds))return null;
 const phase=seconds*.66+lane.slot*.81+(lane.seed%17)*.22;
 // A short pace beside, not on, the exact socket approach. The artwork remains
 // its one assigned still frame; no fabricated sprite animations are implied.
 const reduce=powerJunctionReducedMotion;
 // All guests keep the same right-hand side of their socket approach so
 // adjacent billboards and local identity tags do not crowd each other.
 const x=lane.x+.65+(reduce?0:Math.sin(phase)*.12),z=-1.08+(reduce?0:Math.sin(phase*.75)*.31);
 return clear(x,z)?{x,z}:null
}
function guestWorldScreen(e,seconds=t){
 if(e.status!=='ready'||!e.canvas)return null;
 const p=guestWorldPosition(e,seconds);if(!p)return null;
 const foot=project(p.x,.025,p.z),top=project(p.x,1.30,p.z);
 if(!Number.isFinite(foot[2])||foot[2]<=0)return null;
 const h=foot[1]-top[1],w=h*e.canvas.width/e.canvas.height,x=top[0]-w*.5,y=top[1];
 if(h<6||h>height*.32||w<=0||w>height*.32||w>width*.30||x+w<0||x>width||y+h<height*.10||y>height*.90)return null;
 return {...p,screenX:x,screenY:y,w,h,footY:foot[1],scale:foot[2]}
}
function guestWorldOccluded(rect){
 // The hall has verified open floor space. Avoid painting an overlay in front
 // of a closer full-height player/resident who actually occupies that view.
 for(const actor of [player,...actors]){
  if(actor.z<=rect.z+.06)continue;
  const f=project(actor.x,0,actor.z),head=project(actor.x,1.62,actor.z);
  const left=f[0]-.42*f[2],right=f[0]+.42*f[2],top=head[1],bottom=f[1]+.04*f[2];
  if(rect.screenX<right&&rect.screenX+rect.w>left&&rect.screenY<bottom&&rect.screenY+rect.h>top)return true
 }
 return false
}
function guestWorldVisible(seconds=t){
 if(area!==8||!gl||dlg.open)return [];
 const result=[];
 for(const e of guestWorldCache.values()){
  const rect=guestWorldScreen(e,seconds);
  if(rect&&!guestWorldOccluded(rect))result.push({e,rect})
 }
 return result.sort((a,b)=>a.rect.z-b.rect.z)
}
function drawGuestWorld(){
 guestWorldSync();if(area!==8||!gl||dlg.open||!guestWorldCache.size)return;
 // Same lens/projection as the real WebGL hall, on its existing overlay.
 // No DOM/pointer/interaction elements are created. Nearest ordinary actor
 // and socket hit markers continue to be handled by the existing renderer.
 const visibles=guestWorldVisible(t);if(!visibles.length)return;
 pen.save();pen.imageSmoothingEnabled=false;pen.globalCompositeOperation='source-over';
 for(const {e,rect:r} of visibles){
  const centre=r.screenX+r.w*.5;
  pen.fillStyle='#0c162a99';pen.beginPath();pen.ellipse(centre,r.footY,r.scale*.33,Math.max(1,r.scale*.095),0,0,tau);pen.fill();
  pen.drawImage(e.canvas,Math.round(r.screenX),Math.round(r.screenY),Math.round(r.w),Math.round(r.h));
  // Small original wayfinding tag identifies an assigned guest, not an
  // official animation or an unverified game-world reproduction.
  if(r.h>=19){
   const font=limit(height*.022,9*ratio,11*ratio),y=r.screenY-font*1.12;
   const text=e.speaker+' · LOCAL';
   pen.font='750 '+font+'px system-ui,sans-serif';pen.textBaseline='middle';pen.textAlign='center';
   const w=Math.min(pen.measureText(text).width+font*.9,width*.22,r.scale*2.12);
   pen.fillStyle='#111a2deb';pen.beginPath();pen.roundRect(centre-w/2,y-font*.72,w,font*1.44,Math.max(2,font*.35));pen.fill();
   pen.fillStyle='#d9f8ed';pen.fillText(text,centre,y,w-font*.4)
  }
 }
 pen.restore()
}
