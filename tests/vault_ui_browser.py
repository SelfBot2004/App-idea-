"""Actual 978-link browser vault, responsive filters, exact IDs and no mutation."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('NIGHTSHIFT_VAULT_PROOF','/tmp/nightshift-v07-vault-proof'));OUT.mkdir(parents=True,exist_ok=True)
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
 p.add_init_script('''window.mockProfiles=[];window.actions=[];window.Station={
 profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),
 pick:()=>actions.push(['pick']),pickFolder:()=>actions.push(['folder']),updateProfile:()=>true,
 playChecked:(id,revision)=>actions.push(['play',id,revision]),relink:id=>actions.push(['relink',id]),forget:id=>actions.push(['forget',id])}''')
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl')
 def ev(s,a=None):return p.evaluate(s,a)
 def b(name):return p.get_by_role('button',name=name,exact=True)
 def tab(name):b(name).tap()
 def press(i,on):ev('([i,b])=>{NightshiftNativePad.button(7,i,b);control(1/60)}',[i,on])
 def tap(i):press(i,True);press(i,False)
 def focus(name):
  for _ in range(55):
   if ev('n=>document.activeElement?.getAttribute("aria-label")===n||document.activeElement?.textContent.trim()===n',name):return True
   tap(13)
  return False
 def set_insets(w,h):
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(120)
  ev("()=>{for(const[k,v] of Object.entries({top:17,right:22,bottom:34,left:40}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport();NightshiftNativePad.axes(7,0,0,0,0)}")
 def layout(label):
  v=ev('''()=>{const r=dlg.getBoundingClientRect();return {inside:r.left>=40&&r.right<=innerWidth-22+1&&r.top>=17&&r.bottom<=innerHeight-34+1,overflow:dlg.scrollWidth>dlg.clientWidth+1,targets:[...body.querySelectorAll('button,input,summary,select')].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=43.9)}}''')
  ok(v['inside'] and not v['overflow'] and v['targets'],(label,v))
 def result_ids():return ev("Array.from(body.querySelectorAll('[data-vault-id]')).map(e=>e.dataset.vaultId)")
 def view(name):tab(name)
 # Empty honest view and real picker delegation.
 ev('library()');ok('No games linked yet' in p.locator('section').inner_text(),'empty state')
 tab('＋ Link ROM');tab('＋ Link ROM folder');ok(ev('actions')==[['pick'],['folder']],'exact two native picker requests')
 ev('actions=[]')
 # Every catalog variant, distinct exact duplicates and missing links, then fill to 978.
 ev('''()=>{for(const g of curatedCatalog)for(const [rank,f] of g.files.entries())mockProfiles.push({id:g.id+'-'+rank,title:f.name,file:f.name,size:f.size,grantRevision:'1',source:'folder',readable:true,system:f.system});let q=mockProfiles.find(x=>x.id==='mario-0');mockProfiles.push({...q,id:'mario-zdup'});mockProfiles.push({...q,id:'mario-badsize',size:1});mockProfiles.push({...q,id:'revoked-duplicate',size:null,readable:false});for(let i=mockProfiles.length;i<978;i++)mockProfiles.push({id:'bulk-'+i,title:'Bulk '+String(i).padStart(4,'0'),file:'bulk'+i+'.nes',size:16384,grantRevision:'1',source:'folder',readable:i!==777,system:i%3===0?'Game Boy Advance':'NES',header:i===333?{family:'Game Boy Advance',format:'Synthetic cartridge header',title:'Special internal title'}:undefined});refresh();cabinetView='auto';library()}''')
 original=ev('JSON.stringify(mockProfiles)');active=ev('powerRoms.length');missing=ev('cabinetProfiles.filter(q=>q.readable===false).length');parked=978-active-missing
 ok(ev('roms.length')==978,'978 intact original IDs')
 ok(ev("['featured','all','parked','missing'].map(v=>Number(document.querySelector('#v07-vault-count-'+v).textContent))")==[active,978,parked,missing],'four exact mutually exclusive counts')
 ok(result_ids()==ev('powerRoms.map(r=>r[0])'),'featured order equals actual socket order')
 # All pages visited once and every link present once, including collapsed duplicate links.
 view('Full library')
 seen=[]
 for page in range(21):
  ids=result_ids();ok(len(ids)==(48 if page<20 else 18),'bounded actual page '+str(page+1));seen.extend(ids)
  if page<20:ev("body.querySelector('.v07-vault-pages button:last-child').click()")
 ok(len(seen)==978 and len(set(seen))==978 and set(seen)==set(ev('roms.map(r=>r[0])')),'exact complete 978 traversed without duplicates or loss')
 ok(b('Next page').is_disabled(),'last page cannot overflow')
 # Search and filter exact matches and no guesses; average result stays bounded.
 search=p.get_by_role('textbox',name='Search linked games');search.fill('POKEMON yellow')
 ok(result_ids()==['pokemon-0'],'accent-insensitive multiword search')
 p.get_by_label('Platform filter').select_option('Game Boy Advance')
 ok('No matching titles' in p.locator('section').inner_text(),'filter narrows exact platform')
 # Clear the top filter button, not the duplicate empty-state CTA.
 p.locator('.v07-vault-clear').tap();p.get_by_label('Franchise filter').select_option('pokemon')
 ok(set(result_ids())==set(ev("cabinetProfiles.filter(q=>exactCurated(q)?.id==='pokemon').map(q=>q.id)")),'exact curated franchise matches')
 p.get_by_label('Franchise filter').select_option('')
 search.fill('Super Mario World USA')
 ok(set(result_ids())=={'mario-0','mario-zdup','mario-badsize','revoked-duplicate'},'all actual matching links remain')
 duplicate=p.locator('.v07-vault-duplicates')
 ok(duplicate.count()==1 and not duplicate.evaluate('(e)=>e.open'),'repeated known metadata collapsed, not removed')
 ok(focus(duplicate.locator('summary').get_attribute('aria-label')),'D-pad reaches grouped duplicates')
 tap(0)
 ok(duplicate.evaluate('(e)=>e.open'),'controller expands alternate links')
 duplicate.locator('[data-vault-id="mario-zdup"] .v07-vault-row-title').tap()
 ok(ev("cabinetId==='mario-zdup'") ,'selected duplicate opens its own exact ID')
 ok(ev('actions.length===0'),'opening profile does not launch or mutate')
 # A visible stale row must not route into its replacement link.
 ev("library('all')");search=p.get_by_role('textbox',name='Search linked games');search.fill('Bulk 0977')
 ok(result_ids()==['bulk-977'],'last original linked title discoverable')
 ev("mockProfiles.find(q=>q.id==='bulk-977').grantRevision='2'")
 p.locator('[data-vault-id="bulk-977"] .v07-vault-row-title').tap()
 ok(ev("cabinetMode==='vault'") and 'changed' in p.locator('[data-cabinet-status]').inner_text(),'stale revision rejected visibly')
 ev("mockProfiles.find(q=>q.id==='bulk-977').grantRevision='1';library('all')")
 # Missing vs parked are separate and no socket action for missing.
 view('Access missing');ok(set(result_ids())=={'revoked-duplicate','bulk-777'},'revoked view matches only missing links')
 ok(ev("Array.from(body.querySelectorAll('.v07-state-missing .v07-vault-row-actions button:first-child')).every(x=>x.disabled)"),'missing links cannot activate sockets')
 p.locator('[data-vault-id="bulk-777"] .v07-vault-row-title').tap()
 ok(ev("cabinetId==='bulk-777'") and b('Open with…').is_disabled(),'missing profile cannot launch')
 ev("library('parked')");ok(ev("Array.from(body.querySelectorAll('[data-vault-id]')).every(e=>e.classList.contains('v07-state-parked'))"),'parked distinct state')
 # Two phone layouts, actual D-pad filter access and activation, keyboard search.
 for w,h in [(740,320),(360,760)]:
  set_insets(w,h);ev("library('all')");layout('all vault '+str(w))
  p.screenshot(path=str(OUT/f'vault-{w}x{h}.png'))
  ok(focus('Platform filter'),'D-pad reaches platform select')
  tap(15);ok(ev("body.querySelector('[aria-label=\"Platform filter\"]').selectedIndex")>0,'right D-pad applies platform filter')
  p.get_by_label('Platform filter').select_option('')
  ok(focus('Manage linked files'),'D-pad reaches file manager jump')
  tap(0);ok(ev('document.activeElement.textContent.trim()')=='＋ Link ROM folder','manager jump focuses actual link action')
  ok(focus('Search linked games'),'D-pad reaches search')
  p.keyboard.type('Bulk 0977')
  ok(result_ids()==['bulk-977'],'keyboard search narrows to intended link')
  layout('filtered '+str(w));p.locator('.v07-vault-row').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'vault-search-{w}x{h}.png'))
  ok(focus('Bulk 0977'),'D-pad reaches exact result')
  tap(0);ok(ev("cabinetId==='bulk-977'"),'D-pad selects same exact link')
  p.tap('#close')
 # Legacy Locate must use current position after another title causes resort.
 ev("library('all')");search=p.get_by_role('textbox',name='Search linked games');search.fill('Bulk 0977')
 ev("mockProfiles.find(q=>q.id==='bulk-977').title='AAA changed display title'")
 p.locator('[data-vault-id="bulk-977"] .v07-vault-row-actions button:last-child').tap()
 index=ev("roms.findIndex(r=>r[0]==='bulk-977')")
 ok(ev('area===4 && pageIndex===Math.floor(roms.findIndex(r=>r[0]==="bulk-977")/8)'),'legacy locate recomputed exact bank after resort')
 ev("mockProfiles.find(q=>q.id==='bulk-977').title='Bulk 0977';back();refresh()")
 ok(ev('JSON.stringify(mockProfiles)')==original and ev('roms.length')==978,'all user-linked records untouched by the UI')
 ok(ev('actions.length===0'),'no launch, unlink, activation or native write during browse')
 ok(not errors,errors);ok(not net,net)
 browser.close();print('NIGHTSHIFT_VAULT_UI_PASS',checks,'checks · 978 exact local links, grouped duplicates, safe insets, stale ID/revision and D-pad/touch/keyboard')
