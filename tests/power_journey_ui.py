"""Nightshift cable shuttle UI: actual WebGL world movement, 2D ride rendering,
controller/touch, exact local IDs, skip, cancellation, lifecycle and reduced motion.
Mock Android bridge: no native emulator/device claim and no actual ROM required."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,hashlib,base64
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
PROOF=Path(os.environ.get('NIGHTSHIFT_JOURNEY_PROOF','/tmp/nightshift-power-journey-proof'));PROOF.mkdir(parents=True,exist_ok=True)
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(x,label):
 global checks
 checks+=1
 assert x,label

def boot(browser,reduced='no-preference'):
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True,reduced_motion=reduced)
 errors=[];network=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.set_default_timeout(33000)
 p.add_init_script("""window.mockProfiles=[];window.actions=[];window.Station={
  profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),
  pick:()=>actions.push('pick'),pickFolder:()=>actions.push('folder'),play:(id)=>actions.push(['play',id]),playProfile:id=>actions.push(['preferred',id])};""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!gl&&!!fixedScene&&hits.length>0')
 p.evaluate("""()=>{mockProfiles=curatedCatalog.filter(g=>g.primary).map(g=>{const f=g.files[0];return {
 id:g.id,file:f.name,title:f.name,size:f.size,source:'folder',readable:true,system:f.system,grantRevision:'1'}});
 mockProfiles.push({id:'manual',file:'test.nes',title:'Local test',size:123,source:'document',readable:true,grantRevision:'1'});
 refresh()}""")
 p.wait_for_function("hits.some(h=>h[4].romId==='pacman'||h[4].romId==='zelda')")
 return p,errors,network

def close(p):
 if p.evaluate('dlg.open'):p.locator('#close').tap()
def ride(p,id):
 close(p);p.evaluate("(id)=>enterPowerSocket(id,'wrong display label')",id)
 p.locator('#power-trip-canvas').wait_for()
def canvas_hash(p):
 uri=p.evaluate("document.querySelector('#power-trip-canvas').toDataURL('image/png')")
 return hashlib.sha256(base64.b64decode(uri.split(',')[1])).hexdigest()
def profile(p,id):
 p.wait_for_function("id=>dlg.open&&cabinetMode==='profile'&&cabinetId===id",arg=id)
 ok(p.evaluate('actions.length===0'),'arrival never launches an emulator')
def controller(p,code):
 for on in [True,False]:
  p.evaluate("([c,on])=>{NightshiftNativePad.button(7,c,on);control(1/60)}",[code,on])
