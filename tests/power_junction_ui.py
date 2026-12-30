"""Nightshift v0.4 real WebGL + touch integration. Native bridge is a mock; no physical device."""
from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get("NIGHTSHIFT_TEST_ROOT",Path.cwd())).resolve()
URL=(ROOT/'assets/index.html').as_uri()
CHROME=os.environ.get("CHROME_BINARY","/usr/bin/google-chrome")
checks=0

def check(value,label):
 global checks
 checks+=1
 assert value,label

def state(page):
 return page.evaluate("({area,player:{...player},points:points.map(p=>({name:p.name,x:p.x,z:p.z,romId:p.romId??null})),where:document.querySelector('#where').textContent,roms:[...getPowerRoms()],pageIndex,powerPage,visits:[...save.visits],coins:save.coins,quests:save.quests,dialog:document.querySelector('dialog').open,clear:clear(player.x,player.z)})")

def settle_walk(page):
 # Vast 1.1 concourse routes are exercised through the actual movement
 # function, with bounded physics substeps and clearance asserted every
 # step. Rendering stays real, but repeated API-triggered walks no longer
 # use the clock speed of software WebGL as their test oracle.
 result=page.evaluate('''()=>{let n=0;while((paths.length||target)&&!dlg.open&&n++<1800){
  move(.2,0,0,false);if(!clear(player.x,player.z))return {clear:false,n};
 }if(!dlg.open){camera(1);choose();render();paintMarkers()}
 return {clear:clear(player.x,player.z),settled:!paths.length&&!target,n}}''')
 check(result['clear'] and result['settled'],'bounded real movement substeps reach target: '+str(result))

def touch(page,name,timeout=45000):
 check(page.evaluate("(name)=>points.filter(p=>p.name===name).length===1",name),"unique physical point "+name)
 check(page.evaluate("(name)=>{let p=points.find(p=>p.name===name);return clear(p.x,p.z)&&route(player,p).length>0}",name),"clear route "+name)
 # Same physical path function used by game tap action.
 page.evaluate("(name)=>walkTo(points.find(p=>p.name===name))",name)
 settle_walk(page)
 page.wait_for_function("!target && !paths.length",timeout=timeout)
 check(state(page)['clear'],"player remains clear after "+name)

def empty_socket(page):
 # Eight honest empty slots have identical labels, deliberate not a collision.
 check(page.evaluate("points.filter(p=>p.name==='Link game'&&!p.romId).length===8"),"eight unlinked placeholders, no fake game IDs")
 page.evaluate("walkTo(points.filter(p=>p.name==='Link game'&&!p.romId)[4])")
 settle_walk(page)
 page.wait_for_function("!target && !paths.length")
 check(state(page)['clear'],"player clear at empty slot")
 page.locator('dialog[open]').wait_for()

def close(page):
 if page.evaluate("document.querySelector('dialog').open"):
  page.tap('#close')

def button(page,name):
 page.get_by_role('button',name=name,exact=True).tap()

def fresh(browser,profiles=0,legacy=None):
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(45000)
 errors=[];network=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http://','https://','ws://','wss://')) else None)
 bootstrap="""({n,legacy})=>{
  const make=(n)=>Array.from({length:n},(_,i)=>({id:'rom'+i,title:'Cart '+String(i).padStart(2,'0'),file:'local'+i+'.nes',system:'NES',readable:i!==2,source:i===2?'folder':'document',emulator:'',handoff:'linked'}));
  window.mockProfiles=make(n); if(n>1)mockProfiles[1].title=mockProfiles[0].title;
  window.mockActions=[];window.setMockProfiles=n=>{window.mockProfiles=make(n);if(n>1)mockProfiles[1].title=mockProfiles[0].title};
  window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),pick:()=>mockActions.push(['pick']),pickFolder:()=>mockActions.push(['folder']),play:id=>mockActions.push(['play',id]),playProfile:id=>mockActions.push(['preferred',id]),relink:id=>mockActions.push(['relink',id]),forget:id=>mockActions.push(['forget',id]),handlers:()=>JSON.stringify([]),apps:()=>JSON.stringify({}),launch:id=>mockActions.push(['launch',id]),systems:()=>JSON.stringify(['Auto / unknown','NES']),updateProfile:()=>true};
  // Chromium file:// sessionStorage can reset on reload. Seed a fresh page's
  // legacy fixture strictly once using the same localStorage origin as the app save.
  if(legacy && !localStorage.getItem('v04_fixture_seeded')){localStorage.night2=JSON.stringify(legacy);localStorage.setItem('v04_fixture_seeded','1')}
 }"""
 page.add_init_script("("+bootstrap+")("+json.dumps({'n':profiles,'legacy':legacy})+")")
 page.goto(URL)
 page.wait_for_function("!!fixedScene && hits.length>0 && !!gl")
 check(state(page)['area']==8,"Power Junction must be fresh startup")
 check(state(page)['clear'],"startup player clear")
 check('Power Junction' in state(page)['where'],"actual new room label")
 return page,errors,network

