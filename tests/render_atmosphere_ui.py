"""Real WebGL renderer integration. No emulator or physical GPU benchmark claims."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(os.environ.get('NIGHTSHIFT_TEST_ROOT',Path(__file__).resolve().parents[1])).resolve()
PROOF=Path(os.environ.get('NIGHTSHIFT_RENDER_PROOF','/tmp/nightshift-render-proof'));PROOF.mkdir(parents=True,exist_ok=True)
CHROME=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
checks=0
def ok(value,label):
 global checks
 checks+=1
 assert value,label
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':920,'height':414},has_touch=True,reduced_motion='no-preference')
 errs=[];network=[]
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
 # Actual visual scenes, synthetic cabinet metadata only. Fixed clock phase
 # here verifies renderer integration/cache, not the London DST algorithm.
 page.add_init_script("""window.mockProfiles=[];window.mockPhase='evening';window.phaseCalls=0;
 Object.defineProperty(navigator,'deviceMemory',{value:4,configurable:true});
 Object.defineProperty(navigator,'hardwareConcurrency',{value:4,configurable:true});
 window.RenderMockClock={phase:()=>{phaseCalls++;return mockPhase}};
 window.Station={profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),pick:()=>{},pickFolder:()=>{}}""")
 page.goto((ROOT/'assets/index.html').as_uri());page.wait_for_function('!!gl&&!!fixedScene&&hits.length>0')
 # If root's StationUKClock const exists, use the real API through the renderer.
 # A stand-in is only necessary when this lane's independent source lacks it.
 page.evaluate("""()=>{if(typeof StationUKClock==='undefined')window.StationUKClock=window.RenderMockClock;
 mockProfiles=curatedCatalog.filter(g=>g.primary).map(g=>{const f=g.files[0];return {id:g.id,file:f.name,title:f.name,size:f.size,source:'folder',readable:true,system:f.system,grantRevision:'1'}});refresh()}""")
 metrics=[]
 for a in [8,9,10,11]:
  page.evaluate("""a=>{if(area!==a){area=a;layout();populate();camera(1);bake();choose()}}""",a)
  result=page.evaluate("""()=>{const orig=gl.drawArrays.bind(gl),origFB=gl.bindFramebuffer.bind(gl);
   let draw=[],fb=0;gl.drawArrays=(...args)=>{draw.push(args);return orig(...args)};gl.bindFramebuffer=(...args)=>{fb++;return origFB(...args)};
   let old=fixedScene.data, oldLength=old.length, targets=points.map(p=>[p.x,p.z,p.name]), oldProj=[...project(1,0,-1)],oldBounds=[...bounds];
   const oldBuffer=new Uint8Array(old.buffer,old.byteOffset,old.byteLength);let hash=2166136261;
   for(let i=0;i<oldBuffer.length;i++)hash=Math.imul(hash^oldBuffer[i],16777619);
   gl.getError();render();const error=gl.getError();gl.drawArrays=orig;gl.bindFramebuffer=origFB;
   return {area,draw,fb,staticVertices:oldLength/6,movingVertices:streamSize/6,bakedSame:fixedScene.data===old,
    projectionSame:JSON.stringify(project(1,0,-1))===JSON.stringify(oldProj),inverse:ground(oldProj[0],oldProj[1]),
    unchangedTargets:JSON.stringify(targets)===JSON.stringify(points.map(p=>[p.x,p.z,p.name])),boundsSame:JSON.stringify(oldBounds)===JSON.stringify(bounds),
    error,hash:hash>>>0,stats:renderAtmosphereStats(),colour:[...renderRoomLighting(area)]}
  }""")
  ok(result['error']==0 and result['fb']==0 and len(result['draw'])==2,'two actual WebGL draws, no framebuffer post-process')
  ok(result['draw'][0][2]==result['staticVertices'] and result['draw'][1][2]==result['movingVertices'],'draws submit only original static and movement geometry')
  ok(result['bakedSame'] and result['projectionSame'] and result['unchangedTargets'] and result['boundsSame'],'no mesh rebuild, hit target, or bounds mutation per frame')
  ok(abs(result['inverse'][0]-1)<1e-7 and abs(result['inverse'][1]+1)<1e-7,'project / ground inverse remains exact')
  stats=result['stats'];ok(stats['lowEnd'] and stats['glows']<=24 and stats['glowCache']<=32 and stats['motes']<=5 and stats['contacts']<=3,'A15-tier hard caps')
  metrics.append(result)
  if a==8:page.screenshot(path=str(PROOF/'atmosphere-hub.png'))
  if a==9:page.screenshot(path=str(PROOF/'atmosphere-lounge.png'))
 ok(len({tuple(r['colour'][:3]) for r in metrics})==4,'distinct authored room palettes')
 # Time-phase conversion is cached for at least 45 seconds and correct
 # after expiry/backwards jumps, without using device-local timezone.
 phase=page.evaluate("""()=>{let before=renderPhaseReads,old=renderClockRef;const start=Date.now();
   renderClockRef=null;renderClockStamp=-Infinity;const a=renderUKPhase(start),n1=renderPhaseReads;
   const b=renderUKPhase(start+1000),c=renderUKPhase(start+44999),n2=renderPhaseReads;
   renderUKPhase(start+45000);const n3=renderPhaseReads;renderUKPhase(start-1000);const n4=renderPhaseReads;
   const clockExists=typeof StationUKClock!=='undefined';
   return {a,b,c,before,n1,n2,n3,n4,clockExists,warm:renderPhaseTone.evening,cool:renderPhaseTone.night}
  }""")
 ok(phase['clockExists'] and phase['n1']-phase['before']==1 and phase['n2']==phase['n1'] and phase['n3']==phase['n2']+1 and phase['n4']==phase['n3']+1,'45s clock cache, backward refresh')
 ok(phase['warm'][0]>phase['warm'][2] and phase['cool'][2]>phase['cool'][0],'evening warmer than night')
 # Use cache values for deterministic actual shader uniform proof, then
 # restore the live clock. The real UK phase policy is independently tested.
 variant=page.evaluate("""()=>{const values={};
  for(const key of ['day','evening','night']){
   renderClockRef=StationUKClock;renderClockStamp=Date.now();renderClockPhase=key;
   render();values[key]={mood:Array.from(gl.getUniform(program,uniforms.mood)),bright:gl.getUniform(program,uniforms.brightness)}
  }
  renderClockStamp=-Infinity;render();return values
 }""")
 ok(variant['evening']['mood'][0]>variant['night']['mood'][0] and variant['evening']['mood'][2]<variant['night']['mood'][2] and variant['day']['bright']>variant['night']['bright'],'actual WebGL clock-phase uniforms')
 page.emulate_media(reduced_motion='reduce')
 reduced=page.evaluate('()=>{render();return renderAtmosphereStats()}')
 ok(reduced['reducedMotion'] and reduced['motes']==0 and reduced['glows']<=24,'reduced motion disables ambient particles with same budgets')
 page.emulate_media(reduced_motion='no-preference')
 restored=page.evaluate('()=>{render();return renderAtmosphereStats()}')
 ok(not restored['reducedMotion'] and restored['motes']<=5,'runtime motion preference change')
 ok(not errs and not network,'no errors or network requests')
 print('NIGHTSHIFT_RENDER_ATMOSPHERE_PASS',checks,'checks',json.dumps({'rooms':metrics,'reduced':reduced,'normal':restored,'phase':phase}))
 b.close()
