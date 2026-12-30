'use strict'
// Original fictional indoor activities. No wagering, real electrical work,
// ROM execution, commercial media or external services. Every turn is voluntary.
const PowerActivities=(()=>{
 const REWARDS=Object.freeze({darts:2,quiz:2,domino:2,cinema:2,workshop:3});
 function day(now=Date.now()){
  if(typeof StationUKClock!=='undefined')return StationUKClock.dayKey(now);
  const d=new Date(now);return Number.isFinite(+d)?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):'1970-01-01';
 }
 function hash(text){let h=2166136261;for(const c of String(text).slice(0,256)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
 function shuffled(source,seed){
  const a=source.slice();let n=hash(seed)||1;
  for(let i=a.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;let j=n%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a;
 }
 function stamp(kind,date){return Object.hasOwn(REWARDS,kind)&&/^\d{4}-\d{2}-\d{2}$/.test(date)?'power-'+kind+'-'+date:''}
 function darts(date){return {target:[40,56,72,84,96,120][hash(date+'|darts')%6],throws:[],total:0,done:false,won:false}}
 function dartScore(sector,multiplier){
  if(!Number.isInteger(sector)||!Number.isInteger(multiplier)||multiplier<1||multiplier>3)return null;
  if(sector===0)return multiplier===1?0:null;
  if(sector===25)return multiplier<=2?25*multiplier:null;
  return sector>=1&&sector<=20?sector*multiplier:null;
 }
 function throwDart(state,sector,multiplier){
  const n=dartScore(sector,multiplier);if(state.done||n===null||state.throws.length>=3)return state;
  const throws=[...state.throws,{sector,multiplier,score:n}],total=state.total+n,won=total===state.target;
  return {...state,throws,total,won,done:won||total>state.target||throws.length===3};
 }
 const QUESTION_BANK=Object.freeze([
  {q:'What is a double 18 worth in standard darts?',a:['18','36','54','40'],correct:1,why:'Double multiplies the numbered sector by two.'},
  {q:'How many bits make one byte?',a:['4','6','8','16'],correct:2,why:'A byte has eight bits.'},
  {q:'One dozen plus half a dozen is how many?',a:['12','16','18','24'],correct:2,why:'Twelve plus six is eighteen.'},
  {q:'Which shape has six sides?',a:['Pentagon','Octagon','Hexagon','Triangle'],correct:2,why:'A hexagon has six sides.'},
  {q:'What is seven times eight?',a:['48','54','56','64'],correct:2,why:'Seven groups of eight make fifty-six.'},
  {q:'Which direction is opposite east?',a:['North','South','West','Up'],correct:2,why:'West is the opposite compass direction.'},
  {q:'Which planet is nicknamed the Red Planet?',a:['Mercury','Mars','Jupiter','Neptune'],correct:1,why:'Iron-rich dust gives Mars its reddish appearance.'},
  {q:'What is the usual freezing point of pure water at standard pressure?',a:['0°C','10°C','32°C','100°C'],correct:0,why:'Pure water normally freezes at zero degrees Celsius.'},
  {q:'How many degrees are in a right angle?',a:['45','60','90','180'],correct:2,why:'A quarter-turn is ninety degrees.'},
  {q:'The binary number 1010 represents which decimal number?',a:['5','8','10','12'],correct:2,why:'Eight plus two equals ten.'},
  {q:'Which is the only even number here?',a:['17','22','35','49'],correct:1,why:'Twenty-two is divisible by two.'},
  {q:'In flat-plane geometry, the angles inside a triangle add up to?',a:['90°','180°','270°','360°'],correct:1,why:'The sum is one hundred and eighty degrees.'}
 ]);
 function quiz(date){return {questions:shuffled(QUESTION_BANK,date+'|quiz').slice(0,5).map((q,i)=>{
  const order=shuffled(q.a.map((_,i)=>i),date+'|answers|'+i);
  return {q:q.q,a:order.map(j=>q.a[j]),correct:order.indexOf(q.correct),why:q.why};
 }),index:0,score:0,answer:null,done:false,won:false}}
 function answerQuiz(state,index){
  if(state.done||state.answer!==null||!Number.isInteger(index)||index<0||index>3)return state;
  return {...state,answer:index,score:state.score+Number(index===state.questions[state.index].correct)};
 }
 function nextQuiz(state){
  if(state.done||state.answer===null)return state;
  if(state.index===state.questions.length-1)return {...state,done:true,won:state.score>=4};
  return {...state,index:state.index+1,answer:null};
 }
 // A small domino path has a loop at the middle connector: taking the final
 // domino too early leaves a dead end. There is no bet or chance-based reward.
 function domino(date){
  const [a,b,c,d,e,f]=shuffled([1,2,3,4,5,6],date+'|pips');
  const source=[[a,b],[b,c],[c,d],[d,b],[b,e],[e,f]];
  const tiles=shuffled(source,date+'|tiles').map((pair,i)=>(hash(date+'|flip|'+i)%2?pair.slice().reverse():pair.slice()));
  return {tiles,start:a,finish:f,exposed:a,used:[],chain:[],done:false,won:false};
 }
 function dominoLegal(state,index){
  return !state.done&&Number.isInteger(index)&&index>=0&&index<state.tiles.length&&!state.used.includes(index)&&state.tiles[index].includes(state.exposed);
 }
 function placeDomino(state,index){
  if(!dominoLegal(state,index))return state;
  const tile=state.tiles[index],next=tile[0]===state.exposed?tile[1]:tile[0],used=[...state.used,index],chain=[...state.chain,[state.exposed,next]];
  const won=used.length===state.tiles.length&&next===state.finish,dead=!state.tiles.some((tile,i)=>!used.includes(i)&&tile.includes(next));
  return {...state,exposed:next,used,chain,done:won||dead,won};
 }
 function undoDomino(state){
  if(!state.used.length||state.won)return state;
  const used=state.used.slice(0,-1),chain=state.chain.slice(0,-1);
  return {...state,used,chain,exposed:chain.length?chain.at(-1)[1]:state.start,done:false,won:false};
 }
 const REEL=Object.freeze([
  Object.freeze({title:'Opening slate · A brighter shift',caption:'Before the station doors opened, a small line of lights appeared along the Power Strip. Kit put an original handwritten welcome card beside the first cabinet.'}),
  Object.freeze({title:'Report from the lounge',caption:'Rook wanted the newcomers to have somewhere to sit, so the lounge offered a quiet table, a quiz and a few friendly practice darts. Nobody needed to prove anything.'}),
  Object.freeze({title:'A choice for the evening',caption:'A fictional signal faded on the newsreel projector. Who should the station ask first: the patient folks at the workshop, or the residents sharing stories in the lounge?'}),
  Object.freeze({title:'The signal returns',caption:'The station listened, made room for a second opinion and found a new way forward.'}),
  Object.freeze({title:'Closing slate · Everyone welcome',caption:'The screens lit again. The arcade, lounge, cinema and workshop could share one district without anyone having to spend the whole night walking.'})
 ]);
 function cinema(){return {frame:0,seen:[0],choice:null,done:false,won:false}}
 function reelChoice(state,choice){
  if(state.done||state.frame!==2||!['workshop','lounge'].includes(choice)||state.choice!==null)return state;
  return {...state,choice};
 }
 function reelStep(state,delta){
  if(state.done||![1,-1].includes(delta))return state;
  if(delta===1&&state.frame===2&&!state.choice)return state;
  const frame=state.frame+delta;if(frame<0||frame>=REEL.length)return state;
  return {...state,frame,seen:state.seen.includes(frame)?state.seen:[...state.seen,frame]};
 }
 function reelFinish(state){
  if(state.done||state.frame!==REEL.length-1||state.seen.length!==REEL.length||!state.choice)return state;
  return {...state,done:true,won:true};
 }
 function reelCaption(state){
  if(state.frame===3&&state.choice==='workshop')return 'Bolt invited Kit to the story console. They checked the imaginary route together and asked the lounge to test the next reel.';
  if(state.frame===3&&state.choice==='lounge')return 'Rook gathered the table. Each resident offered an idea, and together they asked Bolt to reconnect the fictional signal.';
  return REEL[state.frame].caption;
 }
 const SIDE=5;
 function transform(index,mode){
  let row=Math.floor(index/SIDE),col=index%SIDE;
  if(mode>=4)col=SIDE-1-col;
  for(let i=0;i<mode%4;i++)[row,col]=[col,SIDE-1-row];
  return row*SIDE+col;
 }
 function cable(date){
  const mode=hash(date+'|workshop')%8,t=i=>transform(i,mode),start=t(0);
  return {side:SIDE,start,end:t(24),relays:[t(6),t(18)],blocked:[2,7,8,16,17,22].map(t),path:[start],budget:10,done:false,won:false};
 }
 function cableLegal(state,index){
  if(state.done||state.path.length>state.budget||!Number.isInteger(index)||index<0||index>=SIDE*SIDE||state.blocked.includes(index)||state.path.includes(index))return false;
  const last=state.path.at(-1),adjacent=Math.abs(Math.floor(last/SIDE)-Math.floor(index/SIDE))+Math.abs(last%SIDE-index%SIDE)===1;
  if(!adjacent)return false;
  if(index===state.relays[1]&&!state.path.includes(state.relays[0]))return false;
  if(index===state.end&&!state.relays.every(i=>state.path.includes(i)))return false;
  return true;
 }
 function cableStep(state,index){
  if(!cableLegal(state,index))return state;
  const path=[...state.path,index],won=index===state.end;
  const next={...state,path,won,done:won};
  if(!won&&!Array.from({length:SIDE*SIDE},(_,i)=>i).some(i=>cableLegal(next,i)))next.done=true;
  return next;
 }
 function cableUndo(state){
  if(state.path.length<=1||state.won)return state;
  return {...state,path:state.path.slice(0,-1),done:false,won:false};
 }
 return Object.freeze({REWARDS,day,hash,stamp,darts,dartScore,throwDart,quiz,answerQuiz,nextQuiz,domino,dominoLegal,placeDomino,undoDomino,REEL,cinema,reelChoice,reelStep,reelFinish,reelCaption,cable,cableLegal,cableStep,cableUndo});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PowerActivities;

// UI panels share the existing dialog, focus navigation and ledger. No activity
// can award merely by visiting, and all state updates are explicit button turns.
function powerDailyText(kind,date){
 const id=PowerActivities.stamp(kind,date);
 return Array.isArray(save.stamps)&&save.stamps.includes(id)?'Today’s tickets already collected · replay for fun.':'Finish today’s challenge to earn '+PowerActivities.REWARDS[kind]+' station tickets.';
}
function powerComplete(kind,date,success){
 if(!success)return 'Not completed yet.';
 if(date!==PowerActivities.day())return 'The local day changed. Start today’s challenge for today’s tickets.';
 const id=PowerActivities.stamp(kind,date);
 if(!id||!Array.isArray(save.stamps))return 'Station records are unavailable.';
 const already=save.stamps.includes(id);
 if(!already)award(id,'Daily '+({darts:'darts target',quiz:'quiz',domino:'table chain',cinema:'newsreel',workshop:'cable route'}[kind])+' complete',PowerActivities.REWARDS[kind]);
 return already?'Completed again · today’s tickets were already collected.':'Completed · '+PowerActivities.REWARDS[kind]+' station tickets earned.';
}
function powerSelect(label,options){
 add('small',label);const s=add('select','');s.setAttribute('aria-label',label);
 s.style.cssText='display:block;box-sizing:border-box;width:100%;max-width:100%;min-height:44px;margin:6px 0 12px;padding:8px;background:#232843;color:inherit;border:1px solid #757893;border-radius:9px;font:inherit';
 for(const item of options){const o=add('option',item[1],s);o.value=String(item[0]);}
 return s;
}
function powerStatus(root=body){
 const e=add('p','',root);e.setAttribute('role','status');e.setAttribute('aria-live','polite');
 e.style.cssText='border-left:3px solid #ffce82;padding:0 10px;min-height:2.5em;color:#fff3ce;overflow-wrap:anywhere';
 return e;
}
function powerButton(label,fn,root=body){const b=add('button',label,root);b.type='button';b.onclick=fn;return b;}
function powerLounge(){
 panel('Off-Duty Lounge');
 add('small','ORIGINAL STATION PUB · NO WAGERING');
 add('p','Take a seat and play an indoor challenge. There is no entry cost, stake, real money or lost ticket.');
 btn('Darts · three-dart target',powerDarts).className='go';
 btn('Five-question pub quiz',powerQuiz);
 btn('Domino table chain',powerDomino);
 if(typeof arcadeMenu==='function')btn('Arcade challenges',arcadeMenu);
 if(typeof guestMeetingsMenu==='function')btn('Meet visiting game characters',guestMeetingsMenu);
 if(typeof gtaGuestMenu==='function')btn('GTA visiting guests · optional',gtaGuestMenu);
 if(typeof guestAgendaMenu==='function')btn('Guest timetable',()=>guestAgendaMenu());
 if(typeof appendDistrictSessions==='function')appendDistrictSessions(9);
}
function powerDarts(){
 const P=PowerActivities,date=P.day();let state=P.darts(date);
 panel('Lounge · Three-dart target');const id=token;
 add('p','Choose a numbered sector and single, double or triple. Reach the exact daily target in up to three throws. This is a score puzzle, not a wager.');
 const record=add('small',powerDailyText('darts',date));
 const target=add('h3','');const list=add('p','');
 const sector=powerSelect('Aim at a sector',[[0,'Miss · 0'],...Array.from({length:20},(_,i)=>[i+1,String(i+1)]),[25,'Bull · 25']]);sector.value='20';
 const multiplier=powerSelect('Ring',[[1,'Single'],[2,'Double'],[3,'Triple']]);
 const status=powerStatus();const active=()=>dlg.open&&id===token;
 function validRings(){
  const n=Number(sector.value);multiplier.options[1].disabled=n===0;multiplier.options[2].disabled=n===0||n===25;
  if(multiplier.options[multiplier.selectedIndex]?.disabled)multiplier.value='1';
 }
 sector.addEventListener('change',validRings);validRings();
 const throwButton=btn('Throw dart',()=>{
  if(!active()||state.done)return;
  const next=P.throwDart(state,Number(sector.value),Number(multiplier.value));
  if(next===state){status.textContent='Choose a valid sector and ring.';return}
  state=next;render();
 });throwButton.className='go';
 btn('Reset attempt',()=>{if(!active())return;state=P.darts(date);render();});
 btn('Back to lounge',powerLounge);
 function render(){
  target.textContent='Target '+state.target+' · '+state.total+' scored · '+(3-state.throws.length)+' darts left';
  list.textContent=state.throws.length?state.throws.map((d,i)=>'Dart '+(i+1)+': '+d.score).join('  /  '):'No throws yet.';
  throwButton.disabled=state.done;sector.disabled=state.done;multiplier.disabled=state.done;
  if(state.done){status.textContent=state.won?powerComplete('darts',date,true):state.total>state.target?'Over the target. Reset and try again.':'Three throws complete. Reset to try again.';record.textContent=powerDailyText('darts',date);}
  else status.textContent=(state.target-state.total)+' points needed. Choose your next throw.';
 }
 render();
}
function powerQuiz(){
 const P=PowerActivities,date=P.day();let state=P.quiz(date);
 panel('Lounge · Five-question quiz');const id=token,active=()=>dlg.open&&id===token;
 add('p','Five original general-knowledge questions. Score at least four out of five for today’s ticket reward. No stake or time limit.');
 const record=add('small',powerDailyText('quiz',date));const q=add('h3','');const answers=add('div','');
 answers.style.cssText='display:grid;gap:5px;grid-template-columns:repeat(auto-fit,minmax(min(100%,126px),1fr))';
 const buttons=Array.from({length:4},(_,i)=>{
  const b=add('button','',answers);b.style.cssText='min-width:0;margin:0;width:100%;min-height:44px;text-align:left';
  b.onclick=()=>{if(!active()||state.done)return;const next=P.answerQuiz(state,i);if(next===state)return;state=next;render();nextButton.focus({preventScroll:true});};return b;
 });
 const status=powerStatus();const nextButton=btn('Next question',()=>{if(!active()||state.done)return;const next=P.nextQuiz(state);if(next===state)return;state=next;render();if(!state.done)buttons[0].focus({preventScroll:true});});nextButton.className='go';
 btn('Restart quiz',()=>{if(!active())return;state=P.quiz(date);render();});
 btn('Back to lounge',powerLounge);
 function render(){
  if(state.done){
   q.textContent='Final score: '+state.score+'/5';buttons.forEach(b=>b.disabled=true);nextButton.disabled=true;
   status.textContent=state.won?powerComplete('quiz',date,true):'Not quite. Four correct answers complete the daily quiz. Try again.';
   record.textContent=powerDailyText('quiz',date);return;
  }
  const current=state.questions[state.index];q.textContent=(state.index+1)+'/5 · '+current.q;
  buttons.forEach((b,i)=>{b.textContent=current.a[i];b.disabled=state.answer!==null;b.style.borderColor=state.answer!==null&&i===current.correct?'#91ffdb':'#757893';});
  nextButton.textContent=state.index===4?'Finish quiz':'Next question';nextButton.disabled=state.answer===null;
  status.textContent=state.answer===null?'Score '+state.score+' · choose one answer.':(state.answer===current.correct?'Correct. ':'Not quite. ')+current.why;
 }
 render();
}
function powerDomino(){
 const P=PowerActivities,date=P.day();let state=P.domino(date);
 panel('Lounge · Domino table chain');const id=token,active=()=>dlg.open&&id===token;
 add('p','Use all six dominoes to connect the start pip to the final pip. A matching domino turns automatically. Taking an ending tile too early can create a dead end; undo and try another path.');
 const record=add('small',powerDailyText('domino',date));const chain=add('h3','');
 const row=add('div','');row.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px';
 const tiles=state.tiles.map((pair,i)=>{
  const b=add('button','',row);b.style.cssText='font-family:monospace;white-space:normal;margin:0;min-height:52px;min-width:0;width:100%';
  b.onclick=()=>{if(!active()||state.won)return;const next=P.placeDomino(state,i);if(next===state){status.textContent='That domino does not join the exposed pip.';return}state=next;render();};return b;
 });
 const status=powerStatus();const undo=btn('Undo last domino',()=>{if(!active())return;state=P.undoDomino(state);render();});
 btn('Reset table',()=>{if(!active())return;state=P.domino(date);render();});
 btn('Back to lounge',powerLounge);
 function render(){
  chain.textContent='Start '+state.start+' → exposed '+state.exposed+' → finish '+state.finish+' · '+state.used.length+'/6';
  tiles.forEach((b,i)=>{const pair=state.tiles[i];b.textContent=state.used.includes(i)?'✓ '+pair.join(' │ '):pair.join(' │ ');b.disabled=state.used.includes(i)||state.won;b.setAttribute('aria-label','Domino '+pair[0]+' and '+pair[1]+(state.used.includes(i)?', placed':''));});
  undo.disabled=!state.used.length||state.won;
  status.textContent=state.won?powerComplete('domino',date,true):state.done?'Dead end. Undo the last tile or reset the table.':'Find a tile matching pip '+state.exposed+'.';
  record.textContent=powerDailyText('domino',date);
 }
 render();
}
function powerReelArt(canvas,frame,choice){
 if(typeof canvas.getContext!=='function')return;
 const c=canvas.getContext('2d');if(!c)return;
 const w=canvas.width,h=canvas.height;const fills=['#1b2440','#302b42','#25324a','#263c3e','#1f2942'];
 c.fillStyle='#111528';c.fillRect(0,0,w,h);c.fillStyle=fills[frame];c.fillRect(11,11,w-22,h-22);
 c.fillStyle='#575d7a';for(let i=8;i<w-8;i+=16){c.fillRect(i,3,10,4);c.fillRect(i,h-7,10,4)}
 c.fillStyle='#ffce82';c.font='bold 9px monospace';c.fillText('NIGHTSHIFT   •   REEL '+(frame+1),18,24);
 if(frame===0||frame===4){
  for(let i=0;i<5;i++){let x=22+i*54;c.fillStyle='#13182e';c.fillRect(x,39,44,70);c.fillStyle=['#91ffdb','#c4adff','#ffce82','#e58baf','#91ffdb'][i];c.fillRect(x+2,41,40,5);c.fillRect(x+5,53,34,28);c.fillStyle='#243247';c.fillRect(x+8,56,28,22);c.fillStyle='#ffce82';c.fillRect(x+13,88,18,5)}
  c.strokeStyle='#91ffdb';c.lineWidth=2;c.beginPath();c.moveTo(24,116);for(let i=0;i<5;i++){c.lineTo(44+i*54,116);c.lineTo(44+i*54,108);c.lineTo(44+i*54,116)}c.stroke();
 }else{
  c.fillStyle='#14172b';c.fillRect(30,95,240,10);c.fillRect(40,105,7,15);c.fillRect(253,105,7,15);
  const hues=frame===3&&choice==='workshop'?['#91ffdb','#ffce82']:['#e58baf','#91ffdb'];
  for(let i=0;i<2;i++){const x=85+i*107;c.fillStyle='#17192f';c.fillRect(x-16,39,32,34);c.fillStyle=hues[i];c.fillRect(x-13,42,26,28);c.fillStyle='#14172b';c.fillRect(x-10,49,20,11);c.fillStyle='#fff6df';c.fillRect(x-7,51,4,6);c.fillRect(x+3,51,4,6);c.fillStyle=hues[i];c.fillRect(x-8,75,16,18)}
  if(frame===2){c.fillStyle='#ffce82';c.fillRect(136,52,28,19);c.fillStyle='#182038';c.font='bold 14px monospace';c.fillText('?',146,67)}
 }
}
function powerCinema(){
 const P=PowerActivities,date=P.day();let state=P.cinema();
 panel('Newsreel Cinema');const id=token,active=()=>dlg.open&&id===token;
 add('small','ORIGINAL SILENT NIGHTSHIFT REEL · MANUAL PLAYBACK');
 const layout=add('div','');layout.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:10px;align-items:start;margin-top:9px';
 const screen=add('canvas','',layout);screen.width=300;screen.height=134;screen.style.cssText='display:block;width:100%;max-width:480px;height:auto;image-rendering:pixelated;position:static;margin:0 auto;border-radius:8px';screen.setAttribute('role','img');
 const side=add('div','',layout);side.style.minWidth='0';
 const title=add('h3','',side);title.style.margin='0 0 6px';
 const caption=add('p','',side);caption.style.margin='5px 0';
 const chooseWorkshop=powerButton('Ask the workshop',()=>{if(!active())return;state=P.reelChoice(state,'workshop');render();next.focus({preventScroll:true});},side);
 const chooseLounge=powerButton('Ask the lounge',()=>{if(!active())return;state=P.reelChoice(state,'lounge');render();next.focus({preventScroll:true});},side);
 const status=powerStatus(side);status.style.minHeight='1.5em';status.style.margin='6px 0';
 const prev=powerButton('Previous frame',()=>{if(!active())return;state=P.reelStep(state,-1);render();},side);
 const next=powerButton('Next frame',()=>{if(!active())return;
  state=state.frame===P.REEL.length-1?P.reelFinish(state):P.reelStep(state,1);render();
 },side);next.className='go';
 powerButton('Replay reel',()=>{if(!active())return;state=P.cinema();render();},side);
 const record=add('small',powerDailyText('cinema',date),side);record.style.display='block';
 add('p','Five original illustrated frames with one story choice. Move manually; no background autoplay or external media.').style.margin='6px 0';
 if(typeof appendDistrictSessions==='function')appendDistrictSessions(10);
 function render(){
  title.textContent=P.REEL[state.frame].title;caption.textContent=P.reelCaption(state);
  screen.setAttribute('aria-label','Illustrated '+P.REEL[state.frame].title);powerReelArt(screen,state.frame,state.choice);
  chooseWorkshop.hidden=chooseLounge.hidden=state.frame!==2||state.choice!==null;
  prev.disabled=state.frame===0||state.done;next.disabled=state.done||(state.frame===2&&!state.choice);
  next.textContent=state.frame===P.REEL.length-1?'Finish reel':'Next frame';
  status.textContent=state.done?powerComplete('cinema',date,true):'Frame '+(state.frame+1)+'/'+P.REEL.length+(state.frame===2&&!state.choice?' · choose the next part.':' · manual playback.');
  record.textContent=powerDailyText('cinema',date);
 }
 render();
}
function powerWorkshop(){
 const P=PowerActivities,date=P.day();let state=P.cable(date);
 panel('Maintenance Workshop');const id=token,active=()=>dlg.open&&id===token;
 add('small','FICTIONAL PATCH BENCH · NOT REAL ELECTRICAL WORK');
 const layout=add('div','');layout.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:10px;align-items:start;margin-top:9px';
 const grid=add('div','',layout);grid.setAttribute('role','group');grid.setAttribute('aria-label','Five by five fictional cable routing board');
 grid.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;margin:0';
 const cells=Array.from({length:25},(_,i)=>{
  const b=add('button','',grid);b.style.cssText='margin:0;min-width:0;padding:4px 1px;min-height:44px;width:100%;font:750 13px/1.1 system-ui,sans-serif';
  b.onclick=()=>{if(!active()||state.won)return;const next=P.cableStep(state,i);if(next===state)return;state=next;render(true)};
  b.addEventListener('keydown',e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key];
   if(delta===undefined)return;e.preventDefault();
   const candidates=cells.filter(b=>!b.disabled),target=cells[i+delta];if(target&&!target.disabled)target.focus();else candidates[0]?.focus();
  });
  return b;
 });
 const side=add('div','',layout);side.style.minWidth='0';
 const instructions=add('p','Connect START → A → B → END in ten steps or fewer. Choose marked adjacent cells; × means blocked. Undo mistakes.',side);instructions.style.margin='0 0 6px';
 const status=powerStatus(side);status.style.minHeight='1.8em';status.style.margin='6px 0';
 const undo=powerButton('Undo last cable step',()=>{if(!active())return;state=P.cableUndo(state);render(true);},side);
 powerButton('Reset patch bench',()=>{if(!active())return;state=P.cable(date);render(true);},side);
 const record=add('small',powerDailyText('workshop',date),side);record.style.display='block';
 add('p','Original story-only cable puzzle; no real electrical instructions.').style.margin='5px 0';
 if(typeof appendDistrictSessions==='function')appendDistrictSessions(11);
 function render(advanceFocus=false){
  const last=state.path.at(-1),legal=[];
  cells.forEach((b,i)=>{
   const blocked=state.blocked.includes(i),visited=state.path.includes(i),allowed=P.cableLegal(state,i);
   let text=blocked?'×':i===state.start?'START':i===state.end?'END':i===state.relays[0]?'A':i===state.relays[1]?'B':visited?'●':'·';
   b.textContent=text;b.disabled=!allowed;b.style.background=visited?'#305e51':blocked?'#171a2d':allowed?'#2c415c':'#202440';
   b.style.color=visited?'#d9ffed':blocked?'#7f819e':allowed?'#f5f4e7':'#abaec8';b.style.borderColor=i===last?'#91ffdb':'#757893';
   b.style.opacity=visited||blocked?'.95':allowed?'1':'.65';
   b.setAttribute('aria-label','Row '+(Math.floor(i/5)+1)+', column '+(i%5+1)+': '+(i===state.start?'start':i===state.end?'cabinet':i===state.relays[0]?'relay A':i===state.relays[1]?'relay B':blocked?'blocked':visited?'cable laid':'open')+(allowed?', lay cable here':''));
   if(allowed)legal.push(b);
  });
  undo.disabled=state.path.length<=1||state.won;
  const matched=state.relays.filter(i=>state.path.includes(i)).length;
  status.textContent=state.won?powerComplete('workshop',date,true):state.done?'No legal next step. Undo or reset the board.':(state.path.length-1)+'/'+state.budget+' steps · '+matched+'/2 relays connected. Choose a marked adjacent cell.';
  record.textContent=powerDailyText('workshop',date);
  if(advanceFocus){if(legal.length)legal[0].focus({preventScroll:true});else if(!undo.disabled)undo.focus({preventScroll:true});}
 }
 render(true);
}
function powerRoomAction(area){
 if(area===9){powerLounge();return true}
 if(area===10){powerCinema();return true}
 if(area===11){powerWorkshop();return true}
 return false;
}
