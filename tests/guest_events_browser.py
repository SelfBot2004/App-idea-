"""Real DOM/browser tests for exact local curated guest scene gating. No ROM bytes or sprites transferred."""
import os
from datetime import datetime,timezone,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
EXE=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=EXE,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(15000);errors=[];network=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda e:network.append(e.url) if e.url.startswith(('http:','https:','ws:','wss:')) else None)
 page.add_init_script('''window.mockProfiles=[];window.actions=[];window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),pick:()=>actions.push("pick"),play:id=>actions.push(id),updateProfile:()=>true,forget:id=>actions.push(id)}''')
 page.goto(Path('assets/index.html').resolve().as_uri());page.wait_for_function('!!fixedScene && !!gl')
 stats=page.evaluate('''()=>{const a=guestScenes.flatMap(s=>s.lines.concat(...s.choices.map(c=>c[1]))),k=guestScenes.map(s=>s.id);return {scenes:k.length,base:guestScenes.reduce((n,s)=>n+s.lines.length,0),lines:a.length,uniqueIds:k.length===new Set(k).size,branches:guestScenes.filter(s=>s.choices.length).length,primary:guestScenes.filter(s=>s.groups.length===1&&curatedCatalog.find(g=>g.id===s.groups[0]).primary).length,crossover:guestScenes.filter(s=>s.groups.length>1).length,valid:guestScenes.every(s=>s.groups.every(g=>guestGroups.includes(g))&&s.lines.length>=12&&s.choices.every(q=>q[1].length>=3)&&s.lines.concat(...s.choices.map(c=>c[1])).every(l=>l.length===2&&l.every(x=>typeof x==="string"&&x.trim())&&(!guestSpeakerGroup[l[0]]||s.groups.includes(guestSpeakerGroup[l[0]]))))}}''')
 assert stats['scenes']==34 and stats['primary']==24 and stats['crossover']==6 and stats['valid'] and stats['uniqueIds'],stats
 print(stats)
 # No local active profiles = no fictional guests, including stale direct dispatch.
 page.evaluate("guestMeetingsMenu()")
 assert 'No suitable active' in page.locator('section').inner_text()
 page.evaluate("guestStartStory('mario-waiting','auto')")
 assert page.locator('#guest-caption').count()==0
 # Actual curated metadata only, default 8 exact primary groups. Deliberately wrong size and name-only manually selected cannot admit scenes.
 page.evaluate('''()=>{for(const g of curatedCatalog)for(const [rank,f] of g.files.entries())mockProfiles.push({id:g.id+'-'+rank,title:f.title,file:f.name,size:f.size,system:f.system,source:"folder",grantRevision:"1",readable:true});let sample=mockProfiles[0];mockProfiles.push({...sample,id:"wrongsize",size:7});mockProfiles.push({...sample,id:"unknownsize",size:null});refresh()}''')
 assert page.evaluate("guestActiveCabinets().map(x=>x.row.id)") == ['mario','sonic','pokemon','pacman','zelda','streetfighter','donkeykong','kirby']
 assert page.evaluate("guestAvailableScenes().length")==30
 assert page.evaluate("guestAvailableScenes('gta-0').length===0&&guestAvailableScenes('wrongsize').length===0&&guestAvailableScenes('unknownsize').length===0")
 # Actual profile entry and real portrait hook with no game assets.
 page.evaluate('window.portraitCalls=[];window.guestPortrait=(id,name,el)=>portraitCalls.push([id,name,el.isConnected]);game("mario-0","Mario")')
 page.get_by_role('button',name='Guest conversations',exact=True).tap()
 assert page.locator('[data-guest-scene]').count()==5
 page.locator('[data-guest-scene="mario-waiting"]').tap()
 assert '2:24' in page.locator('section').inner_text()
 page.get_by_role('button',name='Read manually').tap()
 assert page.locator('#guest-speaker').inner_text()=='Mario'
 assert page.evaluate("guestStoryCaption().speaker==='Mario'&&portraitCalls.at(-1)[0]==='mario-0'&&portraitCalls.at(-1)[1]==='Mario'&&portraitCalls.at(-1)[2]")
 page.get_by_role('button',name='Next caption →').tap()
 assert page.locator('#guest-speaker').inner_text()=='Kit'
 assert page.evaluate('portraitCalls.length===1')
 page.get_by_role('button',name='Previous caption').tap()
 for _ in range(15):page.get_by_role('button',name='Next caption →').tap()
 assert 'CHOOSE AN ENDING' in page.locator('#guest-status').inner_text()
 page.get_by_role('button',name='Make time for a break').tap()
 assert 'exhausted' in page.locator('#guest-caption').inner_text()
 page.get_by_role('button',name='Back to advice choice').tap()
 page.get_by_role('button',name='Keep helping without taking over').tap()
 assert 'parcel runner' in page.locator('#guest-caption').inner_text()
 for _ in range(3):page.get_by_role('button',name='Next caption →').tap()
 page.get_by_role('button',name='Finish meeting').tap()
 assert 'Guest meeting finished' in page.locator('section h2').inner_text()
 # Auto skip does not choose advice; background event pauses. Exact linked groups revalidated mid-story.
 installed=datetime(2030,1,1,12,0,tzinfo=timezone.utc)
 page.clock.install(time=installed)
 page.clock.pause_at(installed+timedelta(seconds=60))
 page.evaluate("guestStartStory('cross-speed','auto')")
 page.clock.fast_forward(9001);assert page.locator('#guest-speaker').inner_text()=='Sonic'
 page.get_by_role('button',name='Pause auto').tap()
 held=page.locator('#guest-caption').inner_text();page.clock.fast_forward(25000);assert held==page.locator('#guest-caption').inner_text()
 page.get_by_role('button',name='Resume auto').tap();page.clock.fast_forward(9001);assert held!=page.locator('#guest-caption').inner_text()
 page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
 assert 'PAUSED' in page.locator('#guest-status').inner_text()
 held=page.locator('#guest-caption').inner_text();page.clock.fast_forward(30000)
 page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
 assert held==page.locator('#guest-caption').inner_text()
 page.evaluate("mockProfiles.find(x=>x.id==='sonic-0').readable=false")
 page.get_by_role('button',name='Resume auto').tap()
 assert 'Guest meeting unavailable' in page.locator('section h2').inner_text()
 assert page.evaluate("guestStoryCaption()===null")
 page.clock.fast_forward(60000);assert 'Guest meeting unavailable' in page.locator('section h2').inner_text()
 # Short auto scene reaches its end and stops, and back close cancels.
 page.evaluate("guestStartStory('mario-hat','auto')")
 for i in range(12):
  caption=page.evaluate('guestStoryCaption()');assert caption['index']==i
  before=page.evaluate('Date.now()')
  page.clock.fast_forward(4999)
  assert page.evaluate('Date.now()')==before+4999
  assert page.evaluate('guestStoryCaption()')==caption
  page.clock.fast_forward(1)
  assert page.evaluate('Date.now()')==before+5000
  if i<11:assert page.evaluate('guestStoryCaption().index')==i+1
 assert 'Guest meeting finished' in page.locator('section h2').inner_text()
 page.clock.fast_forward(60000);assert page.evaluate('guestStoryCaption()===null&&playing===null')
 page.evaluate("guestStartStory('mario-waiting','auto')");page.tap('#close');page.clock.fast_forward(30000);assert not page.locator('dialog').is_visible();assert page.evaluate('guestStoryCaption()===null')
 # Optional titles exact alternate identity, activation via actual selection function; wrong sizes never valid even active.
 page.evaluate('''()=>{let a=profileFor("gta-0"),b=profileFor("wrongsize"),c=profileFor("unknownsize");setPowerPreference(a.id,powerIdentity(a),true);setPowerPreference(b.id,powerIdentity(b),true);setPowerPreference(c.id,powerIdentity(c),true)}''')
 assert page.evaluate("guestAvailableScenes('gta-0').map(s=>s.id)")==['gta-huang']
 assert page.evaluate("guestAvailableScenes('wrongsize').length===0&&guestAvailableScenes('unknownsize').length===0")
 page.evaluate("guestStartStory('gta-vic','manual','gta-0')")
 assert page.locator('#guest-caption').count()==0
 # Safe area: small landscape and portrait; dialog remains inside supplied insets and all buttons scrollable.
 for size in [{'width':740,'height':320},{'width':360,'height':760}]:
  page.set_viewport_size(size)
  page.evaluate("document.documentElement.style.setProperty('--native-safe-left','42px');document.documentElement.style.setProperty('--native-safe-right','18px');document.documentElement.style.setProperty('--native-safe-top','15px');document.documentElement.style.setProperty('--native-safe-bottom','36px');guestStartStory('mario-hat','manual')")
  rect=page.locator('dialog').bounding_box();assert rect['x']>=42 and rect['x']+rect['width']<=size['width']-18+1 and rect['y']>=15 and rect['y']+rect['height']<=size['height']-36+1,rect
  page.get_by_role('button',name='Leave meeting').scroll_into_view_if_needed()
  assert page.get_by_role('button',name='Leave meeting').is_visible()
  page.tap('#close')
 assert not errors,errors
 assert not network,network
 assert page.evaluate('actions.length===0')
 print('NIGHTSHIFT_GUEST_EVENTS_PASS exact active and optional-title guards; manual/branched/auto/hidden/close; real speaker hook; 30 fictional primary+crossovers; local-only; small landscape and portrait safe areas')
 browser.close()
