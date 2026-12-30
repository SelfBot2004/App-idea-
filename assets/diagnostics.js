'use strict'
// Opt-in, ephemeral diagnostics. Only whitelisted capabilities, numeric layout,
// rendered station callback intervals and normalized controller observations.
// Never read linked ROMs, app lists, URLs, user agent strings for reporting,
// hardware identifiers, file paths, game saves or emulator measurements.
const NightDiagnostics=(()=>{
 const WORLD_MS=10000,WORLD_TIMEOUT=12500,MAX_INTERVALS=720,PAD_MS=30000,MAX_PADS=8,MAX_AXES=8,MAX_BUTTONS=32
 const METHODS=Object.freeze(['pick','pickFolder','relink','titles','profiles','systems','updateProfile','forget','handlers','play','playProfile','playChecked','playProfileChecked','checkDocumentAccess','inspectVisual','previewNesTiles','previewVerifiedSprite','apps','launch'])
 const RENDERS=['WebGL','Plan fallback','Context lost','Unavailable']
 const REASONS=['complete','stopped','modal opened','hidden or unfocused','timeout','frame limit','renderer changed','closed']
 const SIDES=['top','right','bottom','left']
 const finite=(v,min=0,max=1000000)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:null
 const rounded=(v,n=1)=>Number.isFinite(v)?Math.round(v*10**n)/10**n:null
 const axis=v=>finite(v,-1,1)
 function flags(api){
  const result={}
  for(const name of METHODS){try{result[name]=!!api&&typeof api[name]==='function'}catch(e){result[name]=false}}
  return result
 }
 function host(bridgePresent,androidLike){
  return {bridge:!!bridgePresent,androidLike:!!androidLike,label:bridgePresent?(androidLike?'Android-like host · Station bridge present':'Station bridge present · non-Android-like browser'):(androidLike?'Android-like browser · no Station bridge':'Standalone browser · no Station bridge')}
 }
 function startWorld(start,renderer){
  return {start:finite(start,0,Number.MAX_SAFE_INTEGER)??0,first:null,last:null,intervals:[],renderer:RENDERS.includes(renderer)?renderer:'Unavailable'}
 }
 function addFrame(s,ms){
  if(!s||finite(ms,0,Number.MAX_SAFE_INTEGER)===null||ms<s.start||s.intervals.length>=MAX_INTERVALS)return false
  if(s.last===null){s.first=s.last=ms;return true}
  if(ms<=s.last)return false
  s.intervals.push(ms-s.last);s.last=ms;return true
 }
 function stats(s,reason='stopped'){
  if(!s)return null
  const a=s.intervals.filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>0).slice(0,MAX_INTERVALS),sum=a.reduce((x,y)=>x+y,0),sorted=a.slice().sort((x,y)=>x-y),rank=q=>sorted.length?sorted[Math.ceil(sorted.length*q)-1]:null
  return {reason:REASONS.includes(reason)?reason:'stopped',renderer:RENDERS.includes(s.renderer)?s.renderer:'Unavailable',
   samples:a.length,elapsed:rounded(s.last===null?0:Math.max(0,s.last-s.start),0),fps:a.length&&sum>0?rounded(a.length*1000/sum):null,
   mean:a.length?rounded(sum/a.length):null,p50:rounded(rank(.5)),p95:rounded(rank(.95)),max:rounded(rank(1)),
   slow:a.filter(v=>v>1000/30).length,verySlow:a.filter(v=>v>50).length}
 }
 function sourceState(){return {count:0,peakCount:0,buttons:[],seen:[],axes:[],ranges:[],standard:false,nonstandard:false,observations:0}}
 function startPad(start){return {start:finite(start,0,Number.MAX_SAFE_INTEGER)??0,native:sourceState(),browser:sourceState()}}
 function observe(state,source,pads){
  if(!state||!['native','browser'].includes(source))return
  const s=state[source],list=(Array.isArray(pads)?pads:[]).filter(p=>p&&Array.isArray(p.axes)&&Array.isArray(p.buttons)).slice(0,MAX_PADS)
  s.count=list.length;s.peakCount=Math.max(s.peakCount,list.length);s.observations=Math.min(1000000,s.observations+1)
  s.buttons=[];s.axes=[]
  const pressed=new Set(s.seen),now=new Set()
  for(const [ordinal,p] of list.entries()){
   if(source==='native'||p.standard===true)s.standard=true;else s.nonstandard=true
   for(let i=0;i<Math.min(MAX_BUTTONS,p.buttons.length);i++)if(p.buttons[i]===true){pressed.add(i);now.add(i)}
   for(let i=0;i<Math.min(MAX_AXES,p.axes.length);i++){
    const v=axis(p.axes[i]);if(v===null)continue
    if(ordinal===0)s.axes[i]=v
    if(!s.ranges[i])s.ranges[i]={min:v,max:v};else{s.ranges[i].min=Math.min(s.ranges[i].min,v);s.ranges[i].max=Math.max(s.ranges[i].max,v)}
   }
  }
  s.buttons=[...now].sort((a,b)=>a-b);s.seen=[...pressed].sort((a,b)=>a-b)
 }
 function padResult(s,now,reason){
  if(!s)return null
  const elapsed=finite(now-s.start,0,PAD_MS+5000)??PAD_MS
  // Copy only our normalized fields. No hardware IDs, mappings other than a
  // standard/not-standard flag, raw native objects or browser Gamepad.id.
  const src=q=>({count:q.count,peakCount:q.peakCount,buttons:q.buttons.slice(),seen:q.seen.slice(),axes:q.axes.slice(),ranges:q.ranges.map(r=>r&&{min:r.min,max:r.max}),standard:q.standard,nonstandard:q.nonstandard,observations:q.observations})
  return {reason:REASONS.includes(reason)?reason:'stopped',elapsed:rounded(elapsed,0),native:src(s.native),browser:src(s.browser)}
 }
 function contained(rect,bounds){return !!rect&&!!bounds&&['left','top','right','bottom'].every(k=>Number.isFinite(rect[k])&&Number.isFinite(bounds[k]))&&rect.left>=bounds.left-2&&rect.right<=bounds.right+2&&rect.top>=bounds.top-2&&rect.bottom<=bounds.bottom+2}
 const count=v=>Number.isInteger(v)&&v>=0&&v<=1000000?v:0
 const num=(v,n=1,min=0,max=1000000)=>finite(v,min,max)===null?'n/a':String(rounded(v,n))
 const yes=v=>v===true?'yes':v===false?'no':'n/a'
 const pair=(v,n=0)=>num(v?.w,n)+' × '+num(v?.h,n)
 const inset=v=>SIDES.map(k=>k[0].toUpperCase()+':'+num(v?.[k])).join(' ')
 function buttons(s){return (Array.isArray(s)?s:[]).filter(v=>Number.isInteger(v)&&v>=0&&v<MAX_BUTTONS).slice(0,MAX_BUTTONS).join(', ')||'none'}
 function axisRange(s){return (Array.isArray(s)?s:[]).slice(0,MAX_AXES).map((r,i)=>r?'A'+i+' '+num(r.min,2,-1,1)+'..'+num(r.max,2,-1,1):'A'+i+' n/a').join('; ')||'none'}
 function report(d={}){
  // Explicit output schema. Never stringify arbitrary input or include names,
  // timestamps, native paths, device identifiers, browser UA, apps or ROMs.
  const h=host(d.host?.bridge===true,d.host?.androidLike===true),l=d.layout||{},w=d.world,p=d.pad
  const out=['Nightshift diagnostics · schema 1','Local estimates only; not a physical-device or emulator certification.',
   'Host: '+h.label,'Station bridge methods (presence only): '+METHODS.map(k=>k+'='+yes(d.flags?.[k])).join(', '),
   'Renderer: '+(RENDERS.includes(l.renderer)?l.renderer:'Unavailable'),
   'Layout viewport CSS px: '+pair(l.layout),'Visual viewport CSS px: '+pair(l.visual),'Visual offset CSS px: left '+num(l.visual?.left)+', top '+num(l.visual?.top),
   'Canvas backing px: '+pair(l.canvas)+'; glass '+pair(l.glass),'Device-pixel ratio: '+num(l.dpr,2,0,20),
   'Effective safe inset CSS px: '+inset(l.safe),'Native inset CSS px: '+inset(l.nativeSafe),
   'HUD controls outside safe visual bounds: '+count(l.outside)+' / '+count(l.controls),'HUD upper/lower overlap: '+yes(l.overlap),
   'Diagnostics dialog in safe bounds: '+yes(l.dialogInside)+'; horizontal overflow: '+yes(l.dialogOverflow)]
  if(w){out.push('World sample: '+(REASONS.includes(w.reason)?w.reason:'stopped')+'; '+(RENDERS.includes(w.renderer)?w.renderer:'Unavailable')+'; '+num(w.elapsed,0,0,60000)+' ms observed; '+count(w.samples)+' intervals',
   'Frame callback estimates: FPS '+num(w.fps)+'; mean '+num(w.mean)+' ms; median '+num(w.p50)+' ms; p95 '+num(w.p95)+' ms; max '+num(w.max)+' ms; >33.33ms '+count(w.slow)+'; >50ms '+count(w.verySlow))}
  else out.push('World sample: not run')
  if(p){out.push('Controller capture: '+(REASONS.includes(p.reason)?p.reason:'stopped')+'; '+num(p.elapsed,0,0,60000)+' ms')
   for(const name of ['native','browser']){const q=p[name]||{};out.push((name==='native'?'Native normalized input':'Browser Gamepad API')+': peak reported states '+count(q.peakCount)+'; standard mapping observed '+yes(q.standard)+'; nonstandard mapping observed '+yes(q.nonstandard)+'; button indices seen '+buttons(q.seen)+'; axis ranges '+axisRange(q.ranges))}
  }else out.push('Controller capture: not run')
  out.push('No personal data, app/ROM list, external transmission, real gameplay or emulator progress recorded.')
  return out.join('\n')
 }
 return Object.freeze({WORLD_MS,WORLD_TIMEOUT,MAX_INTERVALS,PAD_MS,MAX_PADS,MAX_AXES,MAX_BUTTONS,METHODS,SIDES,flags,host,startWorld,addFrame,stats,startPad,observe,padResult,contained,report})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=NightDiagnostics

let diagWorld=null,diagWorldResult=null,diagPad=null,diagPadResult=null,diagView=null,diagOverlay=null
function diagnosticsRenderer(){
 if(typeof gl==='undefined')return 'Unavailable'
 try{if(gl?.isContextLost?.())return 'Context lost'}catch(e){}
 return gl?'WebGL':'Plan fallback'
}
function diagnosticsHost(){
 let bridge=null,androidLike=false
 try{bridge=window.Station||null}catch(e){}
 // Only this boolean is kept; the UA itself is never stored or reported.
 try{androidLike=/Android/i.test(navigator.userAgent)}catch(e){}
 return {host:NightDiagnostics.host(!!bridge,androidLike),flags:NightDiagnostics.flags(bridge)}
}
function diagnosticsCssInsets(){
 const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;left:0;top:0;width:0;height:0;padding:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);border:0;'
 document.body.appendChild(probe)
 const style=getComputedStyle(probe),root=getComputedStyle(document.documentElement),safe={},nativeSafe={}
 const px=v=>{const n=Number.parseFloat(v);return Number.isFinite(n)&&n>=0&&n<=10000?Math.round(n*100)/100:null}
 for(const side of NightDiagnostics.SIDES){safe[side]=px(style.getPropertyValue('padding-'+side));nativeSafe[side]=px(root.getPropertyValue('--native-safe-'+side))}
 probe.remove();return {safe,nativeSafe}
}
function diagnosticsLayout(){
 const {safe,nativeSafe}=diagnosticsCssInsets(),v=window.visualViewport,
  visual={w:v?.width??innerWidth,h:v?.height??innerHeight,left:v?.offsetLeft??0,top:v?.offsetTop??0},
  bounds={left:visual.left+(safe.left||0),right:visual.left+visual.w-(safe.right||0),top:visual.top+(safe.top||0),bottom:visual.top+visual.h-(safe.bottom||0)}
 const controls=[...document.querySelectorAll('header button,footer button,#stick')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0)
 const upper=document.querySelector('header')?.getBoundingClientRect(),lower=document.querySelector('footer')?.getBoundingClientRect()
 const worldCanvas=document.getElementById('world'),glassCanvas=document.getElementById('glass')
 return {renderer:diagnosticsRenderer(),layout:{w:innerWidth,h:innerHeight},visual,canvas:{w:worldCanvas?.width,h:worldCanvas?.height},glass:{w:glassCanvas?.width,h:glassCanvas?.height},dpr:window.devicePixelRatio,safe,nativeSafe,controls:controls.length,
  outside:controls.filter(e=>!NightDiagnostics.contained(e.getBoundingClientRect(),bounds)).length,overlap:!!(upper&&lower&&upper.bottom>lower.top+2),
  dialogInside:dlg.open?NightDiagnostics.contained(dlg.getBoundingClientRect(),bounds):null,dialogOverflow:dlg.open?dlg.scrollWidth>dlg.clientWidth+2:null}
}
function diagnosticsModel(){return {...diagnosticsHost(),layout:diagnosticsLayout(),world:diagWorldResult,pad:diagPadResult}}
function diagnosticsCard(root=body){const e=add('div','',root);e.className='diagnostics-card';return e}
function diagnosticsButton(label,fn,root=body){const b=add('button',label,root);b.onclick=fn;return b}
function diagnosticsNum(v,d=1){return Number.isFinite(v)?String(Math.round(v*10**d)/10**d):'—'}
function diagnosticsPair(v){return diagnosticsNum(v?.w,0)+' × '+diagnosticsNum(v?.h,0)}
function diagnosticsInset(v){return NightDiagnostics.SIDES.map(k=>k[0].toUpperCase()+': '+diagnosticsNum(v?.[k])).join('  ')}
function diagnosticsStatus(root,msg){const p=add('p',msg,root);p.className='diagnostics-status';p.setAttribute('role','status');return p}
function diagnosticsMetric(root,value,label){const d=add('div','',root);add('strong',String(value),d);add('small',label,d)}
function diagnosticsWorldSummary(root,r){
 if(!r){add('p','No station sample yet. Start a 10-second test and walk around while the station actually renders.',root);return}
 const grid=add('div','',root);grid.className='diagnostics-metrics'
 diagnosticsMetric(grid,diagnosticsNum(r.fps),'EST. FPS');diagnosticsMetric(grid,diagnosticsNum(r.mean)+' ms','MEAN INTERVAL');diagnosticsMetric(grid,diagnosticsNum(r.p95)+' ms','P95 INTERVAL')
 add('p',r.samples+' rendered intervals · '+diagnosticsNum(r.elapsed/1000)+'s · '+r.reason+' · '+r.renderer,root)
 add('p','Max '+diagnosticsNum(r.max)+' ms · '+r.slow+' intervals >33.3 ms · '+r.verySlow+' >50 ms',root)
 if(!r.samples)add('p','Not enough rendered frames for a rate estimate.',root)
}
const diagButtonNames=['A','B','X','Y','L1','R1','L2','R2','Select','Start','L-stick','R-stick','D↑','D↓','D←','D→','Mode']
function diagnosticsButtonLabels(values,standard){
 return (values||[]).map(i=>String(i)+(standard&&diagButtonNames[i]?' '+diagButtonNames[i]:'')).join(', ')||'none'
}
function diagnosticsPadSource(root,label,q,nativeSource,live){
 const card=diagnosticsCard(root);add('h3',label,card)
 const metric=add('p','',card),pressed=add('p','',card),seen=add('p','',card),axes=add('p','',card)
 metric.className='diag-source-count';pressed.className='diag-source-pressed';seen.className='diag-source-seen';axes.className='diag-source-axes'
 function update(state){
  const standard=nativeSource||(state.standard&&!state.nonstandard)
  metric.textContent=(live?'Reported states now: '+state.count+' · ':'')+'Peak reported states: '+state.peakCount+(nativeSource?' · normalized app mapping':state.standard&&state.nonstandard?' · mixed mappings; raw indices':state.standard?' · standard mapping seen':' · no standard mapping observed')
  pressed.textContent=(live?'Pressed now: ':'Pressed at stop: ')+diagnosticsButtonLabels(state.buttons,standard)
  seen.textContent='Seen buttons: '+diagnosticsButtonLabels(state.seen,standard)
  const items=[]
  for(let i=0;i<state.ranges.length;i++){const r=state.ranges[i];if(!r)continue;const name=nativeSource?['Left X','Left Y','Hat X','Hat Y'][i]||'Axis '+i:'Axis '+i;items.push(name+' '+(state.axes[i]===undefined?'—':diagnosticsNum(state.axes[i],2))+' ['+diagnosticsNum(r.min,2)+' … '+diagnosticsNum(r.max,2)+']')}
  axes.textContent='Axes (first current state, ranges across source): '+(items.join(' · ')||'none observed')
 }
 update(q);return update
}
function diagnosticsPadSummary(root,result){
 if(!result){add('p','Not tested this session. Connect your controller, then press each button and move the sticks during the optional test.',root);return}
 add('p',diagnosticsNum(result.elapsed/1000)+'s capture · '+result.reason+'. Input sources may represent the same hardware; this is not a count of unique devices.',root)
 diagnosticsPadSource(root,'Android input bridge',result.native,true,false)
 diagnosticsPadSource(root,'Browser Gamepad API',result.browser,false,false)
}
function diagnosticsStaticSummary(root,d){
 root.replaceChildren()
 add('h3','Host and display',root)
 add('p',d.host.label,root)
 add('p',d.layout.renderer+' · '+diagnosticsPair(d.layout.layout)+' CSS px · canvas '+diagnosticsPair(d.layout.canvas)+' px',root)
 add('p','Visual viewport '+diagnosticsPair(d.layout.visual)+' · DPR '+diagnosticsNum(d.layout.dpr,2),root)
 add('p','Effective safe area (CSS px)  '+diagnosticsInset(d.layout.safe),root)
 add('p','Native safe inset values (CSS px)  '+diagnosticsInset(d.layout.nativeSafe),root)
 add('p','HUD controls outside safe bounds: '+d.layout.outside+'/'+d.layout.controls+' · header/footer '+(d.layout.overlap?'overlap observed':'not overlapping'),root)
 add('p','Dialog: '+(d.layout.dialogInside===true?'inside safe bounds':d.layout.dialogInside===false?'outside safe bounds':'not open')+' · '+(d.layout.dialogOverflow===true?'horizontal overflow':d.layout.dialogOverflow===false?'no horizontal overflow':'not measured'),root)
 const bridge=add('details','',root);add('summary','Station bridge method flags · '+Object.values(d.flags).filter(Boolean).length+'/'+NightDiagnostics.METHODS.length+' present',bridge)
 add('p','Presence only, no bridge operations are invoked. A browser mock may expose a method; availability does not prove Android execution.',bridge)
 const flagGrid=add('div','',bridge);flagGrid.className='diagnostics-flags'
 for(const name of NightDiagnostics.METHODS){const row=add('small',name+' · '+(d.flags[name]?'present':'absent'),flagGrid);row.className=d.flags[name]?'diag-yes':'diag-no'}
}
function diagnosticsMenu(message=''){
 diagnosticsStopWorld('modal opened',false);diagnosticsStopController('closed',false);diagnosticsRemoveOverlay()
 panel('Station diagnostics')
 const myToken=token,valid=()=>dlg.open&&token===myToken
 add('small','OPTIONAL LOCAL TESTS / NOTHING SENT')
 add('p','Run only the checks you choose. Estimates are from this station’s browser or Android bridge, not emulator performance or a verified hardware benchmark.')
 if(typeof message==='string'&&message)diagnosticsStatus(body,message)
 const grid=add('div','');grid.className='diagnostics-grid'
 const worldCard=diagnosticsCard(grid);add('h3','Station frame sample',worldCard);diagnosticsWorldSummary(worldCard,diagWorldResult)
 diagnosticsButton('Start 10-second station test',()=>{if(valid())diagnosticsStartWorld()},worldCard).className='go'
 add('p','Measures actual station render callback intervals while the room is visible. Menus pause the renderer; opening one ends the sample.',worldCard)
 const padCard=diagnosticsCard(grid);add('h3','Controller observation',padCard)
 if(diagPadResult){add('p','Last capture: '+diagnosticsNum(diagPadResult.elapsed/1000)+'s · '+diagPadResult.reason+'.',padCard);const more=add('details','',padCard);add('summary','Last observed input',more);diagnosticsPadSummary(more,diagPadResult)}
 else add('p','Not run this session. Both the native normalized input and browser Gamepad API will be observed separately.',padCard)
 diagnosticsButton('Start 30-second controller test',()=>{if(valid())diagnosticsStartController()},padCard).className='go'
 const staticCard=diagnosticsCard();const redraw=()=>{if(valid())diagnosticsStaticSummary(staticCard,diagnosticsModel())};redraw()
 diagnosticsButton('Refresh layout',redraw)
 diagnosticsButton('Prepare copyable report',()=>{if(valid())diagnosticsReport()})
 diagnosticsButton('Clear local test results',()=>{if(valid()){diagWorldResult=null;diagPadResult=null;diagnosticsMenu('This session’s diagnostic results were cleared.')}})
 diagnosticsButton('What’s on',eventsMenu)
 diagView={valid,refresh:redraw,type:'menu'}
 requestAnimationFrame(()=>{if(valid())redraw()})
}
function diagnosticsRemoveOverlay(){if(diagOverlay){diagOverlay.remove();diagOverlay=null}}
function diagnosticsOverlay(text,running){
 diagnosticsRemoveOverlay()
 const d=document.createElement('div');d.id='diagnostics-overlay';document.body.appendChild(d);diagOverlay=d
 const label=add('p',text,d);label.id='diagnostics-overlay-text'
 if(running)diagnosticsButton('Finish sample now',()=>diagnosticsStopWorld('stopped'),d)
 else{diagnosticsButton('View results',()=>diagnosticsMenu(),d).className='go';diagnosticsButton('Dismiss',diagnosticsRemoveOverlay,d)}
 return label
}
function diagnosticsStartWorld(){
 if(document.hidden)return diagnosticsMenu('The station must be visible for a frame sample.')
 const renderer=diagnosticsRenderer();if(renderer==='Unavailable'||renderer==='Context lost')return diagnosticsMenu('The station renderer is not currently available.')
 diagnosticsStopController('closed',false);diagnosticsStopWorld('stopped',false)
 // Close the diagnostics modal: Nightshift's tick skips world rendering in menus.
 if(dlg.open)back()
 const sample=NightDiagnostics.startWorld(performance.now(),renderer)
 const run={sample,timer:0,lastPaint:-Infinity,label:diagnosticsOverlay('Walk around · 10-second station sample',true)};diagWorld=run
 run.timer=setTimeout(()=>{if(diagWorld===run)diagnosticsStopWorld('timeout')},NightDiagnostics.WORLD_TIMEOUT)
}
function diagnosticsStopWorld(reason='stopped',show=true){
 const run=diagWorld;if(!run)return false
 diagWorld=null;clearTimeout(run.timer);diagWorldResult=NightDiagnostics.stats(run.sample,reason)
 if(show)diagnosticsOverlay('Sample '+(reason==='complete'?'complete':'ended')+' · '+diagnosticsNum(diagWorldResult.fps)+' estimated FPS',false)
 else diagnosticsRemoveOverlay()
 return true
}
function diagnosticsWorldBlocked(){if(diagWorld)diagnosticsStopWorld('modal opened')}
function diagnosticsWorldFrame(ms){
 const run=diagWorld;if(!run)return
 if(document.hidden){diagnosticsStopWorld('hidden or unfocused');return}
 if(dlg.open){diagnosticsStopWorld('modal opened');return}
 if(diagnosticsRenderer()!==run.sample.renderer){diagnosticsStopWorld('renderer changed');return}
 if(!NightDiagnostics.addFrame(run.sample,ms))return
 const elapsed=ms-run.sample.start
 if(elapsed>=NightDiagnostics.WORLD_MS){diagnosticsStopWorld('complete');return}
 if(run.sample.intervals.length>=NightDiagnostics.MAX_INTERVALS){diagnosticsStopWorld('frame limit');return}
 if(ms-run.lastPaint>=500){run.lastPaint=ms;const r=NightDiagnostics.stats(run.sample);run.label.textContent='Sampling station · '+Math.min(10,Math.floor(elapsed/1000))+' / 10s · '+diagnosticsNum(r.fps)+' est. FPS'}
}
function diagnosticsNativeStates(){
 // Use only existing normalized state; no device ID leaves the input module.
 if(typeof nativePads==='undefined'||typeof nativeSnapshot!=='function')return []
 const list=[];for(const p of nativePads.values()){if(list.length>=NightDiagnostics.MAX_PADS)break;const q=nativeSnapshot(p);list.push({axes:[...q.axes,...(q.hat||[])].slice(0,NightDiagnostics.MAX_AXES),buttons:q.buttons.slice(0,NightDiagnostics.MAX_BUTTONS),standard:true})}return list
}
function diagnosticsBrowserStates(){
 try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected).slice(0,NightDiagnostics.MAX_PADS).map(p=>({axes:Array.from(p.axes||[]).slice(0,NightDiagnostics.MAX_AXES),buttons:Array.from(p.buttons||[],b=>b?.pressed===true).slice(0,NightDiagnostics.MAX_BUTTONS),standard:p.mapping==='standard'}))}catch(e){return []}
}
function diagnosticsStartController(){
 if(document.hidden)return diagnosticsMenu('Keep the station visible while testing your controller.')
 diagnosticsStopWorld('modal opened',false);diagnosticsStopController('stopped',false);diagnosticsRemoveOverlay()
 panel('Controller test')
 const myToken=token,valid=()=>dlg.open&&token===myToken
 add('p','Press A/B/X/Y, shoulders, D-pad and move the sticks. While this 30-second test runs, controller navigation and walking are disabled so each button can be observed. Use the touchscreen to finish or close, or wait for the timer.')
 add('p','Native reports left X/Y and D-pad hat values; right-stick and analog trigger values are not available through this bridge. The browser may report more axes. Sources may represent the same controller.')
 const status=diagnosticsStatus(body,'Listening · 30 seconds remaining')
 const state=NightDiagnostics.startPad(performance.now()),grid=add('div','');grid.className='diagnostics-grid'
 const nativeUpdate=diagnosticsPadSource(grid,'Android input bridge',state.native,true,true),browserUpdate=diagnosticsPadSource(grid,'Browser Gamepad API',state.browser,false,true)
 diagnosticsButton('Finish controller test',()=>{if(valid()&&!diagnosticsStopController('stopped'))diagnosticsMenu('Controller capture has ended.')}).className='go'
 const run={state,valid,lastPaint:-Infinity,status,nativeUpdate,browserUpdate,timer:0}
 diagPad=run;run.timer=setTimeout(()=>{if(diagPad===run)diagnosticsStopController('complete')},NightDiagnostics.PAD_MS)
 diagView={valid,type:'controller'}
 diagnosticsCaptureControllerTick()
}
function diagnosticsNativePadObserved(){
 const run=diagPad
 if(run&&run.valid()&&!document.hidden)NightDiagnostics.observe(run.state,'native',diagnosticsNativeStates())
}
function diagnosticsCaptureControllerTick(){
 const run=diagPad;if(!run)return false
 if(document.hidden||!run.valid()){diagnosticsStopController(document.hidden?'hidden or unfocused':'closed',false);return false}
 const now=performance.now()
 NightDiagnostics.observe(run.state,'native',diagnosticsNativeStates());NightDiagnostics.observe(run.state,'browser',diagnosticsBrowserStates())
 if(now-run.state.start>=NightDiagnostics.PAD_MS){diagnosticsStopController('complete');return true}
 // Sample every control tick, but repaint at most 5Hz. Tiny native press pulses
 // are also sampled from their event hook before a subsequent release.
 if(now-run.lastPaint>=200){run.lastPaint=now;run.status.textContent='Listening · '+Math.ceil(Math.max(0,NightDiagnostics.PAD_MS-(now-run.state.start))/1000)+' seconds remaining';run.nativeUpdate(run.state.native);run.browserUpdate(run.state.browser)}
 return true
}
function diagnosticsStopController(reason='stopped',show=true){
 const run=diagPad;if(!run)return false
 diagPad=null;clearTimeout(run.timer)
 diagPadResult=NightDiagnostics.padResult(run.state,performance.now(),reason)
 // A held A/B/Y must not launch or close anything when the tester ends.
 if(typeof clearInput==='function')clearInput()
 if(run.valid()){
  if(show&&!document.hidden)diagnosticsMenu('Controller capture ended. Results are kept in this session only.')
  else run.status.textContent='Capture ended · '+reason+'. Tap Finish to see results.'
 }
 return true
}
function diagnosticsReport(){
 // Report generation is explicit. It does not call any native bridge method,
 // browser storage, external service, network or clipboard until Copy is tapped.
 const model=diagnosticsModel()
 panel('Copyable diagnostics')
 const myToken=token,valid=()=>dlg.open&&token===myToken
 add('p','This text contains only local test estimates, display/layout numbers, bridge method flags and normalized controller indices/axis ranges. Review it before copying. Nothing is sent automatically.')
 const text=NightDiagnostics.report(model)
 const field=add('textarea','');field.id='diagnostics-report';field.setAttribute('aria-label','Sanitized diagnostic report');field.readOnly=true;field.rows=9;field.spellcheck=false;field.value=text
 const status=diagnosticsStatus(body,'Select and copy the text, or use Copy report.')
 diagnosticsButton('Copy report',()=>{
  if(!valid())return
  field.focus();field.select()
  try{if(navigator.clipboard?.writeText)Promise.resolve(navigator.clipboard.writeText(text)).then(()=>{if(valid())status.textContent='Copied to the local clipboard.'},()=>{if(valid()){field.focus();field.select();status.textContent='Clipboard permission unavailable. Text is selected for manual copy.'}});else status.textContent='Text selected. Use Android or browser Copy.'}catch(e){status.textContent='Text selected for manual copy.'}
 }).className='go'
 diagnosticsButton('Back to diagnostics',()=>diagnosticsMenu())
 diagView={valid,type:'report'}
}
if(typeof document!=='undefined'){
 const interrupt=()=>{if(document.hidden){diagnosticsStopWorld('hidden or unfocused');diagnosticsStopController('hidden or unfocused',false)}else if(diagView?.type==='controller'&&diagView.valid()&&!diagPad)diagnosticsMenu('Controller capture ended while the app was hidden.')}
 document.addEventListener?.('visibilitychange',interrupt)
 window.addEventListener?.('blur',()=>{diagnosticsStopWorld('hidden or unfocused');diagnosticsStopController('hidden or unfocused',false)})
 let resizePending=false
 const resized=()=>{const v=diagView;if(v?.valid()&&v.refresh&&!resizePending){resizePending=true;requestAnimationFrame(()=>{resizePending=false;if(v.valid())v.refresh()})}}
 window.addEventListener?.('resize',resized);window.visualViewport?.addEventListener?.('resize',resized)
}
