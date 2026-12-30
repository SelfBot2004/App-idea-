"""Actual browser extended guest programmes: authored captions, exact chapter starts and grants."""
from datetime import datetime,timezone,timedelta
from pathlib import Path
import os,hashlib
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),
      args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':740,'height':320},has_touch=True)
    page.set_default_timeout(15000)
    errors=[];net=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    page.add_init_script("""window.mockProfiles=[];window.launches=[];window.Station={
      profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),
      handlers:()=>JSON.stringify([]),updateProfile:()=>true,playChecked:(...a)=>launches.push(a)}""")
    page.goto((ROOT/'assets/index.html').as_uri())
    page.wait_for_function('!!fixedScene&&!!gl&&!!db')
    page.evaluate("""()=>{for(const g of curatedCatalog)for(const [rank,f] of g.files.entries())
      mockProfiles.push({id:g.id+'-'+rank,title:f.title,file:f.name,size:f.size,source:'folder',grantRevision:'1',system:f.system,readable:true});refresh()}""")
    ids=['long-mario-world-route-desk','long-sonic2-tails-workbench','long-yellow-first-three-evenings','long-villains-closing-committee']
    data=page.evaluate("""()=>guestScenes.filter(s=>s.longProgramme).map(s=>({
      id:s.id,n:s.lines.length,duration:guestDuration(s),ends:s.choices.map((_,i)=>guestDuration(s,i)),
      chapters:guestChapters(s).map(c=>[c.start,c.end]),
      unique:new Set(s.lines.concat(s.choices.flatMap(c=>c[1])).map(c=>c[1])).size===s.lines.length+s.choices.flatMap(c=>c[1]).length,
      groups:s.groups,titles:s.titles,cast:[...new Set(s.lines.map(c=>c[0]))]}))""")
    assert [s['id'] for s in data]==ids
    assert [s['n'] for s in data]==[48,56,64,72]
    assert [s['duration'] for s in data]==[432000,504000,576000,648000]
    assert [s['ends'] for s in data]==[[486000,486000],[558000,558000],[630000,630000],[702000,702000]]
    assert all(s['unique'] and len(s['chapters'])==4 and s['chapters'][-1][1]==s['n'] for s in data)
    assert all(a[1]==b[0] for s in data for a,b in zip(s['chapters'],s['chapters'][1:]))
    assert {'Bowser','Dr. Robotnik','Jessie','James'}.issubset(data[-1]['cast'])
    assert hashlib.sha256(page.evaluate('JSON.stringify(guestScenes.slice(0,42))').encode()).hexdigest()=='df0c68694916fb36bd2fb8ba37b1d93f5de6ef4ae0b489d41d71ae1a0a4e4b38'
    assert page.evaluate('guestAvailableScenes().filter(s=>s.longProgramme).map(s=>s.id)')==ids
    assert not any(page.evaluate('guestAgendaCandidates().map(s=>s.id)').count(i) for i in ids)
    attendance_before=page.evaluate('GuestAgenda.read(guestAgendaStorage()).state.total')
    def btn(n):return page.get_by_role('button',name=n,exact=True)
    def tap(n):btn(n).tap()
    def details(id,profile=None):
        page.evaluate('([id,profile])=>guestStoryDetails(id,profile)',[id,profile])
        page.locator('#guest-chapter-selection summary').tap()
    def status(id,index,chapter,branch=None):
        cur=page.evaluate('guestStoryCaption()')
        authored=page.evaluate('([id,index,branch])=>{const s=guestScenes.find(q=>q.id===id);return (branch===null?s.lines:s.choices[branch][1])[index]}',[id,index,branch])
        assert cur=={'speaker':authored[0],'text':authored[1],'index':index,'branch':branch},(cur,authored)
        assert page.locator('#guest-caption').inner_text()==authored[1]
        label=page.locator('#guest-chapter-status').inner_text()
        assert ('CHAPTER '+str(chapter)+' / 4' in label if branch is None else 'OPTIONAL ADVICE ENDING' in label),label
        suffix='base-'+str(index) if branch is None else 'ending-'+str(branch)+'-'+str(index)
        assert page.locator('#guest-audio-line-id').text_content()=='Caption ID: guest-'+id+'--'+suffix
    # Extended replays are actual accessible hub cards, independent of the live schedule.
    page.evaluate('guestMeetingsMenu()')
    assert 'on-demand chapter replays' in page.locator('section').inner_text()
    assert page.locator('[data-guest-scene="long-mario-world-route-desk"]').count()==1
    page.locator('[data-guest-scene="long-mario-world-route-desk"]').tap()
    assert '7:12' in page.locator('section').inner_text()
    assert 'EXTENDED ON-DEMAND PROGRAMME · 4 chapters' in page.locator('section').inner_text()
    assert 'No scheduled attendance' in page.locator('section').inner_text()
    page.locator('#guest-chapter-selection summary').tap()
    assert page.locator('#guest-chapter-selection [data-guest-chapter]').count()==8
    # Join chapter 2 manually at its absolute authored caption, not a renumbered excerpt.
    tap('Read chapter 2 · Three ways across one obstacle')
    status(ids[0],12,2)
    tap('Next caption →');status(ids[0],13,2)
    tap('Previous caption');status(ids[0],12,2)
    page.locator('#guest-replay-chapters summary').tap()
    tap('Jump to chapter 4 · A route to come back to')
    status(ids[0],36,4)
    for i in range(37,48):tap('Next caption →');status(ids[0],i,4)
    assert 'CHOOSE AN ENDING' in page.locator('#guest-status').inner_text()
    tap('Revisit a course to look for an alternate path');status(ids[0],0,None,1)
    for i in range(1,6):tap('Next caption →');status(ids[0],i,None,1)
    tap('Finish meeting')
    assert page.locator('section h2').inner_text()=='Guest meeting finished'
    # Detail admission must reject a stale relink even with same title and cabinet ID.
    details(ids[1],'sonic-0')
    page.evaluate("mockProfiles.find(p=>p.id==='sonic-0').grantRevision='2'")
    tap('Read chapter 2 · Rings are not a perfect shield')
    assert page.locator('section h2').inner_text()=='Guest meeting unavailable'
    assert page.locator('#guest-caption').count()==0
    # Start a fresh exact-grant replay, with pinned deterministic 9s timer.
    installed=datetime(2030,1,1,12,0,tzinfo=timezone.utc)
    page.clock.install(time=installed);page.clock.pause_at(installed+timedelta(seconds=60))
    details(ids[1],'sonic-0');tap('Auto chapter 3 · The second controller debate')
    status(ids[1],28,3)
    for i in range(28,42):
        status(ids[1],i,3)
        now=page.evaluate('Date.now()')
        page.clock.fast_forward(8999)
        assert page.evaluate('Date.now()')==now+8999
        status(ids[1],i,3)
        page.clock.fast_forward(1)
        assert page.evaluate('Date.now()')==now+9000
    status(ids[1],42,4)
    # Jumping during auto is explicit and stops the timer, on-demand manual.
    page.locator('#guest-replay-chapters summary').tap()
    tap('Jump to chapter 2 · Rings are not a perfect shield')
    status(ids[1],14,2)
    assert 'MANUAL' in page.locator('#guest-status').inner_text()
    page.clock.fast_forward(18000);status(ids[1],14,2)
    assert page.evaluate('playing===null')
    page.locator('#guest-replay-chapters summary').tap()
    tap('Jump to chapter 4 · A route worth practising');status(ids[1],42,4)
    tap('Start auto')
    for i in range(42,55):
        status(ids[1],i,4);page.clock.fast_forward(9000)
    status(ids[1],55,4)
    assert 'AUTO · 0:09' in page.locator('#guest-status').inner_text()
    page.clock.fast_forward(8999);status(ids[1],55,4)
    assert 'AUTO' in page.locator('#guest-status').inner_text()
    page.clock.fast_forward(1);status(ids[1],55,4)
    assert 'CHOOSE AN ENDING' in page.locator('#guest-status').inner_text()
    page.clock.fast_forward(60000);status(ids[1],55,4)
    # Incorrect chapter offsets cannot admit arbitrary text/reindex local clips.
    page.evaluate("guestStartStory('long-yellow-first-three-evenings','manual','pokemon-0',17)")
    assert page.locator('#guest-caption').count()==0
    # Yellow exact title and mixed three-cabinet lineup, not a franchise fallback.
    details(ids[2],'pokemon-0');tap("Read chapter 3 · Evening three: Brock's type lesson")
    status(ids[2],32,3)
    details(ids[3]);tap('Read chapter 3 · The case of the damaged paper sign')
    status(ids[3],36,3)
    page.evaluate("mockProfiles.find(p=>p.id==='pokemon-0').readable=false")
    tap('Next caption →')
    assert page.locator('section h2').inner_text()=='Guest meeting unavailable'
    assert page.evaluate("guestActiveCabinets().find(c=>c.row.id==='pokemon').title")=='Pokémon FireRed'
    assert not page.evaluate('guestAvailableScenes().filter(s=>s.longProgramme).some(s=>s.groups.includes("pokemon"))')
    # Restore fixture; small portrait layout remains manually navigable.
    page.evaluate("mockProfiles.find(p=>p.id==='pokemon-0').readable=true;refresh()")
    page.set_viewport_size({'width':360,'height':760})
    details(ids[3]);tap('Read chapter 4 · Putting the folder away')
    status(ids[3],54,4)
    rect=page.locator('dialog').bounding_box()
    assert rect['x']>=0 and rect['x']+rect['width']<=361 and rect['y']>=0 and rect['y']+rect['height']<=761,rect
    assert page.evaluate('dlg.scrollWidth<=dlg.clientWidth+2')
    page.locator('#guest-replay-chapters summary').tap()
    tap('Jump to chapter 1 · Opening the complaints folder');status(ids[3],0,1)
    assert page.evaluate('GuestAgenda.read(guestAgendaStorage()).state.total')==attendance_before
    assert page.evaluate('launches.length===0&&playing===null')
    assert not net,net
    assert not errors,errors
    print('LONG_GUEST_PROGRAMMES_PASS 4 exact extended recordings plans, 240 unique base captions/48 choices, 7:12–10:48 base, full 42-scene SHA, chapter join+manual/auto exact 9s boundaries, stable absolute audio IDs, stale details+mid-replay grants, no scheduled attendance or launches, portrait/touch')
    browser.close()
