"""Safe landscape play: actual touch positions, gamepad bridge and timed courses."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import os
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
checks=0
def ok(v,label):
 global checks
 assert v,label
 checks+=1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':780,'height':360},has_touch=True)
 p.set_default_timeout(60000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl')
 p.evaluate("document.documentElement.style.setProperty('--native-safe-left','20px');document.documentElement.style.setProperty('--native-safe-right','20px');document.documentElement.style.setProperty('--native-safe-top','22px');document.documentElement.style.setProperty('--native-safe-bottom','28px');updateViewport();travel(9);arcadePulse()")
 fixed=datetime(2027,1,1,12,0,tzinfo=timezone.utc)
 p.clock.install(time=fixed);p.clock.pause_at(fixed+timedelta(seconds=60))
 def tap(label):
  p.get_by_role('button',name=label,exact=True).tap()
 def real_tap(loc):
  q=loc.bounding_box();assert q
  x=q['x']+q['width']/2;y=q['y']+q['height']/2
  ok(p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.closest("button")?.textContent',[x,y])==loc.inner_text(),'actual hit on visible button')
  p.touchscreen.tap(x,y)
 def press(i):
  p.evaluate('i=>{NightshiftNativePad.button(7,i,true);control(1/60);NightshiftNativePad.button(7,i,false);control(1/60)}',i)
 def visible(mode):
  ok(p.evaluate("""mode=>{const d=dlg.getBoundingClientRect(),root=document.querySelector('.arcade-shell'),s='.arcade-live,.arcade-score,.arcade-meter,.arcade-status,'+(mode==='pulse'?'.arcade-gates':'.arcade-circuit,.arcade-directions');return dlg.scrollTop===0&&[...root.querySelectorAll(s)].every(e=>{let r=e.getBoundingClientRect();return r.top>=d.top&&r.bottom<=d.bottom&&r.left>=d.left&&r.right<=d.right})&&[...root.querySelectorAll(mode==='pulse'?'.arcade-gate':'.arcade-directions button')].every(e=>{let r=e.getBoundingClientRect();return r.height>=44&&r.width>=44&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})}""",mode),'all board/timer/status/44px touch targets visible without scroll')
 for w,h in [(780,360),(960,440)]:
  p.set_viewport_size({'width':w,'height':h})
  p.evaluate('updateViewport();arcadePulse()')
  tap('Start pulse course');visible('pulse')
  p.clock.fast_forward(350)
  for n in range(12):
   gate=p.locator('.arcade-gate.lit');ok(gate.count()==1,'visible signal')
   if n==0:
    p.evaluate('NightshiftNativePad.axes(7,0,0,0,0);control(1/60)')
    for _ in range(8):
     if p.evaluate("document.activeElement.classList.contains('lit')"):break
     press(13)
    ok(p.evaluate("document.activeElement.classList.contains('lit')"),'D-pad focus reaches signal');press(0)
   else:real_tap(gate)
   if n<11:p.clock.fast_forward(2200)
  p.clock.fast_forward(1850)
  ok(p.get_by_role('heading',name='Course complete').is_visible(),'complete Pulse')
  p.evaluate('arcadeCourier()');tap('Start timed circuit');visible('courier')
  path=p.evaluate("""()=>{const A=NightArcade,c=A.courierCourse(A.day());let pos=c.start,out=[];for(const end of [...c.checkpoints,c.exit]){let q=[[pos,[]]],seen=new Set([pos]);while(q.length){let [p,dirs]=q.shift();if(p===end){out.push(...dirs);break}for(const d of Object.keys(A.DIRECTIONS)){let n=A.neighbor(c,p,d);if(n!==null&&!seen.has(n)){seen.add(n);q.push([n,[...dirs,d]])}}}pos=end}return out}""")
  for i,d in enumerate(path):
   p.clock.fast_forward(100);visible('courier')
   move=p.locator('[data-arcade-direction="'+d+'"]')
   if i==0:
    for _ in range(8):
     if p.evaluate('document.activeElement.dataset.arcadeDirection')==d:break
     press(13)
    ok(p.evaluate('document.activeElement.dataset.arcadeDirection')==d,'D-pad focus reaches direction');press(0)
   else:real_tap(move)
  ok(p.get_by_role('heading',name='Circuit complete').is_visible(),'complete Courier')
  ok(p.locator('.arcade-shell[data-running]').count()==0,'finish restores ordinary navigation')
 ok(not errors,errors)
 print('NIGHTSHIFT_ARCADE_SAFE_PLAY_PASS',checks,'two safe landscape sizes; complete touch and controller courses without scrolling')
 b.close()
