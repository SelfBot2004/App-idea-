'use strict';
// Original station guest billboard drawn from an explicitly assigned, exact
// linked local sprite record only. No guest pixels or recordings are embedded.
// At most one canvas per current bank socket; leaving the bank releases it.
const guestWorldMax=8,guestWorldMaxSide=80,guestWorldKeyLimit=4;
let guestWorldCache=new Map(),guestWorldEpoch=0,guestWorldStamp='';
let guestWorldRefs=null,guestWorldForced=false;
let guestWorldStaticScene=null,guestWorldStaticProps=[];
// Saving a local assignment makes the visible bank's next render revalidate.
// A pending request from the prior generation cannot install its old pixels.
function guestWorldInvalidate(id){
 guestWorldForced=true;guestWorldEpoch++;
 if(guestWorldCache.has(id))guestWorldCache.delete(id)
}
function guestWorldClear(){
 if(guestWorldCache.size||guestWorldRefs){guestWorldEpoch++;guestWorldCache=new Map();}
 guestWorldStamp='';guestWorldRefs=null;guestWorldForced=false
 guestWorldStaticScene=null;guestWorldStaticProps=[]
 guestSocialVisible=[];guestSocialFrame=-1
}
// Anchor to the authored socket's actual floor point instead of assuming a
// fixed-size hall or a particular socket row. Layouts may supply a forward
// vector toward their public walkway; the original north-facing row uses +z.
function guestWorldAnchor(id,slot){
 const lane=powerJunctionLanes.find(q=>q.id===id&&q.slot===slot)
 const socket=points.find(q=>q.romId===id&&q.socketSlot===slot)
 if(!lane||!socket||!Number.isFinite(socket.x)||!Number.isFinite(socket.z))return null
 const forward=socket.guestForward||lane.guestForward||{x:0,z:1}
 const n=Math.hypot(forward.x,forward.z)
 if(!Number.isFinite(n)||n<.1)return null
 const fx=forward.x/n,fz=forward.z/n,rx=fz,rz=-fx
 // Keep the established beside-door spacing when clear. If plant/bench
 // geometry occupies it, try the other side or a modest local offset.
 for(const advance of [1.52,1.9,1.15,2.18])for(const lateral of [.65,.95,1.15])for(const side of [1,-1]){
  const x=socket.x+fx*advance+rx*lateral*side,z=socket.z+fz*advance+rz*lateral*side
  const approachX=x+fx,approachZ=z+fz
  if(!clear(approachX,approachZ))continue
  let open=true
  for(const a of [-.12,0,.12])for(const b of [-.31,-.155,0,.155,.31])
   if(!clear(x+rx*a+fx*b,z+rz*a+fz*b))open=false
  if(!open)continue
  // Do not put an extra context point on top of another existing door/prop.
  if(points.some(q=>q!==socket&&Math.hypot(q.x-approachX,q.z-approachZ)<.7))continue
  if(typeof nav!=='undefined'&&nav&&typeof closestCell==='function'){
   const cell=closestCell({x:approachX,z:approachZ})
   if(!cell||Math.hypot(cell.x-approachX,cell.z-approachZ)>.45||!clear((cell.x+approachX)/2,(cell.z+approachZ)/2))continue
  }
  return {x,z,approachX,approachZ,fx,fz,rx,rz}
 }
 return null
}
function guestWorldDescriptor(id,slot,identity){
 const p=profileFor(id),rev=typeof verifiedSpriteRevision==='function'?verifiedSpriteRevision(p):null;
 if(!p||!rev||p.readable!==true||typeof id!=='string'||!id||id.length>256)return null;
 if(typeof hasVerifiedSpriteCandidate!=='function'||!hasVerifiedSpriteCandidate(p))return null;
 const anchor=guestWorldAnchor(id,slot);if(!anchor)return null;
 return {id,slot,rev,file:p.file,size:p.size,identity:identity??powerIdentity(p),anchor,anchorKey:JSON.stringify(anchor)}
}
function guestWorldCurrent(e,epoch,database){
 if(area!==8||db!==database||guestWorldEpoch!==epoch||guestWorldCache.get(e.id)!==e)return false;
 const q=getPowerRoms()[powerPage*8+e.slot];
 if(!q||q[0]!==e.id)return false;
 const p=guestWorldDescriptor(e.id,e.slot);
 return !!p&&p.rev===e.rev&&p.file===e.file&&p.size===e.size&&p.identity===e.identity&&p.anchorKey===e.anchorKey
}
function guestWorldDecode(e,speaker,record){
 // Bound dimensions BEFORE calling the versioned record validator/decoder.
 if(!record||typeof speaker!=='string'||!speaker||speaker.length>80||
   !Number.isInteger(record.width)||!Number.isInteger(record.height)||record.width<1||record.height<1||
   record.width>guestWorldMaxSide||record.height>guestWorldMaxSide||
   typeof record.pixels!=='string'||record.pixels.length>guestWorldMaxSide*guestWorldMaxSide*4)return null;
 const p=profileFor(e.id);
 if(!guestSpriteRecordMatches(p,speaker,record))return null;
 try{
  const pixels=verifiedSpritePixels(record);
  if(pixels.length!==record.width*record.height*4)return null;
  const canvas=document.createElement('canvas');canvas.width=record.width;canvas.height=record.height;
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  const frame=ctx.createImageData(record.width,record.height);frame.data.set(pixels);ctx.putImageData(frame,0,0);
  return {canvas,speaker}
 }catch{return null}
}
function guestWorldLoad(e,epoch,database){
 // Read keys only in this exact ID's private portrait namespace. No scan of
 // unrelated audio, resident clips, game data, titles or stored records.
 let prefix;
 try{
  prefix=guestSpriteKey(e.id,'');
  const tx=database.transaction('clips'),store=tx.objectStore('clips');
  const keys=store.getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff'),guestWorldKeyLimit);
  function missing(){
   if(guestWorldCurrent(e,epoch,database))e.status='missing'
  }
  keys.onerror=tx.onabort=tx.onerror=missing;
  keys.onsuccess=()=>{
   if(!guestWorldCurrent(e,epoch,database))return;
   const list=Array.isArray(keys.result)?keys.result.slice(0,guestWorldKeyLimit):[];
   function next(i){
    if(!guestWorldCurrent(e,epoch,database))return;
    if(i>=list.length){missing();return}
    const key=list[i];
    if(typeof key!=='string'||!key.startsWith(prefix)){next(i+1);return}
    let speaker;try{speaker=decodeURIComponent(key.slice(prefix.length))}catch{next(i+1);return}
    if(!speaker||speaker.length>80||guestSpriteKey(e.id,speaker)!==key){next(i+1);return}
    let read;
    try{read=store.get(key)}catch{missing();return}
    read.onerror=missing;
    read.onsuccess=()=>{
     if(!guestWorldCurrent(e,epoch,database))return;
     const visual=guestWorldDecode(e,speaker,read.result);
     if(!visual){next(i+1);return}
     if(!guestWorldCurrent(e,epoch,database))return;
     e.canvas=visual.canvas;e.speaker=visual.speaker;e.status='ready';
    };
   }
   next(0)
  }
 }catch{
  if(guestWorldCurrent(e,epoch,database))e.status='missing'
 }
}
function guestWorldSync(){
 if(typeof area==='undefined'||area!==8||typeof db==='undefined'||!db||
   typeof getPowerRoms!=='function'||typeof powerJunctionLanes==='undefined'||
   typeof guestSpriteRecordMatches!=='function'||typeof guestSpriteKey!=='function'||
   typeof IDBKeyRange==='undefined'){guestWorldClear();return}
 const active=getPowerRoms(),profiles=cabinetProfiles,lanes=powerJunctionLanes;
 // Rebuild only on the same authoritative profile/layout changes as the hall.
 // No native bridge or IndexedDB reads occur per rendered frame.
 if(!guestWorldForced&&guestWorldRefs&&guestWorldRefs.active===active&&guestWorldRefs.profiles===profiles&&
   guestWorldRefs.lanes===lanes&&guestWorldRefs.points===points&&guestWorldRefs.bank===powerPage&&guestWorldRefs.db===db)return;
 const database=db,bank=powerPage,descriptors=[];
 const sameDatabase=guestWorldRefs?.db===database;
 guestWorldRefs={active,profiles,lanes,points,bank,db:database};
 for(const lane of lanes.slice(0,guestWorldMax)){
  if(!Number.isInteger(lane.slot)||lane.slot<0||lane.slot>=guestWorldMax||
    active[bank*8+lane.slot]?.[0]!==lane.id)continue;
  const e=guestWorldDescriptor(lane.id,lane.slot);if(e)descriptors.push(e)
 }
 const stamp=JSON.stringify([bank,descriptors.map(e=>[e.id,e.slot,e.identity,e.rev,e.anchorKey])]);
 if(!guestWorldForced&&sameDatabase&&stamp===guestWorldStamp)return;
 guestWorldForced=false;guestWorldStamp=stamp;guestWorldEpoch++;
 const epoch=guestWorldEpoch;
 guestWorldCache=new Map(descriptors.map(e=>[e.id,{...e,status:'pending',canvas:null,speaker:null}]));
 for(const entry of guestWorldCache.values())guestWorldLoad(entry,epoch,database)
}
function guestWorldPosition(e,seconds=t){
 const lane=powerJunctionLanes.find(q=>q.id===e.id&&q.slot===e.slot),a=e.anchor
 if(!lane||!a||!Number.isFinite(seconds))return null;
 const phase=seconds*.66+lane.slot*.81+(lane.seed%17)*.22;
 // A subtle original station pace around a clear authored socket anchor. The
 // artwork remains one assigned still frame; no fabricated sprite animation.
 const reduce=powerJunctionReducedMotion;
 const u=reduce?0:Math.sin(phase)*.12,v=reduce?0:Math.sin(phase*.75)*.31
 const x=a.x+a.rx*u+a.fx*v,z=a.z+a.rz*u+a.fz*v
 return clear(x,z)?{x,z}:null
}
function guestWorldScreen(e,seconds=t){
 if(e.status!=='ready'||!e.canvas)return null;
 const p=guestWorldPosition(e,seconds);if(!p)return null;
 const foot=project(p.x,.025,p.z),top=project(p.x,1.30,p.z);
 if(!Number.isFinite(foot[2])||foot[2]<=0||!Number.isFinite(foot[3])||foot[3]<=0)return null;
 const h=foot[1]-top[1],w=h*e.canvas.width/e.canvas.height,x=top[0]-w*.5,y=top[1];
 if(h<6||h>height*.32||w<=0||w>height*.32||w>width*.30||x+w<0||x>width||y+h<height*.10||y>height*.90)return null;
 return {...p,screenX:x,screenY:y,w,h,footY:foot[1],scale:foot[2],depth:foot[3]}
}
// The longitudinal hall adds solid furniture between opposing portals. The
// WebGL scene has depth, but the assigned local bitmap is painted on its 2D
// overlay. Cache only the exact nearby baked prop triangles (not game art)
// once per scene, then use the same camera eye and a cheap box broad phase.
function guestWorldStaticMeshes(){
 if(typeof renderLongitudinalHubActive!=='function'||!renderLongitudinalHubActive()||
  typeof fixedScene==='undefined'||!fixedScene?.data||typeof powerFurniture==='undefined')return []
 if(guestWorldStaticScene===fixedScene)return guestWorldStaticProps
 guestWorldStaticScene=fixedScene;guestWorldStaticProps=[]
 const data=fixedScene.data
 for(const f of powerFurniture.slice(0,24)){
  if(![f.x,f.z,f.w,f.d].every(Number.isFinite)||f.w<=0||f.d<=0)continue
  const loX=f.x-f.w/2-.05,hiX=f.x+f.w/2+.05,loZ=f.z-f.d/2-.05,hiZ=f.z+f.d/2+.05
  guestWorldStaticProps.push({loX,hiX,loZ,hiZ,hiY:3,tri:[]})
 }
 for(let i=0;i+17<data.length;i+=18){
  const ax=data[i],ay=data[i+1],az=data[i+2],bx=data[i+6],by=data[i+7],bz=data[i+8],cx=data[i+12],cy=data[i+13],cz=data[i+14]
  if(Math.min(ay,by,cy)<0||Math.max(ay,by,cy)>=3)continue
  const lx=Math.min(ax,bx,cx),hx=Math.max(ax,bx,cx),lz=Math.min(az,bz,cz),hz=Math.max(az,bz,cz)
  for(const m of guestWorldStaticProps){
   if(lx<m.loX||hx>m.hiX||lz<m.loZ||hz>m.hiZ)continue
   m.tri.push(ax,ay,az,bx-ax,by-ay,bz-az,cx-ax,cy-ay,cz-az)
  }
 }
 for(const m of guestWorldStaticProps)m.tri=Float32Array.from(m.tri)
 return guestWorldStaticProps
}
function guestWorldRayBox(o,d,m){
 let lo=0,hi=1
 for(const [a,b,l,h] of [[o[0],d[0],m.loX,m.hiX],[o[1],d[1],0,m.hiY],[o[2],d[2],m.loZ,m.hiZ]]){
  if(Math.abs(b)<1e-9){if(a<l||a>h)return false;continue}
  const t1=(l-a)/b,t2=(h-a)/b
  lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2))
  if(lo>hi)return false
 }
 return true
}
function guestWorldStaticOccluded(r){
 const meshes=guestWorldStaticMeshes()
 if(!meshes.length||![r.x,r.z].every(Number.isFinite))return false
 // Actual scene camera eye. y=.65 is the middle of the 1.30m guest billboard.
 const o=[view.x+view.back*view.turnS,view.height,view.z+view.back*view.turnC],d=[r.x-o[0],.65-o[1],r.z-o[2]]
 for(const m of meshes){
  if(!m.tri.length||!guestWorldRayBox(o,d,m))continue
  const tri=m.tri
  for(let i=0;i<tri.length;i+=9){
   const ex=tri[i+3],ey=tri[i+4],ez=tri[i+5],fx=tri[i+6],fy=tri[i+7],fz=tri[i+8]
   const hx=d[1]*fz-d[2]*fy,hy=d[2]*fx-d[0]*fz,hz=d[0]*fy-d[1]*fx
   const det=ex*hx+ey*hy+ez*hz
   if(Math.abs(det)<1e-7)continue
   const sx=o[0]-tri[i],sy=o[1]-tri[i+1],sz=o[2]-tri[i+2],u=(sx*hx+sy*hy+sz*hz)/det
   if(u<0||u>1)continue
   const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex
   const v=(d[0]*qx+d[1]*qy+d[2]*qz)/det
   if(v<0||u+v>1)continue
   const hit=(fx*qx+fy*qy+fz*qz)/det
   if(hit>.001&&hit<.99)return true
  }
 }
 return false
}
function guestWorldOccluded(rect){
 // Avoid painting an overlay in front of a closer full-height player/resident
 // who actually occupies that view, or behind a real longitudinal hall prop.
 const ambient=typeof ambientGuestOccluders==='function'?ambientGuestOccluders():[]
 const extra=Array.isArray(ambient)?ambient.slice(0,4):[]
 for(const actor of [player,...actors,...extra]){
  if(!actor||![actor.x,actor.z].every(Number.isFinite))continue
  const tall=extra.includes(actor)&&Number.isFinite(actor.height)?limit(actor.height,.7,2.1):1.62
  const half=extra.includes(actor)&&Number.isFinite(actor.halfWidth)?limit(actor.halfWidth,.15,.65):.42
  const f=project(actor.x,0,actor.z),head=project(actor.x,tall,actor.z);
  // Projected camera depth, not world Z, remains authoritative when the large
  // concourse camera has a restrained yaw. Smaller depth is closer.
  if(!Number.isFinite(f[3])||f[3]<=0||f[3]>=rect.depth-.06)continue;
  const left=f[0]-half*f[2],right=f[0]+half*f[2],top=head[1],bottom=f[1]+.04*f[2];
  if(rect.screenX<right&&rect.screenX+rect.w>left&&rect.screenY<bottom&&rect.screenY+rect.h>top)return true
 }
 return guestWorldStaticOccluded(rect)
}
function guestWorldVisible(seconds=t){
 if(area!==8||!gl||dlg.open)return [];
 const result=[];
 for(const e of guestWorldCache.values()){
  const rect=guestWorldScreen(e,seconds);
  if(rect&&!guestWorldOccluded(rect))result.push({e,rect})
 }
 return result.sort((a,b)=>b.rect.depth-a.rect.depth)
}
function drawGuestWorld(){
 guestWorldSync();guestSocialVisible=[];guestSocialFrame=-1;if(area!==8||!gl||dlg.open||!guestWorldCache.size)return;
 // Same lens/projection as the real WebGL hall, on its existing overlay.
 // Only the visible assigned sprite can receive a subsequent social hit marker;
 // guest positions never enter the static collision map.
 const visibles=guestWorldVisible(t);guestSocialVisible=visibles;guestSocialFrame=t;if(!visibles.length)return;
 pen.save();pen.imageSmoothingEnabled=false;pen.globalCompositeOperation='source-over';
 for(const {e,rect:r} of visibles){
  const centre=r.screenX+r.w*.5;
  pen.fillStyle='#0c162a99';pen.beginPath();pen.ellipse(centre,r.footY,r.scale*.33,Math.max(1,r.scale*.095),0,0,tau);pen.fill();
  pen.drawImage(e.canvas,Math.round(r.screenX),Math.round(r.screenY),Math.round(r.w),Math.round(r.h));
  // Small original wayfinding tag identifies an assigned guest, not an
  // official animation or an unverified game-world reproduction.
  if(r.h>=19){
   const font=limit(height*.022,9*ratio,11*ratio),y=r.screenY-font*1.12;
   const text=e.speaker+' · LOCAL';
   pen.font='750 '+font+'px system-ui,sans-serif';pen.textBaseline='middle';pen.textAlign='center';
   const w=Math.min(pen.measureText(text).width+font*.9,width*.22,r.scale*2.12);
   pen.fillStyle='#111a2deb';pen.beginPath();pen.roundRect(centre-w/2,y-font*.72,w,font*1.44,Math.max(2,font*.35));pen.fill();
   pen.fillStyle='#d9f8ed';pen.fillText(text,centre,y,w-font*.4)
  }
 }
 pen.restore()
}

