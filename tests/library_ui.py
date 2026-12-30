from pathlib import Path
import json,io,wave,os
from PIL import Image
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script('''
 let localProfiles=Array.from({length:19},(_,i)=>({id:'rom'+i,title:'Cart '+String(i).padStart(2,'0'),file:'cart'+i+'.nes',system:'NES',emulator:i===16?'demo.emu':'',readable:i!==2,source:i===2?'folder':'document',handoff:i===4?'failed':'linked'}))
 localProfiles[1].title=localProfiles[0].title;localProfiles[0].header={format:'Game Boy Advance cartridge header',family:'Game Boy Advance',title:'Synthetic GBA',status:'Header consistency checks passed'};localProfiles[16].history=[{at:1730000000000,state:'chooser',message:'Chooser requested; game start not confirmed.'}]
 window.Station={profiles:()=>JSON.stringify(localProfiles),titles:()=>JSON.stringify({}),pick:()=>window.picked=true,pickFolder:()=>window.folder=true,play:id=>window.opened=id,playProfile:id=>window.preferred=id,apps:()=>JSON.stringify({'demo.app':'Mock app'}),launch:id=>window.launched=id,
 handlers:id=>JSON.stringify([{package:'demo.emu',label:'Demo emulator'}]),systems:()=>JSON.stringify(['Auto / unknown','NES','SNES']),
 updateProfile:(id,title,system,emulator)=>{let p=localProfiles.find(p=>p.id===id);Object.assign(p,{title,system,emulator});return true},
 relink:id=>window.relinked=id,forget:id=>{window.forgotten=id;localProfiles=localProfiles.filter(p=>p.id!==id)},
 inspectVisual:id=>JSON.stringify({format:'Classic iNES',canPreview:true}),previewNesTiles:id=>JSON.stringify({width:128,height:256,pixels:btoa(String.fromCharCode(...Uint8Array.from({length:32768},(_,i)=>i%4)))})}
 ''')
 page.goto((P/'assets/index.html').as_uri())
 page.wait_for_function('typeof fixedScene!=="undefined"&&fixedScene&&hits.length>0')
 page.get_by_role('button',name='Games',exact=True).tap()
 page.get_by_label('Platform filter').select_option('Game Boy Advance')
 assert page.locator('.cabinet-library-row').count()==1
 assert 'Last header: Game Boy Advance' in page.locator('.cabinet-library-row').inner_text()
 page.get_by_label('Platform filter').select_option('')
 page.get_by_role('button',name='＋ Link ROM folder',exact=True).tap()
 assert page.evaluate('folder')
 page.get_by_role('button',name='＋ Link ROM',exact=True).tap()
 assert page.evaluate('picked')
 assert page.evaluate('new Set(roms.map(r=>r[1])).size===19')
 page.get_by_role('button',name='Cart 02',exact=True).tap()
 assert page.get_by_role('button',name='Open with…').is_disabled()
 page.get_by_role('button',name='Relink document to restore access').tap()
 assert page.evaluate("relinked==='rom2'")
 page.get_by_role('button',name='All cabinets').tap()
 page.get_by_role('button',name='Cart 16',exact=True).tap()
 page.get_by_role('button',name='Play with Demo emulator').tap()
 assert page.evaluate("preferred==='rom16'")
 page.get_by_role('button',name='Open with…').tap()
 assert page.evaluate("opened==='rom16'")
 page.get_by_role('button',name='Edit cabinet profile').tap()
 page.get_by_label('Cabinet title').fill('Changed title')
 page.get_by_label('Platform label').select_option('SNES')
 page.get_by_label('Preferred file handler').select_option('')
 page.get_by_role('button',name='Save profile').tap()
 assert page.locator('h2').inner_text()=='Changed title'
 page.get_by_role('button',name='Inspect local game graphics').tap()
 page.get_by_role('button',name='Read local ROM header').tap()
 page.get_by_role('button',name='Preview first CHR bank (512 tiles)').tap()
 assert page.locator('section canvas').count()==2
 page.get_by_label('Tile region size').select_option('16')
 for name in ['Tile right','Tile right','Tile down','Tile down','Tile down']:page.get_by_role('button',name=name,exact=True).tap()
 page.get_by_label('Make index zero transparent').check()
 assert page.get_by_text('Tile column 2 · row 3 · 16 × 16 pixels').count()==1
 assert page.evaluate('''()=>{let c=document.querySelector('canvas[aria-label="Selected tile region preview"]'),d=c.getContext('2d').getImageData(0,0,2,1).data;return c.width===16&&c.height===16&&d[3]===0&&d[4]===90&&d[7]===255}''')
 page.get_by_role('button',name='Assign selected tile region as portrait').tap()
 page.get_by_label('Resident portrait').select_option('Brass')
 page.get_by_role('button',name='Use selected portrait').tap()
 page.get_by_text('Resident portrait assigned to Brass.',exact=False).wait_for()
 page.wait_for_function('portraits[1]?.naturalWidth===16')
 assert page.evaluate('''()=>new Promise(resolve=>{let r=db.transaction('clips').objectStore('clips').get('Brass');r.onsuccess=()=>resolve(r.result instanceof Blob&&r.result.type==='image/png')})''')
 page.get_by_role('button',name='Done',exact=True).tap()
 page.get_by_role('button',name='Local sprite / voice pack').tap()
 page.get_by_role('button',name='Refresh saved pack').tap()
 page.wait_for_function('cabinetArtDb!==null')
 png=io.BytesIO();Image.new('RGBA',(8,8),(50,140,200,255)).save(png,format='PNG')
 audio=io.BytesIO()
 with wave.open(audio,'wb') as f:
  f.setnchannels(1);f.setsampwidth(2);f.setframerate(8000);f.writeframes(bytes(1600))
 manifest=json.dumps({'schema':1,'sprites':[{'id':'fixture','file':'fixture.png'}],'voiceClips':[{'id':'voicefixture','file':'voicefixture.wav'}]}).encode()
 page.get_by_label('Local manifest and matching assets').set_input_files([{'name':'pack.json','mimeType':'application/json','buffer':manifest},{'name':'fixture.png','mimeType':'image/png','buffer':png.getvalue()},{'name':'voicefixture.wav','mimeType':'audio/wav','buffer':audio.getvalue()}])
 page.get_by_text('Pack saved locally.',exact=True).wait_for()
 page.get_by_role('button',name='Preview fixture').tap()
 page.wait_for_function("document.querySelector('section img[alt=fixture]')?.naturalWidth===8")
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Local sprite / voice pack').tap()
 page.get_by_text('1 sprites · 1 voice clips',exact=True).wait_for()
 # Use existing real hub IndexedDB clip store, starting with a previously saved portrait.
 page.evaluate('''()=>new Promise((resolve,reject)=>{const tx=db.transaction('clips','readwrite');tx.objectStore('clips').put(new Blob(['old fixture'],{type:'image/png'}),'Kit');tx.oncomplete=resolve;tx.onerror=reject})''')
 page.get_by_role('button',name='Assign portrait · fixture').tap()
 page.get_by_label('Resident portrait').select_option('Kit')
 page.get_by_role('button',name='Use selected portrait').tap()
 page.get_by_role('button',name='Keep existing asset').wait_for()
 page.get_by_role('button',name='Keep existing asset').tap()
 assert page.evaluate('''()=>new Promise(resolve=>{const r=db.transaction('clips').objectStore('clips').get('Kit');r.onsuccess=()=>r.result.text().then(t=>resolve(t==='old fixture'))})''')
 page.get_by_label('Resident portrait').select_option('Kit')
 page.get_by_role('button',name='Use selected portrait').tap()
 page.get_by_role('button',name='Replace existing asset for Kit').tap()
 page.get_by_text('Resident portrait assigned to Kit.',exact=False).wait_for()
 page.wait_for_function('portraits[0]?.naturalWidth===8')
 page.get_by_role('button',name='Done',exact=True).tap()
 page.get_by_role('button',name='Assign voice line · voicefixture').tap()
 page.get_by_label('Dialogue line ID').select_option('chairs-0')
 page.get_by_role('button',name='Use selected voice clip').tap()
 page.get_by_text('Voice clip assigned to chairs-0.',exact=False).wait_for()
 assert page.evaluate('''()=>new Promise(resolve=>{const r=db.transaction('clips').objectStore('clips').get('chairs-0');r.onsuccess=()=>resolve(r.result instanceof Blob&&r.result.size===1644)})''')
 page.get_by_role('button',name='Done',exact=True).tap()
 # Both assigned copies persist separately from the cabinet pack.
 page.get_by_role('button',name='Back to cabinet').tap()
 page.evaluate('line("chairs",0)')
 page.wait_for_function('!!playing && playing.src.startsWith("blob:")')
 page.evaluate('back();game("rom16","Changed title")')
 page.get_by_role('button',name='Local sprite / voice pack').tap()
 page.get_by_text('1 sprites · 1 voice clips',exact=True).wait_for()
 valid=page.evaluate("""()=>cabinetPackManifest({schema:1,sprites:[{id:'one',file:'one.png'}],voiceClips:[{id:'two',file:'two.ogg'}]})""")
 assert len(valid['sprites'])==1 and len(valid['voiceClips'])==1
 for name in ('../asset.png','https://example.com/a.png','x.exe'):
  assert page.evaluate('(name)=>{try{cabinetPackManifest({schema:1,sprites:[{id:"x",file:name}]});return false}catch(e){return true}}',name)
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Unlink door').tap()
 page.get_by_role('button',name='Keep cabinet').tap()
 assert page.evaluate('typeof forgotten==="undefined"')
 page.get_by_role('button',name='Unlink door').tap()
 page.get_by_role('button',name='Unlink only').tap()
 assert page.evaluate("forgotten==='rom16'&&roms.length===18")
 # Legacy cabinet pagination stays reachable and title disambiguation persists.
 page.get_by_role('button',name='Locate 17').tap()
 assert page.evaluate('pageIndex===2&&area===4')
 page.evaluate("stationResult('Folder scanned','changed')")
 page.get_by_role('button',name='Games',exact=True).tap()
 page.evaluate("panel('Other');cabinetRefreshStatus()")
 assert page.locator('h2').inner_text()=='Other'
 assert not errors,errors
 print('NIGHTSHIFT_PROFILE_UI_PASS: folder, duplicate labels, revoked grant, preferred handler, edits, preview, manifest validation, unlink, Locate, unrelated panel')
 browser.close()
