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
 p.set_default_timeout(65000)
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
 p.evaluate('guestWorldSync()')
 p.wait_for_function("guestWorldCache.size===8&&[...guestWorldCache.values()].every(q=>q.status==='ready')")
 ok(p.evaluate("[...guestWorldCache.values()].every(q=>q.canvas.width===shapes[q.id][0]&&q.canvas.height===shapes[q.id][1]&&q.speaker===shapes[q.id][4])"),'every exact primary shape and identity')
 ok(p.evaluate("guestWorldCache.size===8&&guestWorldCache.get('streetfighter').canvas.height===80"),'bounded 80-high Ryu canvas')
 ok(p.evaluate("""()=>{const social=guestWorldSocialPoints();return hits.every(h=>points.includes(h[4])||actors.includes(h[4])||(h[4].guestSocial&&social.includes(h[4])&&guestSocialVisible.some(v=>v.e.id===h[4].guestIdentity.id)))}"""),'only visible assigned local guest social hits added')
 ok(p.evaluate("""()=>{const a=guestWorldSocialPoints();return a.length===8&&new Set(a.map(p=>p.guestIdentity.id)).size===8&&a.every((q,i)=>!points.includes(q)&&!actors.includes(q)&&clear(q.x,q.z)&&a.every((r,j)=>i===j||dist(q,r)>1.5))}"""),'all eight distinct clear guest approaches on actual current socket bank')
 # Verify exact authored opposing inward normals, collision and route continuity.
 anchors=p.evaluate("""()=>{const result=[];for(const e of guestWorldCache.values()){const a=e.anchor,s=points.find(q=>q.romId===e.id&&q.socketSlot===e.slot),d=s.guestForward;let all=true;for(let i=0;i<480;i++)if(!guestWorldPosition(e,i*.25))all=false;const walk=route(player,{x:a.approachX,z:a.approachZ});result.push({slot:e.slot,id:e.id,speaker:e.speaker,a,s:{x:s.x,z:s.z},d,all,walk:walk.length,dist:dist(walk.at(-1)||player,{x:a.approachX,z:a.approachZ})})}return result}""")
 ok(len(anchors)==8 and {q['d']['x'] for q in anchors}=={-1,1},'genuine opposing inward normals')
 ok(sum(q['d']['x']==1 for q in anchors)==4 and sum(q['d']['x']==-1 for q in anchors)==4,'four each side')
 ok(all(q['all'] and q['walk'] and q['dist']<.45 and q['a']['fx']==q['d']['x'] and abs(q['a']['approachX']-q['s']['x'])>=2.15 for q in anchors),'3840 clear sway poses, exact reachable inward approaches')
 print('ANCHORS',[(q['slot'],q['s'],q['a']['approachX'],q['a']['approachZ']) for q in anchors],flush=True)
 # Travel with actual path solver, then tap an actual currently rendered guest hit.
 def walk(x,z):
  return p.evaluate("""([x,z])=>{walkTo({x,z},false);for(let i=0;i<500&&paths.length;i++)control(1/30);camera(1);choose();render();paintMarkers();return {player:{...player},remaining:paths.length}}""",[x,z])
 def hit(id):
  return p.evaluate("""id=>{const v=guestSocialVisible.find(q=>q.e.id===id);if(!v)return null;const x=v.rect.screenX+v.rect.w*.5,y=v.rect.screenY+v.rect.h*.5;
   const h=[...hits].reverse().find(h=>x>=h[0]&&x<=h[2]&&y>=h[1]&&y<=h[3]);return h?.[4]?.guestIdentity?.id===id&&x/ratio>20&&x/ratio<innerWidth-20&&y/ratio>65&&y/ratio<innerHeight-65?[x/ratio,y/ratio]:null}""",id)
 # Test one portal each side (near longitudinal centre), with native controller A after tap.
 for q in (anchors[1],anchors[5]):
  a=q['a'];where=None
  for extra in (2.5,3.25,1.75,4.0):
   for dz in (2,-2,3,-3,0):
    walk(a['approachX']+a['fx']*extra,a['approachZ']+dz)
    if p.evaluate("id=>dist(player,guestWorldSocialPoints().find(q=>q.guestIdentity.id===id))>1.12",q['id']):
     where=hit(q['id'])
     if where:break
   if where:break
  ok(where is not None,'actual visible hit '+q['id'])
  p.touchscreen.tap(*where)
  p.wait_for_function("target?.guestSocial||dlg.open")
  p.evaluate("()=>{for(let i=0;i<250&&!dlg.open&&(paths.length||target);i++)control(1/30)}")
  p.get_by_role('heading',name='Talk with '+q['speaker']).wait_for()
  ok(p.evaluate("id=>guestSocialInReach(guestWorldCache.get(id).socialPoint.guestIdentity)",q['id']),'physical approach '+q['id'])
  p.get_by_role('button',name='Back to junction',exact=True).tap()
  p.wait_for_function("id=>near?.guestIdentity?.id===id",arg=q['id'])
  p.evaluate("()=>{NightshiftNativePad.axes(7,0,0,0,0);control(1/60);NightshiftNativePad.button(7,0,true);control(1/60);NightshiftNativePad.button(7,0,false);control(1/60)}")
  p.get_by_role('heading',name='Talk with '+q['speaker']).wait_for()
  p.get_by_role('button',name='Back to junction',exact=True).tap()
  print('TOUCH_AND_PAD',q['id'],flush=True)
 # Projected camera-depth occlusion: insert a temporary test actor directly on
 # the camera ray in front of a currently visible guest, then behind it.
 oc=p.evaluate("""()=>{camera(1);render();const v=guestWorldVisible(t)[0];if(!v)return null;
 const {rect:r}=v, f=project(r.x,0,r.z), d=.16, shift=(s)=>({x:r.x+view.turnS*s,z:r.z+view.turnC*s});
 // view direction moves toward positive depth's opposite in this camera.
 const front=shift(d),back=shift(-d),fp=project(front.x,0,front.z),bp=project(back.x,0,back.z);
 const savedActors=actors; actors=[front]; const frontResult=guestWorldOccluded(r);actors=[back];const backResult=guestWorldOccluded(r);actors=savedActors;
 const oldAmbient=window.ambientGuestOccluders;
 window.ambientGuestOccluders=()=>[{...front,height:1.65,halfWidth:.4}];const ambientFront=guestWorldOccluded(r);
 window.ambientGuestOccluders=()=>[{...back,height:1.65,halfWidth:.4}];const ambientBack=guestWorldOccluded(r);
 if(oldAmbient)window.ambientGuestOccluders=oldAmbient;else delete window.ambientGuestOccluders;
 return {guest:r.depth,front:fp[3],back:bp[3],frontResult,backResult,ambientFront,ambientBack}}""")
 ok(oc and oc['front']<oc['guest']<oc['back'],'actual yaw camera depth direction')
 ok(oc['frontResult'] and not oc['backResult'],'closer projected actor occludes, deeper one does not')
 ok(oc['ambientFront'] and not oc['ambientBack'],'bounded anonymous rendered guest occlusion uses same camera depth')
 p.evaluate("fixture.find(q=>q.id==='kirby').grantRevision='2';refresh()")
 p.wait_for_function("guestWorldCache.get('kirby')?.status==='missing'")
 ok(p.evaluate("!guestWorldSocialPoints().some(q=>q.guestIdentity.id==='kirby')"),'changed local grant withholds exact social affordance')
 ok(not errors,str(errors));ok(not net,str(net));ok(p.evaluate('launches.length===0'),'no emulator progress inferred')
 print('NIGHTSHIFT_OPPOSITE_GUESTS_PASS',CHECKS,'3840 pose checks, opposing touch and gamepad, projected depth and stale grant',flush=True)
 b.close()
