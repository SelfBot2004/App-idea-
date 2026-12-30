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
 choices:[['Say what you can offer',[['Victor Vance','I have a little time, but not the whole evening.'],['Kit','That is a clear and reasonable answer.'],['Mica','People can plan around it.']]],['Decline an extra task',[['Victor Vance','Not tonight. I need a break.'],['Kit','You can leave it there.'],['Mica','The cup is still yours.']]]]},
 {"id":"pokemon-yellow-first-steps","groups":["pokemon"],"titles":{"pokemon":["Pokémon Yellow"]},"title":"Yellow: your first evening in Pallet Town","pace":"long","topic":"Beginner guide 1 · Starting and saving","guide":true,"lines":[["Professor Oak","Welcome to the junction's little beginners' table. Never played Pokémon before? That is exactly who this is for."],
  ["Pikachu","[Pushes a yellow paper cartridge towards the middle of the table.]"],
  ["Pip","I brought a notebook but no checklist. What is Pokémon actually about?"],
  ["Professor Oak","You explore a region, meet creatures called Pokémon, build a team and choose their moves in turn-based battles."],
  ["Kit","Think of it as exploring a new place with companions, rather than a race to the end."],
  ["Professor Oak","For this particular game, Pokémon Yellow, your first partner is Pikachu. It is a different beginning from FireRed."],
  ["Pikachu","[Sits upright, looking pleased with the introduction.]"],
  ["Professor Oak","Use your emulator's controls: directional input moves your character; the game's A button generally confirms or talks, and B cancels."],
  ["Pip","So if nobody has told me which physical button is A, I check the emulator's own mapping?"],
  ["Professor Oak","Exactly. Nightshift cannot tell whether your controller or emulator uses the same layout."],
  ["Kit","Start a New Game in the emulator if you do not have progress. If you already have a save you want to keep, choose Continue instead."],
  ["Professor Oak","Keep that save safe; starting again can overwrite it when you save. The station cannot restore or edit it."],
  ["Pip","What do I do if I do not know my way out of the starting area?"],
  ["Professor Oak","In a new Yellow game, walk outside your home and explore the north edge of Pallet Town. The story introduces you to the lab and your first partner."],
  ["Pikachu","[Points at a paper drawing of long grass, then at the professor.]"],
  ["Professor Oak","Follow the game's dialogue. Talk to people and read the messages rather than rushing through them. It is okay to get a little lost."],
  ["Pip","When the battle screen appears, do I have to attack quickly?"],
  ["Professor Oak","No. You choose a move or another available action, then the turn plays out. There is no need to mash a button."],
  ["Kit","So a good first goal is simply to meet Pikachu and see what a turn is like."],
  ["Professor Oak","Yes. When you have control again, the game's Start menu offers a Save option. Choose it and follow the game's confirmation prompts."],
  ["Pip","And emulator save states are different from saving in the actual game?"],
  ["Professor Oak","They are separate mechanisms. Learn the normal Save menu first; if you use save states too, keep track of which slot and when it was made."],
  ["Pikachu","[Offers Pip a pencil and waits while the notebook is closed.]"],
  ["Kit","You do not need to know every Pokémon, type or route tonight. We have another table about those later."],
  ["Professor Oak","For now, we are only imagining a lesson here. I have not seen your game or started anything for you."],
  ["Pip","One small adventure, then a proper save. That sounds much less overwhelming."]],"choices":[["Try one small first goal",[["Professor Oak","Open the linked game yourself, meet your first partner and learn how to choose an action."],["Pikachu","[Gives a cheerful wave from the table.]"],["Kit","If you feel lost, return to a familiar spot before exploring further. You set the pace."],["Pip","And when I finish, I will save in the game before closing it."],["Professor Oak","Good. We will be here whenever you want the next beginner table."]]],["Get comfortable with the controls first",[["Kit","Check the emulator's visible controller mapping or touch overlay. Nothing here changes it."],["Professor Oak","Try walking a little indoors, talking to a character and opening the Start menu."],["Pip","So I learn where confirm and cancel are, without being in a hurry."],["Pikachu","[Taps the edge of the paper map with a paw.]"],["Kit","Exactly. That is a useful first session all by itself."]]]]},
 {"id":"pokemon-yellow-first-catch","groups":["pokemon"],"titles":{"pokemon":["Pokémon Yellow"]},"title":"Yellow: a ball, a battle and a new friend","pace":"medium","topic":"Beginner guide 2 · Wild encounters and catching","guide":true,"lines":[["Pip","I drew six circles on this card. Is that how many Pokémon I need immediately?"],
  ["Professor Oak","Not immediately. A party can hold up to six. One or two can be a perfectly sensible beginning."],
  ["Pikachu","[Sits in one of the paper circles.]"],
  ["Professor Oak","Wild Pokémon can appear when you explore areas such as tall grass. The game enters a battle when you encounter one."],
  ["Pip","Do I win the Pokémon by defeating it?"],
  ["Professor Oak","No. If you want to catch it, usually weaken its HP without making it faint, then throw a Poké Ball from your item menu."],
  ["Pikachu","[Moves the little paper ball nearer the wild Pokémon drawing.]"],
  ["Professor Oak","A low amount of HP helps a catch, but success is not guaranteed. A ball can fail."],
  ["Kit","If you accidentally defeat one, that is not the end of your adventure. There are other encounters."],
  ["Pip","What if my attack is too powerful?"],
  ["Professor Oak","Try a weaker move if you have one. You can also leave many wild battles using Run, though it may not succeed immediately."],
  ["Kit","A trainer battle is different. Do not expect to run away or catch another trainer's Pokémon."],
  ["Pip","And where do the balls come from?"],
  ["Professor Oak","Visit a Poké Mart once the game allows you to buy them. The early story sends you towards Viridian City and back to the professor with a parcel."],
  ["Pikachu","[Holds the tiny paper parcel above the notebook.]"],
  ["Professor Oak","Follow that little errand, talk to townspeople and check what is available at the shop."],
  ["Pip","When I catch one, do I need to use it immediately?"],
  ["Professor Oak","No. You can choose which party Pokémon to send into battle, and see their information through the Pokémon menu."],
  ["Kit","Choose a new companion because you are curious about it, not because someone says you must collect everything."],
  ["Professor Oak","Your Pokédex can keep a record of Pokémon seen and owned; filling it is a long-term optional challenge."],
  ["Pikachu","[Makes room in the next paper circle.]"],
  ["Pip","One new companion is enough to make the next walk feel different."]],"choices":[["Practise catching one wild Pokémon",[["Professor Oak","Once you have balls, choose an early wild encounter and watch its HP as you choose a move."],["Kit","If the ball fails, decide calmly whether to try again, attack again or leave."],["Pip","I can look at the party menu afterwards and see what changed."],["Pikachu","[Nudges the notebook towards Pip.]"]]],["Learn battling before catching",[["Professor Oak","That is fine too. Observe the move menu, the HP display and how the turns resolve."],["Kit","Take a break and heal when your team is running low."],["Pip","I will come back to catching once I am comfortable with the battle screen."],["Professor Oak","The game does not require you to learn everything in the same encounter."]]]]},
 {"id":"pokemon-yellow-rock-gym","groups":["pokemon"],"titles":{"pokemon":["Pokémon Yellow"]},"title":"Yellow: Brock's paper battlefield","pace":"long","topic":"Beginner guide 3 · Types, moves and the first gym","guide":true,"lines":[["Brock","Someone has drawn my gym on a napkin. This is quite a small mountain."],
  ["Pikachu","[Places a little lightning-shaped paper token at the entrance.]"],
  ["Pip","I am told Pikachu is my starter. Surely that is all I need for the first gym?"],
  ["Brock","Pikachu is a good companion. But my Pokémon include both Rock and Ground types, and Ground types are immune to Electric moves."],
  ["Pikachu","[Turns the lightning token over in its paws.]"],
  ["Brock","The battle message is useful information: if a move has no effect, trying the identical move again will not change the usual type matchup."],
  ["Professor Oak","Every move has a type of its own. The best choice is not always the same type as the Pokémon using it."],
  ["Pip","So I should get rid of Pikachu?"],
  ["Brock","No! Bring companions with other useful moves. Keep Pikachu for encounters where its abilities suit the situation."],
  ["Pikachu","[Settles beside the edge of the paper battlefield.]"],
  ["Professor Oak","Against Rock and Ground combinations such as those at this gym, Water and Grass attacks are particularly effective. Fighting attacks can help against Rock too."],
  ["Pip","But do I have any of those before I get there?"],
  ["Brock","In Yellow you can explore the early routes and build a small team. Mankey can be found on Route 22, west of Viridian City, for example."],
  ["Professor Oak","Check the moves a Pokémon actually knows and let your team grow through ordinary battles. A useful species without its useful move is not a complete strategy."],
  ["Kit","You do not need to catch everything on the route. One suitable companion and time to practise can be enough to begin."],
  ["Pip","What about the health bar? I nearly forgot why it was there."],
  ["Professor Oak","HP means Hit Points. If a Pokémon runs out, it faints and cannot battle until it is revived or healed."],
  ["Brock","A Pokémon Center can restore your team between attempts. There is a center in Pewter City, so you do not need to stay in the gym when unprepared."],
  ["Pip","Then there is that other number next to moves. PP?"],
  ["Professor Oak","Power Points are the number of uses remaining for a particular move. The Pokémon Center replenishes those when it heals your team."],
  ["Brock","That is why a quick stop before a gym can be more helpful than another battle while everything is exhausted."],
  ["Pikachu","[Pushes a little paper cup marked Rest towards Pip.]"],
  ["Pip","What do I do if the opponent has a higher level?"],
  ["Brock","Level matters, but the matchup and the moves available also matter. Watch the in-game messages and the HP changes."],
  ["Professor Oak","If your team is struggling, leave when you can, heal and learn from an ordinary encounter. No need to spend the evening losing the same gym battle."],
  ["Kit","And save before you go somewhere new, using the normal in-game menu."],
  ["Brock","When you feel ready, try the gym. The outcome belongs to your actual game, not to our paper lesson."],
  ["Pip","I thought I needed a perfect team. Now I just need to understand why a move works."],
  ["Pikachu","[Taps the lightning token and then the other move tokens.]"],
  ["Brock","That is the spirit. Notice the difference, then choose a different action."],
  ["Professor Oak","You can learn more type matchups a few at a time. There is no requirement to memorise the entire chart."],
  ["Kit","Fold the battlefield away for now. Nothing about this first gym needs to spoil the rest of the adventure."]],"choices":[["Build a small team before Brock",[["Brock","Explore an early route and look at the moves of the Pokémon you meet."],["Professor Oak","For this first gym, a suitable backup is more useful than an entire party of similar attackers."],["Pikachu","[Leaves space beside the lightning token.]"],["Kit","When you have a plan, heal and save before attempting the gym."],["Brock","Do not mistake our lesson for a guaranteed win. Pay attention to what happens in your own game."]]],["Learn through one real attempt",[["Brock","Read the matchup messages and watch how much damage each move does."],["Professor Oak","If an Electric move has no effect, try a suitable different move or switch Pokémon rather than repeating it."],["Pip","If I am not ready, I can return to the center and change my plan."],["Pikachu","[Nods towards the paper cup marked Rest.]"],["Kit","One attempt can teach you something even if it does not end in a badge."]]]]},
 {"id":"pokemon-yellow-team-menu","groups":["pokemon"],"titles":{"pokemon":["Pokémon Yellow"]},"title":"Yellow: the little travelling team","pace":"short","topic":"Beginner guide 4 · Party, healing and exploring","guide":true,"lines":[["Misty","I hear the beginners' table has collected rather a lot of paper Pokémon."],
  ["Pip","And now I do not know which of them ought to go first."],
  ["Misty","The Pokémon menu lets you look at your party. You can see their health and other information, and change the party order."],
  ["Pikachu","[Moves to the side so the other paper tokens are visible.]"],
  ["Misty","The first available party member leads you into battle. Experiment with an order that makes sense for the area."],
  ["Pip","Is it bad to swap someone out when a battle is going poorly?"],
  ["Misty","Changing Pokémon is a normal part of a battle. It generally takes a turn, so think about what the opponent might do."],
  ["Professor Oak","Outside battles, use Pokémon Centers when your party is weak. Healing items can also be useful on the road."],
  ["Kit","Look at your bag in the game's menu before leaving a town. You can see what you have rather than guessing."],
  ["Pip","Can I use everything from the bag whenever I like?"],
  ["Professor Oak","Some items have specific uses. Read the item and game messages, and save before experimenting with something you do not understand."],
  ["Misty","There is no need to use a rare item just because it is there. You can carry it until you know when it helps."],
  ["Pikachu","[Looks at the paper bag, then closes its flap.]"],
  ["Pip","I think my next destination will simply be the next town."],
  ["Kit","A good choice. Speak to people there and explore a little, rather than checking a giant walkthrough for every step."],
  ["Misty","Come back to a beginners' table when you have questions. No spoilers for the rest of the story from me."],
  ["Professor Oak","Do remember to save through the game itself."],
  ["Pip","A team that is comfortable travelling together. I like that idea."]],"choices":[]},
 {"id":"mario-world-yoshi","groups":["mario"],"titles":{"mario":["Super Mario World"]},"title":"Mario, Luigi and the folding map","pace":"medium","topic":"Exploring Super Mario World and choosing a different route","lines":[["Mario","Luigi has drawn a fresh path across Dinosaur Land on this café napkin."],
  ["Luigi","I drew the path we were on. There were a few extra turns I wanted to remember."],
  ["Yoshi","[Examines the little green hill drawn on the corner.]"],
  ["Mario","I thought the important part was reaching the goal."],
  ["Luigi","Sometimes a course with an alternate exit opens a different route on the world map. Getting one ending does not mean there is nothing else to see."],
  ["Kit","So you can come back to a place without assuming you have failed the first visit."],
  ["Mario","That is a nice excuse to go somewhere familiar. What about our friend here?"],
  ["Yoshi","[Points to the spot where the drawing shows a round fruit.]"],
  ["Luigi","Yoshi changes how you approach a course. You can ride along when Yoshi is available, rather than treating every jump exactly the same."],
  ["Mario","And sometimes being on foot makes it easier to investigate a corner."],
  ["Kit","The route can suit the companion, rather than the companion always having to suit the route."],
  ["Luigi","I used to assume that if I could not find a second path in a course immediately, I should try harder in the same place."],
  ["Mario","You might have missed a small clue while running through."],
  ["Yoshi","[Looks under the fold in the map.]"],
  ["Luigi","Exactly. Sometimes the answer is simply noticing what was there."],
  ["Pip","Can we keep the map folded like that? One panel for a first trip and another for a return visit?"],
  ["Mario","That sounds much better than crossing every place off forever."],
  ["Luigi","One goal, then a little exploration when we feel like it."],
  ["Yoshi","[Pushes the unused panel back into the folded map.]"],
  ["Kit","And no one at this table knows which exits the player has found. They can tell their own story if they wish."]],"choices":[["Follow the main route tonight",[["Mario","Take the obvious exit first, then save whenever the game provides the opportunity."],["Luigi","The other path can wait until you are curious about it."],["Yoshi","[Nods beside the folded map.]"],["Kit","Leaving some exploration for next time makes another visit worth having."]]],["Revisit one familiar course",[["Luigi","Try a different approach in a course you already know, instead of assuming every exit looks the same."],["Mario","Watch the surroundings and pay attention to what a new power-up or companion changes."],["Pip","I can draw a question mark instead of demanding a complete map."],["Kit","You can enjoy searching without looking up every secret."]]]]},
 {"id":"sonic2-two-speeds","groups":["sonic"],"titles":{"sonic":["Sonic the Hedgehog 2"]},"title":"The two-speed workshop","pace":"medium","topic":"Sonic 2, teamwork, momentum and two-player expectations","lines":[["Sonic","Tails has put two ramps on Tess's cardboard obstacle course."],
  ["Tails","One is long and smooth, the other bends sharply. I wanted to see where the model would roll."],
  ["Sonic","The long one. Easy. Next question."],
  ["Tess","Try the little model first. That is why I gave it wheels."],
  ["Tails","It rolls further along the long ramp, but the short bend leads towards the next platform."],
  ["Sonic","Ah. So going as fast as possible is not always the interesting way through."],
  ["Tails","Exactly. In Sonic 2 the ground, slopes and jumps can affect momentum. If you slow down for a tricky bit, there is no need to feel bad about it."],
  ["Sonic","I do rather like a good run-up when there is room for one."],
  ["Tess","Can both of you fit on that little platform at the bottom?"],
  ["Tails","In the original single-player Sonic-and-Tails setup, a second controller can join in locally as Tails if the emulator supports it."],
  ["Sonic","Though I hope whoever takes Tails knows the camera usually follows my route."],
  ["Tails","And the player's connected controller setup is their emulator's own job, not something this station has already arranged."],
  ["Tess","So work out the rules together before someone thinks they are stuck."],
  ["Sonic","I suppose I could leave a little room before the next dash."],
  ["Tails","You can try a solo game as well. A companion is not a requirement to enjoy the levels."],
  ["Sonic","I will take a slow lap of this little model. Just once."],
  ["Tails","That was quick."],
  ["Sonic","I said slow, not completely motionless."],
  ["Tess","Both ramps are still here next time."],
  ["Tails","Then we could try making a different little route tomorrow."]],"choices":[["Learn momentum before chasing speed",[["Sonic","Choose a familiar section and notice how it feels entering a slope at different speeds."],["Tails","If a jump keeps going wrong, adjust your approach instead of simply holding the same direction."],["Tess","One smooth attempt is more interesting than ten rushed ones."]]],["Try a shared route",[["Tails","Check whether your local emulator supports two controllers and how it assigns the second player."],["Sonic","Agree who is leading the route before hitting the first hill."],["Tess","If the camera makes it awkward, choose another way to play together rather than assuming either of you is doing something wrong."]]]]},
 {"id":"cross-dk-tails","groups":["donkeykong","sonic"],"titles":{"donkeykong":["Donkey Kong Country"],"sonic":["Sonic the Hedgehog 2"]},"title":"Second player, first opinion","pace":"long","topic":"Two-platformer conversation about partners and patience","lines":[["Diddy Kong","I would like to make a sign for the second chair at the arcade table."],
  ["Tails","What will it say?"],
  ["Diddy Kong","Not just the little one who follows."],
  ["Donkey Kong","[Puts two matching chairs at the table.]"],
  ["Sonic","The player who gets involved should understand the arrangement, not just find out halfway through."],
  ["Tails","It depends on the game. My local companion role in Sonic 2 does not work like Donkey Kong Country's team mode."],
  ["Diddy Kong","Right. In Country, the mode and the characters available affect whose turn it is, and either of us can be the active Kong."],
  ["Donkey Kong","[Moves a banana-shaped token between the two chairs.]"],
  ["Diddy Kong","The two Kongs are not identical, either. Donkey is heavier; I am more nimble."],
  ["Tails","Different strengths make different sections interesting."],
  ["Sonic","Does your map have shortcuts?"],
  ["Diddy Kong","It has hidden places and alternate little detours. Some make sense when you return with a fresh eye."],
  ["Donkey Kong","[Lifts a cardboard barrel and waits for someone to look at it.]"],
  ["Tails","There is the clue. An object is not always just scenery."],
  ["Diddy Kong","But we need not tell a newcomer where every secret is before they play."],
  ["Sonic","Fair. Discovering it oneself is much more fun than watching someone who has already memorised it."],
  ["Tails","When we used to make two-player plans, we could never agree whether to charge into the next area or stop and look around."],
  ["Diddy Kong","What if we agree that the person holding the active turn chooses the approach?"],
  ["Donkey Kong","[Nods, then passes the cardboard barrel gently across the table.]"],
  ["Sonic","And the person watching can point out a clue instead of demanding that the lead player obey it."],
  ["Tails","I like that. A hint is an offer, not an instruction."],
  ["Diddy Kong","It should also be fine to play alone sometimes."],
  ["Donkey Kong","[Sets the two matching chairs by the window.]"],
  ["Sonic","Two seats, no argument about whose chair is the important one."],
  ["Tails","Then when someone invites a friend to try the games, they can choose the mode together."],
  ["Diddy Kong","And check which controller talks to which player in the emulator first."],
  ["Donkey Kong","[Places a little shared snack between the chairs.]"],
  ["Sonic","That settles the sign. Two players, plenty of opinions."]],"choices":[["Agree on how to share a game",[["Diddy Kong","Check the actual multiplayer modes and controller assignments before offering someone the second chair."],["Tails","Explain what a second player can control, and what the main camera follows, in that game."],["Sonic","Agree on a small goal rather than a long compulsory play session."],["Donkey Kong","[Pulls up the second chair.]"]]],["Take turns and offer optional hints",[["Tails","Let the person playing decide whether they want a clue."],["Diddy Kong","If they want to try their own route, that is part of the fun."],["Sonic","Watch for the good runs and the funny mistakes, not only the fastest route."],["Donkey Kong","[Passes the token to the other chair.]"]]]]},
 {"id":"cross-pacman-kirby-games","groups":["pacman","kirby"],"titles":{"pacman":["Pac-Man 2: The New Adventures"],"kirby":["Kirby Super Star"]},"title":"The cabinet that was not the maze","pace":"long","topic":"Two recognisable characters from very different kinds of games","lines":[["Pac-Man","Someone has stuck a little paper maze on my cabinet label again."],
  ["Kirby","[Looks at the maze and then at the cabinet's much longer title.]"],
  ["Mica","That is not the game linked on this evening's roster."],
  ["Pac-Man","Exactly. Pac-Man 2: The New Adventures is an adventure that does not play like the original maze game at all."],
  ["Kirby","[Turns the paper maze over and finds a drawing of a house.]"],
  ["Pac-Man","In that adventure you influence me and the things around me, instead of steering me directly around a maze."],
  ["Pip","I might have spent five minutes pressing directions and wondering why it was going wrong."],
  ["Pac-Man","That is why a title is useful. Do not let a familiar character persuade you that every game plays alike."],
  ["Kirby","[Places a little star beside several smaller coloured cards.]"],
  ["Mica","Kirby Super Star is a good example too. It is a collection of adventures rather than one identical kind of level from start to finish."],
  ["Pip","I could try one of those adventures, learn what the buttons do, and come back for another later."],
  ["Pac-Man","That sounds nicer than expecting the whole thing to behave like your last favourite game."],
  ["Kirby","[Lifts a tiny paper crown and sets it on a different coloured card.]"],
  ["Mica","In the main action adventures, different copy abilities can give Kirby different ways of moving or attacking."],
  ["Pip","So when something changes, I should look at what the game is actually telling me."],
  ["Pac-Man","And not assume that the controller is broken simply because my own game works in an unusual way."],
  ["Kirby","[Nods and slides the star card towards Pip.]"],
  ["Mica","The first visit can be a five-minute experiment. There does not need to be a speed record or complete route."],
  ["Pac-Man","You can leave my cabinet if the adventure is not what you were expecting. The character is still welcome here."],
  ["Kirby","[Points towards the lounge snacks.]"],
  ["Pip","The two cabinets can be neighbours even if their games have almost nothing in common."],
  ["Mica","That is precisely what makes the arcade interesting."],
  ["Pac-Man","We should change that paper label from MAZE to ADVENTURE."],
  ["Kirby","[Turns the sign the right way round.]"]],"choices":[["Try the adventure as something new",[["Pac-Man","Read how the game introduces its interactions. Experiment with how the character responds rather than treating it as direct maze control."],["Mica","A confusing first five minutes does not mean you have failed. Look at prompts and give it a chance."],["Pip","Then I can choose whether it suits the kind of game I want tonight."],["Kirby","[Gives a small approving wave.]"]]],["Sample a short Kirby adventure",[["Mica","Choose one of the available adventures in the game's own menu."],["Kirby","[Arranges the coloured cards without putting them in rank order.]"],["Pac-Man","Find out what interests you without trying to clear the whole collection immediately."],["Pip","One small adventure, then back to the junction."]]]]},
 {"id":"long-mario-world-route-desk","groups":["mario"],"titles":{"mario":["Super Mario World"]},"title":"Dinosaur Land after hours: the wandering route desk","topic":"Extended conversation · maps, alternate exits and trying things at your own pace","pace":"long","longProgramme":true,"chapters":[{"title":"The map that has two folds","start":0},{"title":"Three ways across one obstacle","start":12},{"title":"A small committee about losing a life","start":24},{"title":"A route to come back to","start":36}],"lines":[["Mario","Luigi has borrowed the lounge's longest table. Apparently my entire world fits on it if we fold the corners."],
  ["Luigi","I wanted a route that a first-time visitor could understand. Not a map full of every secret we know."],
  ["Yoshi","[Pushes the bowl of green paper fruit away from the map's edge.]"],
  ["Glint","Then start with one route. Draw what is visible from the first visit rather than what you remember from the last."],
  ["Mario","Super Mario World has that lovely world map between courses. You can see the route you are building rather than picking a level from a plain list."],
  ["Luigi","And sometimes a course has another exit that reveals a different path. Quite a surprise if you assumed the first goal ended your investigation."],
  ["Pip","Do I need to look up every alternate exit before I start playing?"],
  ["Mario","Please do not do that because you think you must. A straightforward first visit can be the most fun."],
  ["Glint","We can put an empty square beside a course to remind ourselves to revisit it, without writing the answer on the map."],
  ["Yoshi","[Places a blank green token on a little hill drawn in the margin.]"],
  ["Luigi","There are also ordinary exits and some secret exits involving a key and keyhole. Discovering how a place works matters more than memorising a list."],
  ["Pip","I will draw the familiar route first. The spare fold can be for questions I have later."],
  ["Tess","I have three cardboard platforms here. Please test them with the figures, not by jumping on the furniture."],
  ["Mario","One platform has a gap I could dash across. Another looks more comfortable if I get a good run-up."],
  ["Luigi","The same jump can feel different when you have a useful power-up, or when you are carrying a little forward momentum."],
  ["Pip","How do I know whether I am supposed to run or walk before the jump?"],
  ["Mario","Try a small safe space in the actual course, hold the appropriate movement button on your emulator and get familiar with how far you travel."],
  ["Luigi","The emulator gives the physical controls their own mapping. Do not assume a labelled shoulder button on your controller does exactly what its neighbour does."],
  ["Yoshi","[Looks at the cardboard step, then at the drawing of Yoshi beside it.]"],
  ["Tess","Having a companion can change the route you want to take. That is an interesting choice even when you have already played the course."],
  ["Mario","Riding Yoshi changes what I can do. A course is not always just the same set of obstacles with a different colour."],
  ["Luigi","And some places reward stopping to look at the surroundings rather than running straight out of view."],
  ["Pip","I had thought being good meant holding the run button for the entire level."],
  ["Tess","Make the button do what helps at this moment, and let go when you want something different."],
  ["Mario","The model has fallen off the platform. I would like the record to show that it did not happen in an actual game."],
  ["Luigi","The cardboard figure is unharmed. We can learn from the little mistake without pretending we saw a real playthrough."],
  ["Kit","What were you trying to do?"],
  ["Mario","Carry the same speed into a smaller landing space than I expected."],
  ["Luigi","A shorter approach might feel more reliable. Or you could learn the obstacle on its own before returning with a particular companion."],
  ["Pip","I get annoyed when a perfectly good attempt ends right at a familiar obstacle."],
  ["Kit","Before you repeat it, name one thing you want to change. If you do not have a new plan, take a moment rather than rushing into another identical attempt."],
  ["Mario","I could spend five attempts proving the platform is unfair, or one attempt seeing how a slower approach feels."],
  ["Yoshi","[Moves the figure to the beginning of the smaller platform.]"],
  ["Luigi","You can also choose an easier route on the map when it becomes available. That is a reasonable way to get more comfortable with the controls."],
  ["Pip","And if I stop because it is late, I should keep track of the actual game's save prompts and not assume the launcher saved my progress."],
  ["Kit","Exactly. This station offers a conversation, not a hidden save manager."],
  ["Glint","The map has a main path, two question marks and a blank corner. That is a good amount of information for an evening."],
  ["Mario","I would like to make a note of the place I enjoyed, not just the place that defeated me."],
  ["Luigi","There is an idea. When we return, we can choose the place we want to see again rather than the one we feel obliged to complete."],
  ["Pip","Maybe I should try one of those alternate exits when it feels like a little adventure of its own."],
  ["Yoshi","[Leaves a green token beside the comfortable route and another beside a question mark.]"],
  ["Glint","The game itself determines which routes are accessible. Our paper map does not unlock anything in it."],
  ["Mario","One thing puzzles me. The empty corner looks awfully inviting."],
  ["Luigi","It is deliberately empty. We have not told the newcomer about a dozen later surprises."],
  ["Pip","Thank you for that. I would rather discover some places myself."],
  ["Kit","Then choose a small plan for the next actual session: an easy course, a new route if available, or a little practice."],
  ["Mario","We will keep this table ready, without a scoreboard."],
  ["Luigi","And the best route tonight is whichever one you are actually excited to play."]],"choices":[["Take the main route and learn in small steps",[["Mario","Choose the next accessible course, and let its first visit be an introduction."],["Luigi","Practise the movement that feels awkward in a familiar area before expecting it to work everywhere."],["Yoshi","[Pushes the comfortable-route token forwards.]"],["Kit","Stop at a point that feels satisfying, even if it is not a dramatic milestone."],["Pip","When the actual game offers a save, I will use it and remember what I want to try next."],["Glint","We have a space left on the map for another evening."]]],["Revisit a course to look for an alternate path",[["Luigi","Pick one familiar course and look for signs of a different route or a new way to use a power-up."],["Mario","If nothing interesting appears, you are still free to leave and play another course."],["Yoshi","[Nudges the token beside the question mark.]"],["Glint","Make a tiny note on your own map rather than demanding that every blank be filled at once."],["Pip","I will leave the later surprises alone until I reach them."],["Kit","An unfinished map can be a promise of another good visit, not a list of failures."]]]]},
 {"id":"long-sonic2-tails-workbench","groups":["sonic"],"titles":{"sonic":["Sonic the Hedgehog 2"]},"title":"Sonic and Tails: the momentum workshop","topic":"Extended conversation · routes, rings, recovery and sharing the second controller","pace":"long","longProgramme":true,"chapters":[{"title":"Why a fast game has slow corners","start":0},{"title":"Rings are not a perfect shield","start":14},{"title":"The second controller debate","start":28},{"title":"A route worth practising","start":42}],"lines":[["Sonic","Tess asked me to demonstrate speed on her workbench. There is a very small problem with that sentence."],
  ["Tails","The workbench is for cardboard figures, not people. I brought a model cart that rolls along two slopes."],
  ["Tess","And I brought a towel in case it ends up on the floor again."],
  ["Sonic","In Sonic 2 some of the best moments are when the ground carries you into another lovely stretch of speed."],
  ["Tails","But momentum changes with slopes, movement and jumps. If the cart is already moving, the turn at the bottom feels different."],
  ["Pip","I keep trying to play every part of a fast platformer at maximum speed."],
  ["Sonic","I enjoy going quickly. That does not make every little platform a racetrack."],
  ["Tails","When a section is unfamiliar, give yourself room to see the next obstacle and find a comfortable approach."],
  ["Tess","Would you like to test the long ramp first?"],
  ["Sonic","Of course. Then I can actually see what happens at its far end before I try the short bend."],
  ["Pip","I have seen a move where Sonic curls up and gets ready to dash away from a standstill."],
  ["Tails","The Spin Dash is one of this game's ways to build speed. Check the actual game's controls and practise in a quiet place rather than committing to every dash blindly."],
  ["Sonic","If you have nowhere sensible to go, a magnificent run-up can get you into a very silly situation."],
  ["Tess","The model cart agrees. It has already bounced off the end of the cardboard."],
  ["Pip","I drew a ring beside the route sketch because I thought collecting them was mostly about the score."],
  ["Sonic","Rings can help you survive ordinary damage. If you get hurt while carrying rings, the game typically scatters them instead of immediately ending that life."],
  ["Tails","They do not protect you against every hazard. Pits, crushing and other situations can still end a life, so do not treat a large ring count as invincibility."],
  ["Pip","Should I turn back to collect every ring that scatters?"],
  ["Sonic","If you can pick one up without running into the thing that just hit you, that can be useful. But trying to gather everything can be a worse plan."],
  ["Tess","Let us use the paper tokens. One is near your figure; the rest have rolled towards an obstacle."],
  ["Tails","Take the safe opportunity instead of trying to restore a perfect number."],
  ["Sonic","That is a surprisingly sensible rule for a little pile of rings."],
  ["Kit","Sometimes a person gets frustrated because the number is smaller than it was a moment ago, rather than because they cannot continue."],
  ["Pip","I might finish a course much more comfortably if I stop trying to make each ring total perfect."],
  ["Tails","Also notice checkpoint markers in the real level. Passing one can be useful if an attempt ends later."],
  ["Sonic","It is worth learning how the game handles checkpoints and lives before you plan one giant evening of progress."],
  ["Pip","The station cannot know which marker I reached, can it?"],
  ["Kit","No. Our little model is only a practice explanation; your actual save and game state stay in the emulator."],
  ["Tails","I have brought two paper controller shapes, since we seem to have invited the entire lounge to the workbench."],
  ["Sonic","One of them has a little arrow pointed at me. I feel targeted."],
  ["Tails","In the original Sonic-and-Tails single-player arrangement, a second local controller can control Tails if the emulator supports assigning it."],
  ["Pip","So it is not necessarily the same as a separate head-to-head multiplayer mode?"],
  ["Tails","Correct. Choose the actual game mode you want and check that your emulator recognises and maps both players."],
  ["Sonic","The main route's camera tends to follow me, so the second person may have less control of what stays on screen."],
  ["Kit","That is something to tell a friend before they try it, not after they disappear beyond the edge of the view."],
  ["Pip","I can see an argument starting if I tell someone they are playing badly when I was the one who left them behind."],
  ["Sonic","I suppose I could mention the next jump before I make it. Just occasionally."],
  ["Tails","Or agree that one person leads, the other has fun helping, and you can switch arrangements later."],
  ["Tess","What about a player who wants to play alone?"],
  ["Sonic","Absolutely fine. They can choose the setup they enjoy rather than treating a second controller as compulsory."],
  ["Pip","I will remember that the emulator's controller menu is separate from the arcade hub's controls."],
  ["Tails","And it is fine to spend the first shared session finding the right settings instead of immediately trying every course."],
  ["Tess","The two slopes have survived the evening. I am putting a question mark on the bend, rather than declaring the whole model solved."],
  ["Sonic","Once you know a course, returning for a smoother run can be great fun. You know where to relax a little and where to open up the speed."],
  ["Tails","It can also be satisfying to find another route or use the terrain differently, even if your time is not faster."],
  ["Pip","I thought the only way to get better was to compare my time with someone else's."],
  ["Kit","You can compare how comfortable two of your own approaches feel. You do not need a leaderboard to tell you what you enjoyed."],
  ["Sonic","I would compare whether I can take that awkward corner without losing the flow of the run."],
  ["Tails","Or whether I know how to recover when the first idea does not work."],
  ["Tess","One improvement at a time is much easier to remember than a list of every mistake from an entire run."],
  ["Pip","Tonight I might choose a level I already understand and practise one small thing."],
  ["Sonic","If you find a lovely route you have not seen before, feel free to take it instead of sticking to the plan."],
  ["Tails","And if a difficult part stops being fun, there is nothing wrong with putting the controller down and coming back later."],
  ["Kit","No record here will say you failed if you leave the workshop."],
  ["Tess","I am putting the cart back on its wheels for tomorrow."],
  ["Sonic","Then the next visitor gets to discover that spectacularly awkward bend for themselves."]],"choices":[["Practise one familiar section",[["Sonic","Pick one route that you enjoy and one turn that feels unreliable."],["Tails","Watch your approach speed, not just the distance of the jump. Try changing one of them at a time."],["Kit","Give yourself a few attempts, then decide whether you want another or a change of scene."],["Tess","There is no station score for the number of rings you bring home."],["Pip","I can learn the game's feel before I worry about a perfect run."],["Sonic","And leave a bit of the adventure for the next time you feel like playing."]]],["Plan a shared controller session",[["Tails","Choose the intended game mode and check that the emulator really accepts both players' controls."],["Sonic","Tell your friend what the camera follows before you set off."],["Kit","Agree whether hints are welcome; the player on the other controller does not need constant instructions."],["Tess","If a mode is awkward, try taking turns rather than forcing it to be the only way to spend the evening."],["Pip","The goal can be a few enjoyable minutes together, not a particular score."],["Tails","That sounds like a good plan for the two chairs at the arcade table."]]]]},
 {"id":"long-yellow-first-three-evenings","groups":["pokemon"],"titles":{"pokemon":["Pokémon Yellow"]},"title":"Pokémon Yellow: three evenings at the trainers' table","topic":"Extended beginner conversation · controls, first encounters, types and a first gym plan","pace":"long","longProgramme":true,"chapters":[{"title":"Evening one: getting comfortable","start":0},{"title":"Evening two: a new friend on the road","start":16},{"title":"Evening three: Brock's type lesson","start":32},{"title":"The road beyond a first goal","start":48}],"lines":[["Professor Oak","The beginners' table has a very unusual rule tonight: nobody is expected to have a badge, a full team or a favourite Pokémon yet."],
  ["Pip","I qualify for this table perfectly. I know the name Pikachu and about three other things."],
  ["Pikachu","[Moves towards the empty seat next to Pip.]"],
  ["Kit","Then we can start with what the game actually asks you to do, not an enormous list of things to memorise."],
  ["Professor Oak","Pokémon Yellow is about exploring a region with a small team of Pokémon, meeting people and choosing actions in turn-based battles."],
  ["Pip","When an encounter starts, will I need to make a very fast decision?"],
  ["Professor Oak","No. The battle action waits for your choice. Take time to read the move and item menus."],
  ["Kit","That is quite different from a platformer asking you to make a jump before something catches up with you."],
  ["Pikachu","[Attempts to look patient while Pip turns over the little paper control card.]"],
  ["Professor Oak","The original game uses directional movement, A to confirm or speak, B to cancel, and Start to open a menu when available."],
  ["Pip","On my phone those might be mapped to different physical buttons, or to the emulator's own on-screen controls."],
  ["Professor Oak","Exactly. Get familiar with the actual emulator's mapping; Nightshift cannot see or configure it from this table."],
  ["Kit","If you have never played, choose New Game when you are ready, but choose Continue instead if you already have a save you mean to keep."],
  ["Professor Oak","For Yellow's opening, explore your home town and the north edge of Pallet Town. Let the game's own story guide you towards your first partner."],
  ["Pikachu","[Taps the little yellow token beside the sketch of Pallet Town.]"],
  ["Pip","That sounds like enough for one evening: walk around, meet my partner, and try the battle menu without rushing."],
  ["Pip","Tonight I brought a drawing of the little bag menu. I do not know what half of the items in an adventure are supposed to do."],
  ["Professor Oak","You can learn as you meet them. The opening story includes a parcel errand between Viridian City and the professor; follow its messages before trying to plan the whole region."],
  ["Pikachu","[Balances a miniature parcel on top of a paper Poké Ball token.]"],
  ["Misty","When you can obtain Poké Balls from the shop, choose one early encounter and try learning how a catch actually works."],
  ["Pip","I thought winning the battle might mean the wild Pokémon joins me."],
  ["Professor Oak","To catch a wild Pokémon, generally lower its HP without making it faint, then choose a Poké Ball from the relevant item menu."],
  ["Misty","A weakened wild Pokémon can be easier to catch, but the attempt still can fail. Watch the message and decide whether another ball is worthwhile."],
  ["Pip","What if I accidentally make it faint?"],
  ["Kit","Note what happened and try another encounter. You did not break your adventure by missing one chance."],
  ["Professor Oak","If your attacks are too powerful for what you want to catch, consider a different move or a different member of your team."],
  ["Pikachu","[Points at two different move names on the paper menu.]"],
  ["Misty","And remember that a trainer battle is not a wild encounter. You cannot catch another trainer's Pokémon with your ball."],
  ["Pip","When something new joins the party, can I have a look at it before taking the next step?"],
  ["Professor Oak","Yes. The Pokémon menu lets you examine your team. A party holds up to six, but you can travel sensibly with fewer."],
  ["Kit","Choose companions you are curious about rather than feeling pressured to fill every available place immediately."],
  ["Pip","So a successful second evening could be one new companion, a look at the menus and a return to a town before it gets late."],
  ["Brock","I borrowed the big paper battlefield because the first gym makes much more sense when we discuss the moves instead of just pointing at the level numbers."],
  ["Pikachu","[Sits beside a lightning token and watches Brock arrange two grey stones.]"],
  ["Pip","If I bring my starter to the first gym, surely its strongest attack should be the obvious choice?"],
  ["Brock","My team at Pewter's gym includes Rock and Ground combinations. Ground is immune to Electric attacks, so many of Pikachu's attacks are not a good match there."],
  ["Professor Oak","Move type matters. If the game says a move had no effect, that is information about the matchup rather than a request to press the same button harder."],
  ["Pip","Then I should leave Pikachu behind forever?"],
  ["Brock","Not at all. Your partner can be useful elsewhere. Bring a second option whose moves are suited to these opponents."],
  ["Professor Oak","Water and Grass attacks can be especially effective against Rock and Ground, and Fighting moves can be useful against Rock."],
  ["Pip","But where do I learn about a different kind of Pokémon before I arrive?"],
  ["Brock","Explore the early routes as the game allows. In this Yellow version, Mankey can be encountered on Route 22, west of Viridian City, for example."],
  ["Misty","Look at what moves your new Pokémon actually knows. The name of the species is not a guarantee it already has the move you want."],
  ["Pikachu","[Leaves the lightning token in place and makes space for several different tokens.]"],
  ["Professor Oak","Battles and experience can help your team develop. There is no need to battle every creature you meet just to prove you are ready."],
  ["Brock","Try one ordinary encounter with your planned teammate and watch the move choices and HP changes."],
  ["Kit","Before a gym attempt, give your party a chance to heal rather than taking a collection of exhausted companions into the next challenge."],
  ["Pip","The important part is not winning an argument against Rock. It is understanding why one move works better than another."],
  ["Misty","We have covered quite a lot. The useful thing now might be deciding what to carry with you rather than learning another huge chart."],
  ["Professor Oak","HP is the current health of a Pokémon; if it reaches zero, that Pokémon faints and cannot fight until it is restored."],
  ["Pip","And PP tells me how many uses remain for that particular move. I sometimes forget to check the second number."],
  ["Brock","Pokémon Centers restore the team's health and move uses. Pewter has a center, so make use of it between attempts or before leaving town."],
  ["Misty","The party menu also helps you set which member is at the front. Think about the area and the moves your team has available."],
  ["Pip","In a battle, is switching Pokémon a normal thing to do or does it mean I chose badly?"],
  ["Professor Oak","Switching is normal, and generally takes a turn. It can be a good decision when you see a matchup you did not expect."],
  ["Kit","A little uncertainty is part of learning a new game. You can read what is happening before choosing the next action."],
  ["Pikachu","[Looks at the path leading away from the miniature town, then back towards the rest of the party.]"],
  ["Brock","When you are ready, see where the game's paths lead next. We will not predict your gym outcome here or tell you every later surprise."],
  ["Misty","You can speak to people in the towns, inspect the bag before travelling and enjoy finding things at your own pace."],
  ["Pip","I should also use the actual game's Save option from the Start menu when it is available, and check the confirmation."],
  ["Professor Oak","Yes. Emulator save states are another mechanism; they can be useful but are not automatically the same thing as the game's normal save."],
  ["Kit","The arcade station cannot see which town you reached, which Pokémon you caught or whether a save succeeded."],
  ["Pikachu","[Settles beside Pip's closed notebook, apparently ready for a real adventure.]"],
  ["Pip","So tonight, one small goal, one thing I learned, and a save I actually checked. That is enough to get started."]],"choices":[["Start from Pallet Town and learn by doing",[["Professor Oak","Open your own Yellow game deliberately and check the emulator's controls before trying to rush through the introduction."],["Pikachu","[Waves from beside the little sketch of Pallet Town.]"],["Kit","Choose one achievable goal, such as meeting your partner and learning how the battle menu feels."],["Misty","If you feel comfortable, follow the game's dialogue and find the next town rather than looking up the whole journey."],["Brock","Leave gym strategy for the point when it matters. There is no pressure to learn every type today."],["Pip","I will use the actual save menu when I stop and come back to this table whenever I want more help."]]],["Build a starter team and prepare for the gym",[["Brock","Before trying Pewter's gym, look for an early teammate with a useful move against Rock or Ground opponents."],["Professor Oak","Learn one new matchup through an ordinary battle, and do not assume an attack works because it is familiar."],["Misty","Watch HP and PP, and use the Pokémon Center before a challenging attempt."],["Pikachu","[Makes room in the party sketch for a different companion.]"],["Kit","If the attempt does not go your way, take a break, heal and choose what to change instead of repeating the same plan forever."],["Pip","I can learn how the team works without needing a perfect badge collection tonight."]]]]},
 {"id":"long-villains-closing-committee","groups":["mario","sonic","pokemon"],"titles":{"mario":["Super Mario World"],"sonic":["Sonic the Hedgehog 2"],"pokemon":["Pokémon Yellow"]},"title":"Bad Company: the closing committee","topic":"Extended crossover support meeting · losing gracefully, boundaries and making amends","pace":"long","longProgramme":true,"chapters":[{"title":"Opening the complaints folder","start":0},{"title":"A role is not the whole person","start":18},{"title":"The case of the damaged paper sign","start":36},{"title":"Putting the folder away","start":54}],"lines":[["Kit","Right. The closing committee has permission to borrow the lounge until the kettle switches off. We do not have permission to take it over."],
  ["Bowser","I would like that opening rule amended. I am accustomed to rooms that recognise an impressive entrance."],
  ["Dr. Robotnik","So am I. I have a prepared speech and a model diagram showing how an entrance could be substantially improved."],
  ["Jessie","Does it involve a red carpet? I requested one earlier and someone brought a bath mat."],
  ["James","It is a very nice bath mat. I have kept the receipt."],
  ["Kit","The committee is for talking about the evening after the performance is finished. It is not another performance with a prize."],
  ["Bowser","Then why has someone put my name under the complaints folder?"],
  ["Mica","So you know which chair you reserved. Nobody here has searched your actual game or collected a record of your mistakes."],
  ["Dr. Robotnik","I am prepared to dispute several mistakes that did not happen."],
  ["Jessie","Excellent. I would also like to deny anything that could make this a disappointing story about me."],
  ["Kit","That is not quite what we mean. Try describing one small frustration without making it everybody else's problem."],
  ["James","I had a cup of tea fall off my chair because my prepared introduction took up all the available space."],
  ["Bowser","A short introduction would have been a tactical improvement."],
  ["Dr. Robotnik","Or a much larger chair."],
  ["Mica","Or a side table, which has been next to the door the whole time."],
  ["Jessie","A side table does seem less dramatic than a new chair."],
  ["Kit","Dramatic is optional. Comfortable is the priority tonight."],
  ["James","I will put the speech on the table and make room for the tea."],
  ["Bowser","Suppose someone only expects me to turn up when there is a particularly difficult challenge. Is there anything left to talk about after closing?"],
  ["Kit","You can choose what you want to do when somebody is not expecting a performance from you."],
  ["Dr. Robotnik","But a person with an impressive plan should not simply abandon all impressive plans."],
  ["Mica","Nobody said they should. Just leave the plans on the shelves when other visitors come here to relax."],
  ["Jessie","Sometimes I turn up to a perfectly good conversation expecting it to be a contest for the best entrance."],
  ["James","And I expect everyone else to understand the plan we discussed on the way there, even though they were not with us."],
  ["Kit","That is a useful thing to notice. A new person does not automatically know the role you were expecting them to play."],
  ["Bowser","A visitor came to the station yesterday and asked whether there was anything to do that did not involve a challenge."],
  ["Mica","There are chairs, a café, a cinema and the workshop. None of those requires someone to prove their worth."],
  ["Dr. Robotnik","The workshop does sound like the sort of place where my talents could be appreciated."],
  ["Tess","It is also the sort of place where everyone asks before moving someone else's model."],
  ["Dr. Robotnik","I was about to say I could redesign the whole room around an ingenious improvement."],
  ["Tess","You can propose one idea to the people who use it. They may choose a different way."],
  ["Jessie","And if they do not choose our idea, they are not necessarily rejecting us as people?"],
  ["Kit","Precisely. You can dislike a decision without turning the person making it into an enemy."],
  ["James","We could leave the model alone tonight and ask when the workshop actually needs help."],
  ["Bowser","I am beginning to see the advantage of a chair that is just a chair."],
  ["Mica","Have another cup. Nobody needs you to become the central event."],
  ["Tess","Since we are talking about choices, somebody moved this paper direction sign without asking. Its corner tore."],
  ["Dr. Robotnik","Before anyone makes an accusation, I would like to explain that my design had several advantages."],
  ["Bowser","Did it tell the visitors where the lounge was?"],
  ["Dr. Robotnik","It told them two more efficient routes to a model project that had not been agreed."],
  ["Jessie","So the original sign was better for the person simply trying to find a drink."],
  ["James","And now there is a tear in it. We can discuss the idea after the sign has been put right."],
  ["Kit","Good. What is a useful acknowledgement of the actual problem?"],
  ["Dr. Robotnik","I moved it without permission. The corner tore. People could have been confused by what I put in its place."],
  ["Tess","That describes it clearly. I do not need a fifteen-minute explanation of why the redesigned arrow was clever."],
  ["Bowser","Could we replace the sign with a larger, more magnificent one?"],
  ["Mica","Ask what is needed first. A small repair may make the existing sign perfectly useful again."],
  ["Jessie","I can offer some spare paper, but I will not tape anything over the original until Tess agrees."],
  ["James","I can put the proper sign back on the workshop table while we wait."],
  ["Dr. Robotnik","I will ask before I move it, even if I have an excellent alternative."],
  ["Tess","That would be appreciated. We can talk about improvements at the next workshop session."],
  ["Kit","Making amends means taking responsibility for what happened, agreeing on a helpful repair, and not demanding immediate praise for it."],
  ["Bowser","I could learn to do that without making a solemn announcement to the entire station."],
  ["Mica","That might be the most impressive thing anyone has done at this table tonight."],
  ["Pikachu","[Arrives at the lounge doorway and looks at the five crowded chairs.]"],
  ["Jessie","There appears to be a visitor. We had better leave the aisle clear."],
  ["James","I will move the speech folder, if the people next to it are finished with the papers."],
  ["Bowser","This meeting has been much less about winning an argument than I expected."],
  ["Dr. Robotnik","I have not presented my diagram of an entirely improved station. I am noticing that the current station works quite well."],
  ["Tess","You can bring one idea next time, if you ask first. A whole unrequested rebuild is not the same thing as helping."],
  ["Kit","Let's make one small plan before we finish. Something you will actually choose to do, rather than a promise to become a completely different person by tomorrow."],
  ["Jessie","I could arrive at one meeting without preparing how everyone is supposed to react when I come through the door."],
  ["James","I could ask whether someone wants advice before explaining our entire solution."],
  ["Bowser","I could let a visitor choose a straightforward activity instead of insisting it become a dramatic challenge."],
  ["Dr. Robotnik","I could finish the paper repair and leave the workshop changes for its actual owner to decide."],
  ["Pikachu","[Moves to the newly cleared path and sits by the empty side table.]"],
  ["Mica","Those are four useful little plans, and there is still enough room for a visitor."],
  ["Kit","A meeting is not a contest to see who has the most impressive apology or the best story."],
  ["James","Then I will not read out the minutes as though we have just won an award."],
  ["Jessie","Can we at least put a nice title on the folder?"],
  ["Bowser","The closing committee. No exclamation marks necessary."],
  ["Dr. Robotnik","I can tolerate that. But if the folder ever needs a new cover, I have ideas."]],"choices":[["Make one straightforward amends",[["Kit","Name the specific thing you did, without rewriting the whole story to make yourself look better."],["Dr. Robotnik","I moved the sign without asking. I can offer to repair the torn corner as agreed."],["Tess","And if someone prefers another way to repair it, listen to them."],["Jessie","I will not turn the apology into another speech about how important I am."],["Bowser","We can give people the room to accept or decline an offer."],["James","One useful repair is enough for a first step. We do not need the whole lounge to applaud."]]],["Set a boundary without making someone the enemy",[["Kit","Explain what you can offer and what you would rather not do tonight."],["Bowser","I can sit at the table without making every visit into a challenge. If I want a challenge later, I can choose one then."],["Jessie","If somebody declines my idea, I can accept the answer instead of asking again until they agree."],["Dr. Robotnik","I can keep a spare plan in the folder. It does not have to be imposed on the workshop."],["Mica","The visitor is allowed to choose their own evening, and so are you."],["James","Then the committee can finish quietly, with room for us to do it better next time."]]]]}
