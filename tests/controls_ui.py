from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
ROOT=Path(__file__).resolve().parents[1]
checks=[]
def ck(ok,msg,details=None):
 checks.append({'pass':bool(ok),'check':msg,'details':details})
 if not ok:print('FAIL',msg,details,flush=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':360,'height':800},has_touch=True);p.set_default_timeout(20000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""
 window.fixtureProfiles=[
 {id:'rom-a',title:'A very long linked cartridge label '+('Annual collection special edition '.repeat(3)).slice(0,84),file:'a.nes',system:'NES',readable:true,emulator:'',handoff:'linked'},
 {id:'rom-b',title:'Bravo Game',file:'b.gba',system:'Game Boy Advance',readable:true,emulator:'',handoff:'linked'},
 {id:'rom-c',title:'Charlie Game',file:'c.sfc',system:'SNES',readable:true,emulator:'',handoff:'linked'}];
 window.Station={profiles:()=>JSON.stringify(fixtureProfiles),titles:()=>JSON.stringify(Object.fromEntries(fixtureProfiles.map(p=>[p.id,p.title]))),systems:()=>JSON.stringify(['Auto / unknown','NES','SNES','Game Boy Advance']),handlers:()=>JSON.stringify([{label:'Demo emulator',package:'demo.emu'}]),updateProfile:(id,title,system,app)=>{window.saved={id,title,system,app};let x=fixtureProfiles.find(p=>p.id===id);Object.assign(x,{title,system,emulator:app});return true},play:id=>window.opened=id,playProfile:id=>window.opened=id,apps:()=>JSON.stringify({}),pick:()=>{},pickFolder:()=>{}};
 """)
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0')
 ck(p.evaluate('!!gl'),'combined actual WebGL')
 p.evaluate("""()=>{for(const [k,v] of Object.entries({top:60,right:22,bottom:36,left:18}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport();NightshiftNativePad.axes(7,0,0,0,0)}""")
 def ev(s,a=None):return p.evaluate(s,a)
 def btn(i,on):ev('([i,b])=>{NightshiftNativePad.button(7,i,b);control(1/60)}',[i,on])
 def tap(i):btn(i,True);btn(i,False)
 def active():return ev('document.activeElement.textContent.trim()')
 def focus(label,maxtries=25):
  for i in range(maxtries):
   if active()==label:return True
   tap(13)
  return False
 def layout():
  return ev("""()=>{const d=document.querySelector('dialog'),r=d.getBoundingClientRect();return {dialog:r.toJSON(),clientWidth:d.clientWidth,scrollWidth:d.scrollWidth,scrollHeight:d.scrollHeight,clientHeight:d.clientHeight,selects:[...d.querySelectorAll('select')].map(x=>({name:x.getAttribute('aria-label'),height:x.getBoundingClientRect().height,left:x.getBoundingClientRect().left,right:x.getBoundingClientRect().right,width:x.getBoundingClientRect().width,value:x.value}))}}""")
 ev('library()');ev('control(1/60)')
 ck(focus('Bravo Game'),'controller reaches profile button')
 tap(0);ck(ev('cabinetId')=='rom-b' and 'Bravo Game' in ev('document.querySelector("h2").textContent'),'A opens exact profile')
 ck(focus('Edit cabinet profile'),'controller focus profile Edit')
 tap(0);ck(ev('document.querySelector("h2").textContent')=='Cabinet profile','A opens profile edit')
 for _ in range(12):
  if ev('document.activeElement.getAttribute("aria-label")')=='Platform label':break
  tap(13)
 ck(ev('document.activeElement.getAttribute("aria-label")')=='Platform label','controller focuses platform selector')
 before=ev('document.activeElement.value')
 ev('()=>{window.optionEvents=[];let s=document.activeElement;s.addEventListener("input",()=>optionEvents.push("input"));s.addEventListener("change",()=>optionEvents.push("change"));s.options[2].disabled=true}')
 tap(0);afterA=ev('document.activeElement.value')
 ck(afterA==before and not ev('!!window.saved'),'A focus-only on SELECT does not save')
 tap(14)
 after=ev('document.querySelector("select").value');active_after=ev('document.activeElement.getAttribute("aria-label")')
 print('SELECT_PROBE',{'before':before,'afterA':afterA,'afterRight':after,'activeAfter':active_after},flush=True)
 ck(after=='NES' and active_after=='Platform label','left skips disabled option without leaving SELECT',{'before':before,'after':after,'activeAfter':active_after})
 ck(ev('optionEvents')==['input','change'],'enabled selection fires input/change exactly once')
 tap(15);ck(ev('document.activeElement.value')=='Game Boy Advance','right skip disabled option reverse')
 tap(15);ck(ev('optionEvents')==['input','change','input','change'],'last option does not wrap or dispatch spurious save')
 tap(13);ck(ev('document.activeElement.getAttribute("aria-label")')=='Preferred file handler','D-pad Down moves to next selector')
 tap(15);ck(ev('document.activeElement.value')=='demo.emu','controller selects preferred handler')
 profile_layout=layout();ck(profile_layout['scrollWidth']<=profile_layout['clientWidth']+1,'profile portrait no horizontal overflow',profile_layout)
 ck(focus('Save profile'),'controller reaches explicit save');tap(0)
 ck(ev('window.saved.id')=='rom-b' and ev('window.saved.app')=='demo.emu','A on Save explicitly persists selected profile')
 p.screenshot(path='/tmp/nightshift-profile-fixed.png')
 ev('collectionShelf()');ev('control(1/60)')
 shelf=layout();ck(shelf['scrollWidth']<=shelf['clientWidth']+1,'collection portrait no horizontal overflow',shelf)
 ck(all(s['height']>=44 for s in shelf['selects']),'collection selector touch target >=44px',shelf['selects'])
 p.screenshot(path='/tmp/nightshift-collection-fixed.png')
 for _ in range(12):
  if ev('document.activeElement.getAttribute("aria-label")')=='Cabinet label to display':break
  tap(13)
 ck(ev('document.activeElement.getAttribute("aria-label")')=='Cabinet label to display','controller focuses collection select')
 tap(15)
 ck(ev('document.activeElement.value')=='rom-b','collection selection via controller')
 ck(focus('Display label'),'controller reaches display label')
 tap(0)
 ck(ev('save.displayCabinet')=='rom-b','collection display persists explicit selected cabinet')
 ev('()=>{refresh();cabinetService(NightGazette.current(save,roms,Date.now()).id)}')
 ev('control(1/60)')
 for label in ['Check label','Hand over the fictional spare','Reset story console']:
  ck(focus(label),'controller reaches service '+label)
  tap(0)
 ck(ev('!!document.querySelector("#servicePuzzle")'),'controller opens fictional puzzle')
 # Focus first relay with the actual controller; rotate through visible UI until correct.
 for i in range(3):
  for _ in range(15):
   if ev('(i)=>document.activeElement===document.querySelectorAll("#servicePuzzle button")[i]',i):break
   tap(13)
  ck(ev('(i)=>document.activeElement===document.querySelectorAll("#servicePuzzle button")[i]',i),'D-pad focuses relay '+str(i))
  for j in range(3):
   if ev('(i)=>document.querySelectorAll("#servicePuzzle button")[i].getAttribute("aria-label").includes(", matched.")',i):break
   tap(0)
  ck(ev('(i)=>document.querySelectorAll("#servicePuzzle button")[i].getAttribute("aria-label").includes(", matched.")',i),'controller matches relay '+str(i))
 ck(focus('Test signal'),'controller reaches test signal')
 tap(0)
 ck(ev('NightGazette.current(save,roms,Date.now()).stage')==3,'service completion via controller')
 ck(not errors,'no integrated browser errors',errors)
 print(json.dumps({'passed':sum(c['pass'] for c in checks),'total':len(checks),'checks':checks},indent=2))
 b.close()

assert all(c["pass"] for c in checks), [c for c in checks if not c["pass"]]
