'use strict'
// Original fictional route-switch puzzle. This module never reads or modifies real
// cabinet files, launch intent, emulator state or save data.
const StationServicePuzzle=(()=>{
 const labels=Object.freeze(['Power relay','Signal bridge','Cabinet output']);
 const channels=Object.freeze(['Amber','Mint','Violet']);
 const glyphs=Object.freeze(['●','▲','◆']);
 const colors=Object.freeze(['#ffd080','#91ffdb','#cbb4ff']);
 function hash(seed){
  let h=2166136261;
  for(const ch of String(seed??'training').slice(0,256)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}
  return h>>>0;
 }
 function create(seed){
  const h=hash(seed);
  // At least two mismatched relays. Exactly 2–5 clockwise turns to solve.
  const goal=[h%3,Math.floor(h/3)%3,Math.floor(h/9)%3];
  const choices=[[1,1,0],[1,1,1],[1,2,1],[2,1,2],[0,2,1],[2,0,2]];
  const delta=choices[Math.floor(h/27)%choices.length].slice();
  // Rotate the mismatch pattern for variation without introducing more actions.
  const offset=Math.floor(h/162)%3;
  const turns=delta.map((_,i)=>delta[(i+offset)%3]);
  return {goal,current:goal.map((g,i)=>(g+3-turns[i])%3),moves:0};
 }
 function rotate(state,index){
  if(!Number.isInteger(index)||index<0||index>=labels.length)return state;
  return {goal:state.goal.slice(),current:state.current.map((c,i)=>i===index?(c+1)%3:c),moves:state.moves+1};
 }
 function matched(state){return state.current.reduce((sum,v,i)=>sum+Number(v===state.goal[i]),0)}
 function solved(state){return matched(state)===labels.length}
 function hint(state){
  const i=state.current.findIndex((v,j)=>v!==state.goal[j]);
  if(i<0)return 'All three channels match. Test the signal to finish.';
  const turns=(state.goal[i]-state.current[i]+3)%3;
  return labels[i]+': turn '+turns+(turns===1?' time':' times')+' toward '+channels[state.goal[i]]+' '+glyphs[state.goal[i]]+'.';
 }
 return Object.freeze({create,rotate,matched,solved,hint,labels,channels,glyphs,colors});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=StationServicePuzzle;
function showServicePuzzle(onSolved,seed){
 if(typeof onSolved!=='function')throw new TypeError('Service puzzle requires a completion callback.');
 panel('Station signal console');
 add('small','FICTIONAL TRAINING PANEL');
 add('p','Bolt: Match each relay to its route card, then test the signal. Tap a relay to turn it one step. There is no timer or wrong-answer penalty.');
 const P=StationServicePuzzle;
 let state=P.create(seed),reported=false;
 const grid=add('div','');grid.id='servicePuzzle';
 grid.setAttribute('role','group');grid.setAttribute('aria-label','Three station signal relays');
 grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,126px),1fr));gap:8px;margin:12px 0;';
 const switches=[],targets=[],readouts=[];
 for(let i=0;i<3;i++){
  const card=add('div','',grid);
  card.style.cssText='min-width:0;border:1px solid #686d90;padding:8px;border-radius:12px;background:#15192e;';
  const name=add('b',String(i+1).padStart(2,'0')+' '+P.labels[i],card);
  name.style.cssText='display:block;letter-spacing:.4px;font-size:13px;color:#dfd8ed;margin-bottom:6px;';
  const target=add('p','',card);target.style.cssText='font-weight:750;margin:0 0 4px;font-size:13px;';
  const sw=add('button','',card);sw.type='button';
  sw.style.cssText='width:100%;min-height:56px;margin:2px 0 4px;border:2px solid #727996;background:#232843;font-weight:750;line-height:1.35;';
  const read=add('small','',card);read.style.cssText='display:block;letter-spacing:.2px;font-size:11px;';
  sw.addEventListener('click',()=>{
   if(reported||!grid.isConnected)return;
   state=P.rotate(state,i);refresh('Relay adjusted.');
  });
  // Keyboard arrows move among relay buttons; Tab/Shift+Tab and Enter retain
  // native button behaviour, and the existing D-pad controller finds these buttons.
  sw.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   switches[(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?2:1))%3].focus();
  });
  switches.push(sw);targets.push(target);readouts.push(read);
 }
 const status=add('p','');status.id='servicePuzzleStatus';
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 status.style.cssText='min-height:2em;color:#fff3ce;font-weight:650;margin:5px 0 9px;';
 const test=btn('Test signal',()=>{
  if(reported||!grid.isConnected)return;
  if(!P.solved(state)){refresh('Not yet. '+P.hint(state));return;}
  reported=true;
  [...switches,test,hint,reset].forEach(b=>b.disabled=true);
  refresh('Signal restored. All three fictional relays are matched.');
  onSolved();
 });test.className='go';
 const hint=btn('Hint',()=>{if(!reported&&grid.isConnected)refresh(P.hint(state));});
 const reset=btn('Reset relays',()=>{
  if(reported||!grid.isConnected)return;
  state=P.create(seed);refresh('Relays reset. Try again.');
 });
 for(const b of [test,hint,reset])b.type='button';
 add('p','This is a story-only puzzle. Your real ROM files and emulator access are unchanged.');
 function refresh(message=''){
  state.current.forEach((v,i)=>{
   const g=state.goal[i],match=v===g;
   targets[i].textContent='Route card: '+P.glyphs[g]+' '+P.channels[g];
   targets[i].style.color=P.colors[g];
   const sw=switches[i];
   sw.textContent=P.glyphs[v]+' '+P.channels[v]+' ↻';
   sw.style.color=P.colors[v];sw.style.borderColor=match?'#91ffdb':'#727996';
   sw.setAttribute('aria-label',P.labels[i]+', current '+P.channels[v]+', target '+P.channels[g]+', '+(match?'matched':'not matched')+'. Turn relay.');
   readouts[i].textContent=match?'✓ Matched':'○ Needs routing';
   readouts[i].style.color=match?'#91ffdb':'#dec6a0';
  });
  status.textContent=P.matched(state)+'/3 matched · '+state.moves+' turns. '+message;
 }
 refresh();
 switches[0].focus({preventScroll:true});
 return {getState:()=>({goal:state.goal.slice(),current:state.current.slice(),moves:state.moves})};
}
