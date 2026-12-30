"""Actual Chromium visual/UI contract; synthetic local cabinet metadata only."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('NIGHTSHIFT_SKIN_PROOF','/tmp/nightshift-v06-visual'))
OUT.mkdir(parents=True,exist_ok=True)
checks=0
def ok(value,label):
 global checks
 assert value,label
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),
 args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(20000);p.set_default_navigation_timeout(30000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 p.add_init_script('''window.mockProfiles=[];window.launches=[];window.Station={
 profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),
 handlers:()=>JSON.stringify([{package:"demo.emu",label:"Demo emulator"}]),updateProfile:()=>true,
 playChecked:(id,rev)=>launches.push([id,rev]),playProfileChecked:(id,rev)=>launches.push([id,rev]),relink:id=>launches.push(["relink",id]),
 inspectVisual:()=>JSON.stringify({format:"fixture"}),forget:id=>launches.push(["forget",id])}''')
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl')
 p.evaluate('''()=>{for(const g of curatedCatalog){const f=g.files[0];mockProfiles.push({id:g.id+"-0",title:f.title,file:f.name,size:f.size,source:"folder",grantRevision:"1",system:f.system,readable:true,emulator:"demo.emu"})}refresh()}''')
 def ev(s,a=None):return p.evaluate(s,a)
 def btn(n):return p.get_by_role('button',name=n,exact=True)
 def press(i,on):ev('([i,b])=>{NightshiftNativePad.button(7,i,b);control(1/60)}',[i,on])
 def tap(i):press(i,True);press(i,False)
 def focus(name):
  for _ in range(46):
   if ev('n=>document.activeElement?.getAttribute("aria-label")===n||document.activeElement?.textContent.trim()===n',name):return True
   tap(13)
  return False
 def layout_check(label):
  data=ev('''()=>{const r=dlg.getBoundingClientRect(),safe={top:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--native-safe-top'))||0,right:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--native-safe-right'))||0,bottom:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--native-safe-bottom'))||0,left:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--native-safe-left'))||0};return {inside:r.x>=safe.left&&r.y>=safe.top&&r.right<=innerWidth-safe.right+1&&r.bottom<=innerHeight-safe.bottom+1,overflow:dlg.scrollWidth>dlg.clientWidth+1,touch:[...body.querySelectorAll('button')].filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().height>=43.9),grid:!!body.querySelector('.v06-meeting-grid')||!!body.querySelector('.v06-action-grid')}}''')
  ok(data['inside'] and not data['overflow'] and data['touch'] and data['grid'],(label,data))
 def setup_size(w,h):
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(100)
  ev("()=>{for(const[k,v] of Object.entries({top:15,right:18,bottom:36,left:42}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport();NightshiftNativePad.axes(7,0,0,0,0)}")
 for w,h in [(740,320),(360,760)]:
  setup_size(w,h)
  ev("guestMeetingsMenu('mario-0')")
  cards=p.locator('.v06-meeting-card')
  ok(cards.count()==p.locator('[data-guest-scene]').count() and cards.count()>0,'every guest card present')
  ok(ev('''()=>Array.from(body.querySelectorAll('.v06-meeting-card')).every(b=>!!b.querySelector('.v06-card-title')&&!!b.querySelector('.v06-card-duration')&&!!b.querySelector('.v06-card-meta')&&!!document.getElementById(b.getAttribute('aria-describedby')))'''),'title/duration/accessible metadata retained')
  layout_check('guest meeting list '+str(w))
  about=p.locator('.v06-guest-about summary')
  if about.count():
   label=about.inner_text()
   ok(about.bounding_box()['height']>=43.9,'content disclosure touch target')
   ok(focus(label),'controller reaches disclosure')
   tap(0);ok(ev('body.querySelector(".v06-guest-about").open'),'controller opens actual disclosure')
   ok('No bundled official recordings' in p.locator('.v06-guest-about').inner_text(),'full original disclosure preserved')
   tap(0);ok(not ev('body.querySelector(".v06-guest-about").open'),'controller closes disclosure')
  cards.first.scroll_into_view_if_needed()
  p.screenshot(path=str(OUT/f'guest-list-{w}x{h}.png'))
  # Use actual Tab/Enter on the card, not a programmatic click.
  cards.first.focus();p.keyboard.press('Enter')
  ok(p.locator('.v06-detail-summary').count()==1,'keyboard opens details')
  layout_check('details '+str(w))
  btn('Read manually').tap()
  ok(p.locator('.v06-guest-dialogue').count()==1,'actual caption panel')
  layout_check('player '+str(w))
  p.screenshot(path=str(OUT/f'guest-player-{w}x{h}.png'))
  ok(focus('Next caption →'),'controller D-pad reaches next caption')
  ok(ev('document.activeElement.classList.contains("pad-focus")'),'pad focus visible')
  old=ev('guestStoryCaption().index');tap(0)
  ok(ev('guestStoryCaption().index')==old+1,'controller activates next caption')
  ok(ev('document.activeElement.textContent.trim()')=='Next caption →' and ev('document.activeElement.classList.contains("pad-focus")'),'controller focus follows next caption across rerender')
  p.keyboard.press('Tab')
  ok(ev('body.contains(document.activeElement)||document.activeElement.id==="close"'),'keyboard remains in modal')
  btn('Leave meeting').tap()
  ok(p.locator('.v06-meeting-grid').count()==1,'leave returns to styled list')
  p.tap('#close')
  ev("game('mario-0','Mario')")
  ok(p.locator('.v06-cabinet-launch').count()==1 and p.locator('.v06-cabinet-information').count()==1,'cabinet layout')
  layout_check('cabinet '+str(w))
  p.screenshot(path=str(OUT/f'cabinet-{w}x{h}.png'))
  ok(focus('Open with…'),'controller reaches launch')
  tap(0);ok(ev('launches.at(-1)[0]')=='mario-0','exact native launch delegation')
  p.tap('#close')
  ev("programmeMenu()")
  ok(p.locator('.v06-meeting-grid .v06-meeting-card').count()>=6,'extended programmes also use cards')
  layout_check('programmes '+str(w))
  p.tap('#close')
 # Revoked grants keep the existing disabled launch + explicit relink behavior.
 ev("mockProfiles.find(x=>x.id==='mario-0').readable=false;game('mario-0','Mario')")
 ok(btn('Open with…').is_disabled(),'missing grant blocks launch')
 btn('Relink document to restore access').tap();ok(ev('launches.at(-1)[0]')=='relink','relink remains explicit')
 ok(not errors,errors);ok(not net,net)
 browser.close()
 print('NIGHTSHIFT_DIALOGUE_SKIN_UI_PASS',checks,'checks, original callbacks, 740×320/360×760 with safe insets, touch/keyboard/controller; synthetic local metadata only')
