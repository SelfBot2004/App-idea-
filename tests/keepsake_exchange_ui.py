"""Real WebGL shelf path with explicit pre-earned local station fixture, no ROM."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(90000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""if(!localStorage.night2){localStorage.night2=JSON.stringify({coins:12,stamps:['room8','room6'],visits:[8,6],coat:3});localStorage.setItem('nightshift-discoveries-v1',JSON.stringify({schema:1,found:['route-tag'],placed:['route-tag'],lantern:'amber'}))}""")
 p.goto((ROOT/'assets/index.html').resolve().as_uri());p.wait_for_function('!!fixedScene&&!!gl')
 def tap(name):p.get_by_role('button',name=name,exact=True).first.tap()
 def flat():
  tap('Map');p.get_by_role('button',name='Flat 07',exact=False).first.tap();tap('Express');assert p.evaluate('area===6')
 def shelf():
  assert p.evaluate("""(()=>{const q=points.find(q=>q.name==='Collection shelf');return clear(q.x,q.z)&&route(player,q).length>0})()""")
  p.evaluate("walkTo(points.find(q=>q.name==='Collection shelf'))")
  p.wait_for_function('!paths.length&&!target&&dlg.open',timeout=90000)
  assert p.locator('dialog h2').inner_text()=='Flat 07 · Collection shelf'
 assert p.evaluate('save.coins')==12
 flat()
 p.evaluate('collectionShelf()')
 assert p.get_by_role('button',name='Exchange 3 tickets').count()==0
 p.tap('#close')
 before=p.evaluate('fixedScene.data.length')
 shelf();p.set_viewport_size({'width':360,'height':800})
 assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+2")
 p.get_by_role('button',name='Exchange 3 tickets').tap()
 assert p.evaluate("save.coins===9&&StationKeepsakeExchange.owned(save)&&keepsakeLifetimeTickets()===12")
 assert p.get_by_role('button',name='Exchange 3 tickets').count()==0
 assert 'No repeat charge' in p.locator('dialog section').inner_text()
 assert p.evaluate('fixedScene.data.length')>before
 assert p.evaluate("discoveryFound('route-tag')&&discoveryPlaced('route-tag')")
 p.set_viewport_size({'width':920,'height':414});p.tap('#close')
 p.evaluate('wardrobe()')
 assert p.get_by_role('button',name='✓ Mint').is_enabled()
 p.tap('#close')
 print('pre reload',p.evaluate("({coins:save.coins,id:save.keepsakeExchange,diskCoins:JSON.parse(localStorage.night2).coins,diskId:JSON.parse(localStorage.night2).keepsakeExchange,placed:discoveryPlaced('route-tag')})"),flush=True)
 p.reload();p.wait_for_function('!!fixedScene&&!!gl')
 post=p.evaluate("({coins:save.coins,id:save.keepsakeExchange,diskCoins:JSON.parse(localStorage.night2).coins,diskId:JSON.parse(localStorage.night2).keepsakeExchange,placed:discoveryPlaced('route-tag')})")
 print('post reload',post,flush=True)
 assert post['coins']==9 and post.get('id')=='moon-clock-v1' and post['placed'],post
 flat();shelf()
 assert p.get_by_role('button',name='Exchange 3 tickets').count()==0
 assert not errors,errors
 b.close()
 print('NIGHTSHIFT_KEEPSAKE_EXCHANGE_UI_PASS physical shelf path, remote denial, mobile panel, one-time atomic exchange, rendered ornament, unchanged discovery and wardrobe, reload')
