'use strict'
const navy='#151735',blue='#354775',brass='#c88455',cream='#ffdf99',ice='#88ffe4',rose='#ff7a95',violet='#bd99ff',sky='#79ccff',orange='#ff995a',shadow='#1c203d'
function randomSource(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function skyline(){
 let rand=randomSource(418)
 rect(0,-6,-60,280,53,'#fa836e','#22105b')
 rect(0,10,-59.9,280,38,'#9251a0','#171345')
 for(let j=0;j<125;j++)rect(rand()*156-78,10+rand()*25,-58,.09,.09,cream)
 arch(9,18,-53,0,3.2,'#ffe9ba',0,tau,48)
 light(9,18,-53,6,orange,.22)
 for(let i=-20;i<=20;i++){
  const x=i*3,h=6+rand()*8
  rect(x,0,-35,3.1,h,'#332454','#604182')
  rect(x,h,-35,1.6,.6,'#59427c')
  if(i%3===0){rect(x,h,-35,.08,2,blue);rect(x,h+2,-35,.1,.12,rose)}
  for(let a=0;a<3;a++)for(let b=5;b<h-.6;b+=.72)
   if(rand()>.35)rect(x+a*.68-.72,b,-34.9,.35,.24,rand()>.8?'#ffbf8c':'#a483bf')
 }
 // A viaduct passes behind the old ticket hall.
 block(0,4.38,-12,116,.6,3.4,navy)
 rect(0,4.69,-10.25,116,.05,cream)
 for(let i=-8;i<=8;i++){
  rect(i*6,0,-11,1,4.6,navy)
  arch(i*6+3,1.5,-10.8,2.6,.45,navy)
  rect(i*6,4.85,-13,.12,3.5,navy)
 }
 rect(0,8.22,-13,120,.055,navy)
}
function tram(){
 let p=(t%42)*3.9-81
 for(let i=0;i<4;i++){
  const a=p+i*7.1
  if(Math.abs(a-view.x)>34)continue
  block(a,5,-12,6.92,1.68,2,'#b84861')
  block(a,6.65,-12,6.76,.18,1.85,'#fc936c')
  rect(a,5.44,-10.98,6.9,1.08,navy)
  for(let j=-3;j<=3;j++)rect(a+j*.91,5.57,-10.95,.72,.8,j%3?'#ffbb73':'#a45a67',cream)
  rect(a,5.2,-10.96,6.9,.07,cream)
  if(i===3){rect(a+3.23,5.3,-10.94,.22,.25,cream);light(a+3.23,5.4,-10.9,1.8,cream)}
 }
}
function paving(span,inside){
 tile(0,-.025,0,span*2+4,18,navy)
 for(let a=-span;a<=span;a+=2)for(let b=-6;b<8;b+=2){
  const dark=(a+b)%4===0
  tile(a,0,b,1.973,1.973,inside?(dark?'#513347':'#59394b'):(dark?'#39395b':'#3f4264'))
  if(!inside)tile(a+.96,.004,b+.96,.075,.075,'#adaa98')
 }
 if(!inside){
  for(let z of [-2.65,3.64]){
   tile(0,.009,z,span*2,.24,'#202541')
   tile(0,.012,z,span*2,.045,'#f4b567')
   for(let a=-span;a<span;a+=2)tile(a,.014,z,.24,.15,cream)
  }
  for(let x=-24;x<=24;x+=8){
   rim(x,.013,.5,1.69,.04,'#b88a71')
   rim(x,.013,.5,1.51,.025,'#998074')
   for(let j=0;j<8;j++)tile(x+1.35*cos(j*pi/4),.015,.5+1.35*sin(j*pi/4),.1,.1,cream)
  }
  for(let s of [-1,1]){
   block(29*s,.01,1,.24,.8,13,blue)
   block(29*s,.81,1,.32,.05,13,cream)
  }
  block(0,-.08,6.96,60,.15,.6,navy)
  for(let x=-29;x<=29;x++)tile(x,.08,6.94,.68,.21,cream)
 }
}
function lantern(x,z,h){
 pillar(x,.02,z,.28,.22,navy)
 pillar(x,.24,z,.15,.32,brass)
 pillar(x,.56,z,.077,h-.56,navy)
 pillar(x,h,z,.26,.12,brass)
 pillar(x,h+.12,z,.18,.57,cream,6,.25)
 pillar(x,h+.68,z,.34,.21,navy,6,.06)
 light(x,h+.4,z,1.25,orange,.4)
}
function bench(x,z){
 block(x,.01,z,2.35,.035,1.04,shadow)
 for(let s of [-1,1]){
  block(x+.85*s,.04,z,.12,.46,.64,navy)
  block(x+.85*s,.36,z-.28,.1,.71,.1,navy)
 }
 for(let i=0;i<3;i++)block(x,.47,z-.2+i*.24,2.2,.085,.2,'#ac6350')
 for(let h of [.71,.92])block(x,h,z-.3,2.2,.18,.09,'#ce875b')
}
function pot(x,z,h=1){
 pillar(x,0,z,.35,.49,brass,8,.48)
 pillar(x,.44,z,.5,.1,cream,8)
 for(let i=0;i<7;i++){
  let a=i*2.4
  pillar(x+cos(a)*.21,.55,z+sin(a)*.21,.19,h*(.55+.22*(i%3)),['#3eaf8f','#278987','#72cd94'][i%3],5,.02)
 }
}
function tree(x,z){
 let rand=randomSource(155+x)
 pillar(x,.01,z,.93,.28,blue,12)
 pillar(x,.29,z,.94,.075,brass,12)
 pillar(x,.36,z,.82,.035,navy,12)
 pillar(x,.4,z,.19,1.75,'#653550',7,.105)
 for(let i=0;i<16;i++){
  let a=i*2.4,r=rand()*1.04,k=rand()*.32+.47
  let u=x+cos(a)*r,v=z+sin(a)*r,h=1.96+rand()*.57-r*.42
  pillar(u,h,v,k*.62,k*.7,['#8d416f','#b64671','#d55474'][i%3],6,k)
  pillar(u,h+k*.7,v,k,k*.9,['#ff8092','#f86d8e','#f991a6'][i%3],6,k*.41)
 }
}
function machine(x,z,col,kind=0){
 block(x,0,z,1.22,2,.82,navy)
 block(x,.14,z+.42,1.13,1.78,.03,col)
 rect(x,.71,z+.46,.98,1.06,navy)
 if(kind===0){
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)rect(x-.34+i*.22,.82+j*.31,z+.47,.135,.21,[cream,rose,ice][(i+j)%3])
  rect(x,.29,z+.46,.67,.16,navy)
 }else{
  rect(x,.93,z+.48,.79,.68,'#354479',navy)
  for(let i=0;i<5;i++)rect(x-.3+i*.14,1.31,z+.5,.085,.075,i%2?ice:orange)
  rect(x,1,z+.5,.16,.04,cream)
  block(x,.67,z+.51,1.23,.11,.32,blue)
  pillar(x-.28,.78,z+.59,.055,.15,rose,6)
  pillar(x+.24,.78,z+.59,.07,.046,cream,7)
 }
 rect(x,1.92,z+.45,1.05,.05,cream)
 light(x,1.81,z+.45,1,col,.18)
}
function facade(place,i){
 const {x,name,col}=place
 const z=-4.65,wall=['#284061','#50374c','#272e50','#542341','#252f4c','#392e5a','#334758'][i]
 block(x,0,z-.92,7.96,4.05,1.8,wall)
 block(x,3.93,z,8.02,.22,.75,navy)
 block(x,4.15,z,8.02,.075,.72,col)
 block(x,.03,z,7.93,.21,.36,navy)
 for(let s of [-1,1]){
  const u=x+s*2.48
  block(x+s*3.81,.02,z+.12,.32,4.3,.55,blue)
  block(x+s*3.81,3.88,z+.12,.47,.23,.68,brass)
  block(x+s*3.81,.01,z+.12,.5,.44,.69,navy)
  rect(u,.51,z+.04,2.12,2.28,navy)
  rect(u,.64,z+.055,1.91,2,wall,i===2||i===3?'#ffb06c':col)
  for(let j=-1;j<=1;j++)rect(u+j*.48,.64,z+.08,.045,2.05,navy)
  rect(u,2.11,z+.09,2.05,.08,navy)
  block(u,.45,z+.07,2.27,.15,.37,brass)
  for(let j=0;j<5;j++)rect(u-.82+j*.36,.64,z+.11,.25,.16+(j*3+i)%5*.1,navy)
  block(x+s*1.18,0,z+.08,.19,2.98,.39,navy)
  rect(x+s*1.17,0,z+.29,.052,2.81,col)
  light(u,2,z+.11,1.46,col,.14)
 }
 rect(x,.03,z+.01,2.21,2.9,navy)
 rect(x,.11,z+.04,1.96,2.53,'#241c38',wall)
 for(let s of [-1,1]){
  rect(x+s*.51,.77,z+.1,.79,1.64,wall,col)
  rect(x+s*.11,.87,z+.13,.04,.53,cream)
 }
 block(x,0,z+.27,2.56,.07,.81,brass)
 tile(x,.016,z+1.16,2.45,.74,navy)
 tile(x,.018,z+1.45,2.4,.036,col)
 block(x,2.78,z+.17,7.29,.19,.86,navy)
 rect(x,2.85,z+.61,7.22,.055,col)
 block(x,3.08,z+.15,5.97,.77,.4,navy)
 rect(x,3.08,z+.37,5.92,.04,col)
 label(x,3.48,z+.4,name.toUpperCase(),col,.45,5.23,'900')
 for(let s of [-1,1])for(let j=0;j<3;j++)rect(x+s*3.22,3.22+j*.16,z+.28,.37,.046,col)
 light(x,3.45,z+.46,2.2,col,.12)
 if(i===3){
  for(let j=0;j<21;j++)rect(x-3.38+j*.336,2.79,z+.626,.072,.074,cream)
  arch(x,4.1,z+.22,1,.14,brass)
  arch(x,4.1,z+.24,.81,.09,cream)
  for(let j=-3;j<=3;j++)rect(x+j*.13,4.19,z+.26,.05,.52-Math.abs(j)*.09,col)
 }else if(i===2){
  for(let j=0;j<20;j++)block(x-3.42+j*.36,2.61,z+.49,.36,.27,.51,j%2?'#e16c56':cream)
 }else if(i===4){
  for(let s of [-1,1])machine(x+s*2.58,-3.97,col,1)
 }else if(i===5){
  for(let j=0;j<11;j++)rect(x-1.5+j*.3,4.22,z,.17,.12+Math.abs(sin(j*2))*.54,col)
 }else if(i===0||i===6){
  for(let s of [-1,1])pot(x+s*2.67,-3.85)
 }
}
function hall(){
 skyline();paving(30,false)
 places.slice(0,7).forEach(facade)
 stationStructure();nightEditionRack()
 for(let a=-28;a<=28;a+=8){
  if(a===-4||a===12||a===-20||a===28)tree(a,-1.61)
  else lantern(a,-1.61,2.5)
  bench(a,4.94)
  if(a%16===4||a===-12)pot(a+1.8,4.94)
 }
 for(let a of [-24,-8,8,24])lantern(a,5.58,2.42)
 for(let a of [-16,0,16]){
  tile(a,.012,4.98,2.75,1.07,navy)
  tile(a,.015,4.55,2.75,.06,ice)
 }
 // Riveted overhead beams, service cables and hanging lamps.
 for(let i=-5;i<=5;i++){
  const x=i*8+4
  block(x,.03,-5.15,.26,8,.41,navy)
  for(let j=0;j<8;j++){
   const y=7.76-.51*sin(j*pi/8)
   rect(x+j+.5,y,-5,1,.052,navy)
   if(j%2===0){rect(x+j+.5,y-.23,-5,.038,.23,navy);rect(x+j+.5,y-.32,-5,.12,.12,cream)}
  }
 }
}


