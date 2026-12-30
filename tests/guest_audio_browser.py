"""Local exact-grant guest audio, actual Chromium decode/play; synthetic silence only."""
from pathlib import Path
from io import BytesIO
import wave, os
from playwright.sync_api import sync_playwright
EXE=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome')
ROOT=Path(__file__).resolve().parents[1]

def wav(seconds,name):
    buf=BytesIO()
    with wave.open(buf,'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(8000)
        f.writeframes(b'\x00\x00'*int(seconds*8000))
    return {'name':name,'mimeType':'audio/wav','buffer':buf.getvalue()}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=EXE,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=browser.new_page(viewport={'width':740,'height':320},has_touch=True)
    p.set_default_timeout(12000)
    errors=[];net=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    p.add_init_script("""window.mockProfiles=[];window.launches=[];window.Station={
      profiles:()=>JSON.stringify(mockProfiles),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),
      handlers:()=>JSON.stringify([]),updateProfile:()=>true,playChecked:(...a)=>launches.push(a)}""")
    def fixture():
        p.wait_for_function('!!fixedScene&&!!gl&&!!db')
        p.evaluate("""()=>{for(const g of curatedCatalog)for(const [rank,f] of g.files.entries())
          mockProfiles.push({id:g.id+'-'+rank,title:f.title,file:f.name,size:f.size,source:'folder',grantRevision:'1',system:f.system,readable:true});refresh()}""")
    def button(n):return p.get_by_role('button',name=n,exact=True)
    def tap(n):button(n).tap()
    def status(s):p.wait_for_function('s=>document.querySelector("#guest-audio-status")?.textContent.includes(s)',arg=s)
    def press(i,on):p.evaluate('([i,on])=>{NightshiftNativePad.button(7,i,on);control(1/60)}',[i,on])
    def pad(i):press(i,True);press(i,False)
    def focus(name):
        for _ in range(55):
            if p.evaluate('n=>document.activeElement?.getAttribute("aria-label")===n||document.activeElement?.textContent.trim()===n',name):return True
            pad(13)
        return False
    def open_audio(controller=False):
        el=p.locator('#guest-audio')
        if not el.evaluate('e=>e.open'):
            name=el.locator('summary').inner_text()
            if controller:
                p.evaluate('()=>{NightshiftNativePad.axes(7,0,0,0,0);control(1/60)}')
                assert focus(name),name
                pad(0)
            else:el.locator('summary').tap()
        assert el.evaluate('e=>e.open')
    def start(id='mario-waiting',mode='manual',profile='mario-0'):
        p.evaluate('([id,mode,profile])=>guestStartStory(id,mode,profile)',[id,mode,profile])
        p.locator('#guest-caption').wait_for()
        open_audio()
        p.wait_for_function('document.querySelector("#guest-audio-status").textContent!=="Checking local recording slots…"')
    def playing():
        p.wait_for_function('!!guestAudioRun&&!guestAudioRun.audio.paused&&playing===guestAudioRun.audio')
    def stopped():assert p.evaluate('guestAudioRun===null&&playing===null')
    p.goto((ROOT/'assets/index.html').as_uri());fixture()
    p.evaluate("""()=>{for(const [k,v] of Object.entries({top:15,right:18,bottom:36,left:42}))document.documentElement.style.setProperty('--native-safe-'+k,v+'px');updateViewport()}""")
    p.evaluate("guestStartStory('mario-waiting','manual','mario-0')")
    open_audio(controller=True)
    p.wait_for_function('document.querySelector("#guest-audio-status").textContent!=="Checking local recording slots…"')
    assert 'guest-mario-waiting--base-0' in p.locator('#guest-audio-line-id').inner_text()
    assert 'NOT DIALOGUE' in p.locator('#guest-audio').inner_text()
    assert button('Play caption recording').is_disabled() and button('Play speaker cue (not dialogue)').is_disabled()
    stopped()
    caption=p.get_by_label('Import caption recording',exact=True)
    cue=p.get_by_label('Import speaker cue',exact=True)
    caption.set_input_files(wav(2.3,'local-caption.wav'))
    status('Saved local caption recording')
    p.wait_for_function('!document.querySelector("#guest-audio button").disabled')
    cue.set_input_files(wav(.7,'local-cue.wav'))
    status('Saved local speaker cue')
    p.wait_for_function('document.querySelector("#guest-audio summary").textContent.includes("caption saved")')
    stopped() # importing never plays sound
    assert p.evaluate('guestAudioInventory().then(a=>a.length)')==2
    tap('Play caption recording');playing()
    assert 'User-supplied caption recording' in p.locator('#guest-audio-status').inner_text()
    assert focus('Stop this audio');pad(0);stopped()
    tap('Play speaker cue (not dialogue)');playing()
    status('not spoken dialogue')
    tap('Next caption →');stopped()
    assert 'base-1' in p.locator('#guest-audio-line-id').inner_text()
    p.wait_for_function('document.querySelector("#guest-audio-status").textContent!=="Checking local recording slots…"')
    assert button('Play caption recording').is_disabled() and button('Play speaker cue (not dialogue)').is_disabled()
    tap('Next caption →');stopped()
    p.wait_for_function('document.querySelector("#guest-audio-status").textContent!=="Checking local recording slots…"')
    assert button('Play caption recording').is_disabled() and button('Play speaker cue (not dialogue)').is_enabled()
    tap('Play speaker cue (not dialogue)');playing();tap('Previous caption');stopped()
    # Reload then prove durable exact slot with no surprise autoplay.
    p.reload();fixture();start()
    assert button('Play caption recording').is_enabled() and button('Play speaker cue (not dialogue)').is_enabled();stopped()
    # Rejected imports cannot replace an existing valid clip.
    caption=p.get_by_label('Import caption recording',exact=True)
    caption.set_input_files(wav(9.5,'too-long.wav'));status('longer than this slot')
    assert p.evaluate('guestAudioInventory().then(a=>a.map(r=>r.name).sort())')==['local-caption.wav','local-cue.wav']
    caption.set_input_files({'name':'too-big.wav','mimeType':'audio/wav','buffer':b'0'*2000001});status('size limit')
    caption.set_input_files({'name':'bad.wav','mimeType':'audio/wav','buffer':b'bad audio'});status('could not be read')
    cue=p.get_by_label('Import speaker cue',exact=True)
    cue.set_input_files(wav(2.5,'too-long-cue.wav'));status('longer than this slot')
    assert p.evaluate('guestAudioInventory().then(a=>a.length)')==2
    # Actual visibility change cancels manual audio and leaves it stopped on return.
    tap('Play caption recording');playing()
    p.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
    stopped();status('hidden')
    p.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
    stopped()
    # Default automatic captions use no sound, and auto mode disables recording imports.
    start(mode='auto');stopped()
    assert p.get_by_label('Import caption recording').is_disabled()
    tap('Pause auto');stopped()
    assert p.get_by_label('Import caption recording').is_enabled()
    # Opt in using the controller's focused SELECT change, then explicitly resume.
    assert focus('Automatic-caption audio');pad(15)
    assert p.get_by_label('Automatic-caption audio').input_value()=='dialogue'
    stopped()
    tap('Resume auto');playing()
    tap('Pause auto');stopped()
    tap('Resume auto');playing()
    p.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
    stopped();assert 'PAUSED' in p.locator('#guest-status').inner_text()
    p.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
    stopped()
    # A new meeting resets the setting to manual, even if it was opted in previously.
    start();assert p.get_by_label('Automatic-caption audio').input_value()=='manual';stopped()
    tap('Play caption recording');playing()
    p.evaluate("mockProfiles.find(q=>q.id==='mario-0').grantRevision='2'")
    p.get_by_role('heading',name='Guest meeting unavailable').wait_for()
    stopped()
    # New grant on same ID cannot use old clips; manager can remove old copies.
    start();assert button('Play caption recording').is_disabled() and button('Play speaker cue (not dialogue)').is_disabled()
    p.evaluate("guestStoryDetails('mario-waiting','mario-0')");tap('Read manually');open_audio()
    assert 'base-0' in p.locator('#guest-audio-line-id').inner_text()
    # Controller B closes all current local audio; simulated safe constraints are real DOM.
    pad(1);assert not p.locator('dialog').is_visible();stopped()
    p.evaluate("guestMeetingsMenu('mario-0')");tap('Manage saved guest audio')
    p.get_by_text('guest-mario-waiting--base-0',exact=True).wait_for()
    assert '2 / 512' in p.locator('section').inner_text()
    remove=p.get_by_role('button',name='Remove this local copy').first
    remove.tap();button('Confirm remove this copy').tap()
    p.wait_for_function("document.querySelector('section [role=status]').textContent.includes('1 / 512')")
    assert p.evaluate('guestAudioInventory().then(a=>a.length)')==1
    # Restore our *synthetic* fixture revision to test close while actual audio plays.
    p.evaluate("mockProfiles.find(q=>q.id==='mario-0').grantRevision='1'")
    start()
    button=('Play caption recording' if button('Play caption recording').is_enabled() else 'Play speaker cue (not dialogue)')
    p.get_by_role('button',name=button,exact=True).tap();playing();p.tap('#close');stopped()
    assert not p.locator('dialog').is_visible()
    assert p.evaluate('guestAudioChecks.size===0&&launches.length===0')
    assert not errors,errors
    assert not net,net
    print('GUEST_AUDIO_WEBGL_PASS local PCM silence import/decode/play, cue vs caption, line and exact grant keys, bounds and rejected replacement, persistent records, opt-in auto/pause/hidden/close, D-pad and touch, stale rev stop, manager delete, no network or native launch')
    browser.close()
