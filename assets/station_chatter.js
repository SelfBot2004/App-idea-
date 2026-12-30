'use strict';
// Original reusable station dialogue, not transcripts or official game lines.
// Deterministic sparse rotation: no background dialogue timer, no personal text.
const StationChatter=(()=>{
 const pools=Object.freeze({
  morning:[
   'The first lights have come on. It feels like the whole place is just waking up.',
   'The coffee counter is doing its best impression of a launch pad this morning.',
   'I like the early shift. You can hear the cable rail before the crowds arrive.',
   'Somebody has wiped down the sockets. I can see my reflection in the brass.',
   'The first journeys of the day always feel a little quieter.',
   'I am taking a slow start today. You do not have to rush either.',
   'The garden looks rather pleased with the morning.',
   'The station clock says morning, even if my own body disagrees.',
   'There is room to sit down before the next meeting of the day.',
   'I have not decided which conversation I am looking forward to most.'
  ],
  day:[
   'There are a few more people crossing the concourse now. Plenty of room if we keep to the sides.',
   'The junction feels busy without everybody being in a hurry.',
   'I saw a familiar face near the arcade gates. That is always a nice surprise.',
   'The cable rail has been humming steadily this afternoon.',
   'A short game and a long chat sounds like a reasonable break.',
   'I like seeing the little lights blink when somebody uses a cabinet.',
   'The lounge is a good place to let the rush pass you by.',
   'The best part of wandering between rooms is that you never quite know who will be there.',
   'I am keeping my own schedule instead of trying to do everything at once.',
   'That bench looks inviting. It is nice that the station has places to stop.'
  ],
  evening:[
   'The warmer lights always make the station feel more like home.',
   'The late crowd is arriving. Some people are done with work; some are just starting.',
   'I would rather finish the day with a conversation than rush through another trip.',
   'The lounge sounds lively. I might head that way when there is a spare seat.',
   'Somebody has left a little light on near the club door.',
   'The day goes quickly here, even if you spend a while in one room.',
   'I like the copper fittings better under the evening lights.',
   'We can take a moment. There is always another journey later.',
   'It is a good time to check the timetable before choosing a destination.',
   'Would you rather do something lively, or just sit down for a bit?'
  ],
  night:[
   'The station feels different after midnight. The quiet parts stand out.',
   'I never mind the night shift. The lights make the corridors feel safe.',
   'The arcade is still open. You can go at your own pace.',
   'A few people have drifted off to the lounge. Others are still on duty.',
   'The room sounds quieter tonight, without feeling empty.',
   'It is nice sharing the late hours with somebody.',
   'I would not rush the last part of the day. Take the cable when you are ready.',
   'Some of the best conversations happen when everyone else has gone home.',
   'The clock may be late, but there is always somewhere to sit.',
   'The light above the door is doing the work of a little lighthouse.'
  ],
  catchup:[
   'Good to see you again. The station carries on between visits, but you have not missed anything you cannot revisit.',
   'Welcome back. There is no need to make up for the time you were away.',
   'I wondered when our paths might cross again. What have you been up to?',
   'The usual rooms are still here. Have a wander when you feel like it.',
   'It has been a while. A short chat is as good a way to return as any.',
   'Welcome back to the junction. You can take the next cable whenever you like.'
  ]
 })
 // Reusable station banter is deliberately separated from recorded scripts:
 // no old caption reference changes, and no claims about emulator progress.
 const roles=Object.freeze([
 ['I brought two chairs to the meeting. The chairs have already reached agreement.','If someone needs a minute to think, let the kettle do the talking.','I put the spare speaking stick back in the cupboard. One is plenty.','Not every story needs advice. Sometimes it just needs a listener.'],
 ['People seem to think a guard has to look fierce. I have perfected looking moderately inconvenienced.','I have been practising the polite wave for the early commuters.','The busiest crossing always looks calmer from the far side.','I like a station where people know which way they are going. Sometimes I am one of them.'],
 ['There is a certain art to making a dramatic entrance without knocking anything over.','I am taking a break from dramatic speeches. So far it has been very peaceful.','It is good to meet somebody who is not about to challenge me to a fight.','I used to spend all day waiting for opponents. Now I leave time for friends as well.'],
 ['I am testing a question with no correct answer. It is doing terribly in the quiz club.','A good quiz should leave everybody with one new thing to talk about.','I found a question about train stations and immediately lost the answer sheet.','I have a whole round about tiny details nobody notices. The bench may be a clue.'],
 ['The first cup is a little ceremony. Everything else can wait ten seconds.','The kitchen is tidy until somebody asks where the spoons are.','I like the off-duty lot. They know that toast counts as a meal sometimes.','I am trying to remember which mug I lent to whom. An ambitious little project.'],
 ['I took the long way past the garden. The parcel was not in a hurry.','The delivery labels make a good bedtime reading list if you like destinations.','I am leaving a space on the trolley for anything someone actually needs.','The station feels enormous when I have a parcel for the other end.'],
 ['Some plants enjoy the morning. Some seem to prefer the quiet of the evening.','I turned the little planter towards the light. Nothing dramatic, just a kind thing.','The garden path is one of the few places where I never feel the need to be quick.','I found a new leaf today. That is enough news to keep me happy.'],
 ['The lights seem steady for now. I am enjoying a rare moment of nothing to investigate.','I keep a pencil behind my ear and spend half the shift looking for it.','Good signals should be easy to understand even if you have never been here before.','One quiet crossing at a time. That is how I like my shifts.'],
 ['A room can be peaceful without being completely silent.','I am collecting descriptions of nice sounds. Nobody has mentioned my humming yet.','Some conversations sound better when people sit a little closer together.','The booth is there when you want it. There is no need for constant noise.'],
 ['I always find the most interesting lost things beneath a bench.','A clean path is a small kindness to the next person walking it.','I finished the quiet end first. Now the busiest part can wait its turn.','I moved one tiny chair and felt like a complete architect.'],
 ['The little arcade prop on my bench has its own imaginary maintenance log.','A finished button is a satisfying thing. A finished cup of tea is equally satisfying.','I made a sign that does not explain more than it needs to.','I like repairs that leave the useful part exactly where it was.'],
 ['A ticket tells you where you can go, not how soon you must get there.','I found a ticket with no destination. I rather like its confidence.','One day I will arrange the tickets in alphabetical order. Today is not that day.','Some of the best trips are the ones people take just because they feel like it.'],
 ['A lounge is doing its job if somebody forgets to look at the clock.','I saved a seat by the table, not a whole table. Let us keep room for the others.','There is usually room for one more person in a friendly conversation.','I am giving the cups a rest. The people can stay as long as they want.'],
 ['A good title card gives the audience a second to settle in.','I like an imaginary film that can be explained with a drawing on the back of a ticket.','The empty cinema has a pleasant kind of calm before the next reel.','I have been shortening the captions. A small pause is part of the story.'],
 ['I laid all the pretend prop pieces out in a neat row. The row lasted eight seconds.','There is a little pencil mark where I stopped. I can pick up tomorrow.','It is surprising how much better a miniature door looks with a proper frame.','I put the spare decorative parts back on the shelf before they became a new project.'],
 ['The signs are meant to help someone find their way, not hurry them along.','I think the most interesting part of the hall is the space between the doors.','There are quite a few different routes from here. You can always change your mind.','The dispatch board is up to date. The things we have time for are still up to us.']
 ].map(a=>Object.freeze(a)))
 const venues=Object.freeze({
  '-1':['I usually stop by the central crossing before I decide which way to go.','The station is very good at giving you another route when you fancy a change.','The express is pleasant if you feel like watching the stops go by.','I have never got tired of seeing the little signs in the concourse.'],
  0:['The departures board is there if you want to head outside for a while.','I like watching people decide where they are going next.','A favourite place makes a long list much easier to deal with.','No need to pick a destination until one actually appeals to you.'],
  1:['The plants do not seem particularly impressed by the high scores.','There is something about the garden that makes a short visit turn into a longer one.','I like standing here and looking at all the different shades of green.','The flower is a small reason to come back another day, if you happen to feel like it.'],
  2:['The café feels like a good place to finish an unfinished conversation.','It is all right to sit with a drink and listen for a while.','I am hoping somebody will tell a story over the next cup.','The tables seem to have their own little atmosphere depending on who is around.'],
  3:['People are taking their turn at the table. Nobody has to make a big speech.','I like that the meeting can be left and returned to.','A quiet conversation can be just as useful as a dramatic one.','There is a little space for a different opinion in a good discussion.'],
  4:['The vault is full of possible destinations, but you only need to choose one at a time.','Somebody could spend a whole evening deciding what to try and still have a nice evening.','The shelves make me think of all the different worlds beyond the hall.','I like a favourite cabinet that is easy to find again.'],
  5:['The booth is a nice little corner to visit when the hall feels busy.','A caption can be enough to carry a whole conversation.','I am enjoying the quiet right now. There is no rush to fill it.','Some recordings remind people of a particular evening. I like that.'],
  6:['An apartment should feel like a place to come back to, not a list of tasks.','Every little thing on the shelf can have its own story.','A few decorations can change how the whole room feels.','It is nice to have a familiar corner after wandering all the other rooms.'],
  7:['The view from the express makes the station feel a little bigger.','No need to get off until the stop you were looking for.','A short ride can be the nicest part of a journey.','The carriage is a good place for a small conversation between stops.'],
  8:['I prefer the quieter edge of the big hall when the middle of it gets busy.','It is lovely having enough room to stand near a doorway without blocking it.','The lights over the portals make it easy to tell where each route begins.','Sometimes I come through the junction purely to see who is around.'],
  9:['I like that the lounge has things to do and places to do absolutely nothing.','We can choose a game or just let somebody else have a go.','A slow evening still counts as a good one.','The chairs are a much better invitation than any flashing sign.'],
  10:['The little cinema gives everybody an excuse to stop moving for a bit.','I hope the next fictional picture has a particularly good ending.','A few quiet minutes before the reel are quite nice.','I like the way a picture can get people talking afterwards.'],
  11:['The workshop smells of an imaginary stack of freshly cut paper.','The model doors are rather more useful as models than as real doors.','I like the puzzles here because they can wait until you are ready.','There is a perfectly respectable amount of thinking done at the workbench.'],
  12:['This little room feels a world away from the main concourse.','A tucked-away corner is a good place to take a breath.','The lantern makes a little difference without making a lot of noise about it.','Not every discovery needs a grand announcement.']
 })
 function pick(i,n,context={}){
  if(!Number.isInteger(i)||i<0||!Number.isFinite(n))return null
  const c=Math.max(0,Math.floor(n))
  // Let familiar/venue/return authored lines keep priority; choose this
  // bank on sparse normal beats so repeated visits don't immediately repeat.
  if(c>=7&&c%7===0&&context.missedMinutes>=180)return pools.catchup[(i*3+Math.floor(c/7))%pools.catchup.length]
  const p=pools[context.phase]
  if(!p||context.phase==='catchup'||c<3||c%5!==3)return null
  const beat=Math.floor(c/5),venue=Number.isInteger(context.venue)?venues[context.venue]:null
  // Leave the original phase bank unchanged for unknown venue and the first
  // reusable greeting. Later beats alternate role, local venue and phase.
  if(venue&&beat>0){
   if(beat%3===1&&roles[i])return roles[i][(i+Math.floor(beat/3))%roles[i].length]
   if(beat%3===2)return venue[(i+Math.floor(beat/3))%venue.length]
  }
  return p[(i*7+beat)%p.length]
 }
 return Object.freeze({pick,pools,roles,venues})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=StationChatter