# API-specific names will be filled from integrated stage; these constants are
# intentional strict requirements, not fuzzy fallback or guessed room mapping.
POINTS={
 'library': 'Link game',
 'community': 'Community',
 'lounge': 'Off-Duty Lounge',
 'cinema': 'Newsreel Cinema',
 'workshop': 'Maintenance Workshop',
 'return': 'Power Junction',
 'bank': 'Next bank',
}

def visible_labels(page):
 return page.evaluate("points.filter(p=>p.romId).map(p=>p.romId)")

def expected_bank(page):
 return page.evaluate("getPowerRoms().slice(powerPage*8,powerPage*8+8).map(r=>r[0])")

def verify_bank(page,n):
 actual=visible_labels(page);expected=expected_bank(page)
 check(len(actual)==n,"visible socket count")
 check(sorted(actual)==sorted(expected) and len(set(actual))==n,"socket names exact current bank")

def tap_visible_socket(page,rid):
 # Find a topmost rendered hit (same hit ordering as actual pointer handler).
 def find():
  return page.evaluate("""id=>{
   for(let h of hits.filter(h=>h[4].romId===id)){
    for(let i of [.25,.5,.75])for(let j of [.25,.5,.75]){
     const u=h[0]+(h[2]-h[0])*i,v=h[1]+(h[3]-h[1])*j;
     if(u<0||v<0||u>width||v>height)continue;
     let top=hitPick(u,v)
     const x=u/ratio,y=v/ratio
     if(top&&top[4].romId===id&&document.elementFromPoint(x,y)===glass)return {x,y}
    }
   }
   return null
  }""",rid)
 point=find()
 if point is None:
  # Move near, but not into reach; the real rendered hit must then be visible.
  page.evaluate("""id=>{const q=points.find(p=>p.romId===id);const r=route(player,q);
   if(r.length){let prior=r.findLast(p=>dist(p,q)>2.1)||r[0];walkTo(prior,false)}
  }""",rid)
  settle_walk(page)
  page.wait_for_function("!target && !paths.length")
  page.wait_for_timeout(300);point=find()
 check(point is not None,"physical socket visible hit "+rid)
 page.touchscreen.tap(point['x'],point['y'])
 page.wait_for_function("id=>document.querySelector('dialog').open && cabinetId===id && cabinetMode==='profile'",arg=rid)
 check(page.evaluate("cabinetId")==rid,"actual rendered hit dispatches exact ROM "+rid)
 close(page)

def choose_current_cabinet(page,index):
 rid,label=state(page)['roms'][index]
 check(page.evaluate('(id)=>points.filter(p=>p.romId===id).length===1',rid),'exact physical socket '+rid)
 point=page.evaluate('(id)=>points.find(p=>p.romId===id).name',rid)
 touch(page,point)
 page.wait_for_function("id=>document.querySelector('dialog').open && cabinetId===id && cabinetMode==='profile'",arg=rid)
 check(page.evaluate("cabinetId")==rid,"same actual cabinet ID")
 if rid=='rom2':
  check(page.get_by_role('button',name='Open with…',exact=True).is_disabled(),"revoked access must not open")
  check(page.evaluate("!mockActions.some(a=>a[0]==='play'&&a[1]==='rom2')"),"no revoked handoff")
  button(page,'Relink document to restore access')
  check(page.evaluate("mockActions.at(-1)")==['relink',rid],"exact delegated relink ID")
 else:
  button(page,'Open with…')
  check(page.evaluate("mockActions.at(-1)")==['play',rid],"exact delegated cabinet ID")
 close(page)

def end(page,errors,network):
 check(not errors,"no page errors: "+str(errors))
 check(not network,"no network requests: "+str(network))
 check(page.evaluate("gl.getError()")==0,"WebGL no errors")
 page.close()

