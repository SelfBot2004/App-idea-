'use strict'
// Original Nightshift scenes. Load after events.js, which provides show().
// Recording IDs are stable: lowercase scene key + dash + original line number.
// Each scene stands alone if a visitor joins mid-cycle. Longer threads also reward regular visits.
const extraNightScenes = [
 [0,'receipt','The receipt: an old grudge',[
  '0Dot, you said you had something to settle with Brass.','2Yes. Here is a receipt for six identical replacement door handles.','1I thought that was sorted.',
  '2You kicked them off. I paid for the replacements.','1I made the entrance worse each time, did I?','2You made it six times. That is the problem.',
  '0Brass, what did you think was happening?','1I thought she was buying better handles.','2I was buying the same handle.',
  '0What could you offer that would actually put it right?','1I can mend the door and pay for three now. Three next Friday.','2And knock?',
  '1And knock. I will write it on the receipt.','0That sounds like a start.','2I am keeping the receipt. Not the grudge. Hopefully.']],
 [0,'oldscore','The old score: a new rule',[
  '1Dot still says I cheated at the station game.','2You put your glove over my button.','1It was a big glove.','2It was my button.',
  '0What would a clean rematch look like?','1No gloves.','2And no moving the cabinet while I am winning.',
  '1I moved it because the leg was loose.','0We can repair it before the match.','2All right. Best of three. No audience.',
  '1No audience? Who will announce the winner?','2We can announce ourselves quietly.','0And if one of you loses?',
  '1We buy the other a tea.','2I will bring my own change, just in case.']],
 [0,'rematch','The old score: a draw',[
  '0How did the rematch go?','1Two games each.','2He was actually quite good without the glove.',
  '1Then the cabinet switched off.','2I was winning at the time.','0Did you make it into another argument?',
  '1No. We put an out-of-order sign on it.','2And went for the tea.','0Who paid?',
  '1Both of us. We got a pot.','2It was a very reasonably sized grudge, after all.']],
 [0,'baggage','A case full of trophies',[
  '5Sorry to interrupt. Is there a Dot at this table?','2Depends what is in that bag.','5Old trophies. It says they were never collected.',
  '2I thought the game deleted those.','0Open it if you want to.','2There is the cup from the first level.',
  '5And a certificate for standing in the correct place.','2That took me longer than it looks.','0Would you keep one?',
  '2The certificate. Nobody ever notices when I am where I should be.','5I can take the others back.',
  '2Leave the cup for the biscuits. We never have enough bowls.']],
 [0,'headlines','Station newspaper: front page',[
  '9The station newspaper needs a headline.','0What happened?','9A resident returned three library books on time.',
  '2At last. A scandal worth printing.','0Could we give the person a little mention without making it an embarrassment?',
  '9They asked for anonymity.','2Then “MYSTERY READER DOES IT AGAIN”.','0And underneath, what is actually useful?',
  '9The library is open until the last train.','2Excellent. A headline and a reason to turn up.',
  '9Would anybody write the crossword?','2Only if the first answer is ANON.']],
 [0,'correction','Station newspaper: a correction',[
  '2The paper says somebody saw me fall down the stairs.','9Did you?','2I sat down on the second step for a rest.',
  '0That is a different story.','9We can print a correction.','2On the front page, please.',
  '9It was a tiny item under lost gloves.','0Put the correction next to the original spot.','2Fine.',
  '9“Dot was not defeated by stairs. The stairs and Dot reached an understanding.”','0Just say she sat down.',
  '2I rather liked the understanding.']],
 [0,'letters','Station newspaper: letters desk',[
  '9Somebody sent a letter about the station being too quiet.','0Is that a complaint or a request?',
  '9They want a place where they can sit without anyone asking what they are playing.','1We have a chair by the door.',
  '0We could mention that in the paper.','1And set another chair beside it without making a fuss.',
  '9Would you like your name under the answer?','1Just say there is a chair.','0Good. Let the letter be about the person who asked.']],
 [0,'blackcabinet','When a game world goes dark',[
  '7There is a cabinet with a dark screen in the vault.','1Was somebody inside it?','7Not a real person, Brass. The game is unavailable.',
  '1But the little world looks empty.','0That can feel strange when you are used to visiting it.',
  '7I put a note on the door rather than pretending it is open.','1What does the note say?',
  '7“Unavailable for now. Try a different door.”','0It is better than sending someone through a broken link.',
  '1Can we do anything in the meantime?','7Have tea. Try Signal Rush. Leave the machine alone until Bolt can look.',
  '0And we will not tell people their progress is gone. We simply do not know.','1I like that. A dark window is not the end of the world.']],
 [0,'offlinebridge','The bridge without a traffic light',[
  '7The lamps on the old bridge have stopped changing.','1They are still glowing red.','7The game-world connection has stopped responding.',
  '0Then we give the bridge a rest.','1I am worried somebody will think I abandoned my post.',
  '7I can put a simple message by the cabinet: temporarily unavailable.','0No invented repair time, please.',
  '7Agreed. We know it is down; we do not know when it will return.','1Can I help elsewhere tonight?',
  '0You are very good at making tea, when you remember the water.','1That was one time.','7It was also this morning.']],
 [0,'afterhours','An unplanned interruption',[
  '0One thing you are looking forward to tomorrow.','1I am going to open the watch that has been ticking backwards.',
  '2I have been invited to teach at the tutorial.','5Excuse me, parcel for one of you.',
  '2Is it signed for?','5Not yet. It has three labels and a sandwich inside.',
  '0Put it on the table. We can sort it after the meeting.','5Right. Sorry to interrupt.','2Will the sandwich mind?',
  '5It has been very patient so far.','0We were talking about tomorrow, Dot.','2The tutorial. Oh, yes. I think I am looking forward to it.']],
 [0,'overtime','Closing shift: a final topic',[
  '0We are meant to be finishing at eleven.','1I have written six more topics.','2Put five back in the envelope.',
  '1But nobody has discussed the problem with the hinge.','0Tomorrow. One last thing tonight.',
  '1I have got better at leaving the door intact.','2We have noticed.','0What do you want to take into next week?',
  '1The habit of asking before I fix something.','2That would save us both a lot of paperwork.',
  '0Good. We can stop there.','1I have already packed the envelope.','2Look at him. He is learning to leave.']],
 [0,'sparekey','Flat 07: the spare key',[
  '0Somebody has left a visitor note for Flat 07.','2Please tell me it is not the person who borrows furniture.','1That was a misunderstanding.',
  '0It says “coming by for a brew, only if you are in.”','2That is a good note.',
  '1What if nobody is in?','0Then the visitor comes another time. A knock is an invitation, not a demand.',
  '2Can I bring biscuits?','1You can, but do not use my door-shaped cake tin.',
  '0Nobody is making a cake for every visit.','2What a bleak policy.']],
 [0,'windowseat','Flat 07: an unexpected visitor',[
  '2Pip came by the flat with a plant bigger than the hall.','6It was smaller when I left the garden.',
  '0Did it fit through the door?','2We turned the pot sideways. There is soil on my carpet.',
  '6I brought a brush. And a little plant that will actually fit on a windowsill.',
  '2The little one is perfect.','0It is nice to have something growing in the room.',
  '6You only need to give it a little water. Do not feed it tokens.',
  '2Will it judge my high scores?','6No. It is a plant. It has very reasonable expectations.']],
 [0,'apartmenttea','Flat 07: after a long day',[
  '1I brought a tea tray to Flat 07 last week.','0That was kind.','2The tray was a miniature bridge with cups on top.',
  '1Had spare timber.','0Did they like it?','2Yes. We sat for half an hour and did not discuss work once.',
  '1I wanted to bring the newspaper.','2They had already read it.',
  '0You can visit someone without bringing a task for them.','1What do I do with my hands?',
  '2Carry the tray back. We are not surrendering it to the flat.']],
 [0,'borrowed','The borrowed ladder',[
  '1Who took the ladder?','2I borrowed it for ten minutes on Monday.','1It is Thursday.',
  '2I cleaned it.','0Does Brass know where it is?','2Behind the cupboard with the biscuits.',
  '1I looked behind the other cupboard.','0What have we learned?','2Label the cupboard. Tell the person when I borrow things.',
  '1And I should ask before assuming the ladder has gone forever.','0That seems fair.','2Shall we fetch it before the tea?']],
 [0,'tinyvictory','A tiny victory',[
  '0Before tea: one good thing.','1I fixed the latch without replacing the entire door.',
  '2I let the tutorial player win without grumbling.','0That is two good things.','1Can we have two biscuits?',
  '2That depends whether the latch works on the biscuit tin.']],
 [0,'longnight','Villains Anonymous: a longer meeting',[
  '0Tonight I want to talk about what happens when a game no longer needs us.','1That is a big thing to start with.',
  '2I brought the tissues and two packets of crisps.','0Brass, you spend a lot of time at a bridge that people bypass.',
  '1I keep it clean. Someone might want the old route.','2But you could clean it and still do something else.',
  '1What if I do not know how to do anything else?','0You mend watches.',
  '1That is not the same thing as guarding a bridge.','2No. It is another thing, which is the entire point.',
  '1I like the sound the little gears make.','0Have you ever offered to show someone how to mend a watch?',
  '1I thought they would not have the patience.','2Somebody showed me how to fall down a lift shaft without hurting my pride.',
  '1You did make it look easy.','2It took sixteen months. You should know that. You bought the flowers for my understudy.',
  '0What if we had a little mending evening? No rankings, no time limit.',
  '1People could bring their broken things.','2And the things they want to practise, even if they are already working.',
  '0We could hold it at the café, if June agrees.','1Would we need a sign?',
  '2A small one. Not the size of the bridge.','0We will ask June tomorrow. For now, thank you.',
  '1I feel a bit lighter.','2That is because I took the spanner out of your pocket.',
  '1Oh. Keep it for the mending evening.']],
 [0,'emptychair','The unclaimed chair',[
  '2There is a spare chair beside me again.','0We keep it there in case someone turns up.',
  '1Shall we move it into the circle?','2Leave it a little way back. They can choose where they sit.',
  '0I like that.','1I have put a mint on the table. Not on the seat.','2Good. Nobody wants to sit on a mint.']],
 [0,'quietwin','A win nobody saw',[
  '1I fixed a watch yesterday. Nobody came to see it.','2It still tells the time, does it?','1Yes.',
  '0Then the work was worthwhile whether anybody watched or not.','1I will bring it next week.',
  '2Bring it because you like it, not because you owe us a demonstration.']],
 [0,'mending','A station mending evening',[
  '8I brought a box of old buttons. None of them are from anyone’s save file.','1I have a watch that runs a minute fast.',
  '0Can we set the table up so people can work without being watched?','8Yes. There is a lamp on each end.',
  '1I have three screwdrivers.','0Put them in the middle where everybody can reach.',
  '8One of the buttons is from the café radio.','1Does it work?',
  '8Not as a radio, but it makes an excellent button.','0That is the spirit. We are making things useful, not perfect.',
  '1I will start with the watch.','8And I will help if you ask me.',
  '0Tea break in a bit. Nobody needs to finish anything before the kettle boils.']],
 [1,'lastorders','Closing shift: last orders',[
  '4Last orders, Moss.','3A last question?',
  '4A last cup.','3Name the best time to wash a cup.',
  '4Before you leave it in the sink.','3The quiz has become personal.']],
 [1,'washup','Closing shift: washing up',[
  '4We have eleven cups and ten saucers.','3A mystery.','4Look under the newspaper.',
  '3There is a saucer and yesterday’s crossword.','4Put the saucer in the sink.',
  '3Can I finish the crossword before the lights go out?','4You can dry the saucer while thinking about three across.',
  '3That seems fair. “Thing you do before leaving.”','4Wash up.','3Six letters. Exactly.']],
 [1,'closingbell','Closing shift: the bell',[
  '4I have turned the sign around.','3Does that mean we cannot have another biscuit?',
  '4It means no more customers tonight.','3What about the person still by the window?',
  '4They are waiting for the train. I told them to take their time.',
  '3Then I can put the chairs up on this side.','4Thank you. Leave that one down.',
  '3The one by the window.','4Yes. We close a room, not the whole station.']],
 [1,'quietfloor','Closing shift: the last table',[
  '9Nell reporting for the floor.','4Leave the two mugs. Their owners are coming back.',
  '9They said that at half ten.','4They are helping at the vault.',
  '9All right. I will do the window first.','4There is a cup of tea under the counter for you.',
  '9With the good teabag?','4With the good teabag.',
  '9That earns you the corners behind the fridge.',
  '4You have been promising that since Tuesday.']],
 [1,'classifieds','Station newspaper: the small ads',[
  '9Wanted: a flowerpot with room for ambition.','4Pip wrote that.',
  '9For sale: one suitcase, previously used for Monday.','3That is a very specific suitcase.',
  '4It has a Monday-sized dent.','9Lost: one teaspoon. Responds to nothing.',
  '3I have seen that one.','4Put it back before you submit a reply.']],
 [1,'stoppress','Station newspaper: stop press',[
  '3Stop press! The café has a new biscuit.','4It is the same biscuit, broken in two.',
  '9I cannot print that.','3Half-price special?',
  '4It is two halves for the old price.','9So the headline is “Biscuit briefly becomes two.”',
  '4If you print that, you are paying for the ink.','3And the biscuit. We understand.']],
 [1,'crossword','The newspaper crossword',[
  '3Three down: “Something with four legs and no sense of direction.”','4A chair.',
  '3Too short.','4Brass’s table.',
  '3How many legs does it have?','4Four, and one is on backwards.',
  '9The answer is “lost cat”.','3I was not meant to be that specific.',
  '4Ask better questions next week.']],
 [1,'raincheck','The friend who could not come',[
  '3I made plans with someone and they had to cancel.','4Did they offer another day?',
  '3Next week. I had already put my coat on.','4You can still go for a little walk.',
  '3Would you keep the question sheet for them?','4Of course. Put your coat back on.',
  '3I could ask the ducks the questions.','4Do not give them the prize biscuits.']],
 [1,'outage','A game door unavailable',[
  '7A linked game door is unavailable at the vault.','4Did the file disappear?',
  '7I cannot tell. The receiving app did not open it.','3Can we send the players somewhere else?',
  '7They can pick another door or try Signal Rush.','4No point promising a repair we cannot make.',
  '3Can I offer a consolation question?','4Yes. The answer must not be “have you tried turning it off?”']],
 [1,'repairtea','The cabinet repair break',[
  '8The cabinet keeps making a little click.','4The coffee machine makes a little click.',
  '8Which one?','4The one that makes coffee.',
  '8I was going to play a recording and compare them.','4Have a cup first.',
  '8I can listen while I drink.','4That is why I put the seat near the counter.']],
 [1,'newregular','A new regular',[
  '4A new person sat at table three tonight.','3Did they join the quiz?',
  '4They asked whether they had to.','3Of course not.',
  '4I told them that. They stayed for their tea.',
  '3I left a question sheet there anyway.','4With the answers on the back?',
  '3Yes. A one-person quiz is still a quiz.']],
 [1,'visitflat','A visit to Flat 07',[
  '4Somebody from Flat 07 asked if I wanted a brew after closing.','3You make brews all night.',
  '4That is exactly why. Somebody else was making this one.',
  '3What did you talk about?','4The view from their window. It was lovely.',
  '3Did you tell them how to make the tea?','4No. I drank it. It was good.']],
 [1,'bakers','The borrowed cake tin',[
  '4Someone has returned my cake tin shaped like a bridge.','3That is Brass’s specialty.',
  '4It has a little note inside.','3“Sorry for the missing handrail.”',
  '4It was a cake.','3He takes the details very seriously.',
  '4Next time we are making scones. Nobody can put railings on those.']],
 [1,'pipers','A garden delivery',[
  '6I brought mint for the café.','4That is a lot of mint.',
  '6It grew around the fountain. It was very enthusiastic.',
  '3Can we use it as a quiz prize?','4Take a few sprigs first.',
  '6Please do. The garden needs a rest.',
  '3What if they get the answer wrong?','4They can have mint anyway. We have a lot.']],
 [1,'tiebreak','A very short tie-break',[
  '3Tie-break: what is the capital of the station?','4N.',
  '3What?','4It starts with a capital N.','3You win.',
  '4Make the next question less silly.']],
 [1,'cupdraw','A drawing on the cup',[
  '4Someone has drawn a train on this takeaway cup.','3It looks like a worm in a scarf.',
  '4It is their first attempt.','3Ah. Then it is a very promising worm in a scarf.',
  '4You can offer them another cup to practise on.',
  '3I will draw the platform. They can draw the train.','4Use a clean cup.']],
 [1,'goodnews','The good news board',[
  '4We have a little good-news board by the till.','3What have we got?',
  '4A repaired cabinet. A pressed flower. A finished delivery.',
  '3And somebody learned to knock.','4Brass asked us not to put his name.',
  '3Then “one door remains intact”.','4Perfect. People can add little things. It need not be dramatic.']],
 [1,'longtable','An unusually long café conversation',[
  '3I was looking at an old question sheet tonight.','4The one with the wrong answer to number four?',
  '3It was the answer I had wrong, not the question.','4You spent the whole evening arguing with the contestant.',
  '3She brought a book the next time. The book was right.','4Did you give her the point?',
  '3I gave her a whole extra round.','4That seems a lot.',
  '3I was trying to make a joke of it because I felt stupid.','4You could have said you were mistaken.',
  '3I know that now.','4Have you ever told her that?',
  '3She moved to another game world. I have not seen her since.',
  '4Then leave a note in the book on the shelf.','3It will probably never reach her.',
  '4Maybe not. But you can remember to do it differently next time.',
  '3That is why I rewrote question four tonight.','4Is it a better question?',
  '3It has a clear answer, and no trick in the wording.','4Good.',
  '3Would you test it?','4Go on.',
  '3Which of these things is worth more: the right answer, or a chance to learn something?',
  '4That is not a quiz question.','3No. It is for me.',
  '4Then both are worth having. But put the kettle on before the next round.']],
 [1,'warmseat','A seat saved for later',[
  '4I have kept the table by the window clear.','3For the artist?',
  '4For whoever needs to sit down.','3Do we need a reserved sign?',
  '4No. An empty table will do.','3There is an art to doing nothing, apparently.']],
 [1,'tinybreak','A short breather',[
  '3Have you eaten anything tonight?','4I make food all night.',
  '3That was not the question.','4Fair point. Put a little plate by the till.',
  '3What do you fancy?','4Something I did not have to think about.']]
]

