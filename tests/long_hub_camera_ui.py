"""Longitudinal indoor hall, actual WebGL opposing portal geometry + camera-relative input.
Synthetic linked metadata only. No physical Android or GPU frame-rate claim.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
OUT=Path(os.environ.get('NIGHTSHIFT_LONG_CAMERA_PROOF','/tmp/nightshift-long-camera-proof'));OUT.mkdir(parents=True,exist_ok=True)
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
capture=os.environ.get('NIGHTSHIFT_LONG_CAMERA_CAPTURE')=='1'
def shot(p,name):
 if capture:p.screenshot(path=str(OUT/name),timeout=90000)
def ok(v,label):
 global checks
 checks+=1
 assert v,label
# Match actual pointer resolver, including projected polygon, not bounding boxes.
PICK_JS="""(id)=>{for(const h of hits.filter(h=>h[4]?.romId===id&&h.poly)){
 const corners=h.poly;
 for(const s of [.15,.32,.50,.68,.85])for(const t of [.15,.32,.50,.68,.85]){
  const u=(1-t)*((1-s)*corners[0][0]+s*corners[1][0])+t*((1-s)*corners[3][0]+s*corners[2][0]);
  const v=(1-t)*((1-s)*corners[0][1]+s*corners[1][1])+t*((1-s)*corners[3][1]+s*corners[2][1]);
  if(u<0||u>width||v<0||v>height||!hitContains(h,u,v)||document.elementFromPoint(u/ratio,v/ratio)!==glass)continue;
  let found=null,face=null;
  for(let i=hits.length-1;i>=0;i--){const r=hits[i];if(!hitContains(r,u,v))continue;if(r.poly){if(!face||r.depth<face.depth)face=r;continue}found=r;break}
  if((found||face)?.[4]===h[4])return {x:u/ratio,y:v/ratio,id}
 }
}return null}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':920,'height':414},has_touch=True,reduced_motion='no-preference')
 p.set_default_timeout(60000)
 errs=[];network=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 p.add_init_script("""window.mockProfiles=[];window.romActions=[];
 Object.defineProperty(navigator,'deviceMemory',{value:4,configurable:true});
 window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),playChecked:id=>romActions.push(id),pick:()=>{},pickFolder:()=>{}}""")
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!gl&&!!fixedScene&&hits.length>0')
 p.evaluate("""()=>{mockProfiles=curatedCatalog.filter(g=>g.primary).map(g=>{const f=g.files[0];return {id:g.id,file:f.name,title:f.name,size:f.size,source:'folder',readable:true,system:f.system,grantRevision:'1'}});refresh();camera(1);render();paintMarkers()}""")
 start=p.evaluate("""()=>({bounds:[...bounds],player:{...player},view:{...view},screen:[width,height],
  long:renderLongitudinalHubActive(),fixture:renderCeilingPattern(),portals:points.filter(q=>Number.isInteger(q.socketSlot)).map(q=>({id:q.romId,x:q.x,z:q.z,face:q.doorFace}))})""")
 ok(start['bounds']==[-9,9,-17,17] and start['long'],'actual 18×34m longitudinal layout')
 ok(start['player']=={'x':0,'z':8},'entry is actual authored spawn')
 ok(len(start['portals'])==8 and sum(q['x']<0 for q in start['portals'])==4 and sum(q['x']>0 for q in start['portals'])==4,'four real linked portals on each opposing wall')
 for q in start['portals']:ok(len({v[0] for v in q['face']})==1,'actual side-facing vertical polygon')
 visible_ids=p.evaluate('()=>{const pick='+PICK_JS+';return points.filter(q=>Number.isInteger(q.socketSlot)&&pick(q.romId)).map(q=>q.romId)}')
 visibles=[q for q in start['portals'] if q['id'] in visible_ids]
 ok(any(q['x']<0 for q in visibles) and any(q['x']>0 for q in visibles) and len(visibles)>=4,'wide entry has pickable doors on both long sides')
 print('LONG_HUB_ENTRY_PASS',checks,flush=True);shot(p,'wide-long-hall.png')
 touch=p.evaluate(PICK_JS,visibles[0]['id'])
 ok(touch is not None,'actual visible polygon target')
 p.touchscreen.tap(touch['x'],touch['y'])
 p.wait_for_function("id=>target&&target.romId===id",arg=touch['id'])
 previous=p.evaluate('({x:player.x,z:player.z})')
 p.wait_for_function('q=>Math.hypot(player.x-q.x,player.z-q.z)>.55',arg=previous)
 ok(p.evaluate('romActions.length===0'),'real touch walks to exact door, not emulator')
 p.evaluate('halt()')
 # Batch scene/hit checks in one browser call to avoid repeated WebGL host RPC overhead.
 doors=p.evaluate("()=>{const pick="+PICK_JS+";const out=[];for(const q of points.filter(q=>Number.isInteger(q.socketSlot))){"+
 """ const cell=closestCell(q);player={x:cell.x,z:cell.z};halt();save.zoom=0;camera(1);render();paintMarkers();
   const f=project(q.x,0,q.z),back=ground(f[0],f[1]),pl=project(player.x,0,player.z);
   const eye=Array.from(gl.getUniform(program,uniforms.eye)),turn=Array.from(gl.getUniform(program,uniforms.turn)),lens=Array.from(gl.getUniform(program,uniforms.lens));
   let err=0;
   for(const c of q.doorFace){
    const dx=c[0]-eye[0],dy=c[1]-eye[1],dz=c[2]-eye[2];
    const rx=dx*turn[0]-dz*turn[1],rz=dx*turn[1]+dz*turn[0],depth=-rz*lens[0]-dy*lens[1];
    const u=(rx*lens[2]/depth+1)*width/2,v=(1-(dy*lens[0]-rz*lens[1])*lens[3]/depth)*height/2;
    const a=project(...c);err=Math.max(err,Math.hypot(a[0]-u,a[1]-v));
   }
   out.push({id:q.romId,clear:clear(player.x,player.z),eyeX:eye[0],yaw:view.yaw,width,height,pl,
    inverse:Math.hypot(back[0]-q.x,back[1]-q.z),shaderPixelError:err,
    polygon:hits.some(h=>h[4]===q&&h.poly&&h.depth>0),glError:gl.getError(),pickable:!!pick(q.romId)});
 }return out}""")
 for d in doors:
  ok(d['clear'] and -9<d['eyeX']<9 and d['glError']==0,'reachable side portal with eye inside hall width')
  ok(0.05*d['width']<d['pl'][0]<.95*d['width'] and .10*d['height']<d['pl'][1]<.94*d['height'],'player stays visibly framed at actual side portal')
  ok(d['inverse']<1e-7 and d['shaderPixelError']<.01 and d['polygon'],'exact ground inverse + projected shader matches CPU + physical polygon')
  ok(d['pickable'],'actual nearby polygon topmost and visible')
 # Opposing yaw signs steer to the respective walls.
 ok(all(d['yaw']>0 for d in doors[:4]) and all(d['yaw']<0 for d in doors[4:]),'side-aware yaw signs')
 west=start['portals'][2]['id']
 zoom=p.evaluate("""id=>{const q=points.find(q=>q.romId===id),cell=closestCell(q);player={x:cell.x,z:cell.z};save.zoom=0;camera(1);const wide={...view},w=project(q.x,2,q.z)[2];
  save.zoom=1;camera(.25);const eased={...view};camera(1);const close={...view},c=project(q.x,2,q.z)[2];render();paintMarkers();
  return {wide,eased,close,w,c}}""",west)
 ok(zoom['close']['back']<zoom['eased']['back']<zoom['wide']['back'] and zoom['c']>zoom['w'],'close toggle eased and larger portal scale')
 print('LONG_HUB_PORTALS_ZOOM_PASS',checks,flush=True);shot(p,'close-west-door.png')
 east=start['portals'][6]['id']
 p.evaluate("""id=>{const q=points.find(q=>q.romId===id),c=closestCell(q);player={x:c.x,z:c.z};camera(1);render();paintMarkers()}""",east)
 shot(p,'close-east-door.png')
 # Actual manual move() at a clear point derived from the authored route grid.
 manual=p.evaluate("""()=>{const c=nav.cells.find(c=>c&&c.x>4&&c.x<7&&Math.abs(c.z)<10&&clear(c.x,c.z)&&[[-.45,-.45],[-.45,.45],[.45,-.45],[.45,.45]].every(a=>clear(c.x+a[0],c.z+a[1])));
  if(!c)return null;save.zoom=0;player={x:c.x,z:c.z};halt();camera(1);
  const basis=[view.turnC,view.turnS],g0=project(player.x,0,player.z),s0={...player};move(.05,1,0,false);
  const g1=project(player.x,0,player.z),right=[player.x-s0.x,player.z-s0.z];
  player={...s0};halt();camera(1);move(.05,0,-1,false);const up=[player.x-s0.x,player.z-s0.z],gu=project(player.x,0,player.z);
  player={...s0};halt();camera(1);NightshiftNativePad.axes(7,0,0,0,0);control(1/60);
  NightshiftNativePad.axes(7,1,0,0,0);control(.04);NightshiftNativePad.axes(7,0,0,0,0);control(1/60);
  const ctrl=[player.x-s0.x,player.z-s0.z];
  player={...s0};halt();camera(1);keys.add('d');control(.04);keys.delete('d');const key=[player.x-s0.x,player.z-s0.z];
  player={...s0};halt();camera(1);const q=points.find(q=>q.romId);const routeCells=route(player,q);let intended=null,actual=null;
  if(routeCells.length){const next=routeCells[0],dx=next.x-player.x,dz=next.z-player.z,d=Math.hypot(dx,dz);if(d>.04){intended=[dx/d,dz/d];paths=routeCells;const old={...player};move(.02,0,0,false);actual=[player.x-old.x,player.z-old.z];halt()}}
  return {basis,right,up,ctrl,key,screenRight:[g1[0]-g0[0],g1[1]-g0[1]],screenUp:[gu[0]-g0[0],gu[1]-g0[1]],intended,actual}
 }""")
 ok(manual is not None and abs(manual['basis'][1])>.05,'actual nonzero side yaw/basis')
 c,s=manual['basis']
 dot=lambda v,a,b:v[0]*a+v[1]*b
 ok(dot(manual['right'],c,-s)>.1 and abs(dot(manual['right'],s,c))<1e-5 and manual['screenRight'][0]>0 and abs(manual['screenRight'][1])<1e-5,'manual right stays screen-relative, preserves basis/axis')
 ok(dot(manual['up'],-s,-c)>.1 and abs(dot(manual['up'],c,-s))<1e-5 and manual['screenUp'][1]<0,'manual up moves screen-forward')
 ok(dot(manual['ctrl'],c,-s)>.05 and abs(dot(manual['ctrl'],s,c))<.02,'controller axis uses same camera-relative path')
 ok(dot(manual['key'],c,-s)>.05 and abs(dot(manual['key'],s,c))<.02,'keyboard uses same camera-relative path')
 if manual['intended'] is not None:
  a=manual['actual'];d=manual['intended'];ok(dot(a,*d)>.05 and abs(dot(a,-d[1],d[0]))<1e-5,'autopath direction remains world-relative')
 print('LONG_HUB_INPUT_PASS',checks,flush=True)
 venues=p.evaluate("""()=>{const out=[];save.zoom=0;for(const q of points.filter(q=>q.venueId===-1||q.venueId>=9)){
  const cc=closestCell(q);player={x:cc.x,z:cc.z};halt();camera(1);render();paintMarkers();const f=project(q.x,0,q.z),r=ground(f[0],f[1]);
  out.push({name:q.name,id:q.venueId,clear:clear(player.x,player.z),inverse:Math.hypot(r[0]-q.x,r[1]-q.z),visible:hits.some(h=>h[4]===q&&h[2]>0&&h[0]<width&&h[1]<height&&h[3]>0)})
 }return out}""")
 ok(len(set(q['id'] for q in venues))>=4,'actual side-wing and north-end venue entrances')
 for q in venues:ok(q['clear'] and q['visible'] and q['inverse']<1e-7,'side/end entrance clear projected hit')
 # Narrow phone nearby side-door targets still work.
 p.set_viewport_size({'width':360,'height':800});p.wait_for_function('height>width')
 portrait=p.evaluate("""id=>{const q=points.find(q=>q.romId===id),cc=closestCell(q);player={x:cc.x,z:cc.z};camera(1);render();paintMarkers();const f=project(q.x,0,q.z),r=ground(f[0],f[1]);
  return {w:width,h:height,pl:project(player.x,0,player.z),inverse:Math.hypot(r[0]-q.x,r[1]-q.z),visible:hits.some(h=>h[4]===q&&h.poly&&h[2]>0&&h[0]<width&&h[1]<height&&h[3]>0)}}""",west)
 ok(portrait['inverse']<1e-7 and portrait['visible'] and 0<portrait['pl'][0]<portrait['w'],'portrait nearby side polygon and player remain visible')
 p.set_viewport_size({'width':920,'height':414});p.wait_for_function('width>height')
 p.emulate_media(reduced_motion='reduce')
 perf=p.evaluate("""()=>{camera(1);let n=0,f=0,draw=gl.drawArrays.bind(gl),fb=gl.bindFramebuffer.bind(gl);
 gl.drawArrays=(...a)=>{n++;return draw(...a)};gl.bindFramebuffer=(...a)=>{f++;return fb(...a)};
 render();const err=gl.getError();gl.drawArrays=draw;gl.bindFramebuffer=fb;return {n,f,err,stats:renderAtmosphereStats(),fixture:renderCeilingPattern()}}""")
 ok(perf['n']==2 and perf['f']==0 and perf['err']==0 and perf['stats']['lowEnd'] and perf['stats']['motes']==0,'two draws, no FBO, low-end budget, reduced motion')
 ok(perf['fixture']['axis']=='z' and perf['fixture']['rows']>=1,'longitudinal baked fixture rows, no invented spacing')
 p.evaluate('travel(9);camera(1)')
 ok(p.evaluate('view.yaw===0&&JSON.stringify(renderScreenMove(.7,-.4))===JSON.stringify([.7,-.4])'),'other rooms reset yaw and preserve controls')
 ok(not errs and not network,'no page errors/network requests')
 print('NIGHTSHIFT_LONG_HUB_CAMERA_PASS',checks,json.dumps({'entry':start,'visible':list(q['id'] for q in visibles),'touch':touch,'doors':doors,'zoom':zoom,'manual':manual,'venues':venues,'portrait':portrait,'performance':perf}))
 b.close()
