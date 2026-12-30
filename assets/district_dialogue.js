'use strict'
// Fictional indoor station stories. Speaker symbols c–f refer to the four new residents;
// existing numeric speakers and scene IDs retain exactly the same playback/recording IDs.
const districtStoryDistricts=Object.freeze({
 8:{title:'Power Junction',pace:0,description:'Stories from the concourse inside the imaginary power strip.'},
 9:{title:'Off-Duty Lounge',pace:1,description:'The cabinet workers are off shift, feet up and kettle on.'},
 10:{title:'Newsreel Cinema',pace:0,description:'Original fictional station news and projection booth chatter. Nothing is live reporting.'},
 11:{title:'Maintenance Workshop',pace:0,description:'The neighbours repair imaginary cabinet props, not real electrical equipment.'}
})
const districtStories=[
 [8,'junction','The junction at shift change',[
 'fMind the queue. The doors are all on the same concourse now.','5Where does this cable marked Spare go?','fIt is the station’s lost property line in our little stories.',
 '5I found a left glove in the lost property office.','1Mine. It has been missing since they added the new corridor.','fThen take it before I give it a ticket.',
 '1Do gloves need tickets?','5Depends how far they are going.','fKeep them together. Last week a mitten arrived at a completely different door.',
 '1Would the station let me through without them?','fYou are a neighbour, Brass. You are allowed to walk.','1Good. The glove only has one pocket.']],
 [8,'socketmap','The socket map',[
 'fWe should label the doors, not just number them.','7There is a game room called Purple on the old map.','fThe door is purple. Nobody remembers which world it is.',
 '7What about a name somebody can say?','fExactly. And directions that make sense even when the lights are dim.','bI still call the lounge the third door.',
 'fThat is fine if you are coming from the entrance.','bComing back from the workshop it is the fifth.','7We could name the middle of the station too.',
 'fPower Junction. Everybody meets here eventually.','bI can print a ticket that says Junction.','fPrint the name in big letters. The number can wait.']],
 [8,'cabinetcommute','A long commute in a short cable',[
 'fMorning shift?','2Night shift. Technically yesterday.','fYou look tired.',
 '2I have walked across half the station because my shortcut door is closed.','fThe old world is on the map, but we are not sending people through it tonight.',
 '2There is a café on the way back. I might stay for soup.','5That is a much better shortcut.','2Will you still be on duty when I get back?',
 'fUntil the bell. After that Mica has my seat saved.','5I am delivering her a box of cups.','2I will bring a spoon.',
 'fAnd I will bring my actual self. The station can manage without me for an hour.']],
 [8,'hums','A sound under the floor',[
 '8I heard a hum beside the junction.','fIn this station story there is always a hum. It is the sound of the neighbourhood.',
 '8I wanted to record the hum without all the footsteps.','fCome after the last crowd.','5My parcel trolley has a squeaky wheel. Sorry.',
 '8It is actually rather rhythmic.','5You could put it in the sound booth.','fThen everyone will think the delivery is coming twice.',
 '8I can leave the recording as a sound sample, not a song.','5A sample of a very tired wheel.','fWrite down where we were.',
 '8Power Junction. One cup of tea before midnight.']],
 [8,'arrivalnote','A note by a new door',[
 'fThere is a new little door on the noticeboard.','7It is a drawing of a doorway, not an opened game.','fI know. It is nice when people bring their ideas.',
 '0Somebody asked if every room needs its own rules.','fPeople need to know where they are going and how to get back.','7The quiet room has a sign by the entrance.',
 '0The club could use one. Nobody has to speak.','fLet us put that on the public board.','7And a map that does not change without warning.',
 '0A map can make people feel surprisingly welcome.','fThat is why I draw the station doors before every shift.','0I like knowing there is always a way back.']],
 [9,'laststool','The last stool at the lounge',[
 'cYou can put your feet up. Nobody is keeping score in here.','1I stood by my bridge for seven hours.','cThen take the good stool.',
 '1Which one?','cThe one with the soft bit.','3I thought that was reserved for whoever won the quiz.',
 'cIt is reserved for whoever has been standing longest.','1I could get used to that.','3My legs have been answering questions all day.',
 'cYour legs can have the bench.','1First round is on me. Tea?','3A very competitive cup of tea.']],
 [9,'clockoff','Clocking off together',[
 'cPut the sign round to OFF DUTY when you come through.','2Does that mean I have to stop talking about work?','cOnly if you want to.',
 '2I have one more thing.','cGo on then.','2The tutorial player actually waved at me today.',
 '0That sounds nice.','2It was nice. I did not know where to put my hands.','cPut them round this mug. That normally works.',
 '2Will you tell me when I start complaining again?','cI will ask if you want a listening ear or a change of subject.','0That would help at the club, too.']],
 [9,'pubboard','The lounge noticeboard',[
 'cSomeone has drawn a chart of whose turn it is to wash the cups.','3I did that.','cThere are three columns marked Moss.',
 '3One for my cups, one for other cups, one for bonus cups.','cAnd three rows that say Brass.','1I never agreed to bonus cups.',
 '3There was a vote.','cIn which room?','3The little corner where I make the quizzes.',
 'cThen let us have a real vote.','1I will wash tonight if you dry.','3A rare two-player victory.']],
 [9,'boothbreak','A table away from the screens',[
 'cThe big table is available if you want to keep your group together.','eWe have had enough of looking at broken props for one evening.',
 'dAnd enough of staring through a little projection window.','cGood. We can look at absolutely nothing for a bit.',
 'eI brought a jigsaw.','dOf what?','eA completely empty blue sky.','cThat seems rather ambitious.',
 'eThe edge pieces are in the lid.','dWe have found three corners.','cTake all night if you like.',
 'dBest film I have seen without a screen.']],
 [9,'threecups','Three cups and a spare',[
 'cWho ordered the big pot?','fAll of us on the junction shift.','cI only see two of you.',
 'fThree after the workshop closes.','eI am here. What did I miss?','cNothing important. That is the idea.',
 'fWe were talking about the little drawing above the station door.','eThe one with the whole neighbourhood on one wire?','cYes.',
 'eI keep meaning to put a bench beside it.','fLet us ask the artist about that.','cMeanwhile I have a spare cup right here.']],
 [10,'newsopening','The Midnight Picture Bulletin',[
 'dWelcome to the Midnight Picture Bulletin. These are invented reports from our station world.','9First report: gardener Pip has grown a flower the size of a thumb.',
 'dDo we have a picture?','9A drawing. The flower is very small in the corner.','6I can stand beside it for scale.','dThank you, Pip.',
 '9Second report: the bridge keeper has returned his lost glove.','1I have both gloves and a very comfortable stool.','dVery good.',
 '9Our final item is the café crossword.','dYou have not found the last answer, have you?','9I was hoping somebody might call out from the audience.']],
 [10,'reelbreak','A reel that missed its cue',[
 'dPlease stay in your seats. The next picture is a little late.','8I could fill the silence with a station sound sample.','dNo need. A minute without pictures is allowed.',
 '2Is this part of the film?','dIt is a small gap before the next fictional bulletin.','2I like it. Nobody has asked me to destroy anything.',
 '8I have a spare chair near the projection window.','dCome and sit down then.','2Wait, this is the projection window?',
 'dA very small one.','2I thought the cinema would be much bigger on the inside.','dThat is the good thing about stories.']],
 [10,'cinnight','The quiet cinema night',[
 'dTonight the film is a story about a misplaced parcel.','5I hope I am not in it.','dNo, it has invented characters.',
 '5Does the parcel arrive?','dI cannot tell you the ending.','5I spend my whole shift waiting for parcels to arrive.',
 'dThen you deserve the ending more than most.','5I will get a seat near the aisle.','dThe front row is free.',
 '5Aisle please. Old habit.','dAll right. Let me know if the captions are too small.','5I brought my glasses just for this.']],
 [10,'newsreview','Letters after the screening',[
 'dWe received a nice letter about last night’s picture bulletin.','9They liked the bit about the glove.','dAnd the captions.',
 '9Somebody said the titles went by too quickly.','dWe can leave each one on screen a little longer.','9Then we have to cut something.',
 'dNo. The bulletin can take its time.','9I always think the audience will leave.','dSome will. Some will stay.',
 '9I will put the full list of stories outside the door.','dGood. Nobody needs to guess what is on.','9And we can show the programme again tomorrow.']],
 [10,'midnightmatinee','The midnight matinee',[
 'dFor our next imaginary feature: a station resident with a suitcase full of keys.','bThat sounds familiar.','dIt is fiction. Your ticket collection is safe.',
 'bWhat is the suitcase for?','dThe resident thinks every key opens the same door.','bThat would be very convenient.',
 'dThey eventually discover that one key opens a cupboard full of umbrellas.','bA useful cupboard.','dAnd one key is only a bottle opener.',
 'bI would like to meet that resident.','dThe film has a happy ending.','bThen I shall stay for the credits.']],
 [11,'benchlabel','A place for every small part',[
 'eI put labels on all the imaginary prop drawers.','10Did you label the little springs?','eYes. Tiny Springs.',
 '10And the other springs?','eSlightly Less Tiny Springs.','10A very precise system.',
 'eYou laugh, but you found the one you wanted.','10That was in my pocket.','eThen I shall label your pocket.',
 '10What about the lost washers?','eThe small tray marked Found Under the Bench.','10I have a feeling that tray will fill up fast.']],
 [11,'proprepair','The prop that squeaks',[
 'eThis is the practice cabinet. Nothing in here is real mains equipment.','10Its old cardboard door squeaks rather impressively.','eThat is because we made it sound like an ancient gate.',
 '1I would like an ancient gate that does not wake the neighbours.','10Could you open it a little more gently in your scene?',
 '1I have a reputation to maintain.','eTry the dramatic pause before opening it.','1Then a little movement?',
 '10Exactly. The audience can do the rest with their imagination.','1I never thought of a quiet entrance.',
 'eShall we try it in the next club sketch?','1Only if you promise not to clap too loudly.']],
 [11,'workshoptea','A tea stain on the drawing',[
 'eWhere is the sketch for the new cabinet prop?','10Under this mug.','eIt has a ring right around the screen.',
 '10Maybe that is a design feature.','eMaybe it is an enormous coffee stain.','10We could draw a second circle and call it symmetry.',
 'eOr we could make a clean copy.','10A clean copy would be sensible.','eHave you finished your tea?',
 '10Almost.','eThere is a coaster by your elbow.','10We work in a very organised place now.']],
 [11,'paperdoor','The paper doorway',[
 'eGlint asked me to make a scale prop for the junction map.','fSo we know what the door looks like from the walkway.','eHere it is, in thick paper.',
 'fI like the little sign at eye level.','eThere is a notch for a label. You can swap the name if the game changes.','fDoes the door open?',
 'eOn the model? Yes. Like a tiny flap.','fAnd behind it?','eA drawing of the room inside our imaginary station.',
 'fPerfect. Nobody needs a real machine to test whether the sign is readable.','eI will put it on the workshop shelf.','fLet the next shift look at it, too.']],
 [11,'toolsdown','Tools down at the workshop',[
 'eWe have reached the end of the model-building shift.','10I had one more little piece to make.','ePut it in the tray for tomorrow.',
 '10It will bother me all evening.','eThen write a note on the tray.','10What should it say?',
 'eWhat you were doing and where you left off. Nothing more.','10“Finish the decorative button.”','eThere. Tomorrow you will know exactly where to start.',
 '10We have a table saved at the lounge.','eI know. Mica said the kettle is already on.','10Right. Time for an actual break.']]
]
for(const [place,key,title,lines] of districtStories){
 if(Object.hasOwn(scripts,key))throw Error('Duplicate district scene '+key)
 scripts[key]=lines;sceneNames[key]=title
}
function districtScenePlace(key){return districtStories.find(q=>q[1]===key)?.[0]??null}
function districtSceneRoom(key){const place=districtScenePlace(key);return place===null?-1:districtStoryDistricts[place].pace}
function districtSessions(place){
 const d=districtStoryDistricts[place]
 if(!d)return
 panel(d.title+' · Stories')
 add('p',d.description)
 for(const [,key,title,lines] of districtStories.filter(q=>q[0]===place))
  btn((save.seen.includes(key)?'✓ ':'')+title+' · '+programmeTime(lines.length*(d.pace?5500:8000)),()=>line(key,0))
 for(const p of districtProgrammes.filter(q=>q.places.includes(place)))btn(p.title+' · Full programme',()=>programmeDetails(p.id))
 btn('All sessions',archive)
}
function appendDistrictSessions(place){
 if(districtStoryDistricts[place])btn('Local stories',()=>districtSessions(place))
}
function districtArchiveButtons(){
 for(const [place,d] of Object.entries(districtStoryDistricts))btn(d.title+' · Local stories',()=>districtSessions(+place))
}
const districtProgrammes=Object.freeze([
 {id:'junctionshift',title:'From the junction to last orders',description:'The fictional station’s shift begins at the shared power strip, then the neighbours clock off together.',places:[8,9],keys:['junction','socketmap','cabinetcommute','hums','arrivalnote','laststool','clockoff','pubboard','boothbreak','threecups']},
 {id:'picturebulletin',title:'A night at the picture bulletin',description:'Five original fictional station cinema stories: the invented picture bulletin, a delayed reel, the audience and its letters.',places:[10],keys:['newsopening','reelbreak','cinnight','newsreview','midnightmatinee']},
 {id:'workshopshift',title:'The workshop evening shift',description:'Small prop parts, imaginary cabinet doors, drawings and the last cup of tea before tools down.',places:[11],keys:['benchlabel','proprepair','workshoptea','paperdoor','toolsdown']}
].map(q=>Object.freeze({...q,places:Object.freeze(q.places),keys:Object.freeze(q.keys)})))
const districtResidentDialogue=[
 ['First cup is the quiet one. After that, people start telling stories.','I have put an extra stool by the table. Anybody can use it.','Moss has written a quiz about mugs. The answer to number four is not mugs.','There is no clock at that table. You can still leave whenever you like.','Brass has discovered that a night off is allowed to be enjoyable.','I found a tiny drawing under one of the cups. A little door on the station map.','Some people order tea and sit quietly. That is a perfectly good evening.','We have a board for favours. It currently says “Please dry the cups.”','I moved the soft chair away from the door so it is less draughty.','Last shift the whole workshop came in at once. They brought their own biscuits.','I have a clean cup saved. No need to order the usual if you fancy something else.','The station feels different when everyone is off duty at the same time.'],
 ['I like the minute before the first picture. You can hear the seats settle.','The bulletin is all invented station news. No outside reporting comes through my booth.','There is a little shelf where people leave ideas for fictional films.','Someone suggested a film about a cup that never needs washing. I like the premise.','Nell brought an excellent drawing of the station flower. It is the next title card.','I am trying slower captions. Nobody should have to race a picture.','I can see the front row from here. It is usually the quietest row.','The last film was about a lonely key. The ending was unexpectedly warm.','One of the audience members left me a note saying the quiet bit was their favourite.','The cinema door has our next story listed. The programme is finite; no endless reels.','A good story can be very small and still be worth staying for.','If you sit near the aisle you can leave without squeezing past people.'],
 ['I have sorted the tiny prop parts into three trays. Now I need a tray for the labels.','Bolt has a cup by the workshop drawing board. I have moved it onto a coaster.','The miniature station map looks rather lovely under the desk lamp.','We make fictional cabinet props here, not real electrical equipment.','I made a little cardboard door today. It opens and everything.','I like a model that tells you what it is without a long explanation.','There are two unfinished miniature signs on the shelf. I will finish one tomorrow.','Writing down where I stopped is surprisingly good for my sleep.','The workshop is quiet when somebody is cutting little paper letters.','I have put the decorative buttons in a dish labelled decorative buttons. Revolutionary.','Glint asked me about the viewpoint of our new little prop door. A good question.','Tools down in five. I want an evening that does not end at the bench.'],
 ['Power Junction is the station where all the doors come together.','I have moved a little arrow on the map so the return route makes more sense.','Vic’s trolley got an honorary station ticket. Not sure how to validate it.','I can give you directions without telling you which game you ought to play.','There is a note on that imaginary closed door. Nobody has to try it repeatedly.','I like a route map that gives you somewhere to stand and think.','The lounge is just off the junction. You can clock off when you want.','I got the labels printed in larger letters. The small numbers can stay small.','Some commuters take the long way round just to say hello.','The sound booth has a recording of station chatter if someone has added their own clips.','All our worlds share one little power strip in the story. That does not give us control over real machines.','My replacement is here. I am off to see if there is a spare cup.']
]
const districtReturn=['You have not been in the lounge for a while. There is still a stool for you.','Nice to see you back at the cinema. We have been saving up stories.','Welcome back. The paper prop you saw last time is still on the shelf.','Welcome back to the junction. No rush to pick a door.']
const districtFamiliar=['The regulars recognise you now. Put your feet up wherever feels comfortable.','You are a familiar face in the cinema. I shall leave the aisle seat clear.','You are becoming a familiar face around the workshop. Take a look at our latest paper model.','You know the station well enough to give directions, but you are still allowed to ask.']
function districtResidentLine(i,n,context={}){
 const j=i-12
 if(!Number.isInteger(j)||!districtResidentDialogue[j])return 'Welcome to the station.'
 const c=Math.max(2,Number.isFinite(n)?Math.floor(n):2)
 if(c>=5&&c%9===0&&Number(context.missedMinutes)>=1440)return districtReturn[j]
 if(c>=4&&c%8===4&&Number(context.metDays)>=3)return districtFamiliar[j]
 const reusable=typeof StationChatter!=='undefined'?StationChatter.pick(i,c,context):null
 return reusable||districtResidentDialogue[j][(c-2)%districtResidentDialogue[j].length]
}
