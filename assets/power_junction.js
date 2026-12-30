'use strict'
// Original indoor power-strip junction and three connected venues.
// Visual wiring is fantasy arcade architecture, not real electrical instructions.
const powerRoomNames=Object.freeze(['Power Junction','Off-Duty Lounge','Newsreel Cinema','Maintenance Workshop']);
const powerRoomTones=Object.freeze(['#8dffdc','#ffbd86','#d2b5ff','#8bd7ff']);
const powerSocketXs=Object.freeze([-8.4,-6,-3.6,-1.2,1.2,3.6,6,8.4]);
// Lane state is regenerated on the same layout refresh as the exact cabinet IDs.
// No ambient passenger can launch a game, change a save or intercept a hit target.
let powerJunctionLanes=[];
const powerJunctionReducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function powerLinkedColour(entry,slot){return powerCuratedColor(entry)||powerRoomTones[(slot%3)+1]}
function powerLane(entry,slot){
 const x=powerSocketXs[slot],id=entry[0],seed=powerCuratedHash(id),side=seed&1?1:-1;
 const bend=.24+((seed>>>3)%4)*.075,join=x+side*bend;
 const path=[[x,-2.22],[x,-1.88],[join,-1.40],[join,-.38],[x,.40]];
 const outbound=[[-9.75,1.65],[-9.45,.40],[x,.40],[join,-.38],[join,-1.40],[x,-1.83]],
  inbound=[[x,-1.83],[join,-1.40],[join,-.38],[x,1.05],[-9.45,1.05],[-9.75,1.65]];
 return {id,slot,x,join,seed,colour:powerLinkedColour(entry,slot),path,
  // One alternate return lane separates traffic directions. The tiny couriers
  // render below main residents and have neither physics nor hit markers.
  outbound,inbound,pathLength:powerPathLength(path),outLength:powerPathLength(outbound),inLength:powerPathLength(inbound)};
}
// Animated travel sampled by distance, not frame count: bounded constant-speed
// path length, no additional timers or unbounded state.
function powerPathLength(path){
 let total=0;for(let i=1;i<path.length;i++)total+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);return total
}
function powerPathSample(path,distance){
 let left=Math.max(0,distance);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<=1e-6)continue
  if(left<=length||i===path.length-1){
   let fraction=Math.min(1,left/length);
   return {x:a[0]+dx*fraction,z:a[1]+dz*fraction,angle:Math.atan2(dx,dz)}
  }
  left-=length
 }
 return {x:path[0][0],z:path[0][1],angle:0}
}
function powerTrafficAt(seconds,lanes=powerJunctionLanes){
 if(!lanes.length||!Number.isFinite(seconds))return [];
 const couriers=[],speed=1.65,count=Math.min(3,lanes.length);
 // A small bank has a shorter service interval, avoiding long empty pauses.
 const period=Math.max(14,Math.ceil(Math.max(...lanes.map(l=>(l.outLength+l.inLength)/speed+3.2))));
 for(let i=0;i<count;i++){
  const offset=seconds+i*period/count+4,cycle=Math.floor(offset/period),phase=((offset%period)+period)%period;
  const lane=lanes[((cycle+i*3)%lanes.length+lanes.length)%lanes.length];
  const outTime=lane.outLength/speed,backTime=lane.inLength/speed,arrivalPause=1.6;
  const stage=phase<outTime?'outbound':phase<outTime+arrivalPause?'at socket':phase<outTime+arrivalPause+backTime?'inbound':'offscreen';
  if(stage==='offscreen')continue;
  const travelling=stage!=='at socket',p=stage==='outbound'?powerPathSample(lane.outbound,phase*speed):
   stage==='inbound'?powerPathSample(lane.inbound,(phase-outTime-arrivalPause)*speed):{x:lane.x,z:-1.83,angle:pi};
  couriers.push({...p,id:lane.id,slot:lane.slot,colour:lane.colour,index:i,travelling,stage})
 }
 return couriers
}
function powerEntries(){
 const p=Number.isInteger(powerPage)?Math.max(0,powerPage):0;
 const active=typeof getPowerRoms==='function'?getPowerRoms():roms;
 return (Array.isArray(active)?active:[]).slice(p*8,p*8+8);
}
function powerLayout(){
 powerJunctionLanes=[];
 if(area===8){
  bounds=[-10.2,10.2,-3.1,4.5];
  const entries=powerEntries();
  powerSocketXs.forEach((x,i)=>{
   const e=entries[i];
   if(e){const [id,name]=e;const lane=powerLane(e,i);powerJunctionLanes.push(lane);point(x,-2.6,name,()=>enterPowerSocket(id,name),lane.colour,1.0,1.28);points.at(-1).romId=id}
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
 const theme=powerCuratedProfile(entry),col=entry?(theme?.colour||powerRoomTones[(i%3)+1]):'#b8b8cd',z=-3.98;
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
 }else if(theme){
  powerCuratedMachine(x,z,theme);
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
 label(x,.505,z+.375,entry?(theme?'LINKED • '+theme.system:'LINKED GAME'):'EMPTY • LINK GAME',entry?ice:'#c1b9d2',.10,1.53,'750');
 const name=entry?String(entry[1]):'VACANT';
 if(theme){powerCuratedNameplate(x,z,theme,name);powerCuratedPlatform(x,theme)}
 else{rect(x,3.255,z+.085,2.12,.35,navy);
 label(x,3.43,z+.094,name.length>14?name.slice(0,13)+'…':name,entry?col:cream,.245,2.04,'900');}
 for(let s of [-1,1])for(let y of [.44,2.55]){arch(x+s*.79,y,z+.366,0,.054,'#5b5969',0,tau,10);rect(x+s*.79,y-.012,z+.368,.073,.024,'#dbd3bc')}
 block(x,3.14,z-.04,2.17,.13,.37,navy);
 rect(x,3.18,z+.162,1.98,.053,col);
}
// Floor marks are baked once with the existing room. Each readable featured
// cabinet receives a separate glowing approach, tied to its actual slot identity.
function powerRouteStrip(a,b,width,y,col){
 const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);if(d<.001)return;
 const u=dz/d*width*.5,v=-dx/d*width*.5;
 quad([a[0]-u,y,a[1]-v],[a[0]+u,y,a[1]+v],[b[0]+u,y,b[1]+v],[b[0]-u,y,b[1]-v],col)
}
function powerLiveLanes(){
 if(!powerJunctionLanes.length)return;
 // Two colour-coded inset rails: outbound and return, no raised objects.
 tile(0,.019,.40,20.0,.36,'#20293a');tile(0,.023,.40,20.0,.055,'#8294aa');
 tile(0,.018,1.05,20.0,.25,'#272b40');tile(0,.022,1.05,20.0,.036,'#68788e');
 const a=[-9.75,1.65],b=[-9.45,.40];
 powerRouteStrip(a,b,.25,.026,navy);powerRouteStrip(a,b,.053,.029,ice);
 for(let lane of powerJunctionLanes){
  const {x,path,colour}=lane;
  for(let j=1;j<path.length;j++){
   powerRouteStrip(path[j-1],path[j],.31,.043,'#20293a');
   powerRouteStrip(path[j-1],path[j],.072,.046,colour)
  }
  // Original wayfinding chevrons: safe floor art beside the linked socket.
  for(let j=0;j<2;j++){
   const z=-1.63+j*.31;
   quad([x-.78,.047,z+.14],[x-.37,.047,z+.14],[x-.57,.047,z-.10],[x-.57,.047,z-.18],colour);
   quad([x+.37,.047,z+.14],[x+.78,.047,z+.14],[x+.57,.047,z-.18],[x+.57,.047,z-.10],colour);
  }
  // Visible floor-facing link indicator, never a claim that the emulator runs.
  rect(x,2.60,-3.596,.35,.065,'#203044');rect(x,2.612,-3.589,.31,.042,colour)
 }
}
function powerCourierMesh(a,seconds){
 // Purpose-built original station courier: six low-poly cuboids, no imported
 // character art, colliders or interaction. This is merely local ambience.
 const {x,z,colour,index,travelling,angle}=a,step=travelling?sin(seconds*9+index*2.4):0;
 const bob=Math.abs(step)*.032,dx=sin(angle),dz=cos(angle)
 tile(x,.057,z,.42,.33,'#172136');
 for(let side of [-1,1]){
  const s=side*step*.10;
  block(x+side*.083+s*dx,.067+Math.max(0,s)*.36,z+s*dz,.13,.21,.16,navy)
 }
 block(x,.24+bob,z,.33,.29,.25,colour);
 block(x,.43+bob,z,.39,.31,.29,'#4c6378');
 rect(x,.51+bob,z+.153,.30,.14,navy);
 rect(x-.06,.57+bob,z+.157,.054,.055,colour);
 rect(x+.06,.57+bob,z+.157,.054,.055,cream);
 block(x,.21+bob,z-.15,.29,.27,.13,'#c6a576');
}
function powerJunctionMotion(seconds=t){
 if(area!==8||powerJunctionReducedMotion||!powerJunctionLanes.length)return;
 // The renderer already has a bounded reusable moving buffer. At most eight
 // pulse strips and three couriers add a small amount of geometry in this room.
 for(const lane of powerJunctionLanes){
  if(Math.abs(view.x-lane.x)>10.5)continue;
  const selected=target?.romId===lane.id||near?.romId===lane.id;
  const length=lane.pathLength;
  const phase=((seconds*.92+(lane.seed%17)*.3)%length+length)%length;
  const p=powerPathSample(lane.path,length-phase);
  tile(p.x,.057,p.z,.16,.19,selected?cream:lane.colour);
  if(selected){
   rim(lane.x,.061,-2.6,.53,.052,lane.colour,16);
   light(lane.x,1.55,-3.42,.68,lane.colour,.15)
  }
 }
 for(const a of powerTrafficAt(seconds)){
  // Omit very distant geometry only; all route calculations remain the same.
  if(Math.abs(view.x-a.x)>10.5)continue;
  powerCourierMesh(a,seconds)
 }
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
 powerLiveLanes();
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

// Curated linked-game architecture uses original industrial visual motifs only.
// Exact title/system/color supplied by the catalogue, never a fabricated playable entry.
// No franchise logos, sprites, game footage, audio, or extracted assets are included here.
function powerCuratedHash(text){
 let h=2166136261;
 for(const ch of String(text??'').slice(0,300)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}
 return h>>>0;
}
function powerCuratedProfile(entry){
 if(!entry||typeof curatedMatch!=='function'||typeof curatedFileMatch!=='function'||typeof profileFor!=='function')return null;
 const profile=profileFor(entry[0]);
 if(!profile)return null;
 const hit=curatedFileMatch(profile),row=curatedMatch(profile);
 // Filename-only recognition is useful in browsing, but never auto-themes an unverified-size socket.
 if(!hit||!Number.isSafeInteger(profile.size)||profile.size!==hit.file.size||!row||typeof row.id!=='string'||typeof row.name!=='string')return null;
 const name=row.name,txt=(row.id+' '+name).toLowerCase(),seed=powerCuratedHash(row.id);
 let motif=seed%10;
 // The generic visual language reflects broad genres, NOT copied character/logo designs.
 if(row.id==='streetfighter')motif=7;
 else if(row.id==='donkeykong')motif=8;
 else if(row.id==='kirby')motif=9;
 else if(row.id==='megaman')motif=5;
 else if(row.id==='warioware')motif=3;
 else if(/kart|racing|racer|need.for.speed|gran.turismo/.test(txt))motif=5;
 else if(/mario|platform/.test(txt))motif=0;
 else if(/sonic|speed|runner/.test(txt))motif=1;
 else if(/pok[eé]mon|monster|creature/.test(txt))motif=2;
 else if(/pac.man|maze|puzzle|tetris/.test(txt))motif=3;
 else if(/zelda|quest|adventure|metroid/.test(txt))motif=4;
 else if(/grand.theft|\bgta\b|san.andreas|city|crime/.test(txt))motif=6;
 const palette=['#e7ac7b','#7fd9ed','#a6e0a4','#f3d27e','#d3b5ff','#ee9da9','#b9cb9a','#eea477','#baa077','#f0a9c8'];
 const colour=/^#[0-9a-f]{6}$/i.test(row.color||'')?row.color.toLowerCase():palette[motif];
 const system=typeof hit.file.system==='string'?hit.file.system.slice(0,18):'';
 return {id:row.id,name,title:hit.file.title,system,colour,motif,seed};
}
function powerCuratedColor(entry){return powerCuratedProfile(entry)?.colour||null}
function powerCuratedNameplate(x,z,theme,actualName){
 // Exact franchise is printed above a compact local-title placard; full exact title
 // remains in the linked point/active badge. No stylized franchise logo.
 const title=String(theme.title||actualName),name=String(theme.name),col=theme.colour;
 rect(x,3.255,z+.085,2.12,.51,navy);
 rect(x,3.268,z+.091,2.04,.037,col);
 rect(x,3.722,z+.091,2.04,.035,col);
 label(x,3.615,z+.100,name.length>18?name.slice(0,17)+'…':name,col,.228,2.03,'900');
 label(x,3.392,z+.100,title.length>22?title.slice(0,21)+'…':title,cream,.168,2.03,'800');
}
function powerCuratedPlatform(x,t){
 // Flat decals only, within exact original socket point floor; no new collision.
 const z=-2.65,c=t.colour,k=t.motif;
 tile(x,.031,z,2.06,.82,'#20283d');
 tile(x,.034,z-.36,1.96,.07,c);
 tile(x,.034,z+.36,1.96,.07,c);
 if(k===0){
  for(let j=0;j<3;j++)tile(x+(j-1)*.45,.038,z,.31,.35,c);
 }else if(k===1){
  for(let j=0;j<4;j++){
   const a=x-.72+j*.40;
   quad([a,.038,z-.21],[a+.12,.038,z-.21],[a+.36,.038,z+.19],[a+.24,.038,z+.19],c);
  }
 }else if(k===2){
  rim(x,.039,z,.19,.064,c,20);
  for(let s of [-1,1])tile(x+s*.50,.038,z,.30,.12,c);
 }else if(k===3){
  for(let s of [-1,1]){
   tile(x+s*.42,.038,z,.48,.07,c);tile(x+s*.65,.039,z-.12,.07,.29,c);
  }
  tile(x,.039,z+.13,.40,.07,c);
 }else if(k===4){
  rim(x,.039,z,.25,.04,c,20);
  for(let a=0;a<4;a++)tile(x+.40*cos(a*pi/2),.04,z+.22*sin(a*pi/2),.10,.10,cream);
 }else if(k===5){
  for(let j=-1;j<=1;j++)tile(x+j*.49,.038,z,.34,.09,c);
  tile(x,.038,z-.19,1.75,.035,cream);
 }else if(k===7){
  for(let side of [-1,1]){const a=x+side*.42;tile(a,.038,z,.46,.42,c);tile(a,.04,z,.19,.20,navy)}
  tile(x,.038,z,.13,.59,cream);
 }else if(k===8){
  for(let j=-2;j<=2;j++)tile(x+j*.31,.038,z,.22,.46,j%2?cream:c);
 }else if(k===9){
  for(let j=-1;j<=1;j++)rim(x+j*.60,.039,z,.17,.045,j===0?cream:c,16);
 }else{
  tile(x-.44,.038,z,.055,.55,c);tile(x+.44,.038,z,.055,.55,c);
  for(let j=-1;j<=1;j++)tile(x,.038,z+j*.16,.11,.08,cream);
 }
}
function powerCuratedMachine(x,z,t){
 const c=t.colour,k=t.motif,shapeZ=z+.49,seed=t.seed;
 // Common fantasy connection collar behind each unique original machine.
 arch(x,1.56,z+.364,.69,.095,c,0,tau,28);
 block(x,2.04,shapeZ,.36,.23,.26,navy);
 switch(k){
  case 0: // modular copper / ceramic workshop
   block(x,.84,shapeZ,1.12,1.31,.34,'#4f4054');
   block(x,.94,z+.63,.89,1.10,.075,c);
   rect(x,1.12,z+.671,.65,.68,navy);
   for(let s of [-1,1]){
    arch(x+s*.34,1.52,z+.676,.13,.058,cream,0,tau,18);
    rect(x+s*.34,1.39,z+.679,.10,.25,'#2d394d');
   }
   rect(x,1.14,z+.679,.37,.12,c);
   for(let j=0;j<3;j++)rect(x,1.84+j*.066,z+.678,.58,.034,'#685568');
   break;
  case 1: // streamlined rail housing and vent slits
   block(x,.94,shapeZ,1.18,1.05,.34,navy);
   for(let s of [-1,1]){
    quad([x+s*.28,.94,z+.666],[x+s*.59,.94,z+.666],[x+s*.60,2.04,z+.666],[x+s*.38,1.66,z+.666],c);
    for(let j=0;j<4;j++)rect(x+s*.47,1.01+j*.135,z+.670,.16,.034,cream);
   }
   rect(x,1.15,z+.669,.52,.65,'#354e64');
   for(let j=0;j<4;j++)rect(x-.19+j*.124,1.56,z+.672,.082,.055,c);
   rect(x,1.16,z+.673,.40,.047,cream);
   break;
  case 2: // research instrument optics, original capsule face
   block(x,.94,shapeZ,1.12,1.05,.34,'#314858');
   arch(x,1.49,z+.665,0,.44,'#172e43',0,tau,24);
   arch(x,1.49,z+.671,.35,.085,c,0,tau,24);
   arch(x,1.49,z+.676,.15,.095,'#527783',0,tau,20);
   arch(x,1.49,z+.679,0,.13,cream,0,tau,16);
   for(let j=0;j<3;j++)rect(x+(j-1)*.25,1.02,z+.674,.13,.085,[c,cream,violet][(seed+j)%3]);
   rect(x,1.94,z+.672,.52,.08,c);
   break;
  case 3: // abstract signal routing board, no replica maze
   block(x,.87,shapeZ,1.13,1.23,.34,navy);
   rect(x,1.01,z+.669,.88,.95,'#3c4155');
   for(let j=-2;j<=2;j++)for(let h=0;h<5;h++){
    let u=x+j*.15,y=1.14+h*.15;
    if((j+2+h+seed)%3===0)rect(u,y,z+.674,.15,.04,c);
    else rect(u,y,z+.674,.042,.15,cream);
   }
   rect(x,1.92,z+.676,.82,.048,c);
   break;
  case 4: // bronze observatory dial / star-map instrument
   block(x,.91,shapeZ,1.12,1.16,.34,'#4b4059');
   arch(x,1.55,z+.663,0,.46,navy,0,tau,28);
   arch(x,1.55,z+.671,.35,.085,c,0,tau,28);
   for(let j=0;j<8;j++)rect(x+cos(j*pi/4)*.29,1.55+sin(j*pi/4)*.29,z+.677,.058,.054,cream);
   rect(x,1.55,z+.681,.04,.26,c);
   arch(x,1.55,z+.683,0,.059,cream,0,tau,12);
   rect(x,1.04,z+.674,.67,.062,c);
   break;
  case 5: // twin turbine housing and performance dashboard
   block(x,.99,shapeZ,1.19,1.04,.34,'#4d3c54');
   for(let s of [-1,1]){
    arch(x+s*.29,1.56,z+.665,0,.245,navy,0,tau,20);
    arch(x+s*.29,1.56,z+.672,.175,.07,c,0,tau,20);
    for(let j=0;j<5;j++)rect(x+s*.29-.13+j*.065,1.46,z+.678,.026,.20,'#82909e');
   }
   rect(x,1.19,z+.679,.91,.085,cream);
   rect(x,1.30,z+.676,.56,.06,c);
   break;
  case 6: // original city utility relay, road-stripe control trim
   block(x,.92,shapeZ,1.19,1.13,.34,'#464f58');
   rect(x,1.20,z+.667,.84,.69,navy);
   rect(x,1.73,z+.674,.69,.095,c);
   for(let j=0;j<4;j++)rect(x-.28+j*.18,1.47,z+.675,.11,.11,j%2?c:cream);
   for(let j=0;j<3;j++)rect(x-.26+j*.26,1.26,z+.677,.15,.045,'#687886');
   for(let s of [-1,1])rect(x+s*.42,1.05,z+.675,.035,.82,c);
   break;
  case 7: // paired competition gauges; original training relay motif
   block(x,.89,shapeZ,1.14,1.21,.34,'#4d3746');
   for(let side of [-1,1]){
    arch(x+side*.29,1.55,z+.666,0,.235,navy,0,tau,20);
    arch(x+side*.29,1.55,z+.672,.17,.065,side<0?c:cream,0,tau,20);
    rect(x+side*.29,1.55,z+.676,.035,.15,side<0?cream:c);
    rect(x+side*.28,1.17,z+.679,.29,.062,side<0?c:cream);
   }
   rect(x,1.94,z+.676,.91,.07,c);rect(x,1.33,z+.678,.07,.10,cream);
   break;
  case 8: // cargo instrument with wooden casing and metal corner guards
   block(x,.88,shapeZ,1.17,1.20,.34,'#664d44');
   for(let j=-2;j<=2;j++)rect(x+j*.18,1.01,z+.666,.158,.96,j%2?'#8b6d56':'#b39370');
   for(let y of [1.04,1.82])rect(x,y,z+.671,1.03,.115,navy);
   for(let side of [-1,1]){
    rect(x+side*.44,1.08,z+.674,.10,.80,'#c5b6a0');
    for(let y of [1.17,1.82])rect(x+side*.44,y,z+.677,.048,.055,navy);
   }
   rect(x,1.36,z+.676,.46,.24,navy);rect(x,1.49,z+.679,.34,.045,c);
   break;
  case 9: // soft-cornered orbit instrument and optical aperture, no character art
   block(x,.93,shapeZ,1.10,1.09,.34,'#71546d');
   arch(x,1.52,z+.665,0,.46,navy,0,tau,28);
   arch(x,1.52,z+.671,.37,.08,c,0,tau,28);
   for(let j=0;j<3;j++){
    let angle=j*tau/3+pi/2,u=x+.245*cos(angle),y=1.52+.245*sin(angle);
    arch(u,y,z+.677,0,.083,cream,0,tau,14);
   }
   arch(x,1.52,z+.682,.13,.055,c,0,tau,20);
   rect(x,1.03,z+.675,.66,.075,c);
   break;

 }
 // Distinct, round cable routes from each linked machine to the common trunk.
 const sign=(seed&1)?1:-1,dx=.62+.08*((seed>>>4)%3);
 powerTube([[x,2.22,shapeZ],[x,2.48,z+.40],[x+sign*.20,2.71,z+.28],
  [x+sign*dx,2.98,z+.12],[x+sign*dx,3.31,z-.11],[x+sign*dx,3.65,z-.39],
  [x+sign*dx*.7,4.12,z-.57],[x,4.44,z-.67]],.135,'#263247',12);
 for(let s of [1,2,3])block(x+sign*dx,2.95+s*.20,z-.11,.31,.066,.28,c);
 light(x,1.54,z+.69,.62,c,.12);
}

// Local, original cable-rail journey. The world camera stays where the player
// boarded; the inset is a short animated trip through the extension assembly,
// not a second game, emulator, map, background job or change to station progress.
let powerJourneyRun=null;
function powerJourneyOctagon(ctx,x,y,rx,ry,colour,stroke=null,width=1){
 const ix=rx*.65,iy=ry*.67;
 ctx.beginPath();ctx.moveTo(x-ix,y-ry);ctx.lineTo(x+ix,y-ry);
 ctx.lineTo(x+rx,y-iy);ctx.lineTo(x+rx,y+iy);ctx.lineTo(x+ix,y+ry);
 ctx.lineTo(x-ix,y+ry);ctx.lineTo(x-rx,y+iy);ctx.lineTo(x-rx,y-iy);ctx.closePath();
 if(colour){ctx.fillStyle=colour;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function powerJourneyPolygon(ctx,points,colour){
 ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.closePath();ctx.fillStyle=colour;ctx.fill()
}
function powerJourneyText(ctx,text,x,y,size,colour,width){
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='750 '+size+'px system-ui,sans-serif';
 ctx.fillStyle=colour;ctx.fillText(text,x,y,width)
}
function powerJourneyFrame(canvas,trip,progress){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,p=limit(progress,0,1),col=trip.colour;
 const sx=trip.slot-3.5,drift=Math.sin(pi*p)*sx*3.5,vx=w*.5+drift,vy=h*.44;
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#1c2a41');bg.addColorStop(.6,'#10192c');bg.addColorStop(1,'#0b1324');
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // Recessed central rails, integrated with a compact octagonal cable tunnel.
 powerJourneyPolygon(ctx,[[0,h],[w,h],[vx+21,vy-1],[vx-21,vy-1]],'#17283c');
 for(const side of [-1,1]){
  const x=w*.5+side*w*.39;
  powerJourneyPolygon(ctx,[[x-6,h],[x+6,h],[vx+side*15+1,vy],[vx+side*15-1,vy]],'#6b8092');
  powerJourneyPolygon(ctx,[[x-1,h],[x+2,h],[vx+side*15+.4,vy],[vx+side*15-.4,vy]],col);
 }
 // Moving tunnel ring sections. Six authored shapes, reused 30 times/second.
 // They pass the cart at a fixed rate, giving apparent physical travel.
 const offset=(p*5.8)%1;
 for(let i=8;i>=0;i--){
  const depth=i+1.15-offset,scale=1.18/depth,rx=w*.55*scale,ry=h*.56*scale;
  if(rx>w*1.5)continue;
  powerJourneyOctagon(ctx,vx,vy,rx,ry,null,'#253b50',Math.max(.8,4*scale));
  powerJourneyOctagon(ctx,vx,vy,rx*.96,ry*.95,null,'#647184',Math.max(.5,1.5*scale));
  for(const side of [-1,1]){
   ctx.fillStyle=col;ctx.fillRect(vx+side*rx*.69-2*scale,vy-ry*.76,4*scale,3*scale);
   ctx.fillStyle='#d9d1c0';ctx.fillRect(vx+side*rx*.88-2*scale,vy+ry*.44,4*scale,2*scale);
  }
 }
 // Destination hatch grows as the shuttle approaches. The actual selected
 // port number and palette are derived from the current linked cabinet index.
 const dockScale=.18+.68*Math.pow(p,2.3),dx=vx,dy=vy-2;
 const rx=116*dockScale,ry=61*dockScale;
 powerJourneyOctagon(ctx,dx,dy,rx,ry,'#27364a',col,Math.max(1,3.6*dockScale));
 powerJourneyOctagon(ctx,dx,dy+2*dockScale,rx*.84,ry*.72,'#101c31','#9aafa9',Math.max(.6,1.4*dockScale));
 ctx.fillStyle=col;ctx.fillRect(dx-rx*.66,dy+ry*.42,rx*1.32,Math.max(1,2*dockScale));
 powerJourneyText(ctx,trip.portText,dx,dy-ry*.16,Math.max(8,16*dockScale),'#f9efdc',rx*1.56);
 // Compact blocky transport carriage, an original local-world vehicle.
 const cx=w*.5+Math.sin(p*12)*2,cy=h*.88+Math.sin(p*19)*1.8;
 powerJourneyPolygon(ctx,[[cx-64,cy+15],[cx+64,cy+15],[cx+42,cy-21],[cx-42,cy-21]],'#07101d');
 powerJourneyPolygon(ctx,[[cx-53,cy+9],[cx+53,cy+9],[cx+37,cy-23],[cx-37,cy-23]],'#53657a');
 powerJourneyPolygon(ctx,[[cx-45,cy-2],[cx+45,cy-2],[cx+32,cy-29],[cx-32,cy-29]],'#24364d');
 ctx.fillStyle=col;ctx.fillRect(cx-47,cy+5,94,4);
 ctx.fillStyle='#0d1627';ctx.fillRect(cx-27,cy-22,54,16);
 // Original player-like passenger silhouette and two window highlights.
 const passenger=trip.coat;
 ctx.fillStyle=passenger;ctx.fillRect(cx-8,cy-25,16,10);ctx.fillRect(cx-10,cy-15,20,8);
 ctx.fillStyle='#20273e';ctx.fillRect(cx-6,cy-22,12,4);
 ctx.fillStyle=col;ctx.fillRect(cx-39,cy-11,7,5);ctx.fillRect(cx+32,cy-11,7,5);
 // In-world destination card, persistent while the surrounding geometry moves.
 ctx.fillStyle='#10192eea';ctx.fillRect(7,7,w-14,29);
 ctx.fillStyle=col;ctx.fillRect(7,7,4,29);
 powerJourneyText(ctx,trip.portText+'  •  '+trip.label,w*.5,21.5,13,'#f9efdf',w-32);
 if(p<.29){
  // Departure station label recedes naturally from view.
  const s=1-p/.4,sw=110*s,sh=17*s;
  ctx.fillStyle='#10192f';ctx.fillRect(17*s,h*.40,sw,sh);
  powerJourneyText(ctx,'JUNCTION',17*s+sw/2,h*.4+sh/2,Math.max(7,11*s),'#91ffdb',sw-5)
 }else if(p>.74){
  ctx.fillStyle='#0e1d30';ctx.fillRect(w-80,h*.4,73,17);
  powerJourneyText(ctx,'DOCK',w-43.5,h*.4+8.5,10,col,65)
 }
}
function powerJourneyDialog(id,name){
 refresh();
 const entries=getPowerRoms(),index=entries.findIndex(q=>q[0]===id),profile=profileFor(id);
 if(index<0||!profile||profile.readable===false){
  note('This socket is no longer featured or accessible.');return library('featured')
 }
 const entry=entries[index],identity=powerIdentity(profile),slot=index%8;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 panel('Through the cord');cabinetMode='travel';cabinetId=id;body.dataset.cabinetPanel='travel';
 const current=token,trip={id,identity,index,slot,label:entry[1],portText:'PORT '+String(index+1).padStart(2,'0'),
  colour:powerLinkedColour(entry,slot),coat:coats[save.coat]||coats[0],progress:0,last:null,
  elapsed:0,duration:reduced?2400:3600,reduced,token:current};
 powerJourneyRun=trip;
 const heading=add('div','');heading.style.cssText='display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin:2px 0 8px;min-width:0';
 const destination=add('div','',heading);destination.style.cssText='min-width:0;overflow-wrap:anywhere';
 const port=add('small',trip.portText+' · BANK '+(Math.floor(index/8)+1),destination);port.style.cssText='display:block;color:'+trip.colour+';font-variant-numeric:tabular-nums';
 const title=add('strong',trip.label,destination);title.style.cssText='display:block;font-size:clamp(15px,2.6vw,19px);line-height:1.3';
 const mode=add('span','LOCAL CABINET',heading);mode.style.cssText='color:#b6c9d8;font-size:10px;letter-spacing:.08em;text-align:right;flex-shrink:0';
 const canvas=add('canvas','');canvas.id='power-trip-canvas';canvas.width=480;canvas.height=168;
 canvas.setAttribute('aria-label','Original cable shuttle travelling to '+trip.portText);
 canvas.style.cssText='width:100%;height:auto;max-height:min(36vh,156px);object-fit:contain;background:#10172b;border:1px solid #667a90;border-radius:10px;image-rendering:auto;margin:0 auto 7px';
 const captions=add('div','');captions.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0;color:#c8d6e7;font-weight:650;font-size:12px';
 const phase=add('span',reduced?'Departure · reduced motion':'Departure from junction',captions);phase.id='power-trip-phase';phase.setAttribute('role','status');
 const percent=add('span','0%',captions);percent.id='power-trip-percent';percent.style.fontVariantNumeric='tabular-nums';
 const progress=add('progress','');progress.id='power-trip-progress';progress.max=100;progress.value=0;
 progress.setAttribute('aria-label','Cable journey progress');
 progress.style.cssText='display:block;width:100%;height:9px;accent-color:'+trip.colour+';margin:0 0 9px';
 const actions=add('div','');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:stretch';
 const actionStyle='flex:1 1 130px;min-width:0;min-height:44px;margin:0';
 let completed=false,lastDraw=-100,lastStep=-1,lastPhase=-1;
 function valid(){return !completed&&token===current&&dlg.open&&powerJourneyRun===trip}
 function finish(){
  if(!valid()||document.hidden)return;
  completed=true;powerJourneyRun=null;refresh();
  const linked=profileFor(id),position=getPowerRoms().findIndex(q=>q[0]===id);
  // Identity and active bank location must still match the departure choice.
  // An updated display title is harmless; a replacement file/grant is not.
  if(position!==index||!powerActive(id)||!linked||linked.readable===false||powerIdentity(linked)!==identity){
   cabinetStatus='The cabinet link changed during travel. Select the current game again.';return library('featured')
  }
  game(id,getPowerRoms()[position][1])
 }
 const skip=add('button','Skip to cabinet',actions);skip.className='go';skip.style.cssText=actionStyle;skip.onclick=finish;
 const cancel=add('button','Return to junction',actions);cancel.style.cssText=actionStyle;cancel.onclick=back;
 powerJourneyFrame(canvas,trip,reduced ? .50 : 0);
 function frame(ms){
  if(!valid()){if(powerJourneyRun===trip)powerJourneyRun=null;return}
  if(document.hidden){trip.last=null;requestAnimationFrame(frame);return}
  if(trip.last!==null)trip.elapsed+=Math.min(200,Math.max(0,ms-trip.last));
  trip.last=ms;trip.progress=limit(trip.elapsed/trip.duration,0,1);
  const step=Math.floor(trip.progress*20),part=trip.progress<.25?0:trip.progress<.80?1:2;
  if(part!==lastPhase){
   lastPhase=part;phase.textContent=['Departure from junction','Through the cable rail','Approaching '+trip.portText][part]+(reduced?' · reduced motion':'');
  }
  if(step!==lastStep){lastStep=step;progress.value=Math.round(trip.progress*100);percent.textContent=Math.round(trip.progress*100)+'%'}
  if(!reduced&&(ms-lastDraw>=33||trip.progress>=1)){lastDraw=ms;powerJourneyFrame(canvas,trip,trip.progress)}
  if(trip.progress>=1){finish();return}
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame);
}
// A hidden page never catches up or opens a cabinet in the background. The
// next visible frame continues from the same travelled distance.
document.addEventListener?.('visibilitychange',()=>{if(powerJourneyRun)powerJourneyRun.last=null});
