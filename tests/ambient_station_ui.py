"""Actual concourse renderer; no remote services or game activity."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1]))
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(90000);errors=[];network=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.goto((ROOT/'assets/index.html').resolve().as_uri())
 p.wait_for_function('!!fixedScene&&!!gl&&ambientStationStats().drawn>0',timeout=90000)
 print('initial',p.evaluate('ambientStationStats()'),flush=True)
 stats=p.evaluate("""(()=>{
  const count=points.length,actorCount=actors.length,prior=JSON.stringify(save),hitCount=hits.length
  // Use actual render stream and actual geometry at fixed UK morning.
  resetMesh();streamSize=0;streaming=true
  ambientStationRender(Date.UTC(2026,0,2,9))
  streaming=false
  return {stats:ambientStationStats(),occlusion:ambientGuestOccluders().every(q=>clear(q.x,q.z)&&q.height===1.65)&&ambientGuestOccluders().length===ambientStationStats().drawn,same:points.length===count&&actors.length===actorCount&&JSON.stringify(save)===prior&&hits.length===hitCount,low:renderLowEnd}
 })()""")
 assert stats['same'] and stats['occlusion'],stats
 assert stats['stats']['planned']==4 and stats['stats']['drawn']==(2 if stats['low'] else 4),stats
 assert 0<stats['stats']['vertices']<12000,stats
 p.emulate_media(reduced_motion='reduce')
 p.wait_for_function('renderReduce.matches&&ambientStationStats().drawn===1',timeout=90000)
 reduced=p.evaluate('ambientStationStats()')
 assert 0<reduced['vertices']<3000,reduced
 assert p.evaluate("""ambientStationPlans.every(q=>{const a=StationAmbient.position(q,1,true),b=StationAmbient.position(q,100,true);return a.x===b.x&&a.z===b.z&&!a.walk})""")
 assert p.evaluate('!points.some(q=>q.ambientPassenger)&&!actors.some(q=>q.ambientPassenger)')
 p.evaluate('travel(9)')
 p.wait_for_function('area===9&&ambientStationStats().drawn===0',timeout=90000)
 assert p.evaluate('ambientStationStats().planned===0&&ambientGuestOccluders().length===0')
 assert not errors,errors
 assert not network,network
 b.close();print('NIGHTSHIFT_AMBIENT_UI_PASS real WebGL mesh; initial',stats,'reduced',reduced,'no mutation, hit targets, or external requests')
