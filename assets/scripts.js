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
