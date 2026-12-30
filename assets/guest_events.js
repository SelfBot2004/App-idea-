'use strict'
// Original, fictional fan-written text conversations; no game imagery, audio, voices,
// extracted dialogue, or emulator outcomes. Registered only for the matching active local cabinet groups.
const guestGroups=Object.freeze(['mario','sonic','pokemon','pacman','zelda','streetfighter','donkeykong','kirby','gta','megaman','warioware'])
const guestPace=Object.freeze({short:5000,medium:7000,long:9000})
const guestScenes=Object.freeze([
 {id:'mario-waiting',groups:['mario'],title:'A bench between adventures',pace:'long',topic:'Rest and impatience',lines:[
 ['Mario','I thought I would look for a chair instead of another job.'],['Kit','That is quite an improvement for a visitor to our station.'],['Mario','The trouble is that a chair does not give you anything to collect.'],['Kit','Can you sit there without collecting anything?'],['Mario','I could count how many people walk past.'],['Kit','Or watch one person cross the concourse and see where they go.'],['Mario','There is somebody carrying a parcel with both hands.'],['Kit','They have almost reached their destination.'],['Mario','I want to offer to take it.'],['Kit','Ask first. Some people like to finish their own journey.'],['Mario','All right. I can just hold the door.'],['Kit','And when the door is closed again?'],['Mario','I suppose there is still a chair.'],['Kit','Exactly. The afternoon need not turn into a level.'],['Mario','I will try ten quiet minutes.'],['Kit','Start with one. Ten will look after itself.']],
 choices:[['Make time for a break',[['Mario','I can sit down before I am exhausted.'],['Kit','Choose something with a clear stopping point. A cup of tea will do.'],['Mario','And I need not complete the entire station first.'],['Kit','Correct. A rest is not a reward you have to earn.']]],['Keep helping without taking over',[['Mario','I can ask if the parcel runner wants a hand.'],['Kit','Then accept whatever answer they give you.'],['Mario','If they say no, I can still open the door.'],['Kit','A small favour can be enough.']]]]},
 {id:'mario-shortcut',groups:['mario'],title:'The obvious shortcut',pace:'medium',topic:'Planning and patience',lines:[
 ['Mario','I have drawn a shortcut across the station map.'],['Glint','That goes directly through the wall of the cinema.'],['Mario','It seemed very efficient on paper.'],['Glint','The people on the other side are watching a fictional newsreel.'],['Mario','I had better not interrupt that.'],['Glint','There is a perfectly good corridor round the outside.'],['Mario','It looks longer.'],['Glint','It is longer, but you can use the whole thing.'],['Mario','And I will pass the lounge.'],['Glint','You can collect your cup on the way.'],['Mario','Perhaps my shortcut was only faster if I forgot everyone else.'],['Glint','That is often the trouble with shortcuts.'],['Mario','Change the arrow on the map?'],['Glint','Yes, make the proper route the obvious one.']],
 choices:[['Take the reliable route',[['Mario','I will choose the corridor and leave the wall alone.'],['Glint','The map will show everyone where to go.'],['Mario','And the film stays quiet.']]],['Try a small improvement',[['Mario','The detour could use a sign at the corner.'],['Glint','We can add that without moving any doors.'],['Mario','One useful change rather than a grand shortcut.']]]]},
 {id:'mario-hat',groups:['mario'],title:'The spare hat hook',pace:'short',topic:'Belonging',lines:[
 ['Mario','Does every guest get a hook for their hat?'],['Mica','Only if they have a hat. There is a little shelf for everybody else.'],['Mario','I like putting mine somewhere I can see it.'],['Mica','Then that middle hook is yours while you are here.'],['Mario','What if another guest wants it?'],['Mica','You can make room. Nobody needs the same hook forever.'],['Mario','I have a habit of treating anything familiar as my space.'],['Mica','It can be familiar without belonging to you.'],['Mario','I will leave the next hook empty.'],['Mica','And I will bring an extra mug.'],['Mario','One for a neighbour I have not met yet.'],['Mica','That is the spirit of the lounge.']],
 choices:[]},
 {id:'sonic-minute',groups:['sonic'],title:'The slowest minute in the station',pace:'long',topic:'Overdoing it',lines:[
 ['Sonic','You said we were meeting at the junction. I have been round twice.'],['Glint','That was very quick. Nobody has arrived yet.'],['Sonic','I could go round a third time.'],['Glint','Or wait here so I do not have to keep checking where you are.'],['Sonic','Waiting and I have an awkward relationship.'],['Glint','Look at the arrivals board. Three neighbours are coming in a moment.'],['Sonic','I could meet all three halfway.'],['Glint','Then nobody would know which direction to face.'],['Sonic','Fine. I will attempt a stationary minute.'],['Glint','How is it going?'],['Sonic','The first ten seconds are showing promise.'],['Glint','What can you notice without moving?'],['Sonic','The café light. That little dent in the bench. Your terrible handwriting.'],['Glint','You found three things.'],['Sonic','And nobody had to race anybody.'],['Glint','That will do for tonight.']],
 choices:[['Find somewhere to slow down',[['Sonic','One stop with no sprinting sounds manageable.'],['Glint','You can choose a quiet corner rather than force yourself to sit forever.'],['Sonic','I will leave the stopwatch at the door.'],['Glint','And resume when you actually want to.']]],['Keep moving without rushing others',[['Sonic','I could take a lap while everyone keeps their own pace.'],['Glint','Tell them where you will meet them.'],['Sonic','Same bench, no surprise races.'],['Glint','A good plan.']]]]},
 {id:'sonic-lost',groups:['sonic'],title:'A map at chest height',pace:'medium',topic:'Asking for help',lines:[
 ['Sonic','This map is upside down.'],['Rook','It is upright from the entrance. You ran in from the other end.'],['Sonic','I can work that out.'],['Rook','Would you like directions?'],['Sonic','I know exactly where I am.'],['Rook','Which room are you going to?'],['Sonic','The one with the good snacks.'],['Rook','That narrows it down to two rooms.'],['Sonic','All right, the lounge.'],['Rook','Left at the projection window.'],['Sonic','That saved me a whole lap.'],['Rook','And it did not cost you any dignity.'],['Sonic','Only the dramatic entrance I had planned.'],['Rook','You can save that for a bigger room.']],
 choices:[['Ask one simple question',[['Sonic','Which way is the lounge? There. Easy.'],['Rook','A short question is often all you need.'],['Sonic','I can still get there under my own steam.']]],['Mark the route for later',[['Sonic','I will remember the cinema window.'],['Rook','Use one landmark rather than memorising every turn.'],['Sonic','That leaves room in my head for the snacks.']]]]},
 {id:'sonic-timer',groups:['sonic'],title:'The timer that was not a challenge',pace:'short',topic:'Comparison',lines:[
 ['Sonic','Why is there a timer beside the kettle?'],['June','So I know when the tea is ready.'],['Sonic','What is the best recorded time?'],['June','It is tea. It takes as long as it takes.'],['Sonic','I might be able to beat it.'],['June','You can make a cup with half the flavour if you like.'],['Sonic','That is not much of a victory.'],['June','Precisely.'],['Sonic','All right, I will let it finish.'],['June','Then we can drink it while it is hot.'],['Sonic','No leaderboard?'],['June','Only the coaster.']],
 choices:[]},
 {id:'pokemon-notebook',groups:['pokemon'],title:'The empty observation page',pace:'long',topic:'Learning something new',lines:[
 ['Pikachu','[Tilts its head at Pip’s notebook.]'],['Pip','This page is for things we have not worked out yet.'],['Pikachu','[Taps the blank space with a paw.]'],['Pip','We do not have to fill the whole page tonight.'],['Kit','Sometimes a new place is easier if you learn one thing at a time.'],['Pip','The garden has one flower that opens after dark.'],['Pikachu','[Looks towards the window.]'],['Pip','We can watch without disturbing it.'],['Kit','And it is fine if you do not remember its name.'],['Pip','I will write down what we see, not what I expected.'],['Pikachu','[Settles beside the notebook.]'],['Kit','A good beginning does not need to be impressive.'],['Pip','Tomorrow there might be a second page.'],['Pikachu','[Gives a small approving nod.]'],['Kit','Tonight we can stop at one observation.'],['Pip','Then the rest of the garden will still be here tomorrow.']],
 choices:[['Learn one thing first',[['Pip','Choose a single thing you are curious about.'],['Pikachu','[Points at the garden.]'],['Kit','It is fine to leave the rest for another day.'],['Pip','Curiosity is enough to begin.']]],['Ask for a little company',[['Kit','You can ask someone to come along for the first part.'],['Pikachu','[Moves closer to the notebook.]'],['Pip','We will watch together rather than rush.'],['Kit','You need not do everything alone.']]]]},
 {id:'pokemon-safe',groups:['pokemon'],title:'The comfortable corner',pace:'medium',topic:'Making room for others',lines:[
 ['Pikachu','[Paces beside the crowded café table.]'],['Mica','Would that corner be a bit quieter?'],['Pikachu','[Looks at the empty chair.]'],['Mica','You can sit there without being part of the whole conversation.'],['Pip','I can bring the little observation notebook.'],['Mica','Only if it is wanted.'],['Pikachu','[Nods and settles.]'],['Pip','We have a picture of the station flower.'],['Pikachu','[Peers closely at the picture.]'],['Mica','Good. A tiny visit is still a visit.'],['Pip','I thought we needed a grand introduction.'],['Mica','Nobody needs to make a speech to belong.'],['Pikachu','[Closes its eyes for a moment.]'],['Mica','We will leave the chair here next time.']],
 choices:[['Offer a quiet seat',[['Mica','Make room without demanding a conversation.'],['Pikachu','[Rests its paws on the cushion.]'],['Pip','I can sit nearby and do my own thing.']]],['Leave an easy way out',[['Mica','The door is just there if anyone wants to go.'],['Pikachu','[Glances towards the door, then relaxes.]'],['Pip','Nobody has to explain why they take a break.']]]]},
 {id:'pokemon-garden',groups:['pokemon'],title:'The flower that does not need a name',pace:'short',topic:'Curiosity',lines:[
 ['Pikachu','[Watches something glow beside the garden fountain.]'],['Pip','It is one of our fictional station flowers.'],['Pikachu','[Looks from the flower to the notebook.]'],['Pip','No, it is not a new Pokémon species.'],['Kit','We can enjoy noticing something without turning it into a discovery report.'],['Pip','That is difficult when I have brought so much paper.'],['Pikachu','[Pushes the notebook gently shut.]'],['Pip','All right. Five minutes just watching.'],['Kit','I will leave the lantern dim.'],['Pikachu','[Settles under the bench.]'],['Pip','It is still a lovely flower.'],['Kit','Even without a label.']],
 choices:[]},
 {id:'pacman-snack',groups:['pacman'],title:'The snack route',pace:'long',topic:'Competing with yourself',lines:[
 ['Pac-Man','The lounge has a very interesting route between the snack tables.'],['Mica','That is the walking space. Please do not treat it as a maze.'],['Pac-Man','The snack bowls are arranged rather temptingly.'],['Mica','They belong to everybody.'],['Pac-Man','I could finish the route in one go.'],['Mica','Or have a snack and sit with the group.'],['Pac-Man','What is the point of a route you do not finish?'],['Mica','The point is to get where you want to go.'],['Pac-Man','I have a habit of wanting every last thing on the way.'],['Kit','What happens if you leave a few things for later?'],['Pac-Man','There will still be something to look forward to.'],['Mica','And something for the next neighbour.'],['Pac-Man','I like that better than an empty table.'],['Kit','A good ending can include things left undone.'],['Pac-Man','Then tonight I will choose one bowl.'],['Mica','And a chair.']],
 choices:[['Make an achievable finish',[['Pac-Man','One bowl, one cup, then the lounge chair.'],['Kit','Pick a stopping point before you start.'],['Pac-Man','No need to sweep every corner.'],['Mica','There is another evening tomorrow.']]],['Leave something for others',[['Pac-Man','The next visitor might like the same snack.'],['Mica','Put the bowl back where they can reach it.'],['Pac-Man','I can take my share, not the whole table.'],['Kit','That is a nice way to be part of a room.']]]]},
 {id:'pacman-turn',groups:['pacman'],title:'Three turns too many',pace:'medium',topic:'Getting unstuck',lines:[
 ['Pac-Man','I have passed that little clock four times.'],['Rook','You are in the corridor round the projection room.'],['Pac-Man','I keep expecting the exit to come round.'],['Rook','This corridor is not a game maze.'],['Pac-Man','A loop is difficult to resist.'],['Rook','Let us stop at the clock.'],['Pac-Man','There is a door to the lounge opposite it.'],['Rook','Yes. The sign has been there the whole time.'],['Pac-Man','I was looking for a turn, not a sign.'],['Rook','Sometimes it helps to stop looking for the thing you expected.'],['Pac-Man','Then I can take the direct route.'],['Rook','Exactly. You can come back to the clock tomorrow.'],['Pac-Man','I am going to have one quiet drink.'],['Rook','A very good destination.']],
 choices:[['Stop and look again',[['Pac-Man','I will pause before another lap.'],['Rook','Look at where you are, not where you thought you were going.'],['Pac-Man','There is a sign I had missed.']]],['Ask a neighbour',[['Pac-Man','Can you show me the right door?'],['Rook','It is just across the hall.'],['Pac-Man','That is easier than four more turns.']]]]},
 {id:'pacman-empty',groups:['pacman'],title:'A bowl with nothing left',pace:'short',topic:'Sharing',lines:[
 ['Pac-Man','The snack bowl is empty.'],['Mica','It has done its job.'],['Pac-Man','Should we replace it immediately?'],['Mica','We have a pot of tea and good company.'],['Pac-Man','I cannot collect good company.'],['Mica','You can enjoy it.'],['Pac-Man','What if the next visitor wants a snack?'],['Mica','We can tell them there are biscuits in the cupboard.'],['Pac-Man','Then the empty bowl does not mean the night is over.'],['Mica','Exactly.'],['Pac-Man','I can wash it while you refill the kettle.'],['Mica','That would be lovely.']],
 choices:[]},
 {id:'zelda-compass',groups:['zelda'],title:'A compass for a familiar corridor',pace:'long',topic:'Courage and uncertainty',lines:[
 ['Link','[Places a compass beside the station map.]'],['Glint','You have already found the junction.'],['Link','[Points at a corridor marked Unknown.]'],['Glint','That door is not available to enter. We have not invented what lies behind it.'],['Link','[Examines the other marked routes.]'],['Kit','Being brave does not mean you must go through every door.'],['Glint','You could take the familiar route to the garden tonight.'],['Link','[Hesitates, then taps the garden name.]'],['Kit','And if you want more information later, ask.'],['Glint','We can make a note that the route needs checking.'],['Link','[Writes a little mark beside the unknown corridor.]'],['Kit','That is a perfectly reasonable decision.'],['Glint','You have not failed an adventure by leaving an unknown door shut.'],['Link','[Puts the compass away.]'],['Kit','Courage can look like choosing a safe way home.'],['Glint','The garden is just round the corner.']],
 choices:[['Take one known step',[['Link','[Points at the garden route.]'],['Glint','Go to the place you already know.'],['Kit','You can decide what comes after once you are there.'],['Link','[Nods.]']]],['Ask before exploring',[['Link','[Points at the missing route information.]'],['Glint','We can explain what is known and what remains uncertain.'],['Kit','A question can be the start of an adventure.'],['Link','[Marks the map instead of opening the door.]']]]]},
 {id:'zelda-hush',groups:['zelda'],title:'The conversation without a speech',pace:'medium',topic:'Listening',lines:[
 ['Link','[Takes a quiet seat at the support group.]'],['Kit','You do not need to introduce yourself.'],['Dot','Good. I had a whole speech ready once and forgot it.'],['Link','[Places a small drawing of the station bridge on the table.]'],['Kit','Is that what you wanted to talk about?'],['Link','[Nods.]'],['Brass','The bridge is a complicated topic.'],['Dot','Try telling the short version.'],['Brass','It mattered to me. The station changed. I am learning what to do next.'],['Link','[Listens.]'],['Kit','Thank you. We can leave it there if you like.'],['Brass','That was easier than I thought.'],['Link','[Slides the drawing towards Brass.]'],['Brass','I will put that beside the noticeboard.']],
 choices:[['Listen without fixing it',[['Link','[Sits beside the table.]'],['Kit','You can hear someone without solving their entire problem.'],['Brass','That is quite a relief.']]],['Use a small gesture',[['Link','[Offers the drawing.]'],['Dot','Something small can say quite a lot.'],['Kit','And nobody needs to make a speech.']]]]},
 {id:'zelda-pocket',groups:['zelda'],title:'The very full pocket',pace:'short',topic:'Letting go',lines:[
 ['Link','[Places several small keepsakes on the lounge table.]'],['Mica','That looks like a lot to carry.'],['Link','[Points at each item in turn.]'],['Mica','You can remember where things came from without carrying them everywhere.'],['Vic','I have a little lost property tray.'],['Link','[Chooses one keepsake and returns the others to the pile.]'],['Vic','Would you like somewhere safe for the rest?'],['Link','[Nods.]'],['Mica','Leave a note saying what belongs to you.'],['Vic','We can keep them together.'],['Link','[Pockets the chosen keepsake.]'],['Mica','Much easier to sit down now.']],
 choices:[]},
 {id:'streetfighter-round',groups:['streetfighter'],title:'There is no second round tonight',pace:'long',topic:'Handling frustration',lines:[
 ['Ryu','I have been thinking about a mistake instead of resting.'],['Kit','Was it a mistake you can change now?'],['Ryu','No. I can understand it better, but I cannot do it again tonight.'],['Kit','Then how will you know when you are finished thinking?'],['Ryu','I usually want one more attempt.'],['Dot','That is how I end up closing the club three hours late.'],['Ryu','I respect the value of practice.'],['Dot','And practice needs a beginning and an end.'],['Kit','Could you describe one lesson, then stop?'],['Ryu','I was concentrating on my own timing instead of the other person.'],['Kit','There is a useful thing to remember.'],['Ryu','Tomorrow I can practise listening as well as reacting.'],['Dot','You can do some of that here without a match.'],['Ryu','I will sit through the rest of the meeting.'],['Kit','No need to prove anything.'],['Ryu','Then I can leave the competition outside the door.']],
 choices:[['Write down one useful lesson',[['Ryu','One short note is enough to guide tomorrow.'],['Kit','Do not turn the whole evening into a review.'],['Ryu','I can close the notebook now.'],['Dot','And pick it up when you are rested.']]],['Take a break from comparison',[['Ryu','I will judge tonight by whether I can put it down.'],['Kit','Not by how someone else performed.'],['Dot','We can talk about something unrelated for a while.'],['Ryu','That might be good practice in itself.']]]]},
 {id:'streetfighter-form',groups:['streetfighter'],title:'The empty practice floor',pace:'medium',topic:'Keeping a routine',lines:[
 ['Ryu','The lounge has plenty of floor space in the morning.'],['Mica','It is also where people walk to get their tea.'],['Ryu','I would not want to get in their way.'],['Mica','You could practise somewhere with room and permission.'],['Ryu','A regular place would help me keep a routine.'],['Mica','So would a regular stopping time.'],['Ryu','You make that sound like part of the practice.'],['Mica','It is. The people who clean the room need time too.'],['Ryu','I could leave it as I found it.'],['Mica','That would make you a very welcome guest.'],['Ryu','I do not need an audience.'],['Mica','Good. The lounge is not an arena.'],['Ryu','I will be back for a cup after my quiet practice.'],['Mica','The kettle will be on.']],
 choices:[['Create one realistic habit',[['Ryu','I will choose a manageable time.'],['Mica','Leave room for missed days and other people.'],['Ryu','Consistency does not need to be strictness.']]],['Agree on the space first',[['Ryu','I should ask where practice is welcome.'],['Mica','And clear up when you are done.'],['Ryu','A small courtesy can become a habit.']]]]},
 {id:'streetfighter-tea',groups:['streetfighter'],title:'A very ordinary cup of tea',pace:'short',topic:'Identity beyond competition',lines:[
 ['Ryu','I am used to meeting people because they want a match.'],['June','I want to know whether you take milk.'],['Ryu','That is a much simpler question.'],['June','It is a good way to start a conversation.'],['Ryu','I can take my tea here without explaining myself?'],['June','Certainly.'],['Ryu','Then I take it plain.'],['June','One plain tea coming up.'],['Ryu','This is unusual.'],['June','It is ordinary. You can get used to ordinary.'],['Ryu','I think I would like that.'],['June','There is a chair next to the window.']],
 choices:[]},
 {id:'donkeykong-box',groups:['donkeykong'],title:'The box that could wait',pace:'long',topic:'Asking and teamwork',lines:[
 ['Donkey Kong','[Lifts an imaginary prop crate, then sets it down.]'],['Tess','That is the box I have been trying to organise.'],['Donkey Kong','[Offers to lift it again.]'],['Tess','Thank you, but I need to sort the little pieces first.'],['Vic','I can help move the labels.'],['Donkey Kong','[Looks at the long row of labels.]'],['Tess','You do not have to do the whole job.'],['Vic','Just put the empty box beside the bench.'],['Donkey Kong','[Moves the empty box to the indicated space.]'],['Tess','Perfect. Now we can all work without getting in each other’s way.'],['Donkey Kong','[Points at another full crate.]'],['Vic','That one can wait until tomorrow.'],['Tess','A good helper is not the person who does everything.'],['Donkey Kong','[Takes a seat.]'],['Vic','We have made progress because we each did one useful thing.'],['Tess','Time for the lounge, then.']],
 choices:[['Ask what would help',[['Donkey Kong','[Points at the box and waits.]'],['Tess','Ask which part needs help first.'],['Vic','The empty box is all we need moving.'],['Donkey Kong','[Nods and lifts only that box.]']]],['Leave some work for tomorrow',[['Tess','We can label the unfinished tray.'],['Donkey Kong','[Sets the crate down.]'],['Vic','The next shift will know what remains.'],['Tess','Finishing everything tonight is not required.']]]]},
 {id:'donkeykong-shelf',groups:['donkeykong'],title:'A very small ornament',pace:'medium',topic:'Gentleness',lines:[
 ['Donkey Kong','[Points at the tiny model door on the workshop shelf.]'],['Tess','That is the delicate one. You can look closely.'],['Donkey Kong','[Leans down to examine the little sign.]'],['Tess','It is made of paper. No heavy tools needed.'],['Donkey Kong','[Gestures towards the blank second sign.]'],['Tess','Would you like to make one?'],['Donkey Kong','[Carefully holds a broad pencil.]'],['Tess','The letters can be large. No need for perfect lines.'],['Donkey Kong','[Draws a little arrow.]'],['Tess','That is actually very clear.'],['Vic','The arrow is easier to read than the tiny one I made.'],['Donkey Kong','[Smiles and puts the pencil down.]'],['Tess','Big hands can make small useful things.'],['Vic','I will put it beside the station map.']],
 choices:[['Try a smaller task',[['Donkey Kong','[Chooses a pencil instead of the heavy props.]'],['Tess','Start with the part you can do comfortably.'],['Vic','That arrow really does help.']]],['Allow an imperfect first try',[['Tess','Leave the first drawing on the shelf.'],['Donkey Kong','[Looks it over, then nods.]'],['Vic','It can be useful without being perfect.']]]]},
 {id:'donkeykong-corner',groups:['donkeykong'],title:'Room at the end of the table',pace:'short',topic:'Making everyone comfortable',lines:[
 ['Donkey Kong','[Looks at the small café chairs.]'],['Mica','There is a bench at the end of the table.'],['Donkey Kong','[Tests the bench gently.]'],['Mica','Plenty of room.'],['Kit','You can sit with us without trying to fit into the little chair.'],['Donkey Kong','[Looks relieved.]'],['Mica','Everybody deserves somewhere comfortable.'],['Kit','We should keep the end of the table clear.'],['Donkey Kong','[Moves a spare empty cup to the tray.]'],['Mica','Thank you.'],['Kit','Now there is room for the next neighbour too.'],['Donkey Kong','[Settles on the bench.]']],
 choices:[]},
 {id:'kirby-table',groups:['kirby'],title:'The longest picnic',pace:'long',topic:'Enjoying small things',lines:[
 ['Kirby','[Looks delighted at the picnic table.]'],['June','We are having a little station picnic, not a contest.'],['Kirby','[Points at the plate of cakes.]'],['June','One cake each to start.'],['Pip','I have brought some drawings from the garden.'],['Kirby','[Looks closely at a picture of a flower.]'],['Pip','It is not edible. It is a drawing.'],['Kirby','[Puts the drawing carefully back.]'],['June','You can have cake and enjoy the picture.'],['Pip','Sometimes we rush through something because we want the next thing.'],['Kirby','[Takes a seat beside the picture.]'],['June','We have nowhere else to be for a little while.'],['Pip','The light is changing in the window.'],['Kirby','[Watches the window.]'],['June','A picnic can have a very slow ending.'],['Kirby','[Smiles at the empty plate.]']],
 choices:[['Enjoy one thing at a time',[['June','Have a little pause before the next thing.'],['Kirby','[Watches the garden drawing.]'],['Pip','The small things are easier to see when you are not rushing.'],['June','No need to fill every minute.']]],['Save a treat for later',[['Kirby','[Points at the last cake and the empty chair.]'],['June','We can set it aside for the next visitor.'],['Pip','Or enjoy it tomorrow.'],['Kirby','[Nods happily.]']]]]},
 {id:'kirby-cloud',groups:['kirby'],title:'A cloud-shaped drawing',pace:'medium',topic:'Making things for fun',lines:[
 ['Kirby','[Examines a sheet of blank paper.]'],['Tess','You can draw anything you like.'],['Kirby','[Makes a round cloud shape.]'],['Tess','That is very cheerful.'],['Kirby','[Adds two smaller shapes.]'],['Tess','Would you like to turn it into a sign?'],['Kirby','[Shakes its head and looks at the drawing.]'],['Tess','Fair enough. Not everything has to become a project.'],['Pip','It can go in the lounge as it is.'],['Kirby','[Tilts its head.]'],['Tess','Or you can keep it for yourself.'],['Kirby','[Hands the paper to Pip.]'],['Pip','Thank you. I will put it where you can see it.'],['Tess','A nice afternoon without a task list.']],
 choices:[['Make something just for fun',[['Tess','Do not decide what it has to become before starting.'],['Kirby','[Adds one little shape.]'],['Pip','The result can be a tiny drawing.']]],['Keep a small reminder',[['Kirby','[Looks at the finished picture.]'],['Pip','We can save it if you want.'],['Tess','That is enough of a reason to have made it.']]]]},
 {id:'kirby-window',groups:['kirby'],title:'A star outside the window',pace:'short',topic:'Comfort',lines:[
 ['Kirby','[Points at a star through the lounge window.]'],['Mica','It is a lovely clear night in our imaginary station.'],['Kirby','[Moves closer to the window.]'],['Mica','And the seat is warm.'],['Pip','We can leave the light down a little.'],['Kirby','[Sits quietly.]'],['Mica','No need to talk if you are comfortable.'],['Pip','I could bring a blanket.'],['Kirby','[Nods.]'],['Mica','There is one folded behind the chair.'],['Pip','Here you are.'],['Kirby','[Settles down beside the window.]']],
 choices:[]},
 {id:'cross-speed',groups:['mario','sonic'],title:'Two different ways to get there',pace:'long',topic:'Different working styles',lines:[
 ['Mario','I have been checking the station map before leaving.'],['Sonic','I have already been to the lounge and back.'],['Mario','Did you find the spare hat hook?'],['Sonic','No, I was not looking for it.'],['Mario','Then we were not quite doing the same job.'],['Sonic','I suppose not.'],['Glint','One of you was finding the route and the other was exploring it.'],['Mario','I like getting the layout right first.'],['Sonic','I like finding out what is there by going.'],['Glint','Both make sense until you expect the other person to work the same way.'],['Mario','Tell me which door has the good sign.'],['Sonic','The one beside the projection room. You could draw a new arrow.'],['Mario','Then we will both have useful information.'],['Sonic','And neither of us needed to race.'],['Glint','That is a rather efficient meeting.'],['Mario','Let us meet at the lounge instead of changing the plan again.']],
 choices:[['Agree a common destination',[['Mario','We choose a place to meet and a time.'],['Sonic','Then each takes their own route.'],['Glint','No surprise changes without saying so.'],['Mario','The lounge it is.']]],['Share each other’s strengths',[['Sonic','I can find the signs quickly.'],['Mario','I can draw the route in a way we can read later.'],['Glint','That is teamwork without a competition.'],['Sonic','All right. Leave the stopwatch out of it.']]]]},
 {id:'cross-silence',groups:['pokemon','zelda'],title:'The silent table',pace:'medium',topic:'Quiet company',lines:[
 ['Link','[Places a folded station map on the table.]'],['Pikachu','[Peeks over its edge.]'],['Kit','Neither of you needs to make a formal introduction.'],['Link','[Points at the garden.]'],['Pikachu','[Looks towards the garden door.]'],['Kit','Would you both like to go there later?'],['Link','[Nods.]'],['Pikachu','[Settles next to the map.]'],['Kit','We can sit here until the crowd thins.'],['Pip','I drew the flower we saw yesterday in our station story.'],['Link','[Examines the drawing.]'],['Pikachu','[Touches the corner gently.]'],['Pip','A nice quiet meeting.'],['Kit','There is no need to put more into it.']],
 choices:[['Spend time without talking',[['Kit','Sit together without turning silence into a problem.'],['Link','[Keeps a seat clear.]'],['Pikachu','[Rests beside the drawing.]']]],['Suggest a low-pressure outing',[['Pip','We could visit the garden for a few minutes.'],['Link','[Marks the nearby route.]'],['Pikachu','[Nods.]']]]]},
 {id:'cross-bowls',groups:['pacman','kirby'],title:'The two snack bowls',pace:'medium',topic:'Sharing and self-control',lines:[
 ['Pac-Man','This is a very promising table.'],['Kirby','[Looks at the two bowls.]'],['Mica','There are two bowls and twelve visitors expected.'],['Pac-Man','Ah. A different kind of challenge.'],['Kirby','[Watches Mica put out small plates.]'],['Mica','You can both have a share.'],['Pac-Man','What if I want another?'],['Mica','Ask when everybody has had some.'],['Kirby','[Slides a plate towards an empty chair.]'],['Pac-Man','That is a good idea. We can leave room for someone else.'],['Mica','Everybody gets a turn.'],['Kirby','[Takes a little snack.]'],['Pac-Man','The table does look better with people sitting round it.'],['Mica','That is what the snacks are for.']],
 choices:[['Share first, then check again',[['Pac-Man','Everyone gets a plate before we ask for more.'],['Kirby','[Nods.]'],['Mica','That makes it fair without a complicated rule.']]],['Enjoy the meeting, not the bowl',[['Pac-Man','I will sit down before looking for the next snack.'],['Kirby','[Moves towards the empty chair.]'],['Mica','There is room for both of you.']]]]},
 {id:'cross-practice',groups:['streetfighter','donkeykong'],title:'Strong enough to be gentle',pace:'long',topic:'Patience and strength',lines:[
 ['Ryu','I have come to look at the paper model of the station.'],['Donkey Kong','[Offers a little model sign.]'],['Tess','Hold it by the edge, please. The paper is delicate.'],['Ryu','Thank you. A small movement is enough.'],['Donkey Kong','[Carefully turns the sign towards him.]'],['Tess','See the arrow? It is very clear from this side.'],['Ryu','The practice is in knowing how much effort to use.'],['Donkey Kong','[Looks at the heavy prop box, then the paper sign.]'],['Tess','That box can wait. We are only looking at the sign.'],['Ryu','A large movement would not improve the result.'],['Donkey Kong','[Sets the sign on the little shelf.]'],['Tess','Lovely. No need to make another one tonight.'],['Ryu','I sometimes forget that stopping is part of practice.'],['Donkey Kong','[Points towards the lounge.]'],['Tess','That is a very good suggestion.'],['Ryu','Then we can go there without making a competition of the walk.']],
 choices:[['Use only the effort needed',[['Ryu','I can do the small task without forcing it.'],['Donkey Kong','[Gently leaves the paper sign in place.]'],['Tess','There is no prize for unnecessary effort.'],['Ryu','A useful reminder.']]],['Leave the project for tonight',[['Tess','Write down where we stopped.'],['Donkey Kong','[Places the pencil beside the paper.]'],['Ryu','The next session can begin from here.'],['Tess','And tonight can end at the lounge.']]]]},
 {id:'cross-firststeps',groups:['mario','pokemon'],title:'The newcomer at the socket door',pace:'long',topic:'Starting something unfamiliar',lines:[
 ['Mario','I know how to find a familiar door, but this one is new to me.'],['Pikachu','[Looks at the little station label.]'],['Glint','You can visit the public junction without opening the game.'],['Mario','I thought the first visit had to be a whole adventure.'],['Glint','Not at all. Begin with the information you can see.'],['Pikachu','[Touches the label and looks back at Mario.]'],['Mario','That makes the place a little less mysterious.'],['Kit','When you are new, devote one evening to getting comfortable.'],['Mario','No one is checking how far I have got?'],['Kit','No. We do not see anyone’s external game progress.'],['Pikachu','[Sits down beside the sign.]'],['Mario','Then we can take a look and leave whenever we want.'],['Glint','Exactly. You can always return to the junction.'],['Mario','I will start with a cup at the lounge.'],['Pikachu','[Trots towards the lounge.]'],['Kit','That is as good a beginning as any.']],
 choices:[['Begin with one small activity',[['Mario','One familiar stop before anything difficult.'],['Pikachu','[Nods.]'],['Glint','There is no requirement to finish something tonight.'],['Kit','Get comfortable, then decide what comes next.']]],['Ask how the place works',[['Mario','Where is the return route?'],['Glint','The junction is always marked.'],['Pikachu','[Looks back at the sign.]'],['Kit','Knowing how to leave can make arriving easier.']]]]},
 {id:'cross-quietpower',groups:['sonic','kirby'],title:'A fast visitor and a slow afternoon',pace:'medium',topic:'Respecting each other’s pace',lines:[
 ['Sonic','The lounge is peaceful. A bit too peaceful for me.'],['Kirby','[Settles on the cushion.]'],['Mica','You can both spend time here in your own way.'],['Sonic','I have a quick loop I would like to take.'],['Kirby','[Points at the window seat.]'],['Sonic','You want to stay here.'],['Mica','That is fine. You can agree to meet back at this cushion.'],['Sonic','I will be back when the tea is ready.'],['Kirby','[Watches Mica put the kettle on.]'],['Mica','You do not need to chase one another.'],['Sonic','I like that plan.'],['Kirby','[Gives a little wave.]'],['Mica','One of you gets a walk, one gets a quiet seat.'],['Sonic','And we still end up at the same table.']],
 choices:[['Agree when to meet',[['Sonic','I will come back to the window seat.'],['Kirby','[Nods.]'],['Mica','Different plans, same meeting point.']]],['Enjoy separate activities',[['Mica','It is nice to share a room without sharing every activity.'],['Sonic','I can take my lap and not disturb the table.'],['Kirby','[Settles into the cushion.]']]]]},
 {id:'megaman-repair',groups:['megaman'],title:'The unfinished prop',pace:'medium',topic:'Boundaries at work',lines:[
 ['X','The station workshop has a model that still needs a piece.'],['Tess','That is a cardboard cabinet prop, not an operational machine.'],['X','Should we finish it now?'],['Tess','We have already finished our shift.'],['X','I dislike leaving tasks incomplete.'],['Tess','It can stay unfinished safely on the shelf.'],['X','I could make a note describing what remains.'],['Tess','Exactly. The note is more useful than tired work.'],['X','Then tomorrow’s task is clear.'],['Tess','We can take a break without forgetting what mattered.'],['X','I will leave the model here.'],['Tess','And the tools where they belong.'],['X','The lounge is still open?'],['Tess','For another little while.']],
 choices:[['Leave a useful note',[['X','I will write one next step.'],['Tess','No need to plan the whole project tonight.'],['X','Tomorrow can begin with that step.']]],['Set a sensible stopping time',[['Tess','Tools down means tools down.'],['X','I can stop before I get frustrated.'],['Tess','The shelf will still be here in the morning.']]]]},
 {id:'wario-small',groups:['warioware'],title:'A very small job',pace:'medium',topic:'Enjoyment beyond rewards',lines:[
 ['Wario','What is the prize for putting all these paper cups away?'],['Mica','A tidy table.'],['Wario','That is not much of a prize.'],['Mica','It takes about a minute and everybody gets a seat.'],['Wario','A minute, you say?'],['Mica','No speed challenge. Just put them in the tray.'],['Wario','I could make it into a very small contest.'],['Mica','Then somebody will have to clear up the mess afterwards.'],['Wario','Fine. I will use the tray.'],['Mica','Thank you.'],['Wario','It is a surprisingly tidy table.'],['Mica','And now you can sit at it.'],['Wario','Will there be cake?'],['Mica','You can ask nicely, like everybody else.']],
 choices:[['Make the task small',[['Wario','One tray and no complicated rules.'],['Mica','It is all that is needed.'],['Wario','Done. Now for a chair.']]],['Do it without a reward',[['Mica','Being useful can make the room better on its own.'],['Wario','I suppose the tidy table is useful to me, too.'],['Mica','There you go.']]]]},
 {id:'gta-huang',groups:['gta'],titles:{gta:['Grand Theft Auto: Chinatown Wars']},title:'A night away from the map',pace:'long',topic:'Managing pressure',lines:[
 ['Huang Lee','I would like a chair where nobody expects anything from me.'],['Mica','That is what the off-duty lounge is for.'],['Huang Lee','People tend to arrive with an agenda.'],['Mica','Here we are just making tea.'],['Huang Lee','What if I need to make a decision tomorrow?'],['Kit','Then tonight you might benefit from stepping back.'],['Huang Lee','It is difficult to switch off while thinking about consequences.'],['Kit','Choose one thing you can do tomorrow without rushing.'],['Huang Lee','And the rest?'],['Kit','Write it down so you do not have to carry it all in your head.'],['Mica','You can leave the note in your pocket.'],['Huang Lee','No one else needs to read it.'],['Kit','Exactly. It belongs to you.'],['Huang Lee','Then I can have a cup without talking about it.'],['Mica','That is always an option here.'],['Huang Lee','I will take the chair by the window.']],
 choices:[['Write one next step',[['Huang Lee','I can make a short note for tomorrow.'],['Kit','Keep it manageable.'],['Mica','Then you can put it away for tonight.'],['Huang Lee','Good. A little less to carry.']]],['Keep the evening private',[['Huang Lee','I do not want to explain everything.'],['Kit','You do not have to.'],['Mica','There is a seat and a cup.'],['Huang Lee','That will do.']]]]},
 {id:'gta-vic',groups:['gta'],titles:{gta:['Grand Theft Auto: Vice City Stories']},title:'A table without obligations',pace:'medium',topic:'Setting boundaries',lines:[
 ['Victor Vance','Do I have to help run this lounge if I sit here?'],['Mica','No. It is just a room to spend your evening in.'],['Victor Vance','I am rather used to someone needing a favour.'],['Mica','A favour is still something you can choose.'],['Kit','You can say you have only a few minutes.'],['Victor Vance','That seems straightforward when you say it.'],['Kit','It becomes easier if you practise it on small requests.'],['Mica','Would you like tea?'],['Victor Vance','Yes. I would like tea. No errands.'],['Mica','One tea and no errands.'],['Victor Vance','That is a surprisingly good arrangement.'],['Kit','There was no negotiation needed.'],['Victor Vance','Maybe I should remember that.'],['Mica','Take the chair while it is free.']],
 choices:[['Say what you can offer',[['Victor Vance','I have a little time, but not the whole evening.'],['Kit','That is a clear and reasonable answer.'],['Mica','People can plan around it.']]],['Decline an extra task',[['Victor Vance','Not tonight. I need a break.'],['Kit','You can leave it there.'],['Mica','The cup is still yours.']]]]}
].map(q=>Object.freeze(q)))
const guestSpeakerGroup=Object.freeze({'Mario':'mario','Sonic':'sonic','Pikachu':'pokemon','Pac-Man':'pacman','Link':'zelda','Ryu':'streetfighter','Donkey Kong':'donkeykong','Kirby':'kirby','X':'megaman','Wario':'warioware','Huang Lee':'gta','Victor Vance':'gta'})
function guestActiveCabinets(){
 // Fail closed until the actual curated module and socket roster are loaded.
 if(typeof curatedFileMatch!=='function'||typeof curatedMatch!=='function'||typeof curatedTitleName!=='function'||typeof getPowerRoms!=='function'||typeof profileFor!=='function')return []
 const result=[],seen=new Set(),roster=getPowerRoms()
 if(!Array.isArray(roster))return result
 for(const entry of roster){
  if(!Array.isArray(entry)||typeof entry[0]!=='string'||seen.has(entry[0]))continue
  const p=profileFor(entry[0]);if(!p||p.id!==entry[0]||p.readable!==true)continue
  const hit=curatedFileMatch(p),row=curatedMatch(p);if(!hit||!Number.isSafeInteger(p.size)||p.size<=0||p.size!==hit.file.size||!row||row.id!==hit.group.id||!guestGroups.includes(row.id))continue
  seen.add(p.id);result.push({profile:p,row,title:curatedTitleName(p)})
 }
 return result
}
function guestSceneCabinets(scene,preferredId=null){
 const all=guestActiveCabinets()
 if(!scene||!Array.isArray(scene.groups))return null
 const selected={}
 for(const group of scene.groups){
  const matching=all.filter(c=>c.row.id===group&&(!scene.titles?.[group]||scene.titles[group].includes(c.title)))
  const cabinet=matching.find(c=>c.profile.id===preferredId)||matching[0];if(!cabinet)return null
  selected[group]=cabinet
 }
 if(preferredId!==null&&!Object.values(selected).some(c=>c.profile.id===preferredId))return null
 return selected
}
function guestAvailableScenes(preferredId=null){return guestScenes.filter(scene=>guestSceneCabinets(scene,preferredId))}
function guestDuration(scene,branch=null){
 const count=scene.lines.length+(branch!==null?scene.choices[branch]?.[1]?.length||0:0)
 return count*guestPace[scene.pace]
}
function guestTime(ms){const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let currentGuestStory=null
function guestClear(){currentGuestStory=null}
function guestStoryCaption(){return currentGuestStory?.current()||null}
function guestRefreshRoster(){if(typeof refresh==='function')refresh()}
function guestMeetingsMenu(preferredId=null){
 guestClear();guestRefreshRoster()
 panel('Guest meetings')
 add('p','Original fictional fan-written conversations with visitors from your active curated local cabinets. No bundled official recordings or game images; an explicitly verified local sprite may appear. No emulator results. Nothing happens inside the games.')
 const matches=guestActiveCabinets(),scenes=guestAvailableScenes(preferredId)
 if(preferredId&&!matches.some(c=>c.profile.id===preferredId)){add('p','That cabinet is not currently linked, readable and active.');btn('All guest meetings',()=>guestMeetingsMenu());btn('Game vault',library);return}
 if(!scenes.length){add('p','No suitable active curated cabinet yet. Link and activate a matching game from your own local files.');btn('Game vault',library);return}
 add('p',scenes.length+' available conversations · '+new Set(matches.map(c=>c.row.id)).size+' active guest groups')
 if(preferredId)btn('All guest meetings',()=>guestMeetingsMenu())
 for(const scene of scenes){
  const b=btn(scene.title+' · '+guestTime(guestDuration(scene)),()=>guestStoryDetails(scene.id,preferredId))
  b.dataset.guestScene=scene.id
  add('small',scene.topic+' · '+scene.groups.map(g=>matches.find(c=>c.row.id===g)?.row.name||g).join(' + ')+(scene.choices.length?' · two optional advice endings':' · short visit'))
 }
 btn('Game vault',library)
}
function appendGuestProfile(profile){
 if(!profile||!guestAvailableScenes(profile.id).length)return false
 btn('Guest conversations',()=>guestMeetingsMenu(profile.id));return true
}
function appendGuestMeetings(){
 const count=guestAvailableScenes().length
 if(count)btn('Guest meetings · '+count,()=>guestMeetingsMenu())
 return count
}
function guestStoryDetails(id,preferredId=null){
 guestClear();guestRefreshRoster()
 const scene=guestScenes.find(q=>q.id===id),cabins=guestSceneCabinets(scene,preferredId)
 if(!cabins)return guestMeetingsMenu(preferredId)
 panel(scene.title)
 add('small','ORIGINAL FICTIONAL GUEST SCENE · '+scene.topic)
 add('p',Object.values(cabins).map(c=>c.title).join(' + '))
 add('p',scene.lines.length+' captions · '+guestTime(guestDuration(scene))+' paced base scene'+(scene.choices.length?' · optional branching advice ending':''))
 add('p','Fan-written captions; only your explicitly verified local sprite may accompany them. Character actions are imagined; no external game progress or official voice is claimed.')
 btn('Read manually',()=>guestStartStory(id,'manual',preferredId)).className='go'
 btn('Play automatically',()=>guestStartStory(id,'auto',preferredId))
 btn('Back to guest meetings',()=>guestMeetingsMenu(preferredId))
}
function guestStartStory(id,mode='manual',preferredId=null){
 guestClear();guestRefreshRoster()
 const scene=guestScenes.find(q=>q.id===id)
 if(!['manual','auto'].includes(mode)||!guestSceneCabinets(scene,preferredId))return guestMeetingsMenu(preferredId)
 let branch=null,index=0,viewToken=-1,state=mode
 const session={
  hide(){if(valid()&&state==='auto'){state='paused';draw()}},
  id:scene.id,
  current(){if(!valid()||!guestSceneCabinets(scene,preferredId))return null;const list=branch===null?scene.lines:scene.choices[branch][1];const line=list[index];return line?{speaker:line[0],text:line[1],index,branch}:null}
 }
 function valid(){return currentGuestStory===session&&viewToken===token&&dlg.open}
 function cancelled(){
  guestClear();panel('Guest meeting unavailable')
  add('p','An exact linked cabinet required for this fictional conversation is no longer active or readable. Playback stopped.')
  btn('Back to guest meetings',()=>guestMeetingsMenu(preferredId))
 }
 function draw(){
  guestRefreshRoster();const cabins=guestSceneCabinets(scene,preferredId)
  if(!cabins)return cancelled()
  currentGuestStory=session;panel(scene.title);viewToken=token
  const list=branch===null?scene.lines:scene.choices[branch][1],item=list[index]
  add('small','FICTIONAL GUEST STORY · '+(branch===null?'SCENE':'ADVICE ENDING')+' · CAPTION '+(index+1)+' / '+list.length)
  const speaker=add('b',item[0]);speaker.id='guest-speaker'
  const portraitHost=add('div','');portraitHost.id='guest-portrait';portraitHost.style.cssText='min-height:0;max-width:100%;overflow:hidden'
  // Optional local sprite assignment by exact active cabinet and speaker, not a bundled portrait.
  const group=guestSpeakerGroup[item[0]],c=group&&cabins[group]
  if(c&&typeof guestPortrait==='function'){try{guestPortrait(c.profile.id,item[0],portraitHost)}catch(_){portraitHost.replaceChildren()}}
  const caption=add('p',item[1]);caption.id='guest-caption';caption.style.fontSize='clamp(1rem,2vw,1.15rem)'
  const status=add('small',state==='auto'?'AUTO · '+guestTime((list.length-index)*guestPace[scene.pace])+' paced remaining':state==='paused'?'PAUSED · resume restarts this caption':'MANUAL · read at your pace');status.id='guest-status'
  if(index>0)btn('Previous caption',()=>advance(-1))
  if(branch!==null&&index===0)btn('Back to advice choice',()=>{if(valid()){branch=null;index=scene.lines.length-1;state='manual';draw()}})
  if(index+1<list.length)btn('Next caption →',()=>advance(1)).className='go'
  else if(branch===null&&scene.choices.length){
   // Stop on a real decision; the optional advice ending always begins manually unless
   // the visitor explicitly resumes auto after choosing it.
   state='manual';status.textContent='CHOOSE AN ENDING · auto stopped'
   for(let i=0;i<scene.choices.length;i++)btn(scene.choices[i][0],()=>choose(i))
   btn('Finish without advice',finish)
  }else btn('Finish meeting',finish).className='go'
  if(!(branch===null&&index===list.length-1&&scene.choices.length)){
   if(state==='auto')btn('Pause auto',()=>setMode('paused'))
   else btn(state==='paused'?'Resume auto':'Start auto',()=>setMode('auto'))
   if(state!=='manual')btn('Switch to manual',()=>setMode('manual'))
  }
  btn('Leave meeting',()=>guestMeetingsMenu(preferredId))
  if(state==='auto'&&!document.hidden)active=setTimeout(()=>{if(valid()&&state==='auto'&&!document.hidden)advance(1)},guestPace[scene.pace])
 }
 function choose(i){
  if(!valid()||branch!==null||index!==scene.lines.length-1||!scene.choices[i])return
  guestRefreshRoster();if(!guestSceneCabinets(scene,preferredId))return cancelled()
  branch=i;index=0;state='manual';draw()
 }
 function setMode(m){if(!valid())return;state=m;draw()}
 function finish(){
  if(!valid())return
  guestClear();panel('Guest meeting finished')
  add('p',scene.title+' has ended. No audio or background playback remains.')
  btn('Choose another guest meeting',()=>guestMeetingsMenu(preferredId)).className='go'
 }
 function advance(step){
  if(!valid())return
  guestRefreshRoster();if(!guestSceneCabinets(scene,preferredId))return cancelled()
  const list=branch===null?scene.lines:scene.choices[branch][1]
  if(index+step<0)return
  if(index+step>=list.length){
   if(branch===null&&scene.choices.length){state='manual';draw();return}
   return finish()
  }
  index+=step;draw()
 }
 draw()
}
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)currentGuestStory?.hide()})