def run():
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  page,errors,network=fresh(browser,0)
  verify_bank(page,0)
  # Navigate the physical shared library action: real input/bridge delegation.
  empty_socket(page)
  check('No games linked yet' in page.locator('section').inner_text(),"honest empty library")
  button(page,'＋ Link ROM');button(page,'＋ Link ROM folder')
  check(page.evaluate("mockActions")==[['pick'],['folder']],"exact file and folder picker dispatch")
  close(page)
  end(page,errors,network)

  page,errors,network=fresh(browser,8)
  verify_bank(page,7)
  check(page.evaluate("powerPage===0"),"one bank")
  tap_visible_socket(page,'rom0');choose_current_cabinet(page,0);choose_current_cabinet(page,1);choose_current_cabinet(page,6)
  # The revoked fixture remains discoverable in the full vault, not a power socket.
  page.evaluate("library('all')");button(page,'Cart 02');check(page.get_by_role('button',name='Open with…',exact=True).is_disabled(),"revoked access must not open");button(page,'Relink document to restore access');check(page.evaluate("mockActions.at(-1)")==['relink','rom2'],"exact delegated relink ID");close(page)
  end(page,errors,network)

  page,errors,network=fresh(browser,19)
  verify_bank(page,8)
  choose_current_cabinet(page,0)
  touch(page,POINTS['bank']);check(state(page)['powerPage']==1,"second bank");verify_bank(page,8)
  choose_current_cabinet(page,8);choose_current_cabinet(page,15)
  touch(page,POINTS['bank']);check(state(page)['powerPage']==2,"last bank");verify_bank(page,2)
  choose_current_cabinet(page,17)
  touch(page,POINTS['bank']);check(state(page)['powerPage']==0,"wrap to first");verify_bank(page,8)
  # Actual library Locate chooses exact socket in primary junction.
  page.get_by_role('button',name='Games',exact=True).tap()
  row=page.locator('.cabinet-library-row').filter(has=page.get_by_role('button',name='Cart 18',exact=True))
  check(row.count()==1,'unique last ROM library row')
  row.get_by_role('button',name='Locate socket',exact=True).tap()
  settle_walk(page)
  page.wait_for_function("!target && !paths.length && document.querySelector('dialog').open && cabinetId==='rom18' && cabinetMode==='profile'")
  check(state(page)['area']==8 and state(page)['powerPage']==2,"Locate uses primary junction bank")
  check(page.evaluate("cabinetId")=='rom18',"Locate exact last ROM ID")
  close(page)
  page.evaluate('setMockProfiles(8);refresh()')
  check(state(page)['powerPage']==0,"clamp after linked folder change");verify_bank(page,7)
  end(page,errors,network)

  legacy={'visits':[0,1,2,3,4,5,6],'coins':37,'bests':3,'coat':1,'stamps':['old-fixture','room1'],'talks':{'old':4},'quests':2,'seen':['chairs'],'pins':['credit'],'collected':['petal_fixture'],'zoom':0}
  page,errors,network=fresh(browser,0,legacy)
  now=page.evaluate("({...save})")
  for k,v in legacy.items():
   if k in ['visits','stamps']:check(all(item in now[k] for item in v),"old save field retained "+k)
   elif k=='coins':
    check(now[k]==v or (now[k]==v+2 and 'room8' in now['stamps'] and 8 in now['visits']),"only real junction discovery reward allowed")
   else:check(now[k]==v,"old save field retained "+k)
  for key,aid in [('lounge',9),('cinema',10),('workshop',11)]:
   touch(page,POINTS[key]);check(state(page)['area']==aid,"physical new room "+key)
   check(state(page)['where']==POINTS[key],"new room heading "+key)
   action={'lounge':'Join the lounge','cinema':'Watch newsreel','workshop':'Workshop tasks'}[key]
   touch(page,action);page.locator('dialog[open]').wait_for()
   check(len(page.locator('section').inner_text())>20,'room action opens actual UI '+key)
   close(page)
   touch(page,POINTS['return']);check(state(page)['area']==8,"physical return "+key)
  touch(page,POINTS['community']);check(state(page)['area']==-1,"legacy community optional")
  # Train is old native room 7; actual board action and arrival preserve semantics.
  page.evaluate('board(16)');page.wait_for_function('area===7 && journey')
  page.tap('#leave');check(page.evaluate('area===-1 && player.x===16 && !journey'),"legacy express arrival")
  touch(page,POINTS['return']);check(state(page)['area']==8,"return from Central")
  before=page.evaluate("({visits:[...save.visits],coins:save.coins,quests:save.quests})")
  page.reload();page.wait_for_function("!!fixedScene && hits.length>0 && !!gl")
  check(state(page)['area']==8,"reload primary junction")
  after=page.evaluate("({visits:[...save.visits],coins:save.coins,quests:save.quests})")
  check(before==after,"save persists and no duplicate rewards")
  end(page,errors,network)
  browser.close()
 print("NIGHTSHIFT_POWER_JUNCTION_UI_PASS",checks,"real WebGL/touch, exact cabinet IDs, banks, room routing, migration, mock picker")

if __name__=='__main__':run()
