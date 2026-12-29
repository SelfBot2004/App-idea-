from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':800,'height':360},has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('assets/index.html').resolve().as_uri())
 page.wait_for_timeout(350)
 page.screenshot(path='out/hub.png')
 page.tap('#enter')
 page.wait_for_selector('#speech',timeout=3000)
 page.get_by_text('Ask the group').tap()
 page.locator('input').fill('my game')
 page.get_by_text('Find a scene').tap()
 for i in range(3):page.get_by_text('Next →').tap()
 page.get_by_text('Fix one detail').tap()
 assert 'picture' in page.inner_text('#speech')
 page.tap('#close')
 page.evaluate('go(doors[4])')
 page.wait_for_selector('input[type=file]',timeout=5000)
 assert page.locator('details').count()==17
 print(errors)
 assert not errors
 page.set_input_files('input[type=file]', 'out/hub.png')
 page.get_by_text('0 files saved').wait_for(timeout=3000)
 page.tap('#close')
 page.evaluate('join(1)')
 assert page.locator('section canvas').count()==1
 assert page.evaluate("rooms.every((keys,i)=>keys.every(k=>scripts[k].every(s=>cast[s[0]])))")
 assert not errors,errors
