"""Original 3D GTA lounge art from synthetic metadata only, no game content."""
from pathlib import Path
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
 p=b.new_page(viewport={'width':780,'height':360},has_touch=True);p.set_default_timeout(60000)
 errors=[];net=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 p.add_init_script("""window.mockProfiles=[];window.actions=[];window.profileCalls=0;window.Station={profiles:()=>{profileCalls++;return JSON.stringify(mockProfiles)},titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),pick:()=>actions.push('pick'),launch:()=>actions.push('launch'),play:()=>actions.push('play'),previewVerifiedSprite:()=>actions.push('sprite')}""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene&&!!gl')
 def ev(s):return p.evaluate(s)
 def tap(s):p.get_by_role('button',name=s,exact=True).tap()
 ev('travel(9)')
 ok(ev('gtaLoungeCurrentPoints().length===0&&gtaLoungeRendered===0'),'empty local library no 3D guest')
 ev("""for(const g of curatedCatalog)for(const [i,f] of g.files.entries())mockProfiles.push({id:g.id+'-'+i,title:f.title,file:f.name,size:f.size,system:f.system,source:'folder',grantRevision:'1',readable:true});refresh()""")
 ok(ev('getPowerRoms().length===8&&gtaLoungeCurrentPoints().length===0'),'default eight and inactive optional titles')
 ev("""const c0=profileFor('gta-0'),c1=profileFor('gta-1');setPowerPreference(c0.id,powerIdentity(c0),true);setPowerPreference(c1.id,powerIdentity(c1),true)""")
 p.wait_for_function('gtaLoungeRendered===2')
 ok(ev("gtaLoungeCurrentPoints().length===2&&gtaLoungeCurrentPoints().every(q=>clear(q.x,q.z)&&clear(q.bodyX,q.bodyZ)&&route(player,q).length>0)"),'two real reachable standing/approach points')
 ok(ev("gtaLoungeCurrentPoints().every(q=>points.filter(p=>!p.gtaVisitor).every(p=>dist(q,p)>1.2))"),'no overlap with other interaction points')
 ok(ev("gtaLoungeCurrentPoints().every(q=>Math.hypot(q.x-q.bodyX,q.z-q.bodyZ)>.8)"),'approach separate from physical model')
 # Distant characters remain visibly present and physically touchable without
 # overlapping permanent name plates. The HUD and badge appear on approach.
 ok(ev("""()=>{const drawn=[],original=badge;try{badge=(u,v,text,...a)=>{drawn.push(text);return original(u,v,text,...a)};paintMarkers();return gtaLoungeCurrentPoints().every(q=>dist(player,q)>2.7&&hits.some(h=>h[4]===q)&&!drawn.includes(q.name))}finally{badge=original}}"""),'distant 3D visitors retain model/point hits but no overlapping name labels')

 # Observe real streamed geometry generation, not a simulated sprite or marker.
 ev("""window.modelProbe=[];window.realPreset=drawStationHumanPreset;drawStationHumanPreset=(...a)=>{let size=streamSize;const r=realPreset(...a);modelProbe.push([a[0],streamSize-size,r]);if(modelProbe.length>16)modelProbe.shift();return r}""")
 p.wait_for_function("modelProbe.some(q=>q[0]==='field-visitor'&&q[1]>0&&q[2])&&modelProbe.some(q=>q[0]==='casual-visitor'&&q[1]>0&&q[2])")
 ok(True,'both real original 3D presets stream nonzero mesh geometry')
 ev('drawStationHumanPreset=realPreset')
 ok(ev("gtaLoungeCurrentPoints().every(q=>q.gtaKey===GTAGuest.key(profileFor(q.gtaId)))"),'exact current metadata binding')
 ev("gtaLoungeCurrentPoints()[0].action()")
 ok(ev('!dlg.open'),'remote physical direct action rejected')
 # Raw touch on model area projected from actual mesh position.
 location=p.evaluate("""()=>{const q=gtaLoungeCurrentPoints().find(q=>q.gtaName==='Huang Lee');for(const h of hits.filter(h=>h[4]===q)){for(const ax of [.25,.5,.75])for(const ay of [.25,.5,.75]){const u=h[0]+(h[2]-h[0])*ax,v=h[1]+(h[3]-h[1])*ay;if(u<0||u>width||v<0||v>height)continue;const top=hits.findLast(r=>u>=r[0]&&u<=r[2]&&v>=r[1]&&v<=r[3]);if(top?.[4]===q&&document.elementFromPoint(u/ratio,v/ratio)===glass)return [u/ratio,v/ratio]}}return null}""")
 ok(location is not None,'real model/point hit visible')
 p.touchscreen.tap(*location);p.wait_for_function("dlg.open&&body.textContent.includes('original artistic 3D wardrobe interpretations')")
 ok(ev("area===9&&dist(player,gtaLoungeCurrentPoints()[0])<=1.22"),'actual walking to visitor, no teleport')
 ok(ev("guestAvailableScenes('gta-0').map(s=>s.id).join(',')==='gta-huang,gta-huang-window'"),'exact two Huang scenes')
 p.locator('[data-guest-scene="gta-huang"]').tap();tap('Read manually')
 ok(p.locator('#guest-speaker').inner_text()=='Huang Lee','actual linked dialogue')
 p.tap('#close')
 # Real walk to the other interaction and physical controller A.
 ev("walkTo(gtaLoungeCurrentPoints().find(q=>q.gtaName==='Victor Vance'),false)")
 p.wait_for_function("!paths.length&&!target&&dist(player,gtaLoungeCurrentPoints().find(q=>q.gtaName==='Victor Vance'))<=1.0")
 ev("NightshiftNativePad.axes(7,0,0,0,0);control(1/60);NightshiftNativePad.button(7,0,true);control(1/60);NightshiftNativePad.button(7,0,false);control(1/60)")
 p.wait_for_function("dlg.open&&body.textContent.includes('original artistic 3D wardrobe interpretations')")
 ok(ev("guestAvailableScenes('gta-1').map(s=>s.id).join(',')==='gta-vic,gta-vic-workbench'"),'actual controller access exact Victor visits')
 p.locator('[data-guest-scene="gta-vic-workbench"]').tap();tap('Read manually')
 ok(p.locator('#guest-speaker').inner_text()=='Victor Vance','actual Victor dialogue')
 ev("mockProfiles.find(q=>q.id==='gta-1').readable=false")
 tap('Next caption →')
 ok(p.locator('section h2').inner_text()=='Guest meeting unavailable','revoked current grant stops dialogue')
 p.tap('#close');p.wait_for_function("gtaLoungeRendered===1")
 ok(ev("!gtaLoungeCurrentPoints().some(q=>q.gtaId==='gta-1')&&!hits.some(h=>h[4]?.gtaId==='gta-1')"),'revoked grant removes 3D model and point/hits')
 # Revoke while walking, with old exact point action retained by test.
 ev("window.staleGTA=gtaLoungeCurrentPoints()[0];walkTo(staleGTA);mockProfiles.find(q=>q.id==='gta-0').grantRevision='2';refresh()")
 ok(ev("gtaLoungeCurrentPoints().length===0&&!target&&!paths.length"),'revision change removes old point and aborts stale walk')
 p.wait_for_function('gtaLoungeRendered===0')
 ev("staleGTA.action()")
 ok(ev('!dlg.open'),'stale saved callback cannot re-open')
 # Re-feature new revision; then simulate raw revoked provider metadata without
 # explicitly refreshing to prove room-visible bounded periodic revalidation.
 ev("let a=profileFor('gta-0');setPowerPreference(a.id,powerIdentity(a),true)")
 p.wait_for_function('gtaLoungeRendered===1')
 ev("mockProfiles.find(q=>q.id==='gta-0').readable=false")
 p.wait_for_function("gtaLoungeRendered===0&&gtaLoungeCurrentPoints().length===0",timeout=15000)
 ok(True,'bounded visible-room refresh detects revocation')
 ev("travel(8)")
 ok(ev('gtaLoungeCurrentPoints().length===0'),'no GTA bodies or points in Junction')
 ok(ev('actions.length===0'),'no native launch/file/ROM extraction actions')
 ok(not errors,errors);ok(not net,net)
 print('NIGHTSHIFT_GTA_LOUNGE_WORLD_PASS',checks,'actual 3D mesh streaming, walk/touch/native controller, exact grant revision or revocation cleanup')
 b.close()
