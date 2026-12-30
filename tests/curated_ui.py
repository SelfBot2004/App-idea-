from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(value,label):
 global checks
 checks+=1
 assert value,label
def click(name):
 p.get_by_role('button',name=name,exact=True).first.click()
def e(js,arg=None):
 return p.evaluate(js,arg) if arg is not None else p.evaluate(js)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(30000);p.set_default_navigation_timeout(90000)
 errors=[];net=[]
 p.on('pageerror',lambda x:errors.append(str(x)))
 p.on('request',lambda x:net.append(x.url) if x.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script('''window.mockProfiles=[]; window.actions=[]; window.Station={
 profiles:()=>JSON.stringify(mockProfiles),pick:()=>actions.push('pick'),pickFolder:()=>actions.push('folder'),play:id=>actions.push(['play',id]),forget:id=>actions.push(['forget',id]),handlers:()=>JSON.stringify([]),apps:()=>JSON.stringify({}),titles:()=>JSON.stringify({}),updateProfile:()=>true,relink:id=>actions.push(['relink',id])};''')
 p.goto((ROOT/'assets/index.html').resolve().as_uri());p.wait_for_function('!!fixedScene && !!gl',timeout=60000)
 # exact catalog metadata only, 978 synthetic profiles with real names for curated matches.
 def fixture():
  e('''()=>{mockProfiles=[];for(const g of curatedCatalog)for(const [rank,f] of g.files.entries())mockProfiles.push({id:g.id+'-'+rank,title:f.name,file:f.name,size:f.size,grantRevision:'1',source:'folder',readable:true,system:f.system});const sample=mockProfiles[0];mockProfiles.push({...sample,id:'mario-duplicate'});mockProfiles.push({...sample,id:'mario-invalid',size:7});mockProfiles.push({...sample,id:'mario-unknown',size:null});mockProfiles.push({id:'manual',file:'Other game.nes',title:'Manual game',source:'document',size:123,grantRevision:'1',readable:true,system:'NES'});for(let i=mockProfiles.length;i<978;i++)mockProfiles.push({id:'bulk-'+i,title:'Bulk '+String(i).padStart(4,'0'),file:'bulk'+i+'.nes',size:16384,grantRevision:'1',source:'folder',system:'NES',readable:true});refresh()}''')
 fixture()
 expected=['mario-0','sonic-0','pokemon-0','pacman-0','zelda-0','streetfighter-0','donkeykong-0','kirby-0','manual']
 ok(e('roms.length')==978,'all 978 linked profiles preserved')
 ok(e('getPowerRoms().map(r=>r[0])')==expected,'fixed curated primary order plus manual')
 ok(e('points.filter(p=>p.romId).map(p=>p.romId)')==expected[:8],'exact real socket IDs')
 ok(e('getPowerRoms()===getPowerRoms()'),'cached active list')
 ok(e("getPowerRoms()[0][1]")== 'Super Mario World','clean default display title')
 ok(not e("powerActive('mario-2')||powerActive('sonic-1')||powerActive('pokemon-2')||powerActive('mariokart-0')"),'new optional alternates and racing title remain parked')
 e("mockProfiles.find(q=>q.id==='sonic-0').readable=false;refresh()")
 ok(e("getPowerRoms()[1]")==['sonic-1','Sonic the Hedgehog'],'original Sonic is the readable fallback')
 ok(e("points.filter(p=>p.romId).map(p=>p.romId)")[1]=='sonic-1','fallback uses actual socket ID')
 e("mockProfiles.find(q=>q.id==='sonic-1').size=null;refresh()")
 ok(not e("powerActive('sonic-0')||powerActive('sonic-1')"),'unknown-size fallback does not enter curated sockets')
 e("mockProfiles.find(q=>q.id==='sonic-1').size=524288;mockProfiles.find(q=>q.id==='sonic-0').readable=true;refresh()")
 ok(e("points.filter(p=>p.romId).map(p=>p.romId)")==expected[:8],'restored primary keeps existing eight sockets')
 e("game('mariokart-0','Super Mario Kart')")
 click('Add to power junction')
 ok(e("powerActive('mariokart-0')"),'optional racing game explicitly pinnable')
 click('Remove from power junction')
 ok(not e("powerActive('mariokart-0')") and e('roms.length')==978,'unpin leaves racing game linked')
 e("back()")
 ok(e("powerPage=1;layout();bake();choose();points.filter(p=>p.romId).map(p=>p.romId)")==['manual'],'second bank manual only')
 e("library()")
 ok(p.get_by_role('button',name='Featured arcade').get_attribute('aria-pressed')=='true','large curated folder defaults to featured')
 ok(p.locator('.cabinet-library-row').count()==9,'featured only 9 rows')
 click('Full library')
 ok(p.locator('.cabinet-library-row').count()==48,'bounded 48 rows')
 search=p.get_by_role('textbox',name='Search linked games');search.fill('Chinatown Wars')
 ok(p.locator('.cabinet-library-row').count()==1,'optional game available in full library')
 click('Add / locate socket')
 ok(e("cabinetMode==='feature' && !powerActive('gta-0')"),'inactive locate explicit offer')
 ok(e('actions.length')==0,'no native launch or unlink')
 click('Add to power junction')
 p.wait_for_function("!target && !paths.length && cabinetId==='gta-0'",timeout=22000)
 ok(e("powerActive('gta-0') && powerPage===1"),'opt-in actual walk to socket')
 ok(e("actions.length===0"),'locate opens panel but no launch')
 click('Remove from power junction')
 ok(e("!powerActive('gta-0') && roms.length===978"),'unpin preserves full vault')
 ok(e("actions.length===0"),'unpin makes no native request')
 click('Add to power junction')
 ok(e("powerActive('gta-0')"),'explicit pin')
 # Preserve persisted override and updated profile state through reload.
 p.reload();p.wait_for_function('!!fixedScene && !!gl',timeout=60000);fixture()
 ok(e("powerActive('gta-0')"),'opt-in survives reload')
 e("game('mario-0','Mario')")
 click('Remove from power junction')
 ok(not e("powerActive('mario-0')"),'curated primary explicitly hidden')
 ok(not e("powerActive('mario-1')"),'alternate does not silently substitute explicitly hidden primary')
 ok(not e("powerActive('mario-duplicate')"),'duplicate remains hidden')
 # Revoked grants removed but preference remains dormant until same grant returns.
 e("mockProfiles.find(q=>q.id==='gta-0').readable=false;refresh()")
 ok(not e("powerActive('gta-0')"),'revoked grant hidden')
 e("mockProfiles.find(q=>q.id==='gta-0').readable=true;refresh()")
 ok(e("powerActive('gta-0')"),'same grant restores saved preference')
 e("mockProfiles.find(q=>q.id==='gta-0').grantRevision='2';refresh()")
 ok(not e("powerActive('gta-0')"),'same file relink invalidates prior override')
 # stale action won't pin replacement under existing ID.
 e("offerPowerCabinet('gta-0');mockProfiles.find(q=>q.id==='gta-0').grantRevision='3'")
 click('Add to power junction')
 ok(not e("powerActive('gta-0')"),'stale visible action rejected')
 ok('Document link changed' in p.locator('[data-cabinet-status]').text_content(),'clear stale status')
 # cable content revision changes before completion.
 e("back();enterPowerSocket('sonic-0','Sonic');mockProfiles.find(q=>q.id==='sonic-0').grantRevision='2'")
 click('Skip to cabinet')
 ok(e("cabinetMode==='vault'"),'stale cable route does not open replacement cabinet')
 ok('changed during travel' in p.locator('[data-cabinet-status]').text_content(),'stale cable status')
 # unknown size and mismatch not featured even when metadata catalog filename matches.
 ok(not e("powerActive('mario-invalid') || powerActive('mario-unknown')"),'incorrect or missing size fails auto curation')
 # old title edit updates label and preserves grant-based preference.
 e("mockProfiles.find(q=>q.id==='manual').title='User title';refresh()")
 ok(e("getPowerRoms().some(r=>r[0]==='manual'&&r[1]==='User title')"),'manual title preserved')
 # all data remains visible in full library; portrait safe.
 e("library('all')")
 p.set_viewport_size({'width':360,'height':800});p.wait_for_timeout(150)
 search=p.get_by_role('textbox',name='Search linked games');search.fill('Bulk 0977')
 ok(p.locator('.cabinet-library-row').count()==1,'full library last title discoverable')
 ok(e("(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'portrait dialog no horizontal overflow')
 # Full library legacy route remains exact.
 click('Locate 978') if p.get_by_role('button',name='Locate 978',exact=True).count() else None
 ok(e("roms.length===978"),'no full library mutation')
 ok(not errors,str(errors))
 ok(not net,str(net))
 p.screenshot(path='/tmp/nightshift-curated-full.png')
 print('NIGHTSHIFT_CURATED_UI_PASS',checks,'checks, 978 mocked local links; no ROM bytes or native device claims')
 browser.close()
