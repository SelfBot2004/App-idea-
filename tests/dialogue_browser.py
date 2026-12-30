"""Touch WebView analogue exercising Nightshift actual DOM/dialogue engine. Chromium, not a physical Android device."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
exe=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(7000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # Software WebGL reconstruction during a cold navigation/reload can take longer
 # than ordinary UI actions on a contended CI runner. Bound navigation separately.
 page.set_default_navigation_timeout(90000)
 page.goto(Path('assets/index.html').resolve().as_uri());page.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0')
 assert page.evaluate('!!gl')
 # Actual on-air menu > archive > original long-running episode, then sequential replay of a long meeting.
 page.get_by_role('button',name="What's on").tap();page.get_by_role('button',name='All sessions').tap()
 page.get_by_role('button',name='The receipt: an old grudge').tap();assert 'settle' in page.locator('#speech').inner_text()
 page.get_by_role('button',name='Next →').tap();assert 'receipt' in page.locator('#speech').inner_text();page.get_by_role('button',name='Previous').tap();assert 'settle' in page.locator('#speech').inner_text()
 page.tap('#close');page.get_by_role('button',name="What's on").tap();page.get_by_role('button',name='All sessions').tap()
 page.get_by_role('button',name='Villains Anonymous: a longer meeting').tap()
 assert page.evaluate('scripts.longnight.length')==26
 for i in range(25):page.get_by_role('button',name='Next →').tap()
 assert 'mending evening' in page.locator('#speech').inner_text();page.get_by_role('button',name='Back to live').tap();assert page.locator('section canvas').count()==1
 # Actual typed local routing and both branch choices; ensure typed details never reach saved data.
 page.get_by_role('button',name='Ask the group').tap();secret='too much to do PRIVATE_QA_9387'
 page.locator('input').fill(secret);page.get_by_role('button',name='Find a scene').tap()
 assert 'three things' in page.locator('#speech').inner_text()
 for _ in range(3):page.get_by_role('button',name='Next →').tap()
 page.get_by_role('button',name='Make the list smaller').tap();assert 'before tomorrow' in page.locator('#speech').inner_text()
 for _ in range(3):page.get_by_role('button',name='Next →').tap()
 page.get_by_role('button',name='Another topic').tap();page.get_by_role('button',name='I need to say no').tap()
 for _ in range(3):page.get_by_role('button',name='Next →').tap()
 page.get_by_role('button',name='Ask for some space').tap();assert 'time to myself' in page.locator('#speech').inner_text()
 page.tap('#close');assert secret not in page.evaluate('JSON.stringify(save)') and secret not in page.evaluate('JSON.stringify(localStorage)')
 # Actual resident talk entry point; first/second wording unchanged, third onward persistent.
 page.evaluate('travel(3,0)')
 page.evaluate('talk(0)');assert 'speaking stick' in page.locator('section p').first.inner_text();page.tap('#close')
 page.evaluate('talk(0)');assert 'kettle' in page.locator('section p').first.inner_text();page.tap('#close')
 page.evaluate('talk(0)');assert 'fill every silence' in page.locator('section p').first.inner_text();page.tap('#close')
 page.reload();page.wait_for_function('save.talks[0]===3',timeout=60000)
 # The fourth conversation now deliberately uses the UK phase-aware reusable
 # bank. Prove persisted progress, actual current authored phase line and
 # increment rather than expecting the pre-1.0 fixed fourth catchphrase.
 expected=page.evaluate("()=>{const context=NightLife.context(lifeState,0,Date.now(),area),line=StationChatter.pick(0,3,context);if(!StationChatter.pools[context.phase].includes(line))throw Error('invalid phase line');talk(0);return line}")
 assert page.locator('section p').first.inner_text()==expected and page.evaluate('save.talks[0]===4');page.tap('#close')
 # Sound Booth shows new compatible recording IDs, old aliases retained, assets do not require external content.
 page.wait_for_function('typeof db!=="undefined" && !!db');page.evaluate('booth()')
 assert page.locator('details').count()==page.evaluate('Object.keys(scripts).length')
 page.locator('summary').filter(has_text='newarrivals').tap();assert page.get_by_text('newarrivals-0 / Vic',exact=False).count()==1
 assert page.get_by_text('chairs · 12 lines',exact=True).count()==1
 page.tap('#close');assert page.evaluate('gl.getError()')==0
 assert not errors,errors
 print('NIGHTSHIFT_DIALOGUE_BROWSER_PASS archive replay, long scene, 2 advice branches/private input, 4 persisted resident visits, existing/local recording IDs, WebGL and touch')
 browser.close()
