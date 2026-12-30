'use strict'
// Local, explicit guest portrait binding. No bundled sprite pixels or game files.
// Keys are isolated from existing resident/recording IDs in the local clips store.
function guestSpriteBinding(p,r){
 if(!p||!r||p.readable===false||typeof p.id!=='string'||!p.id||p.id.length>256)return null
 const rev=typeof verifiedSpriteRevision==='function'?verifiedSpriteRevision(p):null
 if(!rev||verifiedSpriteRevision(r)!==rev)return null
 const hit=typeof curatedFileMatch==='function'?curatedFileMatch(p):null
 if(!hit||p.size!==hit.file.size)return null
 const label=r.label
 let speaker=null
 if(hit.group.id==='mario'&&hit.file.name==='Super Mario Land (World) (Rev 1).gb'&&label==='Mario · Super Mario Land (World) (Rev 1)'&&(r.palette===undefined||r.palette==='DMG-E4'))speaker='Mario'
 if(hit.group.id==='pokemon'&&hit.file.name==='Pokemon - Yellow Version - Special Pikachu Edition (USA, Europe) (CGB+SGB Enhanced).gb'&&label==='Pikachu · Pokémon Yellow'&&r.palette==='DMG-D0')speaker='Pikachu'
 if(hit.group.id==='sonic'&&hit.file.name==='Sonic The Hedgehog (USA, Europe).md'&&label==='Sonic · Sonic the Hedgehog'&&r.palette==='MD-RGB3')speaker='Sonic'
 if(hit.group.id==='mario'&&hit.file.name==='Super Mario World (USA).sfc'&&label==='Mario · Super Mario World'&&r.palette==='SNES-RGB5')speaker='Mario'
 if(hit.group.id==='sonic'&&hit.file.name==='Sonic The Hedgehog 2 (World) (Rev B).md'&&label==='Sonic · Sonic the Hedgehog 2'&&r.palette==='MD-RGB3')speaker='Sonic'
 if(hit.group.id==='zelda'&&hit.file.name==='Legend of Zelda, The - A Link to the Past (USA).sfc'&&label==='Link · The Legend of Zelda: A Link to the Past'&&r.palette==='SNES-RGB5')speaker='Link'
 if(hit.group.id==='pacman'&&hit.file.name==='Pac-Man 2 - The New Adventures (USA).sfc'&&label==='Pac-Man · Pac-Man 2: The New Adventures'&&r.palette==='SNES-RGB5')speaker='Pac-Man'
 if(hit.group.id==='donkeykong'&&hit.file.name==='Donkey Kong Country (USA) (Rev 2).sfc'&&label==='Donkey Kong · Donkey Kong Country'&&r.palette==='SNES-RGB5')speaker='Donkey Kong'
 if(hit.group.id==='kirby'&&hit.file.name==='Kirby Super Star (USA).sfc'&&label==='Kirby · Kirby Super Star'&&r.palette==='SNES-RGB5')speaker='Kirby'
 if(hit.group.id==='streetfighter'&&hit.file.name==='Street Fighter II Turbo (USA) (Rev 1).sfc'&&label==='Ryu · Street Fighter II Turbo'&&r.palette==='SNES-RGB5')speaker='Ryu'
 if(!speaker)return null
 try{verifiedSpritePixels(r)}catch{return null}
 return {v:1,id:p.id,revision:rev,file:hit.file.name,speaker,label,palette:r.palette||'DMG-E4',rgb:['MD-RGB3','SNES-RGB5'].includes(r.palette)?r.rgb:undefined,pixels:r.pixels,width:r.width,height:r.height}
}
function guestSpriteKey(id,speaker){return 'guest-portrait-v1:'+encodeURIComponent(id)+':'+encodeURIComponent(speaker)}
function guestSpriteRecordMatches(p,speaker,record){
 if(!record||record.v!==1||record.id!==p?.id||record.speaker!==speaker)return false
 const bound=guestSpriteBinding(p,{...record,grantRevision:record.revision})
 return !!bound&&bound.file===record.file&&bound.speaker===speaker&&bound.revision===record.revision
}
function saveGuestSprite(p,r,done){
 const finish=(ok,message)=>{if(typeof done==='function')done(ok,message)}
 const record=guestSpriteBinding(p,r)
 if(!record||typeof db==='undefined'||!db){finish(false,'Local guest portrait is unavailable.');return}
 try{
  const latest=cabinetRead('profiles',[],null),live=Array.isArray(latest)?latest.find(x=>x.id===p.id):null
  if(!guestSpriteRecordMatches(live,record.speaker,record)){finish(false,'The linked ROM changed. Verify again.');return}
  const tx=db.transaction('clips','readwrite')
  tx.objectStore('clips').put(record,guestSpriteKey(p.id,record.speaker))
  tx.oncomplete=()=>{if(typeof guestWorldInvalidate==='function')guestWorldInvalidate(record.id);finish(true,record.speaker+' portrait saved for this linked ROM revision.')}
  tx.onerror=tx.onabort=()=>finish(false,'Could not save the local portrait.')
 }catch{finish(false,'Local guest portrait storage is unavailable.')}
}
function guestPortrait(profileId,speaker,parentNode){
 const p=typeof profileFor==='function'?profileFor(profileId):null
 if(!p||!parentNode||!document.contains(parentNode)||typeof db==='undefined'||!db)return
 if(typeof getPowerRoms!=='function'||!getPowerRoms().some(q=>q[0]===profileId))return
 const stamp=typeof token!=='undefined'?token:null
 try{
  const req=db.transaction('clips').objectStore('clips').get(guestSpriteKey(profileId,speaker))
  req.onsuccess=()=>{
   if(!document.contains(parentNode)||typeof token!=='undefined'&&token!==stamp||!getPowerRoms().some(q=>q[0]===profileId))return
   const live=profileFor(profileId),r=req.result
   if(!guestSpriteRecordMatches(live,speaker,r))return
   try{
    const image=verifiedSpritePixels(r),canvas=document.createElement('canvas')
    canvas.width=r.width;canvas.height=r.height;canvas.setAttribute('aria-label',speaker+' verified local ROM portrait')
    canvas.style.cssText='display:block;width:min('+Math.round(80*r.width/r.height)+'px,100%);height:auto;image-rendering:pixelated;position:static;margin:4px auto'
    const ctx=canvas.getContext('2d'),frame=ctx.createImageData(r.width,r.height)
    frame.data.set(image);ctx.putImageData(frame,0,0);parentNode.appendChild(canvas)
   }catch{}
  }
 }catch{}
}
if(typeof module!=='undefined'&&module.exports)module.exports={guestSpriteBinding,guestSpriteKey,guestSpriteRecordMatches}
