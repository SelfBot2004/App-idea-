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
 # Diagnostic: exact static authored triangles, actual camera and projected guest centre.
 result=p.evaluate("""()=>{const data=fixedScene.data, tri=[];for(let i=0;i<data.length;i+=18){
 const a=[data[i],data[i+1],data[i+2]],b=[data[i+6],data[i+7],data[i+8]],c=[data[i+12],data[i+13],data[i+14]];
 if(powerFurniture.some(f=>[a,b,c].every(v=>Math.abs(v[0]-f.x)<=f.w/2+.05&&Math.abs(v[2]-f.z)<=f.d/2+.05&&v[1]>=0&&v[1]<3)))tri.push([a,b,c]);}
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function blocked(o,v){const d=sub(v,o);for(const [a,b,c] of tri){const e=sub(b,a),f=sub(c,a),h=cross(d,f),det=dot(e,h);if(Math.abs(det)<1e-7)continue;const s=sub(o,a),u=dot(s,h)/det;if(u<0||u>1)continue;const q=cross(s,e),w=dot(d,q)/det;if(w<0||w+u>1)continue;const t=dot(f,q)/det;if(t>.001&&t<.99)return true}return false}
 const orig={...player},miss=[];let samples=0,compared=0,blockedTotal=0,mismatch=0;
 for(let x=-8;x<=8;x+=1)for(let z=-16;z<=16;z+=2){if(!clear(x,z))continue;player.x=x;player.z=z;camera(1);const o=[view.x+view.back*view.turnS,view.height,view.z+view.back*view.turnC];
 for(const e of guestWorldCache.values()){const r=guestWorldScreen(e,t);if(!r)continue;compared++;const expected=blocked(o,[r.x,.65,r.z]),got=guestWorldStaticOccluded(r);if(expected)blockedTotal++;if(expected!==got)mismatch++} for(const {e,rect:r} of guestWorldVisible(t)){samples++;if(blocked(o,[r.x,.65,r.z])){const n=[.3,.65,1.0].filter(y=>blocked(o,[r.x,y,r.z])).length;miss.push({id:e.id,player:[x,z],guest:[r.x,r.z],n})}}}
 player=orig;camera(1);return {tri:tri.length,samples,compared,blockedTotal,mismatch,miss:miss.slice(0,20),total:miss.length,full:miss.filter(q=>q.n===3).length}}""")
 assert result['blockedTotal']>0 and result['mismatch']==0 and result['total']==0,result
 print('FURNITURE_DIAGNOSTIC',result,flush=True)
 b.close()
