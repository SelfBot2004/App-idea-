'use strict'
// Original indoor power-strip junction and three connected venues.
// Visual wiring is fantasy arcade architecture, not real electrical instructions.
const powerRoomNames=Object.freeze(['Power Junction','Off-Duty Lounge','Newsreel Cinema','Maintenance Workshop']);
const powerRoomTones=Object.freeze(['#8dffdc','#ffbd86','#d2b5ff','#8bd7ff']);
const powerSocketXs=Object.freeze([-8.4,-6,-3.6,-1.2,1.2,3.6,6,8.4]);
function powerEntries(){
 const p=Number.isInteger(powerPage)?Math.max(0,powerPage):0;
 return (Array.isArray(roms)?roms:[]).slice(p*8,p*8+8);
}
function powerLayout(){
 if(area===8){
  bounds=[-10.2,10.2,-3.1,4.5];
  const entries=powerEntries();
  powerSocketXs.forEach((x,i)=>{
   const e=entries[i];
   if(e){const [id,name]=e;point(x,-2.6,name,()=>enterPowerSocket(id,name),ice,1.0,1.28);points.at(-1).romId=id}
   else point(x,-2.6,'Link game',library,'#b6b8cd',.97,1.28);
   points.at(-1).socketSlot=i;
  });
  point(-9.2,1.0,'Community',()=>travel(-1,26.3),sky,1.12,.62);points.at(-1).venueId=-1;
  point(9.2,1.0,'Next bank',powerBankNext,cream,1.12,.62);
  for(let i=1;i<=3;i++){
   point(-6.4+(i-1)*6.4,3.5,powerRoomNames[i],()=>travel(i+8),powerRoomTones[i],1.15,.55);points.at(-1).venueId=i+8;
  }
  return;
 }
 bounds=[-7.8,7.8,-4.65,5.1];
 point(0,4.5,'Power Junction',()=>travel(8),ice,1.15,.55);points.at(-1).venueId=8;
 point(0,area===9?-.75:area===10?-1.3:-.85,
  area===9?'Join the lounge':area===10?'Watch newsreel':'Workshop tasks',
  ()=>powerRoomAction(area),powerRoomTones[area-8],1.25,1.3);
 if(area===9){
  wall(0,-3.3,6.8,1.04);
  for(let s of [-1,1]){wall(s*5.1,-.5,2.72,2.5);wall(s*5.85,2.65,2.12,.72)}
 }else if(area===10){
  for(let s of [-1,1])for(let z of [-2.05,-.38,1.23])wall(s*3.15,z,3.42,.82);
 }else if(area===11){
  wall(0,-3.25,5.8,1.22);
  for(let s of [-1,1])wall(s*5.65,-1.7,2.20,2.7);
 }
}
function powerVec(a,b){return a.map((x,i)=>x-b[i])}
function powerNorm(a){const n=Math.hypot(...a);return a.map(x=>x/n)}
function powerCross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
// Smooth, chunky cable shape with actual round side profile; static baked vertices.
function powerTube(path,r,col,n=10){
 const rr=path.map((p,i)=>{
  const v=powerNorm(powerVec(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
  let u=powerCross(v,[0,0,1]);if(Math.hypot(...u)<.1)u=powerCross(v,[0,1,0]);
  u=powerNorm(u);const w=powerNorm(powerCross(v,u));
  return Array.from({length:n},(_,j)=>{
   let a=j*tau/n;return p.map((x,k)=>x+r*(u[k]*cos(a)+w[k]*sin(a)));
  });
 });
 for(let i=0;i<rr.length-1;i++)for(let j=0;j<n;j++){
  const q=(j+1)%n;quad(rr[i][j],rr[i][q],rr[i+1][q],rr[i+1][j],col,.72+.31*(1+sin(j*tau/n)));
 }
}
function powerFloor(w,d,col){
 tile(0,-.035,0,w,d,navy);
 for(let x=-Math.floor(w/2);x<=Math.floor(w/2);x+=1.4)
  for(let z=-Math.floor(d/2);z<d/2;z+=1.4)
   tile(x,0,z,1.37,1.37,((Math.round(x/1.4)+Math.round(z/1.4))%2===0)?col:'#30364d');
}
function powerRoomShell(w,d,col,accent){
 powerFloor(w,d,col);
 const z=-d/2;
 block(0,0,z,w,.34,.45,'#45485d');
 block(0,.34,z,w,6.2,.35,col);
 for(let x=-w/2+.48;x<w/2;x+=2.25){
  block(x,.35,z+.18,.18,6.1,.17,navy);
  rect(x,1.1,z+.29,.058,1.6,accent);
  for(let y of [.56,3.16,5.86])rect(x,y,z+.285,.09,.08,'#a7a7aa');
 }
 for(let s of [-1,1]){
  block(s*w/2,0,0,.34,6.2,d,col);
  block(s*(w/2-.18),.04,0,.19,.2,d,navy);
  for(let j=-d/2+1;j<d/2;j+=2.4){
   block(s*(w/2-.27),.34,j,.23,5.7,.22,navy);
   block(s*(w/2-.40),1.1,j,.08,1.35,.09,accent);
  }
 }
 block(0,5.49,z+.33,w-.25,.28,.53,navy);
 rect(0,5.59,z+.609,w-.34,.065,accent);
}
function powerHazard(x,z,w){
 tile(x,.019,z,w,.29,navy);
 const n=Math.floor(w/.45);
 for(let i=0;i<n;i++){
  const a=x-w/2+.15+i*.45;
  quad([a,.024,z-.14],[a+.23,.024,z-.14],[a+.4,.024,z+.14],[a+.17,.024,z+.14],'#c99753');
 }
}
function powerIcon(x,y,z,i,col){
 if(i===0){ // original lounge cup silhouette
  block(x,y,z,.65,.4,.11,col);
  arch(x+.33,y+.24,z+.072,.14,.08,col,0,tau,16);
  rect(x,y-.09,z+.082,.88,.07,cream);
  for(let j=-1;j<=1;j++)rect(x+j*.17,y+.46,z+.079,.037,.2,cream);
 }else if(i===1){ // film frame
  rect(x,y,z,.82,.48,col);
  rect(x,y+.12,z+.014,.48,.25,navy);
  for(let s of [-1,1])for(let j=0;j<3;j++)rect(x+s*.326,y+.055+j*.147,z+.02,.071,.076,navy);
 }else{ // workshop spanner sign, decorative
  quad([x-.35,y+.04,z],[x-.21,y-.08,z],[x+.35,y+.42,z],[x+.22,y+.57,z],col);
  arch(x+.25,y+.5,z+.012,.14,.115,col,.2,pi*1.5,16);
  arch(x-.28,y,z+.012,.04,.12,col,0,tau,12);
 }
}
function powerPortal(x,z,i){
 const c=powerRoomTones[i+1];
 // Flush platform art avoids camera-blocking foreground doors.
 tile(x,.021,z,2.9,.98,navy);tile(x,.025,z,2.76,.87,'#4b4d69');
 tile(x,.029,z-.37,2.7,.071,c);tile(x,.03,z+.37,2.7,.073,c);
 for(let dx of [-1.19,1.19])tile(x+dx,.033,z,.09,.72,c);
 for(let j=0;j<3;j++)tile(x+(j-1)*.27,.032,z,.13,.33,c);
 // Raised nameplate at room side of portal, under waist height, not a collision.
 rect(x,.125,z-.48,2.62,.23,navy);
 label(x,.25,z-.47,powerRoomNames[i+1].toUpperCase(),c,.105,2.48,'900');
}
function powerSocket(x,i,entry){
 const col=entry?powerRoomTones[(i%3)+1]:'#b8b8cd',z=-3.98;
 // Massive wall socket section. All socket pieces sit behind the walkable boundary.
 block(x,.16,z-.13,2.16,3.08,.54,'#b6b4b4');
 block(x,.21,z+.16,1.98,2.61,.25,'#55596e');
 block(x,.29,z+.285,1.80,2.34,.105,'#d8d6c8');
 arch(x,1.52,z+.352,0,.82,'#b4b6b4',0,tau,28);
 arch(x,1.52,z+.359,.75,.074,col,0,tau,28);
 // Stylized three-pin motif (not a functional outlet).
 if(!entry){
  rect(x,1.94,z+.369,.27,.48,navy);
  for(let s of [-1,1]){
   rect(x+s*.36,1.08,z+.369,.40,.235,navy);
   rect(x+s*.36,1.095,z+.375,.30,.12,'#272e43');
  }
  rect(x,1.97,z+.375,.16,.34,'#303649');
 }else{
  block(x,.90,z+.40,1.09,1.18,.35,navy);
  block(x,1.0,z+.60,.92,.99,.11,col);
  rect(x,1.1,z+.663,.78,.72,'#262e42');
  rect(x,1.67,z+.67,.61,.075,col);
  for(let j=0;j<3;j++)rect(x+(j-1)*.17,1.25,z+.671,.085,.12,j%2?cream:col);
  block(x,2.04,z+.49,.35,.22,.28,navy);
  powerTube([[x,2.22,z+.49],[x,2.53,z+.45],[x,2.78,z+.24],[x+.26,3.05,z-.02],[x+.72,3.16,z-.22]],.14,'#22293c',10);
 }
 // Numbered port, status strip, trim, screws and actual linked label.
 rect(x,2.77,z+.35,1.91,.28,navy);
 label(x,2.91,z+.365,'PORT '+String((Math.max(0,powerPage)*8)+i+1).padStart(2,'0'),cream,.137,1.77,'800');
 rect(x,.40,z+.363,1.63,.21,navy);
 label(x,.505,z+.375,entry?'LINKED GAME':'EMPTY • LINK GAME',entry?ice:'#c1b9d2',.095,1.53,'750');
 const name=entry?String(entry[1]):'VACANT';
 rect(x,3.255,z+.085,2.12,.35,navy);
 label(x,3.43,z+.094,name.length>14?name.slice(0,13)+'…':name,entry?col:cream,.245,2.04,'900');
 for(let s of [-1,1])for(let y of [.44,2.55]){arch(x+s*.79,y,z+.366,0,.054,'#5b5969',0,tau,10);rect(x+s*.79,y-.012,z+.368,.073,.024,'#dbd3bc')}
 block(x,3.14,z-.04,2.17,.13,.37,navy);
 rect(x,3.18,z+.162,1.98,.053,col);
}
function powerHall(){
 powerRoomShell(22.15,10.2,'#3c4057',ice);
 // The entire rear wall reads as one elongated extension assembly.
 block(0,.06,-4.7,21.22,3.78,1.26,'#aeaab1');
 block(0,3.83,-4.75,21.36,.21,1.42,'#e4d9b4');
 block(0,4.04,-4.75,21.36,.12,1.35,navy);
 rect(0,4.075,-4.06,21.24,.045,ice);
 for(let s of [-1,1]){
  block(s*10.53,.08,-4.72,.48,3.95,1.58,'#77798c');
  for(let j=0;j<5;j++)rect(s*10.53,.4+j*.61,-3.915,.27,.11,navy);
 }
 const entries=powerEntries();
 powerSocketXs.forEach((x,i)=>powerSocket(x,i,entries[i]));
 // Big cable junction behind the strip, with chunky original plugs and long insulated route.
 powerTube([[-11.5,2.23,-4.73],[-10.95,2.23,-4.70],[-10.56,2.48,-4.68],[-10.22,2.91,-4.69],[-10.14,3.63,-4.66],[-9.76,4.25,-4.67],[-9.13,4.53,-4.66],[-7.9,4.53,-4.65],[-5.7,4.53,-4.64],[-3.6,4.53,-4.63],[0,4.53,-4.62],[4.2,4.53,-4.61],[8.8,4.53,-4.6]],.35,'#202a41',14);
 for(let x=-8.9;x<9.3;x+=2.4){
  block(x,4.15,-4.73,.36,.74,.63,'#c5a273');
  rect(x,4.30,-4.389,.25,.48,navy);
  rect(x,4.48,-4.374,.25,.07,cream);
 }
 block(0,4.29,-4.55,7.15,.76,.46,navy);
 rect(0,4.34,-4.299,6.96,.055,ice);
 label(0,4.72,-4.282,'POWER JUNCTION',ice,.43,6.58,'900');
 for(let s of [-1,1])rect(s*3.21,4.56,-4.278,.19,.22,cream);
 light(0,4.60,-4.26,1.45,ice,.23);
 // Low-gloss inset cable run passes along both edges. No trips or new nav obstacles.
 for(let s of [-1,1]){
  tile(0,.015,s*2.0,20.9,.45,navy);
  tile(0,.021,s*2.0,20.8,.05,s<0?cream:ice);
  for(let j=-10;j<10;j++)tile(j+.25,.024,s*2.0,.23,.23,'#5e6276');
 }
 powerHazard(0,-3.23,20.7);
 for(let j=0;j<3;j++)powerPortal(-6.4+j*6.4,3.5,j);
 const utility=[[-9.2,1.0,'COMMUNITY',sky],[9.2,1.0,'SOCKET BANK',cream]];
 for(let [x,z,name,col] of utility){
  tile(x,.024,z,1.50,1.03,navy);tile(x,.027,z+.4,1.36,.08,col);
  rect(x,.27,z-.54,1.40,.35,navy);
  label(x,.49,z-.53,name,col,.109,1.31,'900');
 }
 // Light spill and industrial ceiling rails above player head.
 for(let x=-9;x<=9;x+=3){
  block(x,5.35,-2.3,.14,.45,.19,brass);
  block(x,5.25,-2.3,1.65,.12,.29,navy);
  block(x,5.16,-2.3,1.42,.09,.18,cream);
  light(x,5.12,-2.20,1.48,cream,.09);
 }
}
function powerReturnPad(){
 tile(0,.021,4.5,3.28,.88,navy);tile(0,.025,4.15,3.06,.07,ice);
 label(0,.23,4.08,'← POWER JUNCTION',ice,.14,2.87,'900');
}
function powerRoomTitle(title,col){
 const z=-4.98;
 block(0,3.87,z,8.73,.86,.34,navy);
 rect(0,3.95,z+.18,8.58,.055,col);
 label(0,4.41,z+.205,title,col,.37,8.1,'900');
}
function powerLoungeGeometry(){
 const c=powerRoomTones[1];
 powerRoomShell(17.2,10.3,'#694d58',c);powerRoomTitle('OFF-DUTY LOUNGE',c);
 // Original walnut bar, bottle silhouette shelves, club booths and conversation chairs.
 block(0,.0,-3.3,6.72,1.05,.99,'#55344b');
 for(let j=-9;j<=9;j++)rect(j*.33,.17,-2.794,.23,.66,j%2?'#92705c':'#744958');
 block(0,1.05,-3.3,6.8,.15,1.04,brass);rect(0,.98,-2.772,6.64,.05,cream);
 for(let y of [1.6,2.35]){
  block(0,y,-4.66,6.1,.08,.48,brass);
  for(let j=-7;j<=7;j++){
   let x=j*.393,h=.26+(j*j%4)*.09;
   pillar(x,y+.08,-4.63,.10,h,['#795787','#6f9a99','#c38d66'][((j%3)+3)%3],8,.065);
   pillar(x,y+.08+h,-4.63,.043,.08,cream,8);
  }
 }
 for(let s of [-1,1]){
  // 2.72m × 2.5m booth envelope, no projection into center path.
  const x=s*5.1;
  block(x,.02,-1.4,2.60,.34,.58,navy);block(x,.33,-1.4,2.48,.16,.58,'#b77777');
  block(x,.48,-1.65,2.48,.72,.14,'#8a526b');
  block(x,.03,.36,2.60,.34,.57,navy);block(x,.33,.36,2.48,.18,.57,'#b77777');
  block(x,.49,.61,2.48,.69,.14,'#8a526b');
  pillar(x,.03,-.48,.50,.09,navy,12);pillar(x,.12,-.48,.09,.61,brass);
  pillar(x,.73,-.48,.71,.12,'#b1906b',18);
  for(let a of [-.25,.25]){pillar(x+a,.85,-.50,.078,.18,cream,9,.061);arch(x+a,.86,-.405,.09,.035,c,0,tau,10)}
  bench(s*5.85,2.65);
  rect(s*5.45,1.51,-4.91,3.43,2.16,navy);
  rect(s*5.45,1.64,-4.895,3.14,1.88,'#8b526f','#c89578');
  arch(s*5.45,2.3,-4.88,.55,.08,cream,0,tau,24);
  powerIcon(s*5.45,2.12,-4.861,0,c);
  light(s*5.45,2.55,-4.85,1.06,c,.14);
 }
 tile(0,.019,.5,4.9,5.8,'#512b45');
 for(let z=-2.2;z<3.4;z+=.65)tile(0,.023,z,4.75,.055,'#8f7274');
 powerReturnPad();
}
function powerCinemaGeometry(){
 const c=powerRoomTones[2];
 powerRoomShell(17.2,10.3,'#38314d',c);powerRoomTitle('NEWSREEL CINEMA',c);
 // Projection screen & original illustrated test-pattern; no imported footage/music.
 block(0,.42,-4.78,10.55,3.32,.28,navy);
 rect(0,.63,-4.621,10.05,2.91,'#c8c4b4','#f4dec1');
 rect(0,1.24,-4.601,10.05,.065,'#5d6373');
 for(let s of [-1,1]){
  for(let j=0;j<8;j++)block(s*(5.35+j*.24),.39,-4.61,.24,3.47,.24,j%2?'#7b3d64':'#a95876');
  for(let z of [-2.05,-.38,1.23]){
   const x=s*3.15;
   block(x,.02,z,3.35,.29,.75,navy);
   for(let j=-2;j<=2;j++){
    const a=x+j*.649;
    block(a,.31,z,.58,.18,.69,'#a45272');
    block(a,.48,z-.31,.58,.67,.12,'#6d3c60');
    block(a-.31,.43,z,.045,.20,.66,brass);
   }
  }
  for(let j=0;j<9;j++)tile(s*1.12,.028,-2.42+j*.7,.10,.15,cream);
 }
 label(0,2.88,-4.583,'NIGHTSHIFT PRESENTS',navy,.30,9.3,'900');
 label(0,2.29,-4.577,'THE LATE EDITION',navy,.58,9.42,'900');
 label(0,1.62,-4.575,'ORIGINAL STATION STORIES',navy,.23,8.5,'750');
 powerIcon(0,.79,-4.568,1,navy);
 tile(0,.022,.51,1.91,6.4,'#562d4b');tile(0,.025,.51,.055,6.32,c);
 powerReturnPad();
}
function powerWorkshopGeometry(){
 const c=powerRoomTones[3];
 powerRoomShell(17.2,10.3,'#45556a',c);powerRoomTitle('MAINTENANCE WORKSHOP',c);
 // Fictional controls and pegboard props; no actual operating instructions.
 block(0,0,-3.25,5.75,.94,1.18,'#3c3b4d');
 block(0,.94,-3.25,5.8,.15,1.22,brass);
 for(let j=0;j<7;j++){
  const x=-2.48+j*.82;rect(x,.12,-2.646,.70,.32,j%2?'#708092':'#515d76');
  rect(x,.245,-2.637,.22,.054,cream);
  rect(x,.49,-2.646,.70,.32,'#414d63');
  rect(x,.63,-2.634,.22,.054,cream);
 }
 block(0,1.11,-3.57,4.84,.75,.56,navy);
 rect(0,1.21,-3.281,4.63,.46,'#3c6172');
 for(let j=0;j<7;j++){const x=-1.99+j*.66;arch(x,1.44,-3.269,0,.18,'#171f38',0,tau,16);arch(x,1.44,-3.265,.12,.05,j%3===0?rose:c,0,tau,16)}
 for(let s of [-1,1]){
  const x=s*5.65,z=-1.7;
  block(x,.03,z,2.10,.9,2.54,'#485367');block(x,.93,z,2.18,.14,2.66,brass);
  for(let j=-1;j<=1;j++){block(x+j*.66,1.07,z-.65,.49,.54,.6,j%2===0?'#6a8296':'#805774');rect(x+j*.66,1.37,z-.341,.28,.08,c)}
  rect(x,1.72,-4.92,3.36,2.12,navy);
  rect(x,1.83,-4.90,3.10,1.91,'#686f7e');
  for(let j=-4;j<=4;j++)for(let k=0;k<6;k++)rect(x+j*.31,1.97+k*.28,-4.881,.041,.041,navy);
  powerIcon(x,2.08,-4.864,2,c);
  light(x,2.89,-4.85,.93,c,.14);
 }
 tile(0,.022,.65,3.2,5.65,'#313f53');
 powerHazard(0,-1.95,3.18);powerReturnPad();
}
function powerArchitecture(){
 if(area===8)powerHall();
 else if(area===9)powerLoungeGeometry();
 else if(area===10)powerCinemaGeometry();
 else if(area===11)powerWorkshopGeometry();
}

function powerGateInCommunity(){
 const x=26.3,z=1.2;
 tile(x,.024,z,2.26,1.16,navy);tile(x,.027,z,2.07,.98,'#465268');
 for(let s of [-1,1])tile(x+s*.97,.033,z,.075,.94,ice);
 for(let s of [-1,1])tile(x,.035,z+s*.43,1.97,.06,cream);
 // Original plug pictogram inlaid into existing community paving.
 tile(x,.04,z+.08,.76,.58,ice);
 tile(x-.20,.042,z-.33,.10,.27,ice);tile(x+.20,.042,z-.33,.10,.27,ice);
 tile(x,.045,z+.52,.13,.27,ice);
 label(x,.36,z+.57,'POWER JUNCTION',ice,.16,2.20,'900');
}
