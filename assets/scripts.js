// Each line starts with its cast index. Dialogue ids use scene name and zero-based line.
const cast=['Kit','Brass','Dot','Moss','June','Vic']
const scripts={
chairs:['0Who put the chairs in a straight line?','1Me. You said we were going to face our problems.','0Brass, those are windows.','1That’s my reflection, Kit.','2Leave him. That’s the most honest thing he’s said in weeks.','0Right. One thing each that you want to change before Friday.','1I’d like the lads to stop flinching when I come in.','2Have you tried the handle?','1What?','2On the door. You kick it off its hinges every Thursday.','1Oh. I thought you liked the entrance.','0Try knocking next week. We’ll clap.'],
credit:['2They cut my name out of the credits.','0How did you find out?','2My mum watched the whole thing. She rang to ask which tree I was.','1You were the last boss.','2Exactly. Even the trees get a line.','0What would you like us to do?','2Stay till the end next time. It’s a long walk back on my own.','1I’ll bring sandwiches.','2No egg. We’ve had this conversation.'],
breaks:['1I sat on the bridge for six hours yesterday. Nobody turned up.','0Did you take a break?','1What if somebody came while I was out?','2They’d see an empty bridge. Lucky them.','1It’s the only bit I’m in.','0Ah. You wanted someone to see you.','1I painted the whole underside gold. You can only see it when you fall.','2Come on then. I’ve got three lives spare.'],
tea:['3Two teas, please. One without the bag.','4So… hot water?','3It’s for a mate. He brings his own pond.','4That’ll be a first.','3He’s nervous. Don’t make a thing of it.','4Fine. Does the pond take sugar?'],
quiz:['4Tie-break. How many lights are on platform six?','3Seven.','4Eight.','3The one at the end’s gone.','4Since when?','3Since I realised I was going to lose by one point.'],
build:['0Show me the last bit you actually liked.','1Heard that before. I built a castle round one decent staircase.','2And it was a lovely staircase. What made it work?','0Keep that bit. Pick one thing beside it that feels wrong.'],
small:['2Take a picture of it now. Give yourself ten minutes to fix just that bit.','1Then compare the two. I kept rebuilding my stairs because I forgot what version one looked like.','0What would count as good enough for tonight?'],
rest:['1I once spent four hours fixing a shadow that was actually a mark on my glasses.','0Write down where to start tomorrow. Then give yourself the night off.','2We’ll keep your seat.'],
friend:['0Do you want to make up, or do you want to be heard first?','2I used to send six messages before they could answer one.','1Seven. You sent a diagram.','2It was a very clear diagram.'],
listen:['0Try asking for ten minutes where they just listen. Offer them the same afterwards.','1And if you get stuck, start with the bit that hurt. Leave the ancient history out of it.','2I’d leave the diagram out too.'],
repair:['2Start with the bit you wish you’d done differently.','1Mine was “I shouldn’t have thrown your bike into the canal.”','0Then give them space to answer. They might need a bit of time.'],
lonely:['0What’s harder at the minute, getting out or walking in alone?','1I waited outside here three Thursdays running.','2I remember. We thought you were security.','1Fourth week someone asked me to carry the milk in. That helped.'],
invite:['0Give one person a specific invitation. A brew on Saturday, half an hour.','2And if they can’t make it, you’re still allowed to go for the brew.','1I’ll be at the counter.'],
door:['1Arrive early. You only have to say hello to one person then.','2Or ask if they need a hand setting up. You can talk while you work.','0Would you help me put the chairs back after this?'],
open:['0You can leave the details here. What do you need from us right now?','1Sometimes I want a plan. Sometimes I want someone to sit with me while I sulk.','2He brings his own little sulking stool.'],
quiet:['0All right. We can sit here a minute.','1I’ll put the kettle on.','2No rush. You finish when you’re ready.'],
plan:['0Which bit can you actually change today?','2Write down one action small enough to do before the kettle boils.','1If it needs somebody else, asking them counts.']
}
const advice={
 build:['Something I’m making feels rubbish','Fix one detail','small','I’m exhausted','rest'],
 friend:['I’ve fallen out with someone','Be heard','listen','Make up','repair'],
 lonely:['I feel left out','Invite somebody','invite','Go alone','door'],
 open:['Something else','Just listen','quiet','Help me plan','plan']
}