// Fictional station newspaper episodes, not reports about the player's external games or achievements.
extraNightScenes.push(
 [0,'scandal','Station newspaper: the biscuit scandal',[
  '9The newspaper has received a photograph of the biscuit tin.','2Is it empty?',
  '9Nearly. Somebody claims it was a deliberate cover-up.','0What is the evidence?',
  '9There are crumbs on the lid.','2There are usually crumbs on a biscuit tin.',
  '0Before we call anything a scandal, let’s ask June what happened.','9She put a fresh packet under the counter.',
  '2So the biscuits are not missing.','9The paper may have gone to press.',
  '0Print a correction. Say what you know, not who you think did it.',
  '2And the next headline can be “BISCUITS FOUND”.','9That one I can prove.']],
 [1,'tournament','Station newspaper: the fictional cup',[
  '9The imaginary table-lights tournament has a report.','3Who won?',
  '9In our station story, the two-team practice match finished in a draw.',
  '4What made it worth writing about?','9The teams helped each other learn the sequence.',
  '3So no dramatic final twist?','9The last light did not flash.',
  '4And they stopped before somebody blamed the other team.',
  '3That is rather sporting.','9The headline is “TWO TEAMS SHARE TEA AFTER DRAW”.',
  '4I can get behind that.','3There is no trophy, then?',
  '9They shared a biscuit tin.','4The good one was empty.']],
 [0,'newarrivals','Visitors from an unavailable world',[
  '5Some of the arcade residents are waiting by the door tonight.','0What do they need?',
  '5Their usual game world is unavailable in tonight’s station story.',
  '1I know the feeling of being somewhere that no longer opens.',
  '0We can make room without pretending we know when their door will come back.',
  '5They are worried nobody will recognise them without their costumes.',
  '1Tell them I mend watches. I hardly ever talk about guarding a bridge these days.',
  '0Offer them a seat, a short tour and a tea.',
  '5Would they have to join the group?',
  '0No. Invite them if they want to listen, not because they are new.',
  '1I have put the chairs out.','5There is one spare by the door.',
  '0Good. Let it stay spare until someone chooses it.']]
)

