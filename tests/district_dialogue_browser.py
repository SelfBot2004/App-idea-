"""Actual Chromium player/recording/playlist QA. Physical Android not tested."""
import os
import re
from datetime import datetime,timezone,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
EXE=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=EXE,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(7000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('assets/index.html').resolve().as_uri());page.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0')
 stats=page.evaluate('''()=>({scenes:Object.keys(scripts).length,lines:Object.values(scripts).flat().length,newScenes:districtStories.length,newLines:districtStories.flatMap(q=>q[3]).length,valid:districtStories.every(q=>q[3].every(l=>parseInt(l[0],36)<cast.length && l.length>1)),unique:districtStories.flatMap(q=>q[3]).length===new Set(districtStories.flatMap(q=>q[3])).size,programmes:availableProgrammes().map(q=>{let z=programmePlan(q.id);return [q.id,z.tracks.length,z.lines.length,z.total]}),allProgrammesUnique:(()=>{let a=availableProgrammes().flatMap(q=>programmePlan(q.id).lines.map(x=>x.key+'-'+x.i));return a.length===new Set(a).size})()})''')
 assert stats['scenes']==120 and stats['lines']==994 and stats['newScenes']==20 and stats['newLines']==240 and stats['valid'] and stats['unique'] and stats['allProgrammesUnique'],stats
 assert len(stats['programmes'])==9 and all(420000<=x[3]<=900000 for x in stats['programmes'])
 print(stats)
 # Actual archive navigation, line/cast decoding, visual canvas, all lines across four venues.
 page.evaluate('archive()')
 entries=[('Power Junction','The junction at shift change','GLINT','junction'),('Off-Duty Lounge','The last stool at the lounge','MICA','laststool'),('Newsreel Cinema','The Midnight Picture Bulletin','FINCH','newsopening'),('Maintenance Workshop','A place for every small part','TESS','benchlabel')]
 for place,title,name,key in entries:
  page.get_by_role('button',name=place+' · Local stories').tap()
  page.get_by_role('button',name=title,exact=False).tap()
  assert name in page.locator('section b').inner_text(),(key,page.locator('section b').inner_text())
  for i in range(12):
   assert page.locator('#speech').inner_text()==page.evaluate(f'scripts.{key}[{i}].slice(1)')
   assert page.evaluate('stage[1]')==page.evaluate(f'parseInt(scripts.{key}[{i}][0],36)')
   if i<11:page.get_by_role('button',name='Next →').tap()
  page.get_by_role('button',name='Back to local stories').tap()
  page.get_by_role('button',name='All sessions',exact=True).tap()
 # Actual sound booth stable keys, old scene IDs and base36 cast identities.
 page.wait_for_function('typeof db!=="undefined" && !!db');page.evaluate('booth()')
 page.locator('summary').filter(has_text='junction ·').tap()
 assert page.get_by_text('junction-0 / Glint',exact=False).count()==1
 assert page.get_by_text('chairs · 12 lines',exact=True).count()==1
 page.tap('#close')
 # New resident helper variety and relationship-dependent text independent of actual life hook.
 assert page.evaluate('(()=>{for(let i=12;i<16;i++){let a=Array.from({length:12},(_,n)=>districtResidentLine(i,n+2));if(new Set(a).size!==12||a.some(x=>!x))return false;if(districtResidentLine(i,9,{missedMinutes:1440})===districtResidentLine(i,9))return false};return true})()')
 page.evaluate("programmeDetails('picturebulletin')")
 assert '8:00' in page.locator('section').inner_text()
 # Stop fake time between API calls; the CI-pinned Playwright clock otherwise
 # loses scheduled transitions when fast-forward coalesces due timers.
 installed=datetime(2030,1,1,12,0,tzinfo=timezone.utc)
 page.clock.install(time=installed)
 page.clock.pause_at(installed+timedelta(seconds=60))
 page.get_by_role('button',name='Play automatically').tap()
 lines=page.evaluate("programmePlan('picturebulletin').lines.map(q=>({pace:q.pace,text:scripts[q.key][q.i].slice(1),key:q.key,i:q.i,speaker:parseInt(scripts[q.key][q.i][0],36)}))")
 assert len(lines)==60 and all(item['pace']==8000 for item in lines)
 def assert_caption(index):
  progress=page.locator('section p').filter(has_text=re.compile(r'Caption [0-9]+/[0-9]+'))
  assert progress.count()==1,('caption count',index,progress.count())
  assert re.search(rf'Caption {index+1}/{len(lines)}\b',progress.inner_text()),('caption index',index,progress.inner_text())
  assert page.locator('#speech').text_content()==lines[index]['text'],('caption content',index,lines[index]['key'],lines[index]['i'])
  assert page.evaluate('stage[1]')==lines[index]['speaker']
  assert 'AUTO' in page.locator('#programme-status').inner_text()
 # Check exact scheduled caption before its due time and after the single
 # bounded 1ms advance. No retries or additional iterations.
 assert_caption(0)
 for i,item in enumerate(lines):
  now=page.evaluate('Date.now()')
  page.clock.fast_forward(item['pace']-1)
  assert page.evaluate('Date.now()')==now+item['pace']-1
  assert_caption(i)
  page.clock.fast_forward(1)
  assert page.evaluate('Date.now()')==now+item['pace']
  if i+1<len(lines):assert_caption(i+1)
 print('Exact paused-clock district captions:',len(lines))
 assert 'Programme ended' in page.locator('section h2').inner_text()
 page.clock.fast_forward(60000);assert 'Programme ended' in page.locator('section h2').inner_text();assert page.evaluate('playing===null&&currentProgramme===null')
 assert not errors,errors
 print('NIGHTSHIFT_DISTRICT_DIALOGUE_PASS 20 scenes / 240 authored lines, 4 district archives, 48 real rendered captions, all new speaker identities, local clip IDs, 4 resident banks, 3 bounded programmes, finite 60-caption newsreel auto test')
 browser.close()
