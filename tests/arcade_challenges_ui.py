"""Actual lounge walking, original timed arcade/controller/touch and local replay."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import os
from playwright.sync_api import sync_playwright

ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
checks=0
def ok(value,label):
 global checks
 assert value,label
 checks+=1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True);p.set_default_timeout(30000);p.set_default_navigation_timeout(90000)
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""
 window.externalActions=[];window.Station={profiles:()=>JSON.stringify([]),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),
 launch:(...a)=>externalActions.push(['launch',...a]),play:(...a)=>externalActions.push(['play',...a]),playChecked:(...a)=>externalActions.push(['playChecked',...a]),pick:()=>externalActions.push(['pick'])};
 """)
 p.goto((ROOT/'assets/index.html').resolve().as_uri());p.wait_for_function('!!fixedScene&&!!gl',timeout=60000)
 def ev(js,arg=None):return p.evaluate(js,arg)
 def tap(name):p.get_by_role('button',name=name,exact=True).tap()
 def press(i):ev('i=>{NightshiftNativePad.button(7,i,true);control(1/60);NightshiftNativePad.button(7,i,false);control(1/60)}',i)
 def focus(label):
  for _ in range(32):
   if ev("document.activeElement.textContent.trim()")==label:return True
   press(13)
  return False
 ev('travel(9)')
 ok(ev("points.some(q=>q.arcadeVenue&&q.name==='Arcade challenges'&&clear(q.x,q.z)&&route(player,q).length>0)"),'actual physical challenge point reachable')
 ok(ev("fixedScene.labels.some(l=>l[3]==='CHALLENGE BAY')"),'actual baked cabinet sign')
 ok(ev("!clear(2.6,.55) && clear(2.6,1.8)"),'cabinet collision separate from reachable point')
 ev("walkTo(points.find(q=>q.arcadeVenue))")
 p.get_by_role('heading',name='Off-Duty Lounge · Arcade challenges').wait_for(timeout=20000)
 ok(ev("area===9&&dlg.open"),'real player walking enters arcade panel from lounge')
 ok('No soundtrack or rhythm matching' in p.locator('section').inner_text(),'original visual skill challenge')
 fixed=datetime(2027,1,1,12,0,tzinfo=timezone.utc)
 p.clock.install(time=fixed);p.clock.pause_at(fixed+timedelta(seconds=60))
 coins=ev('save.coins');stamps=ev('save.stamps.length')
 tap('Play Pulse Gates')
 ok('Winter Lanterns' in p.locator('section').inner_text(),'season rotates from date')
 tap('Start pulse course')
 ok(p.locator('.arcade-gate.lit').count()==0,'wait phase before target')
 # Early response is ignored, then actual highlighted target selected.
 tap('Gate 1')
 p.clock.fast_forward(350)
 for n in range(12):
  gate=p.locator('.arcade-gate.lit')
  ok(gate.count()==1,'one live signal '+str(n+1))
  label=gate.inner_text()
  if n==0:
   ev('NightshiftNativePad.axes(7,0,0,0,0);control(1/60)')
   ok(focus(label),'controller can focus lit gate');press(0)
  else:tap(label)
  ok(p.locator('.arcade-gate.lit').count()==0,'response locks gate '+str(n+1))
  if n<11:p.clock.fast_forward(2200)
 p.clock.fast_forward(1850)
 ok(p.get_by_role('heading',name='Course complete').is_visible(),'pulse full timed course completes')
 day=ev('NightArcade.day()')
 ok(ev("NightArcade.best(save.arcade,'pulse',NightArcade.day()).metric")==12,'actual full run leaderboard')
 ok(ev('save.coins')==coins+2 and ev('save.stamps.length')==stamps+1,'one daily local ticket reward')
 # Replaying a complete course cannot award the daily reward again.
 tap('Replay pulse course');p.clock.fast_forward(350)
 for n in range(12):
  tap(p.locator('.arcade-gate.lit').inner_text())
  if n<11:p.clock.fast_forward(2200)
 p.clock.fast_forward(1850)
 ok(ev('save.coins')==coins+2 and ev('save.stamps.length')==stamps+1,'same day replay no duplicate award')
 ok('already collected' in p.locator('.arcade-status').inner_text(),'clear repeat reward status')
 # User actually plays courier via the real directional buttons.
 tap('Back to arcade');tap('Play Courier Circuit')
 ok(p.locator('.arcade-cell').count()==25,'5 by 5 physical route board')
 tap('Start timed circuit')
 route=ev("""()=>{const A=NightArcade,c=A.courierCourse(A.day());let pos=c.start,all=[];
 for(const end of [...c.checkpoints,c.exit]){let queue=[[pos,[]]],seen=new Set([pos]),path=null;while(queue.length){let [q,dirs]=queue.shift();if(q===end){path=dirs;break}for(const d of Object.keys(A.DIRECTIONS)){let n=A.neighbor(c,q,d);if(n!==null&&!seen.has(n)){seen.add(n);queue.push([n,[...dirs,d]])}}}if(!path)throw Error('no route');all.push(...path);pos=end}return all}""")
 ok(len(route)==16,'daily course actual shortest route')
 labels={'up':'↑ Up','left':'← Left','right':'→ Right','down':'↓ Down'}
 for i,d in enumerate(route):
  p.clock.fast_forward(100)
  if i==0:ok(focus(labels[d]),'controller focus reaches courier move');press(0)
  else:tap(labels[d])
 ok(p.get_by_role('heading',name='Circuit complete').is_visible(),'full timed circuit completion')
 best=ev("NightArcade.best(save.arcade,'courier',NightArcade.day())")
 ok(best['metric']==16 and len(best['trace'])==16,'real run trace stored with each recorded move')
 ok(ev('save.coins')==coins+4 and ev('save.stamps.length')==stamps+2,'courier one local daily ticket reward')
 before=ev('JSON.stringify(save.arcade)')
 tap('Watch my best circuit replay')
 ok('recorded move timings' in p.locator('section').inner_text(),'replay is own recorded run')
 ok(p.locator('.arcade-cell.ghost').count()==1,'actual replay marker')
 initial=int(p.locator('.arcade-cell.ghost').get_attribute('data-arcade-cell'))
 tap('Play replay');p.clock.fast_forward(best['trace'][0]['at'])
 ok(int(p.locator('.arcade-cell.ghost').get_attribute('data-arcade-cell'))==best['trace'][0]['pos'],'replay follows first actual recorded move')
 tap('Pause replay');tap('Next recorded move')
 ok(int(p.locator('.arcade-cell.ghost').get_attribute('data-arcade-cell'))==best['trace'][1]['pos'],'manual step follows second actual move')
 tap('Play replay');p.clock.fast_forward(best['elapsed']+100)
 ok('Replay complete' in p.locator('.arcade-status').inner_text(),'complete own ghost playback')
 ok(ev('JSON.stringify(save.arcade)')==before and ev('save.coins')==coins+4,'replay never writes a new score or award')
 tap('Back to arcade');tap('Local scoreboards')
 ok('Pulse Gates' in p.locator('section').inner_text() and 'Courier Circuit' in p.locator('section').inner_text(),'both actual local seasonal boards')
 ok('not online rankings or emulator achievements' in p.locator('section').inner_text(),'clearly local records')
 # Restore after full reload, no fake competitors; use the same fixed test day.
 p.reload();p.wait_for_function('!!fixedScene&&!!gl',timeout=60000);ev('arcadeScoreboards()')
 ok(ev('save.coins')==coins+4 and ev("NightArcade.board(save.arcade,'pulse',NightArcade.day()).length")>=1 and ev("NightArcade.board(save.arcade,'courier',NightArcade.day()).length")>=1,'cold reload preserves boards and tickets')
 tap('Back to arcade');tap('Play Pulse Gates');tap('Start pulse course')
 p.clock.fast_forward(350)
 ev("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
 ok(p.get_by_role('heading',name='Run stopped').is_visible(),'hidden incomplete run abandoned')
 p.clock.fast_forward(30000);ev("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
 ok(ev('save.coins')==coins+4 and ev('JSON.stringify(save.arcade)')==before,'abandoned run no history or ticket mutation')
 # Actual portrait/safe area, controls visible and no horizontal clipping.
 tap('Back to arcade');tap('Play Courier Circuit')
 p.set_viewport_size({'width':360,'height':760})
 ev("document.documentElement.style.setProperty('--native-safe-left','18px');document.documentElement.style.setProperty('--native-safe-right','22px');document.documentElement.style.setProperty('--native-safe-top','30px');document.documentElement.style.setProperty('--native-safe-bottom','36px');updateViewport()")
 rect=p.locator('dialog').bounding_box()
 ok(rect['x']>=18 and rect['x']+rect['width']<=339 and rect['y']>=30 and rect['y']+rect['height']<=725,'portrait safe insets')
 ok(ev("(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1})()"),'no horizontal clipping')
 ok(ev("[...document.querySelectorAll('.arcade-shell button')].filter(b=>!b.hidden).every(b=>b.getBoundingClientRect().height>=44)"),'44px control targets')
 ok(ev('externalActions.length===0'),'zero emulator/file actions')
 ok(not requests,requests);ok(not errors,errors)
 print('NIGHTSHIFT_ARCADE_CHALLENGES_UI_PASS',checks,'real lounge walking, full pulse/courier play, recorded replay, local persistence, controller and touch')
 b.close()