// Central's architecture is an original late-night station, not a kit of identical doors.
// All additions are high above guests or on existing facade footprints; no nav bounds change.
function stationCornice(x,z,w,col){
 block(x,4.23,z,w,.16,.74,navy)
 block(x,4.39,z,w-.15,.09,.79,brass)
 rect(x,4.405,z+.403,w-.22,.027,col)
 for(let k=-3;k<=3;k++){
  block(x+k*1.03,4.28,z+.41,.51,.115,.08,'#754b62')
  rect(x+k*1.03,4.305,z+.462,.34,.042,cream)
 }
}
function stationClock(x,y,z,r){
 arch(x,y,z,0,r+.095,navy,0,tau,28)
 arch(x,y,z+.018,r-.045,.105,brass,0,tau,28)
 arch(x,y,z+.024,0,r-.055,'#e0b77d',0,tau,28)
 for(let j=0;j<12;j++){
  let a=j*tau/12,rad=r*.75
  rect(x+sin(a)*rad,y+cos(a)*rad-.045,z+.032,.046,j%3===0?.09:.052,navy)
 }
 // Fixed decorative clock artwork, not a claim about real time.
 rect(x,y-.025,z+.045,.035,r*.53,navy)
 quad([x-.016,y-.016,z+.047],[x+.016,y+.013,z+.047],[x+r*.46,y-r*.26,z+.047],[x+r*.44,y-r*.29,z+.047],navy)
 arch(x,y,z+.048,0,.044,rose,0,tau,12)
}
function facadeCrown(p,i){
 const x=p.x,z=-4.65,c=p.col
 stationCornice(x,z,7.96,c)
 // Distinct silhouettes and original station emblems.
 if(i===0){
  block(x,4.48,z-.16,3.7,.57,.48,'#354e69')
  arch(x,4.85,z+.12,0,1.06,'#354e69',0,pi,24)
  arch(x,4.85,z+.13,.96,.105,brass,0,pi,24)
  stationClock(x,5.05,z+.16,.62)
  for(let s of [-1,1]){block(x+s*1.84,4.48,z,.29,.82,.35,navy);block(x+s*1.84,5.28,z,.44,.075,.43,brass)}
 }else if(i===1){
  // Conservatory: original arched glass silhouette with bronze ribbing.
  for(let j=-2;j<=2;j++){
   const u=x+j*1.38
   rect(u,4.48,z+.04,1.34,.63,'#347b82','#b5d99c')
   arch(u,5.1,z+.06,0,.666,'#5b9689',0,pi,18)
   arch(u,5.1,z+.07,.58,.09,brass,0,pi,18)
   rect(u,4.5,z+.09,.044,1.02,navy)
  }
  block(x,4.48,z,7.18,.065,.46,brass)
 }else if(i===2){
  // Moon crescent cutout, paired terrace clerestory windows.
  for(let s of [-1,1]){
   block(x+s*2.25,4.47,z-.06,2.05,.7,.41,'#54374f')
   rect(x+s*2.25,4.55,z+.158,1.76,.52,'#d99174','#ffce88')
   for(let j=-1;j<=1;j++)rect(x+s*2.25+j*.43,4.55,z+.172,.04,.52,navy)
  }
  arch(x,5.05,z+.12,0,.72,cream,0,tau,28)
  arch(x+.27,5.24,z+.14,0,.57,navy,0,tau,28)
  for(let s of [-1,1])rect(x+s,5.31,z+.12,.09,.09,cream)
 }else if(i===3){
  block(x,4.48,z-.04,6.7,.52,.41,'#542341')
  for(let s of [-1,1]){
   arch(x+s*2.2,4.87,z+.18,.34,.09,brass,0,pi,18)
   rect(x+s*2.2,4.52,z+.19,.77,.35,'#713e67')
   rect(x+s*2.2,4.6,z+.20,.047,.6,cream)
  }
  arch(x,5.0,z+.19,.87,.11,brass,0,pi,24)
  arch(x,5.0,z+.20,.67,.055,rose,0,pi,24)
  rect(x,4.53,z+.21,1.77,.47,navy)
  label(x,4.77,z+.24,'AFTER HOURS',c,.15,1.5,'800')
 }else if(i===4){
  block(x,4.48,z,6.6,.52,.4,'#26254d')
  for(let s of [-1,1])for(let j=0;j<4;j++)rect(x+s*(1.02+j*.52),4.58,z+.21,.38,.29,[ice,rose,violet,sky][j])
  rect(x,4.51,z+.22,1.5,.46,navy)
  label(x,4.76,z+.24,'PLAY',cream,.24,1.35,'900')
 }else if(i===5){
  block(x,4.49,z,6.63,.61,.4,'#4f3d69')
  for(let j=0;j<19;j++){
   const h=.11+.4*Math.abs(sin(j*1.68)*cos(j*.51))
   rect(x-2.91+j*.325,4.59,z+.21,.16,h,j%4===0?cream:c)
  }
  rect(x,5.11,z+.211,6.1,.028,brass)
 }else{
  block(x,4.48,z,6.52,.87,.38,'#344b69')
  for(let j=-2;j<=2;j++){
   block(x+j*1.24,4.54,z+.212,.91,.67,.15,navy)
   rect(x+j*1.24,4.61,z+.295,.72,.49,j===0?cream:'#6a9ac0')
   rect(x+j*1.24,4.61,z+.31,.045,.49,navy)
   rect(x+j*1.24,4.83,z+.32,.72,.043,navy)
  }
  block(x,5.31,z,6.75,.16,.61,navy)
  block(x,5.45,z,6.84,.065,.7,brass)
 }
}
function stationStructure(){
 // Railway viaduct / riveted fascia. No additional posts enter pedestrian space.
 for(let i=-8;i<=8;i++){
  const x=i*6
  rect(x,4.11,-10.20,5.97,.36,'#334264')
  rect(x,4.13,-10.18,5.99,.048,brass)
  rect(x,4.39,-10.18,5.99,.042,'#796786')
  for(let j=0;j<6;j++)rect(x-2.5+j*.99,4.22,-10.16,.075,.075,'#a98987')
 }
 // Thin Art Deco roofline ribbons behind each shop; cheap static geometry.
 for(let i=-3;i<=3;i++){
  const x=i*8
  block(x,6.22,-5.92,7.7,.18,.48,navy)
  rect(x,6.31,-5.66,7.65,.053,brass)
  for(let s of [-1,1]){
   quad([x+s*.12,6.32,-5.64],[x+s*.25,6.32,-5.64],[x+s*3.8,7.46,-5.64],[x+s*3.57,7.46,-5.64],navy)
   rect(x+s*3.69,6.33,-5.62,.08,1.14,brass)
  }
 }
 places.slice(0,7).forEach(facadeCrown)
}
function nightEditionRack(){
 // Mounted on Departures frontage beyond the walkable boundary; open point at x=-21.52,z=-3.12.
 const x=-22.12,z=-4.12
 block(x,.22,z,1.12,1.54,.24,navy)
 block(x,.22,z+.02,1.20,.13,.31,brass)
 block(x,1.68,z+.01,1.22,.27,.32,'#213551')
 rect(x,1.76,z+.181,1.14,.08,cream)
 label(x,1.815,z+.192,'NIGHT EDITION',navy,.09,1.02,'900')
 for(let j=0;j<3;j++){
  const h=.44+j*.375
  block(x,h,z+.14,1.04,.11,.21,brass)
  for(let p=0;p<2;p++){
   const u=x-.265+p*.53
   rect(u,h+.095,z+.254,.45,.25,'#ebdcb3')
   rect(u-.035,h+.27,z+.266,.32,.045,navy)
   for(let k=0;k<3;k++)rect(u-.02,h+.13+k*.045,z+.266,.31-(k%2)*.07,.014,'#77707e')
   rect(u+.12,h+.15,z+.272,.11,.09,j%2?rose:sky)
  }
 }
}