// Fictional, optional station-only small talk, never inferred from emulator
// activity. Non-speaking guests use imagined gestures and the local station
// host supplies the advice. Only an actually assigned, current local portrait
// can unlock the corresponding floor interaction.
const guestSocialMoments=Object.freeze({
 Mario:{cue:'A little break?',hello:'There is a spare spot by the lounge. I was going to take a little break between journeys.',
  start:'Start with a route you can see and get comfortable with the buttons. You can leave the surprising paths for another visit.',
  stuck:'Pick one part of the obstacle to practise. If a different approach feels better, that is worth noticing even before the goal.',
  together:'Agree which route you want to try together. A friend can offer a hint without taking over the whole adventure.'},
 Sonic:{cue:'Got a minute?',hello:'I was going to take another lap, but this corner of the junction looks good for a chat.',
  start:'Get familiar with how it feels to move and stop before chasing your fastest route. A quick character does not require a rushed player.',
  stuck:'Try a different approach speed at the awkward part. If you have no new idea, a brief break is a decent plan.',
  together:'Check how your actual emulator assigns controllers and what the camera follows in the game mode you choose. Then agree who leads.'},
 Pikachu:{cue:'[A friendly wave]',hello:'[Looks up from a small station notebook and makes room beside it.]',
  start:'[Points to the first blank page.] Kit: If Pokémon is unfamiliar, learn the control and battle menus one at a time. Start with one achievable goal.',
  stuck:'[Looks from a drawing of two move tokens to the notebook.] Kit: Read the actual battle message and try a different suitable move when the first has no effect.',
  together:'[Sets a second pencil beside the notebook.] Kit: A friend can enjoy discovering a new route alongside you without spoiling the next surprise.'},
 'Pac-Man':{cue:'Snack break?',hello:'The junction has a pleasant little route to the lounge. It is somewhere to get a snack, not a race around a maze.',
  start:'Look at the title of your actual game. Familiar characters can appear in games with completely different controls, so read the introductions.',
  stuck:'Stop and look at the surroundings. If the same action keeps producing the same result, try learning what the game is asking you to do.',
  together:'Leave room for another person to explore the odd little things that make an adventure interesting.'},
 Link:{cue:'[A small wave]',hello:'[Unfolds a little paper station map and points at the lounge.]',
  start:'[Marks the familiar door on the map.] Glint: Learn the route you can see, and leave unknown places for the actual adventure.',
  stuck:'[Turns the map around and looks thoughtfully at the margin.] Glint: Recheck the clue or try another route instead of forcing the same idea.',
  together:'[Slides the little map between two seats.] Kit: Let a companion ask questions before you explain a puzzle for them.'},
 Ryu:{cue:'A moment to rest?',hello:'The practice floor can wait until later. I would rather talk about one useful thing from the evening.',
  start:'Learn a few controls at first. A comfortable basic move can be more useful than a long sequence you cannot yet remember.',
  stuck:'Give yourself a specific thing to practise rather than judging the whole session by whether you won.',
  together:'Agree whether advice is welcome and give everyone room to practise without turning every attempt into a competition.'},
 'Donkey Kong':{cue:'[Pulls up a seat]',hello:'[Moves a little cardboard barrel out of the way and points at a spare place.]',
  start:'[Offers a paper path with a few question marks.] Tess: Try a familiar section first and learn how the active character moves.',
  stuck:'[Sets the barrel aside rather than pushing it again.] Kit: Try one small correction instead of doing the whole difficult part faster.',
  together:'[Makes room for another chair.] Tess: Choose your actual game mode and controller assignments together, then take turns when you want to.'},
 Kirby:{cue:'[A cheerful wave]',hello:'[Looks delighted to see another visitor and points at the spare lounge cushion.]',
  start:'[Looks at several little coloured adventure cards.] June: Pick one adventure that sounds fun. There is no reason to complete an entire collection on the first evening.',
  stuck:'[Turns one card over and notices a different picture.] Pip: Try a new approach or choose a more comfortable little adventure for now.',
  together:'[Slides the cushion to the middle.] June: Share the room, not necessarily the whole activity. Both visitors can choose what they enjoy.'}
})
// Fresh authored variants chosen only on an explicit chat/advice request.
// No background dialogue loop. The venue is the actual Power Junction; longer
// stories and live slots keep their existing exact local-caption audio workflow.
const guestSocialVariants=Object.freeze({
 Mario:{greetings:{morning:'The junction has a fresh feel this morning. I might choose one route and enjoy finding my feet.',day:'The lounge chairs look tempting after a little exploring. How is your afternoon?',evening:'The lights along the sockets are lovely this evening. Fancy a little pause before the next adventure?',night:'The late junction is a good place to put the map away for a bit.'},
  familiar:['Back for another little chat? I left a question mark beside my paper map for a later visit.','Good to see you here again. We can pick up where we left off, or talk about something entirely different.'],
  start:['Choose the next course that the actual game makes accessible. There is no need to know every secret exit before it becomes interesting.','A quiet place to practise the controls is a useful starting point. The emulator decides how those controls are mapped.'],
  stuck:['If the jump keeps ending the same way, compare a shorter approach with a longer one. A small change can be more useful than ten rushed attempts.','Return to a familiar course for a bit if the unfamiliar route stops being enjoyable. Pay attention to the actual game’s save prompts before putting it down.'],
  together:['One person can lead the route and the other can notice clues. Ask whether a hint is wanted before giving it.','You can share the sofa without completing the same course. Agree how long each person wants to play.']},
 Sonic:{greetings:{morning:'A fresh morning and a quiet route. I am trying to remember that the first lap need not be the fastest.',day:'There is enough room in the junction for a quick walk and a comfortably slow chat.',evening:'I thought I would meet people by the sockets instead of racing past every door this evening.',night:'The quiet night junction is not a speed trial. At least, nobody has told the bench about one.'},
  familiar:['There you are again. I still owe the bench a full stationary minute.','Good timing. I was going to try another lap, but a familiar neighbour is an excellent reason to stop.'],
  start:['Watch how a slope changes your momentum in a familiar area. Find a way to slow down that feels natural before an awkward landing.','Check the actual game title and learn its own move controls. A different Sonic game may not behave the same way.'],
  stuck:['Choose a small section and change one thing about the approach. The smooth run matters more than repeating a bad route quickly.','If you lose the flow, recover what is safe rather than trying to restore a perfect ring total at all costs.'],
  together:['If the game offers a second-player role, explain what the camera follows before your friend starts. The emulator assigns the controllers.','Try taking turns on one enjoyable route. Nobody needs to turn a shared evening into a contest about who is faster.']},
 Pikachu:{greetings:{morning:'[Watches the first light along the station map and offers an empty notebook page.]',day:'[Points towards the busy sockets, then settles beside a quieter corner.]',evening:'[Looks at the warm junction lights and gives a small friendly wave.]',night:'[Settles beneath the little local guest tag, looking ready for a quiet pause.]'},
  familiar:['[Moves closer to the familiar visitor and leaves a little room on the imaginary notebook.]','[Recognises the returning visitor and turns the paper map back towards them.]'],
  start:['[Taps a small paper control card.] Kit: If this is your first Yellow adventure, learn how to confirm, cancel and open the game’s menu.','[Looks at one paper Poké Ball.] Pip: Choose one small goal in the actual game, like meeting your partner or learning a battle. You do not need a full team immediately.'],
  stuck:['[Moves a paper type token towards a different move.] Kit: Read what the actual battle says about damage or immunity before repeating the same attack.','[Pushes a small paper rest symbol across the table.] Pip: If your party is exhausted, visit an in-game Pokémon Center and think about a different plan.'],
  together:['[Makes room beside the notebook.] Kit: Let your friend discover something before explaining it, especially if they are playing Pokémon for the first time.','[Points at the closed notebook and the nearby lounge.] Pip: A shared evening can include talking about the adventure without rushing somebody through it.']},
 'Pac-Man':{greetings:{morning:'The snack tables are quiet this morning. That is a good opportunity to choose a chair instead of a route.',day:'I noticed the lounge had a little space after lunch. No maze rules apply there.',evening:'The junction looks very inviting after a long day. I think a cup and a conversation would be enough.',night:'I am enjoying the quiet end of the hall. Nobody needs to collect the last thing before closing.'},
  familiar:['Welcome back. I have resisted treating every walk past the snack table as a challenge.','A familiar visitor! There is still a spare chair, even if yesterday’s imaginary snack bowl is empty.'],
  start:['Pac-Man 2 is an adventure rather than the original maze game. Read its interaction prompts instead of expecting direct maze controls.','Give the game an experimental first visit. A recognisable character is not a promise that every cabinet plays alike.'],
  stuck:['If an interaction does not work as expected, stop and watch how the game responds. Another clue may be easier to understand.','Take a different path through the hall or a different approach in the actual game. You do not have to finish every route today.'],
  together:['Let someone else discover how the unusual adventure interactions work instead of explaining all of them at once.','A shared snack and a short play session can be enough. There will be another evening.']},
 Link:{greetings:{morning:'[Opens the paper map and points at the bright morning entrance sign.]',day:'[Examines the busy junction and chooses a quiet place beside the route map.]',evening:'[Looks at the illuminated door signs, then gives a small welcoming nod.]',night:'[Folds the route map away and settles by a quiet station corner.]'},
  familiar:['[Recognises the returning visitor and offers the familiar little map again.]','[Leaves a blank corner of the paper map for the visitor’s next question.]'],
  start:['[Traces a short familiar route.] Glint: Begin by learning movement and the actual game’s item controls rather than memorising every possible puzzle.','[Points to a blank square on the map.] Kit: Explore what is visible, and let unknown doors wait until you reach them in your own adventure.'],
  stuck:['[Inspects the little paper sign from a different angle.] Glint: Revisit the clue and consider whether an item or a different direction might help.','[Places the map on the bench.] Kit: Rest before repeating an identical attempt when you no longer have a fresh idea.'],
  together:['[Offers the map without drawing the answer.] Kit: A hint can be an invitation rather than an instruction.','[Listens while two neighbours discuss a route.] Glint: Let the person playing decide when to ask for a clue.']},
 Ryu:{greetings:{morning:'The morning practice routine can begin with calm and a clear goal, rather than a challenge.',day:'This is a comfortable point in the day to stop thinking about the practice floor for a moment.',evening:'I thought I would leave the next round until another day and enjoy a conversation this evening.',night:'Tonight I am practising the difficult skill of putting a plan down when it is time to rest.'},
  familiar:['Welcome back. We can revisit a useful lesson without making the conversation another round.','A familiar neighbour is good company. I have a little time before the next practice routine.'],
  start:['Check how your emulator maps attack and direction buttons. Choose a few familiar moves before trying to remember a long sequence.','Focus on an action you can perform reliably, then experiment with timing in the actual game when you feel comfortable.'],
  stuck:['Separate learning a move from judging the result of an entire round. There is something useful in understanding one mistake.','Make one plan for your next attempt, and give yourself a real stopping point when practice becomes frustration.'],
  together:['Agree how competitive the evening should be before playing together. A beginner might want space to try the controls first.','Offer an explanation if it is wanted. Nobody needs to receive instructions for every move they make.']},
 'Donkey Kong':{greetings:{morning:'[Moves a cardboard barrel to its proper shelf and points towards an open morning bench.]',day:'[Finds a sturdy seat by the busy junction and makes a little room.]',evening:'[Sets a paper banana token beside the warm lounge sign and waves.]',night:'[Leaves the workshop model undisturbed and settles in a quieter spot.]'},
  familiar:['[Offers the familiar visitor a seat beside a little paper barrel.]','[Recognises the returning visitor and nudges an unused chair nearer.]'],
  start:['[Looks at two different Kong figures.] Tess: Learn which active Kong your actual mode uses and how their movement feels in a familiar place.','[Sets the little model on a stable platform.] Kit: Try the first available route without needing to know every hidden detour.'],
  stuck:['[Moves the cardboard barrel a little instead of pushing it hard.] Tess: Try changing one movement or approach at a time.','[Points to an empty part of the paper route.] Kit: If the same attempt is not helping, spend a little time on a comfortable route instead.'],
  together:['[Makes two matching seats available.] Tess: Look at the actual multiplayer modes and agree whose turn it is before starting.','[Offers a clue card but waits for a nod.] Kit: Let the player choose whether a hint would make the adventure more fun.']},
 Kirby:{greetings:{morning:'[Looks delighted by the quiet morning junction and points at a cushion.]',day:'[Watches the busy visitors, then happily makes room at a little imagined picnic table.]',evening:'[Looks at a warm station light as if it were a tiny star and gives a friendly wave.]',night:'[Settles near a quiet doorway and points towards a comfortable little seat.]'},
  familiar:['[Recognises the familiar visitor and slides a coloured adventure card closer.]','[Looks up, waves happily, and offers the familiar visitor the spare cushion.]'],
  start:['[Arranges several paper adventure cards.] June: Kirby Super Star offers a collection of adventures. Choose one that interests you instead of deciding to finish everything at once.','[Looks at two differently coloured cards.] Pip: Different copy abilities can change what you can do in the actual game. Enjoy finding out how they feel.'],
  stuck:['[Turns over a little star drawing.] Kit: If one adventure feels frustrating, another might be a nice way to get comfortable again.','[Sets a coloured card back in the deck.] June: It is fine to put a difficult section aside and return when you want to.'],
  together:['[Offers the other visitor a paper star.] Pip: Share a little discovery and let the other person decide what they want to try.','[Makes two comfortable spaces on the imagined cushion.] June: Being together does not mean you need to play the same adventure for the whole evening.']}
})
const GUEST_SOCIAL_HISTORY='nightshift-guest-social-v1',guestSocialTopics=['hello','start','stuck','together']
const guestSocialHistory=new Map()
let guestSocialHistoryReady=false
function guestSocialLoadHistory(){
 if(guestSocialHistoryReady)return;guestSocialHistoryReady=true
 try{
  const raw=localStorage.getItem(GUEST_SOCIAL_HISTORY);if(!raw||raw.length>65536)return
  const entries=JSON.parse(raw);if(!Array.isArray(entries)||entries.length>32)return
  for(const row of entries){
   if(!Array.isArray(row)||row.length!==2||typeof row[0]!=='string'||row[0].length>1800)continue
   const v=row[1]
   if(!v||!Number.isInteger(v.visits)||v.visits<0||v.visits>999||!Number.isSafeInteger(v.lastVisit)||v.lastVisit< -1||!v.topics)continue
   const topics={}
   for(const k of guestSocialTopics){
    const c=v.topics[k]
    if(!c||!Number.isSafeInteger(c.at)||c.at< -1||!Number.isInteger(c.count)||c.count<0||c.count>999||!Array.isArray(c.recent)||c.recent.length>6||c.recent.some(id=>typeof id!=='string'||id.length>24))continue
    topics[k]={at:c.at,count:c.count,recent:c.recent.slice(),phase:['morning','day','evening','night'].includes(c.phase)?c.phase:''}
   }
   guestSocialHistory.set(row[0],{visits:v.visits,lastVisit:v.lastVisit,topics})
  }
 }catch(_){}
}
function guestSocialSaveHistory(){
 try{localStorage.setItem(GUEST_SOCIAL_HISTORY,JSON.stringify([...guestSocialHistory]))}catch(_){}
}
function guestSocialKey(s){return JSON.stringify([s.id,s.rev,s.identity,s.speaker])}
function guestSocialClockPhase(now){
 try{
  if(typeof StationUKClock==='undefined'||typeof StationUKClock.phase!=='function')return ''
  const raw=StationUKClock.phase(now),value=String(typeof raw==='object'?(raw?.id||raw?.label||''):raw).toLowerCase()
  if(/morning|dawn|early/.test(value))return 'morning'
  if(/afternoon|day|lunch/.test(value))return 'day'
  if(/evening|dusk/.test(value))return 'evening'
  if(/night|late/.test(value))return 'night'
 }catch(_){}
 return ''
}
function guestSocialDay(now){try{return typeof StationUKClock!=='undefined'&&typeof StationUKClock.dayKey==='function'?String(StationUKClock.dayKey(now)):'station'}catch(_){return 'station'}}
function guestSocialHash(value){let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return h>>>0}
function guestSocialPick(s,topic,newVisit=false,now=Date.now()){
 guestSocialLoadHistory()
 const k=guestSocialKey(s),h=guestSocialHistory.get(k)||{visits:0,lastVisit:-1,topics:{}}
 const base=guestSocialMoments[s.speaker],variants=guestSocialVariants[s.speaker],phase=guestSocialClockPhase(now)
 if(!guestSocialTopics.includes(topic))topic='hello'
 const pool=topic==='hello'?[{id:'hello-base',text:base.hello},
  ...Object.entries(variants.greetings).map(([time,text])=>({id:'hello-'+time,text,phase:time})),
  ...variants.familiar.map((text,i)=>({id:'hello-familiar-'+i,text,familiar:true}))]:
  [{id:topic+'-base',text:base[topic]},...variants[topic].map((text,i)=>({id:topic+'-'+i,text}))]
 const old=h.topics[topic]||{at:-1,count:0,recent:[]}
 const last=pool.find(q=>q.id===old.recent[0])
 // Reopening the same greeting is continuation, not a new visit. Repeated topic
 // taps also cool down; after the cooldown, avoid recently used authored lines.
 const freshVisit=topic==='hello'&&newVisit&&(h.lastVisit<0||now<h.lastVisit||now-h.lastVisit>=90000)
 const phaseChanged=topic==='hello'&&old.phase&&phase&&old.phase!==phase
 const continuing=topic==='hello'?!freshVisit&&!phaseChanged:old.at>=0&&now>=old.at&&now-old.at<18000
 if(continuing&&last)return {text:last.text,phase,familiar:h.visits>1,continued:true,id:last.id}
 if(freshVisit){h.visits=Math.min(999,h.visits+1);h.lastVisit=now}
 let eligible=pool.filter(q=>(!q.phase||q.phase===phase)&&(!q.familiar||h.visits>1))
 if(!eligible.length)eligible=pool.slice(0,1)
 let candidates=eligible.filter(q=>!old.recent.includes(q.id))
 // Contextual lines first, but only when they are not recently used.
 if(!candidates.length)candidates=eligible.filter(q=>q.id!==old.recent[0])
 if(!candidates.length)candidates=eligible
 const preferred=candidates.filter(q=>q.phase===phase&&phase||q.familiar&&h.visits>1)
 if(preferred.length)candidates=preferred
 const seed=guestSocialHash(k+'|'+topic+'|'+guestSocialDay(now)+'|'+h.visits+'|'+old.count+'|'+phase)
 const chosen=candidates[seed%candidates.length]
 h.topics[topic]={at:now,count:Math.min(999,old.count+1),recent:[chosen.id,...old.recent.filter(x=>x!==chosen.id)].slice(0,6),phase}
 guestSocialHistory.delete(k);guestSocialHistory.set(k,h)
 while(guestSocialHistory.size>32)guestSocialHistory.delete(guestSocialHistory.keys().next().value)
 guestSocialSaveHistory()
 return {text:chosen.text,phase,familiar:h.visits>1,continued:false,id:chosen.id}
}
let guestSocialRequest=0,guestSocialVisible=[],guestSocialFrame=-1,guestSocialView=null
function guestSocialSnapshot(e){
 return Object.freeze({id:e.id,slot:e.slot,bank:powerPage,rev:e.rev,file:e.file,size:e.size,identity:e.identity,speaker:e.speaker,anchorKey:e.anchorKey})
}
function guestSocialProfile(s){
 if(area!==8||powerPage!==s.bank||getPowerRoms()[powerPage*8+s.slot]?.[0]!==s.id)return null
 const p=profileFor(s.id)
 if(!p||p.readable!==true||verifiedSpriteRevision(p)!==s.rev||p.file!==s.file||p.size!==s.size||powerIdentity(p)!==s.identity||!hasVerifiedSpriteCandidate(p))return null
 const group=curatedFileMatch(p)?.group?.id
 return group&&guestSpeakerGroup[s.speaker]===group&&Object.hasOwn(guestSocialMoments,s.speaker)?p:null
}
function guestSocialFloor(s){
 const a=guestWorldAnchor(s.id,s.slot)
 if(!a||(s.anchorKey&&s.anchorKey!==JSON.stringify(a)))return null
 return {x:a.approachX,z:a.approachZ}
}
function guestSocialInReach(s){
 const p=guestSocialFloor(s)
 return !!p&&dist(player,p)<=1.25
}
function guestWorldSocialPoints(){
 // No native bridge/IDB reads or profile scans per frame. A changed authoritative
 // roster/layout immediately withholds points until the renderer resynchronises.
 if(typeof area==='undefined'||area!==8||!gl||dlg.open||!guestWorldRefs||guestWorldForced||
  guestWorldRefs.active!==getPowerRoms()||guestWorldRefs.profiles!==cabinetProfiles||guestWorldRefs.lanes!==powerJunctionLanes||guestWorldRefs.points!==points||guestWorldRefs.bank!==powerPage)return []
 const result=[]
 for(const e of guestWorldCache.values()){
  if(e.status!=='ready'||!e.canvas||!Object.hasOwn(guestSocialMoments,e.speaker)||getPowerRoms()[powerPage*8+e.slot]?.[0]!==e.id)continue
  if(!e.socialPoint){
   const snapshot=guestSocialSnapshot(e),floor=guestSocialFloor(snapshot)
   if(!floor||!guestWorldPosition(e,t))continue
   e.socialPoint=Object.freeze({...floor,reach:1.12,col:ice,name:e.speaker,guestSocial:true,guestIdentity:snapshot,
    action:()=>guestSocialApproach(snapshot)})
  }
  result.push(e.socialPoint)
 }
 return result
}
function guestWorldSocialMarkers(){
 // Registered *after* normal actor/socket hits, only for actually rendered,
 // unoccluded portrait pixels. The static outlets retain their own hit targets.
 if(area!==8||!gl||dlg.open||guestSocialFrame!==t)return
 const points=guestWorldSocialPoints(),byId=new Map(points.map(p=>[p.guestIdentity.id,p]))
 let close=null,closest=2.7
 for(const {e,rect:r} of guestSocialVisible){
  const p=byId.get(e.id)
  if(!p)continue
  const cx=r.screenX+r.w/2,cy=r.screenY+r.h/2
  // Slight padding gives a small photographed guest a reliable touch target.
  // Bound the padding so neighbouring socket faces remain separately reachable.
  const w=Math.max(r.w,Math.min(44*ratio,r.w+16*ratio)),h=Math.max(r.h,Math.min(44*ratio,r.h+12*ratio))
  hits.push([cx-w/2,cy-h/2,cx+w/2,cy+h/2,p])
  const d=dist(player,p)
  if(d<closest){closest=d;close={p,e,r}}
 }
 if(close){
  const {p,e,r}=close
  const center=limit(r.screenX+r.w/2,width*.14,width*.86)
  const y=Math.max(height*.12,r.screenY-31*ratio)
  const text=guestSocialMoments[e.speaker].cue
  const rect=badge(center,y,text,ice,near===p||target===p)
  hits.push([...rect,p])
 }
}
function guestSocialUnavailable(panelOpen){
 if(panelOpen){
  panel('Local guest unavailable')
  add('p','That exact linked cabinet or its assigned local portrait is no longer available nearby. Return to the junction or verify its current assignment; no other guest was substituted.')
  btn('Back to junction',()=>back())
 }else note('That local guest or portrait changed. Check the current cabinet.')
}
function guestSocialVerify(s,guard,done,fail){
 // Refresh only on explicit admission/action. Require an actual current
 // assigned record after the asynchronous local storage read as well.
 const request=++guestSocialRequest
 const valid=()=>request===guestSocialRequest&&guard()
 const reject=()=>{if(valid())fail()}
 if(!valid())return
 try{
  refresh();const p=guestSocialProfile(s)
  if(!p||!guestSocialInReach(s)||typeof db==='undefined'||!db)return reject()
  const key=guestSpriteKey(s.id,s.speaker),read=db.transaction('clips').objectStore('clips').get(key)
  read.onsuccess=()=>{
   if(!valid())return
   refresh();const live=guestSocialProfile(s),r=read.result
   if(!live||!guestSocialInReach(s)||!guestSpriteRecordMatches(live,s.speaker,r))return reject()
   done(live,r)
  }
  read.onerror=reject
 }catch(_){reject()}
}
function guestSocialApproach(s){
 if(dlg.open||area!==8||!gl)return
 halt();const stamp=token
 const guard=()=>!document.hidden&&!dlg.open&&token===stamp&&area===8&&powerPage===s.bank
 guestSocialVerify(s,guard,()=>guestSocialPanel(s,'hello',true),()=>guestSocialUnavailable(false))
}
function guestSocialStoryRows(s){
 return guestAvailableScenes(s.id).filter(scene=>scene.lines.some(line=>line[0]===s.speaker)).sort((a,b)=>guestDuration(a)-guestDuration(b)||a.id.localeCompare(b.id))
}
function guestSocialLive(s){
 if(typeof guestAgendaCurrentBoard!=='function'||typeof guestAgendaMatch!=='function')return []
 return guestAgendaCurrentBoard(Date.now(),false).map(q=>q.active).filter(e=>{
  if(!e)return false
  const admitted=guestAgendaMatch(e,false)
  return !!admitted&&admitted.scene.lines.some(line=>line[0]===s.speaker)&&Object.values(admitted.cabins).some(c=>c.profile.id===s.id&&powerIdentity(c.profile)===s.identity)
 })
}
function guestSocialPanel(s,topic='hello',newVisit=false){
 panel('Talk with '+s.speaker)
 const stamp=token,valid=()=>dlg.open&&token===stamp&&area===8&&powerPage===s.bank,guard=()=>valid()&&!document.hidden
 add('small','FICTIONAL STATION GUEST · ASSIGNED LOCAL PORTRAIT')
 const p=profileFor(s.id),name=typeof curatedTitleName==='function'?curatedTitleName(p):'Linked local cabinet'
 add('p',name+' · visiting the junction')
 let portrait=add('div','');portrait.id='guest-social-portrait'
 if(typeof guestPortrait==='function')guestPortrait(s.id,s.speaker,portrait)
 guestSocialView={valid,hide(){const fresh=document.createElement('div');fresh.id='guest-social-portrait';portrait.replaceWith(fresh);portrait=fresh},resume(){
  guestSocialVerify(s,guard,()=>{if(guard()&&typeof guestPortrait==='function')guestPortrait(s.id,s.speaker,portrait)},()=>guestSocialUnavailable(true))
 }}
 const moment=guestSocialPick(s,topic,newVisit)
 add('small',(moment.continued?'CONTINUING A CHAT':moment.familiar?'FAMILIAR STATION VISITOR':'A LITTLE JUNCTION VISIT')+(moment.phase?' · '+moment.phase.toUpperCase():''))
 const text=add('p',moment.text);text.id='guest-social-caption';text.style.fontSize='clamp(1rem,2vw,1.15rem)'
 add('small','Original fan-written station moment. Imagined action or dialogue, not official voice or observed emulator activity.')
 function checked(run){guestSocialVerify(s,guard,()=>run(),()=>guestSocialUnavailable(true))}
 if(topic!=='hello')btn('Back to greeting',()=>checked(()=>guestSocialPanel(s,'hello')))
 btn('Advice · Getting started',()=>checked(()=>guestSocialPanel(s,'start')))
 btn('Advice · Stuck on something',()=>checked(()=>guestSocialPanel(s,'stuck')))
 btn('Advice · Playing together',()=>checked(()=>guestSocialPanel(s,'together')))
 const now=guestSocialLive(s)
 for(const e of now){
  add('small','MATCHING FICTIONAL SLOT NOW · '+e.venueName+(e.venue!==area?' · joining travels there':''))
  btn('Join live · '+e.title,()=>checked(()=>guestAgendaTransition(e))).className='go'
 }
 if(!now.length)add('p','No matching scheduled guest slot is on now. Replays are available whenever your exact linked guest is active.')
 const stories=guestSocialStoryRows(s)
 if(stories.length){
  const first=stories[0]
  btn('Read a local story · '+first.title+' · '+guestTime(guestDuration(first)),()=>checked(()=>guestStoryDetails(first.id,s.id))).className='go'
  btn('More guest conversations',()=>checked(()=>guestMeetingsMenu(s.id)))
 }
 btn('Back to junction',()=>back())
}

document.addEventListener?.('visibilitychange',()=>{
 const v=guestSocialView
 if(!v?.valid())return
 if(document.hidden){guestSocialRequest++;v.hide()}
 else v.resume()
})