def focus(p,name):
 for _ in range(12):
  if p.evaluate('document.activeElement.textContent.trim()')==name:return True
  controller(p,13)
 return False

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p,errors,network=boot(b)
 ok(p.evaluate('getPowerRoms().length===9 && !!gl'),'actual WebGL and synthetic local cabinet metadata')
 # Real touch on a visible socket, not an injected native launch. Then in-world walking.
 target=p.evaluate("""()=>{for(let h of hits.filter(q=>q[4].romId)){
  for(let i of [.25,.5,.75])for(let j of [.25,.5,.75]){
   const u=h[0]+(h[2]-h[0])*i,v=h[1]+(h[3]-h[1])*j;
   let top=hits.findLast(q=>u>=q[0]&&u<=q[2]&&v>=q[1]&&v<=q[3]);
   if(top?.[4]===h[4]&&document.elementFromPoint(u/ratio,v/ratio)===glass)return {x:u/ratio,y:v/ratio,id:h[4].romId};
  }
 }return null}""")
 ok(target is not None,'visible unique real socket panel')
 p.touchscreen.tap(target['x'],target['y'])
 p.locator('#power-trip-canvas').wait_for()
 initial=p.evaluate("({id:powerJourneyRun.id,index:powerJourneyRun.index,label:powerJourneyRun.label,portText:powerJourneyRun.portText,player:{...player},coins:save.coins,visits:[...save.visits]})")
 ok(initial['id']==target['id'] and initial['portText']==f"PORT {initial['index']+1:02}",'exact chosen ID and displayed socket identity')
 ok(p.evaluate("cabinetMode==='travel' && cabinetId===powerJourneyRun.id && !target && !paths.length"),'journey has exclusive dialog state and walk completed')
 h0=canvas_hash(p)
 p.wait_for_function('powerJourneyRun && powerJourneyRun.progress>.40')
 h1=canvas_hash(p)
 ok(h0!=h1,'actual cable carriage/tunnel canvas bitmap progresses')
 ok(p.evaluate("document.querySelector('#power-trip-progress').value>=35&&Number(document.querySelector('#power-trip-percent').textContent.slice(0,-1))>=35"),'readable numeric progress')
 p.screenshot(path=str(PROOF/'shuttle-transit.png'))
 profile(p,initial['id'])
 ok(p.evaluate('({player:{...player},coins:save.coins,visits:[...save.visits]})')=={k:initial[k] for k in ['player','coins','visits']},'travel has no physical teleport or grant of progress/tickets')
 # Second bank identity: manual entry is global port 9; authoritative list label, not caller.
 ride(p,'manual')
 ok(p.evaluate("powerJourneyRun.portText==='PORT 09' && powerJourneyRun.label==='Local test'"),'second-bank destination port and authoritative title')
 p.get_by_role('button',name='Skip to cabinet',exact=True).tap()
 profile(p,'manual')
 # Controller D-pad and A activate skip. B cancels and does not activate profile.
 ride(p,'sonic')
 p.evaluate('NightshiftNativePad.axes(7,0,0,0,0);control(1/60)')
 ok(focus(p,'Skip to cabinet'),'controller reaches skip button')
 controller(p,0);profile(p,'sonic')
 ride(p,'kirby')
 p.evaluate('control(1/60)')
 controller(p,1)
 p.wait_for_function('!dlg.open&&!powerJourneyRun')
 p.wait_for_timeout(3850)
 ok(p.evaluate('!dlg.open&&actions.length===0'),'controller B cancels scheduled arrival forever')
 # Portrait safe-inset layout and explicit touch Return route cancellation.
 ride(p,'mario')
 p.set_viewport_size({'width':360,'height':800})
 p.evaluate("""()=>{for(const [k,v] of Object.entries({top:60,right:22,bottom:36,left:18}))
 document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport()}""")
 p.wait_for_timeout(100)
 ok(p.evaluate("""()=>{const d=document.querySelector('dialog'),r=d.getBoundingClientRect(),c=document.querySelector('#power-trip-canvas').getBoundingClientRect();
 return d.scrollWidth<=d.clientWidth+1&&r.left>=0&&r.right<=innerWidth+1&&c.width<=d.clientWidth+1&&c.width>150}"""),'portrait inset dialog and canvas stay in usable viewport')
 p.screenshot(path=str(PROOF/'shuttle-portrait.png'))
 # The screenshot itself may consume the remaining real-time ride interval
 # on a software-rendered test host. Start a new portrait ride for the tap.
 ride(p,'mario')
 p.get_by_role('button',name='Return to junction',exact=True).tap();p.wait_for_function('!dlg.open&&!powerJourneyRun')
 p.set_viewport_size({'width':920,'height':414})
 # Replacement/revocation or reordering must never open a different local document.
 ride(p,'streetfighter')
 p.evaluate("mockProfiles.find(q=>q.id==='streetfighter').grantRevision='2'")
 p.get_by_role('button',name='Skip to cabinet',exact=True).tap()
 ok(p.evaluate("cabinetMode==='vault' && actions.length===0"),'stale grant fails closed to library')
 ok('changed during travel' in p.locator('[data-cabinet-status]').text_content(),'visible stale-link explanation')
 ride(p,'donkeykong')
 p.evaluate("mockProfiles.find(q=>q.id==='donkeykong').readable=false")
 p.get_by_role('button',name='Skip to cabinet',exact=True).tap()
 ok(p.evaluate("cabinetMode==='vault' && actions.length===0"),'revoked grant fails closed')
 ride(p,'kirby')
 p.evaluate("mockProfiles.find(q=>q.id==='mario').readable=false")
 p.get_by_role('button',name='Skip to cabinet',exact=True).tap()
 ok(p.evaluate("cabinetMode==='vault' && actions.length===0"),'moving bank index fails closed, not a stale displayed port')
 # Visibility lifecycle: no hidden completion; resume without catching up.
 ride(p,'zelda')
 p.wait_for_function('powerJourneyRun.progress>.10')
 p.evaluate("""()=>{window.hiddenFixture=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>hiddenFixture});document.dispatchEvent(new Event('visibilitychange'))}""")
 before=p.evaluate('powerJourneyRun.progress')
 p.wait_for_timeout(3950)
 ok(p.evaluate('powerJourneyRun.progress')==before and p.evaluate("dlg.open&&cabinetMode==='travel'"),'hidden screen pauses ride and cannot open cabinet')
 p.evaluate("hiddenFixture=false;document.dispatchEvent(new Event('visibilitychange'))")
 profile(p,'zelda')
 ok(p.evaluate('gl.getError()')==0,'actual WebGL renderer remains error-free after journey and cancellation')
 ok(not errors,str(errors));ok(not network,str(network));p.close()
 # Reduced motion presents the exact same identity and static route, with no
 # repeated canvas animation. Progress and buttons continue functioning.
 p,errors,network=boot(b,'reduce');ride(p,'sonic')
 ok(p.evaluate('powerJourneyRun.reduced && powerJourneyRun.portText==="PORT 02"'),'reduced-motion ride exact identity')
 h=canvas_hash(p);p.wait_for_function('powerJourneyRun.progress>.35')
 ok(canvas_hash(p)==h,'reduced-motion route canvas remains static')
 ok('reduced motion' in p.locator('#power-trip-phase').text_content(),'clear reduced-motion stage caption')
 p.screenshot(path=str(PROOF/'shuttle-reduced-motion.png'))
 ride(p,'sonic')
 p.get_by_role('button',name='Skip to cabinet',exact=True).tap();profile(p,'sonic')
 ok(not errors,str(errors));ok(not network,str(network));p.close();b.close()
print('NIGHTSHIFT_POWER_JOURNEY_PASS',checks,'checks: real WebGL tap/walk, distinct animated canvas, exact ID and bank, touch/controller skip/back, stale guards, hidden pause, reduced motion')