,...((typeof gtaGuestScenes!=='undefined')?gtaGuestScenes:[])
].map(q=>Object.freeze(q)))
const guestSpeakerGroup=Object.freeze({'Mario':'mario','Sonic':'sonic','Pikachu':'pokemon','Pac-Man':'pacman','Link':'zelda','Ryu':'streetfighter','Donkey Kong':'donkeykong','Kirby':'kirby','X':'megaman','Wario':'warioware','Huang Lee':'gta','Victor Vance':'gta','Professor Oak':'pokemon','Brock':'pokemon','Misty':'pokemon','Luigi':'mario','Yoshi':'mario','Tails':'sonic','Diddy Kong':'donkeykong','Bowser':'mario','Dr. Robotnik':'sonic','Jessie':'pokemon','James':'pokemon'})
function guestActiveCabinets(){
 // Fail closed until the actual curated module and socket roster are loaded.
 if(typeof curatedFileMatch!=='function'||typeof curatedMatch!=='function'||typeof curatedTitleName!=='function'||typeof getPowerRoms!=='function'||typeof profileFor!=='function')return []
 const result=[],seen=new Set(),roster=getPowerRoms()
 if(!Array.isArray(roster))return result
 for(const entry of roster){
  if(!Array.isArray(entry)||typeof entry[0]!=='string'||seen.has(entry[0]))continue
  const p=profileFor(entry[0]);if(!p||p.id!==entry[0]||p.readable!==true||typeof p.grantRevision!=='string'||!p.grantRevision)continue
  const hit=curatedFileMatch(p),row=curatedMatch(p);if(!hit||!Number.isSafeInteger(p.size)||p.size<=0||p.size!==hit.file.size||!row||row.id!==hit.group.id||!guestGroups.includes(row.id))continue
  if(row.id==='gta'&&(typeof GTAGuest==='undefined'||!GTAGuest.match(p)))continue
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
// A meeting must retain the exact cabinet documents selected at admission.
// Do not silently replace a revoked/relinked cabinet with its franchise fallback.
function guestCabinetFingerprint(c){
 const p=c.profile
 return JSON.stringify([p.id,p.grantRevision,p.source||'document',p.file,p.size,c.row.id,c.title])
}
function guestFreezeCabinets(cabins){
 return Object.freeze(Object.fromEntries(Object.entries(cabins).map(([group,c])=>[group,guestCabinetFingerprint(c)])))
}
function guestFrozenCabinets(frozen){
 const all=guestActiveCabinets(),selected={}
 for(const [group,fingerprint] of Object.entries(frozen)){
  const c=all.find(q=>q.row.id===group&&guestCabinetFingerprint(q)===fingerprint)
  if(!c)return null
  selected[group]=c
 }
 return selected
}
function guestAvailableScenes(preferredId=null){return guestScenes.filter(scene=>guestSceneCabinets(scene,preferredId))}
function guestDuration(scene,branch=null){
 const count=scene.lines.length+(branch!==null?scene.choices[branch]?.[1]?.length||0:0)
 return count*guestPace[scene.pace]
}
function guestTime(ms){const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function guestChapters(scene){
 if(!scene?.longProgramme||!Array.isArray(scene.chapters)||scene.chapters.length<2||scene.chapters.length>12)return []
 const rows=scene.chapters
 if(rows[0].start!==0||rows.some((c,i)=>!c||typeof c.title!=='string'||!c.title||!Number.isSafeInteger(c.start)||c.start<0||c.start>=scene.lines.length||(i>0&&c.start<=rows[i-1].start)))return []
 return rows.map((c,i)=>({title:c.title,start:c.start,end:rows[i+1]?.start??scene.lines.length,number:i+1}))
}
function guestChapterAt(scene,index){return guestChapters(scene).find(c=>index>=c.start&&index<c.end)||null}
function guestChapterDetails(scene,launch,inside=false){
 const chapters=guestChapters(scene)
 if(!chapters.length)return
 const box=add('details','');box.id=inside?'guest-replay-chapters':'guest-chapter-selection'
 const summary=add('summary',inside?'Jump to a chapter (manual reading)':'Join a chapter · on-demand replay',box)
 summary.style.cssText='box-sizing:border-box;min-height:44px;padding:10px 6px;cursor:pointer'
 add('p',inside?'Jumping restarts that chapter in manual-caption mode. Existing audio and auto playback stop.':'Start at an exact authored chapter, or play from the beginning. This is an on-demand replay, not live attendance.',box)
 for(const chapter of chapters){
  const group=add('div','',box);group.style.cssText='border-top:1px solid #68728d66;padding:8px 0;overflow-wrap:anywhere'
  add('b','Chapter '+chapter.number+' · '+chapter.title,group)
  add('small',guestTime(chapter.start*guestPace[scene.pace])+'–'+guestTime(chapter.end*guestPace[scene.pace])+' · '+(chapter.end-chapter.start)+' captions',group).style.display='block'
  const manual=add('button',(inside?'Jump to chapter ':'Read chapter ')+chapter.number+' · '+chapter.title,group)
  manual.dataset.guestChapter=String(chapter.start);manual.onclick=()=>launch('manual',chapter.start)
  if(!inside){const auto=add('button','Auto chapter '+chapter.number+' · '+chapter.title,group);auto.dataset.guestChapter=String(chapter.start);auto.onclick=()=>launch('auto',chapter.start)}
 }
}
function guestReplayChanged(preferredId=null){
 guestClear();panel('Guest meeting unavailable')
 add('p','The exact selected cabinet changed, became inactive or is no longer readable. Select the programme again; no replacement cabinet was substituted.')
 btn('Back to guest meetings',()=>guestMeetingsMenu(preferredId))
}
let currentGuestStory=null
function guestClear(){currentGuestStory=null}
function guestStoryCaption(){return currentGuestStory?.current()||null}
function guestRefreshRoster(){if(typeof refresh==='function')refresh()}
function guestMeetingsMenu(preferredId=null){
 guestClear();guestRefreshRoster()
 panel('Guest meetings')
 add('p','Original fictional fan-written conversations with visitors from your active curated local cabinets. No bundled official recordings or game images; an explicitly verified local sprite may appear. No emulator results. Nothing happens inside the games.')
 const matches=guestActiveCabinets(),scenes=guestAvailableScenes(preferredId)
 if(preferredId&&matches.some(c=>c.profile.id===preferredId&&c.row.id==='gta'))add('p','Optional Lounge visitors are original artistic 3D wardrobe interpretations, not official game models or verified likenesses. Fictional captions are separate from any user-assigned local media.')
 if(typeof guestAudioManager==='function')btn('Manage saved guest audio',guestAudioManager)
 if(preferredId&&!matches.some(c=>c.profile.id===preferredId)){add('p','That cabinet is not currently linked, readable and active.');btn('All guest meetings',()=>guestMeetingsMenu());btn('Game vault',library);return}
 if(!scenes.length){add('p','No suitable active curated cabinet yet. Link and activate a matching game from your own local files.');btn('Game vault',library);return}
 add('p',scenes.length+' available conversations · '+new Set(matches.map(c=>c.row.id)).size+' active guest groups')
 if(preferredId)btn('All guest meetings',()=>guestMeetingsMenu())
 if(scenes.some(s=>s.longProgramme))add('small','Extended guest programmes are on-demand chapter replays; they are not scheduled live attendance slots.')
 for(const scene of [...scenes.filter(s=>s.guide),...scenes.filter(s=>s.longProgramme&&!s.guide),...scenes.filter(s=>!s.guide&&!s.longProgramme)]){
  const b=btn(scene.title+' · '+guestTime(guestDuration(scene)),()=>guestStoryDetails(scene.id,preferredId))
  b.dataset.guestScene=scene.id
  add('small',scene.topic+' · '+scene.groups.map(g=>matches.find(c=>c.row.id===g)?.row.name||g).join(' + ')+(scene.longProgramme?' · on-demand replay · '+guestChapters(scene).length+' chapters':'')+(scene.choices.length?' · two optional advice endings':' · no branching ending'))
 }
 btn('Game vault',library)
 if(typeof v06GuestPolishMenu==='function')v06GuestPolishMenu(scenes,matches)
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
 if(scene.groups.includes('gta'))add('p','Fictional PSP visitor; text-only by default. Exact filename and recorded size/permission match; ISO contents and opening are not verified. Any separately assigned local media remains user-supplied, not authenticated official art or voice.')
 if(scene.guide)add('p','Optional beginner guide for this exact game. General tips appear in fictional station dialogue; nothing here reads or changes your game, save or emulator controls.')
 const detailFrozen=guestFreezeCabinets(cabins),detailToken=token
 function launch(mode,start=0){if(dlg.open&&token===detailToken)guestStartStory(id,mode,preferredId,start,detailFrozen)}
 if(scene.longProgramme){
  const chapters=guestChapters(scene)
  add('p','EXTENDED ON-DEMAND PROGRAMME · '+chapters.length+' chapters. '+guestTime(guestDuration(scene))+' for the complete base story; optional advice is read manually or explicitly played at its own pace. No scheduled attendance, emulator progress or official dialogue/audio is claimed.')
  if(scene.choices.length)add('p','Optional ending lengths: '+scene.choices.map(c=>guestTime(c[1].length*guestPace[scene.pace])).join(' / ')+'.')
 }
 btn('Read manually',()=>launch('manual')).className='go'
 btn('Play automatically',()=>launch('auto'))
 if(scene.longProgramme)guestChapterDetails(scene,launch)
 btn('Back to guest meetings',()=>guestMeetingsMenu(preferredId))
 if(typeof v06GuestPolishDetails==='function')v06GuestPolishDetails()
}
function guestStartStory(id,mode='manual',preferredId=null,startIndex=0,expectedFrozen=null){
 guestClear();guestRefreshRoster()
 const scene=guestScenes.find(q=>q.id===id),admitted=guestSceneCabinets(scene,preferredId)
 if(!['manual','auto'].includes(mode))return guestMeetingsMenu(preferredId)
 if(!admitted)return expectedFrozen?guestReplayChanged(preferredId):guestMeetingsMenu(preferredId)
 const frozen=guestFreezeCabinets(admitted)
 if(expectedFrozen&&(Object.keys(expectedFrozen).length!==Object.keys(frozen).length||Object.keys(frozen).some(k=>expectedFrozen[k]!==frozen[k])||!guestFrozenCabinets(expectedFrozen)))return guestReplayChanged(preferredId)
 if(startIndex!==0&&!guestChapters(scene).some(c=>c.start===startIndex))return guestMeetingsMenu(preferredId)
 let branch=null,index=startIndex,viewToken=-1,state=mode
 const audioSettings={mode:'manual',open:false}
 const session={
  hide(){if(valid()&&state==='auto'){state='paused';draw()}},
  id:scene.id,
  current(){if(!valid())return null;guestRefreshRoster();if(!guestFrozenCabinets(frozen))return null;const list=branch===null?scene.lines:scene.choices[branch][1];const line=list[index];return line?{speaker:line[0],text:line[1],index,branch}:null}
 }
 function valid(){return currentGuestStory===session&&viewToken===token&&dlg.open}
 function cancelled(){
  guestClear();panel('Guest meeting unavailable')
  add('p','An exact linked cabinet required for this fictional conversation changed, became inactive or is no longer readable. Playback stopped; no replacement cabinet was substituted.')
  btn('Back to guest meetings',()=>guestMeetingsMenu(preferredId))
 }
 function draw(){
  guestRefreshRoster();const cabins=guestFrozenCabinets(frozen)
  if(!cabins)return cancelled()
  const viewFocus=typeof v06GuestFocusCapture==='function'?v06GuestFocusCapture():null
  currentGuestStory=session;panel(scene.title);viewToken=token
  const list=branch===null?scene.lines:scene.choices[branch][1],item=list[index]
  add('small','FICTIONAL GUEST STORY · '+(branch===null?'SCENE':'ADVICE ENDING')+' · CAPTION '+(index+1)+' / '+list.length)
  if(scene.longProgramme){
   const chapter=branch===null?guestChapterAt(scene,index):null
   const label=chapter?'CHAPTER '+chapter.number+' / '+guestChapters(scene).length+' · '+chapter.title+' · '+(index-chapter.start+1)+' / '+(chapter.end-chapter.start):'OPTIONAL ADVICE ENDING · after the final chapter'
   add('small',label).id='guest-chapter-status'
  }
  const speaker=add('b',item[0]);speaker.id='guest-speaker'
  const portraitHost=add('div','');portraitHost.id='guest-portrait';portraitHost.style.cssText='min-height:0;max-width:100%;overflow:hidden'
  // Optional local sprite assignment by exact active cabinet and speaker, not a bundled portrait.
  const group=guestSpeakerGroup[item[0]],c=group&&cabins[group]
  if(c&&typeof guestPortrait==='function'){try{guestPortrait(c.profile.id,item[0],portraitHost)}catch(_){portraitHost.replaceChildren()}}
  const caption=add('p',item[1]);caption.id='guest-caption';caption.style.fontSize='clamp(1rem,2vw,1.15rem)'
  const status=add('small',state==='auto'?'AUTO · '+guestTime((list.length-index)*guestPace[scene.pace])+' paced remaining':state==='paused'?'PAUSED · resume restarts this caption':'MANUAL · read at your pace');status.id='guest-status'
  if(index>0)btn('Previous caption',()=>advance(-1))
  if(branch!==null&&index===0)btn('Back to advice choice',()=>{if(valid()){branch=null;index=scene.lines.length-1;state='manual';draw()}})
  const finalChoice=branch===null&&index===list.length-1&&scene.choices.length
  // Long programmes honour the full final caption pace before offering advice.
  // Legacy short scenes retain their original immediate-choice behaviour.
  const deferChoice=scene.longProgramme&&finalChoice&&state!=='manual'
  if(index+1<list.length)btn('Next caption →',()=>advance(1)).className='go'
  else if(finalChoice){
   if(deferChoice)btn('Show advice choices now',()=>setMode('manual')).className='go'
   else{
    // The optional advice ending always begins manually unless a visitor
    // explicitly resumes auto after choosing it.
    state='manual';status.textContent='CHOOSE AN ENDING · auto stopped'
    for(let i=0;i<scene.choices.length;i++)btn(scene.choices[i][0],()=>choose(i))
    btn('Finish without advice',finish)
   }
  }else btn('Finish meeting',finish).className='go'
  if(!finalChoice||deferChoice){
   if(state==='auto')btn('Pause auto',()=>setMode('paused'))
   else btn(state==='paused'?'Resume auto':'Start auto',()=>setMode('auto'))
   if(state!=='manual')btn('Switch to manual',()=>setMode('manual'))
  }
  btn('Leave meeting',()=>guestMeetingsMenu(preferredId))
  if(scene.longProgramme)guestChapterDetails(scene,(_mode,start)=>{
   if(!valid()||!guestChapters(scene).some(c=>c.start===start))return
   guestRefreshRoster();if(!guestFrozenCabinets(frozen))return cancelled()
   branch=null;index=start;state='manual';draw()
  },true)
  if(typeof guestAudioControls==='function')guestAudioControls({scene,branch,index,item,frozen,settings:audioSettings,auto:state==='auto',valid,checkLink(cancelOnStale=true){if(!valid())return false;guestRefreshRoster();if(!guestFrozenCabinets(frozen)){if(cancelOnStale)cancelled();return false}return true}})
  if(typeof v06GuestPolishPlayer==='function')v06GuestPolishPlayer(viewFocus)
  if(state==='auto'&&!document.hidden)active=setTimeout(()=>{if(valid()&&state==='auto'&&!document.hidden)advance(1)},guestPace[scene.pace])
 }
 function choose(i){
  if(!valid()||branch!==null||index!==scene.lines.length-1||!scene.choices[i])return
  guestRefreshRoster();if(!guestFrozenCabinets(frozen))return cancelled()
  branch=i;index=0;state='manual';draw()
 }
 function setMode(m){if(!valid())return;state=m;draw()}
 function finish(){
  if(!valid())return
  guestRefreshRoster();if(!guestFrozenCabinets(frozen))return cancelled()
  guestClear();panel('Guest meeting finished')
  add('p',scene.title+' has ended. No audio or background playback remains.')
  btn('Choose another guest meeting',()=>guestMeetingsMenu(preferredId)).className='go'
 }
 function advance(step){
  if(!valid())return
  guestRefreshRoster();if(!guestFrozenCabinets(frozen))return cancelled()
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
