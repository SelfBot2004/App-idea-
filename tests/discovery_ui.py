"""Actual WebGL station, real map route/actor movement and touch/controller input.
Synthetic empty local ROM list; no external content or emulator achievement.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(v,msg):
 global checks
 assert v,msg
 checks+=1
def ev(p,s,a=None):return p.evaluate(s,a) if a is not None else p.evaluate(s)
def tap(p,name):p.get_by_role('button',name=name,exact=True).first.tap()
def heading(p):return p.locator('dialog h2').inner_text()
def close(p):
 if ev(p,'dlg.open'):p.tap('#close')
def state(p):return ev(p,'({area,player:{...player},coins:save.coins,found:[...discoveryState.found],placed:[...discoveryState.placed],lantern:discoveryState.lantern,visits:[...save.visits]})')
def walk(p,selector,activate=True):
 close(p)
 ok(ev(p,'s=>{const q=points.find(eval(s));return !!q&&clear(q.x,q.z)&&route(player,q).length>0}',selector),'physical nav path '+selector)
 p.evaluate('([s,activate])=>walkTo(points.find(eval(s)),activate)',[selector,activate])
 p.wait_for_function('!paths.length&&!target',timeout=45000)
 ok(ev(p,'clear(player.x,player.z)'),'player remains on clear floor')
def walk_item(p,id,name):
 walk(p,"q=>q.discoveryId==="+repr(id))
 ok(p.get_by_role('heading',name=name,exact=True).is_visible(),'arrived and interacted with actual '+id)
def walk_venue(p,id):
 walk(p,"q=>q.venueId==="+str(id))
 ok(ev(p,'area')==id,'actual door entered '+str(id))
def touch_item(p,id):
 # Use the app's rendered hit ordering (not a fabricated direct action).
 pos=ev(p,"""id=>{for(const h of hits.filter(h=>h[4].discoveryId===id)){for(const a of [.2,.5,.8])for(const b of [.2,.5,.8]){const u=h[0]+(h[2]-h[0])*a,v=h[1]+(h[3]-h[1])*b;if(u<0||u>width||v<0||v>height)continue;const top=hits.findLast(q=>u>=q[0]&&u<=q[2]&&v>=q[1]&&v<=q[3]),x=u/ratio,y=v/ratio;if(top?.[4].discoveryId===id&&document.elementFromPoint(x,y)===glass)return {x,y}}}return null}""",id)
 ok(pos is not None,'actual rendered discovery hit available')
 p.touchscreen.tap(pos['x'],pos['y'])
 p.wait_for_function('!paths.length&&!target&&dlg.open',timeout=45000)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(15000);errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.goto((ROOT/'assets/index.html').resolve().as_uri());p.wait_for_function('!!fixedScene && !!gl && hits.length>0')
 ok(state(p)['area']==8 and state(p)['found']==[],'fresh actual hub, no preclaimed collectibles')
 ok(ev(p,"travel(12)") is False and state(p)['area']==8,'no direct hidden room travel from hub')
 tap(p,'Map')
 ok(p.get_by_role('button',name='Last Bell Club',exact=False).count()==0,'undiscovered secret absent from map')
 close(p)
 startcoins=state(p)['coins']
 touch_item(p,'route-tag');ok(heading(p)=='Forgotten route tag','touch hit walks to original floor tag')
 ok(state(p)['found']==['route-tag'],'first optional keepsake recorded')
 ok(state(p)['coins']==startcoins,'no additional currency mint')
 ok('Route desk token' in p.locator('dialog section').inner_text(),'meaningful decor reward described')
 close(p)
 # Revisit the same object by direct controller A while physically near it.
 ev(p,'NightshiftNativePad.axes(7,0,0,0,0)');p.wait_for_timeout(100)
 ev(p,'NightshiftNativePad.button(7,0,true)');p.wait_for_function("dlg.open")
 ev(p,'NightshiftNativePad.button(7,0,false)')
 ok(heading(p)=='Forgotten route tag','controller selects actual nearest prop')
 ok('Already in your notebook' in p.locator('dialog section').inner_text(),'duplicate interaction not another reward')
 ok(state(p)['found']==['route-tag'] and state(p)['coins']==startcoins,'once-only reward preserved')
 close(p)
 # Actual junction doors to lounge/cinema/workshop; original path solver used.
 walk_venue(p,9);walk_item(p,'coaster','Unclaimed coaster')
 ok('coaster' in state(p)['found'],'lounge booth discovery')
 walk_venue(p,8);walk_venue(p,10);walk_item(p,'ticket','Old cinema ticket')
 ok('ticket' in state(p)['found'],'cinema aisle discovery')
 walk_venue(p,8);walk_venue(p,11)
 ok(ev(p,"travel(12)") is False and ev(p,'area')==11,'locked club cannot be opened by direct travel')
 # Inspect faded panel before clue; physically approach and show clue, not teleport.
 walk(p,"q=>q.discoveryId==='club-door'")
 ok(heading(p)=='Faded wall panel' and state(p)['area']==11,'locked physical door shows natural discovery clue')
 close(p)
 walk_item(p,'ledger','Workshop ledger')
 ok('ledger' in state(p)['found'] and ev(p,'discoveryDoorOpen()'),'one ledger clue unlocks hidden room')
 ok(ev(p,"points.some(q=>q.discoveryId==='club-door'&&q.name==='Quiet door')"),'door updates its marker')
 close(p)
 ok(ev(p,"travel(12)") is False and ev(p,'area')==11,'even unlocked, remote entry refused')
 walk(p,"q=>q.discoveryId==='club-door'")
 ok(state(p)['area']==12,'actual hidden door route enters small clubroom')
 ok(ev(p,"fixedScene.labels.some(x=>x[3]==='LAST BELL CLUB')"),'authored secret room geometry rendered')
 ok(ev(p,"walls.length>=3&&clear(player.x,player.z)"),'room furniture collision and spawn match')
 ok(ev(p,"travel(8)") is False and ev(p,'area')==12,'no direct exit/express from club')
 walk_item(p,'club-pennant','Club table keepsake')
 ok(len(state(p)['found'])==5,'all five once-only keepsakes found')
 close(p)
 # Walk near lantern without activating. Physical controller A then toggles it.
 walk(p,"q=>q.discoveryId==='club-lantern'",False)
 ok(ev(p,"discoveryNear('club-lantern')"),'physical lantern approach')
 before=state(p)['lantern'];ev(p,'NightshiftNativePad.button(7,0,true)')
 p.wait_for_function('discoveryState.lantern!=='+repr(before),timeout=5000)
 ev(p,'NightshiftNativePad.button(7,0,false)')
 ok(state(p)['lantern']=='violet','controller toggles visible club lighting')
 ok(ev(p,"fixedScene.lights.some(x=>x[4]==='#c7b0fa')"),'actual baked violet lantern lighting')
 if os.environ.get('NIGHTSHIFT_DISCOVERY_PREVIEWS'):p.screenshot(path=str(ROOT/'discovery-club.png'))
 # Revealed map row is only a route through the workshop; no Express shortcut.
 tap(p,'Map');p.get_by_role('button',name='Last Bell Club',exact=False).tap()
 ok(p.get_by_role('button',name='Express',exact=True).count()==0,'secret room never express travel')
 tap(p,'Walk to workshop')
 p.wait_for_function('area===11&&!paths.length&&!target',timeout=45000)
 ok(ev(p,'Math.hypot(player.x-6.3,player.z-2.8)<.1'),'physical exit returns at workshop door landing')
 # Existing explicit express to a normal public venue remains available.
 tap(p,'Map');p.get_by_role('button',name='Flat 07',exact=False).first.tap();tap(p,'Express')
 ok(ev(p,'area')==6,'normal room express remains functional')
 beforemesh=ev(p,'fixedScene.data.length')
 walk(p,"q=>q.name==='Collection shelf'")
 ok(heading(p)=='Flat 07 · Collection shelf','physical apartment shelf')
 tap(p,'Decorate Flat 07')
 for label in ['Route desk token','Midnight woven rug','Late Edition poster','Amber desk lamp','Last Bell pennant']:
  tap(p,'Place '+label)
 ok(len(state(p)['placed'])==5,'all decorations enabled individually')
 tap(p,'View room')
 ok(ev(p,'fixedScene.data.length')>beforemesh,'actual room geometry changed after decor placement')
 ok(ev(p,"fixedScene.labels.some(x=>x[3]==='LATE EDITION')&&fixedScene.labels.some(x=>x[3]==='LAST BELL')"),'actual wall poster and pennant labels present')
 if os.environ.get('NIGHTSHIFT_DISCOVERY_PREVIEWS'):p.screenshot(path=str(ROOT/'discovery-apartment.png'))
 # Toggling a decoration removes only the display, retains permanent keepsake.
 walk(p,"q=>q.name==='Collection shelf'");tap(p,'Decorate Flat 07');tap(p,'Remove Midnight woven rug')
 ok(len(state(p)['found'])==5 and len(state(p)['placed'])==4,'remove decoration preserves collectible')
 tap(p,'Place Midnight woven rug')
 ok(len(state(p)['placed'])==5,'free replacement without grind')
 p.set_viewport_size({'width':360,'height':800});p.wait_for_timeout(150)
 ok(ev(p,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'portrait decor menu no overflow')
 if os.environ.get('NIGHTSHIFT_DISCOVERY_PREVIEWS'):p.screenshot(path=str(ROOT/'discovery-decor-portrait.png'))
 p.set_viewport_size({'width':920,'height':414});p.wait_for_timeout(150)
 ok(ev(p,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'landscape decor menu no overflow')
 # Reload preserves badges, choices, unlocked door and lantern; no local game list needed.
 p.reload();p.wait_for_function('!!fixedScene&&!!gl')
 ok(len(state(p)['found'])==5 and len(state(p)['placed'])==5 and state(p)['lantern']=='violet','local notebook/decoration state survives actual reload')
 ok(ev(p,'discoveryDoorOpen()'),'door remains unlocked')
 ev(p,'journal()');tap(p,'Discovery notebook')
 ok('5 / 5 original keepsakes found' in p.locator('dialog section').inner_text(),'night book notebook integration')
 ok(not errors,str(errors));ok(not net,str(net))
 b.close();print('NIGHTSHIFT_DISCOVERY_UI_PASS',checks,'actual rendered paths, touch/controller props, gated club entrance/return, visible apartment geometry and local persistence')
