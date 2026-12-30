'use strict'
// Position the counters at the north end of each room. The south edge always leads home.
function shelf(x,z,col){
 block(x,0,z,2.32,2.47,.47,navy)
 for(let i=0;i<4;i++){
  block(x,.12+i*.58,z+.24,2.32,.095,.21,brass)
  for(let j=0;j<7;j++){
   let a=x-.92+j*.3
   block(a,.22+i*.58,z+.25,.22,.24+(i*7+j*5)%4*.06,.22,[col,brass,ice,'#b56068','#a088c9'][(i+j)%5])
  }
 }
}
function chair(x,z,col){
 for(let s of [-1,1])block(x+s*.26,.02,z,.064,.56,.48,navy)
 block(x,.52,z,.74,.14,.67,col)
 block(x,.64,z-.3,.74,.66,.09,col)
 rect(x,1.06,z-.24,.53,.044,cream)
}
function table(x,z,col){
 pillar(x,.02,z,.41,.09,navy)
 pillar(x,.11,z,.085,.67,brass)
 pillar(x,.78,z,.81,.11,col,16)
 pillar(x,.89,z,.74,.025,'#8c4f50',16)
 pillar(x-.26,.92,z,.133,.18,cream,9)
 pillar(x-.26,1.10,z,.11,.009,navy,9)
 tile(x+.32,.92,z,.28,.38,'#efe0ba')
}
function counter(x,z,w,col){
 block(x,.02,z,w,1.07,.92,navy)
 for(let j=0;j<Math.floor(w*3);j++)rect(x-w/2+.15+j*.333,.17,z+.47,.17,.74,'#995556')
 block(x,1.07,z,w+.16,.14,1.12,brass)
 rect(x,.99,z+.48,w,.056,col)
 light(x,1,z+.53,1.18,col,.21)
}
function windowBay(x,col){
 rect(x,.68,-5.9,3.37,3.6,navy)
 rect(x,.83,-5.86,3.07,3.27,'#fd8675','#43346f')
 arch(x+.58,3.21,-5.84,.01,.51,cream,0,tau,22)
 for(let j=0;j<7;j++){
  let a=x-1.29+j*.42,h=.65+(j*11)%5*.18
  rect(a,.83,-5.81,.44,h,'#393464')
  for(let i=0;i<3;i++)rect(a-.1,.95+i*.2,-5.8,.064,.073,col)
 }
 for(let s of [-1,1])rect(x+s*.5,.83,-5.76,.085,3.27,navy)
 rect(x,2.8,-5.74,3.13,.094,navy)
 block(x,.59,-5.75,3.61,.17,.5,brass)
}
function lounge(){
 let {col,name}=places[area]
 const wall=['#314f61','#405355','#773d46','#542c50','#292459','#32305e','#344873'][area]
 paving(10,true)
 block(0,0,-6.65,18,10,1.26,wall)
 for(let s of [-1,1]){
  featureWall(s*5.7,col)
  block(8.62*s,0,0,.46,8,14,wall)
  for(let j=-5;j<=5;j+=2){
   block(8.32*s,0,j,.24,6,.22,navy)
   block(8.16*s,1.1,j,.05,1.42,.09,col)
   light(8.11*s,2,j,1.5,col,.17)
  }
  block(s*5.4,0,-6,7.2,.35,.25,navy)
  rect(s*5.6,4.75,-5.94,6.33,.073,col)
  rect(s*3.45,0,-5.91,.14,5.4,brass)
  pillar(s*3.55,3.96,-2.57,.024,4,navy)
  pillar(s*3.55,3.7,-2.57,.54,.39,brass,12,.16)
  pillar(s*3.55,3.63,-2.57,.38,.09,cream)
  light(s*3.55,3.55,-2.57,1.67,orange,.3)
  pot(7.46*s,3.86,1.54)
 }
 block(0,3,-5.73,6.33,1.16,.46,navy)
 rect(0,3.05,-5.47,6.17,.04,col)
 label(0,3.62,-5.42,name.toUpperCase(),col,.55,5.6,'900')
 for(let s of [-1,1])rect(s*3,3.29,-5.45,.062,.58,brass)
 venueFloor(wall);details();venueArchitecture()
 tile(0,.03,5.12,3.44,.91,navy)
 tile(0,.035,4.73,3.36,.065,col)
 if(area===3){
  for(let s of [-1,1]){
   shelf(s*5.75,-4.99,col)
   chair(s*2,-2.48,'#bf5668')
   chair(s*3.08,-1.69,'#9c4661')
   table(s*5.68,.1,cream);chair(s*5.68,-.87,rose)
  }
  chair(0,-2.74,'#bf5668')
  table(0,-1.12,cream)
  rect(0,1.24,-5.92,4.28,1.23,'#243044')
  label(0,2.03,-5.88,'ONE VOICE AT A TIME',cream,.29,3.92)
  label(0,1.61,-5.88,'Thursday • tea duty: Brass',ice,.2,3.8)
 }else if(area===2){
  counter(0,-2.32,6,col)
  shelf(-1.42,-5.21,col);shelf(1.42,-5.21,ice)
  for(let i=0;i<5;i++)pillar(-1.66+i*.35,1.21,-2.29,.123,.21,cream,9)
  block(1.64,1.21,-2.34,1.25,.79,.66,blue)
  rect(1.64,1.34,-1.99,1,.36,navy)
  for(let s of [-1,1]){
   table(5.2*s,.25,col);chair(5.2*s,-.72,'#a44755')
   chair(5.2*s,1.31,'#a44755');pot(6.9*s,-4)
  }
 }else if(area===4){
  for(let j=-4;j<=4;j++)machine(j*1.58,-4.46,[violet,ice,rose,sky][(j+4)%4],1)
  for(let s of [-1,1])for(let j=0;j<3;j++)machine(s*5.6,-1.2+j*1.9,j%2?ice:rose,1)
 }else if(area===5){
  for(let s of [-1,1]){
   for(let j=0;j<3;j++){
    block(4.9*s,.85*j,-3,1.56,.85,.82,navy)
    arch(4.9*s,.41+.85*j,-2.56,.23,.096,col,0,tau)
    arch(4.9*s,.41+.85*j,-2.54,0,.13,blue,0,tau)
   }
   shelf(s*6.15,.67,col)
  }
  counter(0,-2.54,5,col)
  for(let i=0;i<16;i++){
   tile(-2.13+i*.276,1.23,-2.49,.054,.65,navy)
   block(-2.13+i*.276,1.24,-2.49+.22*cos(i*7),.15,.04,.105,i%2?rose:ice)
  }
 }else if(area===6){
  block(-5.3,0,-2.18,3.66,.6,3.7,navy)
  block(-5.3,.6,-2.18,3.52,.27,3.58,cream)
  block(-5.3,.88,-1.66,3.57,.13,2.57,'#6882bc')
  for(let s of [-1,1])block(-5.3+s*.8,.88,-3.48,1.36,.23,.63,'#ffe4c8')
  shelf(5.5,-4.83,col);flatGuestNook()
  pot(2.72,-4.85)
  counter(0,-3.11,3.21,col)
  block(0,1.21,-3.11,1.48,1,.27,navy)
  rect(0,1.3,-2.95,1.31,.84,blue,rose)
  arch(.27,1.71,-2.936,0,.23,cream,0,tau)
 }else if(area===1){
  for(let s of [-1,1]){
   for(let i=-1;i<=1;i++)pot(s*(5+i*1.28),-4,1+i*.36)
   bench(s*5.5,1.5)
  }
  pillar(0,0,-2.15,1.46,.57,blue,20)
  pillar(0,.57,-2.15,1.36,.035,'#3e999f',20)
  pillar(0,.6,-2.15,.26,.72,brass)
  pillar(0,1.32,-2.15,.67,.14,cream,16)
 }else{
  counter(0,-2.43,5.64,sky)
  for(let s of [-1,1]){bench(5*s,1.12);machine(5.5*s,-4,col)}
  for(let j=0;j<3;j++){
   rect(0,1.38+j*.44,-5.93,5.86,.4,navy)
   label(0,1.56+j*.44,-5.9,['03    NIGHT EXPRESS','02    PERSONAL APPS','01    ALL DEPARTURES'][j],cream,.25,5.5)
  }
 }
}
function architecture(){if(area>=8)powerArchitecture();else if(area===7)carriage();else if(area<0){hall();if(typeof powerGateInCommunity==='function')powerGateInCommunity()}else lounge()}

// A two-place guest settee and low table replace the old single chair/table inside
// the unchanged original Flat 07 obstacle [4.545,6.255] x [-1.35,.83].
function flatGuestNook(){
 const x=5.4,z=-.91
 block(x,.025,z,1.53,.075,.64,navy)
 for(let s of [-1,1]){
  block(x+s*.62,.10,z,.10,.20,.49,brass)
  block(x+s*.67,.30,z,.19,.47,.66,'#6e84ae')
  block(x+s*.34,.32,z+.015,.58,.18,.55,'#91a5c6')
  block(x+s*.34,.48,z-.225,.58,.55,.17,'#6379a0')
  block(x+s*.34,.62,z-.108,.43,.22,.10,s<0?'#bb8a9e':'#e4bf92')
 }
 block(x,.27,z,1.5,.07,.64,'#273652')
 const t=.32
 pillar(x,.02,t,.27,.07,navy,12)
 pillar(x,.09,t,.074,.37,brass,9)
 pillar(x,.46,t,.44,.09,'#b97862',16)
 pillar(x-.15,.55,t,.09,.15,cream,9)
 tile(x+.14,.553,t,.25,.19,'#f0dca7')
}
