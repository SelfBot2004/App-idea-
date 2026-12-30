'use strict'
const sceneNames={chairs:'Facing problems',credit:'End credits',breaks:'The empty bridge',tea:'Pond etiquette',quiz:'One light short'}
function show(room,key,title,lines){
 rooms[room].push(key);sceneNames[key]=title;scripts[key]=lines
}
show(0,'knock','The following Thursday',[
 '0There’s somebody at the door.','2He’s been out there ages.','0Brass? You can come in.','1I know. I’m trying to get the knock right.',
 '2You know how to knock.','1It’s three little taps. Like that. Except my gloves weigh a stone each.',
 '0Take one off.','1Oh.','2Look at that. Still on its hinges.','0Well done, mate.',
 '1You said you’d clap.','2I am clapping. These are oven gloves.','1Why are you wearing oven gloves?',
 '2Because I baked you a cake. It’s shaped like a door.','1Am I allowed to kick this one?'])
show(0,'understudy','Second player',[
 '2My understudy got a standing ovation.','1What did she do?','2Fell down a lift shaft. It was perfect.',
 '0You sound proud.','2I am. I also considered greasing the ladder.','0What did you do instead?',
 '2Bought her flowers. Wrote “break a leg” on the card.','1Good choice.','2And drew a tiny diagram of where to land.',
 '0Does she know it took you a year to learn that fall?','2Sixteen months.','1You could tell her that. I bet she thinks it comes easy to you.',
 '2She left me a note, actually.','0Go on.','2“Can you show me how you do the scream?”','1There you go. You’ve still got the scream.'])
show(0,'dayoff','A day without a boss',[
 '1I booked a day off. Now I’m in charge of organising it.','0It’s yours. You don’t have to organise anything.',
 '1Already printed the itinerary.','2“Half nine. Spontaneous stroll.”','1There’s a nice bit of towpath by the depot.',
 '2“Quarter past ten. Enjoy view.”','0That’s quite sweet.','2“Ten sixteen. Stop enjoying view.”',
 '1I didn’t know how long to leave.','0How about one thing in the morning and see what happens after?',
 '1You’d come along?','2I’m free till ten seventeen.'])
show(0,'nameplate','An honest introduction',[
 '0Can we try introducing ourselves without our job titles?','2I’m Dot. I grow tomatoes on my windowsill.','1I’m the keeper of… ah.',
 '0Take your time.','1I’m Brass. I can mend a watch.','2You can?','1Little gears settle me down.',
 '0What was the first one you fixed?','1Dad’s. It stopped every time he went swimming.','2Water damage?',
 '1No, he left it on the side and I took it apart.','0Do you still have it?',
 '1Right here. Runs a minute fast.','2Is that why you always arrive before us?','1That and I like putting out the chairs.'])
show(0,'quietclub','The quiet table',[
 '2Someone asked why I bother coming if I never speak.','1You speak loads.','2Recently. First month I didn’t.',
 '0First month you sat right by the exit.','2I needed to know I could leave.','1Is that why there’s always a spare chair there now?',
 '2Yeah. You can see the whole room from it. Nobody’s behind you.','0We had a new person sitting there last week.',
 '2I know. They left me a mint.','1Who?','2Doesn’t matter. I’m bringing another packet next time.'])
show(1,'menu','The missing special',[
 '4Could you wipe the board for me?','3All of it?','4Leave the soup.','3Even the bit about the train?',
 '4Especially the bit about the train.','3Someone’s going to order the 10:14 to Leeds eventually.',
 '4They did. Table six. Asked for it with chips.'])
show(1,'cup','The usual',[
 '3Why’s there a chipped cup behind the till?','4That’s my dad’s. First thing he bought for the shop.',
 '3A chipped cup?','4It wasn’t chipped till he saw how much they wanted for the matching saucer.',
 '3Do you use it?','4Every morning. First brew tastes wrong in anything else.'])
show(1,'bleep','Mystery round',[
 '3Name that sound.','4The freezer door.','3How did you get that so fast?','4It’s still open.',
 '3Bonus point if you can guess what I was looking for.','4The ice cream I hid behind the peas.',
 '3There are four different bags of peas.','4And only one of them rattles.'])
show(1,'rain','Last table by the window',[
 '4The regular who sits there hasn’t been in for ages.','3The one who sketches the trains?',
 '4Yeah. Used to order a coffee and wait for rain.','3There’s a parcel under the counter for you.',
 '4Oh. It’s a painting of the café.','3Look in the window.','4He’s painted me filling the sugar bowl.',
 '3You’re smiling.','4That’s because the lid was stuck and I’d just seen him sketching it.'])
show(1,'shift','Shift swap',[
 '3Can I do the till tonight?','4Only if I get to set the questions.',
 '3What’s your specialist subject?','4Which customers have put an empty bottle back in the fridge.',
 '3I withdraw my application.'])
