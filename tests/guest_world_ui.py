"""Actual WebGL hall + projected 2D guest portraits using synthetic fixture pixels.
No real sprites, ROM data, native device or emulator claims."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
PROOF=Path(os.environ.get('NIGHTSHIFT_GUEST_WORLD_PROOF','/tmp/nightshift-guest-world-proof'));PROOF.mkdir(parents=True,exist_ok=True)
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(x,label):
 global checks
 checks+=1
 assert x,label

FIXTURE="""window.fixture=[
 {id:'mario-land',file:'Super Mario Land (World) (Rev 1).gb',title:'Super Mario Land',size:65536,readable:true,source:'folder',system:'Game Boy',grantRevision:'1'},
 {id:'sonic1',file:'Sonic The Hedgehog (USA, Europe).md',title:'Sonic the Hedgehog',size:524288,readable:true,source:'folder',system:'Mega Drive / Genesis',grantRevision:'1'},
 {id:'yellow',file:'Pokemon - Yellow Version - Special Pikachu Edition (USA, Europe) (CGB+SGB Enhanced).gb',title:'Pokémon Yellow',size:1048576,readable:true,source:'folder',system:'Game Boy',grantRevision:'1'}];
 window.launches=[];
 window.mockPreview=id=>{
  const p=fixture.find(q=>q.id===id),sonic=p.file.includes('.md'),yellow=p.file.includes('Yellow');
  const label=sonic?'Sonic · Sonic the Hedgehog':yellow?'Pikachu · Pokémon Yellow':'Mario · Super Mario Land (World) (Rev 1)';
  return {width:sonic?32:16,height:sonic?40:16,label,palette:sonic?'MD-RGB3':yellow?'DMG-D0':'DMG-E4',
   pixels:btoa(Array.from({length:sonic?1280:256},(_,i)=>String.fromCharCode(i%(sonic?16:4))).join('')),
   rgb:sonic?btoa(Array.from({length:48},(_,i)=>String.fromCharCode((i*17)%256)).join('')):undefined,grantRevision:p.grantRevision};
 };
 window.Station={profiles:()=>JSON.stringify(fixture),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),
 handlers:()=>JSON.stringify([]),updateProfile:()=>true,playChecked:(id,rev)=>launches.push([id,rev]),
 previewVerifiedSprite:id=>JSON.stringify(mockPreview(id))};"""

def boot(browser,reduced='no-preference'):
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True,reduced_motion=reduced)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.set_default_timeout(65000);p.add_init_script(FIXTURE)
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!gl&&!!db&&!!fixedScene&&hits.length>0')
 p.wait_for_function("guestWorldCache.size===3&&[...guestWorldCache.values()].every(q=>q.status!=='pending')")
 return p,errors,net
def ready(p,id):
 p.wait_for_function("id=>guestWorldCache.get(id)?.status==='ready'",arg=id)
def close(p):
 if p.evaluate('dlg.open'):p.locator('#close').tap()
def save_via_ui(p,id,speaker):
 close(p);p.evaluate("id=>game(id,profileFor(id).title)",id)
 p.get_by_role('button',name='Verified local game sprite').tap()
 p.get_by_role('button',name='Verify and preview local sprite').tap()
 p.get_by_role('button',name='Use '+speaker+' in guest meetings').tap()
 p.get_by_text(speaker+' portrait saved for this linked ROM revision.').wait_for()
 close(p);ready(p,id)
def save_fixture(p,id):
 return p.evaluate("""id=>new Promise(resolve=>saveGuestSprite(profileFor(id),mockPreview(id),(ok,message)=>resolve({ok,message})))""",id)['ok']
def no_ready(p,id):
 p.wait_for_function("id=>!guestWorldCache.has(id)||guestWorldCache.get(id).status==='missing'",arg=id)
def actual_guest_draws(p):
 return p.evaluate("window.guestDraws||[]")

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p,errors,net=boot(b)
 ok(p.evaluate("getPowerRoms().map(q=>q[0]).join(',')==='mario-land,sonic1,yellow'"),'three exact supported local titles in bank')
 ok(p.evaluate("guestWorldCache.size===3&&[...guestWorldCache.values()].every(q=>q.status==='missing'&&!q.canvas)"),'no art before explicit user assignment')
 # Verify that actual projected Canvas2D draw calls source only the decoded
 # assignment canvases, not any other guessed or substituted artwork.
 p.evaluate("""()=>{window.guestDraws=[];const original=pen.drawImage.bind(pen);
  pen.drawImage=function(src,...args){
   const e=[...guestWorldCache.values()].find(q=>q.canvas===src);
   if(e){guestDraws.push({id:e.id,speaker:e.speaker,args});if(guestDraws.length>80)guestDraws.shift()}
   return original(src,...args)
  }}""")
 for id,speaker in [('mario-land','Mario'),('sonic1','Sonic'),('yellow','Pikachu')]:save_via_ui(p,id,speaker)
 ok(p.evaluate("[...guestWorldCache.values()].every(q=>q.status==='ready'&&q.rev==='1'&&q.canvas.width<=64&&q.canvas.height<=64)"),'exact revision verified per explicitly assigned record')
 # The mock stripes and palette are synthetic, never actual game sprite art.
 expected=[0,0,0,0,153,153,153,255,85,85,85,255,0,0,0,255]
 ok(p.evaluate("Array.from(guestWorldCache.get('mario-land').canvas.getContext('2d').getImageData(0,0,4,1).data)")==expected,'assigned synthetic pixels kept exact, including transparency')
 ok(p.evaluate("guestWorldCache.get('sonic1').canvas.width===32&&guestWorldCache.get('sonic1').canvas.height===40"),'non-square sprite aspect preserved')
 # A wider hall need not fit every guest in the first camera view. Walk to
 # each real socket in turn and prove the actual WebGL overlay draw.
 for id in ['mario-land','sonic1','yellow']:
  if not p.evaluate("id=>guestDraws.some(q=>q.id===id)",id):
   p.evaluate("id=>{const a=guestWorldCache.get(id).anchor;for(const off of [1.73,2.4,1,3]){const q={x:a.approachX+a.fx*off-a.rx*1.45,z:a.approachZ+a.fz*off-a.rz*1.45};if(!clear(q.x,q.z))continue;walkTo(q,false);for(let i=0;i<500&&paths.length;i++)control(1/30);camera(1);render();paintMarkers();if(guestWorldVisible(t).some(q=>q.e.id===id))break}}",id)
  p.wait_for_function("id=>guestDraws.some(q=>q.id===id)",arg=id)
 ok(all(len(q['args'])==4 and q['args'][2]>0 and q['args'][3]>0 for q in actual_guest_draws(p)),'actual projected bitmap draws have finite positive bounds')
 ok(p.evaluate("""()=>{const social=guestWorldSocialPoints();return hits.every(h=>points.includes(h[4])||actors.includes(h[4])||(h[4].guestSocial&&social.includes(h[4])&&guestSocialVisible.some(v=>v.e.id===h[4].guestIdentity.id)))}"""),'only actual visible assigned guests contribute new local social hits')
 ok(p.evaluate("guestWorldSocialPoints().every(q=>!points.includes(q)&&!actors.includes(q)&&clear(q.x,q.z))"),'social approaches never mutate static points, actors or collision geometry')
 ok(p.evaluate("""()=>{const samples=[];for(const e of guestWorldCache.values())for(let t=0;t<120;t+=.25){
  const q=guestWorldPosition(e,t);if(!q||!clear(q.x,q.z))return false;
  const socket=points.find(p=>p.romId===e.id);if(!socket)return false;const a=e.anchor,dx=q.x-socket.x,dz=q.z-socket.z;const forward=dx*a.fx+dz*a.fz,side=dx*a.rx+dz*a.rz;if(Math.abs(side)>1.4||forward<.8||forward>2.7)return false;
 }return true}"""),'1440 sampled guest poses stay clear on exact assigned socket approach')
 ok(p.evaluate("""()=>{const e=guestWorldCache.get('yellow'),a=guestWorldPosition(e,0),b=guestWorldPosition(e,10);
 return Math.hypot(a.x-b.x,a.z-b.z)>.01}"""),'small original station pacing rather than invented character-animation frames')
 p.screenshot(path=str(PROOF/'synthetic-world-guests.png'))
 # The same verified sprite cannot appear for a replacement revision of its ID.
 p.evaluate("fixture.find(q=>q.id==='mario-land').grantRevision='2';refresh()")
 no_ready(p,'mario-land')
 ok(p.evaluate("!guestWorldCache.get('mario-land')?.canvas"),'changed grant generation hides old guest')
 # Reassignment is needed; cache invalidation is wired to actual storage completion.
 save_via_ui(p,'mario-land','Mario')
 ok(p.evaluate("guestWorldCache.get('mario-land').rev==='2'"),'new explicit reassignment only restores current revision')
 p.evaluate("fixture.find(q=>q.id==='sonic1').readable=false;refresh()")
 no_ready(p,'sonic1');ok(p.evaluate("!guestWorldCache.has('sonic1')"),'revoked active grant removes guest')
 p.evaluate("fixture.find(q=>q.id==='sonic1').readable=true;refresh()");ready(p,'sonic1')
 # Same ID and revision, wrong file metadata -> not a supported source even if linked.
 p.evaluate("Object.assign(fixture.find(q=>q.id==='sonic1'),{file:'Unknown.md',size:123,source:'document'});refresh()")
 no_ready(p,'sonic1')
 ok(p.evaluate("powerActive('sonic1')&&!guestWorldCache.has('sonic1')"),'wrong file hidden even when manually featured')
 p.evaluate("Object.assign(fixture.find(q=>q.id==='sonic1'),{file:'Sonic The Hedgehog (USA, Europe).md',size:524288,source:'folder'});refresh()");ready(p,'sonic1')
 # Explicit unpin does not delete record, but makes it disappear from the world.
 p.evaluate("setPowerPreference('yellow',powerIdentity(profileFor('yellow')),false)")
 no_ready(p,'yellow')
 ok(p.evaluate("!powerActive('yellow')&&!guestWorldCache.has('yellow')"),'inactive guest hidden')
 p.evaluate("setPowerPreference('yellow',powerIdentity(profileFor('yellow')),true)");ready(p,'yellow')
 # Add manual unrelated cabinets; switching bank while an IDB read is pending
 # must not accept the earlier generation's callback or carry a stale sprite.
 p.evaluate("""()=>{for(let i=0;i<11;i++)fixture.push({id:'manual-'+i,file:'manual'+i+'.nes',title:'Manual '+i,size:123,readable:true,source:'document',grantRevision:'1'});refresh()}""")
 p.evaluate("guestWorldInvalidate('mario-land');guestWorldSync();powerBankNext();guestWorldSync()")
 p.wait_for_timeout(250)
 ok(p.evaluate("powerPage===1&&guestWorldCache.size===0"),'stale asynchronous first-bank read cannot install in next bank')
 p.evaluate('powerBankNext()');ready(p,'mario-land');ready(p,'yellow')
 # Visit a different venue -> overlay releases all local decoded canvases.
 p.evaluate('travel(9)');p.wait_for_function('guestWorldCache.size===0')
 ok(p.evaluate('area===9&&!guestWorldCache.size'),'leaving hall releases guest canvases')
 p.evaluate('travel(8)');ready(p,'mario-land')
 # Narrow Android viewport: physically walk to a valid view around the
 # actual inward-facing portal. Test neither invented x/z nor a frame-race
 # against moving commuters, as several valid spots may be occluded.
 p.set_viewport_size({'width':360,'height':800})
 safe=p.evaluate("""()=>{for(const [k,v] of Object.entries({top:60,right:22,bottom:36,left:18}))
  document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport();
  const a=guestWorldCache.get('yellow').anchor,top=document.querySelector('header').getBoundingClientRect().bottom*ratio,
   bottom=document.querySelector('footer').getBoundingClientRect().top*ratio;
  const attempts=[];
  for(const f of [1.4,.6,2.4,0,-.5,3.1])for(const r of [-1.4,1.4,-2.2,2.2,0,-.7,.7]){
   const q={x:a.approachX+a.fx*f+a.rx*r,z:a.approachZ+a.fz*f+a.rz*r};
   if(!clear(q.x,q.z)||!route(player,q).length)continue;
   walkTo(q,false);let steps=0;while(paths.length&&steps++<900){move(.2,0,0,false);if(!clear(player.x,player.z))throw Error('route collision')}
   if(paths.length)continue;
   camera(1);render();paintMarkers();
   const row=guestWorldVisible(t).find(q=>q.e.id==='yellow'),rect=row?.rect;
   if(rect&&rect.screenX>=0&&rect.screenX+rect.w<=width+1&&rect.screenY>top&&rect.screenY+rect.h<bottom)
    return {ok:true,rect,top,bottom,position:{...player},attempts:attempts.length+1};
   attempts.push({f,r,position:{...player},rect:rect?{x:rect.screenX,y:rect.screenY,w:rect.w,h:rect.h}:null});
  }
  return {ok:false,top,bottom,attempts};
 }""")
 ok(safe['ok'],'portrait projected guest stays in world space between HUD safe regions: '+str(safe))
 p.screenshot(path=str(PROOF/'synthetic-world-portrait.png'))
 ok(p.evaluate('gl.getError()===0&&launches.length===0'),'main WebGL remains valid, no emulator requests')
 # Restore all fixture identities by reload: only persisted current revisions
 # should reappear; Mario's old revision 1 is deliberately no longer valid.
 p.reload();p.wait_for_function('!!fixedScene&&!!gl&&!!db&&guestWorldCache.size===3')
 ready(p,'yellow');ready(p,'sonic1');no_ready(p,'mario-land')
 ok(p.evaluate('!guestWorldCache.get("mario-land").canvas'),'persisted assignment revision 2 cannot load revision 1 on restart')
 # Bounded bank/cache stress using synthetic saved fixture records. Every one
 # is saved through the same explicit assignment function, not invented art.
 p.evaluate("""()=>{for(let i=0;i<12;i++)fixture.push({id:'z-mario-'+String(i).padStart(2,'0'),file:'Super Mario Land (World) (Rev 1).gb',title:'QA '+i,size:65536,readable:true,source:'document',system:'Game Boy',grantRevision:'1'});refresh()}""")
 for i in range(12):ok(save_fixture(p,'z-mario-'+str(i).zfill(2)),'synthetic stress assignment')
 p.evaluate('guestWorldSync()')
 p.wait_for_function("[...guestWorldCache.values()].every(q=>q.status!=='pending')")
 ok(p.evaluate('guestWorldCache.size<=8&&[...guestWorldCache.values()].filter(q=>q.canvas).length<=8'),'current-bank cache hard maximum 8 local canvases')
 ok(p.evaluate("Array.from(guestWorldCache.values()).every(q=>q.canvas===null||(q.canvas.width<=64&&q.canvas.height<=64))"),'bounded per-canvas memory')
 p.evaluate('powerBankNext();guestWorldSync()')
 p.wait_for_function("[...guestWorldCache.values()].every(q=>q.status!=='pending')")
 ok(p.evaluate('guestWorldCache.size<=8&&[...guestWorldCache.values()].every(e=>getPowerRoms()[powerPage*8+e.slot]?.[0]===e.id)'), 'bank swap never retains former entries')
 ok(not errors,str(errors));ok(not net,str(net));p.close()
 p,errors,net=boot(b,'reduce');ok(save_fixture(p,'yellow'),'explicit reduced-motion assignment');ready(p,'yellow')
 ok(p.evaluate("""()=>{const e=guestWorldCache.get('yellow');return powerJunctionReducedMotion&&JSON.stringify(guestWorldPosition(e,0))===JSON.stringify(guestWorldPosition(e,10))}"""),'reduced motion retains exact static guest without pacing')
 ok(not errors,str(errors));ok(not net,str(net));p.close();b.close()
print('NIGHTSHIFT_GUEST_WORLD_PASS',checks,'checks: explicit current local sprite, 1440 clear poses, actual 2D projection over WebGL, bounds/exact social hits, no geometry mutation, identity/revocation/bank/async guards, reduced motion, no game pixels bundled')
