'use strict'
// A local diagnostic, not header extraction, full-file validation, or emulator boot.
// Native bridge only receives a currently selected local document ID + grant revision.
const documentAccessDescriptions=Object.freeze({
 checking:'Checking the selected document provider…',
 opened:'Provider opened successfully and returned a first byte. Recorded permission and this one-byte read worked. This is not a full-file integrity check, emulator compatibility check or game boot.',
 empty:'The provider opened, but the first read reached the end of the file. It may be empty; the game has not been checked.',
 denied:'The provider denied the read despite the recorded permission. Relink the document or check its provider access.',
 unavailable:'The provider could not supply the document stream. It may have moved, disappeared or be unavailable at the moment.',
 provider_error:'The provider could not complete the access check. No file contents or provider error details were retained.',
 missing:'This cabinet no longer exists. Return to the game vault.',
 stale:'The selected document or its grant changed. Return to the cabinet and check the current document.',
 revoked:'Recorded read permission is unavailable. Relink the document before checking it again.',
 busy:'Another document check is still finishing. No new provider read was started; wait and retry.',
 timeout:'The provider did not return in time. Cancellation is best effort; an old provider request may still be finishing. Retry later.',
 invalid:'The diagnostic could not identify the exact current grant. Reopen the cabinet first.'
})
let documentAccessView=null,documentAccessSerial=0
function documentAccessRevision(p){return typeof p?.grantRevision==='string'&&/^[1-9][0-9]{0,127}$/.test(p.grantRevision)?p.grantRevision:null}
function documentAccessCurrent(view){
 if(!view||documentAccessView!==view||!dlg.open||token!==view.viewToken||cabinetMode!=='document-access'||cabinetId!==view.id)return false
 return true
}
function documentAccessStatusText(status){return Object.prototype.hasOwnProperty.call(documentAccessDescriptions,status)?documentAccessDescriptions[status]:documentAccessDescriptions.provider_error}
function appendDocumentAccessOption(p,handlers){
 if(!native||typeof native.checkDocumentAccess!=='function'||!documentAccessRevision(p))return false
 const currentIdentity=powerIdentity(p),count=typeof manualAdvertisedCount==='function'?manualAdvertisedCount(handlers):null
 const check=btn('Check this document opens',()=>documentAccessStart(p.id,currentIdentity,count))
 check.dataset.documentAccessOption='1'
 return true
}
function documentAccessStart(id,expected,advertised){
 const p=profileFor(id)
 if(!p||powerIdentity(p)!==expected||!documentAccessRevision(p)){
  cabinetStatus='Document link changed. Reopen the cabinet to check its current grant.'
  return p?game(p.id,p.title):library()
 }
 cabinetPanel('Document access check','document-access',id)
 add('small','LOCAL PROVIDER CHECK · NO GAME LAUNCH')
 const filename=add('p',p.file||p.title);filename.style.overflowWrap='anywhere'
 add('p',p.readable===true?'A read permission is recorded for this link. That alone does not prove the provider can open it.':'No recorded permission is currently shown for this cabinet.')
 add('p','Nightshift requests at most one byte and discards its value. The provider may need time to open; nothing is copied, sent to an emulator or added to game history.')
 const status=add('p','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.dataset.documentAccessStatus='1'
 const resultActions=add('div','')
 const retry=btn('Retry document check',()=>{if(documentAccessCurrent(view))documentAccessStart(id,expected,advertised)})
 retry.disabled=true
 btn('Back to cabinet',()=>{const local=profileFor(id);return local?game(id,local.title):library()})
 const request='probe-'+Date.now().toString(36)+'-'+(++documentAccessSerial).toString(36)+'-'+Math.random().toString(36).slice(2)
 const view={id,expected,revision:documentAccessRevision(p),request,viewToken:token,status,resultActions,retry,advertised,pending:true,timer:null}
 documentAccessView=view
 status.textContent=documentAccessStatusText('checking')
 if(p.readable!==true)return documentAccessFinish(view,'revoked')
 // No automatic refresh/provider MIME query here. Native validates the exact grant
 // before and after opening, and UI callbacks are scoped to this panel/request.
 const reply=cabinetRead('checkDocumentAccess',[id,view.revision,request],null)
 if(!reply||reply.request!==request||reply.grantRevision!==view.revision)return documentAccessFinish(view,'provider_error')
 if(reply.status!=='checking')return documentAccessFinish(view,reply.status)
 // Defensive UI-only watchdog for a lost callback. Native has its own 8-second
 // soft timeout and a single provider-worker gate, so retry cannot pile up reads.
 if(view.pending)view.timer=setTimeout(()=>{if(view.pending&&documentAccessCurrent(view))documentAccessFinish(view,'timeout')},12000)
}
function documentAccessFinish(view,status){
 if(!documentAccessCurrent(view)||!view.pending)return false
 const live=profileFor(view.id)
 if(!live||powerIdentity(live)!==view.expected)status='stale'
 else if(live.readable!==true)status='revoked'
 if(typeof status!=='string'||status==='checking'||!Object.prototype.hasOwnProperty.call(documentAccessDescriptions,status))status='provider_error'
 view.pending=false;clearTimeout(view.timer)
 view.status.textContent=documentAccessStatusText(status)
 view.status.dataset.result=status
 view.retry.disabled=['stale','revoked','missing','invalid'].includes(status)
 // Report the earlier cabinet resolver result; do not contact the provider
 // or query MIME/handlers again when the provider may be slow or unresponsive.
 if(view.advertised===0&&live?.readable===true&&powerIdentity(live)===view.expected&&!['stale','revoked','missing','invalid'].includes(status)){
  add('p','No direct file handler was advertised at the cabinet. If you have an emulator installed, open it separately and choose this file yourself.',view.resultActions)
  if(typeof manualEmulatorMenu==='function'&&typeof manualEmulatorIdentity==='function'&&typeof native?.apps==='function'&&typeof native?.launch==='function'){
   const expected=manualEmulatorIdentity(live)
   const manual=add('button','Choose emulator manually',view.resultActions)
   manual.onclick=()=>{if(documentAccessCurrent(view))manualEmulatorMenu(view.id,expected)}
   manual.classList.add('go')
  }
 }
 return true
}
function cabinetDocumentAccessResult(request,revision,status){
 const view=documentAccessView
 if(!view||view.request!==request||view.revision!==revision)return false
 return documentAccessFinish(view,status)
}
if(typeof module!=='undefined'&&module.exports)module.exports={documentAccessRevision,documentAccessStatusText}
