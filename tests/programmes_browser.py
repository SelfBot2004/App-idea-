"""Real Chromium WebView analogue; timed playback is accelerated by Playwright clock."""
import os
import re
from datetime import datetime,timezone,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
exe=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(30000);page.set_default_navigation_timeout(90000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('assets/index.html').resolve().as_uri());page.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0',timeout=60000)
 assert page.evaluate('!!gl')
 stats=page.evaluate('''sessionProgrammes.map(p=>{const q=programmePlan(p.id);const ids=q.lines.map(x=>x.key+'-'+x.i);return {id:p.id,n:q.lines.length,scenes:q.tracks.length,total:q.total,unique:ids.length===new Set(ids).size,existing:q.lines.every(x=>scripts[x.key][x.i]),continuous:q.lines.every((x,i)=>i===0?x.start===0:x.start===q.lines[i-1].start+q.lines[i-1].pace)}})''')
 assert len(stats)==6
 assert page.evaluate('(()=>{const k=sessionProgrammes.flatMap(p=>programmePlan(p.id).lines.map(x=>x.key+"-"+x.i));return k.length===new Set(k).size})()')
 assert all(5<=a['scenes']<=10 and 420000<=a['total']<=900000 and a['unique'] and a['existing'] and a['continuous'] for a in stats),stats
 print(stats)
 page.get_by_role('button',name="What's on").tap()
 page.get_by_role('button',name='Extended sessions').tap()
 page.get_by_role('button',name='Putting old scores to bed',exact=False).tap()
 assert '7 scenes' in page.locator('section').inner_text()
 page.get_by_role('button',name='Read manually').tap()
 assert 'settle' in page.locator('#speech').inner_text()
 page.get_by_role('button',name='Next caption →').tap()
 assert 'receipt' in page.locator('#speech').inner_text()
 page.get_by_role('button',name='Previous caption').tap()
 assert 'settle' in page.locator('#speech').inner_text()
 page.get_by_role('button',name='Next scene',exact=True).tap()
 assert 'cheated' in page.locator('#speech').inner_text()
 page.get_by_role('button',name='Previous scene',exact=True).tap()
 assert 'settle' in page.locator('#speech').inner_text()
 # Existing line IDs preserved: actual local imported silent test fixture, no downloaded material.
 page.wait_for_function('typeof db!=="undefined" && !!db')
 page.evaluate("""() => new Promise((resolve,reject)=>{
 let buf=new ArrayBuffer(8044),v=new DataView(buf),str=(at,s)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
 str(0,'RIFF');v.setUint32(4,8036,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);str(36,'data');v.setUint32(40,8000,true);new Uint8Array(buf,44).fill(128);
 let t=db.transaction('clips','readwrite');t.objectStore('clips').put(new Blob([buf],{type:'audio/wav'}),'receipt-0');t.oncomplete=resolve;t.onerror=reject
 })""")
 page.get_by_role('button',name='Next caption →').tap();page.get_by_role('button',name='Previous caption').tap()
 page.get_by_text('receipt-0 · ORIGINAL CLIP').wait_for()
 assert page.evaluate('playing instanceof Audio')
 # Auto schedule with accelerated clock and bounded stop, including pause/hide behavior.
 # Keep fake time stopped between API calls. A running fake clock leaks real
 # CI/browser scheduling time into new caption timers (fast_forward fires any
 # due timer only once per jump, and can start the following timer late).
 installed=datetime(2030,1,1,12,0,tzinfo=timezone.utc)
 page.clock.install(time=installed)
 page.clock.pause_at(installed+timedelta(seconds=60))
 page.get_by_role('button',name='Start auto').tap()
 page.clock.fast_forward(8001)
 assert 'receipt' in page.locator('#speech').inner_text()
 page.get_by_role('button',name='Pause auto').tap()
 held=page.locator('#speech').inner_text()
 page.clock.fast_forward(20000)
 assert held==page.locator('#speech').inner_text()
 page.get_by_role('button',name='Resume auto').tap()
 page.clock.fast_forward(8001)
 assert held!=page.locator('#speech').inner_text()
 # Visibility-change simulation invokes real listener and stops even pending timer.
 page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
 assert 'PAUSED' in page.locator('#programme-status').inner_text()
 held=page.locator('#speech').inner_text()
 page.clock.fast_forward(24000)
 page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
 page.clock.fast_forward(20000);assert held==page.locator('#speech').inner_text()
 # Switching scenes and close/back must cancel timers, no autoplay outside programme.
 page.get_by_role('button',name='Resume auto').tap();page.tap('#close')
 page.clock.fast_forward(30000);assert not page.locator('dialog').is_visible()
 page.evaluate("startProgramme('closing','auto')")
 # Complete all chapters at scheduled pace (same timers, fast-forward one by one).
 lines=page.evaluate("programmePlan('closing').lines.map(q=>({pace:q.pace,text:scripts[q.key][q.i].slice(1),key:q.key,i:q.i}))")
 def assert_caption(index):
  progress=page.locator('section p').filter(has_text=re.compile(r'Caption [0-9]+/[0-9]+'))
  assert progress.count()==1,('caption count',index,progress.count())
  assert re.search(rf'Caption {index+1}/{len(lines)}\b',progress.inner_text()),('caption index',index,progress.inner_text())
  assert page.locator('#speech').text_content()==lines[index]['text'],('caption content',index,lines[index]['key'],lines[index]['i'])
  assert 'AUTO' in page.locator('#programme-status').inner_text()
 # Precisely verify no early transition and each expected caption at its due
 # time, including the last caption itself. One finite loop; no retries.
 assert_caption(0)
 for i,item in enumerate(lines):
  now=page.evaluate('Date.now()')
  page.clock.fast_forward(item['pace']-1)
  assert page.evaluate('Date.now()')==now+item['pace']-1
  assert_caption(i)
  page.clock.fast_forward(1)
  assert page.evaluate('Date.now()')==now+item['pace']
  if i+1<len(lines):assert_caption(i+1)
 print('Exact paused-clock scheduled captions:',len(lines))
 assert 'Programme ended' in page.locator('section h2').inner_text()
 page.clock.fast_forward(60000);assert 'Programme ended' in page.locator('section h2').inner_text()
 assert page.evaluate('playing===null && currentProgramme===null')
 page.get_by_role('button',name='Choose another programme').tap()
 page.get_by_role('button',name='Back to all sessions').tap()
 page.get_by_role('button',name='Facing problems',exact=False).tap()
 assert page.locator('#speech').count()==1 and page.locator('#programme-progress').count()==0
 page.tap('#close')
 assert not errors,errors
 print('NIGHTSHIFT_PROGRAMMES_BROWSER_PASS 6 themed bounded programmes; original clip lookup; real touch manual/next/back; timed advance/pause/visibility/close, complete finite closing programme; standard archive unaffected')
 browser.close()
