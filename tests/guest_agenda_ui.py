"""Real Chromium UI, controlled local clock, exact curated metadata only.
No ROM bytes, external request, emulator execution or native Android grants.
"""
from pathlib import Path
from datetime import datetime,timezone,timedelta
from playwright.sync_api import sync_playwright
import os
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(v,msg):
 global checks
 assert v,msg
 checks+=1
def ev(p,s,a=None):return p.evaluate(s,a) if a is not None else p.evaluate(s)
def tap(p,name):p.get_by_role('button',name=name,exact=True).first.tap()
def section(p):return p.locator('dialog section').inner_text()
def active(p,lane):return ev(p,'lane=>guestAgendaCurrentBoard().find(q=>q.lane.id===lane).active',lane)
def record(p):return ev(p,'GuestAgenda.read(window.localStorage).state')
def controls(p):return p.locator('.guest-agenda-live').count()
def first_card(p,live=True):
 return p.locator('.guest-agenda-card').filter(has=p.locator('.guest-agenda-live' if live else '.guest-agenda-next')).first
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(15000);errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""window.mockProfiles=[];window.actions=[];window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),pick:()=>actions.push('pick'),pickFolder:()=>actions.push('folder'),playChecked:()=>actions.push('launch'),play:()=>actions.push('launch')};""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene && !!gl')
 # Entry point is actual What's on panel and Guest timetable button.
 tap(p,"What's on");tap(p,'Guest timetable')
 ok('Link and activate a matching local game' in section(p),'unlinked honest empty agenda')
 ok(p.locator('.guest-agenda-card').count()==0,'no fake scheduled guest sessions')
 ok(record(p)['total']==0,'unlinked no visit')
 def fixture():
  ev(p,"""()=>{mockProfiles=[];for(const g of curatedCatalog.filter(x=>['mario','sonic','pokemon'].includes(x.id))){const f=g.files[0];mockProfiles.push({id:g.id,title:f.name,file:f.name,size:f.size,grantRevision:'1',source:'folder',readable:true,system:f.system})}const g=curatedCatalog.find(x=>x.id==='kirby'),f=g.files[0];mockProfiles.push({id:'kirby-wrong',title:f.name,file:f.name,size:f.size+1,grantRevision:'1',source:'folder',readable:true,system:f.system});refresh()}""")
 fixture()
 # Pick an absolute cycle boundary at which socket chat is active, using the
 # pinned Playwright clock. Fast-forward coalesces timers; live position is wall-clock.
 now=datetime.now(timezone.utc);base=(int(now.timestamp()*1000)//480000+1)*480000
 install=datetime.fromtimestamp((base-60000)/1000,timezone.utc)
 p.clock.install(time=install);p.clock.pause_at(datetime.fromtimestamp(base/1000,timezone.utc))
 ev(p,'guestAgendaMenu()')
 expected=active(p,'chat');ok(expected is not None,'chat active at exact start')
 ok('kirby' not in ev(p,'JSON.stringify(guestAgendaCandidates())').lower(),'wrong-size parked cabinet excluded')
 ok(not active(p,'meeting'),'lounge meeting not yet started')
 ok('Starts in 2:00' in section(p),'countdown to exact lounge slot')
 ok('Power Junction' in section(p) and 'Off-Duty Lounge' in section(p),'actual mapped room labels')
 ok(ev(p,'guestAgendaVenues()')==[8,9],'actual authored venue identity')
 # Late arrival at exact next caption boundary.
 p.clock.fast_forward(expected['pace'])
 tap(p,'Join live here')
 ok(ev(p,'area')==8,'actual junction venue')
 f=ev(p,'e=>GuestAgenda.frame(e,Date.now())',expected)
 ok(f and f['index']==1,'controlled clock at exact next caption')
 ok('CAPTION 2 /' in p.locator('#guest-agenda-status').inner_text(),'live joins exact wall-clock caption, not start')
 expected_text=ev(p,"e=>guestScenes.find(s=>s.id===e.sceneId).lines[1][1]",expected)
 ok(p.locator('#guest-agenda-caption').inner_text()==expected_text,'exact authored local caption displayed')
 ok(record(p)['total']==1,'deliberate live join counts once')
 p.clock.fast_forward(expected['pace'])
 ok('CAPTION 3 /' in p.locator('#guest-agenda-status').inner_text(),'caption follows next actual boundary')
 tap(p,'Leave live meeting')
 tap(p,'Join live here')
 ok(record(p)['total']==1,'repeat same slot no extra attendance')
 ok('does not add another attendance record' in section(p),'duplicate explicitly not counted')
 # The live panel has no playback while hidden. On visibility resume, the
 # station goes straight to the current wall-clock caption, not a catch-up loop.
 held=p.locator('#guest-agenda-status').inner_text()
 ev(p,"Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
 p.clock.fast_forward(expected['pace']*2)
 ok(p.locator('#guest-agenda-status').inner_text()==held,'hidden live view does not advance')
 ev(p,"delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
 f=ev(p,'e=>GuestAgenda.frame(e,Date.now())',expected)
 ok('CAPTION '+str(f['index']+1)+' /' in p.locator('#guest-agenda-status').inner_text(),'resume follows current wall-clock caption')
 tap(p,'Leave live meeting')
 # Upcoming lounge is replayable before its live slot, without travel or attendance.
 future=p.locator('.guest-agenda-card').filter(has_text='NEXT · Off-Duty Lounge').first
 future.get_by_role('button',name='Replay from start',exact=True).tap()
 tap(p,'Read replay manually')
 ok(ev(p,'guestStoryCaption().index')==0,'off-shift replay starts from beginning')
 ok(record(p)['total']==1,'off-shift replay no attendance')
 tap(p,'Leave meeting')
 ev(p,'guestAgendaMenu()')
 # Fast-forward to exact open of lounge slot; timer updates row instead of stale label.
 delta=base+120000-ev(p,'Date.now()')
 p.clock.fast_forward(delta)
 nextm=active(p,'meeting');ok(nextm is not None,'long meeting starts exactly')
 liveLounge=p.locator('.guest-agenda-card').filter(has_text='ON NOW · Off-Duty Lounge').first
 liveLounge.get_by_role('button',name='Express & join live',exact=True).tap()
 ok(ev(p,'area')==9 and p.locator('#where').inner_text()=='Off-Duty Lounge','express admission enters authored venue')
 ok('CAPTION 1 /' in p.locator('#guest-agenda-status').inner_text(),'exact meeting start caption')
 ok(record(p)['total']==2,'second actual scheduled slot counted')
 # Revoke one exact required grant during scheduled playback. Boundary revalidation
 # must stop rather than silently select a replacement/continue.
 primary=ev(p,'e=>Object.values(guestFrozenCabinets(e.frozen))[0].profile.id',nextm)
 ev(p,"id=>{mockProfiles.find(x=>x.id===id).grantRevision='2'}",primary)
 p.clock.fast_forward(nextm['pace'])
 ok('exact linked cabinet or meeting venue is no longer available' in section(p),'live cancels on changed grant')
 ok(p.locator('#guest-agenda-caption').count()==0,'no stale caption remains')
 ok(record(p)['total']==2,'no additional attendance on cancellation')
 tap(p,'Guest timetable')
 # Upcoming/active exact lineup in a stale agenda action - a changed revision
 # must refuse admission, never substitute another cabinet in the same group.
 live=active(p,'meeting')
 if live is None:
  raise AssertionError('fixture lost longer meeting unexpectedly')
 stale=ev(p,'e=>Object.values(guestFrozenCabinets(e.frozen))[0].profile.id',live)
 ev(p,"id=>{mockProfiles.find(x=>x.id===id).grantRevision='3'}",stale)
 p.locator('.guest-agenda-card').filter(has_text='ON NOW · Off-Duty Lounge').first.get_by_role('button',name='Join live here',exact=True).tap()
 ok('scheduled cabinet or venue changed' in section(p),'stale agenda button rejected at admission')
 ok(record(p)['total']==2,'stale agenda no record')
 # Replay a stale upcoming card's revision is also rejected.
 future=ev(p,"guestAgendaCurrentBoard().find(q=>q.lane.id==='chat').next")
 replayid=ev(p,'e=>Object.values(guestFrozenCabinets(e.frozen))[0].profile.id',future)
 ev(p,"id=>{mockProfiles.find(x=>x.id===id).grantRevision='4'}",replayid)
 p.locator('.guest-agenda-card').filter(has_text='NEXT · Power Junction').first.get_by_role('button',name='Replay from start',exact=True).tap()
 ok('exact cabinet for that conversation changed' in section(p),'stale replay button rejected')
 ok(record(p)['total']==2,'no replay attendance')
 # Revalidate again after opening a valid replay's detail view, before the
 # existing guest player sees the action.
 future=ev(p,"guestAgendaCurrentBoard().find(q=>q.lane.id==='chat').next")
 replayid=ev(p,'e=>Object.values(guestFrozenCabinets(e.frozen))[0].profile.id',future)
 p.locator('.guest-agenda-card').filter(has_text='NEXT · Power Junction').first.get_by_role('button',name='Replay from start',exact=True).tap()
 ev(p,"id=>{mockProfiles.find(x=>x.id===id).grantRevision='5'}",replayid)
 tap(p,'Read replay manually')
 ok('exact replay lineup changed' in section(p),'stale replay detail action rejected')
 ok(record(p)['total']==2,'stale replay detail no attendance')
 # Test clocks at exact slot end without having to wait for wall time.
 live=active(p,'meeting')
 p.clock.fast_forward(live['end']-ev(p,'Date.now()'))
 ok(active(p,'meeting') is None,'meeting half-open exact end')
 ok(p.locator('.guest-agenda-card').filter(has_text='ON NOW · Off-Duty Lounge').count()==0,'agenda refresh removes expired live button')
 # Attendance history displays only deliberate scheduled visits, persists reload.
 tap(p,'Attendance history')
 ok('2 unique scheduled station slots attended' in section(p),'local history counted')
 ok(p.locator('.guest-agenda-card').count()==2,'two retained records')
 p.reload();p.wait_for_function('!!fixedScene && !!gl')
 ok(record(p)['total']==2,'reload persistence')
 fixture();tap(p,"What's on");tap(p,'Guest timetable')
 p.set_viewport_size({'width':360,'height':800});p.wait_for_timeout(100)
 ok(ev(p,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'portrait timetable no overflow')
 if os.environ.get('NIGHTSHIFT_AGENDA_PREVIEWS'):p.screenshot(path=str(ROOT/'guest-agenda-portrait.png'),timeout=15000)
 p.set_viewport_size({'width':920,'height':414});p.wait_for_timeout(100)
 ok(ev(p,"(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+2})()"),'landscape timetable no overflow')
 if os.environ.get('NIGHTSHIFT_AGENDA_PREVIEWS'):p.screenshot(path=str(ROOT/'guest-agenda-landscape.png'),timeout=15000)
 # Existing room action and journal expose the same agenda.
 ev(p,'travel(9);powerLounge()');tap(p,'Guest timetable')
 ok('Guest timetable' in section(p),'actual lounge menu access')
 ev(p,'journal()')
 ok('2 scheduled guest slots attended' in section(p),'Night book integration')
 tap(p,'Guest timetable')
 # A missing real room descriptor prevents an agenda offer for that venue.
 ev(p,"places[9].name='Unavailable fixture';guestAgendaMenu()")
 ok('Off-Duty Lounge is not available in the current station layout' in section(p),'unavailable actual venue explicitly held')
 ok(p.locator('.guest-agenda-card').filter(has_text='Off-Duty Lounge').count()==0,'no unavailable venue card')
 ev(p,"places[9].name='Off-Duty Lounge';guestAgendaMenu()")
 # Make all formerly eligible profiles inactive. Scheduler must become empty,
 # but local attendance remains intact and no penalties/coins are applied.
 coins=ev(p,'save.coins')
 ev(p,"mockProfiles.forEach(x=>x.readable=false);refresh();guestAgendaMenu()")
 ok(p.locator('.guest-agenda-card').count()==0,'unreadable profiles remove all offers')
 ok(record(p)['total']==2,'history unaffected by unavailable roster')
 ok(ev(p,'save.coins')==coins,'no reward or missed event punishment')
 ok(not ev(p,'actions'),'no native emulator request')
 ok(not errors,str(errors));ok(not net,str(net))
 print('NIGHTSHIFT_GUEST_AGENDA_UI_PASS',checks,'real browser checks with synthetic local metadata, exact clock boundaries, stale grants, travel and save')
 b.close()
