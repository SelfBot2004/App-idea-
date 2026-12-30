'use strict';
// Optional fiction-only guest identities. The ISO filename and file size
// identify a catalogue entry, not authenticated game contents or source art.
// No ISO reads, audio, emulation, installation, network or new cabinet grants.
const GTAGuest=(()=>{
 const identities=Object.freeze([
  Object.freeze({name:'Huang Lee',title:'Grand Theft Auto: Chinatown Wars',file:'Grand Theft Auto - Chinatown Wars (Europe) (En,Fr,De,Es,It).iso',size:904232960}),
  Object.freeze({name:'Victor Vance',title:'Grand Theft Auto: Vice City Stories',file:'Grand Theft Auto - Vice City Stories (Europe) (En,Fr,De,Es,It).iso',size:1696006144})
 ])
 function match(p){
  if(!p||typeof p.id!=='string'||!p.id||p.id.length>256||p.readable!==true||typeof p.grantRevision!=='string'||!/^[1-9][0-9]{0,19}$/.test(p.grantRevision)||!Number.isSafeInteger(p.size))return null
  const id=identities.find(q=>p.file===q.file&&p.size===q.size)
  return id||null
 }
 function key(p){const id=match(p);return id?JSON.stringify([p.id,p.file,p.size,p.grantRevision,p.source||'document']):null}
 return Object.freeze({identities,match,key})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=GTAGuest
function gtaGuestMenu(){
 refresh();panel('Off-Duty Lounge · GTA visiting guests')
 add('p','Optional fictional text visits with Victor Vance and Huang Lee. The Lounge’s optional 3D figures are original artistic wardrobe interpretations, not official models or verified likenesses. No source sprites, official dialogue or voice are bundled; separate local media assignments remain your own. Their invitations depend on the matching linked PSP document’s exact filename, byte size and current recorded permission; that metadata does not authenticate the ISO or prove it opens.')
 add('p','The eight default arcade groups stay unchanged. To invite a GTA visitor, choose their already-linked matching cabinet and explicitly feature it if needed. No file is opened or game launched by a visit.')
 const view=token
 for(const identity of GTAGuest.identities){
  add('h3',identity.name)
  add('small',identity.title+' · PSP')
  const eligible=cabinetProfiles.filter(p=>GTAGuest.match(p)===identity)
  if(!eligible.length){add('p','Matching readable local document not linked.');continue}
  for(const p of eligible){
   const key=GTAGuest.key(p),active=powerActive(p.id)
   const b=btn((active?'Meet ':'Choose cabinet for ')+identity.name+(eligible.length>1?' · '+p.title:''),
    ()=>{
     if(!dlg.open||token!==view||!document.contains(b))return
     refresh();const live=profileFor(p.id)
     if(GTAGuest.key(live)!==key){gtaGuestMenu();note('Local document changed. Choose the current link again.');return}
     if(powerActive(live.id))guestMeetingsMenu(live.id)
     else offerPowerCabinet(live.id)
    })
   b.className=active?'go':''
   if(active&&typeof gtaLoungeCurrentPoints==='function'){
    const visitor=gtaLoungeCurrentPoints().find(q=>q.gtaId===p.id&&q.gtaKey===key)
    if(visitor)btn('Walk to '+identity.name+' · original 3D visitor',()=>{if(dlg.open&&token===view)gtaLoungeWalk(visitor)})
   }
  }
 }
 add('p','No San Andreas document is in the confirmed catalogue. No archive or unknown-size file unlocks these visits.')
 btn('Game vault',()=>library('all'))
 btn('Back to lounge',powerLounge)
}
const gtaGuestScenes=[
 {id:'gta-vic-workbench',groups:['gta'],titles:{gta:['Grand Theft Auto: Vice City Stories']},title:'Victor Vance · A promise you can keep',pace:'medium',topic:'Choosing a manageable commitment',lines:[
 ['Victor Vance','Someone left a stack of station repair slips here.'],['Tess','Only the top one belongs to tonight.'],['Victor Vance','I have a habit of picking up the whole stack.'],['Tess','Then you would be taking over the next shift too.'],['Victor Vance','Hard to tell when a job really ends.'],['Tess','Put a clear finish on this one. We need a label replaced, not a whole new board.'],['Victor Vance','A label I can do before the next cup of tea.'],['Kit','And if you promise that, nobody should expect five extra repairs.'],['Victor Vance','I like knowing exactly what I have agreed to.'],['Tess','The new label is ready. The other slips stay here.'],['Victor Vance','One promise, one finished job.'],['Kit','Now you are off duty. Enjoy it.']],
 choices:[['Choose a clear stopping point',[['Victor Vance','I can finish the label and leave the rest.'],['Tess','Good. Make the finish clear before saying yes.'],['Kit','A commitment is more useful when you can actually keep it.']]],['Leave the job for the next shift',[['Victor Vance','Someone is already assigned to the board tomorrow.'],['Tess','Leave the slip where they can see it.'],['Victor Vance','Then I can go back to the lounge.']]]]},
 {id:'gta-huang-window',groups:['gta'],titles:{gta:['Grand Theft Auto: Chinatown Wars']},title:'Huang Lee · The quiet window seat',pace:'medium',topic:'Taking time before responding',lines:[
 ['Huang Lee','This arrivals board changes before I have finished reading it.'],['Glint','The letters move, but the bench is perfectly still.'],['Huang Lee','I was expecting everything to need my attention at once.'],['Glint','You only need the next departure if you are going anywhere.'],['Huang Lee','Tonight I am not.'],['Kit','Then there is no need to chase every changing message.'],['Huang Lee','I can see the lounge light from here.'],['Glint','And the little clock above it.'],['Huang Lee','Maybe I should let one minute pass without deciding anything.'],['Kit','It is all right to take a breath before replying.'],['Huang Lee','I can decide what matters after the tea arrives.'],['Glint','The bench will still be here.']],
 choices:[['Take a short pause',[['Huang Lee','I will let the tea settle before deciding.'],['Kit','One quiet minute is a reasonable start.'],['Glint','You can return when you are ready.']]],['Choose one thing to answer',[['Huang Lee','I can choose the message that actually needs me.'],['Kit','Leave the others until you have time.'],['Huang Lee','That is a little easier than watching the whole board.']]]]}
]
