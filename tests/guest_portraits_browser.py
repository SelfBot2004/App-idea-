"""Actual DOM/IndexedDB/guest sprite linkage with synthetic pixels only. No user ROM content."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BINARY','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':920,'height':414},has_touch=True)
 page.set_default_timeout(15000)
 errors=[];network=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda e:network.append(e.url) if e.url.startswith(('http:','https:','ws:','wss:')) else None)
 page.add_init_script('''window.fixture=[{id:"mario-land",file:"Super Mario Land (World) (Rev 1).gb",title:"Super Mario Land (World) (Rev 1).gb",size:65536,readable:true,source:"folder",system:"Game Boy",grantRevision:"1"},{id:"yellow",file:"Pokemon - Yellow Version - Special Pikachu Edition (USA, Europe) (CGB+SGB Enhanced).gb",title:"Pokémon Yellow",size:1048576,readable:true,source:"folder",system:"Game Boy",grantRevision:"1"},{id:"sonic1",file:"Sonic The Hedgehog (USA, Europe).md",title:"Sonic the Hedgehog",size:524288,readable:true,source:"folder",system:"Mega Drive / Genesis",grantRevision:"1"}];window.requests=[];window.Station={
 profiles:()=>JSON.stringify(fixture),titles:()=>JSON.stringify({}),apps:()=>JSON.stringify({}),handlers:()=>JSON.stringify([]),updateProfile:()=>true,playChecked:(id,rev)=>requests.push([id,rev]),
 previewVerifiedSprite:id=>JSON.stringify(id==="sonic2"?{width:32,height:48,label:"Sonic · Sonic the Hedgehog 2",palette:"MD-RGB3",pixels:btoa(Array.from({length:1536},(_,i)=>String.fromCharCode(i%16)).join("")),rgb:btoa(Array.from({length:48},(_,i)=>String.fromCharCode(i)).join("")),grantRevision:fixture.find(p=>p.id===id).grantRevision}:id==="smw"?{width:16,height:32,label:"Mario · Super Mario World",palette:"SNES-RGB5",pixels:btoa(Array.from({length:512},(_,i)=>String.fromCharCode(i%16)).join("")),rgb:btoa(Array.from({length:48},(_,i)=>String.fromCharCode(i)).join("")),grantRevision:fixture.find(p=>p.id===id).grantRevision}:id==="sonic1"?{width:32,height:40,label:"Sonic · Sonic the Hedgehog",palette:"MD-RGB3",pixels:btoa(Array.from({length:1280},(_,i)=>String.fromCharCode(i%16)).join("")),rgb:btoa(Array.from({length:48},(_,i)=>String.fromCharCode(i)).join("")),grantRevision:fixture.find(p=>p.id===id).grantRevision}:{width:16,height:16,label:id==="yellow"?"Pikachu · Pokémon Yellow":"Mario · Super Mario Land (World) (Rev 1)",palette:id==="yellow"?"DMG-D0":"DMG-E4",pixels:btoa(Array.from({length:256},(_,i)=>String.fromCharCode(i%4)).join("")),grantRevision:fixture.find(p=>p.id===id).grantRevision})}''')
 page.goto(Path('assets/index.html').resolve().as_uri())
 page.wait_for_function('!!fixedScene && !!gl && !!db')
 page.evaluate('game("mario-land","Mario")')
 page.get_by_role('button',name='Verified local game sprite').tap()
 page.get_by_role('button',name='Verify and preview local sprite').tap()
 page.get_by_role('button',name='Use Mario in guest meetings').tap()
 page.get_by_text('Mario portrait saved for this linked ROM revision.').wait_for()
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Guest conversations').tap()
 page.get_by_role('button',name='A bench between adventures',exact=False).tap()
 page.get_by_role('button',name='Read manually').tap()
 img=page.get_by_label('Mario verified local ROM portrait')
 img.wait_for()
 assert img.count()==1
 assert page.evaluate('Array.from(document.querySelector("#guest-portrait canvas").getContext("2d").getImageData(0,0,4,1).data)')==[0,0,0,0,153,153,153,255,85,85,85,255,0,0,0,255]
 page.get_by_role('button',name='Next caption →').tap()
 assert page.locator('#guest-speaker').inner_text()=='Kit'
 assert img.count()==0
 page.get_by_role('button',name='Previous caption').tap();img.wait_for()
 page.reload();page.wait_for_function('!!fixedScene && !!gl && !!db')
 page.evaluate('guestStartStory("mario-waiting","manual","mario-land")');img.wait_for()
 page.evaluate('fixture[0].grantRevision="2";guestStartStory("mario-waiting","manual","mario-land")')
 page.wait_for_timeout(200);assert img.count()==0
 # Old cabinet panel launch cannot silently open the same ID with a different grant.
 page.evaluate('game("mario-land","Mario");fixture[0].grantRevision="3"')
 page.get_by_role('button',name='Open with…').tap()
 assert page.evaluate('requests.length')==0
 page.get_by_role('button',name='Open with…').tap()
 assert page.evaluate('requests[0]')==['mario-land','3']
 # Yellow uses its verified DMG object palette; no authentic art in mock fixture.
 page.evaluate('game("yellow","Pokémon Yellow")')
 page.get_by_role('button',name='Verified local game sprite').tap()
 page.get_by_role('button',name='Verify and preview local sprite').tap()
 page.get_by_role('button',name='Use Pikachu in guest meetings').tap()
 page.get_by_text('Pikachu portrait saved for this linked ROM revision.').wait_for()
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Guest conversations').tap()
 page.get_by_role('button',name='The empty observation page',exact=False).tap()
 page.get_by_role('button',name='Read manually').tap()
 pikachu=page.get_by_label('Pikachu verified local ROM portrait')
 pikachu.wait_for()
 assert page.evaluate('Array.from(document.querySelector("#guest-portrait canvas").getContext("2d").getImageData(0,0,4,1).data)')==[0,0,0,0,255,255,255,255,153,153,153,255,0,0,0,255]
 assert img.count()==0
 page.get_by_role('button',name='Next caption →').tap()
 assert pikachu.count()==0
 page.get_by_role('button',name='Previous caption').tap();pikachu.wait_for()
 page.evaluate('fixture.find(p=>p.id==="yellow").grantRevision="2";guestStartStory("pokemon-notebook","manual","yellow")')
 page.wait_for_timeout(200);assert pikachu.count()==0
 # Original Sonic 1 local 4bpp color portrait, synthetic pixels and palette only.
 page.evaluate('game("sonic1","Sonic the Hedgehog")')
 page.get_by_role('button',name='Verified local game sprite').tap()
 page.get_by_role('button',name='Verify and preview local sprite').tap()
 page.get_by_role('button',name='Use Sonic in guest meetings').tap()
 page.get_by_text('Sonic portrait saved for this linked ROM revision.').wait_for()
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Guest conversations').tap()
 page.get_by_role('button',name='The slowest minute in the station',exact=False).tap()
 page.get_by_role('button',name='Read manually').tap()
 sonic=page.get_by_label('Sonic verified local ROM portrait')
 sonic.wait_for()
 assert sonic.evaluate('(c)=>c.width===32&&c.height===40')
 assert page.evaluate('Array.from(document.querySelector("#guest-portrait canvas").getContext("2d").getImageData(0,0,4,1).data)')==[0,0,0,0,3,4,5,255,6,7,8,255,9,10,11,255]
 assert pikachu.count()==0
 page.get_by_role('button',name='Next caption →').tap()
 assert sonic.count()==0
 page.get_by_role('button',name='Previous caption').tap();sonic.wait_for()
 page.evaluate('fixture.find(p=>p.id==="sonic1").grantRevision="2";guestStartStory("sonic-minute","manual","sonic1")')
 page.wait_for_timeout(200);assert sonic.count()==0
 # The SNES flagship now takes its featured slot; the separate Game Boy binding does not leak into it.
 page.evaluate('fixture.push({id:"smw",file:"Super Mario World (USA).sfc",title:"Super Mario World",size:524288,readable:true,source:"folder",system:"SNES",grantRevision:"1"});guestStartStory("mario-waiting","manual","smw")')
 page.wait_for_timeout(200);assert img.count()==0
 page.evaluate('game("smw","Super Mario World")')
 page.get_by_role('button',name='Verified local game sprite').tap()
 page.get_by_role('button',name='Verify and preview local sprite').tap()
 page.get_by_role('button',name='Use Mario in guest meetings').tap()
 page.get_by_text('Mario portrait saved for this linked ROM revision.').wait_for()
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Guest conversations').tap()
 page.get_by_role('button',name='A bench between adventures',exact=False).tap()
 page.get_by_role('button',name='Read manually').tap();img.wait_for()
 assert img.evaluate('(c)=>c.width===16&&c.height===32')
 assert page.evaluate('Array.from(document.querySelector("#guest-portrait canvas").getContext("2d").getImageData(0,0,4,1).data)')==[0,0,0,0,3,4,5,255,6,7,8,255,9,10,11,255]
 page.get_by_role('button',name='Next caption →').tap();assert img.count()==0
 page.get_by_role('button',name='Previous caption').tap();img.wait_for()
 page.evaluate('fixture.find(p=>p.id==="smw").grantRevision="2";guestStartStory("mario-waiting","manual","smw")')
 page.wait_for_timeout(200);assert img.count()==0
 # Sonic 2 becomes the featured Sonic cabinet without inheriting the earlier Sonic 1 artwork.
 page.evaluate('fixture.push({id:"sonic2",file:"Sonic The Hedgehog 2 (World) (Rev B).md",title:"Sonic the Hedgehog 2",size:1048576,readable:true,source:"folder",system:"Mega Drive / Genesis",grantRevision:"1"});guestStartStory("sonic-minute","manual","sonic2")')
 page.wait_for_timeout(200);assert sonic.count()==0
 page.evaluate('game("sonic2","Sonic the Hedgehog 2")')
 page.get_by_role('button',name='Verified local game sprite').tap()
 page.get_by_role('button',name='Verify and preview local sprite').tap()
 page.get_by_role('button',name='Use Sonic in guest meetings').tap()
 page.get_by_text('Sonic portrait saved for this linked ROM revision.').wait_for()
 page.get_by_role('button',name='Back to cabinet').tap()
 page.get_by_role('button',name='Guest conversations').tap()
 page.get_by_role('button',name='The slowest minute in the station',exact=False).tap()
 page.get_by_role('button',name='Read manually').tap();sonic.wait_for()
 assert sonic.evaluate('(c)=>c.width===32&&c.height===48')
 assert page.evaluate('Array.from(document.querySelector("#guest-portrait canvas").getContext("2d").getImageData(0,0,4,1).data)')==[0,0,0,0,3,4,5,255,6,7,8,255,9,10,11,255]
 page.get_by_role('button',name='Next caption →').tap();assert sonic.count()==0
 page.get_by_role('button',name='Previous caption').tap();sonic.wait_for()
 page.evaluate('fixture.find(p=>p.id==="sonic2").grantRevision="2";guestStartStory("sonic-minute","manual","sonic2")')
 page.wait_for_timeout(200);assert sonic.count()==0
 assert not errors,errors;assert not network,network
 browser.close()
 print('GUEST_PORTRAITS_WEBGL_PASS: explicit local verified assignment, correct speaker, persistence, replaced revision hidden, no stale launch, no network')
