"""Actual WebGL/cabinet panel test with a synthetic local provider bridge, not real ROM data."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import os
from playwright.sync_api import sync_playwright

ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
checks=0
def ok(value,label):
 global checks
 assert value,label
 checks+=1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':740,'height':320},has_touch=True);page.set_default_timeout(15000)
 errors=[];network=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 page.add_init_script("""
 window.fixtureProfiles=[
 {id:'cart',title:'Fixture cartridge',file:'fixture.sfc',system:'SNES',size:512,source:'folder',grantRevision:'1',readable:true,emulator:''},
 {id:'other',title:'Other cartridge',file:'other.gb',system:'Game Boy',size:128,source:'document',grantRevision:'4',readable:true,emulator:''},
 {id:'revoked',title:'Revoked fixture',file:'missing.sfc',system:'SNES',size:123,source:'document',grantRevision:'2',readable:false,emulator:''}];
 window.accessCalls=[];window.actions=[];window.accessMode='checking';window.handlerCalls=0;window.profileCalls=0;
 window.Station={profiles:()=>{profileCalls++;return JSON.stringify(fixtureProfiles)},titles:()=>JSON.stringify({}),
 handlers:id=>{handlerCalls++;return JSON.stringify(id==='other'?[{package:'generic.viewer',label:'Viewer'}]:[])},
 apps:()=>JSON.stringify({'com.explusalpha.Snes9xPlus':'Snes9x EX+','com.swordfish.lemuroid':'Lemuroid'}),
 checkDocumentAccess:(id,rev,token)=>{accessCalls.push([id,rev,token]);if(accessMode==='throw')throw Error('private provider detail');if(accessMode==='badreply')return JSON.stringify({request:'wrong',grantRevision:rev,status:'opened'});return JSON.stringify({request:token,grantRevision:rev,status:accessMode})},
 launch:pkg=>actions.push(['launch',pkg]),playChecked:(...a)=>actions.push(['play',...a]),playProfileChecked:(...a)=>actions.push(['preferred',...a]),forget:(...a)=>actions.push(['forget',...a]),relink:(...a)=>actions.push(['relink',...a]),updateProfile:(...a)=>{actions.push(['update',...a]);return true}};
 """)
 page.goto((ROOT/'assets/index.html').resolve().as_uri());page.wait_for_function('!!fixedScene&&!!gl')
 def ev(js,arg=None):return page.evaluate(js,arg)
 def profile(id):ev('(id)=>game(id,id)',id)
 def tap(label):page.get_by_role('button',name=label,exact=True).tap()
 def start(id):profile(id);tap('Check this document opens')
 def callback(status,entry=None):
  current=ev('accessCalls.at(-1)') if entry is None else entry
  return ev('([id,rev,req,status])=>cabinetDocumentAccessResult(req,rev,status)',current+[status])
 def result():return page.locator('[data-document-access-status]').get_attribute('data-result')
 def press(i):ev('i=>{NightshiftNativePad.button(7,i,true);control(1/60);NightshiftNativePad.button(7,i,false);control(1/60)}',i)
 def focus(label):
  for _ in range(30):
   if ev("document.activeElement.textContent.trim()")==label:return True
   press(13)
  return False
 baseline=ev('JSON.stringify(fixtureProfiles)')
 profile('cart')
 ok(ev('accessCalls.length===0'),'no automatic checks on cabinet display')
 ok(ev("!!document.querySelector('.v06-cabinet-launch [data-document-access-option]')"),'explicit check beside launch controls')
 ev('NightshiftNativePad.axes(7,0,0,0,0);control(1/60)')
 ok(focus('Check this document opens'),'controller focus reaches check')
 ok(ev('accessCalls.length===0'),'controller focus does not call provider')
 press(0)
 ok(page.locator('h2').inner_text()=='Document access check','controller opens dedicated diagnostic panel')
 ok(ev('accessCalls.length')==1 and ev('accessCalls[0].slice(0,2)')==['cart','1'],'exact grant checked after explicit action')
 ok(page.get_by_role('button',name='Retry document check').is_disabled(),'pending prevents another check')
 ok('recorded' in page.locator('section').inner_text() and 'at most one byte' in page.locator('section').inner_text(),'scope and recorded permission distinction')
 before_handlers=ev('handlerCalls');before_profiles=ev('profileCalls')
 first=ev('accessCalls.at(-1)')
 ok(not ev("([rev,req])=>cabinetDocumentAccessResult(req+'wrong',rev,'opened')",[first[1],first[2]]),'wrong request token ignored')
 ok(not ev("req=>cabinetDocumentAccessResult(req,'wrong','opened')",first[2]),'wrong grant revision ignored')
 ok(result() is None,'stale result cannot claim success')
 ok(callback('opened'),'current callback accepted')
 ok(result()=='opened' and 'not a full-file integrity check' in page.locator('[data-document-access-status]').inner_text(),'opened is not boot or integrity claim')
 ok(ev('handlerCalls')==before_handlers and ev('profileCalls')==before_profiles,'callback does not query provider metadata/handlers again')
 ok(page.get_by_role('button',name='Retry document check').is_enabled(),'terminal check allows explicit retry')
 ok(page.get_by_role('button',name='Choose emulator manually').count()==1,'no advertised handler offers manual fallback')
 ok(ev('JSON.stringify(fixtureProfiles)')==baseline and ev('actions.length===0'),'diagnostic never modifies profile or starts app')
 tap('Choose emulator manually')
 ok(page.locator('h2').inner_text()=='Manual emulator' and ev('actions.length===0'),'manual option opens app selection but does not launch')
 tap('Back to cabinet')
 # Direct handler advert exists; explicit check still available, fallback not redundantly offered.
 ev("accessMode='busy'");start('other')
 ok(result()=='busy' and 'No new provider read' in page.locator('[data-document-access-status]').inner_text(),'busy is explicit and non-success')
 ok(page.get_by_role('button',name='Choose emulator manually').count()==0,'advertised handler case no fallback needed here')
 ev("accessMode='checking'");tap('Retry document check')
 second=ev('accessCalls.at(-1)')
 ok(second[:2]==['other','4'] and second[2]!=first[2],'retry binds new request to exact selected grant')
 ok(not callback('opened',first),'older cabinet callback ignored')
 ok(callback('empty',second) and result()=='empty','empty stream distinguished from read success')
 # Provider fixed statuses; no raw error content can surface.
 for mode in ('denied','unavailable','provider_error','timeout','throw','badreply'):
  ev('(mode)=>{accessMode=mode}',mode);tap('Retry document check')
  expected='provider_error' if mode in ('throw','badreply') else mode
  ok(result()==expected,'provider response '+mode)
  ok('private provider detail' not in page.locator('section').inner_text(),'no private error text from '+mode)
 # Lost native callback has UI watchdog; no automatic second provider read.
 installed=datetime(2030,1,1,12,0,tzinfo=timezone.utc)
 page.clock.install(time=installed);page.clock.pause_at(installed+timedelta(seconds=60))
 ev("accessMode='checking'");tap('Retry document check')
 lost=ev('accessCalls.at(-1)');n=ev('accessCalls.length')
 page.clock.fast_forward(12001)
 ok(result()=='timeout' and ev('accessCalls.length')==n,'lost result watchdog does not launch another read')
 ok(not callback('opened',lost) and result()=='timeout','late success after timeout ignored')
 # A current native response is still rejected if the UI cache reflects a changed grant.
 ev("accessMode='checking'");start('cart')
 stale=ev('accessCalls.at(-1)')
 ev("fixtureProfiles.find(x=>x.id==='cart').grantRevision='2';refresh()")
 ok(callback('opened',stale) and result()=='stale','changed selection overrides earlier provider success')
 ok(page.get_by_role('button',name='Retry document check').is_disabled(),'stale grant requires reopening cabinet')
 # Native sees a revoked grant without UI cache refresh.
 start('cart');ok(callback('revoked') and result()=='revoked','native revoked result shown')
 ok(page.get_by_role('button',name='Retry document check').is_disabled(),'relink needed after revocation')
 n=ev('accessCalls.length')
 start('revoked')
 ok(result()=='revoked' and ev('accessCalls.length')==n,'known revoked grant does not invoke provider bridge')
 # Late callback from a closed modal or obsolete panel cannot affect a different cabinet.
 start('other');old=ev('accessCalls.at(-1)');ev('back()')
 ok(not callback('opened',old),'closed panel callback ignored')
 start('cart')
 ok(not callback('opened',old) and result() is None,'obsolete callback cannot complete new panel')
 ok(callback('provider://secret') and result()=='provider_error','unknown callback status sanitized')
 ok('provider://secret' not in page.locator('section').inner_text(),'arbitrary provider data not reflected')
 page.set_viewport_size({'width':360,'height':760})
 ev("document.documentElement.style.setProperty('--native-safe-left','18px');document.documentElement.style.setProperty('--native-safe-right','22px');document.documentElement.style.setProperty('--native-safe-top','30px');document.documentElement.style.setProperty('--native-safe-bottom','36px');updateViewport()")
 rect=page.locator('dialog').bounding_box()
 ok(rect['x']>=18 and rect['x']+rect['width']<=339 and rect['y']>=30 and rect['y']+rect['height']<=725,'portrait safe insets')
 ok(ev("(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1})()"),'portrait no horizontal overflow')
 ok(ev('actions.length===0'),'no game/app/file action called during check')
 ok(not errors,errors);ok(not network,network)
 print('NIGHTSHIFT_DOCUMENT_ACCESS_UI_PASS',checks,'actual Chromium/controller, synthetic provider outcomes, explicit one-shot/retry and stale guards')
 b.close()
