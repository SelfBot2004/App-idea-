"""Nightshift 0.6 local-link ambience, bounded geometry and real WebGL tap/viewport QA.
Uses synthetic bridge metadata; no ROM bytes, game art or device/emulator claims."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
PROOF=Path(os.environ.get('NIGHTSHIFT_VISUAL_PROOF','/tmp/nightshift-power-lanes-proof'))
PROOF.mkdir(parents=True,exist_ok=True)
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0

def ok(value,label):
 global checks
 checks+=1
 assert value,label

def boot(browser,reduce='no-preference'):
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True,reduced_motion=reduce)
 p.set_default_timeout(45000)
 errors=[];network=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""window.mockProfiles=[]; window.actions=[];
  window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),
   apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),pick:()=>actions.push('pick'),
   pickFolder:()=>actions.push('folder'),play:id=>actions.push(['play',id]),
   playProfile:id=>actions.push(['preferred',id])};""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!fixedScene && !!gl && hits.length>0')
 return p,errors,network

def fixture(p):
 p.evaluate("""()=>{mockProfiles=curatedCatalog.filter(g=>g.primary).map(g=>{
   let f=g.files[0];return {id:g.id,title:f.name,file:f.name,size:f.size,grantRevision:'1',source:'folder',readable:true,system:f.system};
  });mockProfiles.push({id:'manual',title:'Local test game',file:'local.nes',size:123,grantRevision:'1',source:'document',readable:true});
  mockProfiles.push({id:'revoked',title:'Unavailable',file:'invalid.nes',source:'document',readable:false});
  refresh();}""")

def ids(p):
 return p.evaluate('powerJunctionLanes.map(q=>q.id)')
def dynamic(p,at):
 return p.evaluate("""at=>{resetMesh();streamSize=0;streaming=true;powerJunctionMotion(at);streaming=false;return streamSize/6}""",at)

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p,errors,network=boot(b)
 ok(ids(p)==[],'unlinked hall has zero active routes')
 ok(p.evaluate('Array.from({length:30},(_,i)=>powerTrafficAt(i*1.7)).every(q=>q.length===0)'),'unlinked hall has zero passenger traffic')
 ok(dynamic(p,15)==0,'unlinked hall renders no new moving triangles')
 p.screenshot(path=str(PROOF/'empty-power-junction.png'))
 fixture(p)
 featured=['mario','sonic','pokemon','pacman','zelda','streetfighter','donkeykong','kirby']
 ok(ids(p)==featured,'exact eight bank-0 local IDs')
 ok(p.evaluate('JSON.stringify(powerJunctionLanes.map(q=>q.id))===JSON.stringify(points.filter(p=>p.romId).map(p=>p.romId))'),'lanes use exactly the existing current point IDs')
 ok(p.evaluate("powerJunctionLanes.every(q=>q.x===powerSocketAnchors[q.slot].x&&q.z===powerSocketAnchors[q.slot].z&&Math.abs(q.path[0][0]-(q.x+q.guestForward.x*.38))<1e-6&&q.path[0][1]===q.z&&Math.abs(q.path[4][0])===.9)"),'approach geometry anchored to actual opposed socket and central cable lane')
 # Sweep more than 10 minutes, at 250 ms per point, across both travel directions.
 stats=p.evaluate("""()=>{
  let samples=0,ids=new Set(),stages=new Set(),max=0;
  for(let ms=0;ms<640000;ms+=250){
   let q=powerTrafficAt(ms/1000);max=Math.max(max,q.length);
   for(let a of q){
    samples++;if(!clear(a.x,a.z)||!Number.isFinite(a.angle)||!powerJunctionLanes.some(l=>l.id===a.id&&l.slot===a.slot))
      return {invalid:a};
    ids.add(a.id);stages.add(a.stage);
   }
  }return {samples,max,ids:[...ids],stages:[...stages]};
 }""")
 ok('invalid' not in stats and stats['samples']>1500,'all ambient paths within actual walk bounds')
 ok(stats['max']<=3,'fixed maximum three couriers')
 ok(set(stats['ids'])==set(featured),'all eight current linked routes receive traffic over time')
 ok(set(stats['stages'])=={'outbound','inbound','at socket'},'advance, socket dwell, return')
 ok(all(dynamic(p,a)<=1000 for a in [0,4,13,20,36,70]),'bounded <=1000 additional dynamic GL vertices')
 # Prove actual render calls, not just testing the pure traffic planner.
 p.evaluate("""()=>{window.powerDraws=0;const original=powerCourierMesh;
 powerCourierMesh=function(a,s){window.powerDraws++;original(a,s)}}""")
 p.wait_for_function('powerDraws>0 && !document.querySelector("dialog").open')
 p.wait_for_function('powerTrafficAt(t).some(q=>Math.abs(q.x-player.x)<5.5)')
 ok(p.evaluate('powerDraws>0'),'actual WebGL render invoked courier meshes')
 ok(p.evaluate("hits.every(h=>points.includes(h[4])||actors.includes(h[4]))"),'traffic never introduces hit markers')
 # Capture an actual rendered frame at the central bank, not a mockup.
 p.screenshot(path=str(PROOF/'linked-power-junction.png'))
 # Tap a real visible socket panel, as the user would. Overlay traffic never intercepts it.
 hit=p.evaluate("""()=>{for(let h of hits.filter(h=>h[4].romId==='zelda'||h[4].romId==='pacman')){
  for(let i of [.25,.5,.75])for(let j of [.25,.5,.75]){
   const u=h[0]+(h[2]-h[0])*i,v=h[1]+(h[3]-h[1])*j;
   const top=hitPick(u,v);
   if(top?.[4]===h[4]&&document.elementFromPoint(u/ratio,v/ratio)===glass)return {x:u/ratio,y:v/ratio,id:h[4].romId};
  }
 }return null}""")
 ok(hit is not None,'actual socket hit remains visible')
 p.touchscreen.tap(hit['x'],hit['y'])
 p.wait_for_function("id=>document.querySelector('dialog').open && cabinetMode==='profile' && cabinetId===id",arg=hit['id'])
 ok(p.evaluate('actions.length===0'),'physical cable route opens the correct profile but never launches')
 # A narrow Android viewport with synthetic top/bottom inset. Real layout engine.
 p.set_viewport_size({'width':360,'height':800})
 p.evaluate("""()=>{for(const [k,v] of Object.entries({top:60,right:22,bottom:36,left:18}))
  document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport()}""")
 p.wait_for_timeout(200)
 ok(p.evaluate("""()=>{const d=document.querySelector('dialog'),r=d.getBoundingClientRect();
  return d.scrollWidth<=d.clientWidth+1&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}"""),'portrait actual profile remains in viewport and horizontally contained')
 p.screenshot(path=str(PROOF/'portrait-profile.png'))
 p.locator('#close').tap()
 # Move to the next bank, exact lane IDs follow the actual cabinet metadata.
 p.evaluate('powerBankNext()')
 ok(ids(p)==['manual'],'bank one has exactly one linked local route')
 ok(p.evaluate('powerTrafficAt(1.2).every(q=>q.id==="manual")'),'no featured bank-zero ghost traffic')
 ok(p.evaluate('points.filter(q=>q.romId).length===1'),'exact one socket preserved')
 p.evaluate("mockProfiles.find(q=>q.id==='manual').readable=false;refresh()")
 ok(ids(p)==featured,'revoked second-bank cabinet removed and bank clamped')
 p.evaluate('mockProfiles=[];refresh()')
 ok(ids(p)==[] and dynamic(p,10)==0,'unlink clears all branch traffic immediately')
 ok(p.evaluate('gl.getError()')==0,'WebGL reports no error')
 ok(not errors,str(errors));ok(not network,str(network))
 p.close()
 # Reduced-motion users retain static traces but zero added moving effects.
 p,errors,network=boot(b,'reduce');fixture(p)
 ok(ids(p)==featured and p.evaluate('powerJunctionReducedMotion'),'reduced motion retains active static socket lanes')
 ok(dynamic(p,4)==0,'reduced motion opts out of new travelling effects')
 ok(not errors,str(errors));ok(not network,str(network));p.close()
 b.close()
print('NIGHTSHIFT_POWER_LANES_PASS',checks,'checks;',stats['samples'],'sampled clear ambient poses;',stats['max'],'max couriers; native emulator/device untested')
