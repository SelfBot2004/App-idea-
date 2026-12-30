from pathlib import Path
import os
Path("out").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),
        args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
    page.set_default_timeout(25000)
    errors=[]
    page.on('pageerror',lambda e:(print(e.stack,flush=True),errors.append(str(e))))
    page.goto(Path('assets/index.html').resolve().as_uri())
    page.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0')
    assert page.evaluate('!!gl')
    assert page.evaluate('area===8')
    page.evaluate('travel(-1,0)')
    def snap(name):
        page.wait_for_timeout(440)
        page.screenshot(path='out/'+name+'.png')
        assert page.evaluate('gl.getError()')==0
    snap('central')
    page.evaluate('walkTo(points[6])')
    page.tap('#enter')
    page.wait_for_function('!target && !paths.length')
    page.evaluate('travel(-1,0)')
    page.evaluate('board(16)')
    page.wait_for_function('area===7 && journey')
    snap('express')
    page.tap('#leave')
    assert page.evaluate('area===-1 && player.x===16 && !journey')
    page.evaluate('travel(-1,0)')
    page.wait_for_timeout(200)
    page.touchscreen.tap(460,124)
    page.wait_for_function('area===3 && !target')
    snap('circle')
    page.evaluate('walkTo(points[1])')
    page.wait_for_selector('#speech')
    page.get_by_text('Ask the group').tap()
    page.locator('input').fill('my game')
    page.get_by_text('Find a scene').tap()
    for i in range(3):
        page.get_by_text('Next →').tap()
    page.get_by_text('Fix one detail').tap()
    assert 'picture' in page.inner_text('#speech')
    page.tap('#close')
    page.tap('#leave')
    page.tap('header button:first-child')
    page.locator('#roomMap button').nth(5).tap()
    page.get_by_text('Express',exact=True).tap()
    page.evaluate('walkTo(points[1])')
    page.wait_for_selector('input[type=file]')
    assert page.locator('details').count()==page.evaluate('Object.keys(scripts).length')
    page.set_input_files('input[type=file]', 'out/central.png')
    page.get_by_text('0 files saved').wait_for()
    page.tap('#close')
    page.evaluate('join(1)')
    assert page.locator('section canvas').count()==1
    page.tap('#close')
    for i in range(7):
        page.evaluate('(i)=>travel(i)',i)
        snap('room'+str(i))
    for i in range(5):
        page.evaluate('journal()')
        page.get_by_text('Go to errand').tap()
        page.wait_for_function('(n)=>save.quests===n',arg=i+1)
        page.tap('#close')
    page.reload()
    page.wait_for_function('save.quests===5 && save.visits.filter(i=>i>=0&&i<7).length===7')
    # Native analogue for checking cabinet ids, paging and launcher delegation.
    page.add_init_script('''window.Station={
      titles:()=>JSON.stringify(Object.fromEntries(Array.from({length:19},(_,i)=>['rom'+i,'Cart '+String(i).padStart(2,'0')]))),
      play:id=>window.opened=id,apps:()=>JSON.stringify({'demo.app':'Mock app'}),
      launch:id=>window.launched=id
    }''')
    page.reload()
    page.get_by_text('Games',exact=True).tap()
    page.get_by_text('Locate 17',exact=True).tap()
    page.get_by_text('Open with…').tap()
    assert page.evaluate("opened==='rom16' && pageIndex===2")
    page.tap('#close')
    page.get_by_text('Apps',exact=True).tap()
    page.get_by_text('Mock app',exact=True).tap()
    assert page.evaluate("launched==='demo.app'")
    assert not errors,errors
    browser.close()

