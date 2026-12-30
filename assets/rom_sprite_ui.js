'use strict'
// Explicit, local exact-ROM recipe. No source downloads or artwork embedded.
// Root registers cabinetVerifiedSprite(p) as a button on an accessible cabinet.
function verifiedSpriteRevision(p){
 const v=p?.grantRevision
 if(typeof v==='string'&&/^[1-9][0-9]{0,19}$/.test(v))return v
 if(Number.isSafeInteger(v)&&v>0)return String(v)
 return null
}
function verifiedSpritePixels(r){
 if(!r||r.error||r.width!==16||r.height!==16||typeof r.pixels!=='string'||r.pixels.length!==344||
    typeof r.label!=='string'||!r.label||r.label.length>150)throw Error('Unsupported sprite response.')
 const raw=atob(r.pixels),rgba=new Uint8ClampedArray(16*16*4)
 if(raw.length!==256)throw Error('Invalid local sprite size.')
 const palette=r.palette===undefined||r.palette==='DMG-E4'?[0,153,85,0]:r.palette==='DMG-D0'?[0,255,153,0]:null
 if(!palette)throw Error('Unsupported verified object palette.')
 for(let i=0;i<256;i++){
  const k=raw.charCodeAt(i)
  if(k>3)throw Error('Invalid local sprite index.')
  const c=palette[k]
  rgba.set([c,c,c,k===0?0:255],4*i)
 }
 return rgba
}
function hasVerifiedSpriteCandidate(p){
 const h=typeof curatedFileMatch==='function'?curatedFileMatch(p):null
 return !!h&&p.size===h.file.size&&['Super Mario Land (World) (Rev 1).gb','Pokemon - Yellow Version - Special Pikachu Edition (USA, Europe) (CGB+SGB Enhanced).gb'].includes(h.file.name)
}
function cabinetVerifiedSprite(p){
 const id=p?.id
 if(typeof id!=='string'||!id||typeof native?.previewVerifiedSprite!=='function')return
 const revision=verifiedSpriteRevision(p)
 cabinetPanel('Verified local sprite','verified-sprite',id)
 add('p','Checks the exact linked cartridge revision. Supported game art is assembled from your own local file, never downloaded or bundled. This does not run the game or extract audio.')
 const status=add('p','');status.setAttribute('role','status')
 const read=btn('Verify and preview local sprite',()=>{
  if(!current(read)){status.textContent='Cabinet link changed. Return to the cabinet and retry.';return}
  const r=cabinetRead('previewVerifiedSprite',[id],{error:'Local preview unavailable'})
  if(!current(read)||verifiedSpriteRevision(r)!==revision){
   status.textContent=r?.error||'This document could not be verified, or the cabinet link changed. No artwork was assigned.'
   return
  }
  if(r.error){status.textContent=r.error;return}
  let rgba
  try{rgba=verifiedSpritePixels(r)}
  catch(e){status.textContent='Unsupported sprite or local response. No artwork was assigned.';return}
  read.disabled=true
  status.textContent=r.label
  const canvas=add('canvas','')
  canvas.width=16;canvas.height=16
  canvas.setAttribute('aria-label',r.label+' — exact local sprite')
  canvas.style.cssText='width:min(160px,100%);height:auto;position:static;image-rendering:pixelated;background:repeating-conic-gradient(#30334a 0% 25%,#50536a 0% 50%) 0 0 / 16px 16px'
  const ctx=canvas.getContext('2d'),frame=ctx.createImageData(16,16)
  frame.data.set(rgba);ctx.putImageData(frame,0,0)
  add('p','Verified monochrome Game Boy object palette; index zero is transparent. You choose whether to assign this sprite.')
  const binding=typeof guestSpriteBinding==='function'?guestSpriteBinding(p,r):null
  if(binding&&typeof saveGuestSprite==='function'){
   const use=btn('Use '+binding.speaker+' in guest meetings',()=>{
    if(!current(use))return
    use.disabled=true;saveGuestSprite(p,r,(ok,message)=>{if(!current(use))return;status.textContent=message;use.disabled=ok})
   });use.className='go'
  }
  const assign=btn('Assign verified sprite as resident portrait',()=>{
   if(!current(assign)){status.textContent='Cabinet link changed. No artwork was assigned.';return}
   assign.disabled=true
   canvas.toBlob(blob=>{
    if(!current(assign))return
    if(!blob){assign.disabled=false;status.textContent='Could not create a local portrait.';return}
    cabinetAssign(p,{id:r.label,file:'verified-local-sprite.png'},blob,true,()=>game(id,p.title))
   },'image/png')
  })
  assign.className='go'
 })
 function current(el){
  if(!revision||!dlg.open||cabinetMode!=='verified-sprite'||cabinetId!==id||!document.contains(el))return false
  const profiles=cabinetRead('profiles',[],null)
  const live=Array.isArray(profiles)?profiles.find(row=>row.id===id):null
  return !!live&&live.readable!==false&&verifiedSpriteRevision(live)===revision
 }
 read.className='go';read.disabled=!revision||p.readable===false
 if(!revision)status.textContent='This cabinet does not have a verifiable grant revision. Relink or return to the cabinet first.'
 btn('Back to cabinet',()=>game(id,p.title))
}
