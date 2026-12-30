from pathlib import Path
import re
from playwright.sync_api import sync_playwright
import json,os
ROOT=Path(__file__).resolve().parent.parent
checks=[]
def ck(ok,msg,details=None):
 checks.append({'pass':bool(ok),'check':msg,'details':details})
 if not ok:print('FAIL',msg,details,flush=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':360,'height':800},has_touch=True)
 p.set_default_timeout(20000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0')
 ck(p.evaluate('!!gl'),'actual app WebGL entry')
 def ev(s,a=None):return p.evaluate(s,a)
 def stamp(kind):return ev('(kind)=>save.stamps.includes(PowerActivities.stamp(kind,PowerActivities.day()))',kind)
 def coins():return ev('save.coins')
 def click(name):p.get_by_role('button',name=name,exact=True).tap()
 def press(i,on):ev('([i,b])=>{NightshiftNativePad.button(7,i,b);control(1/60)}',[i,on])
 def tap(i):press(i,True);press(i,False)
 def focus(test):
  for _ in range(40):
   if ev(test):return True
   tap(13)
  return False
 def safe():
  return ev("""()=>{let r=dlg.getBoundingClientRect(),s=[...dlg.querySelectorAll('button,select')].filter(e=>e.getClientRects().length);return {ok:r.left>=18&&r.top>=60&&r.right<=338.1&&r.bottom<=764.1&&dlg.scrollWidth<=dlg.clientWidth+1&&s.every(e=>e.getBoundingClientRect().height>=43.9),bounds:r.toJSON(),scrollWidth:dlg.scrollWidth,clientWidth:dlg.clientWidth}}""")
 ev("""()=>{for(const [k,v] of Object.entries({top:60,right:22,bottom:36,left:18}))document.documentElement.style.setProperty("--native-safe-"+k,v+"px");updateViewport();NightshiftNativePad.axes(7,0,0,0,0)}""")
 start=coins()
 ck(ev('powerRoomAction(9)') and not ev('powerRoomAction(7)'),'dispatcher real lounge and unknown guard')
 ck(coins()==start,'opening room does not award')
 ck(safe()['ok'],'lounge safe portrait',safe())
 click('Darts · three-dart target')
 ck(safe()['ok'],'darts safe portrait',safe())
 p.get_by_label('Aim at a sector').select_option('0')
 for _ in range(3):click('Throw dart')
 ck(not stamp('darts') and coins()==start,'failed darts no tickets')
 click('Reset attempt')
 solution=ev("""()=>{const P=PowerActivities,options=[];for(let s=0;s<=25;s++)for(let m=1;m<=3;m++)if(P.dartScore(s,m)!==null)options.push([s,m]);function search(x){if(x.done)return x.won?x.throws:null;for(const[s,m]of options){let y=P.throwDart(x,s,m);let z=search(y);if(z)return z}return null}return search(P.darts(P.day()))}""")
 for throw in solution:
  p.get_by_label('Aim at a sector').select_option(str(throw['sector']))
  p.get_by_label('Ring').select_option(str(throw['multiplier']))
  click('Throw dart')
 ck(stamp('darts') and coins()==start+2,'exact target awards once')
 click('Reset attempt')
 for throw in solution:
  p.get_by_label('Aim at a sector').select_option(str(throw['sector']))
  p.get_by_label('Ring').select_option(str(throw['multiplier']));click('Throw dart')
 ck(coins()==start+2,'darts replay no duplicate reward')
 click('Back to lounge');click('Five-question pub quiz')
 quiz=ev('PowerActivities.quiz(PowerActivities.day())')
 for i,q in enumerate(quiz['questions']):
  ck(focus('document.activeElement.textContent.trim()==='+json.dumps(q['a'][q['correct']])),'controller focuses correct quiz answer '+str(i))
  tap(0);ck(ev('document.activeElement.textContent.trim()')==('Finish quiz' if i==4 else 'Next question'),'answer advances focus to explicit next')
  tap(0)
 ck(stamp('quiz') and coins()==start+4,'quiz controller score awards once')
 click('Back to lounge');click('Domino table chain')
 ck(safe()['ok'],'domino safe portrait',safe())
 solution=ev("""()=>{const P=PowerActivities;function search(x){if(x.done)return x.won?x.used:null;for(let i=0;i<x.tiles.length;i++)if(P.dominoLegal(x,i)){let r=search(P.placeDomino(x,i));if(r)return r}return null}return search(P.domino(P.day()))}""")
 tiles=ev('PowerActivities.domino(PowerActivities.day()).tiles')
 for i in solution:click('Domino '+str(tiles[i][0])+' and '+str(tiles[i][1]))
 ck(stamp('domino') and coins()==start+6,'table chain awards only after all tiles')
 ck(ev('powerRoomAction(10)'),'dispatcher actual cinema')
 ck(safe()['ok'],'cinema safe portrait',safe())
 ck(not stamp('cinema'),'opening reel does not award')
 click('Next frame');click('Next frame')
 ck(p.get_by_role('button',name='Next frame',exact=True).is_disabled(),'choice required before next frame')
 click('Ask the workshop');p.wait_for_timeout(250)
 ck('Frame 3/5' in ev('document.querySelector("[role=status]").textContent'),'manual reel does not advance on timer')
 click('Next frame');ck('Bolt invited Kit' in ev('document.querySelector("section").textContent'),'chosen original branch appears')
 click('Next frame');click('Finish reel')
 ck(stamp('cinema') and coins()==start+8,'all frames & finish award once')
 click('Replay reel');click('Next frame');click('Next frame');click('Ask the lounge');click('Next frame');click('Next frame');click('Finish reel')
 ck(coins()==start+8,'reel replay no duplicate reward')
 ck(ev('powerRoomAction(11)'),'dispatcher actual workshop')
 ck(safe()['ok'],'workshop safe portrait',safe())
 ck(not stamp('workshop'),'opening workshop does not award')
 solution=ev("""()=>{const P=PowerActivities;function search(s){if(s.done)return s.won?s.path:null;for(let i=0;i<25;i++)if(P.cableLegal(s,i)){let x=search(P.cableStep(s,i));if(x)return x}return null}return search(P.cable(P.day()))}""")
 for i in solution[1:]:
  label='Row '+str(i//5+1)+', column '+str(i%5+1)+':'
  ck(focus('(document.activeElement.getAttribute("aria-label")||"").startsWith('+json.dumps(label)+')'),'controller focuses cable cell '+str(i))
  tap(0)
 ck(stamp('workshop') and coins()==start+11,'ordered relay cable completion earns local tickets')
 ck('Completed' in ev('document.querySelector("[role=status]").textContent'),'workshop completion feedback')
 ck(not errors,'no browser page errors',errors)
 # Verify persistence via actual application reload, then replay puzzle cannot double reward.
 p.reload();p.wait_for_function('typeof fixedScene!=="undefined" && fixedScene && hits.length>0')
 ck(all(stamp(k) for k in ['darts','quiz','domino','cinema','workshop']) and coins()==start+11,'five daily completion stamps and tickets persisted')
 ev('powerRoomAction(11)')
 for i in solution[1:]:
  label='Row '+str(i//5+1)+', column '+str(i%5+1)+':'
  p.get_by_role('button',name=re.compile('^'+label)).tap()
 ck(coins()==start+11,'workshop replay after reload no duplicate tickets')
 p.set_viewport_size({'width':920,'height':414})
 p.wait_for_timeout(120)
 ev("""()=>{for(const [k,v] of Object.entries({top:20,right:42,bottom:36,left:74}))document.documentElement.style.setProperty("--native-safe-"+k,v+"px");updateViewport();powerRoomAction(11)}""")
 ck(ev('()=>{let r=dlg.getBoundingClientRect();return r.left>=74&&r.top>=20&&r.right<=878.1&&r.bottom<=378.1&&dlg.scrollWidth<=dlg.clientWidth+1}'),'workshop safe landscape')
 p.screenshot(path='/tmp/nightshift-power-workshop.png')
 ev('powerRoomAction(10)');p.screenshot(path='/tmp/nightshift-power-cinema.png')
 print(json.dumps({'passed':sum(c['pass'] for c in checks),'total':len(checks),'checks':checks},indent=2),flush=True)
 b.close()
 assert all(c['pass'] for c in checks)

assert all(c["pass"] for c in checks), [c for c in checks if not c["pass"]]
