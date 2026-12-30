'use strict'
// Package IDs from the publishers' own documentation/source. Installed package names
// are only advisory: this menu never validates signatures, game execution or editions,
// and never sends a ROM, path, URI, intent extra or permission to another app.
// Sources: github.com/Rakashazi/emu-ex-plus-alpha (app metadata),
// github.com/Swordfish90/Lemuroid (1.17.0 app Gradle),
// github.com/hrydgard/ppsspp (v2.0.2 app Gradle),
// docs.libretro.com/guides/cli-intro/#on-android (RetroArch package variants).
const manualEmulatorOptions=Object.freeze([
 {package:'com.explusalpha.Snes9xPlus',name:'Snes9x EX+',systems:['SNES'],guide:'In the emulator, open/load a game and choose the same linked file.'},
 {package:'com.explusalpha.GbcEmu',name:'GBC.emu',systems:['Game Boy','Game Boy Color'],guide:'In the emulator, open/load a game and choose the same linked file.'},
 {package:'com.explusalpha.GbaEmu',name:'GBA.emu',systems:['Game Boy Advance'],guide:'In the emulator, open/load a game and choose the same linked file.'},
 {package:'com.explusalpha.MdEmu',name:'MD.emu',systems:['Mega Drive / Genesis'],guide:'In the emulator, open/load a game and choose the same linked file.'},
 {package:'org.ppsspp.ppsspp',name:'PPSSPP',systems:['PSP'],guide:'In PPSSPP, use the Games tab or Load to choose the same linked file.'},
 {package:'com.swordfish.lemuroid',name:'Lemuroid',systems:['SNES','Game Boy','Game Boy Color','Game Boy Advance','Mega Drive / Genesis','PSP'],guide:'In Lemuroid, select the ROM folder if needed, then find and open the same game.'},
 ...[['com.retroarch.aarch64','RetroArch (64-bit)'],['com.retroarch','RetroArch (universal)'],['com.retroarch.ra32','RetroArch (32-bit)']].map(([pkg,name])=>({
  package:pkg,name,systems:['SNES','Game Boy','Game Boy Color','Game Boy Advance','Mega Drive / Genesis','PSP'],guide:'In RetroArch, choose the appropriate installed core, then Load Content and select the same linked file.'
 }))
].map(v=>Object.freeze({...v,systems:Object.freeze(v.systems)})))
const manualEmulatorSystems=new Set(manualEmulatorOptions.flatMap(v=>v.systems))
function manualEmulatorPlatform(p,match=(typeof curatedFileMatch==='function'?curatedFileMatch:null)){
 if(!p||typeof p!=='object'||Array.isArray(p))return null
 // The user's cabinet platform label takes precedence but is not an identity check.
 if(manualEmulatorSystems.has(p.system))return {system:p.system,source:'cabinet platform label'}
 if(p.system&&p.system!=='Auto / unknown')return null
 if(typeof p.grantRevision==='string'&&p.grantRevision&&p.header?.grantRevision===p.grantRevision&&manualEmulatorSystems.has(p.header.family))
  return {system:p.header.family,source:'last local header'}
 // In particular, an unclassified ISO is not assumed to be PSP.
 const hit=typeof match==='function'&&Number.isSafeInteger(p.size)&&p.size>0?match(p):null
 if(hit?.file?.size===p.size&&manualEmulatorSystems.has(hit?.file?.system))return {system:hit.file.system,source:'exact local catalogue metadata'}
 return null
}
function manualInstalledEmulators(p,installed,match=(typeof curatedFileMatch==='function'?curatedFileMatch:null)){
 const platform=manualEmulatorPlatform(p,match)
 if(!platform||!installed||typeof installed!=='object'||Array.isArray(installed))return []
 return manualEmulatorOptions.filter(app=>app.systems.includes(platform.system)&&Object.prototype.hasOwnProperty.call(installed,app.package)&&typeof installed[app.package]==='string'&&installed[app.package].trim()).map(app=>({...app,label:installed[app.package].trim().slice(0,120)}))
}
function manualAdvertisedCount(rows){
 if(!Array.isArray(rows))return null
 const valid=new Set()
 for(const row of rows)if(row&&typeof row.package==='string'&&row.package.trim()&&row.package!=='uk.nightshift.arcade')valid.add(row.package)
 return valid.size
}
function manualEmulatorIdentity(p){
 if(!p||typeof p.id!=='string')return ''
 const platform=manualEmulatorPlatform(p)
 // Include presentation metadata that could change the suggested platform as well
 // as the exact local grant selection. A stale UI cannot launch a different app.
 return JSON.stringify([p.id,p.file||'',p.source||'document',p.size??null,p.grantRevision??null,p.system||'',platform?.system||'',platform?.source||''])
}
function appendManualEmulatorOption(p,handlers){
 if(!p||p.readable!==true)return false
 const count=manualAdvertisedCount(handlers)
 const routeStatus=add('p',count===null?'Direct file-handler availability has not been reported. A file request is not proof of a game boot.':count===0?'No installed app advertises this direct file handoff. You can still open an emulator separately.':count+' advertised file handler'+(count===1?'':'s')+' · direct file handoff is not proof of a game boot.')
 routeStatus.dataset.directFileStatus='1'
 if(!native||typeof native.apps!=='function'||typeof native.launch!=='function'){
  add('small','Manual installed-app launching is available in the Android build.');return false
 }
 const expected=manualEmulatorIdentity(p)
 const choose=btn('Choose emulator manually',()=>manualEmulatorMenu(p.id,expected))
 choose.dataset.manualEmulatorOption='1'
 if(count===0)choose.classList.add('go')
 return true
}
function manualEmulatorMenu(id,expected){
 refresh()
 const p=profileFor(id)
 if(!p||p.readable!==true||manualEmulatorIdentity(p)!==expected){
  cabinetStatus='Cabinet link or platform changed. Reopen the cabinet before choosing an emulator.'
  return p?game(p.id,p.title):library()
 }
 cabinetPanel('Manual emulator','manual-emulator',id)
 const view=token
 const platform=manualEmulatorPlatform(p)
 add('small','OPEN APP ONLY · NO ROM SENT')
 add('p','Choose an already-installed emulator. Nightshift only requests opening that app; it does not send the document or prove that a game ran.')
 add('small','SELECT THIS SAME FILE IN THE EMULATOR')
 const file=add('p',p.file||p.title);file.style.overflowWrap='anywhere'
 add('p','1. Open the emulator. 2. Use its own game/file picker or select its ROM folder if needed. 3. Choose the exact file above, then return here when you finish.')
 const status=add('p','');status.setAttribute('role','status');status.dataset.manualEmulatorStatus='1';status.hidden=true
 function notice(message){status.hidden=false;status.textContent=message}
 if(platform)add('small','Suggestions for '+platform.system+' · '+platform.source+' only')
 else add('p','No known platform suggestion for this cabinet. Check its platform label in Edit cabinet profile; ISO and ZIP files can belong to more than one system.')
 const installed=cabinetRead('apps',[],null)
 const suggestions=manualInstalledEmulators(p,installed)
 if(installed===null||typeof installed!=='object'||Array.isArray(installed))add('p','Installed apps could not be read. Refresh the app list or use Android’s app drawer.')
 else if(platform&&!suggestions.length)add('p','No suggested emulator package is listed among your installed apps. Use an emulator you already have, if any, and select this file in it.')
 if(suggestions.length)add('small','Installed package ID matches only; app edition, content support and performance are not verified.')
 let requested=false
 for(const app of suggestions){
  add('p',app.name+' · '+app.label);add('small',app.guide)
  const open=btn('Open '+app.name+' · app only',()=>{
   if(requested||token!==view||!dlg.open||cabinetMode!=='manual-emulator'||cabinetId!==id)return
   refresh()
   const latest=profileFor(id)
   if(!latest||latest.readable!==true||manualEmulatorIdentity(latest)!==expected){
    notice('Cabinet link or platform changed. Return to the cabinet before opening an app.');return
   }
   const available=manualInstalledEmulators(latest,cabinetRead('apps',[],null))
   if(!available.some(candidate=>candidate.package===app.package)){
    notice('That app is no longer available. Refresh installed apps.');return
   }
   // Native bridge accepts only a package string from its own current launcher list.
   // Do not call play*, updateProfile, handoff, pick, grant or any game launch API.
   requested=true
   for(const option of body.querySelectorAll('[data-manual-emulator-package]'))option.disabled=true
   notice('App opening requested. No game or file was sent. Select the file yourself in the emulator.')
   if(cabinetAction('launch',[app.package])===false){
    requested=false
    for(const option of body.querySelectorAll('[data-manual-emulator-package]'))option.disabled=false
    notice('Android could not request the app opening. Refresh or try again.')
   }
  })
  open.dataset.manualEmulatorPackage=app.package
 }
 btn('Refresh installed apps',()=>manualEmulatorMenu(id,expected))
 btn('Back to cabinet',()=>{const local=profileFor(id);return local?game(id,local.title):library()})
}
if(typeof module!=='undefined'&&module.exports)module.exports={manualEmulatorOptions,manualEmulatorPlatform,manualInstalledEmulators,manualAdvertisedCount,manualEmulatorIdentity}