function archive(){
 panel('Session library')
 btn('Extended sessions',programmeMenu)
 rooms.forEach((keys,i)=>{
  add('p',titles[i])
  keys.forEach(k=>btn((save.seen.includes(k)?'✓ ':'')+sceneNames[k],()=>line(k,0)))
 })
 if(typeof districtArchiveButtons==='function')districtArchiveButtons()
 btn('Advice circle',ask)
}
function favourites(edit=false){
 panel(edit?'Pin your apps':'Favourite departures')
 if(!native)return add('p','Your apps appear in the Android version.')
 const list=JSON.parse(native.apps())
 if(edit){
  add('p','Tap to pin or unpin.')
  for(let [id,name] of Object.entries(list).sort((a,b)=>a[1].localeCompare(b[1]))){
   let item=btn('',()=>{
    if(save.pins.includes(id))save.pins=save.pins.filter(k=>k!==id)
    else save.pins.push(id)
    item.textContent=(save.pins.includes(id)?'★ ':'')+name;persist()
   })
   item.textContent=(save.pins.includes(id)?'★ ':'')+name
  }
 }else{
  for(let id of save.pins)if(list[id])btn(list[id],()=>native.launch(id))
  btn('Edit favourites',()=>favourites(true))
 }
}
function garden(){
 panel('Winter Garden')
 const today=typeof StationUKClock!=='undefined'?StationUKClock.legacyDate():new Date().toDateString()
 if(save.collected.includes(today))return add('p','Your pressed flower is in the night book. A new one opens tomorrow.')
 const flower=['Moon iris','Glass poppy','Signal rose','Night phlox','Paper lily'][(typeof StationUKClock!=='undefined'?StationUKClock.parts().day:new Date().getDate())%5]
 add('p','A '+flower.toLowerCase()+' has opened beside the fountain.')
 btn('Press flower',()=>{save.collected.push(today);award('flower'+today,flower+' collected',3);back()})
}
const quizDeck=[
 ['How many rooms open onto Central?',['Five','Seven','Nine'],1],
 ['Who guards the old bridge?',['Kit','Moss','Brass'],2],
 ['Which train did somebody order with chips?',['10:14 to Leeds','Midnight Express','08:12 to York'],0],
 ['What is growing on Dot’s windowsill?',['Tomatoes','Daffodils','Peas'],0],
 ['Which part of a watch calms Brass down?',['The strap','Little gears','The minute hand'],1],
 ['What shape was the celebration cake?',['A crown','A bridge','A door'],2],
 ['Where does Luma work?',['Sound Booth','Game Vault','Winter Garden'],0],
 ['What does the artist wait for at the café?',['Sunrise','Rain','Closing time'],1]
]
function quizGame(){
 let round=0,score=0,start=Math.floor(Math.random()*quizDeck.length)
 function next(){
  panel('Moss’s pub quiz')
  if(round===5){
   add('p',score+' out of 5. '+(score===5?'That’s the lot!':'Come back after a few meetings.'))
   if(score===5)award('quiz','Clean sweep',5)
   btn('New round',quizGame);return
  }
  let [q,answers,correct]=quizDeck[(start+round)%quizDeck.length]
  add('small','QUESTION '+(round+1)+' / 5');add('p',q)
  answers.forEach((s,i)=>btn(s,()=>{
   panel(i===correct?'Spot on':'It was '+answers[correct])
   if(i===correct)score++
   round++;btn(round===5?'Results':'Next question',next)
  }))
 }
 next()
}
function rush(){
 panel('Signal Rush')
 add('p','Watch the lights, then repeat the order. Every round adds one signal.')
 btn('Start',()=>sequence([])).className='go'
 add('p','Best run · '+save.bests)
}
function sequence(seq){
 panel('Signal Rush')
 const id=token
 seq.push(Math.floor(Math.random()*4))
 const hint=add('p','Watch  •  Round '+seq.length),keys=add('div','')
 keys.id='keys'
 let index=0,ready=false
 const buttons=[rose,ice,cream,sky].map((col,i)=>{
  const b=add('button','◆ ● ▲ ■'.split(' ')[i],keys);b.style.color=col
  b.onclick=()=>{
   if(!ready||id!==token)return
   if(seq[index++]!==i){
    panel('Run complete');add('p',(seq.length-1)+' rounds   ·   Best '+save.bests)
    btn('Play again',rush);return
   }
   b.animate([{background:col},{background:navy}],180)
   if(index===seq.length){
    ready=false;save.bests=Math.max(save.bests,seq.length);persist()
    if(seq.length===4)award('signal','Four clean rounds',5)
    if(seq.length===16){panel('Perfect run');add('p','All sixteen rounds complete.');return}
    hint.textContent='Correct!';active=setTimeout(()=>sequence(seq),650)
   }
  }
  return b
 })
 function flash(i){
  if(id!==token)return
  if(i===seq.length){hint.textContent='Your turn';ready=true;return}
  let b=buttons[seq[i]]
  b.style.backgroundColor=b.style.color
  active=setTimeout(()=>{b.style.backgroundColor='';active=setTimeout(()=>flash(i+1),170)},410)
 }
 active=setTimeout(()=>flash(0),460)
}

// Add locally scheduled original station activities to the established live radio list.
// No timers: computed when the menu opens, or upon explicit player interaction.
function appendLifeAgenda(){
 const now=Date.now();syncLife(now)
 add('small','NEIGHBOURHOOD TIMETABLE')
 for(const event of NightLife.agenda(now).sort((a,b)=>Number(b.active)-Number(a.active)||a.remaining-b.remaining)){
  const minutes=Math.ceil(event.remaining/60000)
  add('p',event.name+' · '+(event.active?'On now · '+minutes+'m left':'In '+minutes+'m')+' · '+places[event.venue].name)
  btn('Walk there',()=>visit(event.venue))
  if(event.active)btn('Join '+event.name,()=>joinLifeEvent(event.id))
 }
}
function joinLifeEvent(id){
 const now=Date.now(),event=NightLife.agenda(now).find(q=>q.id===id&&q.active)
 if(!event){eventsMenu();note('That session has finished. Check the next one.');return}
 lifeEvent(id,now)
 switch(id){
  case 'circle':join(0);break
  case 'cafe':join(1);break
  case 'quiz':quizGame();break
  case 'advice':ask();break
  case 'garden':garden();break
  case 'arcade':rush();break
  case 'sound':booth();break
 }
}
