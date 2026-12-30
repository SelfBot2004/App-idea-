"""Actual Chromium station render loop + synthetic native/browser input.
No physical Android, emulator, ROM contents, real app list or external calls.
"""
from pathlib import Path
from datetime import datetime,timezone,timedelta
from playwright.sync_api import sync_playwright
import os
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(v,msg):
 global checks
 assert v,msg
 checks+=1
def ev(p,s,a=None):return p.evaluate(s,a) if a is not None else p.evaluate(s)
def tap(p,name):p.get_by_role('button',name=name,exact=True).first.tap()
def content(p):return p.locator('dialog section').inner_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(15000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""window.bridgeCalls=[];window.clipboardWrites=[];
 window.Station={
 profiles:()=>{bridgeCalls.push('profiles');return JSON.stringify([])},titles:()=>{bridgeCalls.push('titles');return '{}'},
 apps:()=>{bridgeCalls.push('apps');return JSON.stringify({'PRIVATE_APP_PACKAGE':'PRIVATE_APP_NAME'})},
 pick:()=>bridgeCalls.push('pick'),pickFolder:()=>bridgeCalls.push('pickFolder'),playChecked:()=>bridgeCalls.push('playChecked'),
 checkDocumentAccess:()=>{bridgeCalls.push('checkDocumentAccess');throw Error('must not invoke diagnostics capability')},inspectVisual:()=>bridgeCalls.push('inspectVisual'),handlers:()=>{bridgeCalls.push('handlers');return '[]'}};
 window.mockPad={id:'PRIVATE_BROWSER_CONTROLLER_ID',connected:true,index:0,mapping:'standard',axes:[0,0,0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[mockPad]});
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:s=>{clipboardWrites.push(s);return Promise.resolve()}}});""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene && !!gl && hits.length>0')
 ok(ev(p,'diagWorld===null&&diagWorldResult===null&&diagPad===null&&diagPadResult===null'),'no automatic test at startup')
 ok(ev(p,"document.getElementById('diagnostics-overlay')===null"),'no automatic diagnostic HUD')
 ev(p,"for(const [k,v] of Object.entries({top:32,right:18,bottom:24,left:12}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport()")
 before=ev(p,'bridgeCalls.slice()')
 tap(p,"What's on");tap(p,'Station diagnostics')
 ok('Station bridge present · non-Android-like browser' in content(p),'mock bridge not mistaken for actual Android')
 ok('Not run this session' in content(p),'controller opt-in')
 ok('No station sample yet' in content(p),'world opt-in')
 ok(ev(p,'bridgeCalls')==before,'opening diagnostics invokes no bridge methods')
 static=ev(p,'diagnosticsLayout()')
 ok(static['safe']=={'top':32,'right':18,'bottom':24,'left':12},'CSS probe reports exact effective injected safe insets')
 ok(static['nativeSafe']==static['safe'],'native provided values distinct and exact')
 ok(static['layout']=={'w':920,'h':414},'actual viewport dimensions')
 ok(static['canvas']['w']>0 and static['canvas']['h']>0,'actual backing canvas dimensions')
 ok(static['dialogInside'] and not static['dialogOverflow'],'landscape diagnostics safe bounds / no overflow')
 p.locator('summary').filter(has_text='Station bridge method flags').tap()
 ok('profiles · present' in content(p) and 'playProfileChecked · absent' in content(p) and 'checkDocumentAccess · present' in content(p),'bridge exact present/absent methods')
 ok(ev(p,'bridgeCalls')==before,'flags do not invoke')
 # Synthetic touch starts actual renderer sampling, closes the modal, and adds
 # a bounded overlay. World intervals come from the genuine render loop hook.
 tap(p,'Start 10-second station test')
 ok(ev(p,'!dlg.open&&diagWorld!==null'),'world sample leaves modal to render actual station')
 p.wait_for_function('diagWorld && diagWorld.sample.intervals.length>=2',timeout=6000)
 ok(p.locator('#diagnostics-overlay-text').is_visible(),'live FPS sample HUD visible')
 initial=ev(p,'player.x')
 p.keyboard.down('d');p.wait_for_timeout(600);p.keyboard.up('d')
 ok(ev(p,'Math.abs(player.x-'+str(initial)+')')>0.03,'normal movement works during world sample')
 p.wait_for_function('diagWorld===null&&diagWorldResult!==null',timeout=16000)
 r=ev(p,'diagWorldResult')
 ok(r['reason']=='complete','bounded real ten-second callback test completed')
 ok(r['samples']>0 and r['fps']>0 and r['mean']>0,'real renderer produced intervals, no synthetic estimate')
 ok(r['samples']<=720 and r['p95']>0,'bounded sample and p95')
 tap(p,'View results')
 ok('EST. FPS' in content(p) and 'P95 INTERVAL' in content(p),'result metrics displayed')
 ok(ev(p,"document.getElementById('diagnostics-overlay')===null"),'results button removes overlay')
 # Modal interruption gives a partial result, not a continued background sample.
 tap(p,'Start 10-second station test');p.wait_for_function('diagWorld?.sample.intervals.length>0')
 tap(p,'Map');p.wait_for_function('diagWorld===null')
 ok(ev(p,"diagWorldResult.reason==='modal opened'"),'opening modal stops actual render sample')
 tap(p,'Station diagnostics')
 ok('modal opened' in content(p),'partial sample status retained')
 # Controller diagnostics capture both sources without navigating the app. Quick
 # native pulses pressed/released between render frames still appear.
 tap(p,'Start 30-second controller test')
 ok(ev(p,'diagPad!==null'),'explicit controller opt-in')
 old=ev(p,'area')
 ev(p,"""()=>{NightshiftNativePad.axes(987654,0,0,0,0);NightshiftNativePad.button(987654,1,true);NightshiftNativePad.button(987654,1,false);NightshiftNativePad.button(987654,3,true);NightshiftNativePad.button(987654,3,false);NightshiftNativePad.axes(987654,-.75,.5,-1,0);NightshiftNativePad.axes(987654,.9,-.8,1,0);mockPad.axes=[.33,-.44,.8,-.7,0,1];mockPad.buttons[0].pressed=true;mockPad.buttons[1].pressed=true;mockPad.buttons[3].pressed=true}""")
 p.wait_for_timeout(500)
 ok(ev(p,'area')==old and p.get_by_role('heading',name='Controller test').is_visible(),'A/B/Y/D-pad observed but app navigation suppressed')
 ok(ev(p,'diagPad.state.native.seen.includes(1)&&diagPad.state.native.seen.includes(3)&&diagPad.state.native.seen.includes(14)&&diagPad.state.native.seen.includes(15)'),'native quick pulses and hat D-pad observed')
 ok(ev(p,'diagPad.state.native.ranges[0].min===-.75&&diagPad.state.native.ranges[0].max===.9'),'native left stick range observed')
 ok(ev(p,'diagPad.state.browser.seen.includes(0)&&diagPad.state.browser.seen.includes(1)&&diagPad.state.browser.seen.includes(3)'),'browser buttons independently observed')
 ok(ev(p,'diagPad.state.browser.ranges[2].max===.8&&diagPad.state.browser.ranges[3].min===-.7'),'browser right stick axes observed without claiming native support')
 ok('Seen buttons:' in content(p) and 'Axes (first current state' in content(p),'accessible live input readout')
 # Finish while a button remains held. Re-arming must wait for neutral.
 ev(p,'NightshiftNativePad.button(987654,1,true)')
 tap(p,'Finish controller test');p.wait_for_timeout(350)
 ok(ev(p,'diagPad===null') and p.get_by_role('heading',name='Station diagnostics').is_visible(),'test ended; held B does not close new modal')
 result=ev(p,'diagPadResult')
 ok(result['native']['seen'] and result['browser']['seen'] and result['reason']=='stopped','local input result retained')
 ev(p,"NightshiftNativePad.button(987654,1,false);NightshiftNativePad.axes(987654,0,0,0,0);mockPad.buttons.forEach(x=>x.pressed=false);mockPad.axes.fill(0)")
 p.wait_for_timeout(350)
 ok(ev(p,'padActionsArmed===true'),'controller re-arms after neutral')
 ev(p,'NightshiftNativePad.button(987654,1,true)');p.wait_for_timeout(250)
 ok(ev(p,'!dlg.open'),'normal B navigation restored after diagnostics')
 ev(p,'NightshiftNativePad.button(987654,1,false)')
 # Report prepared only on explicit action, sanitized and not automatically copied.
 tap(p,"What's on");tap(p,'Station diagnostics')
 before=ev(p,'bridgeCalls.slice()')
 tap(p,'Prepare copyable report')
 report=p.get_by_role('textbox',name='Sanitized diagnostic report').input_value()
 ok('Frame callback estimates:' in report and 'Native normalized input:' in report and 'Browser Gamepad API:' in report,'copyable report includes actual local test estimates')
 ok('Effective safe inset CSS px: T:32 R:18 B:24 L:12' in report,'report has exact CSS safe area')
 ok('PRIVATE_' not in report and '987654' not in report and 'file://' not in report and 'http://' not in report and 'https://' not in report,'no device IDs, app data, URL or paths')
 ok(ev(p,'clipboardWrites.length')==0,'report preparation does not copy')
 ok(ev(p,'bridgeCalls')==before,'report does not read linked files/apps')
 tap(p,'Copy report')
 ok(ev(p,'clipboardWrites.length')==1 and ev(p,'clipboardWrites[0]')==report,'explicit local clipboard only')
 ok('Copied to the local clipboard' in content(p),'copy confirmation')
 tap(p,'Back to diagnostics')
 # Responsive checks at the user's 3-button/notch style safe areas.
 p.set_viewport_size({'width':360,'height':800});p.wait_for_timeout(200)
 ok(ev(p,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'portrait no horizontal overflow')
 ok(ev(p,'diagnosticsLayout().dialogInside'),'portrait dialog safe area')
 if os.environ.get('NIGHTSHIFT_DIAG_PREVIEWS'):p.screenshot(path=str(ROOT/'diagnostics-portrait.png'))
 p.set_viewport_size({'width':920,'height':414})
 # Chromium software rendering can deliver resize/layout events after 200ms.
 # Require the actual new viewport and the same safe bounds before asserting.
 p.wait_for_function("diagnosticsLayout().layout.w===920&&diagnosticsLayout().layout.h===414&&diagnosticsLayout().dialogInside&&!diagnosticsLayout().dialogOverflow",timeout=5000)
 ok(ev(p,'diagnosticsLayout().dialogInside&&!diagnosticsLayout().dialogOverflow'),'landscape no horizontal overflow')
 if os.environ.get('NIGHTSHIFT_DIAG_PREVIEWS'):p.screenshot(path=str(ROOT/'diagnostics-landscape.png'))
 # Hidden controller test ends; no stale 'Listening' display or navigation on resume.
 tap(p,'Start 30-second controller test')
 ev(p,"Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
 ok(ev(p,"diagPad===null&&diagPadResult.reason==='hidden or unfocused'"),'hidden capture stopped')
 ev(p,"delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
 ok(p.get_by_role('heading',name='Station diagnostics').is_visible(),'resume shows capture result not stale listening panel')
 tap(p,'Clear local test results')
 ok(ev(p,'diagWorldResult===null&&diagPadResult===null'),'clear only session diagnostics')
 ok(ev(p,"Object.keys(localStorage).every(k=>!k.includes('diagnostic'))"),'no diagnostic storage')
 p.reload();p.wait_for_function('!!fixedScene && !!gl')
 ok(ev(p,'diagWorldResult===null&&diagPadResult===null&&diagWorld===null&&diagPad===null'),'reload has no diagnostic persistence or active test')
 ok(not errors,str(errors));ok(not net,str(net))
 p.close()
 # Standalone browser / Apps route and bounded 30-second timeout with pinned
 # clock. No bridge present, no native data, no outside calls.
 q=b.new_page(viewport={'width':920,'height':414},has_touch=True);q.set_default_timeout(15000)
 q.goto((ROOT/'assets/index.html').as_uri());q.wait_for_function('!!fixedScene && !!gl')
 tap(q,'Apps');tap(q,'Station diagnostics')
 ok('Standalone browser · no Station bridge' in content(q),'explicit standalone browser distinction')
 ok(ev(q,"Object.values(diagnosticsHost().flags).every(v=>!v)"),'all native capability flags absent')
 install=datetime.now(timezone.utc)-timedelta(seconds=2)
 q.clock.install(time=install);q.clock.pause_at(install+timedelta(seconds=1))
 tap(q,'Start 30-second controller test')
 q.clock.fast_forward(30000)
 ok(ev(q,"diagPad===null&&diagPadResult.reason==='complete'"),'hard bounded 30-second controller deadline')
 ok(q.get_by_role('heading',name='Station diagnostics').is_visible(),'bounded controller timeout returns to results')
 b.close()
 print('NIGHTSHIFT_DIAGNOSTICS_UI_PASS',checks,'actual WebGL UI checks, synthetic controller inputs and bounded opt-in tests; no physical Android claim')
