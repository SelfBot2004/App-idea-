"""Synthetic all-eight primary cabinet assignments, exact labels/shapes, live world and gallery. No ROM/performance/device claim."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
CHECKS=0
def ok(x,msg):
 global CHECKS
 CHECKS+=1
 assert x,msg
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True)
 p.set_default_timeout(30000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""window.fixture=[];window.launches=[];window.shapes={
 'mario':[16,32,'Mario · Super Mario World','SNES-RGB5','Mario'],
 'sonic':[32,48,'Sonic · Sonic the Hedgehog 2','MD-RGB3','Sonic'],
 'pokemon':[16,16,'Pikachu · Pokémon Yellow','DMG-D0','Pikachu'],
 'pacman':[32,32,'Pac-Man · Pac-Man 2: The New Adventures','SNES-RGB5','Pac-Man'],
 'zelda':[16,24,'Link · The Legend of Zelda: A Link to the Past','SNES-RGB5','Link'],
 'streetfighter':[40,80,'Ryu · Street Fighter II Turbo','SNES-RGB5','Ryu'],
 'donkeykong':[38,40,'Donkey Kong · Donkey Kong Country','SNES-RGB5','Donkey Kong'],
 'kirby':[24,24,'Kirby · Kirby Super Star','SNES-RGB5','Kirby']};
 window.mockPreview=id=>{const p=fixture.find(q=>q.id===id),[width,height,label,palette]=shapes[id],colour=palette.endsWith('RGB5')||palette==='MD-RGB3';
 return {width,height,label,palette,grantRevision:p.grantRevision,pixels:btoa(Array.from({length:width*height},(_,i)=>String.fromCharCode(i%(colour?16:4))).join('')),rgb:colour?btoa(Array.from({length:48},(_,i)=>String.fromCharCode(i)).join('')):undefined}}
 window.Station={profiles:()=>JSON.stringify(fixture),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),updateProfile:()=>true,playChecked:(...args)=>launches.push(args),previewVerifiedSprite:id=>JSON.stringify(mockPreview(id))}""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!gl&&!!db&&!!fixedScene&&hits.length>0')
 p.evaluate("()=>{for(const g of curatedCatalog.filter(g=>g.primary)){const f=g.files[0];fixture.push({id:g.id,file:f.name,size:f.size,title:f.title,system:f.system,readable:true,source:'folder',grantRevision:'1'})}refresh()}")
 p.wait_for_function("guestWorldCache.size===8&&[...guestWorldCache.values()].every(q=>q.status!=='pending')")
 ok(p.evaluate("[...guestWorldCache.values()].every(q=>q.status==='missing'&&!q.canvas)"),'no art until explicit assignment')
 # Actual explicit save code on synthetic bridge responses (UI explicit action also tested below).
 for q in p.evaluate("fixture.map(q=>q.id)"):
  result=p.evaluate("id=>new Promise(resolve=>saveGuestSprite(profileFor(id),mockPreview(id),(ok,message)=>resolve({ok,message})))",q)
  ok(result['ok'],q+' explicit verified local assignment')
 p.wait_for_function("guestWorldCache.size===8&&[...guestWorldCache.values()].every(q=>q.status==='ready')")
 ok(p.evaluate("[...guestWorldCache.values()].every(q=>q.canvas.width===shapes[q.id][0]&&q.canvas.height===shapes[q.id][1]&&q.speaker===shapes[q.id][4])"),'every exact primary shape and identity')
 ok(p.evaluate("guestWorldCache.size===8&&guestWorldCache.get('streetfighter').canvas.height===80"),'bounded 80-high Ryu canvas')
 ok(p.evaluate("""()=>{const social=guestWorldSocialPoints();return hits.every(h=>points.includes(h[4])||actors.includes(h[4])||(h[4].guestSocial&&social.includes(h[4])&&guestSocialVisible.some(v=>v.e.id===h[4].guestIdentity.id)))}"""),'only visible assigned local guest social hits added')
 ok(p.evaluate("""()=>{const a=guestWorldSocialPoints();return a.length===8&&new Set(a.map(p=>p.guestIdentity.id)).size===8&&a.every((q,i)=>!points.includes(q)&&!actors.includes(q)&&clear(q.x,q.z)&&a.every((r,j)=>i===j||dist(q,r)>1.5))}"""),'all eight distinct clear guest approaches on actual current socket bank')
 p.evaluate("game('streetfighter','Street Fighter II Turbo')")
 for name in ['Verified local game sprite','Verify and preview local sprite','Use Ryu in guest meetings']:
  p.get_by_role('button',name=name).tap()
 p.get_by_text('Ryu portrait saved for this linked ROM revision.').wait_for()
 ok(p.locator('canvas[aria-label*="Ryu"]').count()>=1,'Ryu exact preview UI')
 p.locator('#close').tap()
 p.evaluate("fixture.find(x=>x.id==='streetfighter').grantRevision='2';refresh()")
 p.wait_for_function("guestWorldCache.get('streetfighter')?.status==='missing'")
 ok(p.evaluate("!guestWorldCache.get('streetfighter')?.canvas"),'changed Ryu grant hides art')
 p.evaluate("fixture.find(x=>x.id==='kirby').readable=false;refresh()")
 p.wait_for_function("!guestWorldCache.has('kirby')")
 ok(p.evaluate("!powerActive('kirby')&&!guestWorldSocialPoints().some(q=>q.guestIdentity.id==='kirby')"),'revoked Kirby socket and social interaction absent')
 p.evaluate("travel(6);collectionShelf()")
 p.get_by_role('button',name='Guest gallery',exact=False).first.tap()
 p.wait_for_function("!!document.querySelector('dialog[open]')")
 ok('guest gallery' in p.locator('section h2').inner_text().lower(),'actual Flat 07 gallery opens')
 ok(not errors,str(errors));ok(not net,str(net));ok(p.evaluate('launches.length===0'),'no emulator launch inferred')
 print('NIGHTSHIFT_ROSTER_WORLD_PASS',CHECKS,'all eight exact synthetic sprite identities + actual world/gallery + stale/revoke and device-independent tests')
 b.close()