// Original additional advice scenes. Existing scene and recording IDs above are stable.
Object.assign(scripts, {
 overload:[
 '0You have three things on your mind and only two hands. That is not a character flaw.',
 '1I used to carry all the bridge tools at once. A spanner fell into the river.',
 '2You can take two jobs out of your hands without giving up on them.',
 '0What do you need most: a smaller list, or a way to ask for help?'],
 shortlist:[
 '0Write down what actually needs doing before tomorrow. Not everything you could possibly do.',
 '2Circle one thing that would make the other things easier.',
 '1Put the remaining jobs somewhere you will find them later. You do not need to remember them all tonight.',
 '0Start with the circled one. Stop when it is done.'],
 shareload:[
 '1Ask one person for one specific thing: “Could you look at this part for ten minutes?”',
 '2That is easier to answer than “Can you fix my life?” I tried that one on June.',
 '0Tell them what you have already tried and when you need an answer.',
 '2They are allowed to say no. You are allowed to ask somebody else.'],
 stuck:[
 '0When did you last make a little bit of progress?',
 '2Before my last boss fight, I practised one dodge until I could do it without thinking.',
 '1I once learned a whole tune by playing the wrong notes more slowly.',
 '0Do you want to practise one piece, or try another way in?'],
 practice:[
 '2Make the smallest practice version you can finish in ten minutes.',
 '1One bolt. One paragraph. One lap. Not the whole bridge.',
 '0Repeat it twice, changing only one thing. Notice what got easier.',
 '2A mistake in practice is a note, not a verdict.'],
 tryroute:[
 '1Draw the route that is blocked. Then draw a silly second route beside it.',
 '0You may discover the problem was the approach, not the destination.',
 '2Ask someone to show you their first step, then have another go yourself.',
 '0Keep the bit of their method that helped. You need not copy the rest.'],
 boundaries:[
 '0Are you trying to say no, or trying to explain why you need something different?',
 '1My bridge used to have no closing time. I thought being dependable meant never going home.',
 '2There is a difference between helping someone and being permanently on call.',
 '0Pick the conversation you need. We can find some straightforward words.'],
 sayno:[
 '0Try “I can’t do that this time.” You do not owe a full defence.',
 '2If you want, offer something smaller that you can really manage.',
 '1I offer Tuesdays now. Not every Tuesday, just Tuesdays I have agreed to.',
 '0Let the sentence finish. You need not fill the silence.'],
 needroom:[
 '2“I need a bit of time to myself. Let’s talk tomorrow.” That is a complete request.',
 '1Give them a real time if you are happy to. Then keep that agreement.',
 '0A boundary is about what you will do, not making the other person obey.',
 '2You can care about someone and have a quiet evening.'],
 choice:[
 '0Are the options genuinely different, or are you deciding between two versions of the same thing?',
 '1I once spent an afternoon choosing between two nearly identical door handles.',
 '2One was called midnight brass. One was called brass midnight.',
 '0Do you need to compare the important bits, or make a reversible first move?'],
 comparison:[
 '0Name the two things that matter most. Write the options underneath.',
 '2Ignore the fancy box until you have compared those two things.',
 '1If both do the job, the cheaper or simpler one may be enough.',
 '0Decide what new information would actually change your mind.'],
 firstmove:[
 '2Can you test the choice without locking yourself in?',
 '1Borrow the tool. Try the short route. Make a tiny draft.',
 '0Set a date to decide again after the test, rather than checking every hour.',
 '2If it works, carry on. If it does not, you have learned something.'],
 feedback:[
 '0Was the feedback about something you made, or did it feel like a judgement about you?',
 '2Someone described my first dramatic entrance as “a bus getting stuck”.',
 '1In fairness, we had to reverse you out through the loading doors.',
 '0Would it help to find the useful bit, or get a second look before changing anything?'],
 usefulbit:[
 '2Ask for the exact moment that did not work. A useful note points somewhere.',
 '0Try one correction on a copy. Keep the original safe.',
 '1Compare them in the same light. I used to change three things and learn nothing.',
 '0You can decide whether the suggestion fits what you wanted to make.'],
 secondlook:[
 '1Show one other person what you were trying to do, without telling them the first opinion.',
 '2If they notice the same thing, it is worth investigating.',
 '0If they disagree, there may be a matter of taste rather than a broken part.',
 '2You need not redesign everything before you know which it is.'],
 tomorrow:[
 '0What is waiting for you tomorrow? Is it one thing, or the whole week arriving at once?',
 '1Before I sleep, I leave the next tool beside the thing I have to mend.',
 '2It is easier to start if you do not have to hunt for the beginning.',
 '0Make tomorrow a little more welcoming, or give tonight a proper ending?'],
 startready:[
 '1Put out what you need for the very first step.',
 '0Write where to begin in one sentence, not a giant to-do list.',
 '2Give yourself an easy opening that does not require a heroic mood.',
 '1Tomorrow you can thank tonight you.'],
 closeevening:[
 '2Save your work and pick a clear stopping point.',
 '0Write down anything unfinished so you can stop carrying it around in your head.',
 '1Do something ordinary afterwards. Wash a cup. Put the lights out.',
 '0If a new idea turns up, you can leave yourself a note.'],
 confidence:[
 '0Is it something you have never done, or something you already know that feels hard today?',
 '1When I moved from a wooden bridge to a steel one, I felt like a beginner again.',
 '2That did not erase everything you knew about bridges.',
 '0Want a low-pressure practice run, or a reminder of the skills you already have?'],
 rehearsal:[
 '2Practise the first thirty seconds. Not the whole speech, just the opening.',
 '1I say hello in the mirror before opening the meeting. The mirror never interrupts.',
 '0Then try it with someone you trust, or in a quieter setting.',
 '2A rehearsal is allowed to be awkward. That is the point.'],
 skillslist:[
 '0Name one thing you learned last year that seemed impossible at first.',
 '1Then tell us the step between not knowing and being able to do it.',
 '2You probably had somebody show you something, tried it badly, and carried on.',
 '0You can use the same approach again.'],
 pacing:[
 '0It is frustrating when the result takes longer than you expected.',
 '1A bridge can look finished from the road while the underneath still needs work.',
 '2You deserve to notice what actually moved today, even if the whole thing is not done.',
 '0Would a measurable checkpoint help, or do you want to make the next pass smaller?'],
 checkpoint:[
 '0Choose something you can check: a saved file that opens, one level that plays, one cleared drawer.',
 '2Write the starting point and what success looks like.',
 '1Then check your checkpoint before you start another job.',
 '0Finished small things make a much better map than guesses about percentages.'],
 smallerpass:[
 '1Pick one part. Give it a short amount of time.',
 '2If that part needs information you do not have, write down the missing piece and pick another part.',
 '0Keep a note of what you changed. Do not work over the only good copy.',
 '2Next time you will know what got better.'],
 embarrassment:[
 '0Did something go wrong, or are you replaying how you think everyone saw you?',
 '2My cape got stuck in the closing credits once. I was sure everybody would remember.',
 '1I mostly remember you asking if the credits could come back to free you.',
 '0Do you need to put something right, or just let the moment pass?'],
 makeamends:[
 '0Say what happened, without adding ten reasons why it was not your fault.',
 '1If you can put something right, make that a specific offer.',
 '2Then let the other person decide how they feel. You have done your bit.',
 '0One awkward moment does not cancel the decent things you have done.'],
 letpass:[
 '2People usually have their own awkward moments to think about.',
 '1Put your mind on the next ordinary thing: the way home, the next brew, a small job.',
 '0If it comes up again, remind yourself you are remembering it, not living it again.',
 '2You are still welcome at this table.'],
 celebration:[
 '0Before we move on to the next problem, what went well?',
 '1I have a little tradition. Whenever a repair works, I put my tools back in the right places.',
 '2You could let yourself enjoy it for longer than the loading screen.',
 '0Want to share it with somebody, or make yourself a little marker of the day?'],
 sharewin:[
 '2Tell someone what you managed, not just that you were busy.',
 '0If they helped, mention the bit they helped with.',
 '1A small good thing can be enough to give someone else a good day too.',
 '0You can be proud without making a competition out of it.'],
 savewin:[
 '1Keep a photo, a small copy, or a line in your notebook.',
 '2Include how it felt to finally get there. That is useful when the next bit feels difficult.',
 '0Give it a name you will recognise. Then let yourself enjoy having finished something.',
 '2We can always raise a cup to it.']
})
Object.assign(advice, {
 overload:['There is too much to do','Make the list smaller','shortlist','Ask for a hand','shareload'],
 stuck:['I’m trying to learn something','Practise one piece','practice','Try a different way','tryroute'],
 boundaries:['I need to say no','Find a way to say no','sayno','Ask for some space','needroom'],
 choice:['I can’t decide between things','Compare what matters','comparison','Make a reversible first move','firstmove'],
 feedback:['Someone criticised my work','Find the useful note','usefulbit','Get a second opinion','secondlook'],
 tomorrow:['I’m dreading starting tomorrow','Prepare the first step','startready','Finish the evening','closeevening'],
 confidence:['I’m nervous about having a go','Rehearse the beginning','rehearsal','Remember what I know','skillslist'],
 pacing:['Progress is taking ages','Make a checkpoint','checkpoint','Do a smaller pass','smallerpass'],
 embarrassment:['I keep thinking about an awkward moment','Put something right','makeamends','Let the moment pass','letpass'],
 celebration:['Something actually went well','Share the good news','sharewin','Save a reminder','savewin']
})

