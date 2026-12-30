"""Actual WebGL dock-floor guest social interactions using synthetic local portraits only."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True);p.set_default_timeout(18000)
 errors=[];network=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""window.mockProfiles=[
 {id:'mario',file:'Super Mario World (USA).sfc',title:'Super Mario World',size:524288,readable:true,source:'folder',system:'SNES',grantRevision:'1'},
 {id:'kirby',file:'Kirby Super Star (USA).sfc',title:'Kirby Super Star',size:4194304,readable:true,source:'folder',system:'SNES',grantRevision:'1'}];
 window.actions=[];window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),updateProfile:()=>true,
 previewVerifiedSprite:id=>JSON.stringify({width:24,height:24,label:'Kirby · Kirby Super Star',palette:'SNES-RGB5',pixels:btoa(Array.from({length:576},(_,i)=>String.fromCharCode(i%16)).join('')),rgb:btoa(Array.from({length:48},(_,i)=>String.fromCharCode(i)).join('')),grantRevision:mockProfiles.find(r=>r.id===id).grantRevision}),
 playChecked:(...args)=>actions.push(args)};
 // Independent lane fallback only. Integrated product uses its real UK/DST clock.
 if(!window.StationUKClock)window.StationUKClock={phase:n=>{const h=new Date(n).getUTCHours();return h>=6&&h<12?'morning':h>=12&&h<18?'day':h>=18&&h<23?'evening':'night'},dayKey:n=>new Date(n).toISOString().slice(0,10)}""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl&&!!db')
 def ev(s,a=None):return p.evaluate(s,a)
 def btn(s):return p.get_by_role('button',name=s,exact=True)
 def tap(s):btn(s).tap()
 def pad(i):
  ev('i=>{NightshiftNativePad.button(7,i,true);control(1/60);NightshiftNativePad.button(7,i,false);control(1/60)}',i)
 def status():return p.locator('#guest-social-caption').inner_text()
 ev("game('kirby','Kirby Super Star')")
 tap('Verified local game sprite');tap('Verify and preview local sprite');tap('Use Kirby in guest meetings')
 p.get_by_text('Kirby portrait saved for this linked ROM revision.').wait_for()
 p.tap('#close')
 p.wait_for_function("guestWorldCache.get('kirby')?.status==='ready'&&!guestWorldCache.get('mario')?.canvas")
 p.wait_for_function("guestWorldSocialPoints().some(q=>q.guestIdentity.id==='kirby')")
 assert ev("guestWorldSocialPoints().map(q=>q.guestIdentity.id)")==['kirby']
 assert ev("guestWorldSocialPoints().every(q=>clear(q.x,q.z)&&!points.includes(q)&&!actors.includes(q))")
 # Real native-pad control and existing movement solver from the actual
 # starting floor location. SwiftShader parallel QA may run very slowly, so use
 # bounded game ticks, not a teleport, and select a clear physical viewing angle.
 def move_pad(x,z,n):
  ev('''([x,z,n])=>{NightshiftNativePad.axes(7,0,0,0,0);control(1/30);NightshiftNativePad.axes(7,x,z,0,0);for(let i=0;i<n;i++)control(1/30);NightshiftNativePad.axes(7,0,0,0,0);control(1/30);camera(1);choose();render();paintMarkers()}''',[x,z,n])
 anchor=ev("guestWorldSocialPoints()[0]")
 # Walk into the public aisle near the real (possibly relocated) socket.
 # Preserve a gap of >reach to test the actual guest touch route.
 def move_axis(axis,goal):
  value=ev('player.'+axis);d=goal-value
  if abs(d)>.1:move_pad((1 if d>0 else -1) if axis=='x' else 0,(1 if d>0 else -1) if axis=='z' else 0,min(180,round(abs(d)*30/4.7)))
 face=ev("guestWorldCache.get('kirby').anchor")
 if abs(face['fx'])>.5:
  # Longitudinal hall: use the true inward-facing public aisle rather than
  # assuming all doors face +z. Travel to the clear aisle first, then move with
  # native axes and select the real sprite hit below.
  ev('''([x,z])=>{walkTo({x,z},false);for(let i=0;i<500&&paths.length;i++)control(1/30);camera(1);choose();render();paintMarkers()}''',[face['approachX']+face['fx']*2.6,face['approachZ']+2.0])
  move_pad(0,-1,8)
 else:
  move_axis('z',anchor['z']+2.0)
  move_axis('x',anchor['x']+2.1)
 where=None
 for delta in [(0,0,1),(-1,0,10),(1,0,17),(0,1,8),(-1,0,18),(1,0,23)]:
  move_pad(*delta)
  where=ev('''()=>{const h=hits.find(h=>h[4].guestSocial&&h[4].name==='Kirby');if(!h||dist(player,h[4])<=h[4].reach)return null;const x=(h[0]+h[2])/2/ratio,y=(h[1]+h[3])/2/ratio;return y>70&&y<innerHeight-80&&x>10&&x<innerWidth-10?[x,y]:null}''')
  if where:break
 assert where,ev("({player,view,world:guestWorldVisible(t).map(q=>q.e.id),hits:hits.filter(h=>h[4].guestSocial).map(h=>h.slice(0,4))})")
 assert ev("dist(player,guestWorldSocialPoints()[0])>1.12")
 # Real touch on the visible local sprite's actual hit rectangle, not a programmatic walk.
 p.touchscreen.tap(where[0],where[1])
 p.wait_for_function("target?.guestSocial||dlg.open")
 # Headless SwiftShader can run at <2fps while other release QA lanes render.
 # Drive the exact existing control/route solver for a bounded number of ticks;
 # the route itself was selected by the actual visible touch, not a teleport.
 ev("()=>{for(let i=0;i<180&&!dlg.open&&(paths.length||target);i++)control(1/30)}")
 p.get_by_role('heading',name='Talk with Kirby').wait_for()
 assert ev("guestSocialInReach({id:'kirby',slot:1,bank:0})")
 assert ev('area===8&&target===null&&!paths.length')
 img=p.get_by_label('Kirby verified local ROM portrait');img.wait_for()
 assert img.evaluate('(c)=>c.width===24&&c.height===24')
 ev("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
 assert img.count()==0
 ev("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
 img.wait_for();assert img.evaluate('(c)=>c.width===24&&c.height===24')
 greeting=status();assert 'FICTIONAL STATION GUEST' in p.locator('section').inner_text()
 assert 'not official voice' in p.locator('section').inner_text()
 assert ev("GuestAgenda.read(guestAgendaStorage()).state.total") == 0
 tap('Advice · Getting started');assert status()!=greeting
 assert 'Kirby' in p.locator('section h2').inner_text()
 tap('Back to greeting');assert status()==greeting
 tap('Back to junction')
 p.wait_for_function("near?.guestSocial&&near.name==='Kirby'&&document.querySelector('#enter').textContent.includes('Talk')")
 # Actual controller A uses the same nearby guest action; immediate re-approach
 # continues the existing chat instead of inventing a fresh visit.
 ev('NightshiftNativePad.axes(7,0,0,0,0);control(1/60)')
 pad(0);p.get_by_role('heading',name='Talk with Kirby').wait_for()
 assert 'CONTINUING A CHAT' in p.locator('section').inner_text()
 assert status()==greeting
 # Contextual, authored phase and cooldown rotation with explicit absolute times.
 # Use a separate synthetic history key, never alter the real guest's visit.
 rotation=ev("""()=>{const s=guestWorldCache.get('kirby'),k={...guestSocialSnapshot(s),id:'rotation-only',identity:'rotation-only'};
 const t=Date.UTC(2030,0,1,8,0,0),a=guestSocialPick(k,'hello',true,t),b=guestSocialPick(k,'hello',true,t+1000),c=guestSocialPick(k,'hello',true,t+91000),d=guestSocialPick(k,'hello',true,Date.UTC(2030,0,1,20,0,0));
 const u=guestSocialPick(k,'start',false,t),v=guestSocialPick(k,'start',false,t+500),w=guestSocialPick(k,'start',false,t+19000);
 return {a,b,c,d,u,v,w}}""")
 assert rotation['a']['phase']=='morning' and rotation['d']['phase']=='evening'
 assert rotation['b']['continued'] and rotation['a']['id']==rotation['b']['id']
 assert rotation['c']['familiar'] and rotation['c']['id']!=rotation['a']['id']
 assert rotation['d']['id'] not in [rotation['a']['id'],rotation['c']['id']]
 assert rotation['v']['id']==rotation['u']['id'] and rotation['v']['continued'] and rotation['w']['id']!=rotation['u']['id']
 # A genuine optional replay starts through existing exact cabinet story player.
 p.get_by_role('button',name='Read a local story',exact=False).tap()
 assert 'ORIGINAL FICTIONAL GUEST SCENE' in p.locator('section').inner_text()
 tap('Read manually');assert p.locator('#guest-caption').is_visible()
 assert ev("guestStoryCaption().speaker==='Kirby'")
 assert ev("GuestAgenda.read(guestAgendaStorage()).state.total") == 0
 p.tap('#close')
 # Second explicit social approach; native grant changes before advice action.
 ev('NightshiftNativePad.axes(7,0,0,0,0);control(1/60)')
 pad(0);p.get_by_role('heading',name='Talk with Kirby').wait_for()
 ev("mockProfiles.find(q=>q.id==='kirby').grantRevision='2'")
 tap('Advice · Stuck on something')
 p.get_by_role('heading',name='Local guest unavailable').wait_for()
 assert p.locator('#guest-social-portrait').count()==0
 tap('Back to junction')
 p.wait_for_function("!guestWorldSocialPoints().some(q=>q.name==='Kirby')")
 # Restore synthetic fixture only, then join an actual matching scheduled live
 # slot at its wall clock caption. Time is chosen from the real agenda rows.
 ev("mockProfiles.find(q=>q.id==='kirby').grantRevision='1';refresh()")
 p.wait_for_function("guestWorldSocialPoints().some(q=>q.name==='Kirby')")
 old=ev('guestWorldSocialPoints()[0].guestIdentity')
 slot=ev("""()=>{const rows=guestAgendaCandidates(),now=Date.now(),base=Math.floor(now/240000)*240000;
 for(let i=0;i<100;i++){const at=base+i*240000,e=GuestAgenda.board(rows,at,guestAgendaVenues()).find(q=>q.lane.id==='chat')?.active;
 if(e&&e.groups.includes('kirby'))return {at,event:e};}return null}""")
 assert slot
 at=slot['at']
 install=datetime.fromtimestamp((at-60000)/1000,timezone.utc);p.clock.install(time=install);p.clock.pause_at(datetime.fromtimestamp(at/1000,timezone.utc))
 ev("NightshiftNativePad.axes(7,0,0,0,0);control(1/60)")
 pad(0);p.get_by_role('heading',name='Talk with Kirby').wait_for()
 p.get_by_role('button',name='Join live · '+slot['event']['title'],exact=True).tap()
 p.locator('#guest-agenda-caption').wait_for()
 assert ev("GuestAgenda.read(guestAgendaStorage()).state.total")==1
 assert ev('area')==8 and 'CAPTION 1 /' in p.locator('#guest-agenda-status').inner_text()
 p.tap('#close')
 # Assigned guest deletion removes interactivity; old saved floor point refuses.
 ev("""()=>new Promise(resolve=>{const tx=db.transaction('clips','readwrite');tx.objectStore('clips').delete(guestSpriteKey('kirby','Kirby'));tx.oncomplete=()=>{guestWorldInvalidate('kirby');resolve()}})""")
 ev('guestWorldSync()')
 p.wait_for_function("!guestWorldSocialPoints().some(q=>q.name==='Kirby')")
 ev('s=>guestSocialApproach(s)',old)
 p.get_by_text('That local guest or portrait changed. Check the current cabinet.',exact=True).wait_for()
 assert not p.locator('dialog').is_visible()
 assert ev('actions.length===0')
 assert not network,network;assert not errors,errors
 print('GUEST_SOCIAL_WEBGL_PASS actual native pad movement and visible sprite touch/route, nearest talk+A, assignment-only exact identity, phase/familiar/cooldown/recent rotation, actual replay and exact live slot, stale grant/deletion blocked, no native game requests or network')
 b.close()
