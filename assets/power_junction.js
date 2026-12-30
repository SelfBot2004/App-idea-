'use strict'
// Original indoor power-strip junction and three connected venues.
// Visual wiring is fantasy arcade architecture, not real electrical instructions.
const powerRoomNames=Object.freeze(['Power Junction','Off-Duty Lounge','Newsreel Cinema','Maintenance Workshop']);
const powerRoomTones=Object.freeze(['#8dffdc','#ffbd86','#d2b5ff','#8bd7ff']);
// Longitudinal interchange: 18 × 34 m of walking area, two active banks facing inward.
const powerJunctionBounds=Object.freeze([-9,9,-17,17]);
const powerSocketAnchors=Object.freeze([-1,1].flatMap(side=>[-12,-4,4,12].map(z=>Object.freeze({x:side*8.25,z,side,guestForward:Object.freeze({x:-side,z:0})}))));
const powerVenueAnchors=Object.freeze({9:{x:-8.25,z:16.15,side:-1},10:{x:8.25,z:16.15,side:1},11:{x:4.8,z:-16.3,end:-1}});
const powerUtilityAnchors=Object.freeze({community:{x:-4.8,z:-16.3,end:-1},bank:{x:0,z:-16.3,end:-1}});
const powerFurniture=Object.freeze([
 {kind:'bench',x:-6.85,z:-8,w:1.04,d:3.2,facing:1},{kind:'plant',x:-6.6,z:-5.95,w:1.12,d:1.12},
 {kind:'bench',x:6.85,z:8,w:1.04,d:3.2,facing:-1},{kind:'plant',x:6.6,z:5.95,w:1.12,d:1.12},
 {kind:'bench',x:-6.85,z:8,w:1.04,d:3.2,facing:1},{kind:'plant',x:-6.6,z:10.15,w:1.12,d:1.12},
 {kind:'bench',x:6.85,z:-8,w:1.04,d:3.2,facing:-1},{kind:'plant',x:6.6,z:-10.15,w:1.12,d:1.12},
 {kind:'kiosk',x:-6.4,z:0,w:1.55,d:2.24,facing:1},{kind:'kiosk',x:6.4,z:0,w:1.55,d:2.24,facing:-1}
]);
function powerDoorFace(a){const x=a.side*9.40,z=a.z;return [[x,.08,z-2.4],[x,.08,z+2.4],[x,6.15,z-2.4],[x,6.15,z+2.4]]}
function powerEndDoorFace(a){if(a.side){const x=a.side*9.40,z=a.z;return [[x,.08,z-1.63],[x,.08,z+1.63],[x,4.55,z-1.63],[x,4.55,z+1.63]]}const z=a.end*17.55,x=a.x;return [[x-1.63,.08,z],[x+1.63,.08,z],[x-1.63,4.55,z],[x+1.63,4.55,z]]}
function powerJunctionSpawn(from){
 const a=powerVenueAnchors[from];
 return a?(a.side?{x:a.x-a.side*1.5,z:a.z}:{x:a.x,z:a.z-a.end*1.5}):{x:0,z:8}
}
// Lane state is regenerated on the same layout refresh as the exact cabinet IDs.
// No ambient passenger can launch a game, change a save or intercept a hit target.
let powerJunctionLanes=[];
const powerJunctionReducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function powerLinkedColour(entry,slot){return powerCuratedColor(entry)||powerRoomTones[(slot%3)+1]}
function powerLane(entry,slot){
 const a=powerSocketAnchors[slot],{x,z,side}=a,id=entry[0],seed=powerCuratedHash(id),sign=seed&1?1:-1;
 const bend=.24+((seed>>>3)%4)*.075,join=z+sign*bend;
 const path=[[x-side*.38,z],[x-side*.72,z],[side*5.6,join],[side*3.25,join],[side*.9,z]];
 const outbound=[[.9,-16.45],[.9,z],[side*3.25,join],[side*5.6,join],[x-side*.77,z]],
 inbound=[[x-side*.77,z],[side*5.6,join],[side*3.25,join],[-.9,z],[-.9,-16.45]];
 return {id,slot,x,z,socketZ:z,guestForward:a.guestForward,side,join,seed,colour:powerLinkedColour(entry,slot),path,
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
   stage==='inbound'?powerPathSample(lane.inbound,(phase-outTime-arrivalPause)*speed):{x:lane.x+lane.guestForward.x*.77,z:lane.z,angle:lane.side*pi/2};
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
  bounds=powerJunctionBounds.slice();
  const entries=powerEntries();
  powerSocketAnchors.forEach((a,i)=>{
   const e=entries[i],{x,z}=a;
   if(e){const [id,name]=e;const lane=powerLane(e,i);powerJunctionLanes.push(lane);point(x,z,name,()=>enterPowerSocket(id,name),lane.colour,1.0,1.28);points.at(-1).romId=id}
   else point(x,z,'Link game',library,'#b6b8cd',.97,1.28);
   Object.assign(points.at(-1),{socketSlot:i,doorFace:powerDoorFace(a),guestForward:a.guestForward});
  });
  const community=powerUtilityAnchors.community,bank=powerUtilityAnchors.bank;
  point(community.x,community.z,'Community',()=>travel(-1,26.3),sky,1.12,.62);
  Object.assign(points.at(-1),{venueId:-1,doorFace:powerEndDoorFace(community)});
  point(bank.x,bank.z,'Next bank',powerBankNext,cream,1.12,.62);
  points.at(-1).doorFace=powerEndDoorFace(bank);
  for(let i=1;i<=3;i++){
   const a=powerVenueAnchors[i+8];
   point(a.x,a.z,powerRoomNames[i],()=>travel(i+8),powerRoomTones[i],1.15,.55);
   Object.assign(points.at(-1),{venueId:i+8,doorFace:powerEndDoorFace(a)});
  }
  // Collision footprints are exactly the visible seating and planter bounds;
  // the wide main rail, two side aisles and south cross-aisle stay clear.
  for(const f of powerFurniture)wall(f.x,f.z,f.w,f.d);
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
  if(typeof arcadeLoungeLayout==='function')arcadeLoungeLayout();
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
// Junction-only solid chamfer and hollow bevel. The large casing and each
// recess use a real front/back depth, not a flat menu-like rectangle.
function powerChamferLoop(x,y,z,w,h,c){
 const a=w*.5,b=h*.5;const r=Math.min(c,a*.8,b*.8);
 return [[x-a+r,y-b,z],[x+a-r,y-b,z],[x+a,y-b+r,z],[x+a,y+b-r,z],
  [x+a-r,y+b,z],[x-a+r,y+b,z],[x-a,y+b-r,z],[x-a,y-b+r,z]]
}
function powerSolidPanel(x,y,z,w,h,c,depth,face,edge){
 const front=powerChamferLoop(x,y,z,w,h,c),back=powerChamferLoop(x,y,z-depth,w+.04,h+.04,c+.02);
 for(let i=0;i<front.length;i++){
  const j=(i+1)%front.length;
  quad(back[i],back[j],front[j],front[i],edge,i===4?1.18:i===0?.68:.86);
  vertex([x,y,z],face,.98);vertex(front[i],face,i>=4?.97:1.02);vertex(front[j],face,j>=4?.97:1.02)
 }
}
function powerRecessFrame(x,y,z,w,h,iw,ih,c,depth,col){
 const outer=powerChamferLoop(x,y,z,w,h,c),inner=powerChamferLoop(x,y,z-depth,iw,ih,c*.6);
 for(let i=0;i<outer.length;i++){
  const j=(i+1)%outer.length;
  quad(outer[i],outer[j],inner[j],inner[i],col,i===0?1.09:i===4?.66:i===2||i===6?.82:.93)
 }
}
function powerFastener(x,y,z,col='#b8aa8c'){
 // Tiny bolts are fan polygons, not heavyweight rings or degenerate quads.
 for(const [radius,depth,colour,n] of [[.036,z,'#303b49',8],[.024,z+.002,col,6]]){
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=(i+1)*tau/n;
   vertex([x,y,depth],colour,1);vertex([x+cos(a)*radius,y+sin(a)*radius,depth],colour,1);
   vertex([x+cos(b)*radius,y+sin(b)*radius,depth],colour,1)
  }
 }
 rect(x,y-.006,z+.004,.046,.012,'#536272')
}
function powerPortal(x,z,i){
 const c=powerRoomTones[i+1];
 // A flush transit threshold: dark recess, brushed metal rails and an
 // overhead-view chevron, not a raised floor button or collision.
 tile(x,.021,z,3.28,1.16,'#101b2a');
 tile(x,.023,z,3.14,1.04,'#7a7164');
 tile(x,.026,z,3.00,.90,'#263647');
 for(let dz of [-.43,.43])tile(x,.030,z+dz,2.96,.058,c);
 for(let side of [-1,1]){
  tile(x+side*1.45,.033,z,.065,.78,c);
  for(let j=-2;j<=2;j++)tile(x+side*1.24,.035,z+j*.149,.18,.041,'#8e9388')
 }
 for(let j=-1;j<=1;j++){
  const a=x+j*.34;
  quad([a-.105,.037,z-.15],[a+.105,.037,z-.15],[a+.105,.037,z+.02],[a-.105,.037,z+.02],c);
 }
 // Original curb-side architectural sign is within the previous sign volume.
 const dz=z-.53;
 powerSolidPanel(x,.204,dz,2.97,.34,.055,.08,'#202c3e','#7a6e5e');
 rect(x,.100,dz+.003,2.79,.035,c);
 label(x,.257,dz+.011,powerRoomNames[i+1].toUpperCase(),c,.115,2.80,'850');
}
function powerDoorEmblem(x,y,z,theme,col){
 // Original abstract window medallions, not copied franchise artwork.
 arch(x,y,z,0,.52,'#101d2c',0,tau,24);
 arch(x,y,z+.003,.445,.056,col,0,tau,24);
 const k=theme?.motif??-1;
 if(k===0||k===3||k===6){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(k===3&&(i+j)%2!==0)continue;
   rect(x+i*.23,y+j*.20-.065,z+.011,.135,.13,col)
  }
 }else if(k===1){
  for(let j=-1;j<=1;j++){
   const a=x+j*.22;quad([a-.11,y-.23,z+.011],[a+.02,y-.23,z+.011],[a+.15,y+.23,z+.011],[a+.02,y+.23,z+.011],col)
  }
 }else if(k===2||k===4){
  arch(x,y,z+.011,.285,.055,col,0,tau,20);arch(x,y,z+.013,0,.10,cream,0,tau,12);
  for(let j=0;j<6;j++)rect(x+.265*cos(j*tau/6),y+.265*sin(j*tau/6)-.032,z+.013,.065,.065,cream)
 }else if(k===5||k===7){
  for(let side of [-1,1]){arch(x+side*.19,y,z+.011,.115,.055,col,0,tau,16);rect(x+side*.19,y-.10,z+.014,.028,.19,cream)}
 }else if(k===8){
  rect(x,y-.23,z+.011,.54,.46,col);
  for(let j=-1;j<=1;j++)rect(x+j*.17,y-.215,z+.014,.032,.43,'#624b3e');
  rect(x,y-.16,z+.015,.50,.065,cream);rect(x,y+.12,z+.015,.50,.065,cream)
 }else if(k===9){
  for(let j=0;j<3;j++)arch(x+.21*cos(j*tau/3),y+.21*sin(j*tau/3),z+.011,0,.085,col,0,tau,12);
 }else{
  rect(x,y-.12,z+.011,.30,.24,col)
 }
}
// Local facade geometry is authored facing +z then rigidly rotated into actual
// world door orientation. Only the new range of baked vertices/labels/lights
// is transformed; no per-frame mesh copies, new draw calls or fake gate hits.
function powerLocalFrame(x,z,angle,fn){
 const vi=vertices.length,li=labels.length,gi=lights.length,c=cos(angle),q=sin(angle);
 fn();
 const t=(a,b)=>[x+a*c+b*q,z-a*q+b*c];
 for(let i=vi;i<vertices.length;i+=6){const p=t(vertices[i],vertices[i+2]);vertices[i]=p[0];vertices[i+2]=p[1]}
 for(let data of [labels.slice(li),lights.slice(gi)])for(let row of data){const p=t(row[0],row[2]);row[0]=p[0];row[2]=p[1]}
}
function powerArchLoop(r,y,z){const pts=[[-r,.09,z],[-r,y,z]];for(let i=1;i<=18;i++){let a=pi-i*pi/18;pts.push([r*cos(a),y+r*sin(a),z])}
 pts.push([r,.09,z]);return pts}