// All new scene definitions are original and distinct. Existing show() registrations remain in their original order.
for (const [room,key,title,lines] of extraNightScenes) {
 if(Object.hasOwn(scripts,key))throw new Error('Dialogue scene ID already exists: '+key)
 show(room,key,title,lines)
}

// Stable cast identities, visit-dependent conversations. First two chats remain in citizens[] unchanged.
// Additional lines reveal habits, relationships and small continuing stories without fabricating player actions.
const residentDialogue=[
 // Kit: patient chair, dry organiser, practical follow-up, learning not to fix everything for everyone.
 [
  'I used to fill every silence in a meeting. Now I give it room. Sometimes the next sentence is the important one.',
  'Brass has started knocking. I have not made the mistake of clapping every single time.',
  'Dot keeps a chair by the door for somebody who might turn up. I think that is one of the nicest things about our club.',
  'I have a little notebook for jobs we agree to do. People’s private stories do not go in it.',
  'Some nights we talk about old scores. Some nights we talk about a kettle. Both can turn out to be useful.',
  'The station newspaper wanted a quote. I said there was tea. Somehow that became the headline.',
  'I am trying to finish the meetings on time. A good conversation does not have to use up the whole evening.',
  'I found a box of spare pencils. I am going to leave them by the table instead of keeping them in my bag.',
  'If you need a quieter conversation, there is no need to have the whole group listening. The café is nice this late.',
  'It turns out I enjoy putting the chairs away. That is the bit when you know everybody has gone home all right.',
  'June says I do not have to solve a problem before somebody can have a cup of tea. I am working on that.',
  'We are thinking of another mending evening. Nobody will be given a score. I rather like the idea.'
 ],
 // Brass: bridge keeper, proud repairs, learning gentleness, watch hobby, door-running joke.
 [
  'I have taken one glove off before knocking. It makes a remarkable difference to the door.',
  'There is an old watch in my pocket that runs one minute fast. It belonged to Dad. I never quite got it right.',
  'I put a little bench beside the bridge. A guard does not need to stand up every minute of the day.',
  'I was going to call a rematch over a lost point. Dot and I went for tea instead. It was much cheaper than a rematch.',
  'Somebody asked me to show them how a spring works. I found that I quite enjoyed explaining it.',
  'I polished the little brass handle on the station door. Do not worry, I did not take the door off.',
  'I thought being useful meant staying at the bridge all night. I am discovering there are useful things all over the station.',
  'There is a notice on my bridge about its bypass. I have stopped reading it as a personal insult.',
  'I made a tray that looks like a tiny bridge. It turns out you can put two whole mugs on it.',
  'I have organised my tools by the job they do, not by how impressive they look. It was a difficult afternoon.',
  'The mending evening sounds good. I will bring the small screwdrivers and leave the ceremonial hammer at home.',
  'When it is dark at the old bridge, I like to watch the station lights change. It is peaceful.'
 ],
 // Dot: former end boss, quick wit, performance pride, learning to mentor and accept others' success.
 [
  'My understudy finally asked about the dramatic scream. I showed her. She was very good at it.',
  'I have taken the diagram of our argument off the wall. I still maintain the diagram was excellent.',
  'Tomatoes on the windowsill are coming along. One of them looks like a very disappointed boss.',
  'I did not get my name in the credits for a tiny job last week. I was pleased with the job anyway.',
  'Brass offered to pay for those handles. I am going to let the receipt be a receipt instead of a historical document.',
  'I used to think losing the final fight meant I had failed at my job. These days I think about whether the player had a good time.',
  'Someone put a trophy in the cupboard with the cups. I think that is where I will keep mine from now on.',
  'I rehearsed the tutorial again without the cape. The players could actually see where my hands were going.',
  'I brought the spare mints. There is one in the packet for anybody who sits near the door.',
  'I was asked to write a newspaper headline. I wrote ten, then chose the boring one that was true.',
  'If I seem quiet, I am probably thinking of something funny and deciding whether it would be kind to say it.',
  'I do not mind being a beginner at something. Just do not put my tomatoes on a leaderboard.'
 ],
 // Moss: pub quiz setter, curious, mischievous, learns to value honest questions.
 [
  'Next quiz round is things one might find behind a café fridge. I have good reason to believe the answer is seven.',
  'I have rewritten a question that was a bit unfair. Turns out a trick question is not more impressive than a good one.',
  'June has confiscated my special tiebreaker. It was about the number of sugar packets I could fit in my hat.',
  'There is an empty sheet here if you want to make a question for yourself. Nobody will mark it.',
  'I met a person who knew every train station on the line. I asked about the one they liked, rather than testing them.',
  'The newspaper crossword has been over the counter for two days. Three across is still “something to do with cups”.',
  'I love a useless fact. I am learning not to deliver every useless fact at once.',
  'My best quiz rounds are the ones where people laugh together, rather than the ones where I catch everyone out.',
  'The midnight quiz prizes are mostly biscuits. The trophy is a saucer someone found under a newspaper.',
  'If you only want to listen, you can. A good evening does not need a perfect score.',
  'The closing-shift quiz is a new thing. The final question is always whether I have washed my cup.',
  'I have put the questions in a folder. June says that is a little more sensible than leaving them under the till.'
 ],
 // June: grounded, gentle practical café keeper, respects others’ privacy.
 [
  'I have moved the good mugs closer to the front. It surprised me how many people noticed.',
  'Somebody came by just for a quiet tea last night. They need not give me a reason to sit down.',
  'I made a little plate for the night cleaner. Doing a useful job does not mean you never need to eat.',
  'Moss tried to sell two halves of a biscuit as an exciting promotion. I sent him to wash up.',
  'I put the sign around at the end of the shift. We are a café, not a second job for people who came to relax.',
  'I got invited to a brew at another flat. For once I did not have to be the person who made it.',
  'Pip brought a mint plant. It has taken over the corner of the counter and acquired quite an attitude.',
  'I found the chipped cup behind the till again. First tea of the evening is going in that cup, as usual.',
  'Some people want a very good conversation. Some want a chair and a mug. I try to give them what they ask for.',
  'The newspaper has a tiny good-news board. I liked the letter someone left about being helped with a parcel.',
  'The last table by the window is empty if you need a little time to yourself.',
  'I am off the clock after the last orders. Tomorrow I will be back with breakfast and probably a bad pun from Moss.'
 ],
 // Vic: parcel runner with a whimsical bureaucracy, reliable, remembers fictional errands.
 [
  'The lost-property shelf has a crate marked “first attempt”. I think it belongs to a tutorial.',
  'I found a parcel with three labels. One said “careful”. One said “urgent”. The third said “biscuits”.',
  'It turns out you can make a delivery without rushing. The important thing is that it gets to the right person.',
  'I keep the undelivered notes in a small folder, not at the bottom of the bag with the sandwiches.',
  'There is an old envelope addressed to Flat 07. It has a drawing of a moon on the corner. I will wait for a proper address.',
  'Somebody asked me to deliver an invitation. It said “only if you are free”. I like that kind of invitation.',
  'I carry the quiet bits of the station home at the end of the shift. They are much lighter than the loud bits.',
  'A little thank-you note came back with the empty parcel bag. I am keeping that one.',
  'When a game door is unavailable, I leave its package on the shelf. I cannot deliver through a closed door.',
  'The newspaper wants a story about my route. I said the most exciting thing is when all the labels are right.',
  'I made myself a shorter route between the café and the garden. It leaves time to say hello.',
  'I have a few more stops, then tea. Do not feel obliged to carry anything just because you are walking past.'
 ],
 // Pip: botanical curiosity and comfort, original imaginary garden details.
 [
  'A little moon iris opened beside the fountain. It is a good evening for a slow walk through the garden.',
  'I have learnt to bring smaller plants when I visit somebody’s flat. Large pots are a terrible surprise in a hallway.',
  'The mint for June has gone rather wild. I intend to call it ambitious instead of out of control.',
  'A plant growing slowly is still growing. I like that about plants.',
  'I saved a pressed flower in my own notebook. It reminds me of the evening the station lights reflected in the fountain.',
  'Someone asked when the garden would be finished. I think gardens are at their best when they are never quite finished.',
  'Nell says the leaves are getting into the fountain. I have offered to help with the net.',
  'The glass poppies turn towards the lights even when nobody is walking past. That seems a nice way to behave.',
  'I practised repotting one little seedling before trying the whole shelf. It went considerably better than the last time.',
  'There are things growing in corners I used to ignore. I am learning to look at the quiet bits.',
  'I brought a small pot to a flat visit with an empty saucer underneath. Very little mud escaped this time.',
  'If you sit in the garden for a minute, you will hear the station without having to be in the middle of it.'
 ],
 // Switch: signal engineer; safe fictional outage transparency, admits uncertainty and finds shortcuts.
 [
  'I got the rattling overhead down to one little loose panel. A useful sound, once you know where it comes from.',
  'Somebody asked how long an unavailable cabinet would be out of use. I said I did not know, because I did not.',
  'An honest out-of-order note is better than a door that looks open and sends someone nowhere.',
  'I made myself a little diagram of the station routes. There is always a calmer way round if the main corridor is busy.',
  'The express train does not need to be the fastest thing in the world. It just needs to take people somewhere.',
  'Rook has a ticket for Yesterday. I have explained why that station is not on my diagrams.',
  'I have made it a rule to check one signal before changing another. I used to change three and get very confused.',
  'When the station is quieter, you can hear the wheels going over the joints. I find that reassuring.',
  'I have never been good at asking somebody to take a shift. I tried making one very specific request. It worked.',
  'Brass worries about the old bridge when its lights go quiet. I tell him what I actually know, not a made-up repair time.',
  'If you are riding the express just for the journey, you are doing it correctly. There is no compulsory destination.',
  'I am finishing a shift shortly. Next person gets the notes, not a mysterious blinking light and no explanation.'
 ],
 // Luma: sound engineer interested in original recordings and ordinary sound, no fake voice claims.
 [
  'A little room sound at the beginning of a recording can be lovely. It tells you where the person is.',
  'I like listening to people tell a story in their own voice. You do not need to sound like anybody else.',
  'The sound booth is ready for recordings people bring themselves. If a clip is missing, a caption is a perfectly good line.',
  'I found a little click in one of my own recordings. Rather than pretending it was intentional, I recorded that bit again.',
  'Nell said the broom against the tile sounded like a drum. I said it sounded exactly like a broom against a tile.',
  'There is a special sort of quiet around the café when the last cup has been put away.',
  'I keep the line names short so I can find the recording I actually need. The script tells you which one.',
  'Somebody asked me to make a celebrity sound like they were in the room. I suggested making up a new character together instead.',
  'A good original voice need not be loud. Close to the microphone, speak clearly and leave a little room at the end.',
  'The station newspaper offered to interview the radio. I have told them it is not a person.',
  'I enjoy hearing people rehearse a line twice, with a different feeling each time. The second one is not always better.',
  'The booth has gone quiet for the evening. There will be more stories next time.'
 ],
 // Nell: cleaner, matter-of-fact warmth, knows station corners and closing shift.
 [
  'The fountain has eleven tokens in it today. None of them have volunteered to come out by themselves.',
  'The café closes eventually. People are allowed to sit quietly, so I work round the chairs that are still occupied.',
  'I put a tiny note on the cupboard that says “the good broom”. The bad broom takes no offence.',
  'I found a glove under a bench by the bridge. Brass has four others, apparently.',
  'Pip has offered to help me with the leaves that end up in the fountain. That is what I call a sensible arrangement.',
  'It is quite nice when the last person leaves and the station looks ready for tomorrow.',
  'If you borrow the little bin by the flat, remember where it came from. I do not mind borrowing, only hunting.',
  'Usually when somebody says “the floor could do with a clean”, I have one very good question: have they got ten minutes?',
  'June makes a good cup of tea at the end of a shift. Nobody needs a reason for that tea.',
  'I was going to write a letter to the station paper about lost gloves. I decided to put them in lost property instead.',
  'The cleaning never needs to be a heroic operation. One room, one corner, and a rest when it is done.',
  'If the arcade is busy, leave the cups somewhere easy to find. I will get them on the next round.'
 ],
 // Bolt: repair tech, loves tactile buttons and testing, humble about faults.
 [
  'I have two springs and a very small screwdriver for the next cabinet repair. Everything is labelled, for once.',
  'The most worn button is usually the one somebody has a lot of fun pressing. I do not mind replacing those.',
  'I like to test a repair with one small run before I call it fixed. Guessing takes longer in the end.',
  'When a linked game will not open, it is not always the file itself. Sometimes the receiving app is simply unavailable.',
  'The cabinet door has a note on it until I know more. Nobody needs to waste their evening walking into a problem.',
  'I set the little bag of screws on the bench. A screw that rolls under a cabinet develops a life of its own.',
  'Moss has suggested a signal tournament. We will keep it fictional until we have an actual game that records a real result.',
  'I can help with the mending evening, but I am leaving the fancy tools in their box. A small screwdriver does most jobs.',
  'I tried changing the spring and the switch at the same time. I am going back to changing one thing at a time.',
  'Somebody said my cabinet sounded nice after the repair. I am glad the click is doing something useful.',
  'I made a little note of the parts I replaced. Next time I will know what is already new.',
  'You can play a game because you enjoy playing it. It need not be a repair test.'
 ],
 // Rook: ticket collector, fictional Gazette enthusiast, notices ordinary people rather than sensational claims.
 [
  'I have an extremely ordinary ticket to Central. It is special because the passenger thanked me for it.',
  'I am putting together a fictional edition of the station newspaper. Ordinary good news often makes the best story.',
  'Somebody wanted to call the empty biscuit tin a scandal. It was just an empty biscuit tin. We printed a correction.',
  'There is a ticket on my desk marked “return to the quiet room”. It does not have an expiry date, which seems fair.',
  'If a door is unavailable, I would rather write down that it is unavailable than try to tell someone what happened in the game.',
  'The fictional tournament report is about two imaginary teams. Real game results need real results, not my newspaper.',
  'I have a letter about the chairs by the club door. The answer is that there is a chair for anyone who wants one.',
  'Switch says Yesterday is not a real destination. I am saving the ticket anyway.',
  'The best bit of my shift is when the last train arrives and somebody has made it home.',
  'I am leaving a tiny crossword by the café counter. Moss has already corrected one of the clues.',
  'A visitor note for Flat 07 said “only if you are free”. I think that is a particularly thoughtful sort of invitation.',
  'I have put the newspaper in a folder. We can look back at the stories without having to keep inventing urgent headlines.'
 ]
]

