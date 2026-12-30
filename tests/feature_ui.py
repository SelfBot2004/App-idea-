"""Real WebGL/touch integration: Gazette, service puzzle, local cabinet keepsakes,
apartment visits and folder picker delegation. Native Android grants are separate."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),
        args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
    page.set_default_timeout(15000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('assets/index.html').resolve().as_uri())
    page.wait_for_function('!!fixedScene && hits.length>0 && !!gl')
    assert page.evaluate('area===8')
    page.evaluate('travel(-1,0)')
    coins=page.evaluate('save.coins')
    page.evaluate("walkTo(points.find(p=>p.name==='Night Gazette'))")
    # The actual 43-cell Central route can exceed 15 s in software WebGL.
    # Keep the destination/interaction assertion and allow a bounded slow-render CI run.
    page.get_by_role('heading',name='Night Gazette').wait_for(timeout=45000)
    assert page.evaluate("area===-1 && paths.length===0 && target===null && dist(player,points.find(p=>p.name==='Night Gazette'))<1.22")
    assert 'FICTIONAL STATION NEWS' in page.inner_text('section')
    assert 'No emulator achievements have been inferred' in page.inner_text('section')
    page.get_by_text('Help at the service desk',exact=True).tap()
    page.get_by_text('Check label',exact=True).tap()
    page.get_by_text('Hand over the fictional spare',exact=True).tap()
    page.get_by_text('Reset story console',exact=True).tap()
    page.locator('#servicePuzzle').wait_for()
    page.get_by_text('Test signal',exact=True).tap()
    assert 'Not yet' in page.locator('#servicePuzzleStatus').inner_text()
    page.get_by_text('Hint',exact=True).tap()
    page.get_by_text('Reset relays',exact=True).tap()
    turns=page.evaluate("""()=>{const s=NightGazette.current(save,roms,Date.now()),q=StationServicePuzzle.create(s.day+'|'+s.id);return q.goal.map((v,i)=>(v-q.current[i]+3)%3)}""")
    for i,n in enumerate(turns):
        for _ in range(n):page.locator('#servicePuzzle button').nth(i).tap()
    page.get_by_text('Test signal',exact=True).tap()
    assert page.evaluate('save.serviceStory.stage===3')
    assert page.evaluate('save.coins')==coins+3
    page.reload();page.wait_for_function('save.serviceStory.stage===3')
    page.evaluate('gazette()')
    page.get_by_text('View repair record',exact=True).tap()
    assert '3/3' in page.inner_text('section') and page.evaluate('save.coins')==coins+3
    page.tap('#close')
    # Actual apartment invitation click using a controlled familiar resident fixture.
    page.evaluate('travel(6);lifeState.residents[0].points=12;persist();journal()')
    page.get_by_text('Invite a neighbour',exact=True).tap()
    page.get_by_text('Kit · Invite',exact=True).tap()
    assert page.evaluate('lifeState.invite.i===0 && lifeState.invite.end>lifeState.invite.arrives')
    assert 'coming to Flat 07' in page.inner_text('section')
    page.tap('#close')
    page.add_init_script("""window.Station={titles:()=>JSON.stringify({demo:'Owned local title'}),
      apps:()=>JSON.stringify({}),pickFolder:()=>{window.folderPicked=true},pick:()=>{},
      profiles:()=>JSON.stringify([{id:'demo',title:'Owned local title',file:'demo.nes',system:'NES',readable:true,emulator:''}])}""")
    page.reload();page.wait_for_function('!!fixedScene')
    page.get_by_text('Games',exact=True).tap()
    page.get_by_text('＋ Link ROM folder',exact=True).tap()
    assert page.evaluate('folderPicked===true')
    page.tap('#close')
    page.evaluate('travel(6);walkTo(points.find(p=>p.name==="Collection shelf"))')
    page.get_by_role('heading',name='Flat 07 · Collection shelf').wait_for()
    page.get_by_label('Cabinet label to display').select_option('demo')
    page.get_by_text('Display label',exact=True).tap()
    assert page.evaluate('save.displayCabinet==="demo"')
    page.reload();page.wait_for_function('save.displayCabinet==="demo"')
    page.evaluate('travel(6);collectionShelf()')
    assert 'Owned local title' in page.inner_text('section')
    page.get_by_text('Clear display',exact=True).tap()
    assert page.evaluate('save.displayCabinet===undefined')
    assert page.evaluate('gl.getError()')==0
    assert not errors,errors
    print('NIGHTSHIFT_FEATURE_UI_PASS: real WebGL walking, Gazette, story puzzle/once-only reward/reload, apartment invitation, folder delegation, collection shelf')
    browser.close()
