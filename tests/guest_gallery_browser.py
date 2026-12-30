"""Actual gallery DOM + IndexedDB, current exact revisions and local synthetic pixel fixtures only."""
from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('NIGHTSHIFT_GALLERY_PROOF','/tmp/nightshift-gallery-proof'));OUT.mkdir(parents=True,exist_ok=True)
checks=0
def ok(v,label):
 global checks
 assert v,label
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True);p.set_default_timeout(20000);p.set_default_navigation_timeout(30000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 p.add_init_script('''window.fixtures=[];window.calls=[];window.Station={
 profiles:()=>JSON.stringify(fixtures),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),
 updateProfile:()=>true,playChecked:(id,rev)=>calls.push(['play',id,rev]),relink:id=>calls.push(['relink',id]),forget:id=>calls.push(['forget',id]),
 previewVerifiedSprite:id=>JSON.stringify(window.galleryFixture(id))}''')
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl&&!!db')
 def ev(s,a=None):return p.evaluate(s,a)
 def b(name):return p.get_by_role('button',name=name,exact=True)
 def click(name):b(name).tap()
 def press(i,on):ev('([i,b])=>{NightshiftNativePad.button(7,i,b);control(1/60)}',[i,on])
 def tap(i):press(i,True);press(i,False)
 def focus(name):
  for _ in range(45):
   if ev('n=>document.activeElement?.getAttribute("aria-label")===n||document.activeElement?.textContent.trim()===n',name):return True
   tap(13)
  return False
 def set_size(w,h):
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(120)
  ev("()=>{for(const[k,v] of Object.entries({top:17,right:22,bottom:34,left:40}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport();NightshiftNativePad.axes(7,0,0,0,0)}")
 def layout(label):
  v=ev('''()=>{const r=dlg.getBoundingClientRect();return {inside:r.left>=40&&r.right<=innerWidth-22+1&&r.top>=17&&r.bottom<=innerHeight-34+1,overflow:dlg.scrollWidth>dlg.clientWidth+1,targets:[...body.querySelectorAll('button')].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=43.9)}}''')
  ok(v['inside'] and not v['overflow'] and v['targets'],(label,v))
 def card(id):return p.locator('[data-gallery-id="'+id+'"]')
 def go_gallery(view='all'):
  ev('v=>guestGallery(v)',view)
  p.locator('.guest-gallery-tabs').wait_for()
 def stored(id,speaker):
  return ev('''([id,speaker])=>new Promise(resolve=>{const r=db.transaction('clips').objectStore('clips').get(guestSpriteKey(id,speaker));r.onsuccess=()=>resolve(r.result||null)})''',[id,speaker])
 # Actual Flat 07 entry and empty gallery, no fallback art.
 ev('travel(6);collectionShelf()')
 click('Open Guest Gallery')
 p.get_by_text('Nothing displayed yet').wait_for()
 ok(p.locator('canvas.guest-gallery-pixels').count()==0,'empty gallery no substitute pixels')
 click('Collection shelf')
 ok('No local guest portrait selected' in p.locator('[data-guest-gallery-shelf]').inner_text(),'empty shelf')
 ev('journal()');ok(b('Guest Gallery').count()==1,'Flat 07 journal entry')
 # Known exact linked revisions, but mock sprite data consists only of generated synthetic indices.
 ev('''()=>{const m=curatedCatalog.find(g=>g.id==='mario').files.find(f=>f.title==='Super Mario Land'),y=curatedCatalog.find(g=>g.id==='pokemon').files[0],s=curatedCatalog.find(g=>g.id==='sonic').files.find(f=>f.title==='Sonic the Hedgehog');
  for(const [id,f] of [['mario-a',m],['mario-parked',m],['mario-revoked',m],['yellow',y],['sonic',s]])fixtures.push({id,file:f.name,title:f.title,system:f.system,size:f.size,readable:true,source:'folder',grantRevision:'1'});
  window.galleryFixture=(id,offset=0)=>{const q=fixtures.find(p=>p.id===id),md=id==='sonic',n=md?1280:256;return {width:md?32:16,height:md?40:16,label:md?'Sonic · Sonic the Hedgehog':id==='yellow'?'Pikachu · Pokémon Yellow':'Mario · Super Mario Land (World) (Rev 1)',palette:md?'MD-RGB3':id==='yellow'?'DMG-D0':'DMG-E4',pixels:btoa(Array.from({length:n},(_,i)=>String.fromCharCode((i+offset)%(md?16:4))).join('')),rgb:md?btoa(Array.from({length:48},(_,i)=>String.fromCharCode(i)).join('')):undefined,grantRevision:q.grantRevision}}
  refresh();game('mario-a','Mario')}''')
 click('Verified local game sprite');click('Verify and preview local sprite');click('Use Mario in guest meetings')
 p.get_by_text('Mario portrait saved for this linked ROM revision.').wait_for()
 ok(bool(stored('mario-a','Mario')),'explicit actual save assignment')
 # Other links assigned through the same production save function with synthetic fixture values.
 results=ev('''()=>Promise.all(['mario-parked','mario-revoked','yellow','sonic'].map(id=>new Promise(resolve=>saveGuestSprite(profileFor(id),galleryFixture(id),ok=>resolve(ok)))))''')
 ok(all(results),'all additional fixture assignments accepted by production verifier')
 ev('''()=>new Promise(resolve=>{const tx=db.transaction('clips','readwrite'),s=tx.objectStore('clips');s.put(new Blob(['synthetic unrelated clip']),'chairs-0');s.put({v:999},'guest-portrait-v1:bad:format');tx.oncomplete=resolve})''')
 # Source states are intentionally changed in the test's native mock.
 ev("fixtures.find(q=>q.id==='mario-revoked').readable=false;fixtures.find(q=>q.id==='yellow').grantRevision='2';fixtures=fixtures.filter(q=>q.id!=='sonic');refresh()")
 base=ev('JSON.stringify(fixtures)')
 go_gallery()
 ok(p.locator('.guest-gallery-card').count()==5,'five recognized saved assignments')
 ok('unrecognized record(s) left untouched' in p.locator('.guest-gallery-status').inner_text(),'invalid prefix record held')
 ok(ev("['active','parked','revoked','changed','missing'].map(s=>body.querySelectorAll('[data-gallery-status='+s+']').length)")==[1,1,1,1,1],'all five source states distinct')
 ok(p.locator('canvas.guest-gallery-pixels').count()==2,'only readable matching revisions render, parked labeled')
 ok(card('mario-parked').locator('canvas').count()==1 and 'parked' in card('mario-parked').inner_text(),'parked art viewable only as collection')
 for id in ['mario-revoked','yellow','sonic']:ok(card(id).locator('canvas').count()==0,'invalid source pixels hidden '+id)
 ok(card('mario-a').locator('canvas').evaluate("(c)=>Array.from(c.getContext('2d').getImageData(0,0,4,1).data)")==[0,0,0,0,153,153,153,255,85,85,85,255,0,0,0,255],'exact original synthetic source pixels')
 ev("delete fixtures.find(q=>q.id==='mario-a').readable;cabinetRefreshStatus()")
 p.locator('.guest-gallery-tabs').wait_for()
 ok(card('mario-a').locator('canvas').count()==0 and 'access not confirmed' in card('mario-a').inner_text(),'unknown native readability fails closed')
 ev('q=>{fixtures=q;cabinetRefreshStatus()}',json.loads(base))
 p.locator('.guest-gallery-tabs').wait_for()
 click('Unavailable');ok(p.locator('.guest-gallery-card').count()==3 and p.locator('canvas.guest-gallery-pixels').count()==0,'unavailable filter')
 click('Ready to view');ok(p.locator('.guest-gallery-card').count()==2,'ready filter')
 card('mario-parked').get_by_role('button',name='Preview portrait').tap()
 p.locator('.guest-gallery-detail canvas').wait_for()
 click('Display on collection shelf')
 p.locator('[data-guest-gallery-shelf] canvas').wait_for()
 ok('parked' in p.locator('[data-guest-gallery-shelf]').inner_text(),'parked portrait shelf display explicitly selected')
 ok(ev("Object.keys(JSON.parse(localStorage.getItem(GUEST_GALLERY_DISPLAY))).sort()")==['file','id','key','revision','speaker'],'shelf stores reference only, no pixels')
 p.reload();p.wait_for_function('!!fixedScene&&!!gl&&!!db')
 # Preserve the test's native fixture set across reload (the app does not own it).
 ev('q=>{fixtures=q;refresh();travel(6);collectionShelf()}',json.loads(base))
 p.locator('[data-guest-gallery-shelf] canvas').wait_for()
 ok('parked' in p.locator('[data-guest-gallery-shelf]').inner_text(),'shelf reference persisted across reload')
 ev("fixtures.find(q=>q.id==='mario-parked').grantRevision='2';cabinetRefreshStatus()")
 p.get_by_text('no pixels displayed.',exact=False).wait_for()
 ok(p.locator('[data-guest-gallery-shelf] canvas').count()==0,'native resume revalidates and hides stale shelf pixels')
 ev("fixtures.find(q=>q.id==='mario-parked').grantRevision='1';cabinetRefreshStatus()")
 p.locator('[data-guest-gallery-shelf] canvas').wait_for()
 ok(p.locator('[data-guest-gallery-shelf] canvas').count()==1,'same source revision restores display')
 click('Clear portrait display');ok(ev('localStorage.getItem(GUEST_GALLERY_DISPLAY)') is None,'clears selection only')
 ok(bool(stored('mario-parked','Mario')),'clearing display keeps assignment')
 # Responsive, controller/reflow and source-aware gallery views.
 for w,h in [(740,320),(360,760)]:
  set_size(w,h);go_gallery();layout('gallery '+str(w))
  p.screenshot(path=str(OUT/f'gallery-{w}x{h}.png'))
  p.locator('.guest-gallery-card').first.scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'gallery-cards-{w}x{h}.png'))
  ok(focus('Ready to view'),'D-pad reaches ready filter');tap(0)
  ok(p.locator('.guest-gallery-card').count()==2,'D-pad filters actual records')
  ok(focus('Preview portrait'),'D-pad reaches portrait preview');tap(0)
  p.locator('.guest-gallery-detail canvas').wait_for()
  layout('detail '+str(w));p.screenshot(path=str(OUT/f'portrait-{w}x{h}.png'))
  ok(focus('Display on collection shelf'),'D-pad reaches exact display choice')
  p.keyboard.press('Enter');p.locator('[data-guest-gallery-shelf] canvas').wait_for()
  ok(p.locator('[data-guest-gallery-shelf] canvas').count()==1,'keyboard displays exact verified portrait')
  click('Clear portrait display');click('Open Guest Gallery');p.locator('.guest-gallery-tabs').wait_for()
 # Hide pixels on background visibility event then revalidate before repaint.
 ev("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
 ok(p.locator('canvas.guest-gallery-pixels').count()==0,'hidden view removes rendered pixels')
 ev("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
 p.locator('.guest-gallery-tabs').wait_for();ok(p.locator('canvas.guest-gallery-pixels').count()==2,'foreground revalidates exact sources')
 # Keep confirmation does not delete, then a concurrent changed assignment is fail-closed.
 ev('window.galleryInvalidated=[];window.guestWorldInvalidate=id=>galleryInvalidated.push(id)')
 go_gallery();card('mario-a').get_by_role('button',name='Preview portrait').tap();click('Remove saved assignment')
 click('Keep assignment');p.locator('.guest-gallery-detail canvas').wait_for()
 ok(bool(stored('mario-a','Mario')),'keep assignment retains record')
 click('Remove saved assignment')
 ev('''()=>new Promise(resolve=>{const tx=db.transaction('clips','readwrite'),s=tx.objectStore('clips'),key=guestSpriteKey('mario-a','Mario'),q=s.get(key);q.onsuccess=()=>{let r=q.result;r.pixels=btoa(Array.from({length:256},(_,i)=>String.fromCharCode((i+1)%4)).join(''));s.put(r,key)};tx.oncomplete=resolve})''')
 click('Remove this assignment');p.get_by_text('Assignment changed or is no longer present. Nothing was removed.').wait_for()
 ok(bool(stored('mario-a','Mario')),'stale confirmation cannot delete replacement')
 ok(ev('!galleryInvalidated.includes("mario-a")'),'stale removal does not invalidate world overlay')
 go_gallery();card('mario-a').get_by_role('button',name='Preview portrait').tap();click('Remove saved assignment');click('Remove this assignment')
 p.get_by_text('Local guest portrait assignment removed.',exact=False).wait_for();ok(stored('mario-a','Mario') is None,'explicit exact removal only')
 ok(ev('galleryInvalidated.includes("mario-a")'),'successful deletion invalidates matching world portrait')
 go_gallery();card('sonic').get_by_role('button',name='Review assignment').tap();ok(p.locator('.guest-gallery-detail canvas').count()==0,'orphan detail does not display art');click('Remove saved assignment');click('Remove this assignment')
 p.get_by_text('Local guest portrait assignment removed.',exact=False).wait_for();ok(stored('sonic','Sonic') is None,'orphan record explicitly removable')
 ok(stored('mario-parked','Mario') is not None and stored('yellow','Pikachu') is not None and stored('mario-revoked','Mario') is not None,'unrelated guest assignments untouched')
 ok(ev('''()=>new Promise(resolve=>{const s=db.transaction('clips').objectStore('clips'),a=s.get('chairs-0'),b=s.get('guest-portrait-v1:bad:format');let kept=0;a.onsuccess=()=>{if(a.result instanceof Blob)kept++;if(kept===2)resolve(true)};b.onsuccess=()=>{if(b.result?.v===999)kept++;if(kept===2)resolve(true)}})'''),'unrelated audio and unrecognized future record untouched')
 ok(ev('JSON.stringify(fixtures)')==base,'all linked file records untouched')
 ok(ev('calls.length===0'),'no native write, unlink, launch or external requests')
 ok(not errors,errors);ok(not net,net)
 browser.close();print('NIGHTSHIFT_GUEST_GALLERY_UI_PASS',checks,'checks · actual IDB, exact revision and pixels, shelf persistence, hidden invalid sources, confirmed race-safe removal, controller/touch/keyboard')
