"""Real WebView-like Chromium entry point + mocked native document/launch bridge.
No emulator run, Android grants or physical device claimed.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(v,msg):
 global checks
 checks+=1
 assert v,msg
def tap(page,name):
 page.get_by_role('button',name=name,exact=True).tap()
def content(page):
 return page.locator('dialog section').inner_text()
def ev(page,js,arg=None):
 return page.evaluate(js,arg) if arg is not None else page.evaluate(js)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(30000);page.set_default_navigation_timeout(90000)
 errors=[];network=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 page.add_init_script("""window.mockProfiles=[
 {id:'a',title:'Demo Garden Race',file:'a.nes',system:'NES',source:'document',readable:true,size:12345,grantRevision:'1',history:[]},
 {id:'b',title:'Demo Garden Race',file:'b.nes',system:'NES',source:'document',readable:true,size:23456,grantRevision:'1',history:[{at:1700000001000,state:'failed',message:'bad data'},{at:1700000000000,state:'chooser',message:'Game allegedly played'}]}];
 window.actions=[]; window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),
 handlers:()=>JSON.stringify([]),playChecked:(id,rev)=>{actions.push([id,rev]);mockProfiles.find(p=>p.id===id).history.unshift({at:Date.now(),state:'sent',message:'Unconfirmed'});},
 play:id=>{throw Error('checked launch expected')},pick:()=>{},pickFolder:()=>{},updateProfile:()=>true,forget:id=>mockProfiles=mockProfiles.filter(p=>p.id!==id)};""")
 page.goto((ROOT/'assets/index.html').as_uri());page.wait_for_function('!!fixedScene && !!gl',timeout=60000)
 # Site's real Games button exposes the blank passport before a cabinet opens.
 tap(page,'Games');tap(page,'Arcade passport')
 ok('Your passport is blank' in content(page),'honest empty notebook')
 ok('not a game trophy or achievement' in content(page),'stamp definition explicit')
 tap(page,'Launch requests')
 ok('2 retained requests · 1 failed' in content(page),'existing native retained records displayed')
 ok('Launch request failed' in content(page),'failure distinguished')
 ok('selection unconfirmed' in content(page),'chooser explicitly unconfirmed')
 ok('Game allegedly played' not in content(page),'no trust in misleading native message')
 ok('No game' in content(page) or 'does not confirm emulator execution' in content(page),'disclaimer')
 tap(page,'Game vault')
 tap(page,'Demo Garden Race')
 tap(page,'Open with…')
 ok(ev(page,'actions')==[['a','1']],'actual launch request exactly checked revision')
 # No personal stamp or game success is awarded by dispatch.
 page.evaluate('cabinetRefreshStatus()')
 tap(page,'Arcade passport')
 ok('0\nPERSONAL STAMP' in content(page),'launch does not add stamp')
 ok('1\nLAUNCH REQUEST' in content(page),'retained launch request appears')
 page.get_by_text('Retained Android launch requests',exact=True).tap()
 ok('game start unconfirmed' in content(page),'sent is unconfirmed')
 tap(page,'Add personal entry')
 tap(page,'Save private entry')
 ok('Add a rating or a few words first' in content(page),'blank note rejected')
 page.get_by_label('Personal rating (optional)').select_option('4')
 page.get_by_label('Personal note (optional)').fill('A calm little club. <b>My words</b>')
 ok('/ 400' in content(page),'bounded input count')
 tap(page,'Save private entry')
 ok('1\nPERSONAL STAMP' in content(page),'one user-authored stamp')
 ok('4 / 5 personal rating' in content(page),'rating visible')
 ok('<b>My words</b>' in content(page),'markup safely literal')
 ok(page.locator('.passport-note-text b').count()==0,'text not HTML')
 tap(page,'Add personal entry')
 page.get_by_label('Personal note (optional)').fill('Next visit idea: retry a level.')
 tap(page,'Save private entry')
 ok('2\nENTRIES' in content(page) and '1\nPERSONAL STAMP' in content(page),'second note no extra stamp')
 page.get_by_role('button',name='Edit entry',exact=True).first.tap()
 page.get_by_label('Personal rating (optional)').select_option('5')
 page.get_by_label('Personal note (optional)').fill('Edited note.')
 tap(page,'Save private entry')
 ok('5 / 5 personal rating' in content(page) and 'Edited note.' in content(page),'entry edited in place')
 page.get_by_role('button',name='Remove entry…',exact=True).first.tap()
 tap(page,'Keep entry')
 ok('2\nENTRIES' in content(page),'cancel removal keeps entries')
 # Local notebook survives reload. No automatic duration or score.
 page.reload();page.wait_for_function('!!fixedScene && !!gl',timeout=60000)
 tap(page,'Games');tap(page,'Arcade passport')
 ok('2\nPRIVATE ENTRIES' in content(page),'persistence across actual reload')
 ok('1\nPERSONAL STAMP' in content(page),'passport stamps survive reload')
 ok('5 / 5 personal rating' in content(page),'edited rating survives')
 page.evaluate("mockProfiles[0].title='Renamed demo';refresh()")
 tap(page,'Cabinet passport') if page.get_by_role('button',name='Cabinet passport',exact=True).count()==1 else page.get_by_role('button',name='Cabinet passport',exact=True).first.tap()
 ok('Renamed demo' in content(page) and '2\nENTRIES' in content(page),'display renaming retains correct version notes')
 # A changed grant invalidates an open new-entry form, not a previous archive.
 tap(page,'Add personal entry')
 page.get_by_label('Personal note (optional)').fill('Do not attach to the wrong document.')
 page.evaluate("mockProfiles[0].grantRevision='2'")
 tap(page,'Save private entry')
 ok('Cabinet link changed' in content(page),'stale grant rejected')
 tap(page,'Cancel')
 ok('0\nENTRIES' in content(page),'replacement does not inherit old notes')
 tap(page,'All passport entries')
 ok('ARCHIVED LINK VERSION' in content(page),'previous entries preserved as archived')
 ok('2\nPRIVATE ENTRIES' in content(page),'stale save did not add entry')
 # Archived note can be explicitly removed without unlinking anything.
 page.get_by_role('button',name='Remove entry…',exact=True).first.tap()
 tap(page,'Remove this entry')
 ok('1\nPRIVATE ENTRY' in content(page),'explicit deletion only own note')
 ok(ev(page,'mockProfiles.length')==2,'no source document modification')
 # Keep-sake links integrate into Night book and shelf.
 page.locator('dialog[open]').get_by_role('button',name='Night book',exact=True).tap()
 ok('1 personal passport stamp' in content(page),'Night book passport summary')
 tap(page,'Arcade passport')
 page.evaluate('collectionShelf()')
 ok('1 personal passport stamp' in content(page),'Collection shelf summary')
 tap(page,'Arcade passport')
 # Android history remains visible, separate from note removal.
 tap(page,'Launch requests')
 ok('2 retained requests · 1 failed' in content(page),'native records distinct from local entries on mock reload')
 # Pagination with 12 native retained rows per cabinet, 8 rows rendered at once.
 page.evaluate("""mockProfiles.forEach(p=>{p.history=Array.from({length:12},(_,i)=>({at:1700000000000+i,state:i%2?'sent':'chooser'}))});refresh()""")
 tap(page,'Personal notebook');tap(page,'Launch requests')
 ok('24 retained requests' in content(page),'aggregate retained count')
 ok(page.locator('.passport-card').count()==8,'bounded first page')
 tap(page,'Next page');ok('Page 2 / 3' in content(page),'next page')
 tap(page,'Next page');ok(page.get_by_role('button',name='Next page',exact=True).is_disabled(),'last page bounded')
 tap(page,'Personal notebook')
 page.set_viewport_size({'width':360,'height':800});page.wait_for_timeout(150)
 ok(ev(page,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'portrait no horizontal overflow')
 page.screenshot(path=str(ROOT/'passport-portrait.png'))
 page.set_viewport_size({'width':920,'height':414});page.wait_for_timeout(150)
 ok(ev(page,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'landscape no horizontal overflow')
 page.screenshot(path=str(ROOT/'passport-landscape.png'))
 # Corruption is not silently discarded; recovery action explicit.
 page.evaluate("localStorage.setItem(ArcadePassport.KEY,'not valid JSON')")
 tap(page,'Launch requests');tap(page,'Personal notebook')
 ok('Unable to read the local notebook' in content(page),'corrupt state visible')
 tap(page,'Erase notebook…');tap(page,'Keep notebook')
 ok(ev(page,"localStorage.getItem(ArcadePassport.KEY)")== 'not valid JSON','keep recovery does not wipe')
 tap(page,'Erase notebook…');tap(page,'Erase all notebook entries')
 ok('Your passport is blank' in content(page),'confirmed recovery resets notebook')
 ok(ev(page,"localStorage.getItem(ArcadePassport.KEY)") is None,'only passport key removed')
 ok(ev(page,'mockProfiles.length')==2,'recovery does not remove cabinet links')
 ok(not errors,str(errors));ok(not network,str(network))
 print('NIGHTSHIFT_PASSPORT_UI_PASS',checks,'browser assertions; real entry point with mock Native handoffs, touch, responsive layouts, zero network')
 browser.close()
