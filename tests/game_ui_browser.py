"""Real WebGL HUD and terminal hierarchy, insets, direct routes and controller prompts."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('NIGHTSHIFT_GAME_UI_PROOF','/tmp/nightshift-v10-ui-proof'));OUT.mkdir(parents=True,exist_ok=True)
checks=0
def ok(v,label):
 global checks
 assert v,label
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True);p.set_default_timeout(60000);p.set_default_navigation_timeout(90000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 p.add_init_script('''window.fixture=[];window.calls=[];window.Station={profiles:()=>JSON.stringify(fixture),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({'demo':'Demo emulator'}),handlers:()=>JSON.stringify([]),pick:()=>calls.push('pick'),pickFolder:()=>calls.push('folder'),launch:id=>calls.push(id)}''')
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl&&hits.length>0')
 def ev(s,a=None):return p.evaluate(s,a)
 def capture(name):
  if os.environ.get('NIGHTSHIFT_HUD_CAPTURE')=='1':p.screenshot(path=str(OUT/name),timeout=90000)
 def button(name):return p.get_by_role('button',name=name,exact=True)
 def press(i,on):ev('([i,b])=>{NightshiftNativePad.button(7,i,b);control(1/60)}',[i,on])
 def tap(i):press(i,True);press(i,False)
 def setup(w,h):
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(130)
  ev("()=>{for(const[k,v] of Object.entries({top:17,right:22,bottom:34,left:40}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport();NightshiftNativePad.axes(7,0,0,0,0)}")
 def world_layout(name):
  result=ev('''()=>{const safe={l:40,t:17,r:innerWidth-22,b:innerHeight-34},h=document.querySelector('header').getBoundingClientRect(),f=document.querySelector('footer').getBoundingClientRect(),els=[...document.querySelectorAll('header button,footer button,#stick')].filter(e=>e.getClientRects().length);return {header:h.bottom,footer:f.top,all:els.every(e=>{let r=e.getBoundingClientRect();return r.left>=safe.l-1&&r.top>=safe.t-1&&r.right<=safe.r+1&&r.bottom<=safe.b+1&&r.width>=43.9&&r.height>=43.9}),band:(h.height+f.height)/innerHeight}}''')
  ok(result['all'] and result['header']<result['footer'] and result['band']<.60,(name,result))
 def modal_layout(name):
  result=ev('''()=>{let r=dlg.getBoundingClientRect();return {inside:r.x>=40-1&&r.y>=17-1&&r.right<=innerWidth-22+1&&r.bottom<=innerHeight-34+1,overflow:dlg.scrollWidth>dlg.clientWidth+1,targets:[...body.querySelectorAll('button,input,select,summary')].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=43.9)}}''')
  ok(result['inside'] and not result['overflow'] and result['targets'],(name,result))
 ev('''()=>{for(const g of curatedCatalog.filter(q=>q.primary)){const f=g.files[0];fixture.push({id:g.id+'-0',title:f.title,file:f.name,size:f.size,system:f.system,source:'folder',grantRevision:'1',readable:true})}refresh();travel(8)}''')
 # Confirm actual scene, existing controls and route delegation.
 ok(ev('!!gl&&area===8&&points.filter(x=>Number.isInteger(x.socketSlot)).length===8'),'actual WebGL power junction')
 for w,h in [(920,414),(740,320),(360,760)]:
  setup(w,h);ev("travel(8);v10HudInput('touch')");p.wait_for_function("document.querySelector('#enter').dataset.hint.startsWith('TAP /')&&document.querySelector('#hudTickets').textContent===String(Math.floor(save.coins))",timeout=60000)
  world_layout('junction '+str(w))
  ok(ev("document.querySelector('#hudTickets').textContent===String(Math.floor(save.coins))"),'actual station ticket HUD')
  ok(ev("document.querySelector('#enter').dataset.hint.startsWith('TAP /')"),'touch contextual prompt')
  capture(f'junction-touch-{w}x{h}.png')
  # Existing normalized controller gives a distinct mode without hiding touch.
  ev("NightshiftNativePad.axes(7,.8,0,0,0);control(1/60);NightshiftNativePad.axes(7,0,0,0,0);control(1/60)")
  ok(ev("document.body.dataset.v10Input==='controller'"),'normalized controller detected synchronously')
  p.wait_for_function("document.querySelector('#enter').dataset.hint.startsWith('A /')",timeout=60000)
  ok(ev("document.body.dataset.v10Input==='controller'&&document.querySelector('#enter').dataset.hint.startsWith('A /')"),'real controller cue')
  ok(ev("document.querySelector('#stick').getBoundingClientRect().width>=44&&Number(getComputedStyle(document.querySelector('#stick')).opacity)>0"),'touch stick remains available')
  world_layout('controller '+str(w))
  capture(f'junction-controller-{w}x{h}.png')
  # Actual header Map + exact Y shortcut retained; modal has contextual location chrome.
  button('Map').tap();ok(p.locator('h2').inner_text()=='Arcade network','Map route')
  modal_layout('map '+str(w));ok('POWER JUNCTION' in p.locator('.v10-panel-kicker').inner_text(),'panel contextual location')
  capture(f'map-{w}x{h}.png')
  p.tap('#close')
  p.keyboard.press('m');ok(p.locator('h2').inner_text()=='Arcade network','keyboard map shortcut')
  p.tap('#close')
  tap(3);ok(p.locator('h2').inner_text()=='Arcade network','native Y map shortcut')
  p.tap('#close')
  button("What's on").tap();ok(p.locator('h2').inner_text()=='On air','social route')
  modal_layout('social '+str(w));p.tap('#close')
  button('Games').tap();ok(p.locator('h2').inner_text()=='Game vault','arcade vault route')
  modal_layout('vault '+str(w));capture(f'vault-{w}x{h}.png');p.tap('#close')
  button('Apps').tap();ok(p.locator('h2').inner_text()=='Departures','apps route')
  modal_layout('departures '+str(w));p.tap('#close')
  button('Night book').tap();ok(p.locator('h2').inner_text()=='Night book','collect ticket shortcut')
  modal_layout('night book '+str(w));p.tap('#close')
  # Real movement has contextual stop button, and existing A interrupts it.
  stop=ev('''()=>{NightshiftNativePad.axes(7,0,0,0,0);NightshiftNativePad.button(7,0,false);control(1/60);
   walkTo(points.filter(x=>Number.isInteger(x.socketSlot)).at(-1));v10HudInput('controller');v10HudPrompt(near,target);
   const prompt=!!target&&document.querySelector('#enter').textContent==='Stop'&&document.querySelector('#enter').dataset.hint==='A / STOP';
   // A single actual normalized A action in the same browser task: no animation frame can complete the route before the test's input.
   NightshiftNativePad.button(7,0,true);control(1/60);NightshiftNativePad.button(7,0,false);control(1/60);
   return {prompt,stopped:!target,open:dlg.open}}''')
  ok(stop['prompt'],'real target stop prompt')
  ok(stop['stopped'] and not stop['open'],('single native A cancels actual movement',stop))
  p.wait_for_function("document.querySelector('#enter').textContent!=='Stop'",timeout=60000)
  ok(ev("!target&&document.querySelector('#enter').textContent!=='Stop'"),'HUD updates after actual stop')
  # Guest social point presentation shares the same Talk cue without changing action logic.
  ok(ev("()=>{v10HudInput('controller');v10HudPrompt({guestSocial:true,name:'Guest',x:player.x,z:player.z,reach:2},null);return document.querySelector('#enter').textContent==='Talk · Guest'&&document.querySelector('#enter').dataset.hint==='A / TALK'}"),'guest social prompt shares real Talk label')
  # Real touch press returns the control hint from controller to touch.
  p.touchscreen.tap(5,5);p.wait_for_function("document.body.dataset.v10Input==='touch'",timeout=60000)
  ok(ev("document.body.dataset.v10Input==='touch'"),'touch restores primary touch prompt')
 # Full long destination is retained in accessible text; only visual lines clamp.
 ok(ev("()=>{const n='The Legend of Zelda: A Link to the Past';v10HudPrompt({name:n,x:player.x,z:player.z,reach:2},null);const b=document.querySelector('#enter');return b.getAttribute('aria-label')===n&&b.textContent===n&&!!b.querySelector('.v10-prompt-label')}"),'full accessible long destination')
 # Clock helper accepts the root UK clock without fake-time acceleration. If the
 # root clock isn't yet merged, verify the optional local fallback is populated.
 ev("v10HudClock(Date.now())")
 ok(ev("document.querySelector('#clock').textContent.length>=4"),'clock populated')
 if ev("typeof StationUKClock!=='undefined'"):
  ok(ev("()=>{v10HudClock(Date.UTC(2026,6,1,12));const summer=document.querySelector('#clock').textContent;v10HudClock(Date.UTC(2026,11,30,6));return summer==='13:00 BST'&&document.querySelector('#clock').textContent==='06:00 GMT'&&document.querySelector('#hudPhase').textContent==='morning'}"),'real UK seasonal zone and phase formatting')
 # CSS respects reduced motion for panel fade, real button targets remain.
 p.emulate_media(reduced_motion='reduce');ev('mapMenu()')
 ok(ev("getComputedStyle(dlg).animationName==='none'"),'reduced-motion modal no animation')
 p.tap('#close')
 # Game state and actual renderer remain intact, and no hidden native writes.
 ok(ev("typeof gl!=='undefined'&&!!gl&&fixture.length===8&&roms.length===8"),'game and all links unchanged')
 ok(ev('calls.length===0'),'no app/ROM launch or file mutation')
 ok(not errors,errors);ok(not net,net)
 browser.close();print('NIGHTSHIFT_GAME_UI_PASS',checks,'checks · real WebGL HUD, touch/controller/keyboard, 3 safe viewports, exact routes and reduced motion')