// Rare relationship-aware greetings, selected only on visit-count landmarks.
// The underlying save contains visit/day/relationship history, never typed personal details.
const residentReturn=[
 'Good to have you back. The chairs are still here, whether or not you have something to say.',
 'You found the station again. I have been keeping the old bridge tidy.',
 'Look who got past the credits. There is a seat if you fancy it.',
 'A familiar face! I will not start firing quiz questions until you have had a chance to sit down.',
 'Good evening. No need to tell me where you have been. The kettle is on.',
 'Hello again. There is a little less in the parcel bag than there was last time.',
 'You have come back at a good time. There is always something small happening in the garden.',
 'Welcome back. The signals are doing their usual thing, which makes a change.',
 'Nice to see you. The booth is here when you feel like hearing a story.',
 'Hello again. I have kept the main walkway reasonably clear.',
 'Good timing. I have finished with the little screws for tonight.',
 'A return ticket! There is always another story in the station paper.'
]
const residentFamiliar=[
 'I know your face now. There is a chair by this table whenever you feel like stopping.',
 'You have become a familiar face on my rounds. I will try to remember not to block the doorway.',
 'You are one of the people I can have a quiet chat with. That is a compliment, in case you wondered.',
 'I have stopped assuming you want a quiz every time you say hello. Sometimes hello is enough.',
 'It is nice seeing the same faces in the café. Make yourself comfortable.',
 'You are a regular face on this route now. I find that rather reassuring.',
 'There are things that only show up after several visits to the garden. I am glad you are around to see them.',
 'It is nice having somebody who understands that a train ride can just be a train ride.',
 'I think we know each other well enough now to enjoy a little bit of silence.',
 'You are on the list of familiar faces. Not the cleaning rota, I promise.',
 'It is good to recognise somebody at the vault. We can talk about something besides repairs.',
 'There is a familiar face on my route. That is the sort of thing worth remembering.'
]
// Venue-aware one-line changes on sparse chat beats; no assertion of actual external game progress.
const residentVenueLines={
 0:{3:'The club table is ready. If you are just here for a quick hello, that is fine.'},
 1:{3:'I have left the bridge at the bridge. There is a seat at the table now.'},
 2:{3:'The spare chair is here. Nobody has to introduce themselves if they do not feel like it.'},
 3:{2:'There is a quiz sheet at the counter if you feel like a round. No pressure if you only came for a tea.'},
 4:{2:'Take a seat at the café if you are staying. There is no need to rush to the next room.'},
 5:{"-1":'I am on a delivery route. Give me a wave next time we cross paths.'},
 6:{1:'Look by the fountain. There is a little colour if you slow down for a moment.'},
 7:{7:'The express is a good place to watch the station go by. You do not always need to rush.'},
 8:{5:'The booth has original lines and captions. Missing recordings never stop a conversation.'},
 9:{1:'I am clearing a few leaves from the garden path. Feel free to walk round me.'},
 10:{4:'A linked cabinet needs its receiving app to open the door. The station cannot make an unavailable game run.'},
 11:{0:'If you fancy a different stop, the doors are all on the map.'}
}
function residentLine(i,n,context={}){
 if(!Number.isInteger(i)||i<0||i>=residentDialogue.length)return 'Hello. Welcome to the station.'
 const c=Math.max(0,Number.isFinite(n)?Math.floor(n):0),bank=residentDialogue[i]
 // First and second chats must preserve v0.2 scripted wording; life.js handles these before calling us.
 if(c===0||c===1)return (typeof citizens!=='undefined'&&citizens[i])?citizens[i][c+2]:bank[c]
 if(c>=5&&c%9===0&&Number(context.missedMinutes)>=1440)return residentReturn[i]
 if(c>=4&&c%8===4&&Number(context.metDays)>=3)return residentFamiliar[i]
 const verse=residentVenueLines[i]?.[context.venue]
 if(c>=6&&c%11===6&&verse)return verse
 const reusable=typeof StationChatter!=='undefined'?StationChatter.pick(i,c,context):null
 return reusable||bank[(c-2)%bank.length]
}
