"""Nightshift manual installed-emulator selection through actual WebGL/touch/controller panels."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
checks=0
def ok(value,label):
 global checks
 assert value,label
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=browser.new_page(viewport={'width':740,'height':320},has_touch=True)
 p.set_default_timeout(15000)
 errors=[];network=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""
 window.fixtureProfiles=[
 {id:'snes',title:'Fixture SNES',file:'fixture.sfc',system:'SNES',size:524288,source:'folder',grantRevision:'1',readable:true,emulator:''},
 {id:'gb',title:'Fixture GB',file:'fixture.gb',system:'Game Boy',size:65536,source:'folder',grantRevision:'2',readable:true,emulator:''},
 {id:'gba',title:'Fixture GBA',file:'fixture.gba',system:'Game Boy Advance',size:1048576,source:'folder',grantRevision:'1',readable:true,emulator:''},
 {id:'md',title:'Fixture Mega Drive',file:'fixture.md',system:'Mega Drive / Genesis',size:524288,source:'folder',grantRevision:'1',readable:true,emulator:''},
 {id:'psp',title:'Fixture PSP',file:'fixture.iso',system:'PSP',size:123,source:'folder',grantRevision:'1',readable:true,emulator:''},
 {id:'unknown',title:'Unclassified disc',file:'unknown.iso',system:'Auto / unknown',size:123,source:'folder',grantRevision:'1',readable:true,emulator:''}];
 window.installedApps={
 'com.explusalpha.Snes9xPlus':'SNES installed','com.explusalpha.GbcEmu':'GB installed','com.explusalpha.GbaEmu':'GBA installed','com.explusalpha.MdEmu':'MD installed','com.swordfish.lemuroid':'Lemuroid installed','org.ppsspp.ppsspp':'PPSSPP installed','com.retroarch.aarch64':'RetroArch installed','org.ppsspp.ppssppgold':'PPSSPP Gold','bad.fake.emulator':'Snes9x EX+'};
 window.handlerFixtures={gb:[{package:'file.viewer',label:'Generic document viewer'}]};
 window.actions=[];window.appsBroken=false;
 window.Station={profiles:()=>JSON.stringify(fixtureProfiles),titles:()=>JSON.stringify({}),apps:()=>appsBroken?'invalid':JSON.stringify(installedApps),handlers:id=>JSON.stringify(handlerFixtures[id]||[]),
 launch:pkg=>actions.push(['launch',pkg]),playChecked:(id,rev)=>actions.push(['playChecked',id,rev]),playProfileChecked:(id,rev)=>actions.push(['playProfileChecked',id,rev]),pick:()=>actions.push(['pick']),pickFolder:()=>actions.push(['pickFolder']),forget:id=>actions.push(['forget',id]),updateProfile:(...args)=>{actions.push(['updateProfile',...args]);return true}};
 """)
 p.goto((ROOT/'assets/index.html').resolve().as_uri())
 p.wait_for_function('!!fixedScene&&!!gl')
 def ev(js,arg=None):return p.evaluate(js,arg)
 def enter(id):
  ev("(id)=>game(id,id)",id)
  return p.locator('section')
 def tap(label):
  p.get_by_role('button',name=label,exact=True).tap()
 def choices():
  return ev("[...document.querySelectorAll('[data-manual-emulator-package]')].map(b=>b.dataset.manualEmulatorPackage)")
 def manual(id):
  enter(id);tap('Choose emulator manually')
 def press(i):
  ev("i=>{NightshiftNativePad.button(7,i,true);control(1/60);NightshiftNativePad.button(7,i,false);control(1/60)}",i)
 def focus(label):
  for _ in range(30):
   if ev("document.activeElement.textContent.trim()")==label:return True
   press(13)
  return False
 status=p.locator('[data-manual-emulator-status]')
 base=ev('JSON.stringify(fixtureProfiles)')
 area=enter('snes')
 ok('No installed app advertises this direct file handoff' in area.inner_text(),'no advert is distinct from manual route')
 ok(ev("document.querySelector('.v06-cabinet-launch .v06-launch-actions button:first-child').textContent")== 'Choose emulator manually','manual fallback prominently first when direct route unavailable')
 ok(ev("!!document.querySelector('.v06-cabinet-launch [data-direct-file-status]')"),'direct availability explanation beside launch controls')
 ok(ev('actions.length===0'),'opening cabinet sends nothing')
 ev("NightshiftNativePad.axes(7,0,0,0,0);control(1/60)")
 ok(focus('Choose emulator manually'),'D-pad reaches manual option')
 press(0)
 ok(p.locator('h2').inner_text()=='Manual emulator','controller selects manual panel')
 ok(ev('actions.length===0'),'entering manual panel does not launch')
 ok('fixture.sfc' in p.locator('section').inner_text(),'exact local filename retained for emulator picker')
 ok(choices()==['com.explusalpha.Snes9xPlus','com.swordfish.lemuroid','com.retroarch.aarch64'],'only installed matching suggestions; no fake, paid or wrong system')
 ok(focus('Open Snes9x EX+ · app only'),'D-pad focuses exact launch choice')
 ok(ev('actions.length===0'),'focus does not launch')
 press(0)
 ok(ev('actions')==[['launch','com.explusalpha.Snes9xPlus']],'A requests exactly chosen package and nothing else')
 ok('No game or file was sent' in status.inner_text(),'no boot/dispatch false claim')
 ev("document.querySelector('[data-manual-emulator-package]').click()")
 ok(ev('actions.length')==1,'second click does not issue duplicate launch')
 ok(ev('JSON.stringify(fixtureProfiles)')==base,'manual launch does not edit profile/history')
 tap('Back to cabinet')
 tap('Open with…')
 ok(ev('actions')[-1]==['playChecked','snes','1'],'normal file handoff remains separate')
 # Different system gets its own known installed apps, and generic direct file viewer is not an emulator.
 area=enter('gb')
 ok('1 advertised file handler' in area.inner_text() and 'not proof of a game boot' in area.inner_text(),'advertised viewer described as unconfirmed')
 tap('Choose emulator manually')
 ok(choices()==['com.explusalpha.GbcEmu','com.swordfish.lemuroid','com.retroarch.aarch64'],'GB picks known suggestions despite generic file handler')
 # Removal while panel visible revalidates installed packages.
 ev("delete installedApps['com.explusalpha.GbcEmu']")
 count=ev('actions.length')
 tap('Open GBC.emu · app only')
 ok(ev('actions.length')==count and 'no longer available' in status.inner_text(),'uninstalled or removed app blocked at activation')
 tap('Refresh installed apps')
 ok('com.explusalpha.GbcEmu' not in choices(),'list refreshed from current launcher apps')
 # Document grant changes while menu visible cannot fire previously displayed launch.
 ev("fixtureProfiles.find(x=>x.id==='gb').grantRevision='3'")
 tap('Open Lemuroid · app only')
 ok(ev('actions.length')==count and 'link or platform changed' in status.inner_text(),'stale grant blocked')
 # Retained old DOM callback has no authority after dialog closes.
 manual('gba')
 ok(choices()==['com.explusalpha.GbaEmu','com.swordfish.lemuroid','com.retroarch.aarch64'],'GBA choices')
 ev("window.staleButton=document.querySelector('[data-manual-emulator-package]');back();staleButton.click()")
 ok(ev('actions.length')==count,'closed stale panel cannot launch')
 manual('md')
 ok(choices()==['com.explusalpha.MdEmu','com.swordfish.lemuroid','com.retroarch.aarch64'],'Genesis choices')
 ev("fixtureProfiles.find(x=>x.id==='md').readable=false")
 tap('Open MD.emu · app only')
 ok(ev('actions.length')==count and 'link or platform changed' in status.inner_text(),'revoked live document not launched')
 enter('md')
 ok(p.get_by_role('button',name='Choose emulator manually',exact=True).count()==0,'revoked profile has no manual file-selection suggestion')
 # PSP excludes paid Gold. Unknown ISO is not automatically treated as PSP.
 manual('psp')
 ok(choices()==['org.ppsspp.ppsspp','com.swordfish.lemuroid','com.retroarch.aarch64'],'PSP free suggested packages only')
 manual('unknown')
 ok(choices()==[] and 'No known platform suggestion' in p.locator('section').inner_text(),'unknown ISO does not guess a PSP app')
 # No matching installed emulator and malformed app response are different.
 ev("installedApps={other:'Unrelated app'}")
 manual('snes')
 ok(choices()==[] and 'No suggested emulator package' in p.locator('section').inner_text(),'no matching app has clear manual guidance')
 ev('appsBroken=true')
 tap('Refresh installed apps')
 ok(choices()==[] and 'Installed apps could not be read' in p.locator('section').inner_text(),'invalid app response not interpreted as empty')
 ev("appsBroken=false;installedApps={'com.swordfish.lemuroid':'Lemuroid'}")
 tap('Refresh installed apps')
 ok(choices()==['com.swordfish.lemuroid'],'app list live refresh')
 p.set_viewport_size({'width':360,'height':760})
 ev("document.documentElement.style.setProperty('--native-safe-left','18px');document.documentElement.style.setProperty('--native-safe-right','22px');document.documentElement.style.setProperty('--native-safe-top','30px');document.documentElement.style.setProperty('--native-safe-bottom','36px');updateViewport()")
 d=p.locator('dialog').bounding_box()
 ok(d['x']>=18 and d['x']+d['width']<=360-22+1 and d['y']>=30 and d['y']+d['height']<=760-36+1,'portrait safe insets')
 ok(ev("(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1})()"),'no horizontal overflow')
 tap('Open Lemuroid · app only')
 ok(ev('actions')[-1]==['launch','com.swordfish.lemuroid'],'touch requests installed package only')
 ok(len(ev('actions'))==count+1,'only the explicit selection issues app request')
 ok(not errors,errors)
 ok(not network,network)
 print('NIGHTSHIFT_EMULATOR_FALLBACK_UI_PASS',checks,'actual Chromium panels/controller; synthetic installed-app bridge; no ROM bytes or native device claims')
 browser.close()
