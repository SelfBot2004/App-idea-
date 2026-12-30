"""Actual original 3D station characters: WebGL, articulation, LOD, bounds and retained routes."""
from pathlib import Path
import os,base64,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
PROOF=Path(os.environ.get('NIGHTSHIFT_CHARACTER_PROOF','/tmp/nightshift-character-art-proof'));PROOF.mkdir(parents=True,exist_ok=True)
checks=0
def ok(v,label):
 global checks
 assert v,label
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=browser.new_page(viewport={'width':920,'height':414},has_touch=True);p.set_default_timeout(25000);p.set_default_navigation_timeout(35000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
 p.add_init_script('''window.fixture=[];window.Station={profiles:()=>JSON.stringify(fixture),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([])}''')
 p.goto((ROOT/'assets/index.html').as_uri());p.wait_for_function('!!gl&&!!fixedScene&&hits.length>0')
 def ev(s,a=None):return p.evaluate(s,a)
 def capture(name,script):
  data=ev(script);assert data.startswith('data:image/png;base64,');(PROOF/name).write_bytes(base64.b64decode(data.split(',',1)[1]))
 # The actual world rendered successfully on entry. Freeze automatic RAF for
 # deterministic proof frame capture; invoke the genuine renderer manually.
 # This avoids screenshot compositor waits under parallel software WebGL load.
 ev("Object.defineProperty(document,'hidden',{configurable:true,value:true})")
 ev("()=>{fixture=curatedCatalog.filter(g=>g.primary).map(g=>{const f=g.files[0];return{id:g.id,file:f.name,title:f.title,source:'folder',size:f.size,readable:true,grantRevision:'1',system:f.system}});refresh();travel(8)}")
 ok(ev("typeof drawStationHuman==='function'&&!!gl&&area===8"),'actual WebGL human renderer')
 # Capture an actual frame at the normal gameplay camera without a dev zoom.
 capture('human-junction-gameplay.png','''()=>{render();paintMarkers();let c=document.createElement('canvas');c.width=width;c.height=height;let q=c.getContext('2d');q.drawImage(document.querySelector('#world'),0,0);q.drawImage(glass,0,0);return c.toDataURL()}''')
 stats=ev('''()=>{let original={x:view.x,z:view.z};view.x=0;view.z=0;
 const r={near:[],far:[],height:[],minY:Infinity,maxY:-Infinity,maxRadius:0,finite:true,animated:true,angles:true,presets:[],positionsSame:true};
 const before=JSON.stringify({player,actors,points,bounds});
 for(let i=-1;i<16;i++){
  resetMesh();drawStationHuman(0,0,i,0,0,false);const a=vertices.slice();
  r.near.push(a.length/6);
  let h=0;for(let j=1;j<a.length;j+=6)h=Math.max(h,a[j]);r.height.push(h);
  resetMesh();drawStationHuman(9,0,i,0,0,false);r.far.push(vertices.length/6);
  resetMesh();drawStationHuman(0,0,i,Math.PI/2,0,false);if(JSON.stringify(vertices)===JSON.stringify(a))r.angles=false;
  resetMesh();drawStationHuman(0,0,i,0,Math.PI/2,true);if(JSON.stringify(vertices)===JSON.stringify(a))r.animated=false;
  for(const angle of [0,Math.PI/2,Math.PI])for(const phase of [0,Math.PI/2,Math.PI*1.5]){
   resetMesh();drawStationHuman(0,0,i,angle,phase,true);
   r.finite=r.finite&&vertices.every(Number.isFinite)
   for(let j=0;j<vertices.length;j+=6){r.minY=Math.min(r.minY,vertices[j+1]);r.maxY=Math.max(r.maxY,vertices[j+1]);r.maxRadius=Math.max(r.maxRadius,Math.hypot(vertices[j],vertices[j+2]))}
  }
 }
 for(const name of StationHumanArt.presets){resetMesh();drawStationHumanPreset(name,0,0,0,0,false,true);r.presets.push([name,vertices.length/6])}
 r.positionsSame=before===JSON.stringify({player,actors,points,bounds});view.x=original.x;view.z=original.z;return r}''')
 ok(len(stats['near'])==17 and min(stats['near'])>1500 and max(stats['near'])<=2200,'bounded detailed original actor mesh')
 ok(max(stats['far'][1:])<=1320 and max(stats['far'][1:])<max(stats['near']),'bounded far actor LOD')
 ok(stats['finite'] and stats['animated'] and stats['angles'],'finite geometry, actual articulation changes and full heading turns')
 ok(stats['minY']>=0 and stats['maxY']<=1.70 and stats['maxRadius']<=.48,'grounded mesh and existing interaction envelope')
 ok(max(stats['height'])-min(stats['height'])>=.14,'distinct authored body heights')
 ok(stats['positionsSame'],'actor/player positions, points and collision bounds untouched')
 ok(all(v<=1320 for _,v in stats['presets']) and ev("!drawStationHumanPreset('unrecognized',0,0,0,0,false)"),'bounded optional generic presets and unknown rejected')
 # Original portrait override keeps the exact uploaded image path, not a fabricated model.
 override=ev('''()=>{const pic=document.createElement('canvas');pic.width=pic.height=2;portraits[0]=pic;resetMesh();drawStationHuman(0,0,0,0,0,false);const r={vertices:vertices.length/6,portrait:StationHumanArt.stats().portrait};delete portraits[0];return r}''')
 ok(override['portrait'] and override['vertices']<=100,'local resident portrait override skips human mesh')
 # Actual WebGL draw count (existing static + movement stream only).
 draw=ev('''()=>{const old=fixedScene.data,oldBounds=JSON.stringify(bounds),orig=gl.drawArrays.bind(gl),fb=gl.bindFramebuffer.bind(gl);let calls=[],frames=0;gl.drawArrays=(...x)=>{calls.push(x);return orig(...x)};gl.bindFramebuffer=(...x)=>{frames++;return fb(...x)};gl.getError();render();const error=gl.getError();gl.drawArrays=orig;gl.bindFramebuffer=fb;return {calls,frames,error,same:fixedScene.data===old,bounds:oldBounds===JSON.stringify(bounds),move:streamSize/6}}''')
 ok(len(draw['calls'])==2 and draw['frames']==0 and draw['error']==0 and draw['calls'][1][2]==draw['move'],'exactly existing two GPU draws and no extra framebuffer')
 ok(draw['same'] and draw['bounds'],'fixed world mesh and collision bounds retained')
 # Pure movement stream emission benchmark, informational cloud timing only;
 # actual phone thermals/FPS remain unverified. Hard geometry cap is enforced.
 bench=ev('''()=>{const loops=8,num=6,start=performance.now();let max=0;for(let k=0;k<loops;k++){resetMesh();streamSize=0;streaming=true;for(let i=0;i<num;i++)drawStationHuman(i*.6,0,i,0,k*.7,true);streaming=false;max=Math.max(max,streamSize/6)}return {actors:loops*num,ms:performance.now()-start,maxMovingVertices:max,typedCapacity:stream.length}}''')
 ok(bench['maxMovingVertices']<=13200 and bench['typedCapacity']<524288,'six near actor stream within hard vertex and typed-buffer budget')
 # Genuine close-up of actual GPU geometry, explicitly debug camera (not gameplay zoom).
 capture('human-lounge-dev-close.png',"""()=>{travel(9);player={x:0,z:2.15};heading=Math.PI;actors=[{i:0,x:-1.8,z:.5,angle:0,walk:false},{i:4,x:-.64,z:.5,angle:.05,walk:false},{i:8,x:.64,z:.5,angle:-.05,walk:false},{i:15,x:1.8,z:.5,angle:0,walk:false}];view.x=0;view.z=.3;view.back=4.9;view.height=2.05;view.tilt=.24;render();return document.querySelector('#world').toDataURL()}""")
 # Standalone authored model line-up with custom noninteractive visitor outfits.
 capture('human-visitors-dev-close.png',"""()=>{resetMesh();streamSize=0;streaming=true;drawStationHumanPreset('field-visitor',-.55,1,0,0,false);drawStationHumanPreset('casual-visitor',.55,1,0,0,false);streaming=false;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const k=view;drawBuffer(movingBuffer,stream.subarray(0,streamSize),true);return document.querySelector('#world').toDataURL()}""")
 # Actual existing meeting UI renders generated thumbnails of the same authored mesh.
 ev("line('chairs',0)");p.locator('#speech').wait_for()
 ok(ev("stage&&StationHumanArt.stats().thumbnails>=1"),'actual resident dialogue thumbnails from same mesh')
 capture('human-dialogue.png',"()=>stage[0].toDataURL()");p.tap('#close')
 # Portrait phone viewport retains world HUD and original movement renderer.
 p.set_viewport_size({'width':360,'height':760});ev("size();travel(8);camera(1);render();paintMarkers()")
 capture('human-junction-portrait.png',"()=>{render();return document.querySelector('#world').toDataURL()}")
 ok(ev('!!gl&&area===8&&hits.length>0'),'portrait world and hit targets remain available')
 ok(not errors,errors);ok(not net,net)
 (PROOF/'character-art-metrics.json').write_text(json.dumps({'geometry':stats,'draw':draw,'cloudEmissionOnly':bench},indent=2))
 browser.close()
 print('NIGHTSHIFT_CHARACTER_ART_UI_PASS',checks,'checks; original articulated humans, exact positions, bounded LOD/two WebGL draws, local portraits preserved, no network')