// Strict local matching only: no user input saved, transmitted or included in a dialogue ID.
// Retain the v0.2 ordering for its established topics, then add specific optional themes.
const adviceKeywords=[
 [/friend|argu|fight|\brow\b/i,'friend'],[/lonely|alone|left out/i,'lonely'],
 [/overwhelm|too many|too much|too busy|piled up/i,'overload'],
 [/critic|feedback|judg|review|second opinion/i,'feedback'],
 [/choose|decid|option|uncertain|which one/i,'choice'],
 [/say no|boundar|space|pressure|pushy/i,'boundaries'],
 [/embarrass|awkward|cringe|regret/i,'embarrassment'],
 [/tomorrow|sleep|morning|stop tonight|wind down/i,'tomorrow'],
 [/taking ages|slow progress|not finished|no progress|frustrat/i,'pacing'],
 [/learn|practice|practise|study|beginner|new skill/i,'stuck'],
 [/nervous|confidence|scared|shy|rehears/i,'confidence'],
 [/went well|succeed|success|proud|finished|good news/i,'celebration'],
 [/work|build|game|project|making/i,'build']
]
function adviceSceneFor(text){
 const input=typeof text==='string'?text:''
 for(const [pattern,key] of adviceKeywords)if(pattern.test(input))return key
 return 'open'
}