function powerArchReveal(ro,ri,yo,yi,z,back,col){
 const a=powerArchLoop(ro,yo,z),b=powerArchLoop(ri,yi,back);
 for(let j=0;j<a.length-1;j++)quad(a[j],a[j+1],b[j+1],b[j],col,j<2?.80:1);
}
function powerGrandPortal(a,i,entry){
 const theme=powerCuratedProfile(entry),col=entry?(theme?.colour||powerRoomTones[(i%3)+1]):'#9ba5a6';
 powerLocalFrame(a.side*9.40,a.z,-a.side*pi/2,()=>{
  // Tall molded ceramic outlet casing, individually separated from its neighbors.
  powerSolidPanel(0,3.68,-2.12,5.38,7.4,.42,.38,'#d5c9aa','#a99c80');
  for(let s of [-1,1]){
   powerSolidPanel(s*2.39,3.68,-.20,.55,7.40,.19,.76,'#e1d4b5','#ad9b77');
   powerSolidPanel(s*2.30,.42,.05,.65,.82,.12,.54,'#b9a98a','#8b7e66');
   rect(s*2.41,1.04,.07,.061,5.25,'#b4a684');
   powerSolidPanel(s*2.37,6.59,.063,.50,.35,.10,.15,'#c6b390','#99876a');
  }
  powerSolidPanel(0,6.46,-.20,5.40,1.92,.24,.76,'#e0d3b5','#ad9978');
  // A genuine arched reveal, full depth slope warmed by brass/bronze and
  // continuous gold inner sill; not an image, not a textured flat app button.
  powerArchReveal(2.20,2.04,3.20,3.20,.02,-.12,'#f0d5a1');
  powerArchReveal(2.04,1.66,3.20,3.20,-.12,-1.35,'#c7a265');
  powerArchReveal(1.66,1.51,3.20,3.20,-1.35,-1.71,'#8e7049');
  powerArchReveal(1.51,1.47,3.20,3.20,-1.71,-1.73,'#e2be7f');
  tile(0,.045,-.81,3.36,1.66,'#7e7360');
  tile(0,.049,-.79,3.00,1.55,'#b19a75');
  for(let s of [-1,1]){
   rect(s*1.88,.42,-.10,.082,2.65,entry?col:'#8e8270');
   for(let y of [.34,2.83])powerFastener(s*2.05,y,.033,'#d0b893');
   // Tall actual doors recessed well behind the arch architrave.
   powerSolidPanel(s*.72,1.73,-1.75,1.40,3.16,.09,.10,entry?'#665640':'#51483c','#99805a');
   powerSolidPanel(s*.72,1.06,-1.717,1.16,1.50,.045,.03,'#796548','#bd9b61');
   rect(s*.72,.46,-1.68,1.02,.045,'#d1ac6a');
   rect(s*.14,1.30,-1.675,.075,.33,'#dbc69d');
   rect(s*.045,.26,-1.66,.023,2.87,entry?col:'#ac946f');
  }
  // Golden transom with radial ribs, central abstract genre identity and status.
  arch(0,3.20,-1.77,0,1.46,'#67533c',0,pi,24);
  arch(0,3.20,-1.75,1.16,.22,'#b28c50',0,pi,24);
  for(let j=1;j<6;j++){let th=j*pi/6;quad([0,3.2,-1.73],[.041,3.2,-1.73],[1.39*cos(th)+.041,3.2+1.39*sin(th),-1.73],[1.39*cos(th),3.2+1.39*sin(th),-1.73],'#d1ac6a')}
  powerDoorEmblem(0,2.51,-1.67,theme,col);
  powerSolidPanel(0,5.63,.05,4.15,.57,.13,.27,'#302a2c','#a98c5e');
  rect(0,5.393,.054,3.88,.04,entry?col:'#8e8478');
  let name=entry?String(theme?.name||entry[1]):'VACANT · LINK GAME';
  label(0,5.74,.065,name.length>24?name.slice(0,23)+'…':name,'#ff8a70',.25,3.98,'900');
  label(0,5.48,.065,'PORT '+String(powerPage*8+i+1).padStart(2,'0')+'  ·  '+(entry?(theme?.system||'LINKED'):'UNLINKED'),cream,.16,3.9,'800');
  arch(0,6.80,.077,0,.33,'#8b7d65',0,tau,20);
  arch(0,6.80,.082,0,.27,'#cfc09b',0,tau,20);
  rect(0,6.773,.086,.40,.055,'#4e4c45');
  for(let s of [-1,1]){
   arch(s*.79,6.74,.08,0,.12,'#746b57',0,tau,12);
   arch(s*.79,6.74,.085,0,.079,entry?(s<0?'#c99052':'#93d4b1'):'#817c6b',0,tau,12)
  }
  // Broad, flush station threshold at actual interaction point.
  tile(0,.021,1.14,3.78,1.76,'#4b4b44');tile(0,.024,1.14,3.60,1.59,'#9c8b6f');tile(0,.026,1.14,3.39,1.39,'#384b52');
  for(let j of [-1,1])tile(0,.030,1.14+j*.60,3.33,.055,entry?col:'#716f65');
  light(0,3.0,-.32,1.22,'#ffd59b',.13);
  if(entry)light(0,2.48,-1.64,.62,col,.11)
 });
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
 for(const x of [-.9,.9]){
  tile(x,.019,0,.38,33.4,'#172536');tile(x,.021,0,.31,33.35,'#6d6c60');tile(x,.023,0,.22,33.30,'#304754');tile(x,.025,0,.045,33.25,'#90a9a0')
 }
 for(const lane of powerJunctionLanes){
  const {path,colour}=lane;
  for(let j=1;j<path.length;j++){
   powerRouteStrip(path[j-1],path[j],.36,.042,'#111d2d');
   powerRouteStrip(path[j-1],path[j],.29,.044,'#6f6d64');
   powerRouteStrip(path[j-1],path[j],.21,.046,'#29394b');
   powerRouteStrip(path[j-1],path[j],.060,.049,colour)
  }
  for(let j=0;j<2;j++){
   const x=lane.x+lane.guestForward.x*(1.05+j*.39),z=lane.z,d=lane.guestForward.x;
   for(let k of [-1,1])quad([x+d*.14,.047,z+k*.78],[x+d*.14,.047,z+k*.37],[x-d*.10,.047,z+k*.57],[x-d*.18,.047,z+k*.57],colour)
  }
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
  if(Math.abs(view.z-lane.z)>18)continue;
  const selected=target?.romId===lane.id||near?.romId===lane.id;
  const length=lane.pathLength;
  const phase=((seconds*.92+(lane.seed%17)*.3)%length+length)%length;
  const p=powerPathSample(lane.path,length-phase);
  tile(p.x,.057,p.z,.16,.19,selected?cream:lane.colour);
  if(selected){
   rim(lane.x,.061,lane.z,.53,.052,lane.colour,16);
   light(lane.x-lane.guestForward.x*.45,2.48,lane.z,.68,lane.colour,.15)
  }
 }
 for(const a of powerTrafficAt(seconds)){
  // Omit very distant geometry only; all route calculations remain the same.
  if(Math.abs(view.z-a.z)>18)continue;
  powerCourierMesh(a,seconds)
 }
}
function powerJunctionShell(){
 // Terrazzo checkerwork and long longitudinal inlays. The shell extends beyond
 // the exact walking bounds to house real recessed doors on all four walls.
 tile(0,-.035,0,24.6,38.4,'#514a40');
 for(let iz=0;iz<16;iz++)for(let ix=0;ix<10;ix++){
  const x=-10.8+ix*2.4,z=-18+iz*2.4;
  tile(x,0,z,2.375,2.375,['#a79c88','#b0a48f','#a39985','#aa9e89'][(iz*7+ix*3)%4]);
  if((ix+iz)%2===0){tile(x-.55,.003,z+.41,.07,.055,'#c2b39c');tile(x+.51,.004,z-.47,.11,.065,'#877e70')}
 }
 tile(0,.010,0,4.7,34.75,'#b0a18c');
 for(let s of [-1,1]){
  tile(s*2.4,.014,0,.086,34.75,'#8d7655');tile(s*2.53,.016,0,.044,34.75,'#cfc098');
  tile(s*8.95,.015,0,.08,34.8,'#756651');
  // Dark masonry backing between individual cream outlet pillars.
  block(s*12.10,0,0,.32,9.22,38.0,'#a79c83');
  for(let z=-16;z<=16;z+=8){
   block(s*10.9,0,z,.63,8.96,.35,'#6d6b60');
   block(s*11.03,7.52,z,.76,1.52,.62,'#b8a88d');
  }
  // Ledges and regular clerestory windows on both long sides, over socket bays.
  for(let z=-15.7;z<16;z+=3.94){
   powerLocalFrame(s*11.90,z,-s*pi/2,()=>{
    powerSolidPanel(0,8.12,0,3.12,1.82,.12,.18,'#66828a','#a68e6c');
    powerSolidPanel(0,8.12,.023,2.78,1.50,.08,.05,'#afc8c4','#8b806b');
    for(let x of [-.85,0,.85])rect(x,7.41,.03,.053,1.42,'#817b68');
    rect(0,8.14,.031,2.77,.055,'#817b68')
   })
  }
  block(s*11.42,7.13,0,.45,.27,37.4,'#aa9471');
  block(s*11.46,9.08,0,.44,.19,37.4,'#84775f');
 }
 // North and south monumental end walls; window assembly above the end portals.
 // The southern end is an intentional camera-side cutaway, as in a playable dollhouse.
 for(let end of [-1])powerLocalFrame(0,end*19.05,end===1?pi:0,()=>{
  block(0,0,-.32,24.4,9.15,.32,'#c7b99d');
  for(let j of [-9,-4.5,0,4.5,9]){
   block(j,0,-.056,.22,8.92,.24,'#a09276')
  }
  for(let x of [-8.5,-4.25,0,4.25,8.5]){
   powerSolidPanel(x,7.02,.035,3.80,3.42,.13,.12,'#607c85','#b9a889');
   powerSolidPanel(x,7.02,.075,3.44,3.06,.08,.05,'#a6c8c7','#8f8066');
   for(let j of [-1.10,0,1.10])rect(x+j,5.52,.088,.055,3.0,'#8a7e64');
   rect(x,6.98,.09,3.42,.067,'#8a7e64')
  }
  // Glazed northern gable closes the tall vault, rather than exposing a black
  // void above the end wall. Each original sloped bay follows the real ribs.
  const gable=[[-11.65,9.15],[-9.5,10.7],[-6.5,11.9],[-3.3,12.7],[0,12.95],[3.3,12.7],[6.5,11.9],[9.5,10.7],[11.65,9.15]];
  for(let j=1;j<gable.length;j++){
   const a=gable[j-1],b=gable[j],x0=a[0],x1=b[0];
   quad([x0,9.12,-.015],[x1,9.12,-.015],[x1,b[1],-.015],[x0,a[1],-.015],'#ad9e81');
   const l=x0+.15,r=x1-.15,ly=a[1]+(b[1]-a[1])*.15/(x1-x0)-.17,ry=b[1]-(b[1]-a[1])*.15/(x1-x0)-.17;
   if(Math.min(ly,ry)>9.50){
    quad([l,9.38,.007],[r,9.38,.007],[r,ry,.007],[l,ly,.007],'#93b9b9');
    let m=(l+r)/2,mh=(ly+ry)/2;
    rect(m,9.38,.018,.065,mh-9.38,'#84795f');
    rect((l+r)/2,10.05,.021,r-l,.065,'#8d8168')
   }
  }
 });
 // Tall barrel vault ribs, structural mansard panels and slim hanging rail.
 for(const z of [-19.2,-17,-11.34,-5.68,-.02,5.64,11.30,16.96]){
  const roof=[[-11.9,8.9,z],[-9.5,10.7,z],[-6.5,11.9,z],[-3.3,12.7,z],[0,12.95,z],[3.3,12.7,z],[6.5,11.9,z],[9.5,10.7,z],[11.9,8.9,z]];
  powerTube(roof,.19,'#a99b7e',8);
  for(let j=1;j<roof.length;j++){
   const p=roof[j-1],q=roof[j],end=z===-19.2?-17:z+5.68,a=[p[0],p[1]+.03,end],b=[q[0],q[1]+.03,end];
   if(z<16.9)quad(p,q,b,a,j%2?'#aaa08a':'#b4a58d',.82)
  }
 }
 for(let s of [-1,1]){
  block(s*4.8,8.52,0,.27,.22,35.4,'#766d60');
  for(let z=-15;z<=15;z+=5){
   block(s*4.8,8.14,z,.15,.38,.16,'#8d7c63');
   block(s*4.8,7.86,z,1.30,.18,.53,'#554b3d');
   block(s*4.8,7.79,z,1.14,.08,.44,'#e7d1ac');
   light(s*4.8,7.76,z,2.1,'#ffdfa5',.09)
  }
 }
}
function powerEndAccess(a,title,col){
 powerLocalFrame(a.side?a.side*9.40:a.x,a.side?a.z:a.end*17.55,a.side?-a.side*pi/2:(a.end===1?pi:0),()=>{
  powerSolidPanel(0,2.35,-1.18,3.58,4.70,.19,.29,'#c8b89b','#9c8866');
  for(let s of [-1,1])powerSolidPanel(s*1.55,2.27,-.15,.49,4.55,.12,.70,'#e0cfad','#a99774');
  powerSolidPanel(0,4.36,-.13,3.58,.70,.14,.72,'#d8c6a0','#aa9270');
  powerArchReveal(1.46,1.18,2.83,2.83,.02,-.71,'#b99a67');
  for(let s of [-1,1]){
   powerSolidPanel(s*.565,1.50,-.76,1.10,2.85,.08,.08,'#394951','#7b7564');
   rect(s*.565,.5,-.716,.94,1.20,'#293e4b');rect(s*.12,1.08,-.70,.07,.32,'#d2b18a')
  }
  arch(0,2.83,-.78,0,1.16,'#334954',0,pi,20);
  arch(0,2.83,-.75,.94,.17,'#967e55',0,pi,20);
  rect(0,.22,-.69,.044,2.54,col);
  powerSolidPanel(0,4.57,.028,3.35,.49,.09,.18,'#302c30','#9b855f');
  label(0,4.59,.041,title,'#ff9076',.185,3.20,'900');
  tile(0,.025,1.20,3.16,1.67,'#3c4b52');tile(0,.028,1.20,3.02,1.52,'#978469');
  tile(0,.030,1.20,2.85,1.37,'#465356');tile(0,.032,.57,2.75,.065,col);
  light(0,3.08,-.22,1.05,'#ffcd8e',.12)
 })
}
function powerConcourseBench(f){
 const {x,z,w,d,facing}=f;
 // Each solid bench's visible footprint stays inside its exact collision box.
 for(let side of [-1,1]){
  block(x+side*(w*.5-.24),.015,z,.26,.39,d-.13,'#756751');
  block(x+side*(w*.5-.12),.37,z,.12,.30,d-.13,'#af966a');
 }
 block(x,.40,z,w-.055,.12,d-.05,'#946d49');
 for(let j=0;j<3;j++)block(x,.522,z-.25+j*.25,w-.075,.075,.22,['#b18b5f','#9d7a52','#ac865b'][j]);
 const rear=z-facing*.31;
 block(x,.57,rear,w-.07,.49,.12,'#66574d');
 for(let j=0;j<3;j++)block(x,.61+j*.14,rear+facing*.035,w-.09,.105,.08,'#a68a63');
 for(let side of [-1,1])block(x+side*(w*.5-.11),.57,rear,.11,.54,.14,'#7f796b')
}
function powerConcoursePlant(f){
 const {x,z,w,d}=f;
 // A low solid container, soil inset and original angular evergreen foliage.
 block(x,.02,z,w,.58,d,'#384e54');
 block(x,.58,z,w,.09,d,'#827463');
 tile(x,.676,z,w-.19,d-.19,'#342d31');
 for(let n=0;n<5;n++){
  const angle=n*tau/5,a=x+.14*cos(angle),b=z+.14*sin(angle),h=.61+(n%3)*.22;
  pillar(a,.69,b,.021,h,'#447552',6);
  for(let j=0;j<4;j++){
   const t=angle+j*1.62,u=.24+(.07*((n+j)%3)),y=.78+h*(.22+j*.17),
    dx=cos(t),dz=sin(t),lx=-dz*.12,lz=dx*.12;
   quad([a+lx,y,b+lz],[a+dx*u*.73+lx,y+.16,b+dz*u*.73+lz],[a+dx*u,y+.25,b+dz*u],[a+dx*u*.55-lx,y+.10,b+dz*u*.55-lz],
    ['#356d4f','#477e5d','#61946a','#2e6147'][(n+j)%4])
  }
 }
}
function powerInfoKiosk(f){
 // Stable freestanding original rail timetable tower, inside a side seating bay.
 powerLocalFrame(f.x,f.z,f.facing*pi/2,()=>{
  block(0,.04,0,2.10,.18,1.46,'#8b7e62');block(0,.21,0,1.48,.18,1.02,'#5b625d');
  powerSolidPanel(0,1.49,.35,1.94,2.45,.19,.64,'#c8bba0','#88795d');
  powerSolidPanel(0,1.85,.42,1.74,1.43,.095,.06,'#243a46','#8d8063');
  rect(0,2.38,.43,1.59,.057,ice);
  label(0,2.21,.435,'STATION GUIDE',cream,.16,1.47,'900');
  label(0,1.91,.435,'NORTH · COMMUNITY',ice,.10,1.48,'800');
  label(0,1.69,.435,'WEST 01–04',cream,.10,1.45,'800');
  label(0,1.48,.435,'EAST 05–08',cream,.10,1.45,'800');
  label(0,1.26,.435,'SOUTH · LOUNGE',ice,.10,1.45,'800');
  for(let s of [-1,1])rect(s*.67,.61,.43,.13,.12,'#a48b61');
 })
}
function powerHall(){
 powerJunctionShell();
 const entries=powerEntries();
 for(const a of powerSocketAnchors)powerGrandPortal(a,powerSocketAnchors.indexOf(a),entries[powerSocketAnchors.indexOf(a)]);
 // Two giant bus conduits visibly tie all sockets together high above the outlet faces.
 for(let side of [-1,1]){
  powerTube([[side*10.88,5.86,-18.6],[side*10.88,7.28,-17.0],[side*10.88,7.28,-9],[side*10.88,7.28,0],[side*10.88,7.28,9],[side*10.88,7.28,17.1]],.35,'#424a4a',12);
  powerTube([[side*10.41,7.65,-17],[side*10.41,7.65,-8],[side*10.41,7.65,0],[side*10.41,7.65,8],[side*10.41,7.65,17]],.14,'#ad8d58',10);
  for(const a of powerSocketAnchors.filter(a=>a.side===side)){
   block(side*10.51,6.83,a.z,.48,.64,.52,'#ae9974')
  }
 }
 powerLiveLanes();
 for(let a of [powerUtilityAnchors.community,powerUtilityAnchors.bank,...Object.values(powerVenueAnchors)]){
  const names=a===powerUtilityAnchors.community?['COMMUNITY',sky]:a===powerUtilityAnchors.bank?['SOCKET BANK',cream]:[powerRoomNames[Number(Object.keys(powerVenueAnchors).find(k=>powerVenueAnchors[k]===a))-8].toUpperCase(),powerRoomTones[Number(Object.keys(powerVenueAnchors).find(k=>powerVenueAnchors[k]===a))-8]];
  powerEndAccess(a,...names)
 }
 // Suspended readable concourse title, central navigation entirely underneath.
 powerSolidPanel(0,5.95,-13.9,8.1,.96,.14,.32,'#2b383d','#aa9876');
 rect(0,5.55,-13.89,7.75,.06,'#b3c8b9');
 label(0,6.08,-13.884,'POWER JUNCTION',cream,.42,7.7,'900');
 label(0,5.72,-13.881,'WEST 01–04  ·  EAST 05–08',ice,.18,7.5,'750');
 for(const f of powerFurniture){
  if(f.kind==='plant')powerConcoursePlant(f);
  else if(f.kind==='kiosk')powerInfoKiosk(f);
  else powerLocalFrame(f.x,f.z,f.facing*pi/2,()=>powerConcourseBench({x:0,z:0,w:f.d,d:f.w,facing:1}))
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
 if(typeof arcadeLoungeGeometry==='function')arcadeLoungeGeometry();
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
 // Actual metadata nameplate mounted over the physical threshold.
 const title=String(theme.title||actualName),name=String(theme.name),col=theme.colour;
 powerSolidPanel(x,4.14,z+.045,2.73,.52,.07,.21,'#34262a','#8f7550');
 rect(x,3.918,z+.051,2.57,.035,col);
 label(x,4.245,z+.060,name.length>18?name.slice(0,17)+'…':name,'#ff7868',.228,2.50,'900');
 label(x,4.025,z+.060,title.length>25?title.slice(0,24)+'…':title,'#ffe1b5',.168,2.49,'800');
}
function powerCuratedPlatform(x,t){
 // Flat decals only, within exact original socket point floor; no new collision.
 const z=1.10,c=t.colour,k=t.motif;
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
