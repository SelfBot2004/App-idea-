'use strict'
// Game HUD presentation only. World navigation remains in play.js/travel.js;
// all route, reach, modal and normalized controller actions are unchanged.
let v10Input='touch'
let v10LastPrompt='',v10LastCoins=null,v10ClockMinute=null
function v10HudInput(mode){
 if(!['touch','pointer','keyboard','controller'].includes(mode))return
 if(v10Input!==mode)v10Input=mode
 if(typeof document.body?.dataset!=='undefined'&&document.body.dataset.v10Input!==mode)document.body.dataset.v10Input=mode
}
function v10HudPrompt(near,target){
 const el=document.querySelector('#enter')
 if(!el)return
 const active=near&&typeof dist==='function'&&typeof player!=='undefined'&&Number.isFinite(near.reach)&&dist(player,near)<=near.reach
 const talking=near&&(near.i!==undefined||near.guestSocial===true)
 const label=target?'Stop':near?(talking?'Talk · ':'')+String(near.name||'Interact').slice(0,160):'Games'
 const verb=target?'STOP':!near?'OPEN':active?(talking?'TALK':'INTERACT'):'WALK TO'
 if(typeof HTMLElement==='undefined'||!(el instanceof HTMLElement)){el.textContent=label;return}
 const key=v10Input==='controller'?'A':v10Input==='keyboard'?'ENTER':v10Input==='pointer'?'CLICK':'TAP'
 const hint=key+' / '+verb
 const state=[label,hint,target?'stop':active?'ready':'walk'].join('\u0001')
 if(state!==v10LastPrompt){
  // Full accessible destination; the visual label can truncate neatly after two lines.
  const visible=document.createElement('span');visible.className='v10-prompt-label';visible.textContent=label
  el.replaceChildren(visible);el.setAttribute('aria-label',label);el.dataset.hint=hint
  el.dataset.prompt=target?'stop':active?'ready':'walk'
  if(near&&typeof near.name==='string')el.title=target?'Stop moving':near.name
  v10LastPrompt=state
 }
 const ticket=document.querySelector('#hudTickets')
 const coins=typeof save!=='undefined'&&Number.isFinite(save.coins)?Math.max(0,Math.floor(save.coins)):0
 if(ticket&&v10LastCoins!==coins){ticket.textContent=String(coins);v10LastCoins=coins}
}
function v10HudClock(now=Date.now()){
 const clock=document.querySelector('#clock'),phase=document.querySelector('#hudPhase');if(!clock)return
 const minute=Math.floor(now/60000);if(v10ClockMinute===minute)return;v10ClockMinute=minute
 const uk=typeof StationUKClock!=='undefined'&&typeof StationUKClock.formatTime==='function'
 const zone=uk&&typeof StationUKClock.zone==='function'?StationUKClock.zone(now):''
 const text=uk?StationUKClock.formatTime(now)+(zone?' '+zone:''):new Date(now).toTimeString().slice(0,5)
 if(clock.textContent!==text)clock.textContent=text
 if(phase){const raw=uk&&typeof StationUKClock.phase==='function'?StationUKClock.phase(now):'';const name=typeof raw==='string'?raw:raw?.label||raw?.name||'';if(phase.textContent!==name)phase.textContent=name}
}
function v10PanelChrome(){
 // The original section heading and DOM ordering stay intact for all modules.
 if(typeof HTMLElement==='undefined'||!(body instanceof HTMLElement))return
 const kicker=body.firstElementChild
 const place=document.querySelector('#where')?.textContent?.trim()||'Central'
 if(kicker?.tagName==='SMALL'){
  kicker.classList.add('v10-panel-kicker')
  kicker.textContent='NIGHTSHIFT / '+place.toUpperCase().slice(0,60)
 }
 const title=body.querySelector(':scope > h2')
 if(title)title.classList.add('v10-panel-title')
 const room=typeof area!=='undefined'?area:8
 dlg.dataset.v10Room=room===6?'collection':room===2||room===3||room===9?'social':room===4||room===8?'arcade':'explore'
}
if(typeof document!=='undefined'){
 document.addEventListener?.('pointerdown',e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen')v10HudInput('touch')
  else if(e.pointerType==='mouse')v10HudInput('pointer')
 },true)
 document.addEventListener?.('keydown',e=>{
  if(e.target?.matches?.('input,textarea,select'))return
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D','Enter','Escape','m','M','Tab'].includes(e.key))v10HudInput('keyboard')
 },true)
}
