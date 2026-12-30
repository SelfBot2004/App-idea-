"""Original fictional GTA visits; synthetic metadata only, no ISO bytes."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
checks=0
def ok(v,label):
 global checks
 assert v,label
 checks+=1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':780,'height':360},has_touch=True)
 p.set_default_timeout(60000);errors=[];network=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:network.append(r.url) if r.url.startswith(('https:','http:')) else None)
 p.add_init_script("""window.mockProfiles=[];window.actions=[];window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),pick:()=>actions.push('pick'),launch:()=>actions.push('launch'),play:()=>actions.push('play'),previewVerifiedSprite:()=>actions.push('sprite')}""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl')
 def ev(s):return p.evaluate(s)
 def tap(s):p.get_by_role('button',name=s,exact=True).tap()
 ev('travel(9);powerLounge()');tap('GTA visiting guests · optional')
 ok('Matching readable local document not linked.' in p.locator('section').inner_text(),'missing link explicit')
 ok(p.get_by_role('button',name='Meet Huang Lee').count()==0,'no visitor before link')
 ev("""for(const g of curatedCatalog)for(const [i,f] of g.files.entries())mockProfiles.push({id:g.id+'-'+i,title:f.title,file:f.name,size:f.size,system:f.system,source:'folder',grantRevision:'1',readable:true});refresh();gtaGuestMenu()""")
 ok(ev('getPowerRoms().length===8'),'eight primary cabinets unchanged')
 ok(ev("guestAvailableScenes('gta-0').length===0&&guestAvailableScenes('gta-1').length===0"),'optional documents do not silently activate')
 tap('Choose cabinet for Huang Lee')
 ok('Add to power junction' in p.locator('section').inner_text(),'existing explicit feature flow')
 ev('gtaGuestMenu()')
 ok(ev('getPowerRoms().length===8'),'cancel activation changes nothing')
 ev("""const p0=profileFor('gta-0'),p1=profileFor('gta-1');setPowerPreference(p0.id,powerIdentity(p0),true);setPowerPreference(p1.id,powerIdentity(p1),true);gtaGuestMenu()""")
 ok(ev('getPowerRoms().length===10'),'only explicit choices add optional cabinets')
 tap('Meet Huang Lee')
 ok(ev("guestAvailableScenes('gta-0').map(q=>q.id).join(',')==='gta-huang,gta-huang-window'"),'exact Chinatown visitor only')
 p.locator('[data-guest-scene="gta-huang-window"]').tap()
 ok('Fictional PSP visitor; text-only by default' in p.locator('section').inner_text(),'authenticity label')
 tap('Read manually')
 ok(p.locator('#guest-speaker').inner_text()=='Huang Lee','actual first caption')
 ok(p.locator('#guest-portrait canvas').count()==0,'no false artwork')
 ok(p.locator('audio').count()==0,'no automatic or bundled GTA audio')
 tap('Next caption →')
 ok(p.locator('#guest-speaker').inner_text()=='Glint','next actual caption')
 ev("mockProfiles.find(p=>p.id==='gta-0').grantRevision='2'")
 tap('Next caption →')
 ok(p.locator('section h2').inner_text()=='Guest meeting unavailable','relink invalidates running visit')
 ev('gtaGuestMenu()');tap('Meet Victor Vance')
 ok(ev("guestAvailableScenes('gta-1').map(q=>q.id).join(',')==='gta-vic,gta-vic-workbench'"),'exact Victor visit only')
 p.locator('[data-guest-scene="gta-vic-workbench"]').tap();tap('Read manually')
 ok(p.locator('#guest-speaker').inner_text()=='Victor Vance','actual Victor caption')
 ev("mockProfiles.find(p=>p.id==='gta-1').readable=false")
 tap('Next caption →')
 ok(p.locator('section h2').inner_text()=='Guest meeting unavailable','revoked grant cancels')
 ev("mockProfiles.find(p=>p.id==='gta-1').readable=true;mockProfiles.find(p=>p.id==='gta-1').size=null;refresh();gtaGuestMenu()")
 ok(p.get_by_role('button',name='Meet Victor Vance').count()==0,'unknown size cannot admit')
 ok(ev("guestAvailableScenes('gta-1').length===0"),'unknown size direct API denied')
 ok(ev('actions.length===0'),'zero native external/file/ROM actions')
 ok(not errors,errors);ok(not network,network)
 print('NIGHTSHIFT_GTA_GUEST_UI_PASS',checks)
 b.close()
