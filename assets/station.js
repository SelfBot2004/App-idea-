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
 places.forEach(facade)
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

